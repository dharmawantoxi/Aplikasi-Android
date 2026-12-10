import io
import json
import unittest
from unittest.mock import patch
from candlelab.model import Candle
from candlelab.online_ai import GPT, GEMINI, predict


class OnlineTests(unittest.TestCase):
    @patch.dict('os.environ', {'OPENAI_API_KEY':'test', 'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_formats_and_rejection(self, opener):
        for provider, payload, expected in [(GPT, {'choices':[{'message':{'content':'HIGHER'}}]}, 1),
                (GEMINI, {'candidates':[{'content':{'parts':[{'text':'YAKIN LOWER|MOMENTUM'}]}}]}, -1), (GPT, {}, 0)]:
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            self.assertEqual(predict(provider, [Candle(1,2,1,2)], True, 2, ("LOWER: SALAH (LOSS)",), "12:01:03").predicted_direction, expected)
            if provider == GEMINI:
                request = opener.return_value.open.call_args.args[0]
                text = json.loads(request.data)['contents'][0]['parts'][0]['text']
                self.assertIn('12:01:03', text)
                self.assertIn('Tentukan sendiri metode', text)
                self.assertNotIn('balik', text.lower())
                self.assertIn('Keputusan arah sepenuhnya milikmu', text)
                self.assertIn('arah harga dapat tampak acak', text)
                self.assertIn('salah tebak beruntun', text)
                self.assertTrue(request.full_url.endswith("/models/gemini-3.5-flash-lite:generateContent"))

    def test_verified_feedback_filters_provider_pending_and_ties(self):
        from candlelab.online_ai import verified_feedback
        from candlelab.positions import Position
        rows = [Position('s • ' + GPT, '', 1, broker_score=1) for _ in range(5)]
        for provider, score in [(GPT, -1), (GPT, None), (GPT, 0), (GEMINI, 1)]:
            rows.append(Position('s • ' + provider, '', -1, broker_score=score))
        self.assertEqual(verified_feedback(rows, GPT, "s • " + GPT), ('HIGHER: BENAR (WIN)',)*3 + ('LOWER: SALAH (LOSS)', 'LOWER: SERI (DRAW)'))
        self.assertEqual(verified_feedback(rows, GEMINI, "s • " + GEMINI), ('LOWER: BENAR (WIN)',))

    def test_previous_context_is_pre_entry_and_only_sent_once_verified(self):
        from candlelab.online_ai import snapshot, verified_feedback
        from candlelab.positions import Position
        bars = [Candle(i, i+1, i, i+1) for i in range(12)]
        row = Position('s • ' + GEMINI, '12:01:03', 1, online_click_time='12:01:12', online_ohlc=snapshot(bars), online_forming=True,
                       click_delay_seconds=9.2)
        bars.clear()
        self.assertEqual(len(row.online_ohlc), 10)
        self.assertEqual(verified_feedback([row], GEMINI, row.session), ())
        row.broker_score = -1
        example, = verified_feedback([row], GEMINI, row.session)
        self.assertIn("Chart dibaca 12:01:03, klik 12:01:12", example)
        self.assertIn(json.dumps(row.online_ohlc), example)
        self.assertIn('berjalan, jeda data-ke-klik 9.2 detik → HIGHER: SALAH (LOSS)', example)

    def test_wait_for_actual_verified_click_in_current_session(self):
        from candlelab.online_ai import wait_for_result
        from candlelab.positions import Position
        row = Position('s', '', -1)
        self.assertFalse(wait_for_result([row], 's', False, None))
        self.assertTrue(wait_for_result([row], 's', True, None))
        row.online_click_time = '10:00:03'
        self.assertTrue(wait_for_result([row], 's', False, True))
        self.assertFalse(wait_for_result([row], 'new', True, True))
        for result in (1, -1, 0):
            row.broker_score = result
            self.assertFalse(wait_for_result([row], 's', True, True))

    @patch('candlelab.online_ai.build_opener')
    def test_other_providers(self, opener):
        from candlelab.online_ai import DEEPSEEK, CLAUDE, MISTRAL, KEYS
        for provider, host in [(DEEPSEEK, 'api.deepseek.com'), (CLAUDE, 'api.anthropic.com'), (MISTRAL, 'api.mistral.ai')]:
            payload = ({'content':[{'type':'text','text':'HIGHER'}]} if provider == CLAUDE else
                       {'choices':[{'message':{'content':'HIGHER'}}]})
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            with patch.dict('os.environ', {KEYS[provider]:'test'}, clear=True):
                self.assertEqual(predict(provider, [Candle(1,2,1,2)], True, 3).predicted_direction, 1)
            req = opener.return_value.open.call_args.args[0]
            self.assertEqual(req.host, host)
            self.assertEqual(req.get_header('X-api-key' if provider == CLAUDE else 'Authorization'),
                             'test' if provider == CLAUDE else 'Bearer test')

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_post_loss_requires_explicit_confirmation(self, opener):
        loss = ('HIGHER: SALAH (LOSS)',)
        for feedback, reply, direction in [(loss, 'TUNGGU', 0), (loss, 'HIGHER', 0),
                (loss, 'YAKIN HIGHER', 1), (loss + ('LOWER: BENAR (WIN)',), 'LOWER', -1)]:
            payload = {'candidates':[{'content':{'parts':[{'text':reply if reply == 'TUNGGU' else reply+'|MOMENTUM'}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            signal = predict(GEMINI, [Candle(1,2,1,2)], True, 2, feedback)
            self.assertEqual(signal.predicted_direction, direction)
            if direction == 0:
                expected = "Gemini memilih TUNGGU" if reply == "TUNGGU" else "Jawaban Gemini tidak sesuai format"
                self.assertIn(expected, signal.reason)
            prompt = json.loads(opener.return_value.open.call_args.args[0].data)['contents'][0]['parts'][0]['text']
            self.assertEqual('TUNGGU' in prompt, feedback == loss)
            self.assertEqual('putuskan sendiri apakah metode' in prompt, feedback == loss)

    def test_duration_tracks_real_waits_not_errors(self):
        from candlelab.online_ai import GeminiWait
        from candlelab.model import CloseSignal
        state = GeminiWait()
        state.record(CloseSignal(signal_type='gemini_tunggu'), 100)
        state.record(CloseSignal(reason='timeout'), 165)
        state.record(CloseSignal(signal_type='gemini_tunggu'), 230)
        self.assertIn('2 keputusan TUNGGU; 3 menit 1 detik', state.summary(281))
        state.record(CloseSignal(1), 285)
        self.assertEqual(state.count, 2)  # riwayat menunggu sampai hasil baru

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_after_repeated_wait_gemini_can_wait_or_confirm(self, opener):
        for reply, direction in [('LOWER', 0), ('YAKIN LOWER', -1), ('TUNGGU', 0), ('YAKIN HIGHER', 1)]:
            payload = {'candidates':[{'content':{'parts':[{'text':reply if reply == 'TUNGGU' else reply+'|MOMENTUM'}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            signal = predict(GEMINI, [Candle(1,2,1,2)], True, 2, ('HIGHER: SALAH (LOSS)',), wait_summary='3 keputusan TUNGGU')
            self.assertEqual(signal.predicted_direction, direction)
            prompt = json.loads(opener.return_value.open.call_args.args[0].data)['contents'][0]['parts'][0]['text']
            self.assertIn('HIGHER: SALAH (LOSS)', prompt)
            self.assertIn('3 keputusan TUNGGU', prompt)
            if reply == 'TUNGGU':
                self.assertEqual(signal.signal_type, 'gemini_tunggu')
            self.assertIn('putuskan sendiri apakah metode', prompt)

    def test_restart_gemini_does_not_replay_previous_loss(self):
        from candlelab.online_ai import verified_feedback
        from candlelab.positions import Position
        old, new = ('lama • ' + GEMINI, 'baru • ' + GEMINI)
        rows = [Position(old, '', -1, broker_score=-1)]
        self.assertEqual(verified_feedback(rows, GEMINI, new), ())
        rows.append(Position(new, '', 1, broker_score=1))
        self.assertEqual(verified_feedback(rows, GEMINI, new), ('HIGHER: BENAR (WIN)',))
        self.assertEqual(rows[0].broker_score, -1)

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_keep_winner_allow_same_or_different_after_loss(self, opener):
        from candlelab.positions import Position
        from candlelab.online_ai import verified_feedback
        session = 's • ' + GEMINI
        row = Position(session, '', 1, online_method='KONTRAKSI VOLATILITAS')
        for score, method, valid in [(1,'KONTRAKSI VOLATILITAS',True), (1,'PERCEPATAN CLOSE',False),
                                     (-1,'KONTRAKSI VOLATILITAS',True), (-1,'PERCEPATAN CLOSE',True)]:
            row.broker_score = score
            reply = ('YAKIN ' if score < 0 else '') + 'LOWER|' + method
            payload = {'candidates':[{'content':{'parts':[{'text':reply}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            signal = predict(GEMINI, [Candle(1,2,1,2)], True, 2, verified_feedback([row], GEMINI, session))
            self.assertEqual(signal.available, valid)
            self.assertEqual(signal.online_method, method if valid else '')
