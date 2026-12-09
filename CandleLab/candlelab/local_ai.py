"""Klasifikasi k-NN lokal pada fitur yang dikunci sebelum entry."""
from heapq import nsmallest
from .model import CloseSignal


def features(inputs, base):
    if not inputs or not base.available:
        return ()
    bars = inputs[-5:]
    last = bars[-1]
    span = last.high - last.low
    body = (last.close - last.open) / span if span else 0
    return (base.predicted_direction, last.direction, body,
            sum(b.direction for b in bars) / len(bars))


def predict(vector, rows, fallback):
    if not vector:
        return fallback
    examples = []
    for row in reversed(rows):
        if (row.broker_score not in (-1, 1) or row.direction not in (-1, 1)
                or len(row.ai_features) != len(vector)):
            continue
        distance = sum((x-y)**2 for x, y in zip(vector, row.ai_features))
        examples.append((distance, row.direction * row.broker_score))
        if len(examples) == 128:
            break
    nearest = nsmallest(7, examples, key=lambda item: item[0])
    vote = sum(label/(1+distance) for distance, label in nearest)
    if len(nearest) < 3 or abs(vote) < 1e-9:
        return CloseSignal(fallback.predicted_direction,
                           f'AI lokal • {len(nearest)} contoh atau suara imbang; pakai dasar • {fallback.reason}')
    direction = 1 if vote > 0 else -1
    return CloseSignal(direction, f'AI lokal k-NN • {len(nearest)} posisi History terdekat • '
                       + ('Higher' if direction == 1 else 'Lower'))
