"""Jurnal prospektif posisi demo; harga berasal dari riwayat broker, bukan piksel."""
from dataclasses import dataclass
from math import isfinite
from .online_ai import GEMINI, ONLINE
from .loss_switch import AI, SWITCH, PATTERN, REVERSE, CONDITIONAL
from decimal import Decimal, InvalidOperation


def price(value):
    try:
        result = Decimal(str(value).strip().replace(',', '.'))
    except InvalidOperation:
        raise ValueError('Harga harus berupa angka desimal.') from None
    if not result.is_finite() or result <= 0:
        raise ValueError('Harga harus positif dan terbatas.')
    return result


@dataclass
class Position:
    session: str
    stamp: str
    direction: int
    entry: str = ''
    expiry: str = ''

    broker_score: int | None = None

    learning_key: str = ''
    base_direction: int = 0
    pattern_direction: int = 0
    proposed_direction: int = 0
    adaptive_direction: int = 0
    conditional_direction: int = 0
    ai_features: tuple = ()
    ai_direction: int = 0
    signal_family: str = ''
    online_ohlc: tuple = ()
    online_forming: bool = False
    click_delay_seconds: float | None = None

    online_click_time: str = ''
    online_method: str = ""

    observed_click_epoch: float = 0
    click_sample: tuple = ()
    expiry_sample: tuple = ()

    prediction_quote: tuple = ()
    click_quote: tuple = ()
    expiry_quote: tuple = ()

    def observe_quote(self, stamp, value):
        click = self.observed_click_epoch
        if not value or not click or int(stamp//60) != int(click//60):
            return
        for field, target in (('click_quote', click), ('expiry_quote', (int(click//60)+1)*60)):
            old = getattr(self, field)
            if abs(stamp-target) <= 3 and (not old or abs(stamp-target) < abs(old[0]-target)):
                setattr(self, field, (stamp, value))

    def observe_screen(self, stamp, bars):
        """Nearest sampled forming candle; never substitute next minute for expiry."""
        click = self.observed_click_epoch
        if not click or not bars or int(stamp // 60) != int(click // 60):
            return
        expiry = (int(click // 60) + 1) * 60
        for field, target in (("click_sample", click), ("expiry_sample", expiry)):
            old = getattr(self, field)
            if abs(stamp-target) <= 3 and (not old or abs(stamp-target) < abs(old[0]-target)):
                values = [(b.open, b.high, b.low, b.close) for b in bars[-2:]]
                setattr(self, field, (stamp, values[-1], values[0] if len(values) == 2 else ()))

    def settle(self, entry, expiry):
        a, b = price(entry), price(expiry)
        self.entry, self.expiry = str(a), str(b)

    def score(self):
        if not self.entry or not self.expiry:
            return self.broker_score
        a, b = price(self.entry), price(self.expiry)
        return self.direction * ((b > a) - (b < a))


def quote_age_summary(rows, session):
    """Umur bacaan pengambilan keputusan (bukan umur sampel dekat klik)."""
    groups = [[0, 0, 0] for _ in range(3)]
    missing = 0
    for row in rows:
        if row.session != session or not row.online_click_time or row.broker_score not in (-1, 0, 1):
            continue
        age = row.click_delay_seconds
        if not isinstance(age, (float, int)) or not isfinite(age) or age < 0:
            missing += 1
            continue
        bucket = groups[0 if age <= 5 else 1 if age <= 15 else 2]
        bucket[{1: 0, -1: 1, 0: 2}[row.broker_score]] += 1
    parts = []
    for label, (w, l, d) in zip(('≤5 dtk', '>5–15 dtk', '>15 dtk'), groups):
        rate = f'{100*w/(w+l):.1f}%' if w+l else '—'
        parts.append(f'{label}: n={w+l+d}, {w}W/{l}L/{d}D ({rate})')
    if missing:
        parts.append(f'jeda tidak tersedia: {missing}')
    return 'Usia data-ke-klik Gemini (sesi) • ' + ' • '.join(parts)


def session_result(rows, session):
    scores = [r.score() for r in rows if r.session == session]
    wins, losses, ties = (scores.count(k) for k in (1, -1, 0))
    def pct(n):
        return f'{100*n/(wins+losses):.1f}%' if wins+losses else '—'
    strategy = session.rpartition(' • ')[2] if ' • ' in session else 'Close vs rata-rata 3'
    paired = [(r.score(), r.direction * r.base_direction) for r in rows
              if r.session == session and r.base_direction in (-1, 1) and r.score() is not None]
    comparison = ''
    if paired:
        def summary(series):
            streak = worst = five = 0
            for outcome in series:
                if outcome < 0:
                    streak += 1
                    worst = max(worst, streak)
                    five += streak == 5
                elif outcome > 0:
                    streak = 0
            return f'{series.count(1)}W/{series.count(-1)}L • ≥5: {five}, maks {worst}'
        actual = [v for v, _ in paired]
        follow = [v*d for v, d in paired]
        comparison = ('\nPosisi dinilai yang sama (seri/netral dilewati):\n' + ('Aktual: ' if strategy in (SWITCH, PATTERN, REVERSE, CONDITIONAL, AI, *ONLINE) else 'Adaptif: ') + summary(actual)
                      + '\nIkuti dasar: ' + summary(follow) + '\nBalik dasar: ' + summary([-v for v in follow]))
        judged = [r for r in rows if r.session == session and r.base_direction in (-1, 1) and r.score() is not None]
        if all(r.adaptive_direction in (-1, 1) for r in judged):
            adaptive = [r.score()*r.direction*r.adaptive_direction for r in judged]
            saved = sum(a == 1 and b == -1 for a,b in zip(adaptive, follow))
            harmed = sum(a == -1 and b == 1 for a,b in zip(adaptive, follow))
            if strategy in (SWITCH, PATTERN, REVERSE, CONDITIONAL, AI, *ONLINE):
                comparison += '\nAdaptif (tanpa klik kedua): ' + summary(adaptive)
            comparison += f'\nKoreksi adaptif vs dasar: {saved} loss menjadi win; {harmed} win menjadi loss.'
        if all(r.ai_direction in (-1, 1) for r in judged):
            series = [r.score()*r.direction*r.ai_direction for r in judged]
            comparison += '\nAI lokal: ' + summary(series)
        if all(r.conditional_direction in (-1, 1) for r in judged):
            series = [r.score()*r.direction*r.conditional_direction for r in judged]
            comparison += '\nBALIK bersyarat: ' + summary(series)
        if all(r.pattern_direction in (-1, 1) for r in judged):
            series = [r.score()*r.direction*r.pattern_direction for r in judged]
            comparison += '\nBalik pola saja: ' + summary(series) + f' ({pct(series.count(1))})'
    if strategy == GEMINI:
        comparison += '\n' + quote_age_summary(rows, session)
    return (f'{strategy}: {wins} benar, {losses} salah ({pct(wins)})  •  '
            f'Arah terbalik: {losses} benar, {wins} salah ({pct(losses)})\n'
            f'Seri {ties} (di luar akurasi)  •  Belum diisi {scores.count(None)}' + comparison)


def flip_evidence(rows, key, limit=12):
    """Bandingkan usulan balik terdahulu, termasuk usulan yang tidak dieksekusi."""
    saved = harmed = 0
    group = key.partition('|')[0]
    for row in reversed(rows):
        if (not group or row.learning_key.partition('|')[0] != group
                or row.base_direction not in (-1, 1) or row.proposed_direction != -row.base_direction
                or row.broker_score not in (-1, 1)):
            continue
        if row.direction * row.broker_score == row.proposed_direction:
            saved += 1
        else:
            harmed += 1
        if saved + harmed >= limit:
            break
    return saved, harmed
