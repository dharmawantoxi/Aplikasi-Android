import unittest
from itertools import product
from candlelab.model import Candle, color_transition


def signal(colors):
    return color_transition([Candle(0, 1, -1, n) for n in colors])


class TransitionTests(unittest.TestCase):
    def test_all_patterns_have_one_direction_and_are_symmetric(self):
        for colors in product((-1, 1), repeat=4):
            direction = signal(colors).predicted_direction
            self.assertIn(direction, (-1, 1))
            self.assertEqual(signal([-n for n in colors]).predicted_direction, -direction)

    def test_alternation_run_and_two_switches(self):
        for pattern, expected in [([1,-1,1,-1],1), ([1,1,-1,-1],-1), ([1,-1,-1,1],-1)]:
            self.assertEqual(signal(pattern).predicted_direction, expected)

    def test_doji_and_window(self):
        self.assertEqual(signal([1,-1,0,1,-1]).predicted_direction, 1)
        self.assertFalse(signal([1]*4+[0]*7).available)
