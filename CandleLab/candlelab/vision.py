"""Deteksi candlestick berwarna dari gambar, tanpa OCR atau layanan cloud.

Harga hasil deteksi hanya memakai skala piksel relatif. Model warna tidak
memerlukan harga pasar absolut, tetapi pengguna tetap harus memeriksa preview.
"""
from __future__ import annotations

from dataclasses import dataclass
from statistics import median
from typing import TYPE_CHECKING, Optional

from .model import MIN_CANDLES, Candle, DOJI, GREEN, RED

if TYPE_CHECKING:
    from PIL import Image


@dataclass
class Component:
    direction: int
    box: tuple[int, int, int, int]
    area: int
    row_counts: dict[int, int]

    @property
    def center_x(self) -> float:
        return (self.box[0] + self.box[2]) / 2

    @property
    def width(self) -> int:
        return self.box[2] - self.box[0] + 1

    @property
    def height(self) -> int:
        return self.box[3] - self.box[1] + 1


@dataclass
class DetectedCandle:
    candle: Candle
    direction: int
    box: tuple[int, int, int, int]
    body_box: tuple[int, int, int, int]


@dataclass
class VisionResult:
    candles: list[Candle]
    detections: list[DetectedCandle]
    annotated_image: "Image.Image"
    confidence: float
    candidate_count: int
    warning: str = ""

    @property
    def sequence(self) -> str:
        return "".join("H" if item.direction == GREEN else "M" if item.direction == RED else "D"
                       for item in self.detections)


def colour_masks(image: "Image.Image") -> tuple[bytearray, bytearray]:
    """Masker piksel hijau/merah; dipakai juga untuk mengenali tombol broker."""
    rgb = image.convert("RGB")
    green = bytearray(rgb.width * rgb.height)
    red = bytearray(rgb.width * rgb.height)
    pixels = list(rgb.getdata())
    for index, (r, g, b) in enumerate(pixels):
        brightest = max(r, g, b)
        if brightest < 65 or (brightest - min(r, g, b)) / brightest < 0.27:
            continue
        # Mencakup hijau murni dan teal yang umum dipakai grafik trading.
        if g - r >= 28 and g - b >= 4 and g >= r * 1.16 and g >= b * 0.97:
            green[index] = 1
        elif r - g >= 32 and r - b >= 27 and r >= g * 1.20 and r >= b * 1.16:
            red[index] = 1
    return green, red


def _components(mask: bytearray, width: int, height: int, direction: int) -> list[Component]:
    visited = bytearray(mask)
    components: list[Component] = []
    for start in range(width * height):
        if not visited[start]:
            continue
        visited[start] = 0
        stack = [start]
        min_x = max_x = start % width
        min_y = max_y = start // width
        area = 0
        row_counts: dict[int, int] = {}
        while stack:
            index = stack.pop()
            x, y = index % width, index // width
            area += 1
            min_x, max_x = min(min_x, x), max(max_x, x)
            min_y, max_y = min(min_y, y), max(max_y, y)
            row_counts[y] = row_counts.get(y, 0) + 1
            for dy in (-1, 0, 1):
                ny = y + dy
                if ny < 0 or ny >= height:
                    continue
                for dx in (-1, 0, 1):
                    nx = x + dx
                    if nx < 0 or nx >= width or (dx == 0 and dy == 0):
                        continue
                    neighbour = ny * width + nx
                    if visited[neighbour]:
                        visited[neighbour] = 0
                        stack.append(neighbour)
        if area >= 4:
            components.append(Component(direction, (min_x, min_y, max_x, max_y), area, row_counts))
    return components


def _is_candle_like(component: Component) -> bool:
    """Bentuk body candle: mendekati persegi panjang, bukan teks atau tombol.

    Body candle yang terisi padat oleh rasio area/lebar. Wick membuat tinggi
    komponen sedikit lebih besar, sedangkan ikon/teks/logo punya baris tipis
    yang tidak konsisten.
    """
    if component.width < 2 or component.height < 4:
        return False
    # Kolom body (left/right/bottom/top) cukup padat? Baris label teks tipis.
    columns: dict[int, int] = {}
    for y, count in component.row_counts.items():
        if count >= component.width * 0.5:
            columns[y] = columns.get(y, 0) + 1
    filled_rows = len(columns)
    if filled_rows / component.height < 0.18:
        return False
    # Body, termasuk hollow, harus mendominasi tinggi komponen (wick relatif tipis).
    body = _body_box(component)
    if body is None:
        return False
    if (body[3] - body[1] + 1) / component.height < 0.2:
        return False
    return True


def _outlined_or_long_wick(component, mask, stride):
    """Konfirmasi body persegi dari piksel tepinya, bukan rasio tinggi wick."""
    if component.width < 6:
        return False
    body = _body_box(component)
    if body is None:
        return False
    left, top, right, bottom = body
    if min(component.row_counts[y] for y in (top, bottom)) < component.width * 0.85:
        return False
    if any(not mask[y*stride+left] or not mask[y*stride+right]
           for y in range(top, bottom+1)):
        return False
    # Harus terlihat wick tipis yang tersambung di tengah, bukan kotak teks.
    center = round(component.center_x)
    wick = [y for y in range(component.box[1], component.box[3]+1) if y < top or y > bottom]
    return len(wick) >= 3 and all(component.row_counts.get(y, 0) <= component.width * 0.3
                                  and any(mask[y*stride+x] for x in range(center-1, center+2))
                                  for y in wick)


def _typical_width(components: list[Component]) -> int:
    """Lebar body yang paling khas; candle berbagi lebar, teks/ikon tidak."""
    widths = [item.width for item in components]
    ranked = sorted(set(widths), key=lambda value: (widths.count(value), value), reverse=True)
    return ranked[0] if ranked else 0


def _body_box(component: Component) -> Optional[tuple[int, int, int, int]]:
    """Batas body; baris wick dominan juga diterima agar candle tipis tetap terbaca."""
    x1, y1, x2, y2 = component.box
    threshold = max(2, round(component.width * 0.50))
    strong = [y for y, count in component.row_counts.items() if count >= threshold]
    if not strong or max(strong) - min(strong) + 1 < 2:
        return None
    if component.width >= 6:
        wide = [y for y, count in component.row_counts.items() if count >= component.width * 0.75]
        if len(wide) >= 2:
            return x1, min(wide), x2, max(wide)
    return x1, min(strong), x2, max(strong)


def _recover_short_bars(anchors, candidates):
    """Pulihkan body pendek hanya di slot unik pada grid candle yang terbaca."""
    if len(anchors) < 3:
        return anchors
    width = median(bar.width for bar in anchors)
    xs = [bar.center_x for bar in anchors]
    gaps = [b-a for a, b in zip(xs, xs[1:])]
    pitch = min(gaps)  # minimal satu pasangan tetangga harus benar-benar terlihat
    if pitch <= width:
        return anchors
    origin = xs[0]
    def slot(bar):
        return round((bar.center_x-origin)/pitch)
    def aligned(bar):
        return (abs(bar.center_x-origin-slot(bar)*pitch) <= max(1, pitch*0.08)
                and abs(bar.width-width) <= max(1, width*0.12))
    if not all(aligned(bar) for bar in anchors):
        return anchors
    occupied = {slot(bar): bar for bar in anchors}
    slots = {}
    for bar in candidates:
        k = slot(bar)
        if k not in occupied and aligned(bar) and bar.height < max(b.height for b in anchors):
            slots.setdefault(k, []).append(bar)
    # Jangan lompat dari tepi chart ke teks berwarna yang kebetulan sejajar.
    for k, bars in sorted(slots.items(), key=lambda pair: min(abs(pair[0]-i) for i in occupied)):
        if len(bars) == 1 and (k-1 in occupied or k+1 in occupied):
            occupied[k] = bars[0]
    return [occupied[k] for k in sorted(occupied)]


def _regular_series(components: list[Component]) -> tuple[list[Component], float]:
    """Pilih deret dengan lebar dan spasi horizontal yang paling konsisten."""
    if len(components) < 3:
        return components, 0.35 if components else 0.0
    original = components
    widths = [item.width for item in components]
    common_width = _typical_width(components)
    if common_width <= 0:
        common_width = median(widths)
    # Candle lebih tinggi daripada lebar body-nya. Teks/label tombol hampir selalu
    # lebar dan tipis, sehingga disaring sebelum pencarian deret.
    aspect = [item for item in components if item.height >= item.width * 0.5]
    if len(aspect) >= 3:
        components = aspect
    common_width = _typical_width(components) or common_width
    # Satu deret candle umumnya memiliki lebar body yang hampir sama. Mode dipakai
    # agar teks/ikon yang jumlahnya banyak tidak menggeser lebar candle sebenarnya.
    width_filtered = [item for item in components if abs(item.width - common_width) <= max(1, common_width * 0.30)]
    if not width_filtered:
        width_filtered = [item for item in components
                          if abs(item.width - median(widths)) <= max(1, median(widths) * 0.35)]
    if len(width_filtered) >= max(3, len(components) * 0.20):
        components = width_filtered

    # Satu komponen per posisi x. Jika volume ikut terpilih, komponen yang lebih
    # tinggi dipertahankan; memotong area volume tetap sangat disarankan.
    components = sorted(components, key=lambda item: item.center_x)
    deduplicated: list[Component] = []
    tolerance = max(1.5, common_width * 0.45)
    for item in components:
        if deduplicated and abs(item.center_x - deduplicated[-1].center_x) <= tolerance:
            if item.height * item.area > deduplicated[-1].height * deduplicated[-1].area:
                deduplicated[-1] = item
        else:
            deduplicated.append(item)
    components = deduplicated
    if len(components) < 3:
        return components, 0.3

    differences = [b.center_x - a.center_x for a, b in zip(components, components[1:])]
    positive = [value for value in differences if value >= 2]
    if not positive:
        return components, 0.2
    spacing = median(positive)
    if spacing <= 0:
        return components, 0.2

    # Longest chain dengan langkah 1–4 kali spasi median. Langkah lebih dari
    # satu memungkinkan candle yang tidak terdeteksi tetap berada dalam deret.
    chains: list[list[int]] = [[index] for index in range(len(components))]
    errors: list[float] = [0.0 for _ in components]
    for index in range(len(components)):
        best_score = 1.0
        for previous in range(index):
            distance = components[index].center_x - components[previous].center_x
            steps = max(1, round(distance / spacing))
            if steps > 4:
                continue
            error = abs(distance - steps * spacing) / (steps * spacing)
            if error > 0.38:
                continue
            score = len(chains[previous]) + 1 - error * 0.25 - (steps - 1) * 0.04
            if score > best_score:
                best_score = score
                chains[index] = chains[previous] + [index]
                errors[index] = errors[previous] + error
    best = max(range(len(chains)), key=lambda index: (len(chains[index]), -errors[index]))
    selected = [components[index] for index in chains[best]]

    # Tombol/ikon kecil bisa sejajar dengan deret candle. Candle sungguhan jauh
    # lebih tinggi, sehingga komponen yang ekstrem pendek dibuang.
    if len(selected) >= 5:
        median_height = median(item.height for item in selected)
        kept = [item for item in selected if item.height >= median_height * 0.35]
        if len(kept) >= 3:
            selected = kept

    consistency = 1.0 / (1.0 + errors[best] / max(1, len(selected) - 1))
    coverage = len(selected) / len(components)
    confidence = max(0.0, min(1.0, consistency * (0.55 + 0.45 * coverage)))
    return _recover_short_bars(selected, original), confidence


def _too_small(detections: list[DetectedCandle]) -> bool:
    """True bila body candle yang terbaca lebih mirip potongan ikon/teks.

    Candle sungguhan pada chart broker biasanya minimal ~6 px pada sisi
    pendeknya. Nilai ini sengaja rendah agar chart yang sangat di-zoom-out
    tidak ikut ditolak.
    """
    if len(detections) < 3:
        return False
    heights = [item.body_box[3] - item.body_box[1] + 1 for item in detections]
    widths = [item.body_box[2] - item.body_box[0] + 1 for item in detections]
    # Potongan ikon/teks yang lolos sebagai "candle" luasnya sangat kecil,
    # mis. 13 × 9 px. Candle sungguhan yang di-zoom-out tetap lebih besar.
    return median(heights) * median(widths) <= 150 and median(heights) <= 10


def _candles_touch(detections: list[DetectedCandle]) -> bool:
    """Candle yang hampir menempel menyulitkan pemisahan body saat terbaca."""
    if len(detections) < 4:
        return False
    centers = [(item.box[0] + item.box[2]) / 2 for item in detections]
    gaps = [b - a for a, b in zip(centers, centers[1:]) if b > a]
    widths = [item.box[2] - item.box[0] + 1 for item in detections]
    if not gaps or not widths:
        return False
    return median(gaps) < median(widths) * 1.05


def detect_candles(image: "Image.Image") -> VisionResult:
    from PIL import ImageDraw

    # Batasi biaya connected-components pada tangkapan monitor besar.
    work = image.convert("RGB")
    if work.width > 1600 or work.height > 1600:
        ratio = min(1600 / work.width, 1600 / work.height)
        work = work.resize((max(1, round(work.width * ratio)), max(1, round(work.height * ratio))))
    if work.width < 20 or work.height < 20:
        empty = work.copy()
        return VisionResult([], [], empty, 0.0, 0, "Area terlalu kecil. Pilih area grafik yang lebih besar.")

    green_mask, red_mask = colour_masks(work)
    raw = _components(green_mask, work.width, work.height, GREEN)
    raw += _components(red_mask, work.width, work.height, RED)
    candidates: list[Component] = []
    for component in raw:
        # Batas ukuran relatif agar chart yang diperbesar/diskala tetap terbaca.
        if component.width > max(12, work.width * 0.16) or component.height > work.height * 0.95:
            continue
        if not _is_candle_like(component) and not _outlined_or_long_wick(
                component, green_mask if component.direction == GREEN else red_mask, work.width):
            continue
        if _body_box(component) is None:
            continue
        candidates.append(component)
    selected, confidence = _regular_series(candidates)
    selected.sort(key=lambda item: item.center_x)

    detections: list[DetectedCandle] = []
    for component in selected:
        body = _body_box(component)
        if body is None:
            continue
        x1, y1, x2, y2 = component.box
        _, body_top, _, body_bottom = body
        # Sumbu harga dibalik karena koordinat piksel bertambah ke bawah.
        high = float(work.height - y1)
        low = float(work.height - y2)
        if body_bottom - body_top <= 1:
            opening = closing = float(work.height - (body_top + body_bottom) / 2)
            direction = DOJI
        elif component.direction == GREEN:
            opening = float(work.height - body_bottom)
            closing = float(work.height - body_top)
            direction = GREEN
        else:
            opening = float(work.height - body_top)
            closing = float(work.height - body_bottom)
            direction = RED
        candle = Candle(opening, max(high, opening, closing), min(low, opening, closing), closing)
        detections.append(DetectedCandle(candle, direction, component.box, body))

    annotated = work.copy()
    draw = ImageDraw.Draw(annotated)
    for index, detection in enumerate(detections):
        color = "#20C997" if detection.direction == GREEN else "#FF6B6B" if detection.direction == RED else "#FFD166"
        x1, y1, x2, y2 = detection.box
        draw.rectangle((max(0, x1 - 2), max(0, y1 - 2), min(work.width - 1, x2 + 2), min(work.height - 1, y2 + 2)),
                       outline=color, width=2)
        if index == len(detections) - 1:
            draw.line((x2 + 4, 0, x2 + 4, work.height), fill="#FFD166", width=1)

    warning = ""
    if detections and _too_small(detections):
        # Ciri khas tangkapan yang salah: potongan ikon/teks, bukan body candle.
        warning = (
            "Objek terdeteksi terlalu kecil untuk candle (bisa jadi ikon/teks). "
            "Pastikan area chart benar-benar terlihat saat dibaca; CandleLab tidak boleh menutupinya."
        )
    elif len(detections) < MIN_CANDLES:
        warning = (f"Kurang dari {MIN_CANDLES} candle terdeteksi; perbesar area "
                   "atau perkecil zoom chart.")
    elif _candles_touch(detections):
        warning = "Candle tampak saling menempel sehingga batas body sulit dipisahkan. Perbesar skala chart lalu baca ulang."
    elif confidence < 0.65:
        warning = "Spasi/lebar deteksi kurang konsisten. Periksa preview dengan teliti."
    return VisionResult([item.candle for item in detections], detections, annotated,
                        confidence, len(candidates), warning)
