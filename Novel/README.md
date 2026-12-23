# Takhta di Atas Tulang Belulang — arsip kerja

> **PERINTAH UTAMA UNTUK SETIAP SESI: BACA SELURUH `Pedoman.md` TERLEBIH DAHULU.**
>
> Sebelum melakukan pekerjaan apa pun pada novel—merencanakan, menulis, melanjutkan, merevisi, mengaudit, menerjemahkan, atau mengubah berkas—buka repositori pada branch kerja dan baca `Novel/Pedoman.md` dari awal sampai akhir. Jangan hanya membaca README, ringkasan, potongan aturan, atau mengandalkan ingatan. Seluruh isi `Pedoman.md`, termasuk rancangan cerita dan arahan yang pernah diberikan penulis (termasuk isi `Pasted markdown.md` yang telah dimasukkan ke dalam Pedoman), adalah acuan utama tentang bagaimana novel ini harus dibangun.
>
> Setelah membaca Pedoman.md secara utuh, baca PraKirim.md dan semua dokumen serta naskah lain yang diwajibkan atau relevan untuk pekerjaan tersebut. README ini hanya petunjuk navigasi dan prosedur; README **tidak menggantikan, membatasi, atau mengesampingkan Pedoman.md**. Jika README, ringkasan, ingatan, atau draf tampak berbeda dari Pedoman, kembali periksa Pedoman dan ikuti ketetapan penulis di sana. Jangan mulai menulis atau mengedit sebelum kewajiban membaca ini dipenuhi.

## Instruksi melanjutkan proyek

**Untuk melanjutkan tanpa riwayat chat**, berikan instruksi ini di sesi baru yang memiliki akses ke repo:

```text
Lanjutkan proyek novel Takhta di Atas Tulang Belulang.

LANGKAH PERTAMA WAJIB: buka dan baca SELURUH Novel/Pedoman.md dari awal sampai akhir. Pedoman.md adalah acuan utama visi cerita dan seluruh keputusan penulis, termasuk isi Pasted markdown.md yang telah dimasukkan ke dalamnya. Jangan mulai bekerja hanya berdasarkan README atau ringkasan.

Setelah itu baca PraKirim.md, Kesinambungan.md, Rancangan.md, Progres.md, CharacterBible.md, dokumen terkait, dan seluruh Draft terdahulu yang relevan. Audit rangkaian cerita secara menyeluruh sebelum menulis atau merevisi.

Ikuti semua ketetapan penulis. Jangan mengubah canon tanpa persetujuan saya. Tulis satu bab dalam satu waktu. Setiap bab harus lebih dari 5.000 kata.

Simpan draf lengkap yang sudah diperiksa di Draft/ dalam repo. Di chat cukup kirim tautan dan status singkat, tanpa naskah. Setelah ACC penuh, pindahkan ke Novel/ dan perbarui progres.

Cek pekerjaan aktif di Progres.md sebelum melanjutkan.
```

Simpan bab baru sebagai Markdown bernomor tiga digit minimum.

**Wajib:** [Prosedur prapenyerahan](PraKirim.md). Jalankan otomatis, termasuk audit ulang setelah perbaikan.

## Urutan acuan dan status reboot

1. [Pedoman](Pedoman.md) — keputusan penulis, visi cerita, dan aturan penulisan yang berlaku; wajib dibaca utuh terlebih dahulu.
2. [PraKirim](PraKirim.md) — prosedur wajib untuk setiap bab dan revisi.
3. [Progres](Progres.md) — status draf, ACC, pekerjaan aktif, dan catatan perubahan.
4. [Kesinambungan](Kesinambungan.md) — hanya memuat canon yang sudah disetujui.
5. [Draft/001.md](../Draft/001.md), [Draft/002.md](../Draft/002.md), [Draft/003.md](../Draft/003.md), dan [Draft/004.md](../Draft/004.md) — rangkaian draf reboot, belum ACC, bukan canon. Gunakan sebagai sambungan sementara hanya jika penulis meminta kelanjutan berurutan.
6. [Character Bible](CharacterBible.md) — fondasi konsep karakter; fakta yang bergantung pada kejadian bab harus menunggu ACC.
7. [Rancangan](Rancangan.md) — bank ide dan spoiler jangka panjang, bukan daftar kejadian wajib.

**Status saat pembaruan:** belum ada bab reboot yang berstatus ACC. Bab lama 1–6 telah dibatalkan. Judul bab lama, termasuk alur danau, tidak menjadi acuan untuk reboot.

Setelah ACC keseluruhan bab, periksa jumlah kata sesuai PraKirim.md, waktu tempuh, umur, luka, uang, barang, kemampuan dan siapa mengetahui apa. Catat ringkasan baru, perubahan hubungan, petunjuk yang terbayar dan janji yang belum ditunaikan. Pertahankan riwayat bab lama. Simpan naskah dan catatan dalam satu commit. Dorong ke remote agar sesi baru bisa mengambilnya; gunakan branch yang memuat pembaruan sampai bergabung ke main.

Indeks pencatatan jangka panjang: 01 ketetapan; 02 karakter; 03 hubungan; 04 geografi; 05 organisasi; 06 ranah; 07 teknik; 08 alkimia; 09 artefak; 10 formasi; 11 ekonomi; 12 kronologi; 13 inventaris; 14 misteri; 15 ringkasan; 16 konflik aktif. Belum ada aplikasi atau basis data terpisah: format pilihan penulis adalah dokumen dan naskah dalam repo.
