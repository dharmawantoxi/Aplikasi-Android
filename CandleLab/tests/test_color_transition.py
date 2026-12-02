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

    def test_close_strategy_covers_all_patterns_and_quartiles(self):
        from candlelab.model import pattern_close
        for colors in product((-1, 1), repeat=4):
            for bucket, close in enumerate((1, 2, 4, 8)):
                bars = [Candle(4-d, 8, 0, 4) for d in colors[:-1]]
                bars.append(Candle(close-colors[-1]/2, max(8, close-colors[-1]/2), 0, close))
                answer = pattern_close(bars)
                self.assertIn(answer.predicted_direction, (-1, 1))
                self.assertIn(f'{bucket+1}/4', answer.reason)
                if colors == (1, 1, 1, 1):
                    self.assertEqual(answer.predicted_direction, (-1, 1, 1, -1)[bucket])
        self.assertFalse(pattern_close([Candle(1, 1, 1, 1)]*10).available)
