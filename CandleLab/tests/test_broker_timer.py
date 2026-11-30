import unittest
from candlelab.broker_timer import timer_text


class TimerTests(unittest.TestCase):
    def test_only_complete_countdown(self):
        self.assertEqual(timer_text('00:48\n'), '00:48')
        for value in ('0048', '00:68', 'abc00:48', '', '00:48\n14:54'):
            self.assertEqual(timer_text(value), 'tidak terbaca')

    def test_locate_label_not_expiration_or_unrelated_clock(self):
        from candlelab.broker_timer import locate_timer
        header = 'left\ttop\twidth\theight\ttext\n'
        rows = '50\t20\t60\t12\tPURCHASE\n115\t20\t32\t12\tTIME\n75\t35\t48\t18\t00:48\n'
        other = '225\t20\t60\t12\tExpiration\n225\t35\t50\t18\t14:54\n'
        self.assertEqual(locate_timer(header+rows+other, (500, 300)), (70, 30, 128, 58))
        self.assertIsNone(locate_timer(header+other, (500, 300)))
        self.assertIsNone(locate_timer(header+rows+'55\t52\t45\t15\t00:55\n', (500, 300)))
