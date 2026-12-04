import unittest
from candlelab.loss_switch import LossSwitch
from candlelab.model import CloseSignal


class SwitchTests(unittest.TestCase):
    def test_switches_only_on_loss_relative_to_each_new_base(self):
        rule = LossSwitch()
        for result, base, expected in [(None, 1, 1), (-1, 1, -1), (1, -1, 1),
                                       (None, 1, -1), (0, -1, 1), (-1, -1, -1)]:
            rule.settled(result)
            self.assertEqual(rule.signal(CloseSignal(base)).predicted_direction, expected)
        self.assertFalse(rule.signal(CloseSignal()).available)
