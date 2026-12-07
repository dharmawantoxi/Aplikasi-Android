import unittest
from PIL import Image, ImageDraw
from candlelab.layout_scan import scan, history_box


class ScanTests(unittest.TestCase):
    def test_chart_and_buttons_without_ocr(self):
        im = Image.new("RGB", (1000, 600), "white")
        draw = ImageDraw.Draw(im)
        for i in range(7):
            draw.rectangle(
                (200 + i * 60, 180 + i * 5, 224 + i * 60, 300 + i * 5),
                fill="green" if i % 2 else "red",
            )
        draw.rectangle((850, 160, 950, 240), fill="green")
        draw.rectangle((850, 260, 950, 340), fill="red")
        areas = scan(im)
        self.assertTrue(areas["Chart"])
        self.assertTrue(areas["Higher/Lower"])
        self.assertIsNone(areas["Trading History"])

    def test_history_from_two_aligned_times(self):
        data = "left\ttop\twidth\theight\ttext\n20\t10\t60\t12\tTrading\n86\t10\t40\t12\tHistory\n20\t80\t40\t14\t19:43\n20\t164\t40\t14\t19:40\n230\t80\t65\t14\t$30\n"
        region = history_box(data, (1000, 600))
        self.assertEqual(region[3] - region[1], 168)

    def test_irregular_edge_does_not_discard_regular_price_bars(self):
        im = Image.new('RGB', (900, 500), 'white')
        draw = ImageDraw.Draw(im)
        for i, x in enumerate([200, 250, 300, 350, 400, 450, 514]):
            draw.rectangle((x, 155+i*4, x+20, 220+i*4), fill='green' if i%2 else 'red')
        box = scan(im)['Chart']
        self.assertIsNotNone(box)
        self.assertLessEqual(box[0], 200)
        self.assertGreaterEqual(box[2], 470)

    def test_volume_histogram_is_not_a_chart(self):
        im = Image.new('RGB', (900, 500), 'white')
        draw = ImageDraw.Draw(im)
        for i in range(8):
            draw.rectangle((185+i*44, 340-i*6, 204+i*44, 415), fill='green' if i%2 else 'red')
        self.assertIsNone(scan(im)['Chart'])

    def test_missing_history_reuses_reviewable_saved_box_only(self):
        from candlelab.layout_scan import saved_history_fallback
        saved = (118, 299, 479, 469)
        size = (1920, 1080)
        self.assertEqual(saved_history_fallback(None, saved, size), saved)
        self.assertIsNone(saved_history_fallback(None, saved, (320, 240)))
        self.assertIsNone(saved_history_fallback(None, None, size))
        new = (10, 20, 100, 120)
        self.assertEqual(saved_history_fallback(new, saved, size), new)
