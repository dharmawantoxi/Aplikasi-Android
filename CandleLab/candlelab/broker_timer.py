"""OCR opsional untuk timer PURCHASE TIME; gambar tidak ditulis ke disk."""
import csv
import io
import os
from pathlib import Path
import re
import shutil
import subprocess

from PIL import ImageOps


def timer_text(raw):
    text = raw.strip()
    return text if re.fullmatch(r'[0-9]{2}:[0-5][0-9]', text) else 'tidak terbaca'


BUNDLED = Path(__file__).resolve().with_name("ocr_win64")


def timer_engine():
    if os.name == "nt" and (BUNDLED / "tesseract.exe").is_file():
        return str(BUNDLED / "tesseract.exe")
    exe = shutil.which('tesseract')
    if not exe:
        path = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Tesseract-OCR/tesseract.exe'
        if not path.is_file():
            return None
        exe = str(path)
    return exe


def _command(exe):
    command = [exe, 'stdin', 'stdout']
    if Path(exe) == BUNDLED / 'tesseract.exe':
        command.extend(['--tessdata-dir', str(BUNDLED / 'tessdata'), '-l', 'eng'])
    return command


def read_timer(image):
    exe = timer_engine()
    if not exe:
        return "Tesseract belum terpasang"
    gray = ImageOps.autocontrast(image.convert('L'))
    if gray.getpixel((0, 0)) < 128:
        gray = ImageOps.invert(gray)
    gray = gray.resize((gray.width*3, gray.height*3))
    data = io.BytesIO()
    ImageOps.expand(gray, border=10, fill='white').save(data, 'PNG')
    result = subprocess.run([*_command(exe), '--psm', '7', '-c',
                             'tessedit_char_whitelist=0123456789:'], input=data.getvalue(),
                            capture_output=True, timeout=2, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return timer_text(result.stdout.decode(errors='replace')) if not result.returncode else 'OCR gagal'


def locate_timer(tsv, size):
    """Cari satu MM:SS di samping/tepat di bawah label PURCHASE TIME."""
    words = []
    for r in csv.DictReader(io.StringIO(tsv), delimiter="\t", quoting=csv.QUOTE_NONE):
        text = (r.get("text") or "").strip().upper()
        if text:
            words.append((text, *(int(r[k]) for k in ("left", "top", "width", "height"))))
    hits = set()
    for text, x, y, w, h in words:
        if text != "PURCHASE":
            continue
        for label, u, v, a, b in words:
            if label.strip(":") != "TIME" or not (abs(y-v) < h and x+w-2 <= u <= x+w+2*h):
                continue
            for value, tx, ty, tw, th in words:
                if not re.fullmatch(r"[0-9]{2}:[0-5][0-9]", value):
                    continue
                below = y+h*0.7 <= ty <= y+4*h and x-2*h <= tx+tw/2 <= u+a+2*h
                beside = abs(ty-y) <= h and u+a <= tx <= u+a+2*h
                if below or beside:
                    pad = max(5, h//3)
                    hits.add((max(0, tx-pad), max(0, ty-pad), min(size[0], tx+tw+pad), min(size[1], ty+th+pad)))
    return hits.pop() if len(hits) == 1 else None


def screen_words(image, exe):
    data = io.BytesIO()
    image.save(data, 'PNG')
    result = subprocess.run([*_command(exe), '--psm', '11', '-c', 'tessedit_create_tsv=1'], input=data.getvalue(),
                            capture_output=True, timeout=8, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if result.returncode:
        raise ValueError('OCR gagal')
    return result.stdout.decode(errors="replace")


def find_timer(image, exe):
    return locate_timer(screen_words(image, exe), image.size)
