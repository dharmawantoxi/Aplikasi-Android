#!/usr/bin/env python3
"""Gerbang wajib sebelum bab novel diserahkan.

Dua tugas:

    python3 tools/periksa.py buat 006   # buat daftar temuan kosong Novel/Temuan-006.md
    python3 tools/periksa.py 006        # gerbang: daftar temuan harus terisi + pemeriksaan mekanis

Gerbang ini dibuat karena perintah "baca Pedoman.md lebih dulu" sudah tertulis
besar di Novel/README.md dan tetap bisa dilewati tanpa jejak. Yang tidak bisa
dilewati: berkas daftar temuan yang masih kosong (kelihatan oleh editor) dan
pemeriksaan yang keluar dengan kode galat.

Butir daftar periksa TIDAK disalin ke skrip ini; skrip membaca PraKirim.md
setiap kali dijalankan, sehingga butir yang ditambah editor otomatis ikut.
"""

import os
import re
import statistics
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRAKIRIM = os.path.join(ROOT, 'Novel', 'PraKirim.md')
MULAI = '## Daftar periksa wajib tiap bab (A–H)'
NOMOR = '…'

KATA_TERLARANG = [
    'bukan main', 'jurus', 'tehnik', 'nampak', 'silahkan', 'ijin', 'nasehat',
    'praktek', 'resiko', 'merubah', 'jaman', 'sekedar', 'komplek', 'nomer',
    'respon', 'obyek', 'kalo', 'gak', 'udah', 'banget', 'cuma', 'kayak', 'bikin',
]
PLEONASME = ['adalah merupakan', 'agar supaya', 'demi untuk', 'mundur ke belakang',
             'naik ke atas', 'kembali lagi', 'sejak dari']
# Kata benda yang wajib memakai bentuk lengkap (Pedoman.md:124, PraKirim.md:291).
BENDA_LENGKAP = {
    'ambang': r'(pintu|gerbang|jendela)',
    'bingkai': r'(jendela|pintu)',
    'terali': r'(jendela|besi)',
    'papan': r'(lantai|kayu|tulis|nama|dinding|tempat tidur)',
    'kerah': r'baju',
}
SEBUTAN_UMUM = r'\b(anak itu|bocah itu|perempuan itu|lelaki itu|orang itu)\b'


def baca_butir():
    """Ambil butir `- [ ]` dari PraKirim.md beserta judul kelompoknya."""
    teks = open(PRAKIRIM, encoding='utf-8').read()
    teks = teks[teks.index(MULAI):]
    butir, kelompok = [], 'Umum'
    for baris in teks.split('\n'):
        b = baris.strip()
        if b.startswith('**') and b.endswith('**'):
            kelompok = b.strip('*').strip()
        elif b.startswith('## '):
            kelompok = b[3:].strip()
        elif b.startswith('- [ ]'):
            butir.append((kelompok, b[5:].strip()))
    return butir


def buat(nomor):
    butir = baca_butir()
    jalur = os.path.join(ROOT, 'Novel', 'Temuan-%s.md' % nomor)
    if os.path.exists(jalur):
        print('Sudah ada: %s' % jalur)
        return 0
    kumpulan = []
    for kelompok in dict.fromkeys(k for k, _ in butir):
        kumpulan.append('\n## %s\n' % kelompok)
        for k, isi in butir:
            if k == kelompok:
                kumpulan.append('- [ ] %s\n  - Hasil: %s\n' % (isi, NOMOR))
    kepala = (
        '# Daftar temuan internal — Bab %s\n\n'
        '**Status:** belum dikerjakan. **Berkas ini wajib terisi seluruhnya sebelum bab diserahkan.**\n\n'
        'Cara mengisi: setiap kotak kosong di bawah diganti menjadi kotak tercentang, dan setiap '
        'baris hasil yang masih berisi titik-titik diganti hasil yang sebenarnya: `lulus`, '
        '`temuan: <lokasi> lalu <perbaikan>`, atau `terbuka: <alasan>`. Jangan menghapus butir. '
        'Kalau satu butir tidak dapat dikerjakan, tulis alasannya.\n\n'
        'Gerbang: `python3 tools/periksa.py %s` harus **LOLOS** sebelum bab diserahkan, dan '
        'keluaran gerbang itu disalin ke pesan penyerahan.\n\n'
        'Sesudah butir terakhir ada bagian **Rujukan Pedoman**. Isinya wajib paling sedikit delapan '
        'baris berbentuk `- :NNN “kutipan”`: nomor baris di `Novel/Pedoman.md` lalu kutipan harfiah '
        'dari baris itu. Gerbang mencocokkan setiap kutipan dengan isi berkas, jadi bagian itu tidak '
        'dapat diisi tanpa membuka Pedoman.\n\n'
        'Butir di bawah dibaca langsung dari `PraKirim.md` saat berkas ini dibuat; kalau editor '
        'menambah butir, buat ulang dengan `python3 tools/periksa.py buat %s` setelah menghapus '
        'berkas ini.\n' % (nomor, nomor, nomor)
    )
    rujukan = ('\n## Rujukan Pedoman yang dipakai bab ini — wajib, minimal 8\n\n'
               'Satu baris untuk satu aturan yang benar-benar dipakai: nomor baris di '
               '`Novel/Pedoman.md`, lalu kutipan harfiah dari baris itu di dalam tanda petik. '
               'Contoh bentuknya: `- :128 “Kalimat yang butuh tafsir.”`\n\n'
               '- :000 “isi kutipan belum diisi”\n')
    open(jalur, 'w', encoding='utf-8').write(kepala + ''.join(kumpulan) + rujukan)
    print('Dibuat: %s (%d butir)' % (jalur, len(butir)))
    return 0


def naskah(nomor):
    for calon in ('Draft', 'Novel'):
        jalur = os.path.join(ROOT, calon, '%s.md' % nomor)
        if os.path.exists(jalur):
            return jalur
    return None


def gerbang(nomor):
    gagal, periksa = [], []

    # --- 1. daftar temuan ---
    daftar = os.path.join(ROOT, 'Novel', 'Temuan-%s.md' % nomor)
    butir = baca_butir()
    if not os.path.exists(daftar):
        gagal.append('Novel/Temuan-%s.md belum ada — daftar temuan wajib dibuat dan diisi '
                     '(python3 tools/periksa.py buat %s)' % (nomor, nomor))
    else:
        isi = open(daftar, encoding='utf-8').read()
        sisa = isi.count('- [ ]')
        kotak = sisa + isi.count('- [x]')
        kosong = len(re.findall(r'Hasil:\s*%s' % NOMOR, isi))
        if sisa:
            gagal.append('daftar temuan: %d butir belum dicentang' % sisa)
        if kosong:
            gagal.append('daftar temuan: %d butir belum diisi hasilnya' % kosong)
        if kotak != len(butir):
            gagal.append('daftar temuan: %d kotak untuk %d butir — butir ada yang dihapus '
                         'atau ditambah; buat ulang berkasnya' % (kotak, len(butir)))

        # rujukan Pedoman harus cocok dengan isi berkas
        bagian = isi.split('## Rujukan Pedoman')
        if len(bagian) < 2:
            gagal.append('daftar temuan: bagian “Rujukan Pedoman” belum ada')
        else:
            teks = bagian[1]
            ref = re.findall(r'^- :(\d{3}) [“"](.+)[”"]\s*$', teks, re.M)
            def normal(x):
                return ' '.join(x.replace('*', '').replace('`', '').split())
            isi_pedoman = open(os.path.join(ROOT, 'Novel', 'Pedoman.md'), encoding='utf-8').read().split('\n')
            if len(ref) < 8:
                gagal.append('rujukan Pedoman: baru %d baris, minimal 8' % len(ref))
            for nomor_baris, kutipan in ref:
                n = int(nomor_baris)
                if n < 1 or n > len(isi_pedoman):
                    gagal.append('rujukan Pedoman :%s di luar berkas' % nomor_baris)
                elif normal(kutipan) not in normal(isi_pedoman[n - 1]):
                    gagal.append('rujukan Pedoman :%s tidak cocok dengan baris itu: “%s”'
                                 % (nomor_baris, kutipan[:50]))

    # --- 2. naskah ---
    jalur = naskah(nomor)
    if jalur is None:
        gagal.append('naskah belum ada: Draft/%s.md atau Novel/%s.md' % (nomor, nomor))
        return laporkan(gagal, periksa)

    s = open(jalur, encoding='utf-8').read()
    baris = s.split('\n')
    judul = baris[0]
    if not re.fullmatch(r'# Bab \d+ — .+', judul.strip()):
        gagal.append('baris pertama bukan judul `# Bab N — Judul`: %r' % judul[:60])
    if s.count('"'):
        gagal.append('ada %d tanda petik lurus ASCII' % s.count('"'))
    if s.count('“') != s.count('”'):
        gagal.append('petik melengkung tidak seimbang: %d buka / %d tutup' % (s.count('“'), s.count('”')))
    if re.search(r'  +', s):
        gagal.append('ada spasi ganda')
    if re.search(r'[ \t]+$', s, re.M):
        gagal.append('ada spasi di akhir baris')
    if '\n\n\n' in s:
        gagal.append('ada baris kosong berturut-turut')
    for pola in KATA_TERLARANG + PLEONASME:
        if re.search(r'\b%s\b' % re.escape(pola), s):
            gagal.append('kata terlarang/pelanggaran tetap: %r' % pola)
    for m in re.finditer(r'(?:^|[.!?”]\s+)(Tetapi|Dan|Serta|Sedangkan|Melainkan)\b', s):
        gagal.append('konjungsi di awal kalimat: %r' % s[m.start():m.end() + 25].strip())
    for m in re.finditer(r'\bdaripada\b', s):
        periksa.append('“daripada” — pastikan perbandingan: …%s…' % s[max(0, m.start() - 40):m.end() + 20].replace('\n', ' '))
    for kata, lanjutan in BENDA_LENGKAP.items():
        for m in re.finditer(r'\b%s\b(?!\s+%s)' % (kata, lanjutan), s):
            gagal.append('kata benda berdiri sendiri: …%s…'
                         % s[max(0, m.start() - 35):m.end() + 15].replace('\n', ' '))
    for m in re.finditer(SEBUTAN_UMUM, s):
        periksa.append('sebutan umum — hanya untuk tokoh belum bernama: …%s…'
                       % s[max(0, m.start() - 40):m.end() + 15].replace('\n', ' '))
    for m in re.finditer(r',\s*(hanya|bukan|melainkan|cuma)\b', s):
        periksa.append('klausa sesudah koma pendek — periksa predikatnya: …%s…'
                       % s[max(0, m.start() - 50):m.end() + 35].replace('\n', ' '))

    kata = re.findall(r'\w+', s.lower())
    ulang = {}
    for i in range(len(kata) - 4):
        k = ' '.join(kata[i:i + 5])
        ulang[k] = ulang.get(k, 0) + 1
    for k, n in ulang.items():
        if n > 1:
            periksa.append('lima kata berulang %dx: %r' % (n, k))

    isi = [b for b in baris if b.strip() and not b.startswith('#') and b.strip() != '***']
    badan = re.sub(r'\s+', ' ', ' '.join(isi))
    kal = [x.strip() for x in re.split(r'(?<=[.!?])\s+', badan) if x.strip()]
    p = [len(x.split()) for x in kal]
    jumlah = len(badan.split())
    if jumlah < 2500:
        gagal.append('kata isi cerita %d < 2.500' % jumlah)
    print('%s: %d kata, %d paragraf, %d kalimat, rata %.1f, median %d, '
          '≤6 kata %d%%, 13–20 %d%%, >20 %d%%, petik %d/%d, *** %d'
          % (os.path.relpath(jalur, ROOT), jumlah, len(isi), len(kal), sum(p) / len(p),
             statistics.median(p),
             100 * sum(1 for n in p if n <= 6) / len(p),
             100 * sum(1 for n in p if 13 <= n <= 20) / len(p),
             100 * sum(1 for n in p if n > 20) / len(p),
             s.count('“'), s.count('”'), sum(1 for b in baris if b.strip() == '***')))
    return laporkan(gagal, periksa)


def laporkan(gagal, periksa):
    print()
    for g in gagal:
        print('GAGAL   %s' % g)
    for p in periksa:
        print('PERIKSA %s' % p)
    print()
    if gagal:
        print('HASIL: GAGAL — %d masalah wajib diperbaiki sebelum bab diserahkan.' % len(gagal))
        return 1
    print('HASIL: LOLOS — %d hal yang masih harus dibaca manusia.' % len(periksa))
    return 0


def main():
    a = sys.argv[1:]
    if len(a) == 2 and a[0] == 'buat' and re.fullmatch(r'\d{3}', a[1]):
        return buat(a[1])
    if len(a) == 1 and re.fullmatch(r'\d{3}', a[0]):
        return gerbang(a[0])
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main())
