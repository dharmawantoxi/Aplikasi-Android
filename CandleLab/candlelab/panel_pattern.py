"""Pemilihan panjang pola panel: nilai prediksi historis tanpa melihat target."""
from .model import CandleModel, CloseSignal


def choose_pattern(closed, inputs, window, fallback):
    if fallback.signal_type == 'tembus':
        return fallback
    # Ketiga model dinilai pada target tertutup yang sama. Brier lebih kecil
    # lebih baik; jika seri, urutan pendek lebih mudah mendapat contoh.
    errors = [0.0, 0.0, 0.0]
    tested = 0
    for end in range(max(0, len(closed)-12), len(closed)):
        target = closed[end].direction
        if not target:
            continue
        models = [CandleModel.predict(closed[:end], n, window) for n in (1, 2, 3)]
        if all(m.available for m in models):
            for i, model in enumerate(models):
                errors[i] += (model.green_probability - int(target > 0))**2
            tested += 1
    current = [CandleModel.predict(inputs, n, window) for n in (1, 2, 3)]
    eligible = [i for i, m in enumerate(current) if m.available and m.matches and m.predicted_direction]
    if not eligible:
        return CloseSignal(fallback.predicted_direction, f'Pola otomatis: belum ada kecocokan • {fallback.reason}', fallback.signal_type, "panel-cadangan")
    i = min(eligible, key=lambda k: (round(errors[k], 10), k)) if tested >= 3 else min(eligible)
    m = current[i]
    evidence = (f'galat Brier {errors[i]/tested:.3f} pada {tested} candle tertutup'
                if tested >= 3 else 'riwayat pendek, pilih pola cocok terpendek')
    return CloseSignal(m.predicted_direction, f'Pola otomatis {m.order} candle • {m.matches} cocok • {evidence}', 'pola',
                       f'panel-{m.order}-' + ('teruji' if tested >= 3 else 'pendek'))
