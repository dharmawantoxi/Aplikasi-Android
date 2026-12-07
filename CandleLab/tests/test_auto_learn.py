import unittest
from candlelab import auto_learn
from candlelab.model import Candle, CloseSignal


class LearnerTests(unittest.TestCase):
    def test_learn_from_direction_not_stake(self):
        counts = {}
        bars = [Candle(1, 2, 1, 2)]
        base = CloseSignal(1, 'Dasar')
        signal, key = auto_learn.decide(base, bars, counts)
        self.assertIn(key, auto_learn.prior())
        self.assertEqual(signal.predicted_direction, 1)
        for _ in range(3):
            auto_learn.update(counts, key, 1, -1)
        auto_learn.update(counts, key, -1, None)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, 1)
        for _ in range(4):
            auto_learn.update(counts, key, -1, 1)
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, -1)

    def test_pre_entry_separates_pattern_and_breakout(self):
        closed = [Candle(1, 2, 1, 2)]
        counts = {'(1, 1)': [0, 100], 'tembus:(1, 1)': [2, 20]}
        for kind, expected in [('tembus', -1), ('pola', 1)]:
            decision, key = auto_learn.decide(CloseSignal(1, '', kind), closed, counts)
            self.assertEqual(decision.predicted_direction, expected)
            self.assertEqual(key, kind + ':(1, 1)')

    def test_regime_locked_before_outcome_and_no_double_count(self):
        bars = [Candle(i, i+1, i, i+1) for i in range(5)]
        base = CloseSignal(1, '', 'pola')
        parent = 'pola:(1, 1)'
        counts = {parent: [10, 50], parent+'|tren naik': [16, 4]}
        decision, key = auto_learn.decide(base, bars, counts)
        self.assertEqual(decision.predicted_direction, 1)
        self.assertEqual(key, parent+'|tren naik')
        auto_learn.update(counts, key, -1, -1)
        self.assertEqual(counts[key], [17, 4])
        self.assertEqual(counts[parent], [11, 50])
        counts[parent] = [7, 13]
        counts[key] = [7, 13]  # mayoritas saja belum cukup
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, 1)
        counts[key] = [3, 17]
        self.assertEqual(auto_learn.decide(base, bars, counts)[0].predicted_direction, -1)

    def test_sparse_group_borrows_without_future_outcome(self):
        bars = [Candle(i, i+1, i, i+1) for i in range(5)]
        counts = {'pola:(1, -1)': [0, 15]}
        signal, key = auto_learn.decide(CloseSignal(1, '', 'pola'), bars, counts)
        self.assertEqual(signal.predicted_direction, -1)
        self.assertNotIn(key, counts)
        auto_learn.update(counts, key, signal.predicted_direction, -1)
        self.assertEqual(counts[key], [1, 0])
        self.assertEqual(signal.predicted_direction, -1)

    def test_recent_policy_two_blocks_without_lookahead(self):
        from candlelab.positions import Position
        base = CloseSignal(1, 'Pola', 'pola')
        key = 'pola:(1, 1)|rentang'
        rows = []
        for i in range(16):
            side = 1 if i % 2 else -1
            # Klik aktual selalu kebalikan arah dasar historis.
            rows.append(Position('a', str(i), -side, broker_score=1, base_direction=side,
                                 learning_key=f'pola:({side}, -1)|rentang'))
        locked = auto_learn.recent_policy(base, base, key, rows[:-1])
        self.assertEqual(locked, base)
        for attr, bad in [('learning_key','tembus:(1, 1)|rentang'), ('learning_key','pola:(1, 1)|tren naik'),
                          ('broker_score', None), ('broker_score', 0)]:
            old = getattr(rows[-1], attr)
            setattr(rows[-1], attr, bad)
            self.assertEqual(auto_learn.recent_policy(base, base, key, rows), base)
            setattr(rows[-1], attr, old)
        self.assertEqual(auto_learn.recent_policy(base, base, key, rows).predicted_direction, -1)
        for row in rows[-8:]:
            row.broker_score = -1
        self.assertEqual(auto_learn.recent_policy(base, base, key, rows), base)
        for row in rows:
            row.broker_score = -1
        self.assertEqual(auto_learn.recent_policy(base, CloseSignal(-1), key, rows).predicted_direction, 1)

    def test_fast_exact_evidence_and_recovery(self):
        from candlelab.positions import Position
        base = CloseSignal(1, 'Pola', 'pola')
        key = 'pola:(1, -1)|rentang'
        rows = []
        def decision():
            return auto_learn.recent_policy(base, base, key, rows).predicted_direction
        for i, (side, result, group) in enumerate([
            (-1, 1, key), (1, -1, key), (1, -1, 'pola:(1, 1)|rentang'),
            (1, 0, key), (1, None, key), (-1, 1, key), (1, 1, key),
        ]):
            rows.append(Position('s', str(i), side, broker_score=result,
                                 learning_key=group, base_direction=1))
            self.assertEqual(decision(), -1 if i == 5 else 1)

    def test_sparse_panel_reacts_across_directions_only_after_settlement(self):
        from candlelab.positions import Position
        base = CloseSignal(1, 'Pola', 'pola', 'panel-1-pendek')
        key = 'panel-1-pendek:(1, 1)|rentang'
        rows = [Position('s', str(i), side, base_direction=side,
                         broker_score=score, learning_key=f'panel-1-pendek:({side}, 1)|rentang')
                for i,(side,score) in enumerate([(1,-1),(-1,-1),(1,None)])]
        def choose():
            return auto_learn.recent_policy(base, base, key, rows).predicted_direction
        rows.append(Position('s','x',1,base_direction=1,broker_score=-1,
                             learning_key='panel-1-teruji:(1, 1)|rentang'))
        self.assertEqual(choose(), 1)
        rows[2].broker_score = -1
        self.assertEqual(choose(), -1)
        for row in rows[:3]:
            row.broker_score = 1
        self.assertEqual(choose(), 1)
