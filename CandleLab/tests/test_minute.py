import unittest

from candlelab.minute import MinuteGate


class MinuteTests(unittest.TestCase):
    def test_one_signal_and_one_direction_click_per_minute(self):
        gate = MinuteGate()
        frames = [(55, 'HHMMH'), (57, 'HHMMH'), (61, 'HMMHM'), (63, 'HMMHM'),
                  (65, 'MMHMH'), (67, 'MMHMH'), (82, 'MMHMH')]
        self.assertEqual([gate.observe(t, h) for t, h in frames],
                         [False, False, True, False, False, False, False])
        self.assertTrue(gate.can_enter(64, 8, -1))
        for now, last in [(64, 1), (69, -1), (121, -1)]:
            self.assertFalse(gate.can_enter(now, 8, last))

    def test_skip_without_fresh_unambiguous_transition(self):
        for t, history in [(61, 'HHMMH'), (61, 'MMHHH'), (121, 'HHMMHM'), (72, 'HHMMHM')]:
            gate = MinuteGate(10)
            for sec, seq in [(55, 'HHMMH'), (57, 'HHMMH'), (t, history), (t + 2, history)]:
                self.assertFalse(gate.observe(sec, seq))

    def test_four_closed_plus_one_forming_is_enough(self):
        gate = MinuteGate()
        for t, seq in [(55, 'HHMM'), (57, 'HHMM')]:
            self.assertFalse(gate.observe(t, seq))
        self.assertTrue(gate.observe(61, 'HMMH'))
        self.assertTrue(gate.can_enter(64, 8, -1))

    def test_noisy_left_edge_does_not_block_confirmed_recent_shift(self):
        gate = MinuteGate()
        for t, seq in [(55, 'HHHMMHMHH'), (57, 'MHHMMHMHH')]:
            self.assertFalse(gate.observe(t, seq))
        self.assertTrue(gate.observe(61, 'HHMMHMHHM'))

    def test_unstable_final_reference_cannot_trigger_fast_click(self):
        gate = MinuteGate()
        for t, seq in [(55, 'HHMM'), (57, 'HHMM'), (59, 'HMMM'), (61, 'HMMH')]:
            self.assertFalse(gate.observe(t, seq))

    def test_badge_waits_after_missed_minute_then_accepts_fresh_signal(self):
        gate = MinuteGate()
        for t, history in [(55, 'HHMM'), (57, 'HHMM'), (61, 'HMMH')]:
            gate.observe(t, history)
        self.assertTrue(gate.has_current_signal(119))
        self.assertFalse(gate.has_current_signal(120))
        for t, history in [(175, 'HMMH'), (177, 'HMMH'), (181, 'MMHM')]:
            gate.observe(t, history)
        self.assertTrue(gate.has_current_signal(181))

    def test_geometry_on_repeated_colour(self):
        old = tuple(zip(range(0, 60, 10), [5, 12, 8, 16, 6, 1]))
        for new, expected in [
                (old, False),
                (old + ((60, 3),), True),
                (old[1:] + ((60, 3),), True),
                (tuple(zip(range(0, 60, 10), [12, 8, 16, 6, 9, 2])), True),
                (tuple(zip(range(0, 60, 10), [9, -3, 1, -17, 8, 6])), False)]:
            gate = MinuteGate()
            for t in (55, 57):
                gate.observe(t, 'H'*8, old)
            self.assertEqual(gate.observe(61, 'H'*8, new), expected)
            self.assertFalse(gate.observe(63, 'H'*8, new))

    def test_uniform_append_with_fixed_trace_length(self):
        old = tuple((x, 5) for x in range(0, 80, 10))
        for early, expected in [(old, False), (old[1:] + ((80, 5),), True)]:
            gate = MinuteGate()
            gate.observe(55, 'HHHHHHHH', old)
            gate.observe(57, 'HHHHHHHH', old)
            self.assertEqual(gate.observe(60, 'HHHHHHHH', early), expected)

    def test_left_noise_with_stable_right_bodies(self):
        gate = MinuteGate()
        old = tuple(zip(range(0, 70, 10), [8, -9, 7, 15, 6, 12, 1]))
        gate.observe(55, 'HMHHHH', old)
        gate.observe(57, 'MHHHH', old[1:])
        self.assertFalse(gate.observe(60, 'MHHHH', old[1:]))
        self.assertTrue(gate.observe(62, 'MHHHHH', old[1:] + ((70, 4),)))
        self.assertTrue(gate.used_geometry)
        self.assertFalse(gate.observe(64, 'MHHHHH', old[1:] + ((70, 5),)))

    def test_entry_limit_applies_to_confirmation_and_click(self):
        for limit in (1, 15, 30):
            for delay, expected in ((limit, True), (limit + 0.01, False)):
                gate = MinuteGate(limit)
                gate.observe(55, 'HHMM')
                gate.observe(57, 'HHMM')
                self.assertEqual(gate.observe(60 + delay, 'HMMH'), expected)
                self.assertEqual(gate.can_enter(60 + delay, 99, -1), expected)
                self.assertFalse(gate.can_enter(60 + limit + 0.1, 99, -1))

class DirectClockTests(unittest.TestCase):
    def test_no_reference_but_window_and_deduplication_remain(self):
        gate = MinuteGate(10)
        self.assertFalse(gate.observe_clock(61, 0))
        self.assertTrue(gate.observe_clock(62, 2))
        self.assertFalse(gate.observe_clock(63, 5))
        self.assertFalse(gate.observe_clock(132, 6))
        self.assertTrue(gate.observe_clock(181, 3))

class ObserveFirstTests(unittest.TestCase):
    def test_samples_then_one_signal_and_reset(self):
        gate = MinuteGate()
        for t, ready in [(60, False), (60, False), (62, False), (64, True)]:
            self.assertEqual(gate.sample_forming(t, (1,2,0,1)), ready)
        self.assertEqual([s for s,_ in gate.samples], [0,2,4])
        self.assertTrue(gate.observe_clock(64, 1))
        self.assertFalse(gate.sample_forming(66, (1,2,0,2)))
        self.assertTrue(gate.sample_forming(146, (3,4,2,3)))
        self.assertEqual(len(gate.samples), 1)
