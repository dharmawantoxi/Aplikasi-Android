import unittest
from PIL import Image, ImageDraw, ImageOps
from candlelab.live_price import price_crop, price_text
from candlelab.positions import Position
from candlelab.online_ai import observation_log


class QuoteTests(unittest.TestCase):
    def test_moving_tag_and_ambiguous_tags(self):
        im = Image.new('RGB', (700, 400), 'white')
        draw = ImageDraw.Draw(im)
        for y in (40, 240):
            draw.polygon([(690,y),(690,y+32),(585,y+32),(570,y+16),(585,y)],fill='black')
            draw.text((610,y+6),'14189.20',fill='red')
            self.assertEqual(price_crop(im) is not None, y == 40)

    def test_narrow_calibration_keeps_arrow_tip(self):
        im = Image.new('RGB', (265,762), 'white')
        draw = ImageDraw.Draw(im)
        draw.polygon([(252,400),(252,442),(102,442),(84,421),(102,400)], fill='black')
        draw.text((135,415), '14135.28', fill='white')
        self.assertIsNotNone(price_crop(im))
        self.assertEqual(price_crop(im).tobytes(), price_crop(ImageOps.invert(im)).tobytes())
        self.assertIsNone(price_crop(im.crop((120,0,265,762))))

    def test_charcoal_badge_with_price_line(self):
        im = Image.new('RGB', (265,540), 'white')
        draw = ImageDraw.Draw(im)
        draw.line((0,401,250,401), fill='#333333')
        draw.polygon([(257,385),(257,417),(152,417),(139,401),(152,385)],fill='#333333')
        draw.text((170,395),'14122.94',fill='red')
        self.assertIsNotNone(price_crop(im))

    def test_confidence_and_format(self):
        for text, conf, expected in [('14189.20',91,'14189.20'),('14:20',92,''),('1418920',90,''),('14189.20',45,'')]:
            self.assertEqual(price_text(f'conf\ttext\n{conf}\t{text}\n'),expected)

    def test_missing_prediction_still_compares_click_expiry(self):
        row = Position('s','',1,observed_click_epoch=75)
        for stamp,price in [(72,'12.12'),(75.2,'12.04'),(119,'12.10'),(120,'99.99')]:
            row.observe_quote(stamp,price)
        log = observation_log(row)
        self.assertIn('OCR prediksi→klik tidak tersedia',log)
        self.assertIn('OCR klik→expiry +0.06',log)

    def test_locating_failure_distinguishes_missing_and_ambiguous(self):
        from candlelab.live_price import _locate_digits
        im = Image.new('RGB', (265, 300), 'white')
        self.assertIn('tidak ditemukan', _locate_digits(im)[1])
        draw = ImageDraw.Draw(im)
        for y in (50, 180):
            draw.polygon([(252,y),(252,y+42),(102,y+42),(84,y+21),(102,y)], fill='black')
            draw.text((135,y+12), '14135.28', fill='white')
        crop, reason = _locate_digits(im)
        self.assertIsNone(crop)
        self.assertIn('ambigu', reason)
