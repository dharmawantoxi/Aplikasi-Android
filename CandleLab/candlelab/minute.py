"""Konfirmasi candle TF 1 menit menggunakan riwayat tertutup dan menit lokal."""


from statistics import median


def bar_trace(detections):
    """Pusat X dan tinggi body bertanda; bar terakhir masih berjalan."""
    return tuple(((d.body_box[0] + d.body_box[2]) / 2,
                  (d.body_box[3] - d.body_box[1] + 1) * d.direction)
                 for d in detections[-8:])


def geometry_shift(old, new):
    n = min(len(old) - 1, len(new) - 2, 5)
    if n < 3:
        return False
    before, after = old[-n-1:-1], new[-n-2:-2]
    gaps = [b[0]-a[0] for trace in (old[-n-1:], new[-n-2:])
            for a, b in zip(trace, trace[1:])]
    pitch = median(gaps)
    tol = max(1, pitch * 0.12)
    if pitch < 5 or any(abs(g-pitch) > tol for g in gaps):
        return False
    # Bar lama tetap di X yang sama (append), atau bergeser satu slot ke kiri.
    dx = after[-1][0] - before[-1][0]
    if min(abs(dx), abs(dx + pitch)) > tol:
        return False
    if any(abs(b[0]-a[0]-dx) > tol or abs(b[1]-a[1]) > 2
           for a, b in zip(before, after)):
        return False
    # Saat chart menggulung, grid X saja identik dengan chart diam.
    # Harus ada ciri body yang membedakan kedua penjajaran tersebut.
    grew = abs(dx) <= tol and abs(new[-1][0] - old[-1][0] - pitch) <= tol
    return grew or any(abs(a[1] - b[1]) > 4
                       for a, b in zip(before, new[-n-1:-1]))


DEFAULT_ENTRY_SECONDS = 30


def entry_seconds(value):
    return value if type(value) is int and 1 <= value <= 30 else DEFAULT_ENTRY_SECONDS


class MinuteGate:
    def __init__(self, seconds=DEFAULT_ENTRY_SECONDS):
        self.entry_seconds = entry_seconds(seconds)
        self.base = None
        self.base_trace = ()
        self.prev_trace = ()
        self.used_geometry = False
        self.previous = None
        self.sample_minute = None
        self.samples = []
        self.signal = -1
        self.reason = "Menunggu pembacaan chart."

    def sample_forming(self, captured, ohlc):
        """Simpan tiga pembacaan terakhir dari menit lokal yang sama saja."""
        minute, sec = divmod(captured, 60)
        if minute != self.sample_minute:
            self.sample_minute, self.samples = minute, []
        if sec > self.entry_seconds or minute <= self.signal:
            return False
        if not self.samples or sec > self.samples[-1][0]:
            self.samples.append((sec, ohlc))
            self.samples = self.samples[-3:]
        # Sisakan sekitar lima detik untuk API bila jendela sempit.
        ready = len(self.samples) == 3 or sec >= self.entry_seconds - 5
        if not ready:
            self.reason = f'Gemini mengamati candle berjalan: {len(self.samples)}/3 bacaan lokal.'
        return ready

    def observe_clock(self, captured, count):
        """Gemini: satu snapshot OHLC tersedia per menit, tanpa acuan visual."""
        minute, sec = divmod(captured, 60)
        if not count or sec > self.entry_seconds or minute <= self.signal:
            self.reason = 'Menunggu OHLC dalam jendela entry menit baru.'
            return False
        self.signal = int(minute)
        self.reason = 'OHLC langsung menurut menit lokal.'
        return True

    def observe(self, captured, closed, trace=()):
        minute, sec = divmod(captured, 60)
        # Gangguan deteksi di tepi kiri tidak mengubah empat close strategi.
        closed = closed[-8:]
        key = (int(minute), closed)
        prior_key = self.previous
        confirmed = key == prior_key
        prev_trace, self.prev_trace = self.prev_trace, trace
        self.previous = key
        if len(closed) < 4:
            self.reason = f"Terbaca {len(closed)}/4 candle tertutup; perlu 5 candle terlihat."
            return False
        if sec >= 45:
            # Acuan geometri hanya bergantung pada ekor yang benar-benar
            # terbaca dua kali; batang lama di kiri boleh hilang/muncul.
            n = min(len(trace), len(prev_trace), 6) - 1
            stable = n >= 3 and all(
                abs(a[0]-b[0]) <= 2 and abs(a[1]-b[1]) <= 2
                for a, b in zip(trace[-n-1:-1], prev_trace[-n-1:-1]))
            same_tail = (stable and prior_key is not None and
                         prior_key[0] == minute and
                         prior_key[1][-n:] == closed[-n:])
            if not (confirmed or same_tail):
                self.base = None
                self.reason = "Menunggu bacaan kedua untuk acuan akhir menit."
                return False
            self.reason = "Acuan siap; tunggu awal menit baru."
            self.base_trace = trace[-n-1:] if stable else ()
            self.base = key if confirmed else (int(minute), closed[-n:])
            return False
        self.reason = ("Jendela entry lewat; menunggu acuan akhir menit." if sec > self.entry_seconds
                       else "Belum ada acuan stabil dari menit sebelumnya.")
        if sec > self.entry_seconds or minute <= self.signal or not self.base:
            return False
        old_minute, old = self.base
        if old_minute != minute - 1:
            return False
        self.reason = f"Pergeseran belum terkonfirmasi • acuan {old}, terbaca {closed}."
        self.used_geometry = geometry_shift(self.base_trace, trace)
        if not self.used_geometry and closed[:-1] != old and not (closed != old and closed[:-1] == old[1:]):
            return False
        self.signal = int(minute)
        return True

    def has_current_signal(self, now):
        return self.signal >= 0 and self.signal == int(now // 60)

    def can_enter(self, now, seconds, last_entry):
        minute, sec = divmod(now, 60)
        return self.signal == minute and minute > last_entry and sec <= min(seconds, self.entry_seconds)
