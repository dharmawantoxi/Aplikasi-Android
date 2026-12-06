"""Polaritas sesi; hanya hasil broker final mengubah keputusan berikutnya."""
from .model import CloseSignal

SWITCH = 'Ganti setiap LOSS'
PATTERN = 'Balik pola saja'
ADAPTIVE = 'Adaptif'
REVERSE = 'Selalu BALIK dasar'
MODES = (REVERSE, SWITCH, PATTERN, ADAPTIVE)


def reverse_base(base):
    if not base.available:
        return base
    return CloseSignal(-base.predicted_direction, f'{REVERSE} • {base.reason}', base.signal_type)


class LossSwitch:
    def __init__(self):
        self.inverted = False

    def settled(self, score):
        if score == -1:
            self.inverted = not self.inverted

    def signal(self, base):
        if not base.available:
            return base
        mode = 'BALIK' if self.inverted else 'IKUTI'
        return CloseSignal(-base.predicted_direction if self.inverted else base.predicted_direction,
                           f'{mode} dasar sampai LOSS berikutnya • {base.reason}', base.signal_type)
