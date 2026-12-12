import unittest
from PIL import Image, ImageDraw
from candlelab.history import HistoryReader


def row(stamp, sign):
    pic = Image.new('RGB', (280, 80), 'white')
    d = ImageDraw.Draw(pic)
    d.text((4, 25), stamp, fill='black')
    d.polygon([(170, 33), (180, 33), (175, 25)], fill='green')
    c = 'green' if sign == 1 else 'red'
    d.rectangle((166, 55, 174, 56), fill=c)
    if sign == 1:
        d.rectangle((170, 52, 171, 59), fill=c)
    d.text((178, 50), '$123', fill=c)
    return pic


def panel(a, b):
    im = Image.new('RGB', (280, 160))
    im.paste(a); im.paste(b, (0, 80))
    return im


class HistoryTests(unittest.TestCase):
    def test_shift_requires_confirmation_and_is_reported_once(self):
        a, b, c = row('19:44', -1), row('19:43', 1), row('19:41', -1)
        for first, second, third, score in [(a, b, c, -1), (b, c, a, 1)]:
            reader = HistoryReader()
            self.assertIsNone(reader.observe(panel(second, third)))
            update = panel(first, second)
            self.assertIsNone(reader.observe(update))
            self.assertEqual(reader.observe(update), (1, score))
            self.assertIsNone(reader.observe(update))

    def test_nominal_muncul_setelah_jam(self):
        from unittest.mock import patch
        a, b, c = row('19:44', -1), row('19:43', 1), row('19:41', -1)
        partial = a.copy()
        partial.paste('white', (140, 40, 280, 80))
        reader = HistoryReader()
        reader.observe(panel(b, c))
        with patch('candlelab.history.time.monotonic', return_value=60):
            for _ in range(3):
                self.assertIsNone(reader.observe(panel(partial, b)))
        self.assertIsNone(reader.observe(panel(a, b)))
        self.assertEqual(reader.observe(panel(a, b)), (1, -1))
        self.assertEqual(reader.first_seen, 60)
        self.assertIsNone(reader.observe(panel(a, b)))

    def test_transisi_baris_bawah_terlambat_dan_bergeser_vertikal(self):
        a, b, c = row('19:44', -1), row('19:43', 1), row('19:41', -1)
        shifted = Image.new('RGB', b.size, 'white')
        shifted.paste(b, (0, 6))
        reader = HistoryReader()
        reader.observe(panel(b, c))
        self.assertIsNone(reader.observe(panel(a, c)))
        self.assertIsNone(reader.observe(panel(a, shifted)))
        self.assertEqual(reader.observe(panel(a, shifted)), (1, -1))
        self.assertIsNone(reader.observe(panel(a, shifted)))

    def test_neutral_requires_explicit_zero_or_matching_stake(self):
        from unittest.mock import patch
        from candlelab.history import read_row
        pic = row('19:44', 1)
        pic.paste('white', (140, 40, 280, 80))
        for texts, expected in [(['$0 (0%)'], (1, 0)), (['Rp0 (0,00%)'], (1, 0)),
                                (['$0 (5%)'], None), (['$230 (0%)'], None), (['(0%)'], None),
                                (['$0.00'], (1, 0)), (['Rp0'], (1, 0)),
                                (['Rp10.000', 'Rp10.000'], (1, 0)),
                                (['Rp10.000', 'Rp20.000'], None), ([''], None), (['-$0.00'], None)]:
            with patch('candlelab.history.amount_text', side_effect=texts):
                self.assertEqual(read_row(pic), expected)

    def test_light_gray_zero_is_forwarded_to_ocr_with_contrast(self):
        from candlelab.history import _amount_image
        pic = Image.new('RGB', (170, 40), 'white')
        self.assertIsNone(_amount_image(pic))
        ImageDraw.Draw(pic).text((90, 8), '$0.00', fill=(222, 222, 222))
        self.assertGreater(pic.convert('L').getextrema()[0], 210)
        processed = _amount_image(pic)
        self.assertEqual(processed.getextrema(), (0, 255))
        self.assertEqual(processed.getpixel((0, 0)), 255)
