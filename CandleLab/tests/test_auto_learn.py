import unittest
from candlelab import auto_learn
from candlelab.model import Candle, CloseSignal


class LearnerTests(unittest.TestCase):
    def test_learn_from_direction_not_stake(self):
        counts = {}
        bars = [Candle(1, 2, 1, 2)]
        base = CloseSignal(1, 'Dasar')
        signal, key = auto_learn.decide(base, bars, counts)
        self.assertIn(key, auto_learn.prior())
        self.assertEqual(signal.predicted_direction, 1)
        for _ in range(3):
            auto_learn.update(counts, key, 1, -1)
        auto_learn.update(counts, key, -1, None)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, 1)
        for _ in range(4):
            auto_learn.update(counts, key, -1, 1)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, -1)

    def test_pre_entry_separates_pattern_and_breakout(self):
        closed = [Candle(1, 2, 1, 2)]
        counts = {'(1, 1)': [0, 100], 'tembus:(1, 1)': [2, 20]}
        for kind, expected in [('tembus', -1), ('pola', 1)]:
            decision, key = auto_learn.decide(CloseSignal(1, '', kind), closed, counts)
            self.assertEqual(decision.predicted_direction, expected)
            self.assertEqual(key, kind + ':(1, 1)')

    def test_regime_locked_before_outcome_and_no_double_count(self):
        bars = [Candle(i, i+1, i, i+1) for i in range(5)]
        base = CloseSignal(1, '', 'pola')
        parent = 'pola:(1, 1)'
        counts = {parent: [10, 50], parent+'|tren naik': [16, 4]}
        decision, key = auto_learn.decide(base, bars, counts)
        self.assertEqual(decision.predicted_direction, 1)
        self.assertEqual(key, parent+'|tren naik')
        auto_learn.update(counts, key, -1, -1)
        self.assertEqual(counts[key], [17, 4])
        self.assertEqual(counts[parent], [11, 50])
        counts[parent] = [7, 13]
        counts[key] = [7, 13]  # mayoritas saja belum cukup
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, 1)
        counts[key] = [3, 17]
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, -1)

    def test_sparse_group_borrows_without_future_outcome(self):
        bars = [Candle(i, i+1, i, i+1) for i in range(5)]
        counts = {'pola:(1, -1)': [0, 15]}
        signal, key = auto_learn.decide(CloseSignal(1, '', 'pola'), bars, counts)
        self.assertEqual(signal.predicted_direction, -1)
        self.assertNotIn(key, counts)
        auto_learn.update(counts, key, signal.predicted_direction, -1)
        self.assertEqual(counts[key], [1, 0])
        self.assertEqual(signal.predicted_direction, -1)
