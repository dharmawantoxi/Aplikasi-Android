import unittest

from candlelab.history import PendingClick, history_candidates
from candlelab.positions import Position


class HistoryMatchingTests(unittest.TestCase):
    def test_consecutive_same_direction(self):
        older = PendingClick.at_click(9, 109, Position('s', '22:38:09', -1))
        newer = PendingClick.at_click(62, 162, Position('s', '22:39:02', -1))
        pending = [older, newer]
        self.assertEqual(history_candidates(pending, 163, -1), [older])
        pending.remove(older)
        self.assertEqual(history_candidates(pending, 224, -1), [newer])

    def test_do_not_guess_overlapping_mature_clicks_or_expired_click(self):
        first = PendingClick.at_click(20, 120, Position('s', 'a', 1))
        second = PendingClick.at_click(63, 163, Position('s', 'b', 1))
        self.assertEqual(history_candidates([first], 159, 1), [])
        self.assertEqual(history_candidates([first, second], 221, 1), [first, second])
        self.assertEqual(history_candidates([first], 240, 1), [])
        self.assertEqual(history_candidates([second], 221, -1), [])
