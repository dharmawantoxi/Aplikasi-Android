"""Usulan area layar utama IQ Option. Semua koordinat pada resolusi asli."""

import csv
import io
import re
from statistics import median
from subprocess import TimeoutExpired

from .auto_click import find_buttons
from .broker_timer import locate_timer, candle_timer_area, read_inline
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


def scan(image, tsv="", exe=None):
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
        # Whole-pane OCR text, toolbars and coloured volume blocks can dominate
        # the width histogram. Retry inside the price pane before giving up.
        span = right - left
        for x1, y1, x2, y2 in (
            (left, h//12, right, h-h//20),
            (left+span//20, h//5, right-span//20, h*4//5),
            (left+span//12, h//4, right-span//6, h*3//4),
            (left+span//4, h//5, right-span//12, h*4//5),
        ):
            view = image.crop((x1, y1, x2, y2))
            result = detect_candles(view)
            sx = view.width / result.annotated_image.width
            sy = view.height / result.annotated_image.height
            # An irregular gap at one edge need not invalidate the entire row.
            # Only consider consecutive detections; never invent missing bars.
            bars = result.detections
            for length in range(min(10, len(bars)), 4, -1):
                for end in range(len(bars), length-1, -1):
                    run = bars[end-length:end]
                    centers = [(d.box[0]+d.box[2])*sx/2 for d in run]
                    gaps = [b-a for a,b in zip(centers, centers[1:])]
                    pitch = median(gaps)
                    if pitch < 6 or any(abs(g-pitch)>pitch*.2 for g in gaps):
                        continue
                    widths = [d.body_box[2]-d.body_box[0]+1 for d in run]
                    if median(widths)*sx < 4 or max(widths)>min(widths)*1.6:
                        continue
                    if max(d.box[3]-d.box[1] for d in run)*sy < 12:
                        continue
                    low = y1 + min(d.box[1] for d in run)*sy
                    high = y1 + max(d.box[3] for d in run)*sy
                    pad = max(45,(high-low)*.55)
                    chart = (max(left,int(x1+centers[0]-pitch*.65)), max(h//12,int(low-pad)),
                             min(right,int(x1+centers[-1]+pitch*1.5)), min(h,int(high+pad)))
                    if not timer and exe:
                        area = candle_timer_area(run, (x1,y1), (sx,sy), (left,h//12,right,h-h//20))
                        if area:
                            try:
                                _, timer = read_inline(image.crop(area), exe, area)
                            except (ValueError, OSError, TimeoutExpired):
                                pass
                    break
                if chart:
                    break
            if chart:
                break
    return {
        "Chart": chart,
        "Higher/Lower": click,
        "Trading History": history,
        "PURCHASE TIME": timer,
    }
