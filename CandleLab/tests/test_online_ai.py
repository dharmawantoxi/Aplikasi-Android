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
                (GEMINI, {'candidates':[{'content':{'parts':[{'text':'LOWER|MOMENTUM|30'}]}}]}, -1), (GPT, {}, 0)]:
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            self.assertEqual(predict(provider, [Candle(1,2,1,2)], True, 2, ("LOWER: SALAH (LOSS)",), "12:01:03", loss_streak=2, display_price="14189.20").predicted_direction, expected)
            if provider == GEMINI:
                request = opener.return_value.open.call_args.args[0]
                text = json.loads(request.data)['contents'][0]['parts'][0]['text']
                self.assertIn('Saat ini 2 LOSS beruntun. Jika posisi berikutnya salah, itu menjadi LOSS ke-3. Bedakan bukti harga dari dugaan', text)
                self.assertIn('dari bacaan terakhir sampai detik klik, lalu dari klik sampai expiry', text)
                self.assertIn('Harga saat klik belum diketahui', text)
                self.assertIn('perubahan harga berjalan yang bisa mengubah keputusanmu', text)
                self.assertIn('12:01:03', text)
                self.assertIn('Tentukan sendiri metode', text)
                self.assertNotIn('balik', text.lower())
                self.assertIn('Keputusan arah sepenuhnya milikmu', text)
                self.assertIn('binary option (opsi biner) berdurasi 1 menit (M1)', text)
                self.assertIn('60 - detik klik', text)
                self.assertIn('detik 15, tersisa 45 detik hingga expiry', text)
                self.assertIn('arah harga dapat tampak acak', text)
                self.assertIn('menghindari 4 LOSS berturut-turut', text)
                self.assertIn('Setelah 3 LOSS berturut-turut yang terverifikasi', text)
                self.assertTrue(request.full_url.endswith("/models/gemini-3.5-flash-lite:generateContent"))

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_rejection_reasons(self, opener):
        for reply, reason in [('HIGHER', 'format harus'), ('UP|ABC|12', 'arah bukan'),
                              ('HIGHER||12', 'nama metode kosong'), ('HIGHER|123|12', 'memuat huruf'),
                              ('HIGHER|A;B|12', 'U+003B'), ('HIGHER|'+'A'*81+'|12', '80 karakter'), ('HIGHER|ABC|0', 'detik entry'),
                              ('HIGHER|XYZ|12', 'metode berubah')]:
            data = {'candidates':[{'content':{'parts':[{'text':reply}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(data).encode())
            answer = predict(GEMINI, [], True, 2, ('Metode ABC; HIGHER: BENAR (WIN)',), display_price="14189.20")
            self.assertIn(reason, answer.reason)
            self.assertEqual(answer.predicted_direction, 0)

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_no_candle_fallback_when_label_missing(self, opener):
        signal = predict(GEMINI, [Candle(1,2,1,2)], True, 2)
        self.assertFalse(signal.available)
        opener.assert_not_called()

    def test_verified_feedback_filters_provider_pending_and_ties(self):
        from candlelab.online_ai import verified_feedback
        from candlelab.positions import Position
        rows = [Position('s • ' + GPT, '', 1, broker_score=1) for _ in range(5)]
        for provider, score in [(GPT, -1), (GPT, None), (GPT, 0), (GEMINI, 1)]:
            rows.append(Position('s • ' + provider, '', -1, broker_score=score))
        self.assertEqual(verified_feedback(rows, GPT, "s • " + GPT), ('HIGHER: BENAR (WIN)',)*3 + ('LOWER: SALAH (LOSS)', 'LOWER: SERI (DRAW)'))
        self.assertEqual(verified_feedback(rows, GEMINI, "s • " + GEMINI), ('LOWER: BENAR (WIN)',))

    def test_loss_streak_counts_clicks_beyond_five_in_current_session(self):
        from candlelab.online_ai import verified_loss_streak
        from candlelab.positions import Position
        def click(session, score):
            return Position(session, '', 1, online_click_time='10:02:03', broker_score=score)
        rows = [click('old', -1)] + [click('live', -1) for _ in range(6)] + [Position('live', '', 1)]
        self.assertEqual(verified_loss_streak(rows, 'live'), 6)
        for outcome in (0, 1, None):
            self.assertEqual(verified_loss_streak(rows + [click('live', outcome)], 'live'), 0)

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
        self.assertNotIn(json.dumps(row.online_ohlc), example)
        self.assertIn('HIGHER: SALAH (LOSS)', example)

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
    def test_post_loss_requests_normal_direction(self, opener):
        for reply, direction in [('HIGHER|MOMENTUM|1', 1), ('LOWER|MOMENTUM|30', -1), ('TUNGGU', 0), ('LOWER|MOMENTUM|31', 0), ('LOWER|MOMENTUM|0', 0)]:
            payload = {'candidates':[{'content':{'parts':[{'text':reply}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            signal = predict(GEMINI, [], True, 2, ('HIGHER: SALAH (LOSS)',), display_price="14189.20")
            self.assertEqual(signal.predicted_direction, direction)
            prompt = json.loads(opener.return_value.open.call_args.args[0].data)['contents'][0]['parts'][0]['text']
            self.assertIn('SALAH (LOSS)', prompt)
            self.assertNotIn('TUNGGU', prompt)
            self.assertNotIn('YAKIN', prompt)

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
        for score, method, valid in [(1,'KONTRAKSI VOLATILITAS',True), (1,'PERCEPATAN CLOSE',False), (1,'**KONTRAKSI_VOLATILITAS**',True),
                                     (-1,'KONTRAKSI VOLATILITAS',True), (-1,'PERCEPATAN CLOSE',True)]:
            row.broker_score = score
            reply = 'LOWER|' + method + '|15'
            payload = {'candidates':[{'content':{'parts':[{'text':reply}]}}]}
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            signal = predict(GEMINI, [], True, 2, verified_feedback([row], GEMINI, session), display_price="14189.20")
            self.assertEqual(signal.available, valid)
            self.assertEqual(signal.online_method, method.strip('*').replace('_',' ') if valid else '')

    def test_count_all_snapshot_candles_including_doji(self):
        from candlelab.online_ai import snapshot, candle_counts
        bars = [Candle(1,2,1,2)]*3 + [Candle(2,2,1,1)]*3 + [Candle(1,2,0,1)]*6
        self.assertEqual(candle_counts(snapshot(bars)), '10 candle: 1 hijau, 3 merah, 6 doji')
        self.assertEqual(candle_counts(snapshot(bars[-2:])), '2 candle: 0 hijau, 0 merah, 2 doji')

class ScreenObservationTests(unittest.TestCase):
    def test_nearest_same_minute_and_anchor(self):
        from candlelab.positions import Position
        from candlelab.online_ai import observation_log
        row = Position('s', '', 1, observed_click_epoch=75, online_forming=True,
                       online_ohlc=((1,3,0,2),(2,4,1,3)))
        bars = [Candle(1,3,0,2), Candle(2,4,1,3)]
        for t in (73, 76, 79, 117, 119, 120):
            row.observe_screen(t, bars)
        self.assertEqual((row.click_sample[0], row.expiry_sample[0]), (76,119))
        self.assertIn('klik→expiry tetap', observation_log(row))
        row.observe_screen(119.5, bars[1:])
        self.assertIn('tidak dapat dibandingkan', observation_log(row))

    def test_three_frame_log(self):
        from candlelab.positions import Position
        from candlelab.online_ai import observation_log
        anchor = (1,3,0,2)
        row = Position('s', '09:49:02', 1, online_click_time='09:49:22', online_forming=True,
                       online_ohlc=(anchor,(2,4,1,3)), click_sample=(82,(2,5,1,4),anchor))
        self.assertIn('menjelang expiry tidak tersedia', observation_log(row))
        row.expiry_sample = (119,(2,5,0,1),anchor)
        self.assertIn('close prediksi→klik naik, klik→expiry turun', observation_log(row))
        row.online_ohlc = ((1,4,0,2),row.online_ohlc[-1])
        self.assertIn('tidak dapat dibandingkan', observation_log(row))

    @patch.dict('os.environ', {'GEMINI_API_KEY':'test'})
    @patch('candlelab.online_ai.build_opener')
    def test_logged_observation_in_gemini_request(self, opener):
        from candlelab.positions import Position
        from candlelab.online_ai import quote_log, verified_feedback
        anchor = (1,3,0,2)
        row = Position('s • '+GEMINI, '09:49:02', 1, broker_score=-1, online_click_time='09:49:22',
                       online_forming=True, online_ohlc=(anchor,(2,4,1,3)),
                       click_sample=(82,(2,5,1,4),anchor), expiry_sample=(119,(2,5,0,1),anchor))
        for expiry in (row.expiry_sample, ()):
            row.expiry_sample = expiry
            opener.return_value.open.return_value = io.BytesIO(b'{"candidates":[{"content":{"parts":[{"text":"BACA_BARU"}]}}]}')
            predict(GEMINI, [], True, 2, verified_feedback([row], GEMINI, row.session), display_price="14189.20")
            text = json.loads(opener.return_value.open.call_args.args[0].data)['contents'][0]['parts'][0]['text']
            self.assertIn(quote_log(row), text)
            self.assertNotIn("OHLC", text)
            self.assertIn('HIGHER: SALAH (LOSS)', text)
