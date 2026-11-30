"""Usulan area layar utama IQ Option. Semua koordinat pada resolusi asli."""

import csv
import io
import re
from statistics import median

from .auto_click import find_buttons
from .broker_timer import locate_timer
from .vision import detect_candles


def history_box(tsv, size):
    words = [
        (r["text"].lower(), *(int(r[k]) for k in ("left", "top", "width", "height")))
        for r in csv.DictReader(
            io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE
        )
        if r["text"].strip()
    ]
    labels = [
        (x, y, h)
        for txt, x, y, w, h in words
        if txt == "trading"
        and any(
            t == "history" and abs(v - y) < h and x + w - 2 <= u <= x + w + 2 * h
            for t, u, v, _, _ in words
        )
    ]
    if len(labels) != 1:
        return None
    x, y, h = labels[0]
    times = sorted(
        (v + b / 2, u, b)
        for t, u, v, a, b in words
        if re.fullmatch(r"\d\d:\d\d", t) and abs(u - x) < 2 * h and v > y + h
    )
    if len(times) < 2:
        return None
    (cy, left, ht), (ny, _, _) = times[:2]
    pitch = ny - cy
    if not 2 * ht < pitch < 12 * ht:
        return None
    amounts = [
        u + a
        for t, u, v, a, b in words
        if re.search(r"[$€£]|%", t)
        and left + pitch < u < left + 6 * pitch
        and cy - ht <= v <= ny + pitch / 2
    ]
    if not amounts:
        return None
    top = round(cy - 0.4 * pitch)
    return (
        max(0, round(left - 0.25 * pitch)),
        max(0, top),
        min(size[0], round(max(amounts) + 0.25 * pitch)),
        min(size[1], round(top + 2 * pitch)),
    )


def scan(image, tsv=""):
    w, h = image.size
    history = history_box(tsv, image.size) if tsv else None
    timer = locate_timer(tsv, image.size) if tsv else None
    sidebar = int(w * 0.72)
    buttons = find_buttons(image.crop((sidebar, 0, w, h)))
    pairs = [
        (g.box, r.box)
        for g in buttons
        if g.direction == 1
        for r in buttons
        if r.direction == -1
        and 0 < r.center[1] - g.center[1] < 4 * (g.box[3] - g.box[1])
        and abs(g.center[0] - r.center[0]) < (g.box[2] - g.box[0]) * 0.25
        and 0.6 < g.area / r.area < 1.7
    ]
    click = None
    if len(pairs) == 1:
        a, b = pairs[0]
        click = (
            max(0, sidebar + min(a[0], b[0]) - 4),
            max(0, a[1] - 4),
            min(w, sidebar + max(a[2], b[2]) + 5),
            min(h, b[3] + 5),
        )
    left = history[2] if history else 0
    right = click[0] if click else w
    chart = None
    if right - left >= 100:
        top = h // 12
        view = image.crop((left, top, right, h - h // 20))
        result = detect_candles(view)
        bars = result.detections[-10:]
        if len(bars) >= 5:
            sx = view.width / result.annotated_image.width
            sy = view.height / result.annotated_image.height
            centers = [(d.box[0] + d.box[2]) * sx / 2 for d in bars]
            gaps = [b - a for a, b in zip(centers, centers[1:])]
            pitch = median(gaps)
            if pitch >= 5 and all(abs(g - pitch) <= pitch * 0.2 for g in gaps):
                y1, y2 = (
                    min(d.box[1] for d in bars) * sy,
                    max(d.box[3] for d in bars) * sy,
                )
                pad = max(45, (y2 - y1) * 0.55)
                chart = (
                    max(left, int(left + centers[0] - pitch * 0.65)),
                    max(top, int(top + y1 - pad)),
                    min(right, int(left + centers[-1] + pitch * 1.5)),
                    min(h, int(top + y2 + pad)),
                )
    return {
        "Chart": chart,
        "Higher/Lower": click,
        "Trading History": history,
        "PURCHASE TIME": timer,
    }
