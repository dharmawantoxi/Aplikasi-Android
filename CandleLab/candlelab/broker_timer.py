"""OCR opsional untuk timer PURCHASE TIME; gambar tidak ditulis ke disk."""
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


def read_timer(image):
    exe = shutil.which('tesseract')
    if not exe:
        path = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Tesseract-OCR/tesseract.exe'
        if not path.is_file():
            return 'Tesseract belum terpasang'
        exe = str(path)
    gray = ImageOps.autocontrast(image.convert('L'))
    if gray.getpixel((0, 0)) < 128:
        gray = ImageOps.invert(gray)
    gray = gray.resize((gray.width*3, gray.height*3))
    data = io.BytesIO()
    ImageOps.expand(gray, border=10, fill='white').save(data, 'PNG')
    result = subprocess.run([exe, 'stdin', 'stdout', '--psm', '7', '-c',
                             'tessedit_char_whitelist=0123456789:'], input=data.getvalue(),
                            capture_output=True, timeout=2, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return timer_text(result.stdout.decode(errors='replace')) if not result.returncode else 'OCR gagal'
