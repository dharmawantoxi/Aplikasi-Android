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
