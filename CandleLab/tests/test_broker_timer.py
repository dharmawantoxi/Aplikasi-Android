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

    @unittest.skipUnless(__import__('sys').platform == 'win32', 'mesin bawaan Windows')
    def test_bundled_ocr_recognises_text_and_timer(self):
        from PIL import Image, ImageDraw, ImageFont
        from candlelab.broker_timer import BUNDLED, read_timer, screen_words, timer_engine
        image = Image.new('RGB', (180, 60), 'white')
        ImageDraw.Draw(image).text((8, 2), '00:48', font=ImageFont.truetype('arial.ttf', 40), fill='black')
        self.assertEqual(timer_engine(), str(BUNDLED / 'tesseract.exe'))
        self.assertEqual(read_timer(image), '00:48')
        self.assertIn('00:48', screen_words(image, timer_engine()))

    def test_inline_timer_without_purchase_label(self):
        from candlelab.broker_timer import inline_timer
        area = (500, 200, 620, 242)
        header = 'left\ttop\twidth\theight\ttext\n'
        rows = '30\t18\t63\t27\t00:18\n0\t0\t60\t30\t14:54\n'
        self.assertEqual(inline_timer(header+rows, area, 3), ('00:18',(506,201,536,221)))
        self.assertEqual(inline_timer(header+rows+rows, area, 3), (None,None))

    def test_search_area_moves_with_live_close(self):
        from types import SimpleNamespace
        from candlelab.broker_timer import candle_timer_area
        def area(y):
            bars = [SimpleNamespace(body_box=(x, y, x+8, y+15), direction=1) for x in (25,45)]
            return candle_timer_area(bars, (100,200), (1,1), (0,0,900,700))
        first, second = area(20), area(65)
        self.assertEqual(second[1]-first[1], 45)
        self.assertEqual(first[0], second[0])
