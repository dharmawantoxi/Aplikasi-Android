import unittest

from candlelab.model import Candle, CloseSignal
from candlelab.panel_pattern import choose_pattern


class PanelPatternTests(unittest.TestCase):
    def test_orders_are_selected_from_closed_history(self):
        for order, tail in [(1, [-1]*4), (2, [-1, 1, -1, -1]), (3, [1, -1, -1, -1])]:
            closed = [Candle(0, 1, -1, d) for d in [-1]*6 + tail]
            signal = choose_pattern(closed, closed, 60, CloseSignal())
            self.assertIn(f'otomatis {order} candle', signal.reason)
            self.assertTrue(signal.available)

    def test_fallback_and_breakout(self):
        for kind in ['pola', 'tembus']:
            fallback = CloseSignal(1, 'Dasar', kind)
            self.assertEqual(choose_pattern([], [], 60, fallback).predicted_direction, 1)
            if kind == 'tembus':
                self.assertIs(choose_pattern([], [], 60, fallback), fallback)
