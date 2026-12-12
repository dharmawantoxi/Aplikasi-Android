"""Baca dua baris history teratas (tema putih), hanya dalam memori."""
from dataclasses import dataclass
import time
import re
import io
import subprocess

from .broker_timer import timer_engine, _command

from .positions import Position

from PIL import ImageChops, ImageOps, Image


@dataclass(frozen=True)
class PendingClick:
    clicked: float
    eligible: float
    row: Position

    @classmethod
    def at_click(cls, wall, monotonic, row):
        # TF 1m: klik menit ini bukan kandidat hasil menit sebelumnya.
        return cls(monotonic, monotonic + (60 - wall % 60), row)


def history_candidates(pending, seen, direction):
    return [item for item in pending if item.eligible <= seen < item.clicked + 120
            and (not direction or direction == item.row.direction)]


def _ink(row):
    w, h = row.size
    # Jam pada baris nominal; jangan cocokkan hanya nominal yang bisa sama.
    return row.crop((0, h//5, w//5, 3*h//5)).convert('L').point(lambda x: 255 if x < 150 else 0)


def _same(a, b):
    if a.size != b.size or a.histogram()[255] < 12:
        return False
    # Pembagian dua baris manual dapat menggeser jam pada baris kedua.
    # Selaraskan tinta utuh, bukan memperlonggar beda bentuk angka.
    aa, bb = a.getbbox(), b.getbbox()
    if not bb or abs(aa[1] - bb[1]) > min(12, a.height // 3):
        return False
    return ImageChops.difference(a, ImageChops.offset(b, 0, aa[1]-bb[1])).histogram()[255] <= 2


def _color(rgb):
    r, g, b = rgb
    if r > g+45 and r > b+45:
        return -1
    if g > r+40 and g > b+30:
        return 1
    return 0


def _amount_image(crop):
    # Tema putih: rentangkan kontras teks abu-abu tanpa memotong tanda mata uang/minus.
    gray = crop.convert('L')
    lo, hi = gray.getextrema()
    if hi - lo < 12:
        return None
    gray = ImageOps.autocontrast(gray)
    box = gray.point(lambda v: 255 if v < 245 else 0).getbbox()
    if box is None:
        return None
    gray = gray.crop(box)
    if gray.width < 3 or gray.height < 4:
        return None
    return ImageOps.expand(gray.resize((gray.width*3, gray.height*3), Image.Resampling.LANCZOS),
                           border=10, fill='white')


def amount_text(crop):
    """OCR satu bidang nominal utuh, tanpa membuang tanda +/- atau teks lain."""
    exe = timer_engine()
    image = _amount_image(crop)
    if not exe or image is None:
        return ''
    buf = io.BytesIO()
    image.save(buf, 'PNG')
    try:
        proc = subprocess.run([*_command(exe), '--psm', '7'], input=buf.getvalue(),
                              capture_output=True, timeout=1,
                              creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    except (OSError, subprocess.TimeoutExpired):
        return ''
    return proc.stdout.decode(errors='replace').strip() if not proc.returncode else ''


def neutral_draw(row, arrow_left):
    w, h = row.size
    # Kolom hasil sejajar nominal di dekat panah, bukan nama aset di tengah.
    left = max(w//2, arrow_left - w//20)
    result = amount_text(row.crop((left, h//2, w, h*9//10))).replace(' ', '')
    # IQ Option: nominal nol disertai persentase nol dalam kurung.
    if re.fullmatch(r'(?:\$|Rp)0(?:[.,]0+)?\(0(?:[.,]0+)?%\)', result, re.I):
        return True
    if not re.fullmatch(r'(?:\$|Rp)[0-9]+(?:[.,][0-9]+)*', result, re.I):
        return False
    if re.fullmatch(r'(?:\$|Rp)0(?:[.,]0+)?', result, re.I):
        return True
    # Nominal positif netral hanya seri jika sama dengan modal pada baris itu.
    header = row.crop((left, h//5, w, h//2))
    # Panah berwarna bukan bagian nominal modal dan dapat terbaca sebagai huruf.
    header.putdata([(255, 255, 255) if _color(rgb) else rgb for rgb in header.getdata()])
    stake = amount_text(header).replace(' ', '')
    return result.casefold() == stake.casefold()


def read_row(row, diagnostic=None):
    w, h = row.size
    def marks(top, bottom):
        return [(x, y, c) for y in range(top, bottom) for x in range(w//2, w)
                if (c := _color(row.getpixel((x, y))))]
    arrow = marks(h//5, h//2)
    pnl = marks(h//2, h*9//10)
    if len(arrow) >= 5 and not pnl and len({c for _, _, c in arrow}) == 1:
        if neutral_draw(row, min(x for x, _, _ in arrow)):
            return arrow[0][2], 0
        if diagnostic is not None:
            diagnostic.append('panah terbaca; OCR hasil netral belum memastikan nol atau modal kembali'
                              if timer_engine() else 'panah terbaca; mesin OCR nominal DRAW tidak tersedia')
        return None
    if len(arrow) < 5 or len(pnl) < 12:
        return None
    directions, colors = {c for _, _, c in arrow}, {c for _, _, c in pnl}
    if len(directions) != 1 or len(colors) != 1:
        return None
    sign = colors.pop()
    columns = sorted({x for x, _, _ in pnl})
    end = next((a for a, b in zip(columns, columns[1:]) if b > a+1), None)
    if end is None:
        return None
    glyph = [(x, y) for x, y, _ in pnl if x <= end]
    width = end-columns[0]+1
    height = max(y for _, y in glyph)-min(y for _, y in glyph)+1
    if width < 3 or not (height <= width/2 if sign < 0 else
                            abs(height-width) <= 2 and len(glyph) < width*height*.75):
        return None
    return directions.pop(), sign


class HistoryReader:
    def __init__(self):
        self.reason = 'belum ada acuan jam'
        self.unmatched = None
        self.top = self.candidate = self.shift_key = None

    def observe(self, image):
        image = image.convert('RGB')
        w, h = image.size
        first = image.crop((0, 0, w, h//2))
        current = _ink(first)
        old = _ink(image.crop((0, h//2, w, 2*(h//2))))
        if current.histogram()[255] < 12:
            self.reason = 'jam baris atas belum terbaca'
            self.candidate = None
            return None
        if self.top is not None and not _same(self.top, current) and _same(self.top, old):
            earlier = self.unmatched
            self.unmatched = None
            diagnostic = []
            candidate = read_row(first, diagnostic)
            key = current.tobytes()
            if self.shift_key != key:
                self.shift_key = key
                self.first_seen = earlier[1] if earlier and earlier[0][0] == key else time.monotonic()
                self.candidate = None
            # Jam dapat tampil sebelum nominal selesai digambar oleh broker.
            # Jangan konsumsi pergeseran atau majukan waktu pencocokan klik.
            if candidate is None:
                self.reason = diagnostic[0] if diagnostic else 'baris bergeser, panah atau tanda nominal belum terbaca'
                self.candidate = None
                return None
            key = key, candidate
            if self.candidate != key:
                self.reason = 'menunggu konfirmasi arah dan nominal'
                self.candidate = key
                return None
            self.top, self.candidate, self.shift_key = current, None, None
            return candidate
        self.candidate = self.shift_key = None
        if self.top is not None and not _same(self.top, current):
            # Saat animasi, baris atas bisa berubah sebelum baris kedua siap.
            # Jangan langsung menimpa acuan; sinkronkan ulang tanpa event
            # bila pasangan baru menetap tanpa bukti perpindahan.
            pair = current.tobytes(), old.tobytes()
            now = time.monotonic()
            if self.unmatched is None or self.unmatched[0] != pair:
                self.unmatched = pair, now
            self.reason = 'jam lama belum cocok di baris kedua'
            if now - self.unmatched[1] < 2:
                return None
        else:
            self.reason = 'belum terlihat pergeseran dua baris'
        self.unmatched = None
        self.top = current
        return None
