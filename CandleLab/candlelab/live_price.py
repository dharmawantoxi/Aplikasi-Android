"""OCR lokal angka pada label harga berujung panah, bukan seluruh sumbu harga."""
import csv
import io
import re
import subprocess
from PIL import Image, ImageChops, ImageOps
from .broker_timer import timer_engine, _command


def _locate_digits(image):
    # Price badge: vertical right edge and a left point widest at mid-height.
    w, h = image.size
    left = max(0, w - min(400, max(265, w//3)))
    strip = image.crop((left, 0, w, h)).convert('RGB')
    # Separate contrasting regions using the crop's histogram (Otsu).
    # Check both sides of the split: neither colour nor polarity identifies price.
    gray = ImageOps.grayscale(strip)
    hist = gray.histogram()
    total = gray.width * gray.height
    moment = sum(i*n for i,n in enumerate(hist))
    count = partial = 0
    best = -1
    threshold = 0
    for i,n in enumerate(hist):
        count += n
        partial += i*n
        if count and count < total:
            score = (moment*count-partial*total)**2 / (count*(total-count))
            if score > best:
                best, threshold = score, i
    bands = set()
    # Try several contrast levels; individual themes can have multiple modes.
    for level in (threshold, threshold//2, threshold//4, 255-(255-threshold)//2, 255-(255-threshold)//4):
        for polarity in (True, False):
            mask = gray.point(lambda v: 255 if (v <= level) == polarity else 0).tobytes()
            width = gray.width
            rows = []
            for y in range(h+1):
                line = mask[y*width:(y+1)*width]
                if line.count(255) >= 32:
                    rows.append(y)
                    continue
                if 12 <= len(rows) <= 100:
                    top,bottom = rows[0],rows[-1]
                    edges = []
                    for at in (top+2,top+(bottom-top)*2//5,bottom-2):
                        row = mask[at*width:(at+1)*width]
                        end = row.rfind(b'\xff')
                        start = row.rfind(b'\0'*12,0,end) + 12
                        edges.append((start,end))
                    (x,r),(tip,m),(u,v) = edges
                    if min(x,u)-tip >= 3 and abs(x-u)<=6 and max(r,m,v)-min(r,m,v)<=3 and 1.6*len(rows)<m-tip<10*len(rows):
                        # Reject a neighbouring bell/icon: the triangular tip must
                        # be connected to the badge and slope on both halves.
                        starts = []
                        for dy in (.12,.27,.42,.58,.73,.88):
                            pos = int(top+dy*(bottom-top))*width
                            j = max(x,u)+2
                            while j >= 0 and mask[pos+j]:
                                j -= 1
                            starts.append(j+1)
                        if starts[0] > starts[1] > starts[2] and starts[3] < starts[4] < starts[5]:
                            bands.add((max(x,u)+1,top+3,min(r,m,v)-1,bottom-3))
                rows.clear()
    # Different levels can outline the same tag a pixel apart.
    if bands and all(max(values)-min(values)<=4 for values in zip(*bands)):
        bands = {min(bands)}
    if not bands:
        return None, "Lokasi angka harga tidak ditemukan."
    if len(bands) > 1:
        return None, "Beberapa kandidat lokasi angka harga; bacaan ambigu."
    region = strip.crop(bands.pop())
    # Measure contrast relative to the actual tag background in each channel;
    # light/dark labels and differently coloured digits use the same rule.
    bg = region.getpixel((0,0))
    diff = ImageChops.difference(region, Image.new('RGB', region.size, bg))
    red, green, blue = diff.split()
    ink = ImageChops.lighter(ImageChops.lighter(red,green),blue).point(lambda v: 0 if v>=55 else 255)
    box = ImageOps.invert(ink).getbbox()
    if box:
        ink = ink.crop(box)
        return ImageOps.expand(ink.resize((ink.width*3,ink.height*3)), 12, 'white'), ''
    return None, 'Label ditemukan, tetapi digit tidak terlihat.'


def price_crop(image):
    return _locate_digits(image)[0]


def price_text(tsv):
    words = [r for r in csv.DictReader(io.StringIO(tsv), delimiter='\t') if (r.get('text') or '').strip()]
    if len(words) == 1 and float(words[0]['conf']) >= 70:
        text = words[0]['text'].strip()
        if re.fullmatch(r'[0-9]{1,10}\.[0-9]{1,8}', text) and float(text)>0:
            return text
    return ''


def inspect_price(image):
    try:
        exe = timer_engine()
        if not exe:
            return '', 'Mesin OCR tidak ditemukan.'
        crop, reason = _locate_digits(image)
        if crop is None:
            return '', reason
        data = io.BytesIO()
        crop.save(data, 'PNG')
        result = subprocess.run([*_command(exe), '--psm', '7', '-c', 'tessedit_char_whitelist=0123456789.',
                                 '-c', 'tessedit_create_tsv=1'], input=data.getvalue(), capture_output=True,
                                timeout=1, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        if result.returncode:
            return '', 'Mesin OCR gagal membaca gambar.'
        quote = price_text(result.stdout.decode(errors='replace'))
        return quote, '' if quote else 'Label ditemukan, tetapi angka desimal belum terbaca dengan yakin.'
    except subprocess.TimeoutExpired:
        return '', 'Mesin OCR melebihi batas waktu.'
    except (OSError, ValueError, KeyError, TypeError):
        return '', 'Pembacaan OCR gagal.'


def read_price(image):
    return inspect_price(image)[0]
