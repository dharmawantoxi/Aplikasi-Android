# Takhta di Atas Tulang Belulang — arsip kerja

> **PERINTAH UTAMA: BACA SELURUH `Pedoman.md` TERLEBIH DAHULU.**
>
> Sebelum melakukan pekerjaan apa pun pada novel—merencanakan, menulis, melanjutkan, merevisi, mengaudit, menerjemahkan, atau mengubah berkas—buka repositori pada branch kerja dan baca `Novel/Pedoman.md` dari awal sampai akhir. Jangan mengandalkan README, ringkasan, potongan aturan, ingatan, atau riwayat percakapan. Seluruh isi `Pedoman.md`, termasuk visi cerita dan arahan penulis yang telah dimasukkan ke dalamnya, adalah acuan utama tentang bagaimana novel harus dibangun.
>
> Setelah Pedoman dibaca utuh, baca `PraKirim.md` dan semua dokumen serta naskah lain yang diwajibkan atau relevan. README ini hanya petunjuk navigasi dan prosedur; tidak menggantikan, membatasi, atau mengesampingkan Pedoman.

> **GERBANG SEBELUM MENYERAHKAN BAB — tidak boleh dilewati.** Perintah dalam bentuk kalimat di atas sudah ada, dan tetap bisa dilewati tanpa jejak. Gerbang mekanis yang dulu dipakai (`tools/periksa.py`) **dihapus atas perintah editor pada 24 Desember 2026**, karena alat itu menggantikan bacaan dan bahkan memaksa kata yang janggal (“papan tempat tidur”) supaya lolos pemeriksaannya. Gerbangnya sekarang kembali ke yang diperintahkan `Pedoman.md`:
>
> 1. **Sebelum menulis**, isi `Novel/Temuan-NNN.md` dari butir-butir `PraKirim.md`. Selama masih ada kotak kosong atau baris hasil yang masih titik-titik, berkas itu menunjukkan pekerjaannya belum selesai.
> 2. **Sesudah menulis**, jalankan **uji “enak dibaca”** (`:110`) dan **uji terjemahan balik** (`:79`) dengan membaca seluruh bab kalimat demi kalimat, bukan dengan skrip. `:131` melarang pemeriksaan mekanis menggantikan uji ini.
> 3. **Tulis di `Novel/Temuan-NNN.md` kalimat-kalimat yang gagal di uji itu beserta penggantinya.** Daftar kosong hampir selalu berarti ujinya belum dijalankan.
> 4. **Buktikan Pedoman dibaca.** Berkas daftar temuan wajib memuat bagian **Rujukan Pedoman** dengan paling sedikit delapan baris berbentuk `- :NNN “kutipan”`: nomor baris di `Novel/Pedoman.md` dan kutipan harfiah dari baris itu.

Tabel pengukuran Pedoman (bukan aturan) ada di [Pedoman-Lampiran.md](Pedoman-Lampiran.md).

## Peraturan kerja — menulis, mengoreksi, meninjau

**Aturan nol: repositori adalah satu-satunya sumber kebenaran.** Ingatan agen, ringkasan percakapan, dan kebiasaan dari giliran sebelumnya **bukan** acuan. Setiap kali mulai bekerja — menulis bab baru, mengoreksi naskah, menjawab pertanyaan editor, atau mengubah berkas apa pun — buka branch kerja, lalu baca berkasnya dari repo. Bila ingatan berbeda dengan isi berkas, **berkas yang menang**. Bila berkas tidak mengatur sesuatu, jangan mengarang aturan di tengah pekerjaan; catat pertanyaannya dan tanyakan kepada editor.

**Berkas mana yang wajib dibaca untuk pekerjaan apa**

| Pekerjaan | Wajib dibaca lebih dulu | Bagian `Pedoman.md` yang mengikat |
|---|---|---|
| Menulis bab baru | `Pedoman.md` utuh, `PraKirim.md` (Gerbang A–F dan daftar periksa A–H), `Rancangan.md`, `Kekuatan.md`, `Kesinambungan.md`, `CharacterBible.md`, `Teknik.md`, `Pertarungan.md`, `Progres.md`, bab canon terakhir | “Register prosa cerita silat Indonesia”, “Bangun kalimat mengikuti artikel koran”, “Kosakata: kata mana yang lebih bagus”, “Fantasy wajib kelihatan”, “Istilah tenaga”, “Peta suara tokoh” |
| Mengoreksi naskah | `Pedoman.md` utuh, `PraKirim.md`, `Progres.md` (bagian pekerjaan terakhir), naskah yang dikoreksi | “Uji terjemahan balik”, “Uji enak dibaca”, “Pemeriksaan wajib setiap bab dan revisi”, “Audit kontradiksi dan kesinambungan” |
| Menjawab pertanyaan editor | `Pedoman.md` bagian yang bersangkutan, naskah yang ditanyakan, `Kekuatan.md` bila menyangkut tenaga | Bagian yang sedang ditanyakan, apa adanya |
| Menerjemahkan | `webnovel/README.md`, `webnovel/Glossary.md`, `Pedoman.md` | “Pembagian bab terjemahan untuk platform WebNovel” |
| Mengubah aturan | `Pedoman.md`, `PraKirim.md`, `Progres.md` | seluruh bagian yang bersangkutan |

**Prosedur menulis bab baru**

1. `git fetch` branch kerja, lalu baca `Pedoman.md` dari awal sampai akhir. Ringkasan dan ingatan tidak dipakai.
2. Baca `PraKirim.md` Gerbang A–F dan daftar periksa A–H.
3. Baca `Rancangan.md`, `Kekuatan.md`, `Kesinambungan.md`, `CharacterBible.md`, `Teknik.md`, `Pertarungan.md` untuk fakta yang mengikat.
4. Baca bab canon terakhir dari `Novel/` supaya keadaan tokoh, luka, dan benda bersambung.
5. Tetapkan fungsi adegan lebih dulu, dialog belakangan (Gerbang B).
6. Tulis satu bab penuh, simpan di `Draft/NNN.md`, minimal 2.500 kata isi cerita.
7. Jalankan seluruh pemeriksaan `PraKirim.md` dan ukur hasilnya dengan skrip, bukan dengan perasaan: jumlah kata, petik, konjungsi awal kalimat, panjang kalimat, kalimat dengan dua “, dan”, kata kerja pukulan.
8. Tulis hasilnya di `Progres.md` pada giliran yang sama. Pekerjaan yang tidak tercatat dianggap belum dikerjakan.

**Prosedur mengoreksi naskah**

1. Baca `Pedoman.md` dan `PraKirim.md` lebih dulu; jangan mengandalkan daftar kesalahan yang diingat dari giliran sebelumnya.
2. Cari cacatnya sendiri. Editor tidak bertugas menemukan cacat; tugasnya menilai hasil. Jangan menunggu perintah untuk memeriksa.
3. Periksa berlapis: pilihan kata, bangun kalimat, register cersil, terjemahan balik, kesinambungan luka dan benda, lalu kaidah EYD.
4. Perbaiki hanya yang terbukti cacat, dan sebutkan alasannya. Jangan mengubah kalimat yang sudah diputuskan editor.
5. Periksa ulang sesudah memperbaiki; perbaikan bisa menimbulkan cacat baru.
6. Hitung ulang seluruh angka dan tulis di `Progres.md`.
7. Jangan menyentuh `Novel/001.md`–`Novel/003.md` atau `webnovel/` tanpa ACC atau perintah editor.

**Prosedur melapor kepada editor**

1. Beri tautan yang bisa diklik: berkas di GitHub pada branch kerja, dan bila perlu berkas pembanding.
2. Sebut jumlah kata isi cerita, jumlah baris, jumlah pemisah `***`, keseimbangan petik, dan status ACC atau belum.
3. Sebutkan cacat yang ditemukan **beserta yang belum diperbaiki**, tanpa membesarkan jumlah temuan.
4. Jangan membela kalimat yang editor rasa janggal. Perbaiki.

**Larangan yang berlaku setiap giliran**

- Mengandalkan ingatan agen, ringkasan percakapan, atau berkas di luar repo sebagai acuan aturan.
- Menulis dari daftar kata terlarang saja lalu menyatakan lulus; kelulusan harus datang dari pemeriksaan berlapis.
- Memindahkan draf ke `Novel/` sebelum ACC.
- Mengubah naskah yang sudah ACC tanpa perintah editor.
- Menyebut atau membocorkan isi yang belum terbit kepada pembaca.
- Menutup pekerjaan dengan pertanyaan “mana yang salah”; pemeriksaan adalah tugas penulis.

## Status proyek

Penulisan ulang telah dimulai. **5 dari 3.000 bab telah mendapat ACC penuh dan menjadi canon.** Bab 1–3 di-ACC pada 24 Desember 2026 sesudah ditulis ulang dalam register cerita silat; **Bab 4 di-ACC pada 24 Desember 2026** sesudah tiga putaran perbaikan kalimat.

> **Naskah Bab 1–3 diperbaiki lalu di-ACC ulang — 24 Desember 2026.** Editor menetapkan dua hal: “kalau salah harus diperbaiki walaupun sudah acc” dan “terkait cek apakah kalimat yang ditulis enak dibaca, saya sangat setuju dengan pemeriksaan ini.” Atas perintah itu, seluruh kalimat Bab 1, Bab 2, dan Bab 3 dibaca ulang satu per satu dan **84 kalimat diperbaiki** karena janggal, ambigu, atau tidak pernah dipakai dalam bahasa Indonesia sehari-hari. Naskah resmi `Novel/001.md`–`003.md` ikut berubah, ACC ketiganya gugur, lalu **dikonfirmasi kembali oleh editor dengan perintah “acc bab 1-3” pada hari yang sama.** Rinciannya di [Progres.md](Progres.md).

> **Audit Bab 1 dan perbaikan menyeluruh — 24 Desember 2026.** Setelah membaca `Pedoman.md` dan memeriksa Bab 1, [Temuan-001.md](Temuan-001.md) mencatat 11 pelanggaran aturan dan 8 temuan uji baca. Editor menjawab **“perbaiki semua”**, jadi larangan mengubah naskah ACC gugur untuk bab ini. Kesembilan belas butir dikerjakan: panjang 9.244 → **6.974** kata, porsi persilatan 41,6 % → **66,3 %**, kata terlarang bersih, kronologi matahari terbit disatukan menjadi tiga penanda yang berurutan, nama ayah dan nama tokoh muncul sejak pertama disebut, dan lima nama yang tadinya berhambur di tengah bab dirapikan. Rincian per butir ada di [Temuan-001.md](Temuan-001.md) bagian 7; angkanya di [Progres.md](Progres.md).

> **Pemberian nama dan konfirmasi ulang ACC — 24 Desember 2026.** Atas pertanyaan editor (“kenapa tidak diberi nama saja?”), tokoh yang selama ini disebut “anak perempuan kecil”, “tiga anak lain”, “perempuan itu”, dan sebutan sejenisnya **diberi nama**, dan nama itu dipakai surut sampai Bab 1. Lin Mei, Lin Song, Lin Rui, Lin Jing, Wei Ning, dan Xu Feng kini bernama di `Novel/001.md`–`003.md`; Ma Yao hanya ada di draf Bab 4. Editor kemudian memberi perintah **“acc bab 1-3”**, sehingga **ketiga naskah beserta perubahan nama itu kembali berstatus ACC penuh pada 24 Desember 2026**. Rinciannya di [Progres.md](Progres.md). Lin Tian berusia tujuh tahun pada malam kehancuran keluarga Lin dan masih berusia tujuh tahun pada akhir Bab 3.

| Bab | Judul | Status | Naskah canon | Salinan sumber yang disetujui | Kata isi cerita |
|---:|---|---|---|---|---:|
| 1 | Malam Ketika Pedang Padam | **ACC penuh, 24 Desember 2026** — termasuk atas naskah yang ditulis ulang dalam register cerita silat dan disusun mengikuti bangun kalimat artikel koran | [Novel/001.md](001.md) (6.974) | [Draft/001.md](../Draft/001.md) (6.974) | **6.974** |
| 2 | Jejak yang Belum Padam | **ACC penuh, 24 Desember 2026** — termasuk atas naskah yang ditulis ulang dalam register cerita silat, bangun kalimat artikel koran, dan kosakata cersil | [Novel/002.md](002.md) (6.312) | [Draft/002.md](../Draft/002.md) (6.312) | **6.312** |
| 3 | Gerbang di Ujung Aliran | **ACC penuh, 24 Desember 2026** — termasuk atas naskah yang ditulis ulang dalam register cerita silat, bangun kalimat artikel koran, dan kosakata cersil | [Novel/003.md](003.md) (5.830) | [Draft/003.md](../Draft/003.md) (5.830) | **5.830** |
| 4 | Keping yang Tidak Bertuan | **ACC penuh, 24 Desember 2026** — atas naskah yang ditulis ulang dalam register cerita silat, disusun mengikuti bangun kalimat artikel koran, dan memakai kosakata cersil | [Novel/004.md](004.md) (3.544) | [Draft/004.md](../Draft/004.md) (3.544) | **3.544** |

Jumlah kata dihitung berdasarkan pemisahan spasi, tanpa judul, pemisah adegan, atau penanda kutipan. Sejak 24 Desember 2026 setiap bab baru minimal **2.500 kata isi cerita** (target biasa 2.500–4.000); Bab 1–3 ditulis ketika batasnya 5.000 kata dan tetap berlaku apa adanya. Ringkasan dan catatan kesinambungan tiap bab ada di [Progres.md](Progres.md) dan [Kesinambungan.md](Kesinambungan.md).

**Revisi Bab 1 sesudah audit — 24 Desember 2026.** Sesudah [Temuan-001.md](Temuan-001.md) diserahkan, editor memerintahkan **“perbaiki semua”**. Seluruh 19 temuan dikerjakan langsung di naskah canon: bab dipangkas dari **9.244 menjadi 6.974 kata isi cerita** (560 baris, 275 paragraf, 9 pemisah `***`, petik melengkung 177 berimbang), porsi persilatan naik dari 41,6 % menjadi **66,3 %** menurut cara hitung `Pedoman.md:445` (43,9 % hitungan ketat), kata terlarang bersih (“bukan main”, “dilakukan”, “terjadi”, “melakukan”, “pengumuman” 0), “menghantam” tepat 8 kali, “dia” 0 kali, dan kronologi matahari disatukan menjadi satu urutan: langit mulai terang → matahari mulai naik → matahari sudah tinggi. Lima nama yang tadinya berkerudung kini muncul saat pertama kali tokohnya disebut. [Draft/001.md](../Draft/001.md) disalin ulang dari naskah canon, sehingga keduanya tetap identik. Rincian sebelum–sesudah ada di [Temuan-001.md](Temuan-001.md) bagian 7.

**Bab 5 sudah ACC:** [Novel/005.md](005.md) — **Peluit di Tengah Malam**, **3.042 kata isi cerita**. Ditulis 24 Desember 2026 atas perintah editor “tulis bab 5”, diperiksa dengan formulir A–H 82 butir, lalu di-ACC pada hari yang sama. Isi ringkasnya ada di [Kesinambungan.md](Kesinambungan.md) bagian “Bab 5”.

**Bab 4 sudah ACC:** [Novel/004.md](004.md) — **Keping yang Tidak Bertuan**, **3.544 kata isi cerita**. Ditulis 24 Desember 2026 atas perintah editor “tulis bab 4”, lalu diperbaiki atas perintah “PERBAIKI BAB 4” dalam tiga putaran: pemecahan kalimat panjang, penambahan kata kerja cersil, penghapusan ungkapan “bukan main” atas perintah editor, dan penyusunan ulang kalimat. Naskah resminya identik byte demi byte dengan [Draft/004.md](../Draft/004.md). Bab 1–3 sudah ACC penuh pada 24 Desember 2026, dan ACC itu dikonfirmasi ulang oleh editor setelah penulisan nama teknik diberi tanda petik dan kata “jurus” diganti menjadi “teknik”, sehingga teks naskah resmi yang berlaku sekarang sudah disetujui seluruhnya. Naskah resminya sudah diganti dengan naskah revisi, jadi `Novel/001.md`–`003.md` kini identik dengan `Draft/001.md`–`003.md`. **Bab 5 sudah ditulis sebagai draf:** [Draft/005.md](../Draft/005.md) — **Peluit di Tengah Malam**, **2.959 kata isi cerita**, 179 baris, 2 pemisah `***`, petik melengkung 53 berimbang. **Belum ACC dan belum menjadi canon**; belum ada `Novel/005.md`. **Bab 6 belum ditulis.** **Terjemahan Inggris untuk Bab 1–3 sengaja belum dikerjakan:** editor memerintahkan agar terjemahan menunggu perintahnya, sehingga butir 4 “Setelah bab mendapat ACC” ditunda sampai ada perintah itu. Riwayat revisi Bab 1–3: atas permintaan penulis pada 24 Desember 2026 (“perbaiki semua bab berdasarkan temuan, dan jadikan pemeriksaan wajib”), temuan audit Bab 1–3 diperbaiki dalam `Draft/001.md`, `Draft/002.md`, dan `Draft/003.md`, lalu diperiksa ulang menyeluruh dari awal sampai akhir; pilihan katanya kemudian diperbaiki dua kali atas koreksi editor (kalimat terpotong, kalimat yang harus ditebak maksudnya, dan kosakata yang tidak dipakai dalam bahasa sehari-hari, misalnya “serambi” menjadi “teras”); 71 perbaikan kalimat diterapkan pada 64 paragraf dan keputusan yang tersisa ditetapkan penulis naskah atas pelimpahan editor, selalu dengan dasar `Pedoman.md`. Pemeriksaan itu kini wajib untuk setiap bab baru dan setiap revisi: seluruh butir [PraKirim.md](PraKirim.md), termasuk “Daftar periksa wajib tiap bab (A–H)” dan blok I “Kaidah bahasa Indonesia”. Jumlah kata isi cerita naskah canon: Bab 1 6.974, Bab 2 6.312, Bab 3 5.830; rinciannya di [Progres.md](Progres.md).

**Edisi Inggris:** belum ada bab yang terbit. Bab 1, Bab 2, dan Bab 3 sudah berstatus ACC dan siap diterjemahkan, tetapi penerjemahannya **ditunda atas perintah editor** (“untuk terjemahan tunggu perintah saya”, 24 Desember 2026). Jangan menerjemahkan sebelum ada perintah itu; lihat [webnovel/](../webnovel/README.md).

## Isi folder

### Dokumen acuan di `Novel/`

| Berkas | Fungsi |
|---|---|
| [Pedoman.md](Pedoman.md) | Visi cerita dan aturan utama; wajib dibaca pertama. |
| [PraKirim.md](PraKirim.md) | Prosedur wajib (Gerbang A–F dan daftar audit) sebelum menyerahkan bab atau revisi. |
| [Progres.md](Progres.md) | Status penulisan dan ACC, ringkasan canon, catatan editorial. |
| [Kesinambungan.md](Kesinambungan.md) | Catatan canon setelah bab disetujui. |
| [CharacterBible.md](CharacterBible.md) | Profil karakter berdasarkan naskah yang berlaku. |
| [Rancangan.md](Rancangan.md) | Bank gagasan dan spoiler jangka panjang, bukan canon otomatis. |
| [Teknik.md](Teknik.md) | Daftar teknik dan aliran beserta pemilik, cara kerja, dan status canonnya. |
| [Pertarungan.md](Pertarungan.md) | Kartu sembilan baris untuk setiap pertarungan dan tanda pembeda antarpertarungan; wajib diisi sebelum bab bertarung ditulis. |
| [Kekuatan.md](Kekuatan.md) | Sistem tenaga dalam: tingkat, nadi, biaya, wujud fantasy tiap teknik, dan aturan penulisan pertarungan. |

### Naskah canon

- [Novel/001.md](001.md) — Bab 1, canon.
- [Novel/002.md](002.md) — Bab 2, canon.
- [Novel/003.md](003.md) — Bab 3, canon.
- [Novel/004.md](004.md) — Bab 4, canon.

### Folder lain

- `Draft/` — draf yang belum ACC dan salinan sumber bab yang sudah disetujui. Saat ini `Draft/001.md`, `Draft/002.md`, dan `Draft/003.md` adalah **salinan sumber yang identik dengan naskah canon** `Novel/001.md`–`003.md` sejak ACC 24 Desember 2026, sedangkan `Draft/004.md` kini **salinan sumber yang identik dengan `Novel/004.md`** sejak ACC 24 Desember 2026. Draf baru disimpan di sini sebagai `Draft/NNN.md`.
- [webnovel/](../webnovel/README.md) — edisi Inggris *Throne of Bones*: [panduan](../webnovel/README.md), [progres terjemahan](../webnovel/Progress.md), dan [glosarium](../webnovel/Glossary.md). Hanya berkas bernomor `webnovel/NNN.md` yang merupakan naskah bab Inggris.
- [AGENTS.md](../AGENTS.md) — instruksi singkat agen untuk pekerjaan di `Novel/`, `Draft/`, dan `webnovel/`.

## Instruksi melanjutkan proyek

Prosedur lengkapnya ada di bagian **“Peraturan kerja — menulis, mengoreksi, meninjau”** di atas; ringkasannya di sini. Untuk setiap pekerjaan, baca seluruh Pedoman terlebih dahulu, lalu PraKirim dan dokumen acuan terkait. Lanjutkan dari naskah canon dan draf aktif yang belum dibatalkan. Jangan menentukan versi aktif dari nomor berkas tertinggi. Jangan membaca atau menggunakan draf lama yang telah dibatalkan. Tulis satu bab penuh per giliran (minimal 2.500 kata isi cerita), simpan draf di `Draft/`, lakukan audit menyeluruh, lalu serahkan tautan, jumlah kata, dan status. Jangan memindahkan draf ke `Novel/` sebelum ACC. Setelah ACC, pindahkan naskah yang disetujui tanpa mengubah prosa dan perbarui catatan serta terjemahan sesuai Pedoman.

## Setelah bab mendapat ACC

1. Salin naskah yang disetujui ke `Novel/NNN.md` tanpa mengubah prosa; pertahankan pemisah adegan, tanpa label bagian atau catatan editorial. Salinan sumbernya tetap di `Draft/NNN.md`. Pengecualian yang dahulu berlaku untuk Bab 1–3 sudah selesai: pada ACC 24 Desember 2026 naskah resmi `Novel/001.md`–`003.md` diganti dengan naskah revisi, sehingga kini identik dengan `Draft/001.md`–`003.md`. Naskah ACC yang lama masih utuh di riwayat Git (commit `41e3e2d`).
2. Perbarui `Progres.md`, `Kesinambungan.md`, `CharacterBible.md`, `Teknik.md`, dan `Pertarungan.md` sesuai fakta baru. Perbarui tabel status di README ini.
3. Jika nama, gelar, atau aturan berubah, perbarui `Pedoman.md` dan `webnovel/Glossary.md`.
4. Dalam giliran yang sama, terjemahkan bab ACC ke `webnovel/` sesuai [panduan terjemahan](../webnovel/README.md) — **kecuali bila editor menunda atau memerintahkan lain; untuk Bab 1–3 editor menundanya pada 24 Desember 2026**: pecah pada akhir adegan alami bila bab jauh lebih panjang daripada target, target 2.300–2.700 kata isi cerita per bab Inggris, dan terjemahkan seluruh sumber tepat satu kali. Perbarui `webnovel/Progress.md` dan `webnovel/Glossary.md`.
5. Naskah resmi, progres ACC, dan edisi Inggris tidak diubah karena revisi draf; ketiganya hanya berubah setelah editor memberi ACC. Jangan membocorkan isi kepada pembaca.

## Urutan acuan

1. [Pedoman](Pedoman.md)
2. [PraKirim](PraKirim.md) — pemeriksaan wajib untuk setiap bab baru dan setiap revisi
3. [Progres](Progres.md)
4. [Kesinambungan](Kesinambungan.md)
5. [Character Bible](CharacterBible.md)
6. [Teknik](Teknik.md)
7. [Kekuatan](Kekuatan.md)
8. [Rancangan](Rancangan.md)

## Status naskah

- Bab 1: ACC penuh / canon di [Novel/001.md](001.md) — **6.974 kata isi cerita**, 560 baris, 275 paragraf, 1 judul, 9 pemisah `***`, petik melengkung 177 berimbang. Naskah resmi identik dengan [Draft/001.md](../Draft/001.md).
- Bab 2: ACC penuh / canon di [Novel/002.md](002.md) — **6.312 kata isi cerita**, 447 baris, 1 judul, 5 pemisah `***`, petik melengkung 68 berimbang. Naskah resmi identik dengan [Draft/002.md](../Draft/002.md). ACC yang lama (naskah 6.007 kata) tetap ada di riwayat Git.
- Bab 3: ACC penuh / canon di [Novel/003.md](003.md) — **5.830 kata isi cerita**, 473 baris, 1 judul, 3 pemisah `***`, petik melengkung 109 berimbang. Naskah resmi identik dengan [Draft/003.md](../Draft/003.md). ACC yang lama (naskah 5.907 kata) tetap ada di riwayat Git.
- Naskah resmi Bab 1–3 sejak ACC 24 Desember 2026 identik dengan salinan sumbernya di [Draft/001.md](../Draft/001.md), [Draft/002.md](../Draft/002.md), dan [Draft/003.md](../Draft/003.md).
- Pemeriksaan wajib: setiap bab baru dan setiap revisi wajib melewati seluruh daftar periksa di [PraKirim.md](PraKirim.md), termasuk “Daftar periksa wajib tiap bab (A–H)” di akhir dokumen.
- Bab 4: ACC penuh / canon di [Novel/004.md](004.md) — **3.544 kata isi cerita**, 285 baris, 1 judul, 4 pemisah `***`, petik melengkung 100 berimbang. Naskah resmi identik dengan [Draft/004.md](../Draft/004.md).
- Bab 5: ACC penuh / canon di [Novel/005.md](005.md) — **3.042 kata isi cerita**, 88 paragraf, 1 judul, 2 pemisah `***`, petik melengkung 55 berimbang. Naskah resmi identik byte demi byte dengan [Draft/005.md](../Draft/005.md). Daftar temuan A–H bab ini ada di [Temuan-005.md](Temuan-005.md), gerbangnya LOLOS.
- Bab 6 dan seterusnya: belum ditulis.
- Terjemahan Inggris: **Bab 1–5 ditunda seluruhnya** atas perintah editor (“untuk terjemahan tunggu perintah saya”); `webnovel/` tidak disentuh sampai ada perintah baru.
- Bab 6: draf aktif di [Draft/006.md](../Draft/006.md) — **2.902 kata isi cerita**, 84 paragraf, 1 judul, 2 pemisah `***`, petik melengkung 86 berimbang — **belum ACC**; belum ada naskah canon untuk Bab 6.

## Prosedur editorial (dipindahkan dari Pedoman)

Dipindahkan dari `Pedoman.md` pada 24 Desember 2026, karena Pedoman menetapkan isi aturan sedangkan README menetapkan urutan kerja.

### Proses editorial yang disepakati
Penulis adalah editor utama. Simpan satu bab lengkap yang sudah diperiksa di Draft/ dalam repo. Untuk bab yang sudah ACC, revisi draf disimpan sebagai `Draft/NNN.md` dan tidak mengubah `Novel/NNN.md`, progres ACC, atau `webnovel/` sampai editor memberi ACC baru. Kirim hanya tautan dan status singkat di chat. Setelah ACC penuh, pindahkan ke Novel/ narasi yang disetujui tanpa mengubah kalimat, hilangkan label bagian dan catatan editorial, pertahankan pemisah adegan. Perbarui progres dan hitung kata. Tidak ada batas atas kaku. Naskah ACC menjadi acuan fakta dan kesinambungan, bukan gaya. Bila ketetapan lama bertentangan dengan naskah ACC, tandai untuk editor, jangan mengubah naskah diam-diam.

### Pemeriksaan wajib setiap bab dan revisi
Ikuti [PraKirim.md](PraKirim.md) secara otomatis dari perencanaan sampai verifikasi. Kerjakan satu bab penuh per giliran. **Pemeriksaan dalam PraKirim.md wajib untuk setiap bab baru dan setiap revisi, tanpa menunggu diminta.** Sejak 24 Desember 2026 daftar periksa yang harus dikerjakan seluruhnya sebelum menyerahkan ada di PraKirim.md bagian “Daftar periksa wajib tiap bab (A–H)” (sambungan antarbab; waktu, medan, dan sebab-akibat; tokoh, tubuh, dan inventaris; sudut pandang dan pengetahuan; dialog; genre dan persilatan; pemeriksaan mekanis; lintas bab dan berkas acuan). Hasil setiap butir dicatat dalam daftar temuan internal. Daftar itu berlaku juga untuk menilai bab yang sudah ACC bila editor meminta audit; audit saja tidak mengubah naskah resmi. Sebelum ada bab yang disetujui, jangan menyebut draf sebagai canon. Untuk awal penulisan, mulai dari Bab 1 berdasarkan Pedoman dan keputusan penulis yang masih berlaku. Untuk kelanjutan berurutan, gunakan hanya naskah canon dan draf aktif yang secara eksplisit masih berlaku; jangan mengambil fakta dari naskah yang telah dibatalkan. Setelah perubahan, periksa seluruh bagian yang terdampak dan verifikasi berkas remote.
