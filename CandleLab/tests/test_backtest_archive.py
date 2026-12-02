import unittest
from candlelab.backtest_archive import results


class ArchiveTests(unittest.TestCase):
    def test_shipped_results(self):
        rows = list(results())
        self.assertEqual(len(rows), 47)
        baseline = next(r for r in rows if r[:2] == ('Uji', 'Live'))
        self.assertEqual(baseline[2:7], (5854, 5685, 388, 158, 12))
        self.assertFalse(any(r[-1] == 'Lulus' for r in rows))
