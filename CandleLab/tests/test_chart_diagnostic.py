import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from PIL import Image
from candlelab.chart_diagnostic import ChartDiagnostic


class ChartDiagnosticTests(unittest.TestCase):
    def test_uses_submitted_and_selected_frames_once(self):
        d = ChartDiagnostic()
        row = SimpleNamespace(observed_click_epoch=75, click_sample=(75,), expiry_sample=())
        def frame(stamp, color):
            d.frame(stamp, SimpleNamespace(annotated_image=Image.new('RGB', (60,60),color),
                                           detections=[SimpleNamespace(box=(32,32,41,41))]))
        frame(62,'black'); d.submitted(62)
        frame(66,'white'); d.submitted(66)
        frame(75,'red'); d.clicked(row)
        frame(119,'blue'); row.expiry_sample=(119,); d.observed(row)
        with tempfile.TemporaryDirectory() as tmp:
            folder = d.finish(row, Path(tmp), False)
            for stage, expected in [('prediksi',(255,255,255)),('klik',(255,0,0)),('expiry',(0,0,255))]:
                with Image.open(folder / (stage+'.png')) as image:
                    self.assertEqual(image.getpixel((59,59)), expected)
                    self.assertEqual(image.getpixel((32,32)), (255,0,255))
            self.assertIsNone(d.finish(row, Path(tmp), False))
