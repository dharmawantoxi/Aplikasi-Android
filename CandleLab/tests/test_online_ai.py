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
