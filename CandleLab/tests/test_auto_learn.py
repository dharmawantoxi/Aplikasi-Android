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
        for _ in range(19):
            auto_learn.update(counts, key, 1, -1)
        auto_learn.update(counts, key, -1, None)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, 1)
        auto_learn.update(counts, key, -1, 1)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, -1)
