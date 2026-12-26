# Audit `Pedoman.md` — kontradiksi dan aturan yang berlebihan

**Tanggal:** 24 Desember 2026 · **Berkas yang diperiksa:** `Novel/Pedoman.md`, 841 baris, 66 bagian (62 `##` dan 4 `###`).
**Sifat berkas ini:** temuan dan catatan pelaksanaan. Seluruh butir **A1–A7**, **B1–B6**, **C**, dan **D** sudah dikerjakan pada 24 Desember 2026 (lihat bagian F).

**Ringkasan:** 7 kontradiksi (3 keras, 4 lunak) dan 6 gugus aturan yang isinya berulang di beberapa bagian, serta 4 bagian yang berisi catatan pengukuran, bukan aturan. Akar masalahnya ada di satu aturan di dalam Pedoman sendiri (`:611`): setiap koreksi wajib menjadi aturan baru, tetapi tidak ada kewajiban menggabungkannya dengan aturan lama yang digantikannya.

---

## A. Kontradiksi

### A1. Kalimat pendek — dua aturan yang saling meniadakan (keras)

| Baris | Bunyi aturan |
| --- | --- |
| `:265` | “**Tidak ada kalimat pendek berdiri sendiri.** Kalimat terpendek dalam 69 kalimat yang saya ukur adalah tujuh kata… Kalimat tiga sampai lima kata seperti ‘Ia tidak tahu.’ tidak ada di koran” |
| `:243` | “Paragraf yang seluruhnya kalimat pendek **boleh** dipakai di titik ketegangan — penemuan mayat, kematian, tangis” |
| `:244` | “kalimat ≤6 kata **tidak lebih dari 10 persen**” |

Ketiganya berbicara tentang hal yang sama dengan tiga kesimpulan berbeda: `:265` melarang total, `:243` mengizinkan pada titik ketegangan, `:244` memberi kelonggaran 10 persen. Catatan editor `:268` hanya membatalkan **butir 2** (pembuka keterangan), bukan butir 1, sehingga larangan total itu masih berdiri secara tertulis.

**Usul:** butir 1 tabel koran ditandai tidak berlaku untuk fiksi, dan satu-satunya angka yang mengikat adalah `:244`.

### A2. “Satu `, dan` per kalimat” lawan “kalimat berantai dengan koma” (keras)

| Baris | Bunyi aturan |
| --- | --- |
| `:240` | “**Satu kalimat hanya boleh memuat satu ‘, dan’.** Bila muncul dua, kalimat itu dipecah” |
| `:220` | “**Kalimat berantai dengan koma.** Prosa ini memakai kalimat panjang yang mengalir, bukan kalimat pendek-pendek berhenti” |

Kalimat berantai gaya Kho Ping Hoo hampir selalu memakai lebih dari satu “, dan”. Dua aturan ini bisa dipatuhi bersamaan hanya bila `:240` dibaca sempit — hanya kata “dan”, sedangkan rantai memakai koma, “lalu”, “lantas”, “sementara”. Itu belum pernah ditulis.

**Usul:** tambahkan satu kalimat penjelas di `:240`: larangan berlaku untuk “dan”; rantai panjang memakai koma, “lalu”, “lantas”, “sementara”, atau “sebelum”.

### A3. Dua set angka untuk irama kalimat yang sama (lunak)

- `:244` — rata-rata **15–18**, ≤6 kata **maks 10 %**, 13–20 kata **min 30 %**.
- `:256`–`:257` — tabel koran: ≤6 kata **0 %**, 13–20 kata **52 %**.

Angka koran dipakai sebagai pembanding, tetapi ditulis di bagian berjudul “aturan wajib”, sehingga terbaca sebagai sasaran kedua.

**Usul:** angka koran diberi label “pembanding, bukan sasaran”, dan hanya `:244` yang mengikat.

### A4. Porsi persilatan: 70 % dan 60 % tanpa penjelasan hubungan (lunak)

- `:792` — “pertahankan **sekitar 70%** isi cerita pada aksi dan konflik persilatan… Persentase bukan alasan menambahkan pertarungan acak.”
- `:793` — “**Batas bawah … 60 persen, dan tidak boleh dilanggar.**”

Dua angka untuk satu ukuran. Pembaca aturan bisa menyimpulkan 70 % sudah tidak berlaku, atau 60 % boleh dilanggar bila ada alasan.

**Usul:** satu baris pengikat: “Sasaran 70 persen; batas bawah wajib 60 persen. Di antara dua angka itu bab boleh diserahkan, tetapi angkanya harus dicatat.”

### A5. “Pilih kosakata sehari-hari” disebut “satu-satunya aturan”, lalu dilanggar oleh aturan lain (keras)

| Baris | Bunyi aturan |
| --- | --- |
| `:67` | “**Pilih kosakata yang biasa dipakai dalam kehidupan sehari-hari.** Itu **satu-satunya** aturan pilihan kata.” |
| `:308` | “**Kosakata aksi memakai kata cersil, bukan kata koran.** Yang dipakai: berkelebat, menyambar, menerjang, menangkis, mengelak, terpental…” |

“Satu-satunya” membuat aturan `:308` mustahil dipatuhi tanpa melanggar `:67`, padahal keduanya diminta editor.

**Usul:** ubah `:67` menjadi “aturan pokok” (bukan “satu-satunya”), dan tambahkan: kata aksi memakai kosakata cersil yang tetap dipahami pembaca Indonesia sehari-hari.

### A6. Riwayat 5.000 kata masih menempel pada aturan yang berlaku (lunak)

`:15` menetapkan “minimal **2.500 kata**”, lalu dalam butir yang sama menulis “(Sampai 24 Desember 2026 batasnya 5.000 kata dan target keseluruhan lebih dari 15 juta kata.)”. Keterangan sejarah yang duduk di dalam kalimat aturan mudah terbaca sebagai aturan yang masih berlaku, terutama oleh sesi baru.

**Usul:** pindahkan keterangan sejarah ke baris terpisah yang ditandai “catatan sejarah”.

### A7. Terjemahan: dua berkas memberi perintah yang berlawanan (lintas berkas)

| Berkas | Bunyi |
| --- | --- |
| `AGENTS.md` butir 3 | “Setiap ACC penuh bab Indonesia (termasuk revisi) **otomatis memicu terjemahan lengkap dalam giliran yang sama** tanpa permintaan tambahan.” |
| `Novel/README.md:90` | “Bab 1, Bab 2, dan Bab 3 sudah berstatus ACC dan siap diterjemahkan, tetapi penerjemahannya **ditunda atas perintah editor**.” |
| `Pedoman.md:478` | Bagian “Pembagian bab terjemahan untuk platform WebNovel” mengatur cara menerjemahkan, bukan apakah diterjemahkan. |

Kalau perintah penundaan masih berlaku, `AGENTS.md` butir 3 sudah usang dan akan memicu penerjemahan yang tidak diminta pada ACC berikutnya.

**Usul:** `AGENTS.md` butir 3 diberi pengecualian tertulis: “kecuali ada perintah penundaan yang tercatat di `Novel/README.md`”.

---

## B. Aturan berulang — isinya sama, tersebar di beberapa bagian

| Gugus | Bagian yang mengulang | Isi yang berulang |
| --- | --- | --- |
| **B1. Sudut pandang** | `:29`, `:589`, `:603`, `:646` | orang ketiga terbatas; satu tokoh fokus per adegan; jangan masuk pikiran tokoh lain; pindah fokus hanya sesudah pemisah adegan |
| **B2. Dialog** | `:155`, `:161`, `:417`, `:434`, `:491`, `:625`, `:630` | atribusi jelas; jangan tanya-jawab berulang; jangan mengulang informasi; suara tokoh harus berbeda |
| **B3. Pilihan kata** | `:67`, `:194`–`:232`, `:275`–`:315`, `:564`–`:588`, `:673`–`:690` | kosakata sehari-hari diulang **tiga kali** (`:67`, `:580`, `:687`), kosakata cersil dua kali (`:275`, `:308`) |
| **B4. Kekerasan** | `:538`–`:562`, `:840`–`:841` | jangan menyensor kematian/luka; kekerasan harus punya akibat, bukan hiasan |
| **B5. Kesinambungan** | `:457`, `:719`, `:738`, `:750`, `:760` | ledger fakta; audit seluruh draft; larangan kontradiksi; rantai pengetahuan tokoh |
| **B6. Teknik bernama** | `:551` dan `:556` | “beri nama hanya pada teknik yang layak; dua sampai empat nama per bab” |

Beban pembaca aturan: untuk mengetahui satu hal (misalnya cara menulis dialog), penulis harus membaca **tujuh** bagian, dan tidak ada yang menyatakan bagian mana yang terbaru bila isinya berbeda.

---

## C. Bagian yang bukan aturan

Empat bagian memuat **catatan pengukuran**, bukan perintah. Semuanya berguna sebagai bukti, tetapi tidak menambah aturan dan justru melahirkan A1, A3, dan A5:

| Baris | Isi | Usul |
| --- | --- | --- |
| `:95`–`:105` | katalog 11 bangun Inggris yang pernah tertangkap | sisakan 3 contoh, sisanya lampiran |
| `:222`–`:232` | tabel “Penyakit kalimat saya, dan penggantinya” | lampiran |
| `:250`–`:262` | tabel pengukuran koran | lampiran, beri label “pembanding” |
| `:280`–`:305` | tabel korpus kosakata cersil, koran, Bab 1 | lampiran |

---

## D. Akar masalah

`:611` “**Prinsip permanen: setiap koreksi menjadi aturan**” mewajibkan setiap koreksi dirumuskan menjadi aturan dan dimasukkan ke Pedoman, **tetapi tidak mewajibkan aturan lama yang digantikannya dihapus atau digabungkan**. Dalam 841 baris, akibatnya:

- “pilih kosakata sehari-hari” muncul **3 kali** dengan tiga susunan kalimat;
- aturan dialog tersebar di **7 bagian**;
- aturan POV di **4 bagian**;
- angka irama kalimat lahir **dua set** yang berbeda (A3);
- larangan kalimat pendek yang sudah tidak berlaku masih tertulis sebagai aturan wajib (A1).

**Usul:** tambahkan satu butir pada `:611`: setiap aturan baru **wajib digabungkan** ke bagian yang mengatur hal itu, dan aturan yang digantikannya **dihapus pada saat itu juga**; Pedoman tidak bertambah panjang karena koreksi, hanya bertambah tepat.

---

## E. Urutan tindakan yang diusulkan (menunggu keputusan editor)

1. **A1** — tandai butir 1 tabel koran tidak berlaku; `:244` menjadi satu-satunya angka irama.
2. **A2** — satu kalimat penjelas di `:240` tentang rantai koma.
3. **A3** — label “pembanding, bukan sasaran” pada tabel `:250`–`:262`.
4. **A4** — satu baris pengikat 70 % / 60 %.
5. **A5** — `:67` diubah dari “satu-satunya aturan” menjadi “aturan pokok”.
6. **A6** — riwayat 5.000 kata dipindah ke catatan sejarah.
7. **A7** — `AGENTS.md` butir 3 diberi pengecualian penundaan.
8. **B1**–**B6** — penggabungan bagian; butuh satu putaran kerja tersendiri karena menyentuh 20-an bagian.
9. **C** — pemindahan tabel ke lampiran.
10. **D** — butir penggabungan di `:611`.

Nomor 1–7 dan 10 bisa dikerjakan dalam satu giliran kalau disetujui. Nomor 8 dan 9 mengubah bentuk Pedoman secara besar, jadi sebaiknya disetujui terpisah.

---

## F. Yang sudah dikerjakan — 24 Desember 2026

| Butir | Tindakan | Letak sesudah perbaikan |
| --- | --- | --- |
| A1 | Butir 1 tabel koran diberi tanda “tidak berlaku untuk fiksi”, dan angka yang mengikat ditetapkan hanya butir 10 bagian “Aturan” | `Pedoman.md` bagian koran |
| A2 | Ditambahkan penjelas: larangan berlaku untuk kata “dan”; rantai panjang memakai “lalu”, “lantas”, “sementara”, “sebelum”, “sesudah” | bagian “Aturan” butir 6 |
| A3 | Tabel koran diberi label “**pembanding, bukan sasaran**” | awal bagian koran |
| A4 | Ditambahkan butir “**Hubungan dua angka itu**”: 70 % sasaran, 60 % batas bawah wajib, 60–70 % boleh diserahkan asalkan dicatat | sesudah butir 60 % |
| A5 | “satu-satunya aturan pilihan kata” diganti “aturan pokok”, dan ditambahkan kekecualian resmi untuk kata kerja pertarungan | bagian “Pilihan kata untuk semua bab” |
| A6 | Riwayat 5.000 kata dipindah menjadi “**Catatan sejarah, bukan aturan yang berlaku**” | bagian “Keputusan penulis” |
| A7 | `AGENTS.md` butir 3 diberi pengecualian: terjemahan tidak dijalankan selama penundaan tercatat di `Novel/README.md` | `AGENTS.md` |
| D | Ditambahkan butir 7 pada “Prinsip permanen”: aturan baru **wajib digabungkan** ke bagian yang mengaturnya, dan aturan lama yang digantikannya **dihapus saat itu juga** | `Pedoman.md` bagian “Prinsip permanen” |

### Penggabungan bagian (B1–B6) dan lampiran (C) — dikerjakan pada giliran “perbaiki semua”

| Gugus | Sebelum | Sesudah |
| --- | --- | --- |
| B1 POV | 4 bagian `##` terpisah | 1 induk “Konsistensi sudut pandang” + 2 subbagian (`### Penetapan fokus`, `### Audit POV berbasis sumber kesadaran`) |
| B2 Dialog | 7 bagian `##` | 1 induk “Dialog hidup dan percakapan” + 4 subbagian (atribusi, suara tokoh, kejelasan dialog, dialog tidak mengulang) |
| B3 Pilihan kata | 5 bagian, aturan kosakata ditulis 3 kali | 1 induk “Pilihan kata untuk semua bab” + 2 subbagian (register cersil, kosakata cersil); dua pengulangan diganti satu baris rujukan |
| B4 Kekerasan | 2 bagian | 1 induk “Porsi aksi, kekerasan, dan identitas teknik” + subbagian “Ketegasan penggambaran kekerasan” |
| B5 Kesinambungan | 5 bagian | 1 induk “Standar mutlak kesinambungan dan larangan kontradiksi” + 5 subbagian |
| B6 Teknik bernama | 2 butir kembar | 1 butir; “formasi” dan “gerakan dasar” dilipat ke butir yang tinggal |
| C Lampiran | 4 tabel pengukuran di dalam Pedoman | dipindah ke [Pedoman-Lampiran.md](Pedoman-Lampiran.md); Pedoman hanya menyimpan satu baris rujukan per tabel |

**Hasil pada bentuk berkas:** `##` turun dari **62 menjadi 45**; empat tabel pengukuran pindah ke lampiran; `Pedoman.md` **841 → 799 baris** ditambah lampiran 75 baris.

**Pemeriksaan kehilangan isi:** seluruh kalimat lama dibandingkan otomatis dengan versi sesudah penggabungan. Yang tidak lagi ada di Pedoman hanya tiga butir kembar yang isinya sudah ada di bagian induk (dua butir “pilih kosakata sehari-hari”, satu butir “bangun suasana lewat benda”, satu butir penamaan teknik), dan empat tabel yang pindah ke lampiran.

---

## G. Putaran kedua — yang masih perlu diperbaiki (24 Desember 2026)

Sesudah A–D dan B1–B6 dikerjakan, Pedoman diperiksa ulang. Tiga hal kecil sudah dibetulkan pada giliran ini; empat hal besar belum.

### Sudah dibetulkan

| Hal | Keadaan sebelumnya | Sekarang |
| --- | --- | --- |
| Rujukan usang | “(lihat ‘Keputusan jangka panjang’)” — tidak ada bagian bernama itu | “(lihat bagian ‘Titik awal dan keputusan cerita yang tetap berlaku’)” |
| Dua penunjuk tabel kembar | dua baris penunjuk yang sama menunjuk satu judul lampiran | tabel kata cersil dipisah menjadi bagian “Daftar kata cersil yang dipakai” di lampiran; penunjuknya menyesuaikan |
| Daftar bacaan tidak lengkap | `:25` tidak menyebut `Kekuatan.md`, `Teknik.md`, lampiran, dan menyebut “glosarium” tanpa menunjuk berkas mana | daftar dilengkapi; dinyatakan glosarium Inggris ada di `webnovel/Glossary.md` dan **glosarium istilah Indonesia belum ada** |
| `PraKirim.md:438` | “Komposisi keseluruhan mendekati 70%” saja, tanpa batas bawah | “di atas batas bawah wajib **60%** dan mendekati sasaran 70%” |

### Belum diperbaiki — butuh keputusan editor

1. **Dua bagian besar tentang martial arts.** “Martial arts sebagai fondasi cerita” dan “Aturan wajib — martial arts sebagai mesin utama cerita” mengatur hal yang sama: genre sebagai mesin cerita, denyut persilatan tiap bab, hierarki kekuatan, larangan duel paksa. Sekitar 60 persen isinya berulang. Usul: satu bagian induk dengan subbagian “Genre dan denyut”, “Pertarungan dan taruhan”, “Porsi persilatan”.
2. **Jumlah kata ditulis tiga kali** — di kepala berkas, di “Keputusan penulis”, dan di “Panjang bab dan cara menghitung”. Usul: satu tempat mengikat, dua lainnya jadi rujukan.
3. **Dua bagian proses yang seharusnya tinggal di README** — “Proses editorial yang disepakati” dan “Pemeriksaan wajib setiap bab dan revisi”. Pedoman sendiri (`:27`) menyatakan README yang menetapkan urutan kerja. Usul: pindahkan isinya ke README, sisakan satu paragraf rujukan.
4. **Tiga bagian audit yang bertumpang** — “Audit akhir wajib sebelum draf diserahkan”, “Audit fungsi setiap kalimat”, dan daftar A–H di PraKirim. Usul: dua yang pertama digabung menjadi satu bagian, PraKirim tetap menjadi daftar periksa.
5. **Belum ada aturan bentuk berkas bab** — Pedoman menyebut “pemisah adegan” dan “baris judul” tetapi tidak pernah menetapkan bentuknya (`# Bab N — Judul`, `***`, urutan paragraf). Format itu sekarang hanya hidup di PraKirim dan di kebiasaan.
6. **Belum ada glosarium istilah Indonesia** — padahal aturan penyebutan nama organisasi dan wilayah mewajibkan nama lengkap yang konsisten. Istilah seperti “Balai Luar”, “Balai Dalam”, “pemimpin puncak”, “penjaga catatan” belum punya daftar resmi.

---

## H. Putaran ketiga — “kerjakan semua” (24 Desember 2026)

Keenam butir bagian G dikerjakan.

| Butir | Tindakan |
| --- | --- |
| **1. Dua bagian martial arts** | “Aturan wajib — martial arts sebagai mesin utama cerita” dijadikan subbagian **“Mesin utama cerita — pertarungan, porsi, dan pemeriksaan”** di bawah induk “Martial arts sebagai fondasi cerita” |
| **2. Jumlah kata tiga tempat** | Kepala berkas dan “Keputusan penulis” sekarang menunjuk bagian **“Panjang bab dan cara menghitung”** sebagai satu-satunya tempat angka itu ditetapkan |
| **3. Dua bagian proses** | Isi “Proses editorial yang disepakati” dan “Pemeriksaan wajib setiap bab dan revisi” **dipindah ke `README.md`** bagian “Prosedur editorial (dipindahkan dari Pedoman)”; Pedoman menyisakan satu paragraf rujukan untuk masing-masing |
| **4. Tiga bagian audit** | “Audit fungsi setiap kalimat” dijadikan subbagian di bawah induk baru **“Audit sebelum menyerahkan bab — aturan wajib”**; PraKirim tetap menjadi daftar periksa A–H |
| **5. Bentuk berkas bab** | Bagian baru **“Bentuk berkas bab — wajib”**: baris judul `# Bab N — Judul Bab`, larangan label bagian, pemisah `***` pada baris sendiri beserta aturan jumlahnya, petik melengkung, satu paragraf satu gagasan, larangan catatan penulis di dalam berkas bab |
| **6. Glosarium Indonesia** | Berkas baru [Glosarium.md](Glosarium.md): organisasi dan wilayah, jabatan, benda dan tanda, istilah tenaga, teknik bernama — masing-masing bertanda **canon**, **draf**, atau **aturan**; ditutup dengan daftar istilah yang belum ditetapkan. `:25` sekarang mewajibkan membacanya |

**Catatan kejujuran.** Pada percobaan pertama penggabungan butir 1, saya menghapus dua butir yang saya kira kembar. Pemeriksaan otomatis menunjukkan keduanya membawa aturan yang tidak ada di tempat lain (“penguasaan teknik tidak otomatis sama dengan ranah kultivasi” dan “bab tanpa pertarungan tetap harus punya denyut persilatan”). **Keduanya dikembalikan.** Karena itu penggabungan itu menyisakan sedikit pengulangan, dan itu disengaja: lebih baik berulang daripada ada aturan yang hilang.

**Bentuk akhir:** `Pedoman.md` **43 bagian `##`**, 22 subbagian `###` — dari 62 bagian pada awal audit.
