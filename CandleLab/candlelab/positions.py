"""Jurnal prospektif posisi demo; harga berasal dari riwayat broker, bukan piksel."""
from dataclasses import dataclass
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

    def settle(self, entry, expiry):
        a, b = price(entry), price(expiry)
        self.entry, self.expiry = str(a), str(b)

    def score(self):
        if not self.entry or not self.expiry:
            return self.broker_score
        a, b = price(self.entry), price(self.expiry)
        return self.direction * ((b > a) - (b < a))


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
        comparison = ('\nPosisi dinilai yang sama (seri/netral dilewati):\n' + ('Aktual: ' if strategy == 'Balik pola saja' else 'Adaptif: ') + summary(actual)
                      + '\nIkuti dasar: ' + summary(follow) + '\nBalik dasar: ' + summary([-v for v in follow]))
        judged = [r for r in rows if r.session == session and r.base_direction in (-1, 1) and r.score() is not None]
        if all(r.pattern_direction in (-1, 1) for r in judged):
            series = [r.score()*r.direction*r.pattern_direction for r in judged]
            comparison += '\nBalik pola saja: ' + summary(series) + f' ({pct(series.count(1))})'
    return (f'{strategy}: {wins} benar, {losses} salah ({pct(wins)})  •  '
            f'Arah terbalik: {losses} benar, {wins} salah ({pct(losses)})\n'
            f'Seri {ties} (di luar akurasi)  •  Belum diisi {scores.count(None)}' + comparison)
