"""Prior tick ringan + hasil arah broker yang sudah terverifikasi."""
from contextlib import closing
from functools import lru_cache
from pathlib import Path
import sqlite3

from .model import CloseSignal


@lru_cache(maxsize=1)
def prior():
    path = Path(__file__).with_name('backtest_seed.sqlite3').resolve()
    try:
        with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
            return {key: up/(up+down) for key, up, down in db.execute(
                "SELECT kondisi,naik,turun FROM latihan WHERE fitur='arah Live + warna terakhir' AND naik+turun>0")}
    except sqlite3.Error:
        return {}


def decide(base, closed, learned):
    if not base.available or not closed:
        return base, ''
    general = str((base.predicted_direction, closed[-1].direction))
    key = f"{base.signal_type}:{general}" if base.signal_type else general
    up, down = learned.get(key, (0, 0))
    # Batasi pengaruh simulasi menjadi empat pengamatan ekuivalen.
    p = (up + 4 * prior().get(general, 0.5)) / (up + down + 4)
    direction = base.predicted_direction
    if up + down >= 20:
        if p >= .60:
            direction = 1
        elif p <= .40:
            direction = -1
    mode = 'BALIK' if direction != base.predicted_direction else 'IKUTI'
    return CloseSignal(direction, f'{base.reason} • {mode} sebelum klik ({base.signal_type or "dasar"}): {up} naik/{down} turun terverifikasi.', base.signal_type), key


def update(counts, key, direction, score):
    if key and direction in (-1, 1) and score in (-1, 1):
        pair = counts.setdefault(key, [0, 0])
        pair[int(direction * score < 0)] += 1
