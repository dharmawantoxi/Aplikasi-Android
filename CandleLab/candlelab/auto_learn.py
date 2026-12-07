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
    family = base.learning_family or base.signal_type
    key = f"{family}:{general}" if family else general
    # Bandingkan konteks pada saat entry, bukan setelah tahu hasil broker.
    regime = ''
    if base.signal_type and len(closed) >= 5:
        prices = [bar.close for bar in closed[-5:]]
        path = sum(abs(y-x) for x, y in zip(prices, prices[1:]))
        delta = prices[-1] - prices[0]
        regime = ('tren naik' if delta > 0 else 'tren turun') if path and abs(delta) >= .75*path else 'rentang'
    locked_key = f'{key}|{regime}' if regime else key
    # Kelompok terpisah: konteks persis, sisa kelompok warna, lalu warna lain.
    # Counter induk sudah mencakup anak; jangan hitung ulang baris regime.
    parent = learned.get(key, (0, 0))
    up, down = learned.get(locked_key, (0, 0)) if regime else parent
    exact = up + down
    def capped(pair, cap):
        weight = min(1, cap / max(1, sum(pair)))
        return pair[0] * weight, pair[1] * weight
    remainder = tuple(max(0, total-local) for total, local in zip(parent, (up, down)))
    near = capped(remainder, 6)
    siblings = [learned.get(f'{family}:{(base.predicted_direction, color)}', (0, 0))
                for color in (-1, 0, 1) if color != closed[-1].direction and base.signal_type]
    far = capped(tuple(sum(pair[i] for pair in siblings) for i in (0, 1)), 6)
    up += near[0] + far[0]
    down += near[1] + far[1]
    n = up + down
    direction = base.predicted_direction
    against = down if direction == 1 else up
    prior_up = prior().get(general, 0.5)
    weighted = (against + 4*(1-prior_up if direction == 1 else prior_up))/(n+4)
    # Batas bawah Wilson (z=1,96) untuk proporsi lawan arah, hanya data broker.
    # Ini penyaring bukti historis, bukan jaminan peluang trade berikutnya.
    z = 1.96
    if n < 4:
        why = 'bukti awal belum cukup'
    else:
        p = against/n
        lower = (p + z*z/(2*n) - z*((p*(1-p)+z*z/(4*n))/n)**.5)/(1+z*z/n)
        if weighted >= .60 and lower > .5:
            direction = -direction
            why = 'bukti historis mendukung lawan arah'
        else:
            why = 'bukti untuk balik belum cukup'
    mode = 'BALIK' if direction != base.predicted_direction else 'IKUTI'
    return CloseSignal(direction, f'{base.reason} • {mode} sebelum klik ({base.signal_type or "dasar"}; '
                       f'pasar: {regime or "belum terukur"}; persis {exact}, pinjaman berbobot '
                       f'{sum(near)+sum(far):.1f}): {up:.1f} naik/{down:.1f} turun berbobot; {why}.',
                       base.signal_type), locked_key


def update(counts, key, direction, score):
    if key and direction in (-1, 1) and score in (-1, 1):
        for group in dict.fromkeys((key, key.partition("|")[0])):
            pair = counts.setdefault(group, [0, 0])
            pair[int(direction * score < 0)] += 1


def recent_policy(base, historical, key, rows):
    """Bandingkan polaritas dasar pada dua blok posisi sejenis yang sudah selesai."""
    _, sep, regime = key.partition('|')
    family = base.learning_family or base.signal_type
    if not base.available or not family:
        return historical
    # Dalam riwayat pendek, arah Higher/Lower bisa bergantian walau pemilih
    # pola yang sama berulang kali salah. Bandingkan *polaritas*, bukan warna.
    if base.learning_family.endswith('-pendek'):
        recent = []
        for row in reversed(rows):
            if (row.learning_key.partition(':')[0] == family and row.broker_score in (-1, 1)
                    and row.base_direction in (-1, 1) and row.direction in (-1, 1)):
                recent.append(row.broker_score * row.direction * row.base_direction)
                if len(recent) == 4:
                    break
        if len(recent) >= 3 and abs(sum(recent)) >= 2:
            sign = 1 if sum(recent) > 0 else -1
            action = 'IKUTI' if sign == 1 else 'BALIK'
            return CloseSignal(sign * base.predicted_direction,
                               f'{base.reason} • Adaptif {action} sebelum klik: {family}, '
                               f'dasar benar {recent.count(1)}/{len(recent)} posisi terverifikasi.', base.signal_type)
    if not sep or not regime:
        return historical
    outcomes = []
    exact = []
    for row in reversed(rows):
        group, _, previous_regime = row.learning_key.partition('|')
        if (previous_regime != regime or group.partition(':')[0] != family
                or row.broker_score not in (-1, 1) or row.direction not in (-1, 1)
                or row.base_direction not in (-1, 1)):
            continue
        # Seandainya mengikuti arah dasar, terlepas dari mode yang benar-benar diklik.
        outcomes.append(row.direction * row.broker_score * row.base_direction)
        if row.learning_key == key and len(exact) < 3:
            exact.append(outcomes[-1])
        if len(outcomes) == 16:
            break
    # Respons cepat memakai konteks persis dalam jendela terbaru, bukan
    # tiga loss sesi yang mungkin berasal dari sinyal/pasar yang berlainan.
    if len(exact) == 3 and abs(sum(exact)) == 3:
        sign = exact[0]
        action = 'IKUTI' if sign == 1 else 'BALIK'
        return CloseSignal(sign * base.predicted_direction,
                           f'{base.reason} • Adaptif cepat: {action} sebelum klik '
                           f'({base.signal_type}; {regime}); 3/3 bukti searah pada konteks persis.',
                           base.signal_type)
    if len(outcomes) < 16:
        return historical
    newer, older = outcomes[:8].count(1), outcomes[8:].count(1)
    if min(older, newer) >= 6:
        sign = 1
    elif max(older, newer) <= 2:
        sign = -1
    else:
        return historical
    def worst(polarity):
        longest = run = 0
        for value in outcomes:
            run = run + 1 if value * polarity < 0 else 0
            longest = max(longest, run)
        return longest
    if worst(sign) > worst(-sign):
        return historical
    action = 'IKUTI' if sign == 1 else 'BALIK'
    return CloseSignal(sign * base.predicted_direction,
                       f'{base.reason} • {action} sebelum klik ({base.signal_type}; {regime}): '
                       f'arah dasar benar {older}/8 lalu {newer}/8; rentetan historis '
                       f'ikut {worst(1)}, balik {worst(-1)}.', base.signal_type)
