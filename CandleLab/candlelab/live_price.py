"""OCR lokal khusus label harga hitam berujung panah, bukan seluruh sumbu harga."""
import csv
import io
import re
import subprocess
from PIL import ImageChops, ImageOps
from .broker_timer import timer_engine, _command


def price_crop(image):
    # Black tag: vertical right edge and a left point widest at mid-height.
    w, h = image.size
    left = max(0, w - min(400, max(265, w//3)))
    strip = image.crop((left, 0, w, h)).convert('RGB')
    bright = ImageChops.lighter(ImageChops.lighter(*strip.split()[:2]), strip.getchannel('B'))
    # Broker may render the badge translucent charcoal rather than pure black.
    mask = bright.point(lambda v: 255 if v < 72 else 0).tobytes()
    width = strip.width
    bands, rows = [], []
    for y in range(h+1):
        line = mask[y*width:(y+1)*width]
        if line.count(255) >= 32:
            rows.append(y)
            continue
        if 12 <= len(rows) <= 100:
            top, bottom = rows[0], rows[-1]
            edges = []
            # Sample off the horizontal price line crossing the exact midpoint.
            for at in (top+2, top + (bottom-top)*2//5, bottom-2):
                row = mask[at*width:(at+1)*width]
                end = row.rfind(b'\xff')
                # Ignore isolated black pixels farther left than the badge.
                start = row.rfind(b'\0'*12, 0, end) + 12
                edges.append((start, end))
            (x1,r1),(x2,r2),(x3,r3) = edges
            if (min(x1,x3)-x2 >= 3 and abs(x1-x3)<=6 and max(r1,r2,r3)-min(r1,r2,r3)<=3
                    and 1.6*len(rows) < r2-x2 < 10*len(rows)):
                bands.append((max(x1,x3)+1, top+2, min(r1,r2,r3), bottom-1))
        rows = []
    if len(bands) == 1:
        # Max channel retains both red digits and the smaller white prefix.
        ink = bright.crop(bands[0]).point(lambda v: 0 if v >= 100 else 255)
        box = ImageOps.invert(ink).getbbox()
        if box:
            ink = ink.crop(box)
            return ImageOps.expand(ink.resize((ink.width*3,ink.height*3)), 12, 'white')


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
        crop = price_crop(image)
        if crop is None:
            return '', 'Label panah gelap tidak ditemukan secara unik.'
        data = io.BytesIO()
        crop.save(data, 'PNG')
        result = subprocess.run([*_command(exe), '--psm', '7', '-c', 'tessedit_char_whitelist=0123456789.',
                                 '-c', 'tessedit_create_tsv=1'], input=data.getvalue(), capture_output=True,
                                timeout=1, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        if result.returncode:
            return '', 'Mesin OCR gagal membaca gambar.'
        quote = price_text(result.stdout.decode(errors='replace'))
        return quote, '' if quote else 'Label ditemukan, tetapi angka desimal belum terbaca dengan yakin.'
    except (OSError, subprocess.TimeoutExpired, ValueError, KeyError, TypeError):
        return '', 'Pembacaan OCR gagal atau melebihi batas waktu.'


def read_price(image):
    return inspect_price(image)[0]
