import unittest

from candlelab.model import Candle, pattern_close, trend_breakout


def bars(values):
    return [Candle(v-.25, v+.5, v-.5, v) for v in values]


class BreakoutTests(unittest.TestCase):
    def test_break_at_efficiency_threshold_in_both_directions(self):
        for sign in (1, -1):
            # net 6, path 8 -> tepat 0,75
            candles = bars([sign*v for v in (10, 13, 12, 14, 16, 18)])
            signal = trend_breakout(candles, True)
            self.assertEqual(signal.predicted_direction, sign)
            self.assertIn('Tembus', signal.reason)

    def test_fallback_keeps_forming_preference(self):
        for values in ((1,2,3,4,5,5.5), (1,2,3,4,5,0), (1,2,1,2,1,4),
                       (2,2,2,2,2,4), (1,2,3,4,9)):
            candles = bars(values)
            for exclude in (False, True):
                self.assertEqual(trend_breakout(candles, exclude),
                                 pattern_close(candles[:-1] if exclude else candles))

    def test_range_breakout_on_choppy_chart_and_at_boundary(self):
        from candlelab.model import range_breakout
        for sign in (1, -1):
            candles = bars([sign*v for v in (8, 4, 8, 4, 8, 10)])
            self.assertEqual(range_breakout(candles).predicted_direction, sign)
        candles = bars((8, 4, 8, 4, 8, 8.5))
        self.assertEqual(range_breakout(candles), pattern_close(candles))
        self.assertEqual(range_breakout(candles, True), pattern_close(candles[:-1]))

    def test_pattern_only_reverses_color_not_breakout_or_wait(self):
        from candlelab.model import CloseSignal, pattern_only_reverse
        for direction in (1, -1):
            pattern = CloseSignal(direction, 'Pola', 'pola')
            self.assertEqual(pattern_only_reverse(pattern).predicted_direction, -direction)
            breakout = CloseSignal(direction, 'Tembus', 'tembus')
            self.assertEqual(pattern_only_reverse(breakout), breakout)
        self.assertFalse(pattern_only_reverse(CloseSignal()).available)
