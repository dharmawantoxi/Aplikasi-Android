# NovelTranslate

Aplikasi Android untuk menerjemahkan bab novel secara online dengan model Google Gemini 3.8 Flash. Terjemahan memakai instruksi penerjemah sastra agar hasil lebih alami, sambil menjaga makna, suara tokoh, dan pemisah paragraf. Tempel teks, pilih menu Bagikan dari aplikasi novel, atau buka TXT; lalu salin, bagikan, atau simpan terjemahan sebagai TXT.

## Fitur

- Splash screen memakai logo DharmawanToxi yang sama dengan ToxiFlow, ditambah nama dan versi NovelTranslate, progres animasi, serta transisi ke layar utama.
- Ikon launcher NovelTranslate memadukan buku terbuka dengan simbol percakapan dan panah terjemahan, tersedia dalam format adaptive, round, dan monochrome. File sumber desainnya ada di `branding/`.
- Pilihan 12 bahasa: Bahasa Indonesia, English, Jepang, Mandarin sederhana, Korea, Spanyol, Prancis, Jerman, Portugis, Rusia, Thai, dan Vietnam.
- Membuka naskah `.txt` lewat pemilih dokumen Android; menerima teks melalui menu **Bagikan** dari aplikasi novel atau menu tindakan setelah teks dipilih, dan juga mendukung tempel manual. Jika aplikasi asal mendukung tindakan teks, tombol **Ganti teks** dapat mengirim hasil kembali ke teks terpilih.
- Mengenali tautan HTTPS halaman novel yang ditempel/dibagikan. Tombol berubah menjadi **Ambil isi dari link**; aplikasi mencoba mengambil teks bab dari halaman publik agar pengguna bisa memeriksanya sebelum terjemahan.
- Membaca teks screenshot dengan OCR di perangkat. Gambar dapat dipilih dari penyimpanan atau dibagikan dari galeri/aplikasi lain; hasil OCR ditambahkan ke naskah supaya bisa diperiksa dan diedit sebelum diterjemahkan. OCR memilih model Latin (termasuk Inggris dan Indonesia), Jepang, Mandarin, atau Korea sesuai bahasa sumber.
- Bab diterjemahkan dalam satu permintaan untuk mempertahankan konteks lintas paragraf; instruksi AI meminta baris kosong dan format dialog tetap dijaga.
- Menampilkan hitungan karakter, status proses, hasil yang dapat dipilih, serta tindakan salin, bagikan, dan simpan TXT.
- Terjemahan online menggunakan Google Gemini; instruksi diarahkan untuk membuat prosa sastra yang alami tanpa meringkas atau menambah isi. Satu bab penuh dikirim dalam satu permintaan agar model mendapat konteks bab.
- API key dimasukkan langsung di aplikasi, disimpan terenkripsi menggunakan AES-GCM dan Android Keystore, serta dikirim ke layanan melalui header HTTPS (bukan ditaruh di URL). Key tidak perlu dibagikan lewat chat.
- Batas satu bab: 80.000 karakter. Untuk novel penuh, terjemahkan dan simpan per bab.

## Menjalankan

1. Buka folder `NovelTranslate` sebagai project di Android Studio.
2. Gunakan JDK 17–23 (Android Studio menyertakan JBR) dan Android SDK Platform 36; Gradle akan mengunduh plugin dan dependensi ketika project disinkronkan.
3. Jalankan aplikasi pada perangkat Android 7.0 (API 24) atau lebih baru.

Dari terminal:

```bash
./gradlew assembleDebug
```

APK debug berada di `app/build/outputs/apk/debug/app-debug.apk`.

### Build sekali klik di Windows

Klik dua kali `build.bat` dari File Explorer. Script akan mencari Java 17–23 (termasuk JDK bawaan Android Studio), mendeteksi Android SDK, menjalankan Gradle, lalu menyalin APK ke `build-output/NovelTranslate-debug.apk` dan membuka folder hasilnya. Build pertama memerlukan internet untuk mengunduh Gradle dan dependensi.

Sebelum menjalankan, pasang Android Studio atau JDK 17–23 serta **Android SDK Platform 36**. Jika SDK tidak ditemukan, buka Android Studio → **SDK Manager** → pasang **Android 16.0 / API 36**, lalu jalankan `build.bat` lagi. APK yang dibuat adalah APK debug untuk pengujian/manual install, bukan build release Play Store.

## Penggunaan

1. Ketuk badge **Atur AI Online**, buka Google AI Studio dari tautan di dialog, buat API key Gemini, lalu salin key tersebut.
2. Tempel key ke dialog NovelTranslate dan pilih **Simpan API key**. Key dienkripsi pada perangkat; key tidak termasuk dalam source code.
3. Dari aplikasi novel, pilih teks lalu gunakan **Bagikan** atau tindakan **NovelTranslate** jika tersedia. Jika tidak ada, salin teks lalu tempel manual. Jika teks tidak bisa disalin, simpan/bagikan screenshot, pilih bahasa sumber terlebih dahulu, lalu tekan **OCR gambar**. Periksa hasil OCR, kemudian tekan **Terjemahkan bab**.
4. Periksa hasilnya. Salin, bagikan, simpan sebagai TXT, atau gunakan **Ganti teks** untuk mengembalikan hasil ke aplikasi asal bila aplikasi itu mendukung tindakan teks Android.

## Catatan

- Perlu koneksi internet dan API key Google Gemini yang dibuat di Google AI Studio. Kuota dan/atau biaya mengikuti kebijakan akun serta layanan Google; periksa ketentuan terbaru sebelum memakai.
- Untuk tautan, NovelTranslate mengunduh halaman HTTPS dari situs yang Anda berikan dan mengekstrak teks secara lokal. Isi naskah hasil OCR/tautan dan pilihan bahasa dikirim ke Google hanya saat Anda menekan **Terjemahkan bab**. Gambar screenshot diproses di perangkat dan tidak diunggah ke Gemini. Jangan kirim teks yang tidak ingin dibagikan ke layanan online. Key disimpan lokal dengan Android Keystore, tetapi tidak ada penyimpanan aplikasi yang dapat melindungi key dari perangkat yang sudah dikompromikan.
- Terjemahan AI dapat tetap salah memahami idiom, nama tokoh, atau nuansa. Selalu sunting dan periksa hasil sebelum dipublikasikan.
- Pengambilan tautan hanya untuk halaman HTTPS yang isinya dapat diakses publik. Situs yang perlu login, memakai JavaScript berat, atau memblokir pengunduhan otomatis mungkin gagal; buka halaman di browser lalu salin teks atau gunakan OCR screenshot. Jika teks di aplikasi asal tidak dapat dipilih/disalin dan screenshot diblokir, Android tidak mengizinkan aplikasi ini membaca isi privat aplikasi lain secara langsung.
- Batas bab: 80.000 karakter. Aplikasi mengirim satu bab dalam satu permintaan agar konteks cerita tidak terputus; jika hasil terlalu panjang, bagi bab menjadi bagian yang lebih kecil.
- OCR mengenali teks cetak pada screenshot, bukan tulisan tangan. Hasil dapat keliru akibat resolusi rendah, font dekoratif, efek layar, atau teks terpotong. Periksa hasil OCR sebelum mengirim terjemahan. PDF/EPUB belum tersedia.
- Penyimpanan otomatis/cloud dan riwayat terjemahan belum tersedia. Simpan hasil penting ke lokasi yang Anda pilih.
