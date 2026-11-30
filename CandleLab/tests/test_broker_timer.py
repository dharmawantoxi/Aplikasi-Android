import unittest
from candlelab.broker_timer import timer_text


class TimerTests(unittest.TestCase):
    def test_only_complete_countdown(self):
        self.assertEqual(timer_text('00:48\n'), '00:48')
        for value in ('0048', '00:68', 'abc00:48', '', '00:48\n14:54'):
            self.assertEqual(timer_text(value), 'tidak terbaca')
