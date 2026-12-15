# SANTAN KELAPA

**Sistem Administrasi dan Notifikasi Tata Kelola Kepegawaian Kelapa** adalah prototipe administrasi kepegawaian dan arsip digital untuk Kelurahan Kelapa, Kecamatan Kelapa, Kabupaten Bangka Barat, Provinsi Kepulauan Bangka Belitung.

> **Belum siap dipakai untuk data nyata atau dipublikasikan.** Implementasi belum memenuhi semua persyaratan dan belum diuji di Google Apps Script/Drive/Sheets atau Windows. Audit keamanan dan uji penerimaan dengan data sintetis diperlukan sebelum penggunaan internal.

## Berkas

- `index.html` — antarmuka HTML Service (Bootstrap, Bootstrap Icons dan Chart.js melalui CDN).
- `Code.gs` — backend Apps Script, akses Sheets dan Drive, RPC terbatas, autentikasi dan fungsi modul.
- `setup.gs` — instalasi spreadsheet, konfigurasi, akun awal, folder Drive, data fiktif opsional dan trigger alarm.
- `appsscript.json` — manifest zona waktu dan cakupan izin.
- `tests/smoke.cjs` — pengujian lokal backend menggunakan stub.
- `tests/ui.cjs`, `tests/navigation.cjs`, `tests/modal.cjs` — pengujian DOM, navigasi dan perlindungan formulir dengan jembatan Apps Script palsu.
- `tests/performance.cjs` — pemeriksaan regresi jumlah permintaan dan hak akses dengan stub, bukan benchmark waktu nyata.

## Tampilan HP

Pada layar hingga 800 piksel, gunakan tombol **menu** di kiri atas untuk membuka navigasi; ketuk area gelap atau tekan Escape untuk menutupnya. Daftar modul tetap mengikuti hak akun. Pada layar hingga 600 piksel, daftar tabel utama ditampilkan sebagai kartu berlabel agar informasi dan tombol aksi lebih mudah dibaca. Tabel detail tertentu tetap dapat digeser mendatar. Formulir, tombol, tab profil dan preview disesuaikan untuk layar sentuh; geser tab profil ke samping untuk melihat bagian lainnya. Tampilan desktop tetap menggunakan tabel.

Pemilih unggah dokumen tidak membatasi daftar berdasarkan tipe yang dilaporkan penyedia berkas HP, karena sebagian aplikasi pemindai dapat melaporkan tipe yang keliru. Semua file mungkin terlihat, tetapi aplikasi tetap hanya menerima PDF, JPG, dan PNG berdasarkan penanda awal file; server memeriksa lagi saat upload. Jika tipe yang dilaporkan berbeda, file dikirim tanpa kompresi agar isi aslinya tetap terjaga. Ini bukan pemeriksaan menyeluruh atas keamanan atau keutuhan file. Pemilih HP tetap tidak dapat menampilkan file yang hanya tersimpan secara privat di aplikasi lain: ekspor/simpan sebagai PDF ke Download atau Dokumen dan buka folder itu dari pemilih. Foto profil tetap hanya menerima JPG/PNG.

Perubahan ini tidak mengubah hak akses maupun data. Perbarui `index.html` di Apps Script dan buat versi deployment baru untuk memakainya di web app; ZIP dan EXE lama tidak mengubah deployment. EXE yang sudah dibuat tidak ikut diperbarui. Pengujian lokal hanya memeriksa DOM dengan layanan tiruan, bukan tampilan browser, perangkat HP, atau deployment Google yang sebenarnya; uji login, navigasi, formulir, upload dan preview dengan data fiktif di perangkat yang akan digunakan.

## Akses pegawai tanpa akun pemilik spreadsheet

Pegawai **tidak perlu memakai akun Google pemilik atau diberi akses langsung ke spreadsheet/Drive**. Aplikasi sudah memiliki login SANTAN sendiri; agar akun Google lain dapat membuka halaman, pemilik harus mengatur deployment web app di Apps Script. Perubahan ini tidak dilakukan otomatis oleh ZIP atau peluncur Windows.

1. Sebagai pemilik proyek yang mempunyai akses ke spreadsheet dan folder Drive, buka **Apps Script → Deploy → Manage deployments**, pilih deployment web app yang benar lalu **Edit** (ikon pensil). Untuk deployment baru gunakan **New deployment → Web app**.
2. Pilih **Execute as / Jalankan sebagai: Me / Saya** (akun pemilik deployment yang dapat mengakses database dan Drive), **bukan** pengguna yang mengakses. Pada **Who has access / Siapa yang memiliki akses**, pilih cakupan paling terbatas yang mencakup seluruh akun Google pegawai, misalnya domain organisasi jika semua ada di domain tersebut. Pilihan yang tersedia dan namanya bergantung pada jenis akun serta kebijakan administrator Google Workspace. Jika akun berada di luar domain, pilihan yang tersedia mungkin lebih luas; jangan memperluas akses tanpa persetujuan dan penilaian risiko. Google mungkin tidak menyediakan pembatasan per alamat pada menu ini.
3. Simpan/deploy perubahan (pilih versi baru bila diminta) dan gunakan URL **web app `/exec`**, bukan `/dev`. Jika membuat deployment baru atau URL berubah, bagikan URL baru kepada pegawai dan perbarui pengaturan peluncur mereka. Perubahan deployment tidak perlu menjalankan **Instalasi awal** atau membuat spreadsheet baru.
4. Super Admin membuat akun **PEGAWAI** dan mengaitkannya ke data pegawai seperti dijelaskan di bawah. Pegawai membuka URL dengan profil/akun Google miliknya yang termasuk cakupan deployment, lalu masuk menggunakan **username dan password SANTAN** masing-masing. Akun Google dan akun SANTAN adalah dua hal berbeda; login SANTAN tidak otomatis memverifikasi bahwa pengguna adalah pemilik akun Google tertentu. Jangan berbagi password pemilik maupun memberi pegawai akses editor spreadsheet, proyek Apps Script, atau folder Drive hanya untuk memakai aplikasi.
5. Uji menggunakan data fiktif dan akun Google kedua yang **tidak** memiliki akses langsung ke spreadsheet atau Drive: pastikan dapat membuka URL dan masuk ke akun pegawainya, tetapi tidak bisa membuka spreadsheet/Drive langsung. Uji juga akun di luar cakupan deployment, login yang salah, dan batas hak akses pegawai. Jika Google menolak halaman sebelum login SANTAN, periksa akun browser, pilihan akses deployment dan kebijakan Workspace dengan administrator; jangan langsung membagikan spreadsheet.

**Risiko:** pilihan akses yang lebih luas membuat halaman/endpoint dapat dijangkau lebih banyak orang; URL bukan rahasia atau pengganti pengamanan. Semua akun PEGAWAI saat ini dapat membaca data dan dokumen pegawai lain melalui aplikasi. Prototipe ini belum diaudit dan belum aman untuk data pegawai nyata atau deployment publik. Akses Google, kebijakan organisasi, dan hasil pada layanan nyata belum diverifikasi; jangan menganggap langkah di atas sebagai jaminan keamanan.

## Akun pegawai dan pembatasan akses

Super Admin membuat akun melalui **Pengguna → Tambah Pengguna**: pilih role **PEGAWAI**, isi username, nama dan password. Jika data pegawai **belum ada**, biarkan pilihan pegawai kosong lalu simpan. Jika data sudah ada, pilih data yang sesuai agar tidak dibuat ganda. Daftar akun menandai akun yang belum terkait dengan **Belum diisi**.

Ketika akun yang belum terkait masuk, pegawai mengisi **nama, jenis kepegawaian dan NIP** (NIP boleh kosong jika belum ada). Setelah disimpan, aplikasi membuat satu profil baru dan menghubungkannya ke akun tersebut; pegawai dapat melengkapi biodata, riwayat, foto dan dokumen sendiri melalui **Data Pegawai**. Sebelum pengisian awal selesai, akses ke data dan modul lain ditolak oleh server. NIP yang telah terdaftar tidak dapat digunakan lagi: jangan buat data baru; minta Super Admin mengedit akun dan memilih data pegawai yang sudah ada. Karena NIP boleh kosong, data ganda tanpa NIP tidak selalu dapat dideteksi; periksa daftar terlebih dahulu.

Satu pegawai hanya dapat dikaitkan ke satu akun PEGAWAI, termasuk akun yang sedang nonaktif. Super Admin dapat menonaktifkan akun, mereset password, atau mengganti kaitan pegawainya; kaitan yang sudah ada tidak dapat dikosongkan secara tidak sengaja. Minta pegawai mengganti password lewat menu akun setelah menyelesaikan data awal. Data pegawai yang diarsipkan tidak dapat dipakai untuk login sampai dipulihkan.

Penyimpanan lintas sheet bukan transaksi. Jika koneksi terputus saat pengisian awal, coba kirim ulang dari akun yang sama: aplikasi mencoba memakai kembali data awal yang sudah tersimpan, bukan membuat baris kedua. Jika terjadi kesalahan atau akun sudah terhubung ke data lain, Super Admin harus memeriksa daftar pegawai dan akun sebelum melakukan perubahan; jangan hapus atau buat ulang data secara terburu-buru. Folder dibuat atau diperiksa kembali saat diperlukan.

- Akun **PEGAWAI** dapat melihat profil, data, foto, serta preview dan unduhan dokumen pegawai lain. **Ini termasuk data dan dokumen pribadi yang sensitif**; pastikan seluruh pegawai memang berwenang melihatnya sebelum fitur diuji atau digunakan.
- Untuk mengisi biodata, buka **Data Pegawai → Biodata Saya → Edit Biodata**, simpan, lalu lengkapi tab profil dan dokumen. Tombol Edit pada baris pegawai sendiri di daftar juga tersedia; pada versi sebelumnya tombol tersebut mudah terlewat karena tidak ada di dalam profil. Jika tidak melihat tombol atau akses ditolak, periksa versi deployment dan kaitan akun di menu Pengguna dengan Super Admin.
- Pegawai dapat menyimpan biodata, status, foto, dokumen, riwayat, penilaian dan monitoring miliknya sendiri tanpa persetujuan, serta menghapus dokumen dan riwayat sendiri sesuai batasan dokumen yang terhubung. Penghapusan profil sendiri adalah **arsip yang dapat dipulihkan**, bukan penghapusan berkas atau riwayat. Setelah mengarsipkan profil sendiri, pegawai tidak dapat masuk sampai Operator atau Super Admin memulihkannya. Pegawai tidak dapat mengubah atau menghapus data pegawai lain atau membuat/memulihkan profil orang lain.
- Dashboard, notifikasi, laporan, kategori dan menu kerja tersedia seperti pada Operator. Tombol pemeriksaan alarm pegawai hanya memeriksa data miliknya; penandaan dibaca hanya berlaku untuk notifikasi miliknya. Status dibaca notifikasi tetap tercatat bersama dan terlihat oleh petugas. Notifikasi milik orang lain hanya dapat dilihat.
- **Kategori adalah pengaturan bersama**, bukan milik akun. Pegawai dapat menambah kategori serta mengubah kategori yang tidak digunakan arsip pegawai lain; kategori yang digunakan pegawai lain tidak dapat diubah, dan kategori yang masih digunakan tidak dapat dihapus. Perubahan kategori yang diperbolehkan tetap memengaruhi pilihan bagi semua pengguna. Pengelolaan akun dan backup tetap khusus Super Admin; endpoint verifikasi/persetujuan lama tidak tersedia bagi pegawai dan tidak ditampilkan di aplikasi.
- **OPERATOR** masih dapat melihat dan mengubah seluruh data kerja, sehingga hanya cocok untuk petugas tepercaya. Pengelolaan seluruh akun serta backup dan pemulihan kini khusus **SUPER_ADMIN**. Hak modul lama operator tetap disimpan untuk kompatibilitas. Log untuk selain Super Admin dianonimkan.

Pembatasan kepemilikan diperiksa di server berdasarkan ID pegawai yang tersimpan pada akun saat permintaan diproses; ID dari formulir tidak cukup untuk memberi hak akses. Kaitkan akun dengan teliti. Menonaktifkan akun, mengarsipkan pegawai, mengganti password, atau mengganti role/kaitan diperiksa lagi pada permintaan berikutnya. Tampilan yang sedang terbuka mungkin masih menampilkan tombol lama setelah perubahan akun; keluar dan masuk lagi untuk memperbaruinya. Jika file atau folder terdeteksi terkait ke lebih dari satu pegawai, operasi yang berisiko ditolak dan perlu diperiksa Super Admin.

Pembaruan fitur akun pegawai memerlukan **Code.gs**, **setup.gs** dan **index.html** terbaru serta versi deployment baru. Cadangkan spreadsheet dan kode sebelum memperbarui; **jangan jalankan ulang setup**. Kolom `pegawai_id` akan ditambahkan di akhir sheet `USERS` bila kosong. Jika header atau kolom itu berisi data lain, aplikasi berhenti dan tidak menimpa data; periksa salinan spreadsheet terlebih dahulu. Pembaruan kode atau ZIP tidak otomatis mengubah deployment Google; ikuti petunjuk deployment di bawah. Backup database tidak mencakup file Drive dan pemulihan tidak memulihkan akun; setelah pemulihan, Super Admin harus memeriksa kembali kaitan akun ke data pegawai.

Pembatasan aplikasi tidak menggantikan pembatasan akses langsung ke Sheets, Drive, Apps Script, dan backup. Pengujian lokal menggunakan layanan tiruan, bukan audit keamanan atau pengujian layanan Google. Gunakan hanya data fiktif sampai pengujian langsung dan audit selesai.

> EXE lama tidak otomatis diperbarui. Gunakan sumber dalam ZIP terbaru atau buat ulang EXE dengan `Windows/build.bat`; memperbarui EXE saja tidak memperbarui deployment web.

## Splash screen

Setelah profil Chrome dipilih dan web app SANTAN KELAPA mulai dimuat, tampilan pembuka hitam-biru dengan logo DharmawanToxi seperti ToxiFlow dan DocScanToxi muncul sekitar tiga detik, lalu halaman masuk ditampilkan. Splash juga muncul saat web app dibuka lewat HP atau dimuat ulang. Tombol **Lewati** langsung menutupnya; batang biru hanya animasi, bukan status koneksi Google. Preferensi pengurangan gerakan browser menghentikan animasi batang. Splash tidak mengubah ikon SANTAN, pemilih profil Chrome, atau membuat jendela peluncur tambahan.

Logo disalin dan dikecilkan dari `splash_logo.png` di root repositori, lalu ditanam di `index.html` agar tidak bergantung pada hosting gambar. `splash-logo.jpg` adalah salinan sumber untuk pemeliharaan. Perubahan splash harus diterapkan dengan memperbarui `index` di Apps Script dan membuat versi deployment baru; tidak cukup hanya menjalankan atau membangun EXE. Pengujian tampilan di browser/layanan Google dan Windows sungguhan masih diperlukan.

## Aplikasi Windows satu EXE

`SANTAN-KELAPA.exe` memakai ikon pohon kelapa dan arsip. Buka EXE dari folder tetap: jendela **Pilih Profil Chrome** langsung muncul. Pilih profil lalu klik **Buka** untuk membuka jendela web terpisah; jika belum ada URL, pengaturan akan muncul. Gunakan **Pengaturan dan Panduan** pada jendela pemilihan untuk mengganti URL, membuka panduan atau membuat shortcut Desktop yang menunjuk ke EXE. Shortcut lama tidak diganti tanpa persetujuan. URL lama di `%LOCALAPPDATA%\SIPEG-KELAPA\launcher.json` tetap dipakai, tanpa menyimpan password.

Setelah permintaan membuka aplikasi berhasil dikirim ke Chrome, jendela peluncur menutup sendiri agar tidak menetap sebagai jendela SANTAN kedua di taskbar. Jika pengaturan dibatalkan atau peluncuran gagal, pilihan profil muncul kembali untuk mencoba lagi. Jika tombol Batal pada pemilih profil dipilih, peluncur ditutup. Untuk mengganti pengaturan, buka EXE atau shortcut lagi dan pilih **Pengaturan dan Panduan** pada pemilih profil. Program tidak menutup Chrome atau tab lain; mengklik EXE lagi dapat membuka jendela SANTAN lain. Keberhasilan mengirim permintaan tidak menjamin halaman Google dapat diakses, dan Chrome tetap menggunakan memori serta internet.

EXE membungkus berkas panduan dan peluncur PowerShell; saat berjalan berkas tersebut diekstrak ke direktori sementara di `%LOCALAPPDATA%\SIPEG-KELAPA\runtime` dan dibersihkan setelah proses selesai. Ini bukan aplikasi offline: Windows PowerShell 5.1, .NET Framework 4.x, Google Chrome terpasang, internet, deployment Apps Script, dan akses Google tetap diperlukan. Jika Chrome tidak ada atau gagal dimulai, browser bawaan ditawarkan hanya dengan persetujuan. Akun/profil tetap ditentukan Chrome dan Google. Pindahkan EXE hanya sebelum membuat shortcut, atau perbarui shortcut setelah memindahkannya. EXE belum ditandatangani dan Windows mungkin memberi peringatan; periksa sumber sebelum menjalankan. EXE tidak otomatis memperbarui kode web yang sudah di-deploy.

### Membuka aplikasi tanpa membuka Chrome terlebih dahulu

Setiap EXE dibuka, pilih profil Chrome dengan akun Google yang diizinkan membuka web app, lalu klik **Buka**. Pegawai tidak perlu memakai akun pemilik spreadsheet atau mendapat akses langsung ke spreadsheet. Pilihan sebelumnya ditampilkan kembali agar mudah dipilih. Pilihan **Otomatis** menggunakan profil terakhir yang dicatat Chrome; jika hanya ada satu profil, profil itu dipakai. Jika tidak dapat menentukan profil, Chrome menentukan sendiri. Tidak perlu lebih dulu membuka jendela Chrome atau tab spreadsheet. Pilihan yang disimpan hanya nama direktori profil, bukan email, cookie, atau password. Daftar menampilkan nama dan, jika tersedia di Chrome, akun secara lokal agar mudah dikenali.

Peluncur membaca profil standar pada `%LOCALAPPDATA%\Google\Chrome\User Data`, tanpa membuat atau mengubah profil Chrome. Profil dengan lokasi kustom atau mode tamu tidak dideteksi. Profil yang sudah dipilih tetapi kemudian hilang tidak dialihkan diam-diam; pilih profil lain pada pemilih profil. Chrome, Google, izin deployment, dan sesi login tetap menentukan akses; jika login berakhir atau akun Google yang aktif berbeda, pengguna mungkin perlu masuk lagi. Ini bukan jaminan web app dapat diakses, dan perilaku perlu diuji pada komputer pengguna.

### Membuat EXE dengan klik dua kali

1. Ekstrak **seluruh** isi `SANTAN-KELAPA-Windows.zip` ke folder tetap di Windows; jangan jalankan langsung dari dalam ZIP atau memindahkan `build.bat` sendirian.
2. Buka folder `SIPEG-KELAPA\Windows`, lalu klik dua kali **build.bat**. Tunggu sampai tertulis **BERHASIL**. Windows PowerShell 5.1 dan compiler C# .NET Framework 4.x (`csc.exe`) diperlukan; jika tidak tersedia atau build gagal, baca pesan pada jendela. Tidak memerlukan Google Cloud atau akses internet untuk kompilasi.
3. Hasilnya berada di **`SIPEG-KELAPA\Windows\out\SANTAN-KELAPA.exe`**. Salin EXE ke folder tetap sebelum membuat atau memperbarui shortcut. Build tidak menimpa shortcut, konfigurasi URL, data Google, atau EXE di lokasi lain. Jika build gagal, EXE hasil lama di folder `out` bukan hasil build terbaru.

EXE yang dibuat belum ditandatangani dan Windows dapat menampilkan peringatan. Build hanya membuat peluncur dari berkas sumber yang diekstrak; tidak memperbarui deployment Apps Script. Jika ada perubahan web, ikuti panduan pembaruan deployment di bawah. Untuk pengembang, `build-exe.ps1` juga menerima `-OutputDirectory`. Workflow **SANTAN Windows launcher self-test** hanya dijalankan manual melalui tab GitHub Actions (pilih workflow, **Run workflow**, lalu pilih branch). Workflow ini menguji batch dan self-test dengan layanan tiruan; itu bukan uji Chrome atau deployment Google sesungguhnya.

## Peluncur Windows

Folder [`Windows/`](Windows/) berisi peluncur yang dapat dibuka dengan klik dua kali dan membuat shortcut Desktop. Ekstrak atau salin seluruh folder ke lokasi tetap, lalu buka `SANTAN-KELAPA.bat`. Pada penggunaan pertama pilih **Buka Panduan Setup Google** untuk melihat tahapan, membuka Google Sheets dan menyalin kode dari satu jendela. Panduan untuk proyek baru menggabungkan `Code.gs` dan `setup.gs` saat disalin ke `Code.gs`, sehingga jangan tambahkan `setup.gs` lagi di proyek tersebut. Setelah deploy, masukkan URL web app `/exec`. Jika sudah memiliki deployment, URL dapat langsung dimasukkan. Setelah disimpan, shortcut membuka URL dalam **jendela aplikasi terpisah** menggunakan Google Chrome terpasang, tanpa memaksa Edge atau membuat profil browser baru. Chrome tetap dipakai di belakang layar; peluncur memilih profil terakhir Chrome secara otomatis atau profil yang dipilih di pengaturan. Internet tetap diperlukan. Bila Chrome tidak ditemukan atau gagal dimulai, peluncur menawarkan browser bawaan hanya dengan persetujuan pengguna. Gunakan `Pengaturan-SANTAN.bat` untuk mengganti URL. Peluncur hanya menyimpan alamat deployment di `%LOCALAPPDATA%`, bukan password.

Paket `SANTAN-KELAPA-Windows.zip` dan paket lama `SIPEG-KELAPA-Windows.zip` berisi berkas yang sama. Nama lama **SIPEG KELAPA** telah diganti menjadi **SANTAN KELAPA**. Nama folder kode `SIPEG-KELAPA`, file lama `SIPEG-KELAPA.bat` / `Pengaturan-SIPEG.bat`, dan direktori konfigurasi `%LOCALAPPDATA%\SIPEG-KELAPA` dipertahankan untuk kompatibilitas. Peluncur baru memakai konfigurasi URL lama; shortcut lama tidak dihapus atau diganti secara otomatis. Shortcut baru bernama **SANTAN KELAPA** dapat dibuat lewat peluncur. Jika paket diekstrak ke lokasi lain, shortcut lama tetap menunjuk ke lokasi lama.

### Memakai akun atau spreadsheet baru di Windows

Ekstrak paket baru lalu jalankan **Windows → Pengaturan-SANTAN.bat dari folder baru**. Tempel URL deployment `/exec` milik spreadsheet yang baru dan pilih **Simpan dan buka**. Peluncur menyimpan alamat itu dan mencoba membukanya sebagai jendela aplikasi Chrome. Jika opsi perbarui shortcut dicentang dan shortcut SANTAN sudah ada, konfirmasikan penggantiannya agar shortcut menunjuk ke peluncur baru. Shortcut lain dan file pengguna tidak diubah otomatis. Tidak perlu menjalankan instalasi awal lagi pada spreadsheet yang sudah terpasang.

URL harus memakai HTTPS `script.google.com` dan berakhir `/exec`; parameter opsional `?authuser=0` atau `?authuser=1` (angka 0–99) diterima, tetapi parameter lain dan fragment ditolak. Gunakan URL **Web app** dari deployment, bukan URL hasil redirect `script.googleusercontent.com`. Jika ada beberapa akun Google di dalam satu profil Chrome, Google tetap menentukan akun yang digunakan; `authuser` adalah indeks yang dapat berubah, bukan jaminan identitas. Peluncur tidak dapat memastikan bahwa URL aktif atau akun memiliki izin. Periksa akun dan izin deployment jika tetap gagal; jangan membagikan URL atau password untuk diagnosis. Perubahan mode jendela ini hanya menyentuh peluncur Windows, bukan data atau deployment Google. Peluncur tidak dapat memastikan bahwa halaman berhasil dibuka atau mendeteksi kesalahan Google di dalam jendela.

**Panduan ini belum mengotomatisasi pembuatan dan deployment Apps Script, Sheets, atau Drive.** Login, izin, penempelan kode, instalasi dan deployment tetap dilakukan di browser. Panduan hanya membuka Google Sheets, menyediakan petunjuk dan menyalin kode ke clipboard atas permintaan pengguna. Langkah instalasi Google di bawah masih diperlukan sebelum peluncur dapat digunakan. Panduan ini juga ada pada EXE, tetapi tidak membuat aplikasi offline. GUI peluncur dan backend belum diuji langsung pada Windows pengguna maupun layanan Google.

## Instalasi untuk pengujian

1. Buat spreadsheet Google **baru** untuk pengujian. Dari spreadsheet pilih **Extensions → Apps Script**, sehingga skrip terikat ke spreadsheet tersebut.
2. Jika tidak memakai panduan Windows, buat berkas skrip `Code.gs` dan `setup.gs`, lalu salin isi masing-masing berkas. Panduan Windows menggabungkan keduanya ke `Code.gs`; jangan memasukkan `setup.gs` lagi jika menggunakan kode gabungan. Buat berkas HTML bernama `index` dan salin `index.html`. Aktifkan tampilan manifest pada pengaturan proyek dan salin `appsscript.json`. Untuk pembaruan instalasi yang sudah ada, ikuti bagian pembaruan di bawah; jangan jalankan ulang instalasi awal dan selalu cadangkan terlebih dahulu.
3. Muat ulang spreadsheet dan jalankan menu **SANTAN KELAPA → Instalasi awal**. Setujui izin yang diminta. Masukkan password awal yang unik, minimal 6 karakter, ketika diminta. Username awal adalah `superadmin`; tidak ada password bawaan. Menu **Tambahkan data contoh** dapat digunakan secara eksplisit untuk membuat lima pegawai fiktif.
4. Konfirmasi 23 sheet dan folder utama dibuat, dan periksa trigger `runAlarmCheck_` dan `runScheduledBackup_` pada halaman Triggers. Trigger berjalan menggunakan akun pemilik skrip; waktu eksekusi harian dapat bergeser dalam jendela yang ditetapkan Google.
5. Deploy sebagai **Web app**, pilih **Execute as: Me**, dan atur akses Google agar mencakup akun pegawai sesuai kebijakan organisasi (lihat bagian **Akses pegawai tanpa akun pemilik spreadsheet**). Buka URL deployment dan masuk dengan akun awal. Akses ke spreadsheet, skrip, dan Drive juga harus dibatasi; jangan bagikan folder arsip secara publik. Uji dengan akun dan data sintetis saja.
6. Sesudah perubahan kode, buat versi deployment baru agar perubahan tampil di web app. `index.html` yang dibuka langsung di browser hanya menunjukkan halaman masuk: RPC memerlukan lingkungan Apps Script, bukan server lokal.

Menu instalasi menghindari pembuatan ulang akun, tetapi jangan jalankan pada spreadsheet berisi data penting. Gunakan akun Google khusus, batasi administrator Drive dan cadangkan terlebih dahulu.

## Memperbarui deployment pengujian yang sudah ada

Simpan cadangan spreadsheet dan salinan kode proyek terlebih dahulu. Perubahan nama tidak membuat spreadsheet, folder Drive, akun, atau password baru. Nama folder dan nilai pengaturan lama tidak ditimpa; nama default lama ditampilkan sebagai SANTAN KELAPA dan nama aplikasi khusus yang pernah diatur tetap dipertahankan pada informasi backend. Muat ulang spreadsheet untuk melihat menu **SANTAN KELAPA**. Pembaruan kode tidak memerlukan pembuatan spreadsheet baru atau menjalankan **Instalasi awal** lagi.

1. Buka Apps Script yang terikat ke spreadsheet pengujian. Periksa susunan file yang sudah ada.
2. Jika proyek memiliki `Code.gs` dan `setup.gs` terpisah, ganti isi masing-masing file dengan `Code.gs` dan `setup.gs` dari paket baru. Biarkan keduanya tetap terpisah. Jika memakai kode gabungan dari panduan Windows (tidak ada `setup.gs` terpisah), ganti isi `Code.gs` dengan gabungan `Code.gs` lalu `setup.gs` dari paket baru, atau gunakan tombol salin kode gabungan pada panduan. **Jangan** menyisakan `setup.gs` terpisah jika menggunakan kode gabungan: fungsi akan terduplikasi.
3. Ganti isi file HTML `index` dengan `index.html` dari paket baru. Di pengaturan proyek, aktifkan tampilan manifest `appsscript.json`, ganti isinya dengan manifest paket baru dan simpan. Manifest ini menambahkan izin pengiriman email; akun pemilik perlu menyetujui ulang izin Google. Jangan menghapus sheet, folder Drive, atau membuat ulang akun untuk pembaruan ini.
4. Pilih **Deploy → Manage deployments**, edit deployment web app yang sedang dipakai, pilih **New version**, lalu **Deploy**. Buka ulang URL `/exec` yang sama dan muat ulang jendela aplikasi. Memperbarui ZIP Windows saja tidak memperbarui kode yang sudah terpasang di Google.

Ikon SANTAN ditampilkan pada halaman masuk dan menu web melalui gambar yang tertanam di `index.html`. Untuk ikon judul/tab jendela web, `Code.gs` menggunakan `HtmlOutput.setFaviconUrl` dengan gambar logo nonpribadi dari repositori publik GitHub pada versi yang dipatok. Ini memerlukan akses browser ke `raw.githubusercontent.com`; bila jaringan memblokirnya, Google atau Chrome mungkin tetap menampilkan ikon bawaan. Tidak ada data pegawai yang dikirim melalui URL gambar. Jika kode belum diperbarui, ganti `Code.gs` lalu buat versi deployment baru; jika memakai backend gabungan, tetap sertakan `setup.gs` tanpa menduplikasinya. Tutup jendela aplikasi lama lalu buka kembali; Chrome dapat menyimpan ikon sebelumnya dalam cache. Ikon ini belum diverifikasi pada deployment Google atau desktop Windows pengguna.

## Menyalin URL untuk HP

Di aplikasi setelah masuk, pilih **URL Web app / HP**, kemudian **Salin URL**. Jika browser memblokir clipboard, pilih dan salin teks secara manual. URL yang ditampilkan diberikan oleh Google Apps Script; apabila proyek memiliki lebih dari satu deployment, pastikan URL tersebut cocok dengan deployment yang digunakan. URL tidak menyertakan parameter pemilihan akun Google `authuser`.

Bagikan URL hanya kepada pengguna berwenang; mereka tetap memerlukan akses Google dan akun SANTAN yang sesuai. Jika URL tidak tersedia atau tidak cocok dengan deployment yang digunakan, periksa **Deploy → Manage deployments** di Apps Script.

Fitur menu di web memerlukan pembaruan `Code.gs` dan `index.html` lalu versi deployment baru seperti panduan di atas; tidak perlu menjalankan instalasi awal. Jika backend proyek digabung dengan `setup.gs`, pertahankan susunan gabungan saat mengganti kode. Memperbarui paket Windows saja tidak memperbarui web app.

## Kinerja aplikasi

Pembacaan untuk pemeriksaan kepemilikan file digunakan ulang hanya selama pemeriksaan satu permintaan, kemudian dibuang; permintaan berikutnya tetap membaca data dan hak akses terbaru. Perhitungan ringkasan dashboard dan monitoring KGB menghindari pencarian berulang pada data yang sama. Tidak ada perubahan aturan kepemilikan atau penghapusan riwayat.

Foto kecil di daftar pegawai dapat digunakan ulang sementara dalam memori browser selama maksimal satu menit, paling banyak 12 foto kecil. Cache dibersihkan ketika keluar atau masuk akun; foto baru dengan ID berbeda tetap dimuat ulang. Foto yang terlalu besar tidak disimpan dalam cache ini. Foto ini tidak disimpan di penyimpanan permanen browser oleh fitur tersebut.

Pengujian lokal memeriksa jumlah pembacaan dan kesamaan hasil menggunakan layanan tiruan, bukan mengukur kecepatan sebenarnya. Kecepatan tetap bergantung pada jumlah data, ukuran file, jaringan dan layanan Google; pratinjau PDF tetap menggunakan komponen yang disertakan di aplikasi. Untuk memasang perubahan ini, cadangkan data, perbarui `Code.gs` dan HTML `index`, lalu deploy versi baru seperti panduan di atas. Tidak perlu menjalankan setup ulang.

## Kompresi dokumen saat unggah

Pada unggah dan penggantian dokumen **arsip, e-Kinerja, SKP, dokumen pribadi, serta dokumen yang disertakan pada riwayat**, browser mencoba memperkecil PDF sederhana serta gambar JPG/PNG secara lokal sebelum dikirim. Tidak ada layanan kompresi pihak ketiga. Hasil hanya dipakai jika berhasil dan ukuran byte lebih kecil; jika tidak, file awal dikirim tanpa perubahan.

**PDF sederhana** diupayakan dikompresi secara lossless dengan memampatkan stream yang belum terkompresi, tanpa mengubah halaman menjadi gambar atau mengurangi resolusi. Sebelum hasil dipakai, aplikasi memeriksa jumlah halaman dan membandingkan objek serta isi stream yang ditulis ulang. PDF yang terdeteksi bertanda tangan, terenkripsi/berkata sandi, memakai formulir, anotasi, revisi tambahan, fitur interaktif atau struktur tertentu dilewati dan dikirim asli; jika tidak aman diproses atau terjadi kesalahan, file asli juga dipakai. Pemeriksaan ini konservatif dan bukan audit atau jaminan seluruh tanda tangan/fitur PDF terdeteksi. PDF yang gambar/stream-nya sudah terkompresi sering kali tidak menjadi lebih kecil. PDF di atas 8 MiB atau lebih dari 10.000 objek dilewati; maksimal 64 stream yang belum terkompresi dan berukuran paling besar 2 MiB per stream dicoba per file.

Format dan resolusi gambar dipertahankan; orientasi dibaca browser dan PNG tidak diubah menjadi JPG. Kompresi JPG bersifat lossy; detail halus dan metadata gambar (misalnya EXIF) dapat berubah atau hilang. PNG yang diproses ulang juga dapat mengalami perubahan warna atau kehilangan metadata. **Simpan file asli di luar aplikasi**: jika hasil kompresi digunakan, aplikasi menyimpan hasil tersebut, bukan salinan kedua file asli. Periksa keterbacaan dan orientasi hasil unggahan. Foto profil tetap mengikuti alur sebelumnya: foto asli disimpan dan thumbnail dibuat terpisah.

Untuk membatasi beban perangkat, kompresi gambar dilewati untuk file gambar di atas 20 MiB, lebih dari 12 juta piksel, sisi di atas 8192 piksel, header yang tidak dapat diperiksa dalam 1 MiB, PNG animasi atau berkedalaman lebih dari 8 bit, JPEG multi-gambar, atau browser yang tidak mendukung pemrosesan. Bila gagal atau tidak lebih kecil, file asli tetap dicoba untuk diunggah. Batas ini hanya untuk proses kompresi, **bukan jaminan ukuran unggah**. Upload dan preview tetap dipengaruhi dukungan PDF/JPG/PNG, ukuran, memori HP, jaringan dan batas Google; PDF rusak/berkata sandi atau format lain seperti HEIC tidak otomatis diperbaiki atau dikonversi. Karena itu kompatibilitas semua dokumen dan keberhasilan unggah tidak dapat dijamin.

Pembaruan ini memerlukan penggantian **HTML `index`** di Apps Script dan deployment versi baru; tidak perlu menjalankan setup ulang. Pengujian lokal memakai pdf-lib dan pembacaan teks PDF.js, encoder gambar browser tiruan dan layanan tiruan; belum diuji pada HP, browser sesungguhnya, atau Google Drive. Gunakan data fiktif saat menguji. Bundel offline pdf-lib 1.17.1 dan lisensi dependensinya tersedia dalam `third_party/PDFLIB-LICENSES.txt`; pembuat ulang ada di `tools/embed-pdflib.cjs`.

## Menunggu proses selesai

Saat aplikasi memuat data utama, menyimpan, mengunggah, memulihkan, atau memproses preview, layar **Mohon tunggu** menutupi aplikasi dan menahan klik serta keyboard sampai proses selesai. Jika terjadi kesalahan, layar dibuka kembali dan pesan kesalahan ditampilkan; isian formulir yang gagal tetap dipertahankan. Foto kecil yang dimuat di latar belakang tidak mengunci aplikasi. Setelah 15 detik muncul pesan tambahan, tetapi proses tidak otomatis dibatalkan atau dianggap gagal.

Jika browser atau jaringan terputus saat menyimpan, hasil penyimpanan mungkin belum pasti. Buka kembali aplikasi dan **periksa data atau dokumen sebelum mencoba menyimpan atau mengunggah lagi**, agar tidak membuat data ganda. Layar tunggu bukan jaminan transaksi atau perlindungan terhadap akses API langsung.

Pembaruan memerlukan HTML `index` terbaru pada Apps Script dan versi deployment baru; tidak perlu menjalankan ulang instalasi awal. Fitur ini diuji dengan browser tiruan, belum pada deployment Google.

## Pilihan pada formulir

Isian umum pada data pegawai, riwayat, penilaian dan dokumen menyediakan pilihan untuk mengurangi pengetikan. Pilih **Lainnya (isi sendiri)** jika nilai yang diperlukan tidak tercantum; nilai lama yang berbeda tetap ditampilkan dan tidak diubah otomatis. Pilihan jabatan dan unit kerja mengambil nilai yang tersedia dari daftar pegawai yang sedang dimuat, bukan daftar master wajib. Subkategori arsip mengikuti kategori yang dipilih; nilai yang sudah diisi tetap dipertahankan ketika kategori diganti, sehingga perlu diperiksa kembali sebelum menyimpan. Pangkat dan golongan tidak dipasangkan otomatis: pilih sesuai dokumen dan aturan yang berlaku. Untuk e-Kinerja bulanan, pilihan bulan menyimpan kode `01`–`12` yang dipakai pengingat.

Untuk pembaruan formulir ini pada deployment yang sudah menggunakan versi sebelumnya, ganti isi file HTML `index` di Apps Script dengan `index.html` dari paket, simpan, lalu lakukan **Deploy → Manage deployments → edit → New version → Deploy** dan muat ulang URL `/exec`. Tidak perlu menjalankan instalasi awal. ZIP Windows saja tidak memperbarui web app yang telah di-deploy.

## Jenis kepegawaian

Pilihan untuk pegawai baru adalah **PNS**, **PPPK Penuh Waktu**, dan **PPPK Paruh Waktu**. Filter dan dashboard menampilkan ketiga jenis tersebut. Data lama seperti `PPPK`, `NON_ASN`, nilai kosong, atau nilai lain tidak diubah secara otomatis karena klasifikasinya tidak dapat dipastikan. Nilai lama yang terisi tetap dapat dilihat, difilter, dan dipertahankan saat mengedit; nilainya termasuk dalam angka **Data lama / lainnya** di dashboard. Tinjau dan perbarui jenis tiap pegawai berdasarkan dokumen yang sesuai; nilai kosong harus dipilih sebelum menyimpan perubahan pegawai tersebut.

Pembaruan jenis kepegawaian memerlukan `Code.gs` dan HTML `index` versi ini bersama-sama. Jika `setup.gs` terpisah, perbarui juga file tersebut agar data contoh dan aturan password awal sesuai. Tidak perlu menjalankan ulang instalasi awal; langkah ini tidak mengubah password superadmin yang sudah ada.

## TMT berdasarkan jenis pegawai

Pada formulir pegawai, PNS menampilkan TMT CPNS, TMT PNS dan TMT Pangkat. PPPK Penuh Waktu dan PPPK Paruh Waktu menampilkan **tanggal mulai dan akhir perjanjian kerja PPPK**; TMT Jabatan tetap tersedia untuk semua jenis. Tanggal akhir tidak boleh lebih awal dari tanggal mulai. Kedua tanggal dapat dikosongkan jika belum tersedia. Perubahan jenis tidak menghapus tanggal yang disembunyikan; tanggal dari jenis sebelumnya yang terisi tetap terlihat di profil. Jenis lama yang belum diklasifikasikan menampilkan seluruh isian.

Aplikasi menambahkan kolom `tmt_pppk_mulai` dan `tmt_pppk_akhir` di akhir sheet `PEGAWAI` saat pertama diakses. Jika header lama tidak sesuai atau kolom tujuan sudah memiliki data lain, proses berhenti untuk mencegah penimpaan; cadangkan dan periksa spreadsheet sebelum melanjutkan. Pastikan ruang tambahan tersebut tidak digunakan untuk data di luar aplikasi. Update **Code.gs, setup.gs, dan index** bersama, buat versi deployment baru, lalu buka ulang aplikasi. Jangan menjalankan instalasi awal hanya untuk pembaruan ini.

Pemulihan menimpa data kepegawaian saat ini. Backup dari versi sebelum penambahan sheet perjanjian atau kolom penghubung riwayat tidak dapat dipulihkan pada versi ini; simpan backup lama dan buat backup baru. Uji pada salinan dan buat cadangan terbaru sebelum pemulihan. Tanggal PPPK belum otomatis menghitung atau mengubah aturan KP/KGB; seluruh perkiraan tetap perlu ditinjau.

## Perjanjian PPPK dan webinar

Untuk PPPK Penuh Waktu maupun Paruh Waktu, buka **Data Pegawai → Profil → Kepegawaian → Riwayat Perjanjian PPPK → Tambah perjanjian**. Isi nomor serta tanggal mulai dan akhir sesuai perjanjian, baik untuk periode satu tahun, dua tahun, maupun periode lain; aplikasi tidak mengasumsikan lama kontrak atau memperpanjangnya secara otomatis. Catat setiap perpanjangan sebagai baris baru. Untuk menghubungkan dokumen, unggah dahulu melalui **Unggah Dokumen** pada profil atau **Arsip Digital → Upload**, kemudian pilih arsip pegawai yang sama pada formulir perjanjian. Dokumen opsional; Preview tersedia jika file terhubung. File yang terhubung tidak dapat diganti atau dihapus selama masih menjadi bukti riwayat; unggah dokumen baru untuk perpanjangan. Untuk melepas dokumen, edit riwayat dan kosongkan hubungan dokumennya dahulu. Edit riwayat hanya untuk koreksi; tidak menghapus file atau baris lain.

Tanggal pada data induk pegawai dan riwayat perjanjian disimpan terpisah dan **tidak disinkronkan otomatis**. Tanggal lama tidak diubah atau otomatis dibuat menjadi riwayat; bila diperlukan, catat riwayatnya berdasarkan dokumen. Perbarui tanggal pada **Data Pegawai → Edit** secara manual bila diperlukan. Di Dashboard, pengingat ditampilkan saat tanggal akhir terjauh dari riwayat atau tanggal akhir pada data pegawai berada dalam 30 hari atau sudah lewat. Hanya PPPK berstatus AKTIF yang dihitung; pegawai nonaktif/diarsipkan dan tanggal kosong/tidak valid tidak ditampilkan. Pengingat dihitung ulang saat Dashboard dibuka, bukan email atau notifikasi terjadwal, dan tidak menentukan status hukum atau perpanjangan. Pastikan kedua sumber tanggal benar agar pengingat tidak tertunda.

Pada **Profil → Diklat dan Sertifikat → Tambah**, pilihan jenis **Webinar** tersedia. Riwayat diklat dan webinar diurutkan berdasarkan tahun kegiatan dari terbaru ke terlama; jika tahunnya sama urutan semula dipertahankan. Riwayat dengan tahun kosong atau tidak valid serta dokumen yang belum terhubung ditampilkan di bagian akhir. Tahun kegiatan tidak ditebak dari tanggal unggah dokumen. Untuk file sertifikat, gunakan **Unggah Dokumen**, pilih kategori **Diklat dan Sertifikat**, lalu subkategori **Sertifikat Webinar**. Pada formulir riwayat, pilih dokumen arsip atau unggah sertifikat agar terhubung. Mengunggah sertifikat melalui Arsip Digital saja tidak otomatis membuat riwayat.

Pembaruan memerlukan `Code.gs` dan HTML `index` terbaru serta deployment versi baru; tidak perlu menjalankan setup ulang. Aplikasi membuat sheet `RIWAYAT_PERJANJIAN_PPPK` jika belum ada. Jika sheet dengan nama tersebut sudah ada tetapi header tidak sesuai, aplikasi berhenti dan tidak menimpanya; cadangkan dan periksa dulu. Backup database baru mencakup riwayat ini, tetapi tidak mencakup file Drive. **Backup lama sebelum sheet ini atau kolom penghubung riwayat ada tidak dapat dipulihkan dengan versi ini**, agar riwayat baru tidak terhapus diam-diam; simpan backup tersebut dan buat backup baru sebelum perubahan atau pemulihan apa pun.

## Unggah KK, KTP, NPWP, dan PBB

Buka **Data Pegawai → Profil → Data Pribadi**, lalu gunakan tombol **Unggah KK**, **Unggah KTP**, **Unggah NPWP**, atau **Unggah PBB**. Super Admin dan Operator dapat mengunggah dokumen semua pegawai; akun PEGAWAI dapat melihat dokumen pegawai lain dan mengunggah dokumen miliknya sendiri. Pilih PDF, JPG, atau PNG; keterangan dapat digunakan untuk membedakan tahun PBB. Jika tanggal dokumen dikosongkan, sistem mencatat tanggal unggah. Daftar menyediakan preview dan unduhan sesuai hak akses.

Pada profil pegawai, tombol **Unggah Dokumen** juga tersedia untuk memilih kategori dan subkategori arsip sendiri, termasuk nomor, tanggal, dan keterangan. Tab **Arsip e-Kinerja** dan **SKP** memiliki tombol unggah khusus. Pegawai otomatis diambil dari profil yang sedang dibuka; setelah berhasil, profil dimuat ulang pada tab yang sama.

Aplikasi tidak lagi menetapkan batas MB untuk unggahan maupun penggantian dokumen; pengaturan lama `MAX_DOKUMEN_MB` disimpan untuk kompatibilitas tetapi tidak diterapkan. Ini bukan jaminan berkas tanpa batas: browser, jaringan, kuota Drive serta batas payload dan memori Apps Script tetap dapat menyebabkan unggahan besar gagal. Data base64 juga lebih besar daripada berkas asli. Preview melalui aplikasi memiliki batas terpisah `MAX_PREVIEW_MB` (default 10 MB), sehingga dokumen yang berhasil diunggah mungkin tidak dapat dipratinjau. Unduhan juga dapat terkendala batas teknis Google, browser, memori, atau jaringan. Batas foto tetap berlaku (antarmuka 5 MB dan pengaturan backend `MAX_FOTO_MB`). Jika unggahan gagal, periksa dulu arsip dan folder Drive sebelum mencoba lagi; kegagalan setelah file dibuat tetapi sebelum catatan Sheets tersimpan dapat meninggalkan file tanpa catatan.

Unggahan disimpan sebagai arsip baru, bukan mengganti atau menghapus berkas sebelumnya. KK, KTP, dan NPWP masuk kategori `01_IDENTITAS`; PBB masuk `14_DOKUMEN_LAINNYA`. Daftar profil juga mengenali dokumen lama dengan subkategori yang sesuai (KK/Kartu Keluarga, KTP, NPWP atau PBB), dan PBB lama pada kategori identitas. Jika subkategori kosong, nama dokumen yang sama persis digunakan untuk mengenali dokumen. Data lama tidak dipindahkan atau diubah otomatis; dokumen yang belum dikenali tetap dapat dicari atau diperbaiki metadatanya melalui **Arsip Digital**.

File disimpan di Drive dan metadatanya di Sheets. Backup aplikasi yang tersedia **belum mencadangkan file Drive**. Unggahan, akses dan pemulihan belum diuji langsung di layanan Google; gunakan dokumen fiktif dan batasi akses sampai audit keamanan selesai.

## Pengingat email KGB

**Pengiriman dimulai dalam keadaan nonaktif.** Uji terlebih dahulu dengan pegawai dan alamat email uji yang Anda kendalikan; fitur ini belum diuji langsung di layanan Google. Tinjau alamat dan jadwal sebelum mengaktifkan. Perkiraan TMT bukan penetapan hak; periksa juga ketentuan KGB untuk masing-masing jenis kepegawaian. Fitur ini mengikuti permintaan untuk semua jenis, termasuk nilai lama, tetapi hanya bagi pegawai berstatus **AKTIF** dengan perkiraan TMT KGB yang valid.

1. Setelah memperbarui `Code.gs`, `setup.gs`, `index` **dan manifest** seperti di atas, buat versi deployment baru. Di spreadsheet yang terikat, muat ulang halaman agar menu baru muncul.
2. Dengan **akun Google yang akan memiliki trigger dan mengirim email** (sebaiknya akun pemilik instalasi), pilih **SANTAN KELAPA → Aktifkan email KGB**. Setujui izin Google yang diminta, baca konfirmasi, dan pilih Ya. Menu ini membuat trigger harian `runKgbEmailCheck_` jika akun tersebut belum memilikinya; tidak perlu instalasi awal ulang. Pengaktifan tidak langsung mengirim pesan. Trigger dijalankan dengan akun pembuatnya; gunakan akun yang sama untuk administrasi trigger agar tidak membuat trigger ganda dari akun lain.
3. Periksa pada menu **Monitoring KGB** bahwa perkiraan TMT benar dan isi email pegawai pada Data Pegawai. Tampilkan status email di kolom **Email terakhir**. Pilih **Tandai selesai** setelah pengajuan selesai; **Buka kembali** mengaktifkan pengingat untuk jadwal tersebut lagi. Status terikat pada pegawai dan tanggal TMT: jadwal baru dianggap pengajuan baru.
4. Pilih **SANTAN KELAPA → Nonaktifkan email KGB** untuk menghentikan pengiriman. Trigger boleh tetap ada, tetapi tidak mengirim selama nonaktif. Pengaturan ini tidak mengubah notifikasi lama dalam aplikasi.

Pemeriksaan dilakukan harian sekitar pukul 07.00 WIB (waktu tepat ditentukan Google). Email pertama dikirim mulai **satu bulan kalender sebelum TMT**; jika tanggal sebelumnya tidak ada, digunakan hari terakhir bulan sebelumnya. Berikutnya dikirim paling cepat setiap 7 hari sejak percobaan terakhir. Tidak ada pengiriman pada atau setelah TMT, atau setelah ditandai selesai. Jika trigger tidak berjalan, pemeriksaan berikutnya hanya mencoba satu kali dan tidak mengejar setiap pesan yang terlewat. Tanggal atau email yang belum diisi/tidak valid tidak dikirim; setelah diperbaiki, pemeriksaan selanjutnya dapat mencoba sesuai batas 7 hari.

Status **Email kosong / tidak valid** berarti alamat harus diperbaiki. **Dikirim ke Google** hanya berarti layanan menerima permintaan, bukan bukti pesan masuk kotak penerima. **Hasil belum pasti** atau **Gagal / hasil tidak pasti** perlu diperiksa di akun pengirim sebelum tindakan lanjut. Pencatatan sebelum pengiriman menghindari percobaan ganda langsung jika proses terputus; karena email dan Sheets bukan transaksi tunggal, pengiriman tetap bisa gagal atau berpotensi ganda. Setelah hasil tidak pasti, percobaan berikutnya dapat terjadi setelah 7 hari jika masih dalam jangka waktu; nonaktifkan fitur bila perlu menghentikannya. Batas kuota, izin, spam, kondisi Google dan jaringan dapat memengaruhi pengiriman. Lihat **Executions** dan **Triggers** di Apps Script jika pemeriksaan tidak berjalan; jangan kirim alamat email atau data pribadi ke pihak lain saat meminta bantuan.

Sheet `KGB_PENGINGAT` dibuat saat dibutuhkan. Jika sudah ada sheet bernama sama dengan header berbeda, proses berhenti tanpa menimpa data. Backup baru menyertakan tabel ini, tetapi **pemulihan melalui aplikasi mempertahankan riwayat pengiriman dan status selesai yang sedang ada**, termasuk ketika memulihkan backup lama, agar pemulihan tidak otomatis mengulang email. Tinjau status setelah memulihkan data; cadangkan sheet tersebut secara terpisah jika perlu pemulihan riwayat manual. Notifikasi di dalam aplikasi yang sudah tercatat tidak otomatis dihapus atau diubah.

## Jika unggah arsip gagal dengan `f.getContentType is not a function`

Metode metadata Drive telah diperbaiki pada unggah dan penggantian arsip, e-Kinerja, dan SKP. Untuk memasang perbaikan, perbarui **Code.gs** pada proyek Apps Script yang benar dan deploy **versi baru**. Bila instalasi lama menggabungkan `Code.gs` dan `setup.gs` dalam satu file, pertahankan gabungan keduanya; jangan jalankan setup ulang. EXE saja tidak memperbarui web app.

Percobaan yang gagal sebelumnya mungkin sudah membuat file di folder Drive pegawai tetapi belum mencatatnya di daftar aplikasi. Periksa daftar arsip dan folder Drive yang sesuai sebelum mengunggah ulang. Jangan menghapus file yang mungkin diperlukan tanpa memeriksa isinya dan pemiliknya; perbaikan ini tidak secara otomatis mencari atau menghapus file lama.

## Penguatan akses tahap awal

- Percobaan login yang gagal dibatasi untuk akun terdaftar: setelah lima kegagalan, login akun ditunda 15 menit. Username dan email akun yang sama berbagi penghitung. Administrator dapat membuka kembali akun dengan reset password; password baru tetap minimal 6 karakter sesuai kebijakan saat ini. Usaha menggunakan nama yang tidak dikenal juga dibatasi melalui cache sementara.
- Permintaan reset password untuk akun yang sama dibatasi satu kali per 15 menit, termasuk saat menggunakan email sebagai pengganti username. Respons dibuat sama untuk akun yang ditemukan atau tidak.
- Operator dapat mengakses seluruh data modul kerja; pengelolaan semua akun dan backup dibatasi untuk Super Admin. Akun PEGAWAI hanya mengubah data miliknya.

Ini **belum merupakan audit keamanan atau perlindungan menyeluruh**. Pembatasan akun dapat disalahgunakan untuk membuat akun terkunci sementara, cache untuk nama tidak dikenal dapat terhapus, dan belum ada pembatasan berdasarkan IP atau deteksi serangan terdistribusi. Password masih menggunakan SHA-256 tersalt, bukan fungsi derivasi password lambat. Hak akses endpoint lain, alur reset, isolasi sesi, keamanan Drive serta backup file masih perlu pengembangan dan uji langsung. Gunakan password unik yang lebih panjang bila memungkinkan dan aktifkan verifikasi dua langkah pada akun Google pengelola.

## Perlindungan isian formulir

Klik area kosong di luar formulir tidak menutup formulir. Tombol tutup dan Batal meminta konfirmasi jika ada perubahan yang belum disimpan; tombol-tombol tersebut tidak menutup formulir selama penyimpanan sedang berlangsung. Saat meninggalkan atau memuat ulang halaman, browser mungkin juga menampilkan peringatan. Ini bukan penyimpanan otomatis: data baru tersimpan setelah operasi berhasil, dan isian yang belum disimpan bisa hilang jika browser tertutup atau terjadi gangguan.

## Catatan responsivitas

Pemilihan pegawai menggunakan daftar yang lebih ringkas, menu Data Pegawai tidak lagi mengambil hitungan foto dan arsip yang tidak ditampilkan, pengecekan sesi yang sama tidak dilakukan dua kali pada permintaan yang bersangkutan, dashboard menghindari pembacaan pegawai berulang, dan folder yang sudah ada tidak lagi memeriksa semua 15 subfolder pada setiap operasi. Subfolder tujuan tetap dibuat jika diperlukan. Thumbnail dimuat maksimal dua sekaligus dan respons menu lama tidak menimpa menu yang lebih baru. Penyimpanan tetap menunggu konfirmasi server dan tombol menunjukkan proses berjalan; jangan mengulangi penyimpanan sebelum memeriksa hasilnya.

Tab profil yang dipilih diberi penanda warna; perpindahan antar-tab memakai data profil yang sudah dimuat tanpa permintaan tambahan. Profil ditampilkan tanpa menunggu foto, yang dimuat di latar belakang. Akses spreadsheet dan pemeriksaan migrasi kolom pegawai digunakan kembali hanya selama satu permintaan API, bukan sebagai cache data antarpermintaan. Menu tetap mengambil data terbaru dari server.

Google Apps Script, Sheets, Drive, jaringan, ukuran data dan antrean lock tetap dapat menyebabkan jeda; pembuatan pegawai baru tetap membuat struktur folder standar. Waktu respons sesungguhnya belum diukur di layanan Google, sehingga tidak ada jaminan durasi. Jika masih lambat, catat waktu dari klik hingga hasil, nama operasi, serta durasi/status `api` di halaman Executions. Jangan kirim data pribadi atau password.

## Cakupan prototipe

Tersedia antarmuka awal untuk login/logout dan permintaan reset, pegawai dan status, 16 tab profil, pengunggahan foto dan crop thumbnail 3:4, pengaktifan dan penghapusan foto, unggah/list/preview/unduh arsip, edit/ganti/hapus arsip dan dokumen e-Kinerja/SKP, tambah riwayat pangkat/KGB/jabatan/pendidikan/diklat dan penilaian, kategori arsip, checklist serta koreksi tanggal KP/KGB, notifikasi, tiga grafik dashboard, laporan tabel, pengguna, log, backup database mingguan dan pemulihan tabel kepegawaian. Isi tiap tab profil dibatasi sesuai hak modul. Foto asli disimpan tanpa crop; foto thumbnail dipotong menggunakan posisi dan zoom yang dipilih.

Laporan tabel menyediakan ekspor **CSV, XLSX, dan PDF** serta cetak. XLSX dan PDF memerlukan pustaka CDN dan belum diuji di Apps Script. Backup berupa snapshot database, **tidak mencadangkan file arsip Drive**. Pemulihan memeriksa skema dan relasi, mencadangkan database sebelum menimpa tabel, dan mempertahankan akun, pengaturan, serta log terkini; file Drive tidak dipulihkan. Unggah memerlukan akses modul PEGAWAI untuk memilih pegawai.

Menu Verifikasi dan Persetujuan beserta tombolnya telah dihilangkan dari antarmuka; laporan dan angka khusus verifikasi juga tidak ditampilkan. Catat riwayat KGB secara manual pada profil pegawai. Sinkronisasi KGB berbasis verifikasi tidak lagi ditawarkan pada formulir unggah: dokumen lama yang masih menunggu verifikasi tidak otomatis membuat riwayat KGB. Periksa riwayat yang sudah ada sebelum menambahkan catatan agar tidak duplikat.

Perubahan ini **tidak menghapus data atau riwayat verifikasi/persetujuan lama**, juga tidak menonaktifkan fungsi RPC lama di backend. Operator dan Super Admin masih dapat mengakses endpoint lama; akun PEGAWAI tidak dapat menggunakannya. Daftar hak lama tetap tersimpan tetapi tidak lagi membatasi Operator. Penghapusan menu bukan pencabutan akses API bagi Operator; untuk menghapus hak tersebut atau menonaktifkan endpoint diperlukan perubahan backend tersendiri. Catatan KGB lama yang terhubung ke SK tetap mengikuti batasan edit/hapus sebelumnya.

## Kekurangan penting

- Belum semua aksi dan data yang diminta tersedia pada 16 tab, daftar foto pada semua laporan, atau integrasi seluruh jenis dokumen dengan riwayat. Laporan biodata belum menyediakan ekspor PDF/XLSX dengan foto.
- Perhitungan dan checklist KP/KGB harus ditinjau dengan peraturan dan kondisi terbaru. Belum ada alur koreksi atau pembatalan resmi bagi SK KGB yang sudah menjadi sumber riwayat. Riwayat persetujuan lama bukan tanda tangan elektronik tersertifikasi.
- Backup belum mencakup file Drive; pemulihan belum diuji pada layanan Google. Belum tersedia kalender interaktif, sorting dan pagination di semua modul, atau semua filter pada setiap laporan. Ekspor XLSX/PDF hanya untuk laporan tabel.
- Password menggunakan SHA-256 tersalt, **bukan** fungsi derivasi password lambat seperti Argon2/scrypt/PBKDF2; kebijakan password, rate limiting, isolasi peran, perlindungan sesi, tipe/ukuran file, transaksi lintas Drive-Sheets, izin berbagi Drive dan ketahanan terhadap penyalahgunaan membutuhkan audit dan perbaikan. Pembatasan hak akses Google dan RPC bukan pengganti audit keamanan. Jangan menyimpan NIK, NIP, dokumen atau data pribadi sebenarnya pada prototipe ini.
- Akses frontend memakai `google.script.run` di HTML Service, bukan Fetch API; pembukaan lokal bukan simulasi backend. CDN harus dapat diakses oleh browser pengguna.

## Profil layar penuh dan bagian lipat

**Profil Digital Pegawai** menggunakan seluruh area jendela aplikasi, termasuk di HP. Ini tidak mengubah browser ke mode layar penuh sistem (F11). Header profil tetap tersedia; tab dapat digeser mendatar, dan isi dapat digulir secara vertikal.

Klik judul bagian dengan tanda panah untuk membuka atau melipatnya. Tombol **Buka semua** dan **Lipat semua** berlaku pada tab yang sedang dipilih. Pada **Data Pribadi → Semua dokumen pegawai**, dokumen dikelompokkan berdasarkan kategori dengan jumlah dokumen; buka kelompok untuk melihat isi dan aksinya. Bagian dokumen pribadi KK/KTP/NPWP/PBB juga dapat dibuka satu per satu. Keadaan lipatan dipertahankan saat berpindah tab atau kembali dari formulir selama profil pegawai yang sama digunakan, tetapi bukan pengaturan permanen. Melipat tidak menghapus atau mengubah data. Cetak profil membuka bagian yang terlipat pada salinan cetak tanpa mengubah tampilan saat ini.

## Urutan terbaru pada profil pegawai

Daftar yang memiliki tahun atau tanggal pada profil ditampilkan dari terbaru ke terlama tanpa mengubah data. Riwayat pangkat dan jabatan memakai TMT, riwayat KGB memakai TMT KGB, pendidikan memakai tahun lulus, dan diklat memakai tahun kegiatan. Perjanjian PPPK memakai tanggal mulai; foto memakai tanggal unggah; e-Kinerja, SKP, dan penilaian memakai tahun; riwayat perubahan memakai tanggal pencatatan. Dokumen arsip memakai tanggal dokumen yang tercatat; tanggal ini bisa merupakan tanggal unggah jika tanggal dokumen tidak diisi, sehingga perlu diperiksa bila ingin urutan berdasarkan tanggal sebenarnya. Kategori pada **Semua dokumen pegawai** tetap dikelompokkan, dan urutan terbaru berlaku di dalam setiap kategori.

Tanggal atau tahun kosong/tidak valid berada di akhir daftarnya; nilai yang sama mempertahankan urutan semula. Pada riwayat yang terhubung, dokumen mengikuti tahun/tanggal riwayat. Dokumen yang belum terhubung tetap berada setelah riwayat dan diurutkan terpisah berdasarkan tanggal dokumen tercatat; tanggal unggah tidak ditebak sebagai tanggal kejadian riwayat. Data pribadi dan isian yang bukan daftar waktu tidak diurutkan. Fitur ini hanya mengubah tampilan profil, bukan urutan data di spreadsheet atau modul lain.

## Arsip Digital per pegawai

Daftar **Arsip Digital** dikelompokkan berdasarkan pegawai. Klik nama pegawai untuk membuka atau melipat dokumennya; jumlah pada nama menunjukkan dokumen yang cocok dengan filter saat ini. Jika dokumen lebih dari 10, gunakan **Sebelumnya/Berikutnya** di dalam kelompok tersebut. Daftar kelompok juga memiliki halaman tersendiri. Pencarian nama, NIP atau dokumen, filter tahun dan kategori/periode, serta tombol **Upload** tetap tersedia. Preview, Unduh, Edit, Ganti file dan Hapus tetap berada pada masing-masing dokumen.

Lipatan hanya mengubah tampilan dan tidak mengubah dokumen. Keadaan lipatan dipertahankan selama sesi saat daftar dimuat ulang atau filter berubah, bukan pengaturan permanen. Pegawai dengan nama sama tetap dibedakan berdasarkan ID pegawai; NIP ditampilkan bila tersedia. Preview tetap terbuka di lapisan terpisah dan kembali ke daftar yang sama saat ditutup.

## Pembaruan penyimpanan riwayat dan dokumen

Pembaruan menambahkan kolom `arsip_id` di akhir sheet `RIWAYAT_PANGKAT`, `RIWAYAT_KGB`, `RIWAYAT_JABATAN`, `RIWAYAT_PENDIDIKAN`, dan `RIWAYAT_DIKLAT`. Saat sheet diakses, aplikasi memeriksa header dan isi kolom tujuan sebelum menambah header; jika kolom tujuan sudah berisi data lain atau struktur sheet berbeda, proses dihentikan tanpa menimpa data pada kolom tersebut. Cadangkan spreadsheet dan file Drive sebelum memperbarui dan pastikan kolom tujuan tidak dipakai untuk data tambahan.

Backup database yang dibuat sebelum kolom tersebut ada tidak dapat dipulihkan melalui versi ini karena dapat menghapus hubungan baru secara tidak sengaja. Simpan backup lama dan buat backup baru setelah pembaruan; backup database tidak mencakup file Drive. Perbarui **Code.gs dan index**, deploy versi baru, dan jangan jalankan setup ulang. Uji dengan data fiktif terlebih dahulu.

## Dokumen yang sudah diunggah pada profil pegawai

Buka **Data Pegawai → Profil → Data Pribadi** dan lihat bagian **Semua dokumen pegawai**. Bagian ini menampilkan seluruh arsip, e-Kinerja dan SKP yang tercatat untuk pegawai tersebut, termasuk kategori buatan sendiri. Dokumen dalam kategori **Pendidikan (`06_PENDIDIKAN`)**, termasuk ijazah, juga tampil pada tab **Pendidikan → Riwayat Pendidikan dan Dokumen**. Tab pangkat, KGB, jabatan dan diklat menampilkan dokumen kategori yang bersesuaian. Dokumen lama yang sudah tercatat tidak perlu diunggah ulang.

Untuk menambahkan SK pengangkatan langsung dari profil, buka **Data Pegawai → Profil → SK Pengangkatan**, lalu klik **Tambah SK Pengangkatan**. Pilih jenis SK, isi nama dokumen, nomor, tanggal, keterangan dan file yang diperlukan, lalu unggah. Kategori otomatis `02_SK_PENGANGKATAN` dan pegawai mengikuti profil yang dibuka. Setelah berhasil, daftar pada tab yang sama dimuat ulang; dokumen lama tidak diganti. Unggahan ini menyimpan arsip, tetapi tidak otomatis memperbarui biodata atau riwayat kepegawaian.

Pada tab **Riwayat Pangkat, Riwayat KGB, Jabatan dan Mutasi, Pendidikan, serta Diklat dan Sertifikat**, riwayat dan dokumen ditampilkan dalam satu bagian. Klik **Tambah riwayat dan dokumen**, isi riwayat, lalu pilih dokumen arsip pegawai tersebut atau unggah satu file baru. Dokumen opsional. Jika file baru dipilih, arsip dibuat pada kategori tab terkait. Gunakan **Edit** pada riwayat untuk menghubungkan dokumen yang telah ada; untuk memilih file baru saat mengedit, kosongkan pilihan dokumen lama terlebih dahulu.

Dokumen dan riwayat lama yang belum dihubungkan tetap terlihat dan tidak dipasangkan otomatis. Riwayat KGB yang bersumber dari SK terverifikasi tetap terlindungi dan tidak dapat diedit atau dihapus. Nomor dan tanggal dalam riwayat dan metadata arsip merupakan isian berbeda; mengubah salah satunya tidak otomatis mengubah yang lain. **Edit informasi** pada dokumen mengubah metadata arsip, bukan riwayat. Tanggal tercatat bisa berupa tanggal unggah jika tanggal dokumen tidak diisi; periksa sesuai dokumen.

Dokumen terhubung tidak dapat diganti atau dihapus selama masih terhubung; untuk melepasnya pilih kosong melalui Edit riwayat. Menghapus riwayat tidak menghapus dokumen. Jika unggah atau penyimpanan gagal, periksa Arsip Digital sebelum mengulangi; file yang sudah berhasil diunggah tetap ada. Penyimpanan Drive dan Sheets bukan transaksi, sehingga kegagalan sebagian atau respons jaringan terputus perlu diperiksa. Tombol **Preview** tetap tersedia pada dokumen.

Preview dokumen terbuka di lapisan terpisah. Tekan **X**, klik area luar, atau tekan **Esc** untuk menutup preview dan kembali ke profil pada tab dan posisi semula; bila dibuka dari daftar arsip, daftar tetap terbuka. Preview dapat ditutup bahkan saat masih memuat. Batas preview tetap berlaku.

Preview PDF menggunakan PDF.js 4.10.38 yang disertakan dalam `index` untuk menggambar halaman di aplikasi, bukan penampil PDF Chrome dalam iframe. Gunakan **Sebelumnya/Berikutnya** untuk berpindah halaman; file PDF tidak dikirim ke layanan preview pihak ketiga. Preview halaman berupa gambar, jadi teks tidak dapat dipilih dan formulir PDF tidak interaktif. Jika PDF rusak, dilindungi sandi, memakai fitur yang tidak didukung, atau melebihi batas preview, tutup preview dan gunakan **Unduh** untuk membukanya di aplikasi PDF yang sesuai. Foto JPG/PNG tetap memakai preview gambar. Hak akses file dan batas ukuran preview yang ada tetap berlaku. Untuk pembaruan ini cukup salin `index.html` ke HTML `index` pada Apps Script dan deploy versi baru; tidak perlu menjalankan setup ulang.

PDF.js disertakan di `index.html` sesuai lisensi Apache 2.0; salinan lisensi tersedia di `third_party/PDFJS-LICENSE.txt`. Untuk membangun ulang bundel, pasang `pdfjs-dist@4.10.38` pada direktori sementara, lalu jalankan `node SIPEG-KELAPA/tools/embed-pdfjs.cjs <direktori>/node_modules/pdfjs-dist`.

Data riwayat pendidikan dan dokumen arsip adalah catatan berbeda: unggah ijazah tidak otomatis mengisi jenjang, institusi, prodi atau tahun lulus. Gunakan tombol **Tambah riwayat dan dokumen** pada tab Pendidikan bila ingin mengisi riwayatnya. Kategori yang berbeda tetap tampak dalam daftar semua dokumen, tetapi tidak otomatis ditebak sebagai dokumen pendidikan; bila perlu perbaiki kategorinya melalui **Arsip Digital → Edit**.

Jika daftar masih kosong, pastikan web app sudah di-deploy ulang dengan `index` terbaru, buka ulang profil dan periksa bahwa dokumen tercatat di **Arsip Digital** atas pegawai yang sama. Bila hanya ada file di Drive tanpa catatan arsip, pembaruan tampilan tidak dapat menemukannya secara otomatis; jangan membuat atau menghapus salinan sebelum memeriksa hasil unggah dan datanya. Jika aplikasi lama memakai backend sebelum pembaruan sebelumnya, perbarui juga `Code.gs` sesuai panduan deployment tanpa menjalankan setup ulang.

## Menghapus dokumen dan mengarsipkan pegawai

Di **Data Pegawai → Profil**, tombol **Hapus** tersedia pada dokumen pribadi, tab arsip, e-Kinerja dan SKP. Konfirmasi akan menghapus catatan dokumen dari aplikasi dan memindahkan file terkait ke sampah Drive. Dokumen arsip yang terhubung ke riwayat tidak dapat diganti atau dihapus selama masih terhubung; sumber riwayat KGB terverifikasi tetap dilindungi. Dokumen dengan kategori buatan sendiri muncul di tab **Dokumen Lainnya**. Pemulihan file dari sampah Drive saja tidak mengembalikan catatan aplikasi; pastikan sebelum menghapus. Operasi Drive dan Sheets bukan transaksi, sehingga jika muncul kegagalan, periksa keduanya sebelum mencoba lagi.

Tombol **Hapus** pada daftar Data Pegawai mengarsipkan pegawai secara reversibel, bukan menghapus permanen. Data pegawai, foto, dokumen dan riwayat tetap berada di Sheets dan Drive. Pegawai diarsipkan tidak muncul dalam daftar utama, pemilihan pegawai, hitungan pegawai dashboard atau laporan daftar pegawai; arsip dokumen dan catatan monitoring yang sudah ada tetap dapat terlihat pada modul masing-masing. Pengingat KGB aktif tidak dikirim selama diarsipkan. Untuk mengembalikan, pilih filter status **Pegawai diarsipkan** lalu **Pulihkan**; status sebelumnya dikembalikan. NIP tetap terpakai oleh data yang diarsipkan dan tidak dapat dipakai ulang untuk pegawai baru.

Pengarsipan pegawai tersedia untuk Operator dan Super Admin, dan bagi akun PEGAWAI untuk profilnya sendiri; pemulihan tetap dilakukan petugas. Penghapusan dokumen juga tersedia bagi pemilik akun PEGAWAI untuk dokumennya sendiri sesuai pembatasan di atas. Pembaruan memerlukan penggantian `Code.gs` dan `index` pada Apps Script dan deployment versi baru; tidak perlu menjalankan setup ulang. Jika proyek menggunakan `Code.gs` gabungan dengan `setup.gs`, pertahankan bagian setup ketika memperbarui. Uji fitur dengan data fiktif terlebih dahulu.

## Pengujian

Jalankan dari root repositori:

```sh
node SIPEG-KELAPA/tests/smoke.cjs
node --check < SIPEG-KELAPA/Code.gs
node --check < SIPEG-KELAPA/setup.gs
npm install --prefix SIPEG-KELAPA/tests
npm test --prefix SIPEG-KELAPA/tests
```

Pengujian lokal menggunakan stub dan DOM tiruan, **bukan** layanan Google. Pengujian Chromium opsional untuk PDF dapat dijalankan dengan `PDF_BROWSER_PATH=/path/ke/chromium npm run test:pdf-browser --prefix SIPEG-KELAPA/tests`; ini menggunakan bridge tiruan, bukan deployment Apps Script. Uji integrasi 20 poin pada prompt, terutama isolasi dokumen antarpegawai, upload/preview/download, trigger dan backup, **belum dijalankan pada layanan Google**. Jangan menyatakan sistem siap produksi sebelum seluruh persyaratan dan pengujian tersebut terpenuhi.
