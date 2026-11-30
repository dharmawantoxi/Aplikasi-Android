import unittest

from PIL import Image, ImageDraw

from candlelab.model import GREEN, RED
from candlelab.vision import detect_candles


def chart(directions, hollow=False, noise=False, body=8, gap=16, background="#101513",
          palette=None):
    image = Image.new("RGB", (40 + len(directions) * gap, 300), background)
    draw = ImageDraw.Draw(image)
    outline = 2 if body >= 8 else 1
    for index, direction in enumerate(directions):
        x = 20 + index * gap
        if palette:
            color = palette[GREEN] if direction == GREEN else palette[RED]
        else:
            color = "#26A69A" if direction == GREEN else "#EF5350"
        top = 50 + (index % 5) * 8
        bottom = 190 - (index % 4) * 7
        draw.line((x + body // 2, top - 15, x + body // 2, bottom + 15), fill=color, width=1)
        if hollow:
            draw.rectangle((x, top, x + body, bottom), outline=color, width=outline)
        else:
            draw.rectangle((x, top, x + body, bottom), fill=color)
    if noise:
        # Logo kecil dan garis sumbu tidak boleh menjadi deret utama.
        draw.rectangle((2, 2, 5, 6), fill="#26A69A")
        draw.line((0, 295, image.width, 295), fill="#EF5350", width=1)
    return image


class VisionTests(unittest.TestCase):
    def test_detects_complete_colour_sequence(self):
        expected = [RED if index % 3 == 0 else GREEN for index in range(40)]
        result = detect_candles(chart(expected, noise=True))
        self.assertEqual(len(result.candles), 40)
        self.assertEqual([item.direction for item in result.detections], expected)
        self.assertEqual(result.sequence, "".join("M" if item == RED else "H" for item in expected))
        self.assertGreaterEqual(result.confidence, 0.9)
        self.assertEqual(result.warning, "")

    def test_five_broker_bars_including_long_wicks_and_wide_hollow_body(self):
        image = Image.new("RGB", (420, 200), "white")
        draw = ImageDraw.Draw(image)
        for i, height in enumerate([36, 4, 50, 6, 40]):
            x = 15 + 72*i
            color = "#009B2E" if i % 2 == 0 else "#D74C39"
            draw.line((x+18, 20, x+18, 180), fill=color)
            draw.rectangle((x, 80, x+36, 80+height), outline=color,
                           fill=color if i % 2 else None)
        self.assertEqual(detect_candles(image).sequence, "HMHMH")

    def test_short_bodies_including_forming_bar_on_five_bar_grid(self):
        image = Image.new("RGB", (380, 200), "white")
        draw = ImageDraw.Draw(image)
        for i, height in enumerate((45, 50, 5, 40, 4)):
            x = 20 + 60*i
            draw.rectangle((x, 85, x+32, 85+height),
                           fill="#009B2E" if i%2 == 0 else "#D74C39")
        # Potongan label dengan lebar sama tapi di luar grid harga.
        draw.rectangle((312, 10, 344, 15), fill="#D74C39")
        result = detect_candles(image)
        self.assertEqual(result.sequence, "HMHMH")
        self.assertEqual([d.body_box[0] for d in result.detections], [20,80,140,200,260])

    def test_hollow_candles_are_supported(self):
        expected = [GREEN, RED] * 12
        result = detect_candles(chart(expected, hollow=True))
        self.assertEqual([item.direction for item in result.detections], expected)

    def test_relative_ohlc_has_correct_direction(self):
        result = detect_candles(chart([GREEN, RED] * 10))
        for detection in result.detections:
            candle = detection.candle
            self.assertEqual(candle.direction, detection.direction)
            self.assertGreaterEqual(candle.high, max(candle.open, candle.close))
            self.assertLessEqual(candle.low, min(candle.open, candle.close))

    def test_blank_and_low_saturation_images_return_warning(self):
        for colour in ("#101513", "#888888", "#3366CC"):
            with self.subTest(colour=colour):
                image = Image.new("RGB", (500, 250), colour)
                result = detect_candles(image)
                self.assertEqual(result.candles, [])
                self.assertIn("Kurang dari 5", result.warning)

    def test_tiny_capture_is_rejected_gracefully(self):
        result = detect_candles(Image.new("RGB", (10, 10), "#26A69A"))
        self.assertEqual(result.candles, [])
        self.assertIn("terlalu kecil", result.warning)

    def test_large_capture_is_downscaled_and_still_read(self):
        image = chart([GREEN, RED] * 15).resize((1200, 720))
        result = detect_candles(image)
        self.assertEqual(len(result.candles), 30)
        self.assertLessEqual(result.annotated_image.width, 1600)

    def test_scaled_broker_chart_with_hollow_bodies_survives_text_noise(self):
        # Meniru chart broker ringan: body lebar + hollow, banyak teks tombol
        # berwarna yang lebih dulu lolos deteksi pada versi sebelumnya.
        expected = [RED, RED, GREEN, RED, GREEN, GREEN, RED, RED, GREEN, RED, GREEN, GREEN]
        image = chart(expected, hollow=True, body=8, gap=20,
                      background="#FEFEFE", palette={GREEN: "#009B2E", RED: "#D74C39"})
        draw = ImageDraw.Draw(image)
        for x in range(6, 60, 9):
            draw.rectangle((x, 4, x + 7, 11), fill="#009B2E")
            draw.rectangle((x, 278, x + 8, 285), fill="#D74C39")
        scaled = image.resize((image.width * 4, image.height * 4), Image.LANCZOS)
        result = detect_candles(scaled)
        self.assertEqual(result.sequence, "".join("M" if item == RED else "H" for item in expected))
        self.assertGreaterEqual(result.confidence, 0.8)

    def test_tiny_fragments_warn_is_too_small(self):
        # Ciri khas CandleLab memotret jendelanya sendiri: potongan ikon/teks
        # berukuran ~13 x 9 px yang lolos sebagai "candle".
        image = Image.new("RGB", (300, 120), "#FDFDFD")
        draw = ImageDraw.Draw(image)
        for index in range(8):
            x = 20 + index * 30
            draw.rectangle((x, 40, x + 13, 49), fill="#009B2E")
        result = detect_candles(image)
        self.assertGreaterEqual(len(result.candles), 3)
        self.assertIn("terlalu kecil", result.warning)

    def test_real_chart_is_not_flagged_as_too_small(self):
        result = detect_candles(chart([GREEN, RED] * 12))
        self.assertNotIn("terlalu kecil", result.warning)

    def test_wide_candles_are_not_rejected_by_absolute_width_limit(self):
        expected = [GREEN, RED, GREEN] * 8
        result = detect_candles(chart(expected, body=24, gap=40))
        self.assertEqual([item.direction for item in result.detections], expected)


if __name__ == "__main__":
    unittest.main()


class WarningThresholdTests(unittest.TestCase):
    """Regresi: 12 candle sempat memicu 'Kurang dari 5 candle'."""

    def _chart(self, count):
        from PIL import Image, ImageDraw
        image = Image.new("RGB", (40 + count * 24, 260), "#101513")
        draw = ImageDraw.Draw(image)
        for index in range(count):
            x = 20 + index * 24
            colour = "#26A69A" if index % 2 else "#EF5350"
            draw.line((x + 5, 30, x + 5, 230), fill=colour)
            draw.rectangle((x, 70, x + 10, 190), fill=colour)
        return image

    def test_enough_candles_produce_no_warning(self):
        from candlelab.model import MIN_CANDLES
        result = detect_candles(self._chart(MIN_CANDLES + 7))
        self.assertGreaterEqual(len(result.candles), MIN_CANDLES)
        self.assertNotIn("candle terdeteksi", result.warning)

    def test_warning_only_when_below_minimum(self):
        from candlelab.model import MIN_CANDLES
        result = detect_candles(self._chart(MIN_CANDLES - 2))
        if len(result.candles) < MIN_CANDLES:
            self.assertIn(f"Kurang dari {MIN_CANDLES}", result.warning)
