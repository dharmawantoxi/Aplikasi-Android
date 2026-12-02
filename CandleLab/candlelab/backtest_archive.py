"""Arsip tetap, tidak pernah disalin ke riwayat posisi atau akun pengguna."""
from contextlib import closing
from pathlib import Path
import sqlite3


def results():
    path = Path(__file__).resolve().with_name('backtest_seed.sqlite3')
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
        rows = db.execute('SELECT tahap,aturan,menang,kalah,seri,rentetan,terpanjang FROM hasil '
                          "ORDER BY CASE tahap WHEN 'Uji' THEN 0 WHEN 'Penuh' THEN 1 ELSE 2 END, rentetan,aturan").fetchall()
    baseline = {stage: longest for stage, rule, *_, longest in rows if rule == 'Live'}
    for stage, rule, wins, losses, ties, runs, longest in rows:
        rate = runs * 1000 / (wins + losses)
        status = ('Seleksi saja' if stage == 'Seleksi' else 'Lulus' if rate <= 7 and longest <= baseline[stage]
                  else 'Tidak lulus')
        yield stage, rule, wins, losses, ties, runs, longest, rate, status
