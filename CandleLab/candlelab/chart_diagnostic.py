"""Evidence for one incomparable Gemini trade per Live session, chart area only."""
from datetime import datetime


class ChartDiagnostic:
    def __init__(self):
        self.latest = self.prediction = self.row = None
        self.frames = {}
        self.saved = False

    def frame(self, stamp, result):
        self.latest = ((stamp, result.annotated_image, result.detections[-1].box)
                       if result.detections and not self.saved else None)

    def submitted(self, stamp):
        self.prediction = self.latest if self.latest and self.latest[0] == stamp else None

    def clicked(self, row):
        self.row = row
        self.frames = {'prediksi': self.prediction} if self.prediction else {}
        self.observed(row)

    def observed(self, row):
        if row is self.row and self.latest:
            for name, sample in (('klik', row.click_sample), ('expiry', row.expiry_sample)):
                if sample and sample[0] == self.latest[0]:
                    self.frames[name] = self.latest

    def finish(self, row, folder, comparable):
        if row is not self.row or self.saved:
            return
        self.row = None
        if comparable or not self.frames:
            self.frames.clear()
            return
        from PIL import ImageDraw
        path = folder / datetime.fromtimestamp(row.observed_click_epoch).strftime('%Y%m%d-%H%M%S-%f')
        path.mkdir(parents=True, exist_ok=True)
        for name, (stamp, source, box) in self.frames.items():
            image = source.copy()
            draw = ImageDraw.Draw(image)
            draw.rectangle(box, outline='#ff00ff', width=3)
            draw.text((4, 4), f'{name} {datetime.fromtimestamp(stamp):%H:%M:%S.%f}', fill='#ff00ff')
            image.save(path / (name + '.png'))
        self.frames.clear()
        self.latest = self.prediction = None
        self.saved = True
        return path
