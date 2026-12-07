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

    def test_always_reverse_each_base_once_and_preserve_wait(self):
        from candlelab.loss_switch import reverse_base
        for kind in ('tembus', 'pola'):
            for direction in (1, -1):
                signal = reverse_base(CloseSignal(direction, 'Uji', kind))
                self.assertEqual((signal.predicted_direction, signal.signal_type), (-direction, kind))
        self.assertFalse(reverse_base(CloseSignal()).available)

    def test_conditional_window_latches_only_for_its_family(self):
        from candlelab.loss_switch import ConditionalReverse
        rule = ConditionalReverse()
        base = CloseSignal(1, '', 'pola', 'panel-1-pendek')
        for score, expected in [(None,-1), (-1,-1), (-1,-1), (0,-1), (-1,1), (1,1), (1,1), (1,-1)]:
            rule.settled(base.learning_family, 1, -1, score)
            self.assertEqual(rule.signal(base).predicted_direction, expected)
            self.assertEqual(rule.signal(CloseSignal(1,'','tembus')).predicted_direction,-1)
        self.assertFalse(rule.signal(CloseSignal()).available)
