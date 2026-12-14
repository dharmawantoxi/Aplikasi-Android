import unittest
from candlelab.positions import Position, session_result


class PositionTests(unittest.TestCase):
    def test_both_directions_and_ties(self):
        rows = [Position('a', str(i), d) for i, d in enumerate([1, -1, 1, 1])]
        for row, expiry in zip(rows, ['1,01', '1.01', '1.000']):
            row.settle('1', expiry)
        self.assertEqual([r.score() for r in rows], [1, -1, 0, None])
        self.assertIn('50.0%', session_result(rows, 'a'))
        self.assertNotIn('%', session_result(rows, 'b'))

    def test_bad_price_does_not_change_pair(self):
        row = Position('a', '12:00', -1)
        for value in ('NaN', 'Infinity', '-1', 'abc'):
            with self.assertRaises(ValueError):
                row.settle('1', value)
        self.assertIsNone(row.score())

    def test_compare_follow_vs_reverse_on_identical_positions(self):
        rows = [Position('a', str(i), -1, broker_score=score, base_direction=1)
                for i, score in enumerate([1, 1, None, 0, 1, 1, 1, -1])]
        summary = session_result(rows, 'a')
        self.assertIn('Adaptif: 5W/1L • ≥5: 0, maks 1', summary)
        self.assertIn('Ikuti dasar: 1W/5L • ≥5: 1, maks 5', summary)
        self.assertIn('Balik dasar: 5W/1L • ≥5: 0, maks 1', summary)

    def test_pattern_candidate_score_is_relative_to_clicked_direction(self):
        rows = [Position('baru', '01', -1, broker_score=1, base_direction=1, pattern_direction=-1),
                Position('baru', '02', -1, broker_score=-1, base_direction=1, pattern_direction=1)]
        self.assertIn('Balik pola saja: 2W/0L', session_result(rows, 'baru'))
        rows[0].pattern_direction = 0
        self.assertNotIn('Balik pola saja:', session_result(rows, 'baru'))

    def test_flip_evidence_includes_unexecuted_proposals_not_unknown_results(self):
        from candlelab.positions import flip_evidence
        rows = [Position('s', str(i), 1, broker_score=v, learning_key='pola:(1, 1)|rentang',
                         base_direction=1, proposed_direction=-1, adaptive_direction=1)
                for i,v in enumerate([1, 1, -1, None, 0, 1])]
        self.assertEqual(flip_evidence(rows, 'pola:(1, 1)|tren naik'), (1,3))
        self.assertEqual(flip_evidence(rows, 'tembus:(1, 1)'), (0,0))
        rows[0].adaptive_direction = rows[2].adaptive_direction = -1
        self.assertIn('1 loss menjadi win; 1 win menjadi loss', session_result(rows, 's'))

class QuoteAgeTests(unittest.TestCase):
    def test_boundaries_verified_clicks_and_session(self):
        from candlelab.online_ai import GEMINI
        session = 'baru • ' + GEMINI
        def row(age, score, click='10:01:15', s=session):
            return Position(s, '', 1, broker_score=score, online_click_time=click, click_delay_seconds=age)
        rows = [row(5, 1), row(5.01, -1), row(15, 1), row(15.01, 0), row(None, -1),
                row(1, None), row(2, 1, ''), row(3, -1, s='lama')]
        summary = session_result(rows, session)
        for expected in ('≤5 dtk: n=1, 1W/0L/0D (100.0%)', '>5–15 dtk: n=2, 1W/1L/0D (50.0%)',
                         '>15 dtk: n=1, 0W/0L/1D (—)', 'jeda tidak tersedia: 1'):
            self.assertIn(expected, summary)

class QuoteVerdictTests(unittest.TestCase):
    def test_history_remains_authoritative_for_both_directions_and_draw(self):
        from candlelab.online_ai import GEMINI, verified_feedback
        for side, score, conflict in [(1,1,False),(-1,1,True),(1,-1,True),(1,0,True)]:
            row = Position('s • '+GEMINI, '', side, online_click_time='12:00:14', broker_score=score,
                           click_quote=(14,'1.000010'), expiry_quote=(59,'1.000015'))
            text, = verified_feedback([row], GEMINI, row.session)
            self.assertEqual('tidak sesuai hasil History' in text, conflict)
            self.assertTrue(text.endswith({1:'BENAR (WIN)',-1:'SALAH (LOSS)',0:'SERI (DRAW)'}[score]))
