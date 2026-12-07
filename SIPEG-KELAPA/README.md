# SIPEG KELAPA

Prototipe sistem informasi kepegawaian dan arsip digital untuk Kelurahan Kelapa, Kecamatan Kelapa, Kabupaten Bangka Barat, Provinsi Kepulauan Bangka Belitung.

> **Belum siap dipakai untuk data nyata atau dipublikasikan.** Implementasi belum memenuhi semua persyaratan dan belum diuji di Google Apps Script/Drive/Sheets. Audit keamanan dan uji penerimaan dengan data sintetis diperlukan sebelum penggunaan internal.

## Berkas

- `index.html` — antarmuka HTML Service (Bootstrap, Bootstrap Icons dan Chart.js melalui CDN).
- `Code.gs` — backend Apps Script, akses Sheets dan Drive, RPC terbatas, autentikasi dan fungsi modul.
- `setup.gs` — instalasi spreadsheet, konfigurasi, akun awal, folder Drive dan trigger alarm.
- `appsscript.json` — manifest zona waktu dan cakupan izin.
- `tests/smoke.cjs` — smoke test lokal menggunakan stub, **bukan** pengujian layanan Google.

## Peluncur Windows

Folder [`Windows/`](Windows/) berisi peluncur yang dapat dibuka dengan klik dua kali dan membuat shortcut Desktop. Ekstrak atau salin seluruh folder ke lokasi tetap, lalu buka `SIPEG-KELAPA.bat`. Pada penggunaan pertama masukkan URL deployment web app `/exec` yang sudah dibuat administrator. Setelah disimpan, klik shortcut untuk membuka aplikasi dalam jendela Microsoft Edge (atau browser bawaan jika Edge tidak tersedia). Gunakan `Pengaturan-SIPEG.bat` untuk mengganti URL. Peluncur hanya menyimpan alamat deployment di `%LOCALAPPDATA%`, bukan password.

**Peluncur ini belum mengotomatisasi pembuatan dan deployment Apps Script, Sheets, atau Drive.** Langkah instalasi Google di bawah masih diperlukan sebelum peluncur dapat digunakan. Persetujuan Google tetap dibutuhkan. Ini bukan file EXE atau aplikasi offline. Peluncur dan backend belum diuji pada Windows maupun layanan Google.

## Instalasi untuk pengujian

1. Buat spreadsheet Google **baru** untuk pengujian. Dari spreadsheet pilih **Extensions → Apps Script**, sehingga skrip terikat ke spreadsheet tersebut.
2. Buat berkas skrip `Code.gs` dan `setup.gs`, lalu salin isi masing-masing berkas. Buat berkas HTML bernama `index` dan salin `index.html`. Aktifkan tampilan manifest pada pengaturan proyek dan salin `appsscript.json`.
3. Muat ulang spreadsheet dan jalankan menu **SIPEG KELAPA → Instalasi awal**. Setujui izin yang diminta. Masukkan password awal yang unik, minimal 12 karakter, ketika diminta. Username awal adalah `superadmin`; tidak ada password bawaan. Setup tidak menambahkan pegawai atau akun dummy.
4. Konfirmasi 22 sheet dan folder utama dibuat, dan periksa trigger `runAlarmCheck_` pada halaman Triggers. Trigger berjalan menggunakan akun pemilik skrip; waktu eksekusi harian dapat bergeser dalam jendela yang ditetapkan Google.
5. Deploy sebagai **Web app**, jalankan sebagai pemilik dan batasi akses Google sesuai kebijakan organisasi. Buka URL deployment dan masuk dengan akun awal. Akses ke spreadsheet, skrip, dan Drive juga harus dibatasi; jangan bagikan folder arsip secara publik. Uji dengan akun dan data sintetis saja.
6. Sesudah perubahan kode, buat versi deployment baru agar perubahan tampil di web app. `index.html` yang dibuka langsung di browser hanya menunjukkan halaman masuk: RPC memerlukan lingkungan Apps Script, bukan server lokal.

Menu instalasi menghindari pembuatan ulang akun, tetapi jangan jalankan pada spreadsheet berisi data penting. Gunakan akun Google khusus, batasi administrator Drive dan cadangkan terlebih dahulu.

## Cakupan prototipe

Tersedia antarmuka awal untuk login/logout dan permintaan reset, CRUD dasar pegawai dan status, profil ringkas untuk super admin, upload foto dan thumbnail, upload/list/preview/unduh arsip, e-Kinerja dan SKP, verifikasi, monitoring dan koreksi tanggal KP/KGB, notifikasi, laporan tabel, pengguna, log dan pembuatan backup database. Ekspor laporan tabel berupa **CSV** yang dapat dibuka di Excel; PDF menggunakan dialog cetak browser. Backup berupa snapshot database, **tidak mencadangkan file arsip Drive**. Profil lengkap dibatasi untuk super admin karena pemisahan izin per tab belum selesai; upload memerlukan akses modul PEGAWAI untuk memilih pegawai.

## Kekurangan penting

- Alur foto belum menyediakan crop interaktif, versi dan hapus di antarmuka; thumbnail dibuat otomatis dengan crop tengah.
- Profil belum memiliki 16 tab dan seluruh aksi yang diminta; laporan foto/biodata lengkap dan cetak kartu belum tersedia.
- UI belum mencakup edit/ganti/revisi seluruh dokumen, SKP dan e-Kinerja, persetujuan pejabat terpisah, penilaian, pengaturan kategori, daftar riwayat lengkap, checklist monitoring, dan pemulihan backup. Perhitungan dan checklist KP/KGB harus ditinjau dengan peraturan dan kondisi terbaru; verifikasi SK KGB belum otomatis membuat riwayat baru.
- Belum tersedia pembuatan data dummy, backup terjadwal, ekspor XLSX/PDF asli, pagination, semua grafik dashboard, dan filter laporan lengkap.
- Password menggunakan SHA-256 tersalt, **bukan** fungsi derivasi password lambat seperti Argon2/scrypt/PBKDF2; kebijakan password, rate limiting, isolasi peran, perlindungan sesi, tipe/ukuran file, transaksi lintas Drive-Sheets, izin berbagi Drive dan ketahanan terhadap penyalahgunaan membutuhkan audit dan perbaikan. Pembatasan hak akses Google dan RPC bukan pengganti audit keamanan. Jangan menyimpan NIK, NIP, dokumen atau data pribadi sebenarnya pada prototipe ini.
- Akses frontend memakai `google.script.run` di HTML Service, bukan Fetch API; pembukaan lokal bukan simulasi backend. CDN harus dapat diakses oleh browser pengguna.

## Pengujian

Jalankan dari root repositori:

```sh
node SIPEG-KELAPA/tests/smoke.cjs
node --check < SIPEG-KELAPA/Code.gs
node --check < SIPEG-KELAPA/setup.gs
```

Smoke test memeriksa whitelist RPC, batas modul, file Drive tidak terdaftar, dan pencabutan sesi dengan stub lokal. Uji integrasi 20 poin pada prompt, terutama isolasi dokumen antarpegawai, upload/preview/download, trigger dan backup, **belum dijalankan pada layanan Google**. Jangan menyatakan sistem siap produksi sebelum seluruh persyaratan dan pengujian tersebut terpenuhi.
