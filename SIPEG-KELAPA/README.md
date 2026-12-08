# SIPEG KELAPA

Prototipe sistem informasi kepegawaian dan arsip digital untuk Kelurahan Kelapa, Kecamatan Kelapa, Kabupaten Bangka Barat, Provinsi Kepulauan Bangka Belitung.

> **Belum siap dipakai untuk data nyata atau dipublikasikan.** Implementasi belum memenuhi semua persyaratan dan belum diuji di Google Apps Script/Drive/Sheets atau Windows. Audit keamanan dan uji penerimaan dengan data sintetis diperlukan sebelum penggunaan internal.

## Berkas

- `index.html` — antarmuka HTML Service (Bootstrap, Bootstrap Icons dan Chart.js melalui CDN).
- `Code.gs` — backend Apps Script, akses Sheets dan Drive, RPC terbatas, autentikasi dan fungsi modul.
- `setup.gs` — instalasi spreadsheet, konfigurasi, akun awal, folder Drive, data fiktif opsional dan trigger alarm.
- `appsscript.json` — manifest zona waktu dan cakupan izin.
- `tests/smoke.cjs` — pengujian lokal backend menggunakan stub.
- `tests/ui.cjs`, `tests/navigation.cjs`, `tests/modal.cjs` — pengujian DOM, navigasi dan perlindungan formulir dengan jembatan Apps Script palsu.
- `tests/performance.cjs` — pemeriksaan regresi jumlah permintaan dan hak akses dengan stub, bukan benchmark waktu nyata.

## Peluncur Windows

Folder [`Windows/`](Windows/) berisi peluncur yang dapat dibuka dengan klik dua kali dan membuat shortcut Desktop. Ekstrak atau salin seluruh folder ke lokasi tetap, lalu buka `SIPEG-KELAPA.bat`. Pada penggunaan pertama pilih **Buka Panduan Setup Google** untuk melihat tahapan, membuka Google Sheets dan menyalin kode dari satu jendela. Panduan untuk proyek baru menggabungkan `Code.gs` dan `setup.gs` saat disalin ke `Code.gs`, sehingga jangan tambahkan `setup.gs` lagi di proyek tersebut. Setelah deploy, masukkan URL web app `/exec`. Jika sudah memiliki deployment, URL dapat langsung dimasukkan. Setelah disimpan, klik shortcut untuk membuka aplikasi dalam jendela Microsoft Edge (atau browser bawaan jika Edge tidak tersedia). Gunakan `Pengaturan-SIPEG.bat` untuk mengganti URL. Peluncur hanya menyimpan alamat deployment di `%LOCALAPPDATA%`, bukan password.

**Panduan ini belum mengotomatisasi pembuatan dan deployment Apps Script, Sheets, atau Drive.** Login, izin, penempelan kode, instalasi dan deployment tetap dilakukan di browser. Panduan hanya membuka Google Sheets, menyediakan petunjuk dan menyalin kode ke clipboard atas permintaan pengguna. Langkah instalasi Google di bawah masih diperlukan sebelum peluncur dapat digunakan. Ini bukan file EXE atau aplikasi offline. Peluncur dan backend belum diuji pada Windows maupun layanan Google.

## Instalasi untuk pengujian

1. Buat spreadsheet Google **baru** untuk pengujian. Dari spreadsheet pilih **Extensions → Apps Script**, sehingga skrip terikat ke spreadsheet tersebut.
2. Jika tidak memakai panduan Windows, buat berkas skrip `Code.gs` dan `setup.gs`, lalu salin isi masing-masing berkas. Panduan Windows menggabungkan keduanya ke `Code.gs`; jangan memasukkan `setup.gs` lagi jika menggunakan kode gabungan. Buat berkas HTML bernama `index` dan salin `index.html`. Aktifkan tampilan manifest pada pengaturan proyek dan salin `appsscript.json`. Jika memperbarui instalasi pengujian yang sudah ada, jalankan kembali instalasi awal untuk menambahkan kolom baru; selalu cadangkan terlebih dahulu.
3. Muat ulang spreadsheet dan jalankan menu **SIPEG KELAPA → Instalasi awal**. Setujui izin yang diminta. Masukkan password awal yang unik, minimal 6 karakter, ketika diminta. Username awal adalah `superadmin`; tidak ada password bawaan. Menu **Tambahkan data contoh** dapat digunakan secara eksplisit untuk membuat lima pegawai fiktif.
4. Konfirmasi 22 sheet dan folder utama dibuat, dan periksa trigger `runAlarmCheck_` dan `runScheduledBackup_` pada halaman Triggers. Trigger berjalan menggunakan akun pemilik skrip; waktu eksekusi harian dapat bergeser dalam jendela yang ditetapkan Google.
5. Deploy sebagai **Web app**, jalankan sebagai pemilik dan batasi akses Google sesuai kebijakan organisasi. Buka URL deployment dan masuk dengan akun awal. Akses ke spreadsheet, skrip, dan Drive juga harus dibatasi; jangan bagikan folder arsip secara publik. Uji dengan akun dan data sintetis saja.
6. Sesudah perubahan kode, buat versi deployment baru agar perubahan tampil di web app. `index.html` yang dibuka langsung di browser hanya menunjukkan halaman masuk: RPC memerlukan lingkungan Apps Script, bukan server lokal.

Menu instalasi menghindari pembuatan ulang akun, tetapi jangan jalankan pada spreadsheet berisi data penting. Gunakan akun Google khusus, batasi administrator Drive dan cadangkan terlebih dahulu.

## Memperbarui deployment pengujian yang sudah ada

Simpan cadangan spreadsheet dan salinan kode proyek terlebih dahulu. Pembaruan kode tidak memerlukan pembuatan spreadsheet baru atau menjalankan **Instalasi awal** lagi.

1. Buka Apps Script yang terikat ke spreadsheet pengujian. Periksa susunan file yang sudah ada.
2. Jika proyek memiliki `Code.gs` dan `setup.gs` terpisah, ganti isi masing-masing file dengan `Code.gs` dan `setup.gs` dari paket baru. Biarkan keduanya tetap terpisah. Jika memakai kode gabungan dari panduan Windows (tidak ada `setup.gs` terpisah), ganti isi `Code.gs` dengan gabungan `Code.gs` lalu `setup.gs` dari paket baru, atau gunakan tombol salin kode gabungan pada panduan. **Jangan** menyisakan `setup.gs` terpisah jika menggunakan kode gabungan: fungsi akan terduplikasi.
3. Ganti isi file HTML `index` dengan `index.html` dari paket baru dan simpan. Jangan menghapus sheet, folder Drive, atau membuat ulang akun untuk pembaruan ini.
4. Pilih **Deploy → Manage deployments**, edit deployment web app yang sedang dipakai, pilih **New version**, lalu **Deploy**. Buka ulang URL `/exec` yang sama dan muat ulang jendela aplikasi. Memperbarui ZIP Windows saja tidak memperbarui kode yang sudah terpasang di Google.

## Jenis kepegawaian

Pilihan untuk pegawai baru adalah **PNS**, **PPPK Penuh Waktu**, dan **PPPK Paruh Waktu**. Filter dan dashboard menampilkan ketiga jenis tersebut. Data lama seperti `PPPK`, `NON_ASN`, nilai kosong, atau nilai lain tidak diubah secara otomatis karena klasifikasinya tidak dapat dipastikan. Nilai lama yang terisi tetap dapat dilihat, difilter, dan dipertahankan saat mengedit; nilainya termasuk dalam angka **Data lama / lainnya** di dashboard. Tinjau dan perbarui jenis tiap pegawai berdasarkan dokumen yang sesuai; nilai kosong harus dipilih sebelum menyimpan perubahan pegawai tersebut.

Pembaruan jenis kepegawaian memerlukan `Code.gs` dan HTML `index` versi ini bersama-sama. Jika `setup.gs` terpisah, perbarui juga file tersebut agar data contoh dan aturan password awal sesuai. Tidak perlu menjalankan ulang instalasi awal; langkah ini tidak mengubah password superadmin yang sudah ada.

## TMT berdasarkan jenis pegawai

Pada formulir pegawai, PNS menampilkan TMT CPNS, TMT PNS dan TMT Pangkat. PPPK Penuh Waktu dan PPPK Paruh Waktu menampilkan **tanggal mulai dan akhir perjanjian kerja PPPK**; TMT Jabatan tetap tersedia untuk semua jenis. Tanggal akhir tidak boleh lebih awal dari tanggal mulai. Kedua tanggal dapat dikosongkan jika belum tersedia. Perubahan jenis tidak menghapus tanggal yang disembunyikan; tanggal dari jenis sebelumnya yang terisi tetap terlihat di profil. Jenis lama yang belum diklasifikasikan menampilkan seluruh isian.

Aplikasi menambahkan kolom `tmt_pppk_mulai` dan `tmt_pppk_akhir` di akhir sheet `PEGAWAI` saat pertama diakses. Jika header lama tidak sesuai atau kolom tujuan sudah memiliki data lain, proses berhenti untuk mencegah penimpaan; cadangkan dan periksa spreadsheet sebelum melanjutkan. Pastikan ruang tambahan tersebut tidak digunakan untuk data di luar aplikasi. Update **Code.gs, setup.gs, dan index** bersama, buat versi deployment baru, lalu buka ulang aplikasi. Jangan menjalankan instalasi awal hanya untuk pembaruan ini.

Backup database versi sebelum kolom ini ditambahkan tetap dapat dibaca bila skema lamanya tepat; pemulihannya mengosongkan kedua tanggal PPPK karena backup lama tidak memilikinya. Pemulihan menimpa data kepegawaian saat ini. Uji pada salinan dan buat cadangan terbaru sebelum pemulihan. Tanggal PPPK belum otomatis menghitung atau mengubah aturan KP/KGB; seluruh perkiraan tetap perlu ditinjau.

## Perlindungan isian formulir

Klik area kosong di luar formulir tidak menutup formulir. Tombol tutup dan Batal meminta konfirmasi jika ada perubahan yang belum disimpan; tombol-tombol tersebut tidak menutup formulir selama penyimpanan sedang berlangsung. Saat meninggalkan atau memuat ulang halaman, browser mungkin juga menampilkan peringatan. Ini bukan penyimpanan otomatis: data baru tersimpan setelah operasi berhasil, dan isian yang belum disimpan bisa hilang jika browser tertutup atau terjadi gangguan.

## Catatan responsivitas

Pemilihan pegawai menggunakan daftar yang lebih ringkas, menu Data Pegawai tidak lagi mengambil hitungan foto dan arsip yang tidak ditampilkan, pengecekan sesi yang sama tidak dilakukan dua kali pada permintaan yang bersangkutan, dashboard menghindari pembacaan pegawai berulang, dan folder yang sudah ada tidak lagi memeriksa semua 15 subfolder pada setiap operasi. Subfolder tujuan tetap dibuat jika diperlukan. Thumbnail dimuat maksimal dua sekaligus dan respons menu lama tidak menimpa menu yang lebih baru. Penyimpanan tetap menunggu konfirmasi server dan tombol menunjukkan proses berjalan; jangan mengulangi penyimpanan sebelum memeriksa hasilnya.

Tab profil yang dipilih diberi penanda warna; perpindahan antar-tab memakai data profil yang sudah dimuat tanpa permintaan tambahan. Profil ditampilkan tanpa menunggu foto, yang dimuat di latar belakang. Profil operator tidak lagi membaca sheet modul yang tidak diizinkan; akses spreadsheet dan pemeriksaan migrasi kolom pegawai digunakan kembali hanya selama satu permintaan API, bukan sebagai cache data antarpermintaan. Menu tetap mengambil data terbaru dari server.

Google Apps Script, Sheets, Drive, jaringan, ukuran data dan antrean lock tetap dapat menyebabkan jeda; pembuatan pegawai baru tetap membuat struktur folder standar. Waktu respons sesungguhnya belum diukur di layanan Google, sehingga tidak ada jaminan durasi. Jika masih lambat, catat waktu dari klik hingga hasil, nama operasi, serta durasi/status `api` di halaman Executions. Jangan kirim data pribadi atau password.

## Cakupan prototipe

Tersedia antarmuka awal untuk login/logout dan permintaan reset, pegawai dan status, 16 tab profil, pengunggahan foto dan crop thumbnail 3:4, pengaktifan dan penghapusan foto, unggah/list/preview/unduh arsip, edit/ganti/hapus arsip dan dokumen e-Kinerja/SKP, tambah riwayat pangkat/KGB/jabatan/pendidikan/diklat dan penilaian, kategori arsip, checklist serta koreksi tanggal KP/KGB, notifikasi, tiga grafik dashboard, laporan tabel, pengguna, log, backup database mingguan dan pemulihan tabel kepegawaian. Isi tiap tab profil dibatasi sesuai hak modul. Foto asli disimpan tanpa crop; foto thumbnail dipotong menggunakan posisi dan zoom yang dipilih.

Laporan tabel menyediakan ekspor **CSV, XLSX, dan PDF** serta cetak. XLSX dan PDF memerlukan pustaka CDN dan belum diuji di Apps Script. Backup berupa snapshot database, **tidak mencadangkan file arsip Drive**. Pemulihan memeriksa skema dan relasi, mencadangkan database sebelum menimpa tabel, dan mempertahankan akun, pengaturan, serta log terkini; file Drive tidak dipulihkan. Unggah memerlukan akses modul PEGAWAI untuk memilih pegawai.

Menu Verifikasi dan Persetujuan beserta tombolnya telah dihilangkan dari antarmuka; laporan dan angka khusus verifikasi juga tidak ditampilkan. Catat riwayat KGB secara manual pada profil pegawai. Sinkronisasi KGB berbasis verifikasi tidak lagi ditawarkan pada formulir unggah: dokumen lama yang masih menunggu verifikasi tidak otomatis membuat riwayat KGB. Periksa riwayat yang sudah ada sebelum menambahkan catatan agar tidak duplikat.

Perubahan ini **tidak menghapus data atau riwayat verifikasi/persetujuan lama**, juga tidak menonaktifkan fungsi RPC lama di backend. Akun yang telah memiliki hak VERIFIKASI atau PERSETUJUAN tetap menyimpan hak tersebut, meski tidak dapat mengelolanya melalui formulir baru. Penghapusan menu bukan pencabutan akses API; untuk menghapus hak tersebut atau menonaktifkan endpoint diperlukan perubahan backend tersendiri. Catatan KGB lama yang terhubung ke SK tetap mengikuti batasan edit/hapus sebelumnya.

## Kekurangan penting

- Belum semua aksi dan data yang diminta tersedia pada 16 tab, daftar foto pada semua laporan, atau integrasi seluruh jenis dokumen dengan riwayat. Laporan biodata belum menyediakan ekspor PDF/XLSX dengan foto.
- Perhitungan dan checklist KP/KGB harus ditinjau dengan peraturan dan kondisi terbaru. Belum ada alur koreksi atau pembatalan resmi bagi SK KGB yang sudah menjadi sumber riwayat. Riwayat persetujuan lama bukan tanda tangan elektronik tersertifikasi.
- Backup belum mencakup file Drive; pemulihan belum diuji pada layanan Google. Belum tersedia kalender interaktif, sorting dan pagination di semua modul, atau semua filter pada setiap laporan. Ekspor XLSX/PDF hanya untuk laporan tabel.
- Password menggunakan SHA-256 tersalt, **bukan** fungsi derivasi password lambat seperti Argon2/scrypt/PBKDF2; kebijakan password, rate limiting, isolasi peran, perlindungan sesi, tipe/ukuran file, transaksi lintas Drive-Sheets, izin berbagi Drive dan ketahanan terhadap penyalahgunaan membutuhkan audit dan perbaikan. Pembatasan hak akses Google dan RPC bukan pengganti audit keamanan. Jangan menyimpan NIK, NIP, dokumen atau data pribadi sebenarnya pada prototipe ini.
- Akses frontend memakai `google.script.run` di HTML Service, bukan Fetch API; pembukaan lokal bukan simulasi backend. CDN harus dapat diakses oleh browser pengguna.

## Pengujian

Jalankan dari root repositori:

```sh
node SIPEG-KELAPA/tests/smoke.cjs
node --check < SIPEG-KELAPA/Code.gs
node --check < SIPEG-KELAPA/setup.gs
npm install --prefix SIPEG-KELAPA/tests
npm test --prefix SIPEG-KELAPA/tests
```

Pengujian lokal menggunakan stub dan DOM tiruan, **bukan** layanan Google. Uji integrasi 20 poin pada prompt, terutama isolasi dokumen antarpegawai, upload/preview/download, trigger dan backup, **belum dijalankan pada layanan Google**. Jangan menyatakan sistem siap produksi sebelum seluruh persyaratan dan pengujian tersebut terpenuhi.
