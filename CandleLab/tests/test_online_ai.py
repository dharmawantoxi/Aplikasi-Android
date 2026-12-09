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
                (GEMINI, {'candidates':[{'content':{'parts':[{'text':'LOWER'}]}}]}, -1), (GPT, {}, 0)]:
            opener.return_value.open.return_value = io.BytesIO(json.dumps(payload).encode())
            self.assertEqual(predict(provider, [Candle(1,2,1,2)], True, 2).predicted_direction, expected)
            if provider == GEMINI:
                request = opener.return_value.open.call_args.args[0]
                self.assertTrue(request.full_url.endswith("/models/gemini-3.5-flash-lite:generateContent"))

    def test_verified_feedback_filters_provider_pending_and_ties(self):
        from candlelab.online_ai import verified_feedback
        from candlelab.positions import Position
        rows = [Position('s • ' + GPT, '', 1, broker_score=1) for _ in range(5)]
        for provider, score in [(GPT, -1), (GPT, None), (GPT, 0), (GEMINI, 1)]:
            rows.append(Position('s • ' + provider, '', -1, broker_score=score))
        self.assertEqual(verified_feedback(rows, GPT), ('HIGHER: BENAR (WIN)',)*4 + ('LOWER: SALAH (LOSS)',))
        self.assertEqual(verified_feedback(rows, GEMINI), ('LOWER: BENAR (WIN)',))
