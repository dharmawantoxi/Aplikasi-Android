"""Baca dua baris history teratas (tema putih), hanya dalam memori."""
from dataclasses import dataclass
import time

from .positions import Position

from PIL import ImageChops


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
    for dy in (0, -1, 1, -2, 2, -3, 3):
        if ImageChops.difference(a, ImageChops.offset(b, 0, dy)).histogram()[255] <= 2:
            return True
    return False


def _color(rgb):
    r, g, b = rgb
    if r > g+45 and r > b+45:
        return -1
    if g > r+40 and g > b+30:
        return 1
    return 0


def read_row(row):
    w, h = row.size
    def marks(top, bottom):
        return [(x, y, c) for y in range(top, bottom) for x in range(w//2, w)
                if (c := _color(row.getpixel((x, y))))]
    arrow = marks(h//5, h//2)
    pnl = marks(h//2, h*9//10)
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
        self.top = self.candidate = self.shift_key = None

    def observe(self, image):
        image = image.convert('RGB')
        w, h = image.size
        first = image.crop((0, 0, w, h//2))
        current = _ink(first)
        old = _ink(image.crop((0, h//2, w, 2*(h//2))))
        candidate = read_row(first)
        if self.top is not None and not _same(self.top, current) and _same(self.top, old):
            key = current.tobytes()
            if self.shift_key != key:
                self.shift_key = key
                self.first_seen = time.monotonic()
                self.candidate = None
            # Jam dapat tampil sebelum nominal selesai digambar oleh broker.
            # Jangan konsumsi pergeseran atau majukan waktu pencocokan klik.
            if candidate is None:
                self.candidate = None
                return None
            key = key, candidate
            if self.candidate != key:
                self.candidate = key
                return None
            self.top, self.candidate, self.shift_key = current, None, None
            return candidate
        self.top, self.candidate, self.shift_key = current, None, None
        return None
