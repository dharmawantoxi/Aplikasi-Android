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
