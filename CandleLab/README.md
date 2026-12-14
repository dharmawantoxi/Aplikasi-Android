# CandleLab

> **Mulai dengan GPT atau AI lain:** [Panduan setup semua AI di Windows](SETUP-AI.md)

> Penjelasan teknis lengkap: [CARA-KERJA.md](CARA-KERJA.md) — Desktop Probability Lab

**CandleLab** adalah aplikasi desktop untuk bereksperimen dengan probabilitas warna candlestick berikutnya: **hijau** (`close > open`) atau **merah** (`close < open`). Aplikasi ini bukan mesin jawaban pasti dan bukan penyedia sinyal trading. Model, data historis, dan hasil prediksi dapat diperiksa langsung oleh pengguna.

Dibangun dengan **Python dan Tkinter**. Grafik digambar dengan Canvas, sedangkan **Pillow** dipakai untuk menangkap dan membaca piksel layar. Data disimpan lokal. Mode lokal tidak memerlukan akun; AI online membutuhkan internet dan kunci API penyedia pilihan.

## Fitur

- **Mode live tanpa screenshot berulang**: pilih area sekali dengan `F9`, lalu grafik dan probabilitas diperbarui otomatis setiap 2 detik.
- Acuan akhir menit dikonfirmasi dalam dua pembacaan konsisten; candle paling kanan yang masih terbentuk dapat diabaikan dari model.
- **Baca langsung dari layar desktop**: pilih area chart dengan drag, deteksi candle hijau/teal dan merah, lalu verifikasi kotak deteksi sebelum mengimpor.
- Tangkap ulang area yang sama dengan `Ctrl+F8`; area dan screenshot hanya berada di memori sesi berjalan.
- Grafik hingga 64 candle terakhir dengan tooltip OHLC saat kursor diarahkan.
- Estimasi `P(Hijau)` dan `P(Merah)` yang selalu berjumlah 100%.
- Pola 1, 2, atau 3 arah candle; jendela 30, 60, 100, atau semua data.
- Model n-gram sederhana dengan penghalusan Bayesian menuju frekuensi dasar.
- Doji tampil pada grafik/tabel, tetapi diabaikan dalam pola dan tidak dinilai.
- Backtest **walk-forward**: setiap target hanya diprediksi dari candle sebelum target.
- Metrik jumlah sampel, akurasi model, akurasi baseline, dan **Brier score**.
- Kunci prediksi sebelum hasil diketahui. Saat OHLC aktual berikutnya ditambahkan, aplikasi menilai prediksi secara otomatis.
- Riwayat eksperimen selesai, tertunda, doji, dan dibatalkan. Mengganti/mengurangi data membatalkan prediksi tertunda agar hasil tidak dinilai pada data yang salah.
- Impor/ekspor CSV dan input OHLC manual dengan validasi.
- 96 candle simulasi saat pertama dibuka; selalu diberi label **DATA SIMULASI**, bukan harga pasar.
- Penyimpanan JSON atomik di folder data pengguna; tidak ada sinkronisasi atau pengiriman data.

## Menjalankan aplikasi

### Windows — dari source

1. Pasang **Python 3.10 atau lebih baru** dari python.org. Installer Python Windows umumnya sudah menyertakan Tkinter.
2. Buka folder `CandleLab` dan pasang dependensi pembacaan layar:

```bat
py -3 -m pip install -r requirements.txt
```

3. Klik dua kali **`run_candlelab.bat`**, atau jalankan:

```bat
py -3 candlelab.py
```

### Windows — file `.exe`

Workflow **CandleLab Desktop CI** menjalankan pengujian lalu membuat `CandleLab.exe` portable satu file. Unduh artifact **`CandleLab-Windows-x64`** dari run workflow yang berhasil. File tidak ditandatangani dengan sertifikat kode, sehingga Windows SmartScreen dapat menampilkan peringatan; periksa sumber dan hash artifact sebelum menjalankan.

Untuk membuat sendiri di Windows:

```bat
tools\build_windows.bat
```

Hasilnya berada di `dist\CandleLab.exe`. Build memerlukan koneksi internet hanya untuk memasang PyInstaller; aplikasi yang dihasilkan tetap bekerja offline.

### Linux

Pasang Python 3 dan Tkinter melalui package manager, lalu jalankan launcher:

```bash
# Debian/Ubuntu, jika Tkinter belum tersedia:
sudo apt install python3-tk

cd CandleLab
python3 -m pip install -r requirements.txt
./run_candlelab.sh
```

### macOS

Gunakan Python yang menyertakan Tkinter, lalu jalankan:

```bash
cd CandleLab
python3 -m pip install -r requirements.txt
python3 candlelab.py
```

## Alur eksperimen yang disarankan

1. Coba dahulu dengan data simulasi atau impor CSV pada **Data candle**.
2. Pilih pengaturan model pada **Prediksi**. Periksa jumlah pola yang cocok dan backtest, bukan hanya warna dominan.
3. Klik **Kunci prediksi untuk eksperimen**. Hanya satu prediksi tertunda yang diperbolehkan.
4. Setelah candle berikutnya benar-benar selesai, klik **Tambah candle aktual** dan masukkan OHLC.
5. Lihat skor pada **Eksperimen**. Ulangi hingga jumlah sampel memadai; beberapa tebakan benar tidak membuktikan model memiliki keunggulan.
6. Gunakan **Ekspor CSV** untuk membuat salinan data candle. Ekspor tidak mencakup riwayat eksperimen.

Pintasan: `Ctrl+N` tambah candle, `Ctrl+I` impor CSV, `Ctrl+S` ekspor CSV, `F5` muat ulang tampilan, **`F8` baca area layar baru**, **`Ctrl+F8` tangkap ulang area**, **`F9` mulai/stop live**, dan **`Ctrl+F9` pilih area live baru**.

## Mode overlay — tebakan langsung di atas chart IQ Option

Ini mode yang disarankan bila Anda ingin **IQ Option tetap menjadi layar utama**.

1. Buka chart di IQ Option, atur zoom agar **20+ candle** terlihat.
2. Tekan **`F7`** (atau klik **◱ Live di atas chart**).
3. Bila belum ada area tersimpan, drag area price chart satu kali. Setelah itu area **diingat**, jadi berikutnya `F7` langsung mulai.
4. Jendela CandleLab **hilang seluruhnya**. Yang tersisa hanya badge kecil di pojok layar:

   ```
   HIJAU 67%   next
               34 candle
   ```

   Badge selalu di atas jendela lain, **bisa diseret**, dan **klik kanan** untuk berpindah sudut. CandleLab memilih sudut yang tidak menutupi area chart.
5. Klik **⚙** atau dobel-klik badge untuk membuka jendela penuh (live tetap berjalan). Klik **✕** untuk berhenti.

Ukuran badge mengikuti isinya, jadi teks tidak pernah terpotong, dan posisinya selalu dijepit agar tetap utuh di dalam layar. Badge tetap terlihat saat pembacaan. ### Tebak otomatis per candle (mode live)

Saat live berjalan, CandleLab menebak **candle yang sedang berjalan** lalu membiarkan candle itu sendiri yang menilai hasilnya:

- Tebakan **dikunci** selama candle berjalan dan tidak diperbarui, agar tidak "selalu benar".
- Ketika candle selesai (chart bergeser satu langkah, atau riwayat bertambah), arah candle itu dibandingkan dengan tebakan.
- Badge menampilkan `tebakan candle INI / sisa 7/12 ... 40 dtk` selama menunggu, lalu `tebakan tadi BENAR / skor 8/12` atau `SALAH`.
- Di bawah 30 putaran, aplikasi menyatakan skor **belum bisa disimpulkan**.
- Doji dan tebakan 50% dilewati, tidak dihitung sebagai kalah.
- Bila jumlah candle menurun atau melompat, putaran diulang daripada menilai dengan candle yang salah.

Karena candle yang berjalan tidak dipakai sebagai dasar, area chart perlu menampilkan **6 candle** (bukan 5).

Tombol **Live di atas chart** dan **F7** selalu meminta Anda memilih area, agar tidak diam-diam membaca area yang salah. Gunakan **Ctrl+F7** untuk memakai area yang sudah diingat. Badge kini muncul di pojok atas lebih dulu, karena pojok kanan bawah biasanya berisi tombol Higher/Lower.

**Sertakan ruang kosong di kanan candle terakhir.** Kalau kotak area berhenti tepat di candle terakhir, candle berikutnya berada di luar area, jumlah candle tidak pernah berubah, dan badge akan terus menampilkan `0/0`. Selama menunggu, badge menampilkan titik berkedip dan lama menunggu (mis. `42s`); angka yang terus naik tanpa pernah dinilai berarti area perlu dipilih ulang. Sejarah benar/salah disimpan di `data.json` (`live_rounds`).

**Membedakan aplikasi salah vs prediksi buruk.** Panel tebak otomatis menampilkan `Yang dibaca: HMHHMHD…`: urutan candle yang dilihat aplikasi. Cocokkan dengan 12 candle terakhir di chart. Kalau cocok, deteksi benar dan skor rendah berarti prediksinya memang lemah. Kalau tidak cocok, area tangkapan yang salah. Tombol **Salin riwayat tebakan** menyalin log lengkap (probabilitas, tebakan, hasil, waktu) ke clipboard.

Model mulai bekerja dari **5 candle** (5 non-doji). Bila candle non-doji kurang dari **20**, badge hanya menampilkan arah tanpa persen dan diberi tanda **perkiraan lemah**, karena pada rentang itu angkanya sebagian besar berasal dari prior, bukan dari pola.

## Mode live — prediksi terus diperbarui

1. Buka chart dan atur zoom/warna agar candle terlihat jelas.
2. Tekan **`F9`** atau klik **Mulai live**. Jika belum ada area tersimpan, drag area price chart sekali.
3. Saat live dimulai, **jendela penuh CandleLab disembunyikan** dan diganti **panel live kecil** yang mengambang di atas chart, sehingga chart IQ Option tetap terlihat penuh. Panel menampilkan arah dan probabilitas terbaru.
   - **Seret** panel untuk memindahkannya, atau klik **⇄ Pindah sudut**.
   - CandleLab otomatis memilih sudut yang tidak menutupi area chart yang Anda pilih.
   - **Buka jendela** (atau `F10`) mengembalikan tampilan penuh; live tetap berjalan.
   - **✕** atau **Stop live** menghentikan pemantauan dan memunculkan jendela penuh.
   - Panel tidak berkedip. Jika menutupi area baca, geser keluar area agar pembacaan berlanjut otomatis.
4. **Ctrl+F9** memilih area baru; **F9** atau **Stop live** menghentikan monitor.

   Aplikasi memperingatkan bila objek yang terbaca terlalu kecil untuk sebuah candle (mis. potongan ikon atau teks). Itu tanda area tangkapan salah atau tertutup — perbaiki area, jangan melanjutkan dengan data tersebut.
5. Candle berjalan ikut dihitung secara default. Centang **Abaikan candle paling kanan** jika hanya ingin memakai candle tertutup. Arah dikunci sekali saat pergantian candle terkonfirmasi; hasil warna hanya dinilai setelah tutup.
6. Untuk eksperimen, klik **Kunci prediksi live & berhenti**. Snapshot yang sedang dihitung disimpan, monitor berhenti, dan prediksi dikunci. Jika live dihentikan tanpa dikunci, data set lama tidak berubah.

Acuan akhir menit harus stabil dalam dua pembacaan. Pada awal menit baru, bacaan pertama yang menunjukkan pergeseran satu candle langsung diterima; ini lebih cepat tetapi lebih peka terhadap salah baca sesaat. Selama live, jangan menutupi chart dengan jendela lain atau mengubah zoom/warna. Indikator konsistensi dan waktu pembacaan terakhir tampil pada status bar.

Worker berjalan di background thread dan berhenti saat aplikasi ditutup. Antrean hanya menyimpan hasil terbaru agar UI tidak tertinggal. Screenshot/data live tidak ditulis ke disk setiap interval dan tidak dikirim ke internet.

## Membaca candle langsung dari layar

1. Buka chart pada aplikasi atau situs yang ingin dibaca. Atur zoom agar body candle dan jaraknya terlihat jelas (± 8–30 px per candle). Minimal 5 candle; 20+ candle non-doji disarankan agar hasil tidak ditandai DATA SEDIKIT.
2. Di CandleLab, klik **Baca layar** atau tekan `F8`. CandleLab akan diminimalkan.
3. Drag hanya pada **area price chart**. Usahakan tidak menyertakan volume, indikator, toolbar, teks berwarna, atau panel lain. Lepaskan mouse untuk menangkap; tekan `Esc` untuk batal.
4. Periksa preview. Setiap candle yang digunakan diberi kotak hijau/merah, dan candle terakhir diberi garis kuning. Urutan `H/M/D` serta tingkat konsistensi deteksi ditampilkan.
5. Pilih:
   - **Ganti data dengan hasil** untuk memakai seluruh urutan yang terbaca; prediksi tertunda dibatalkan karena data berubah.
   - **Tambah candle terakhir** untuk menambahkan hanya candle paling kanan dan menilai prediksi yang sedang dikunci.
   - **Tangkap ulang area** jika ada objek yang salah terdeteksi. `Ctrl+F8` juga mengulang tangkapan pada koordinat yang sama.

Deteksi bekerja berdasarkan warna piksel hijau/teal dan merah, body/sumbu, serta konsistensi lebar dan spasi—**bukan OCR harga**. Candle berisi (solid) maupun berongga (hollow) didukung, dan batas ukuran mengikuti skala layar sehingga chart yang diperbesar, tema terang seperti IQ Option, atau grafik dengan body lebar tetap terbaca. Komponen yang sangat pendek/lebar (teks, tombol, logo) disaring sebelum pemilihan deret. OHLC yang dihasilkan hanya memakai skala piksel relatif agar grafik dan arah dapat diproses; nilainya bukan harga aset sebenarnya. Warna chart custom, candle terlalu kecil/saling menempel, atau objek lain berwarna sama dapat menyebabkan kesalahan. **Jangan gunakan hasil tanpa memeriksa preview.**

Screenshot dan koordinat area hanya disimpan dalam memori selama aplikasi berjalan, tidak ditulis ke disk, dan tidak dikirim ke mana pun. Di macOS, berikan izin **Screen Recording** kepada CandleLab/Python. Pada Linux Wayland, kebijakan sistem dapat membatasi tangkapan layar; X11 atau impor CSV dapat digunakan sebagai alternatif.

## Format CSV

Header yang disarankan:

```csv
timestamp,open,high,low,close
1767225600,100,102.5,99.5,101.25
1767229200,101.25,103,100.5,102
```

- Urutan baris harus dari candle **paling lama ke terbaru**.
- `open`, `high`, `low`, dan `close` wajib. `timestamp` opsional dan dapat berupa Unix timestamp atau ISO 8601.
- Alias umum seperti `time`, `date`, `pembukaan`, `tertinggi`, `terendah`, dan `penutupan` dikenali.
- Pemisah koma, titik-koma, atau tab didukung. CSV titik-koma dapat memakai koma desimal.
- Tanpa header, gunakan `open,high,low,close`. Jika terdapat lima kolom atau lebih, kolom pertama dianggap waktu.
- Encoding UTF-8/UTF-8 BOM, ukuran maksimal 4 MiB, maksimal 2.000 candle.
- High harus menjadi nilai tertinggi dan low nilai terendah dari OHLC. Semua baris divalidasi sebelum data set diganti.

File [`contoh_data.csv`](contoh_data.csv) berisi 30 candle sintetis yang dapat digunakan untuk mencoba impor.

## Metode dan cara membaca hasil

Untuk pola arah terakhir, model menghitung berapa kali pola yang sama muncul dan warna candle setelahnya. Probabilitas akhirnya:

```text
P(Hijau) = (hijau setelah pola + 6 × frekuensi dasar hijau)
           ─────────────────────────────────────────────────
                         jumlah pola + 6
```

Angka `6` adalah kekuatan prior. Tujuannya menghindari 0% atau 100% hanya karena pola jarang muncul. Karena itu, probabilitas akhir dapat berbeda dari persentase mentah pola.

**Akurasi** mengukur apakah sisi probabilitas di atas 50% sesuai arah aktual. Prediksi tepat 50%–50% diberi skor 0,5. **Baseline** memakai frekuensi dasar pada data pelatihan yang sama. **Brier score** mengukur galat probabilitas; lebih rendah lebih baik, dengan rentang 0 sampai 1.

Backtest dan eksperimen terkunci berbeda: backtest menilai ulang data historis, sedangkan eksperimen terkunci menyimpan prediksi sebelum candle aktual dimasukkan. Memilih pengaturan berulang kali pada data historis yang sama tetap dapat menyebabkan **overfitting**. Gunakan data baru untuk pengujian yang lebih jujur.

## Lokasi dan privasi data

Data tersimpan tanpa enkripsi di:

- Windows: `%APPDATA%\CandleLab\data.json`
- Linux: `${XDG_DATA_HOME:-~/.local/share}/candlelab/data.json`
- macOS: `~/Library/Application Support/CandleLab/data.json`

Penulisan memakai file sementara lalu `os.replace` agar pembaruan atomik. Jika file rusak, aplikasi mencoba menyimpannya sebagai `*.corrupt-<waktu>.json`, lalu memuat simulasi dan menampilkan peringatan. Membersihkan folder data menghapus candle serta eksperimen lokal.

Aplikasi tidak mengambil harga live dari bursa, tidak mengenali berita/volume/spread/likuiditas, dan tidak terhubung ke broker. Fitur baca layar hanya menganalisis piksel area yang Anda pilih dan dapat salah membaca chart. **Probabilitas tinggi tetap bisa salah. Hasil historis bukan jaminan hasil berikutnya. Jangan jadikan aplikasi ini satu-satunya dasar keputusan finansial.**

## Pengujian

Pengujian tidak membuka GUI dan tidak memerlukan Tkinter. Pillow diperlukan untuk pengujian visi:

```bash
cd CandleLab
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

Cakupan meliputi validasi OHLC, arah/doji, rumus Bayesian, pola dan jendela, rentang metrik, pencegahan kebocoran data backtest, format CSV, round-trip ekspor, eksperimen benar/salah/doji, pembatalan, pemulihan penyimpanan, deteksi candle terisi/hollow, teal/merah, noise, gambar kosong, perubahan resolusi, worker live berulang, antrean hasil terbaru, dan penanganan error tangkapan.

Pada mesin desktop yang memiliki display, smoke test berikut membuka seluruh halaman dan menguji penguncian prediksi dengan folder data sementara:

```bash
python tools/smoke_ui.py
```

Workflow Windows menjalankan smoke test ini sebelum membuat `.exe`; test tidak membaca atau mengubah data pengguna.

## Aba-aba manual

Gunakan F7 untuk badge live. Saat candle baru terkonfirmasi, badge menunjukkan KLIK HIGHER atau KLIK LOWER. Bawaan tetap manual. Pada Windows demo, pilih Data → Kalibrasi tombol broker, lalu aktifkan ⚡ di badge. Sinyal baru langsung memicu pemeriksaan dan klik tanpa menunggu frame berikutnya. Stop Live mematikan klik otomatis; log sesi tetap dapat dibuka dari sidebar selama aplikasi belum ditutup. Mulai detik ke-12 dari awal menit candle, badge mengganti aba-aba dengan **KEDALUWARSA — Jangan klik. Tunggu sinyal baru.** Tidak perlu kalibrasi tombol. Aba-aba juga dicatat di log.

## Informasi harga

Model warna memperlakukan candle hijau raksasa dan candle hijau seujung jarum sebagai sama. Karena itu prediksi juga memakai **angka harga**:

- **arah tick terakhir** — selisih close ke close, momentum sangat pendek;
- **posisi close di dalam rentang high-low** — candle yang ditutup di dekat puncak menandakan pembeli masih memegang kendali.

Keduanya digabungkan sebagai bukti tambahan dengan bobot kecil (0,30), jadi model warna tetap dominan dan hasil tidak pernah melompat ke 0% atau 100%. Bila sinyal harga aktif, label bukti berubah menjadi mis. `Bukti cukup + harga`.

Lab memisahkan skor jam 07:00–16:00 UTC dari jam lainnya, memakai timestamp CSV. Jam bukan penanda OTC. Untuk membandingkan OTC dengan non-OTC, jalankan Lab pada dua CSV berlabel sumber berbeda dan bandingkan kelompok jam yang sama.

**Jurnal Live** menggantikan halaman Eksperimen dan Lab hipotesis. Hasil posisi dan umpan balik AI tetap disimpan.

**Strategi Live TF 1 menit — Tembus rentang 3 / pola warna + posisi close:** ketika candle baru terkonfirmasi, bandingkan harga saat sinyal dengan high/low tiga batang terakhir yang sudah tutup. Di atas batas atas → Higher; di bawah batas bawah → Lower. Tidak perlu menunggu lima close membentuk tren lurus. Menyentuh batas saja tidak cukup. Bila syarat tidak terpenuhi, gunakan aturan cadangan: empat warna non-doji terakhir dari maksimal sepuluh candle memilih baris tabel. Posisi close terbaru dalam rentang low–high empat batang terakhir memilih salah satu dari empat kolom (batas 25%, 50%, 75%). Tabel mayoritas arah berikutnya dilatih pada EUR/USD M1 Januari–Agustus 2025, bukan dari hasil broker. Candle berjalan ikut secara default; opsi mengecualikannya berlaku pada pola cadangan, bukan harga saat sinyal tembus. Strategi ini belum terbukti mengurangi rentetan loss broker.

Dalam mode live, CandleLab juga mencocokkan posisi horizontal dan tinggi body candle tertutup. Ini membantu mengenali satu batang baru walau urutan warna sama. Grid yang diam tanpa bukti pergeseran tidak cukup. Log aba-aba menyebut `posisi batang` atau `urutan warna`.

**Jurnal Live → Akurasi arah posisi demo.** Setiap aba-aba live mengunci arah model dan pembanding (arah sebaliknya), tanpa posisi tambahan. Cocokkan jam sinyal dengan riwayat posisi demo dan isi harga entry serta expiry aktual. Harga sama adalah seri; sinyal tanpa posisi dibiarkan kosong. Ringkasan tiap sesi memakai benar/(benar+salah), tanpa payout. Mulai sesi live baru untuk menguji aturan yang sama pada data berikutnya; jangan memilih hanya trade yang menang. Maksimal 500 aba-aba terbaru disimpan lokal. Tidak ada impor otomatis dari broker atau pergantian strategi klik.

**Hasil broker saat live (eksperimental, tema putih):** biarkan Trading History terbuka sebelum memilih area chart dan tombol. Di Data → Kalibrasi Trading History, pilih tepat dua baris terbaru, lebar penuh, tanpa judul. Gunakan hanya satu aset dan jangan membuka posisi lain atau menggulir panel. Jam baris pertama lama harus berpindah ke baris kedua, panah arah harus cocok dan nominal hasil harus berwarna merah bertanda minus atau hijau bertanda plus. Dua pembacaan stabil diperlukan. Hasil yang cocok dengan satu klik otomatis dalam 120 detik masuk COPY LOG dan skor sesi. $0, panel tertutup, jam identik atau hasil ambigu tidak dapat diandalkan untuk penilaian otomatis. Jangan menganggap hasil kosong sebagai kemenangan. Tidak ada screenshot yang disimpan. Ini pencocokan visual, bukan konfirmasi ID transaksi; strategi tidak dibalik otomatis.

**Live (panel) dan Live di atas chart** memakai aturan warna yang sama, satu aba-aba per menit baru terkonfirmasi; data kurang atau chart tidak stabil tetap menunggu. Klik otomatis tetap opsional. Model probabilistik hanya pembanding tanpa klik kedua.

**Timer broker pada Live (panel):** pada Windows x64, Tesseract dan model bahasa Inggris sudah disertakan di source dan EXE. Tidak perlu unduh OCR, mengatur PATH, atau koneksi internet saat membaca layar. Sistem selain Windows memakai Tesseract lokal bila tersedia. Pilih Data candle → Kalibrasi timer broker, tandai hanya angka PURCHASE TIME `MM:SS`. Panel menampilkan hasil baca beserta jam komputer saat sampel diambil, kira-kira tiap dua detik, bukan hitung mundur buatan. Bandingkan dengan broker. Expiration adalah jam kedaluwarsa dan bukan target kalibrasi. OCR bersifat diagnostik: kegagalan membaca tidak mengganti strategi atau memicu klik. Tidak ada gambar timer disimpan.

Tanpa kalibrasi timer, Live (panel) mencari label **PURCHASE TIME** dan satu MM:SS di dekatnya di monitor utama secara otomatis. Area yang ditemukan dibaca ulang; jika tidak terbaca aplikasi mencoba mencari kembali. Kalibrasi lama tetap diutamakan, misalnya untuk monitor lain. OCR memakai mesin yang sama; pencarian layar sepenuhnya lokal dan tidak mengendalikan klik.

**Deteksi semua area otomatis** (halaman Data candle): buka broker pada monitor utama, tampilkan chart dengan 5–10 candle, Trading History, dan tombol Higher/Lower. Pemindaian lokal mengusulkan chart, dua baris history, area tombol dan PURCHASE TIME dalam satu pratinjau. Periksa semua kotak sebelum menyetujui; batalkan bila salah. Area yang tidak ditemukan dinonaktifkan, kecuali kotak Trading History tersimpan yang masih berada di dalam monitor utama: kotak itu ditampilkan untuk diperiksa sebelum disetujui. Tesseract diperlukan untuk mencari teks history/timer. Pemindaian juga ditawarkan saat mulai live tanpa area chart atau saat meminta area baru. Pindah layout? Hentikan live lalu pindai ulang. Klik otomatis tetap perlu diaktifkan sendiri.

Pada tampilan Blitz TF 1 menit yang menulis countdown langsung di dekat candle berjalan (misalnya `00:18`), pemindai juga mencoba OCR lokal di sekitar close batang paling kanan tanpa memerlukan tulisan PURCHASE TIME. Panel mencoba lokasi candle terbaru bila kotak timer lama tidak terbaca. Hanya satu angka `00:00`–`01:00` di area tersebut yang diterima; bukan jam Expiration, bukan dasar eksekusi.

**Kalibrasi chart manual:** hentikan Live, pilih **Data candle → Kalibrasi chart manual**, lalu seret kotak mengelilingi 5–10 candle terakhir beserta sumbunya dan ruang kosong di kanan candle berjalan. Hindari batang volume, riwayat dan tombol order. Periksa tanda candle pada pratinjau, lalu pilih **Simpan area chart**. Esc saat menyeret atau Batal saat pratinjau mempertahankan area lama. Panel dan overlay memakai koordinat tersimpan pada start biasa; kalibrasi chart saja tidak mengubah timer, tombol atau riwayat. Tombol **Kalibrasi chart saja…** juga tersedia bila hasil pemindaian otomatis meleset.

**Basis data backtest bawaan** tetap tersedia sebagai SQLite lokal hanya-baca (`candlelab/backtest_seed.sqlite3`). Arsip memuat 41 kombinasi fitur seleksi, hasil uji kandidat terkunci dan pembanding, serta uji spread/bid–ask. Tabel `latihan` menyimpan hitungan naik/turun non-seri per kombinasi fitur pada data latihan; bukan peluang kemenangan terverifikasi. Sumber: [tick EUR/USD](https://github.com/TsePinDF/EURUSD-Spread-Analysis), blob `688d98c517734bd12436b866599f3dff18cee891`. Harga tengah, snapshot sebelum/sampai detik ke-5, kuotasi terakhir dari detik ke-55 hingga akhir menit. Pilihan kandidat hanya dari seleksi; target 7/1.000. Hasil ini tidak dimasukkan ke posisi broker, tidak dihapus oleh Bersihkan riwayat, dan tidak mengubah auto-click. Uji M1 open–close lama memakai protokol berbeda dan tidak digabungkan.

**Belajar otomatis (panel & overlay):** arsip latihan memberi prior ringan ekuivalen 4 observasi berdasarkan arah dasar dan warna candle terakhir yang tertutup. Hanya klik dengan satu hasil Trading History yang cocok memperbarui hitungan naik/turun di data lokal. Kondisi jarang dapat meminjam bukti tanpa menunggu 20 hasil. Tidak menggunakan nominal, screenshot tersimpan, atau menganggap posisi tak terverifikasi sebagai loss. Data bertahan setelah restart; kondisi saat ini digabung lintas aset. Ini eksperimen, bukan peluang menang terkalibrasi.

**Jendela entry** bisa disetel sebelum Live di halaman Prediksi, bagian MODE LIVE, dari 1 sampai 30 detik (bawaan 30). Nilai tersimpan untuk panel dan overlay. Batas dihitung dari awal menit, bukan dari saat sinyal muncul. Konfirmasi dan klik tetap dilakukan segera jika siap, maksimal sekali per menit, tanpa memperpanjang durasi posisi broker.

Keputusan IKUTI/BALIK dikunci sebelum klik berdasarkan jenis sinyal (tembus rentang atau pola warna), arah dasar dan warna terakhir tertutup. Hitungan broker lama tanpa jenis tetap tersimpan tetapi tidak dianggap sebagai contoh untuk salah satu jenis. Prior tick umum tetap dibatasi empat contoh ekuivalen. Di jurnal posisi sesi baru, bandingkan adaptif, selalu ikut dasar, dan selalu balik dasar pada posisi dinilai yang sama (tanpa order tambahan); angka ≥5 menghitung rentetan sekali ketika mencapai lima, bukan setiap loss setelahnya. Hasil yang belum diketahui tidak dihitung dan tidak memutus rentetan teramati.

Pemilih arah adaptif juga mengenali tren naik/turun atau rentang dari lima close tertutup sebelum klik (kelurusan ≥0,75). Hasil konteks persis dihitung penuh. Sisa hasil dengan warna sama tetapi kondisi lain menyumbang maksimal 6 observasi ekuivalen; warna lain dengan jenis sinyal dan arah dasar sama menyumbang maksimal 6 lagi. Tidak ada hitungan ganda induk–anak. Ambang BALIK: minimal 4 observasi broker ekuivalen, dukungan berbobot ≥60% termasuk prior dan skor batas bawah berbentuk Wilson >50% (heuristik, bukan interval terkalibrasi pada data berbobot). Log menunjukkan jumlah persis dan bobot pinjaman. Ini bukan jaminan menghindari loss.

**Eksperimen arah pada posisi broker:** setiap aba-aba baru mengunci kandidat *Balik pola saja* sebelum klik: balik arah pola warna, pertahankan arah tembus. Di Jurnal Live → Akurasi arah posisi demo, bandingkan kandidat, Ikuti dasar, dan Balik dasar pada posisi dinilai yang sama. Baris lama tanpa kandidat tidak direkonstruksi. Default klik tetap adaptif; untuk mencoba arah kandidat di akun demo, sebelum Live pilih Prediksi → MODE LIVE → Uji demo: balik pola saja. Ini pilihan arah, bukan deteksi jenis akun. Tidak membuka order tambahan. Keunggulan pada dua sesi lama belum membuktikan peningkatan pada sesi baru.

Sebelum klik adaptif, usulan BALIK diperiksa terhadap maksimal 12 usulan BALIK sebelumnya dari kelompok jenis sinyal, arah dasar, dan warna terakhir yang sama. Jika minimal empat hasil History terverifikasi dan koreksi merugikan setidaknya tiga lebih banyak daripada yang membantu, gunakan arah dasar pada entry ini. Usulan yang dibatalkan tetap dicatat sebelum order agar dapat dinilai saat hasil tiba. Ini heuristik eksperimen, bukan batas loss. Jurnal sesi baru menampilkan loss dasar yang menjadi win dan win dasar yang menjadi loss; mode uji balik pola tetap pilihan eksplisit dan tidak membuka order kedua.

**Prediksi → MODE LIVE → Aturan arah Live:** pilih **Ganti setiap LOSS** (opsional). Setiap sesi mulai IKUTI sinyal dasar. Sesudah LOSS klik yang terverifikasi Trading History, polaritas berganti untuk sinyal berikutnya, baik pola maupun tembus. WIN, seri, hasil ambigu, dan skor candle tidak mengubah polaritas. Bila hasil belum terbit saat entry berikutnya, keputusan lama tidak diubah retroaktif. Ini bukan klik tambahan atau perubahan nominal. Opsi Adaptif dan Balik pola saja tetap tersedia.

Pencocokan History untuk sesi TF 1 menit: baris hasil baru hanya dapat dipasangkan dengan klik arah dari menit yang sudah berakhir saat baris pertama kali terlihat. Klik baru pada menit berjalan tetap menunggu hasilnya sendiri. Batas usia tetap 120 detik; arah dan pemeriksaan visual tetap berlaku. Ini asumsi untuk posisi yang selesai saat pergantian menit, bukan pembacaan waktu settlement atau ID dari broker.

**Selalu BALIK dasar** adalah mode awal untuk konfigurasi baru. Di Prediksi → MODE LIVE → Aturan arah Live pilih mode ini sebelum sesi. Baik tembus maupun pola warna dibalik tepat sekali dari arah dasar, bukan dari hasil adaptif. Tidak menunggu LOSS dan tidak membuka order tambahan. Pilihan lama tersimpan tetap dihormati. Bandingkan hasil broker dan rentetan loss pada sesi demo baru; tidak ada jaminan peningkatan akurasi.

**Adaptif — bukti terbaru:** sebelum entry, periksa 16 posisi terakhir yang sudah memiliki hasil Trading History ± dan memiliki jenis sinyal serta kondisi tren/rentang yang sama. Arah dasar Higher maupun Lower dinilai relatif terhadap arah pasar aktual. Jalur cepat diprioritaskan: di antara 16 posisi sejenis terbaru, jika tiga hasil konteks persis terakhir (termasuk arah dasar dan warna terakhir) semuanya mendukung polaritas yang sama, pilih polaritas itu sebelum klik. Hasil tersimpan dari sesi sebelumnya juga berlaku; ini bukan syarat tiga loss aktual. Jika jalur cepat tidak berlaku dan masing-masing dua blok 8 posisi mendukung polaritas yang sama setidaknya 6/8 dan rentetan terburuk polaritas itu tidak lebih panjang, gunakan polaritas tersebut. Selain itu gunakan pemilih berbobot sebelumnya. Pengaman usulan BALIK yang merugikan tetap berlaku. Ambang ini heuristik, bukan peluang menang terukur. Tidak ada order tambahan atau penundaan; untuk menilai gunakan perbandingan prospektif di jurnal, bukan angka pada blok yang dipakai memilih arah.

**Live panel (F9): panjang pola otomatis.** Bila tidak ada tembus rentang, panel membandingkan model 1/2/3 pada maksimal 12 target candle tertutup terakhir di area terdeteksi. Setiap prediksi uji hanya memakai candle sebelum target; galat Brier terkecil menang. Kandidat harus punya pola yang pernah cocok dan arah valid. Seri atau kurang dari tiga target uji: utamakan kandidat terpendek. Bila tidak ada kandidat, pakai aturan cadangan sebelumnya. Prediksi saat ini mengikuti pilihan mengabaikan candle berjalan. Hasilnya menjadi sinyal dasar sebelum aturan arah Live (termasuk Adaptif), bukan order tambahan. Pilihan panjang manual tetap untuk model/backtest dan pembanding. Skor pemilihan menilai warna candle historis, bukan peluang menang posisi broker.

**Adaptif pada panel:** rekam hasil dibedakan menurut panjang pola dan alasan pemilihan (Brier, riwayat pendek, atau cadangan tanpa kecocokan). Untuk pola dari riwayat pendek, bandingkan arah dasar terhadap pergerakan aktual pada maksimal empat posisi terverifikasi terbaru dari panjang pola dan alasan yang sama, lintas arah dan kondisi pasar. Tiga hasil yang sepakat dari tiga, atau mayoritas minimal tiga dari empat, dapat mengusulkan IKUTI/BALIK sebelum klik; selain itu gunakan pemilih konteks. Pengaman koreksi merugikan tetap berlaku. Data lama tanpa penanda tidak dianggap bukti pola pendek. Aturan ini heuristik, bukan jaminan akurasi.

**BALIK bersyarat** (pilih sebelum F9/F7): tiap sesi dan jenis sinyal dimulai BALIK. Sesudah hasil broker terverifikasi, hitung benar/salah arah dasar dari maksimum empat hasil terbaru sejenis. Tiga benar → IKUTI, tiga salah → BALIK, selain itu pertahankan pilihan terakhir. Tembus, pola cadangan dan panjang/alasan pola panel dinilai terpisah. Seri/ambigu dan skor candle tidak mengubah mode. Arah dikunci sebelum klik; jurnal sesi baru mencatat pembanding ini juga ketika mode lain dipakai. Tidak menambah klik, menunda entry, atau menjamin bebas loss.

**AI lokal** (Aturan arah Live): k-NN memilih Higher/Lower sebelum klik berdasarkan suara berbobot jarak hingga tujuh posisi terdekat dari 128 hasil History terverifikasi terbaru yang memiliki fitur AI. Fitur: arah dasar, warna dan rasio badan candle terakhir, serta rata-rata arah hingga lima candle input. Mengikuti pengaturan candle berjalan. Jika kurang dari tiga contoh atau suara imbang, gunakan arah dasar dan tampilkan alasannya. Tidak perlu API, unggah gambar, atau klik kedua. Jurnal membandingkan AI dengan dasar pada posisi yang sama; model eksperimental, belum terbukti mengurangi rentetan loss.

**GPT (OpenAI) / Gemini (Google)**: pilih salah satu di Prediksi → MODE LIVE → Aturan arah Live sebelum F9. Di Windows atur variabel lingkungan pengguna `OPENAI_API_KEY` atau `GEMINI_API_KEY` untuk penyedia terpilih, lalu buka ulang aplikasi dari proses baru. Jangan kirim kunci melalui chat atau log. API terpisah dari langganan chat, memerlukan internet dan dapat dikenai biaya per permintaan. Pada konfirmasi candle baru aplikasi mengirim hingga sepuluh OHLC serta maksimal lima pasangan arah tebakan dan hasil WIN/LOSS terverifikasi milik penyedia tersebut (Gemini hanya memakai sesi Live aktif; Stop lalu Mulai mengosongkan konteks tanpa menghapus jurnal) ke penyedia terpilih, beserta OHLC sebelum tebakan, status candle terakhir dan jeda data-ke-klik jika tersedia. Posisi lama tanpa konteks tetap hanya mengirim arah dan hasil. Gemini memilih metode sendiri; ia menerima jam baca chart sekarang serta jam baca/klik lokal untuk contoh baru yang sudah terverifikasi. Tidak mengirim screenshot, nominal atau identitas akun. Jawaban terlambat, gagal, atau selain HIGHER/LOWER berarti tidak klik; tidak diganti tebakan lokal. Model online belum terbukti mengurangi loss.

**Gemini langsung**: pada bacaan pertama dengan OHLC tersedia dalam jendela entry menit lokal, Gemini menerima sampai 10 candle yang terbaca, tanpa menunggu kesesuaian warna atau pergeseran batang. Ini bukan konfirmasi candle broker sudah berganti. Tidak mengirim gambar atau rekomendasi arah lokal. Fakta posisi Gemini terdahulu tetap disertakan; jawaban lewat batas waktu tidak diklik. Mode lain tetap memakai konfirmasi pergeseran.

**Urutan Gemini dalam satu sesi Live:** setelah klik arah yang berhasil, permintaan berikutnya menunggu WIN/LOSS Trading History dari klik tersebut. Hasil terverifikasi ikut dikirim bersama OHLC berikutnya. Menunggu tidak menghabiskan jendela entry lebih awal; jika jendela sudah lewat, tunggu menit berikutnya. Timeout History bukan hasil: sesi tetap tertahan, bukan lanjut menebak. Setelah timeout, periksa kalibrasi History sebelum memulai sesi baru. Tanpa klik tidak ada hasil posisi yang ditunggu. Auto-click Gemini memerlukan area History.

**SERI (DRAW)** juga merupakan hasil final History: OCR lokal memeriksa nominal hasil netral ($0.00/Rp0), atau nominal netral yang sama persis dengan modal terbaca pada baris posisi itu. Kosong/ambigu bukan seri. Setelah arah dan hasil cocok, seri masuk jurnal terpisah, tidak dihitung sebagai WIN/LOSS, dan Gemini boleh menebak lagi dengan umpan balik DRAW.

**Build EXE tanpa konsol (Windows x64):** pasang Python 3.12 x64 dengan Tk dan pip, lalu klik dua kali `build.bat` di folder CandleLab. Internet diperlukan untuk dependensi saat build. Setelah selesai, jalankan `dist\CandleLab.exe` langsung; jendela terminal hanya dipakai saat build. Setelah memperbarui source, build ulang dengan EXE ditutup. Log Live tetap tersedia dalam aplikasi.

**Penyedia AI tambahan**: pada Aturan arah Live pilih DeepSeek Flash (`DEEPSEEK_API_KEY`, model `deepseek-v4-flash`), Claude Haiku (Anthropic) (`ANTHROPIC_API_KEY`, model `claude-haiku-4-5`), atau Mistral Small (`MISTRAL_API_KEY`, model `mistral-small-latest`). Atur kunci penyedia pilihan sebagai variabel lingkungan pengguna Windows, lalu buka ulang aplikasi. API dapat berbayar. Seperti Gemini, hanya model terpilih menerima OHLC dan hasil History miliknya sendiri, tanpa screenshot. Setelah klik dalam satu sesi, tunggu hasil terverifikasi sebelum permintaan berikutnya. Tidak ada pindah penyedia otomatis saat gagal.

**Gemini setelah LOSS:** Gemini diberi tahu prediksinya salah dan memutuskan sendiri apakah akan mempertahankan atau mengganti metode. Setelah LOSS terverifikasi, pada kesempatan entry berikutnya Gemini langsung diminta memberi arah dan metode seperti biasa, tanpa pilihan TUNGGU atau syarat YAKIN. Jawaban gagal, tidak valid, atau terlambat tidak diklik.


**Metode Gemini per posisi:** Gemini bebas menentukan dan menamai strategi; aplikasi tidak menawarkan daftar atau contoh strategi. Sebelum klik, metode yang dinyatakan Gemini dicatat bersama arah. WIN mempertahankan metode pada chart baru; LOSS membebaskan Gemini untuk mempertahankan atau mengganti metode; DRAW mempertahankan metode. Arah tidak wajib sama ataupun berlawanan. Jawaban tanpa metode yang sah tidak diklik. Aturan memeriksa label metode, bukan proses internal model.

**Waktu klik Gemini:** Gemini selalu menerima snapshot OHLC termasuk candle berjalan dan memilih arah, metode, serta detik entry (1 sampai batas jendela, maksimum 30 sejak awal menit lokal). Bacaan pertama langsung dikirim; Gemini dapat memilih arah dan detik klik, atau menjawab `BACA_BARU` agar aplikasi mengirim snapshot berikutnya yang benar-benar diambil setelah permintaan itu. Tidak ada jumlah bacaan wajib, polling API berkala, atau konfirmasi wajib. Permintaan tambahan dapat memakai kuota API. Tanpa keputusan tepat waktu, tidak ada klik. Jika jawaban datang lebih awal, panel menunggu detik pilihan; jika detik itu lewat, tidak ada klik susulan. Pengaman fokus, tombol dan satu klik per menit tetap berlaku.

**Umpan balik Gemini setelah klik:** selain hasil Trading History, aplikasi mencatat OHLC layar terdekat dalam tiga detik dari klik dan menjelang akhir menit yang sama. Waktu bacaan ditampilkan sebagai detik dalam menit entry. Perubahan close layar hanya diringkas jika open candle berjalan dan OHLC candle sebelumnya cocok di kedua bacaan; ini pemeriksaan sederhana, bukan verifikasi skala harga broker. Sampel yang hilang ditandai tidak tersedia. Pengamatan tidak menentukan WIN/LOSS/DRAW dan tidak mengubah aturan klik.

**Diagnostik chart otomatis (Gemini):** setelah History memverifikasi posisi pertama per sesi yang pengamatannya tidak dapat dibandingkan, CandleLab menyimpan frame area chart yang tersedia (`prediksi.png`, `klik.png`, `expiry.png`) dalam folder `diagnostik-chart` di samping data aplikasi. Waktu pengamatan ada pada gambar; kotak ungu menandai objek yang dipakai sebagai candle terakhir. Lokasi folder muncul di log. Tidak ada frame pengganti bila suatu tahap tidak tertangkap. Gambar hanya disimpan lokal dan tidak dikirim ke Gemini; folder dapat dihapus setelah diperiksa.

**Harga berjalan Gemini:** sertakan tepi kanan chart dengan label harga hitam berujung panah saat memilih area. OCR lokal mencari label di ketinggian barunya setiap bacaan; angka putih dan merah dibaca bersama. Gemini menerima angka tampilan pada snapshot keputusan, lalu setelah History terverifikasi mendapat harga tampilan bertimestamp dekat prediksi, klik dan expiry, dengan selisih prediksi→klik dan klik→expiry dihitung terpisah. Harga OCR bukan harga eksekusi; label hilang, ambigu, format tidak didukung atau keyakinan OCR rendah berarti tidak tersedia, bukan pengganti hasil History.
