import unittest
from candlelab.local_ai import predict, features
from candlelab.model import Candle, CloseSignal
from candlelab.positions import Position


class LocalAITests(unittest.TestCase):
    def test_verified_labels_only_and_cold_start(self):
        base = CloseSignal(1, 'dasar')
        v = features([Candle(1, 2, 1, 2)], base)
        rows = [Position('s', '', 1, broker_score=k, ai_features=v) for k in (-1, -1, None, 0)]
        self.assertEqual(predict(v, rows, base).predicted_direction, 1)
        rows.append(Position('s', '', -1, broker_score=1, ai_features=v))
        self.assertEqual(predict(v, rows, base).predicted_direction, -1)
        self.assertFalse(predict((), rows, CloseSignal()).available)
