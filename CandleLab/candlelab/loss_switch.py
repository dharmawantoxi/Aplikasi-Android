"""Polaritas sesi; hanya hasil broker final mengubah keputusan berikutnya."""
from collections import deque

from .online_ai import ONLINE
from .model import CloseSignal

SWITCH = 'Ganti setiap LOSS'
PATTERN = 'Balik pola saja'
ADAPTIVE = 'Adaptif'
REVERSE = 'Selalu BALIK dasar'
CONDITIONAL = 'BALIK bersyarat'
AI = 'AI lokal'
MODES = (REVERSE, AI, CONDITIONAL, SWITCH, PATTERN, ADAPTIVE, *ONLINE)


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


class ConditionalReverse:
    def __init__(self):
        self.windows = {}
        self.follow = {}

    def settled(self, family, base, clicked, score):
        if not family or any(v not in (-1, 1) for v in (base, clicked, score)):
            return
        window = self.windows.setdefault(family, deque(maxlen=4))
        window.append(base * clicked * score)
        if window.count(1) >= 3:
            self.follow[family] = True
        elif window.count(-1) >= 3:
            self.follow[family] = False

    def signal(self, base):
        if not base.available:
            return base
        family = base.learning_family or base.signal_type
        window = self.windows.get(family, ())
        follow = self.follow.get(family, False)
        action = 'IKUTI' if follow else 'BALIK'
        return CloseSignal(base.predicted_direction if follow else -base.predicted_direction,
                           f'{CONDITIONAL}: {action} • {family}, dasar benar {window.count(1)}/{len(window)}'
                           f' • {base.reason}', base.signal_type, base.learning_family)
