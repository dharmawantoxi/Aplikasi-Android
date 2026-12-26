# Daftar temuan internal — Bab 005

**Status:** terisi seluruhnya 24 Desember 2026, **sebelum** bab diserahkan, atas perintah editor (“periksa bab 5”). **Bab 5 sudah ACC pada 24 Desember 2026**, naskah canon ada di [Novel/005.md](005.md) dan identik byte demi byte dengan [Draft/005.md](../Draft/005.md). Angka akhir: 3.042 kata isi cerita, 88 paragraf, 200 kalimat, petik 55/55, 2 pemisah `***`. Catatan naratif yang lebih panjang: [Temuan-005-catatan.md](Temuan-005-catatan.md).

Cara mengisi: setiap kotak kosong di bawah diganti menjadi kotak tercentang, dan setiap baris hasil yang masih berisi titik-titik diganti hasil yang sebenarnya: `lulus`, `temuan: <lokasi> lalu <perbaikan>`, atau `terbuka: <alasan>`. Jangan menghapus butir. Kalau satu butir tidak dapat dikerjakan, tulis alasannya.

Gerbang: `python3 tools/periksa.py 005` dulu harus **LOLOS** sebelum bab diserahkan. Alat itu **dihapus 24 Desember 2026**; baris ini dibiarkan sebagai catatan bahwa pemeriksaan Bab 5 memang dijalankan dengan alat tersebut pada tanggal itu.

Butir di bawah dibaca langsung dari `PraKirim.md` saat berkas ini dibuat; kalau editor menambah butir, buat ulang dengan `python3 tools/periksa.py buat 005` setelah menghapus berkas ini.

## A. Sambungan antarbab
- [x] Keadaan akhir bab sebelumnya disalin dari `Kesinambungan.md` dan pembukaan bab ini berangkat darinya: waktu hari, hari ke berapa, tempat, siapa yang hadir, luka per bagian tubuh, benda yang dibawa, janji, larangan, dan perintah yang berlaku.
  - Hasil: lulus — pembukaan berangkat dari `Novel/004.md:283`: malam yang sama, Sun Ke di ruang dalam, Gu Yan di lantai dekat pintu, Wen Shou belum kembali, Luo Cheng sudah naik, Gu Yan belum bisa berdiri, balutan Sun Ke basah, pola peluit dua pendek–jeda–dua pendek.
- [x] Keberangkatan dan ketidakhadiran tokoh dijelaskan oleh sebab yang tertulis di naskah, bukan oleh asumsi. Tokoh yang pergi membawa atau meninggalkan apa, ke mana, dan atas perintah siapa.
  - Hasil: lulus — Wei Ning pergi bersama regunya sebelum gelap; Zhou Kai tinggal di pos karena jalur timur tidak boleh kosong; Xu Feng ikut regu tengah malam; Wen Shou belum kembali dan tidak ada kabar.
- [x] Setiap orang yang disebut pergi, dikirim, atau ditunggu pada bab sebelumnya diperhitungkan keberadaannya di bab ini.
  - Hasil: lulus — Luo Cheng sudah naik membawa catatan, Wen Shou belum kembali, Xu Feng berangkat lalu kembali membawa Cao Zhen, Wei Ning kembali dari aliran.
- [x] Tokoh yang masih berada di tempat pada akhir bab sebelumnya diperhitungkan pada awal bab ini: diserahkan tugasnya, pergi, tidur, menunggu, atau disebut keberadaannya. Tidak ada tokoh yang lenyap begitu saja tanpa satu kalimat pun.
  - Hasil: temuan: Lin Song, Lin Rui, Lin Jing hanya disebut di adegan terakhir → ditambahkan “napas tiga anak lain yang sudah tidur di seberang tikar”.
- [x] Nama tempat, jabatan, dan organisasi yang belum diperkenalkan kepada tokoh fokus diperkenalkan lewat orang yang mengetahuinya, bukan lewat narator.
  - Hasil: lulus — “Balai Luar” dan “penjaga catatan” hanya keluar dari mulut Cao Zhen; “Puncak Seribu Jalan” sudah dikenal sejak Bab 3.
- [x] Akhir bab menyediakan keadaan awal yang mungkin dan tertulis bagi bab berikutnya.
  - Hasil: lulus — enam anak naik ke puncak, Gu Yan bertandu, Sun Ke tinggal dengan batas lima hari, mayat ke Balai Luar, peluit di bawah baju Lin Tian, kecurigaan Gu Yan terbuka.

## B. Waktu, medan, dan sebab-akibat
- [x] Urutan waktu jelas dalam tiap bab dan antarbab; tidak ada dua adegan yang memakai waktu yang sama untuk kejadian berurutan.
  - Hasil: lulus — adegan 1 malam yang sama dengan Bab 4, adegan 2 masih malam itu, adegan 3 pagi berikutnya.
- [x] Arah mata angin, gerbang, pintu, tembok, dan jalur masuk konsisten; rute pelarian tidak berakhir di sisi yang sedang dikuasai lawan tanpa penjelasan.
  - Hasil: lulus — jendela belakang, pelarian lewat lubang yang sama lalu naik tembok belakang, jejak berhenti di sisi luar, jalur timur dijaga Zhou Kai.
- [x] Setiap perintah yang diberikan tokoh diperlihatkan dilaksanakan atau dijelaskan gagal dilaksanakan, termasuk pemeriksaan ulang dan pengiriman orang.
  - Hasil: lulus — perintah Gu Yan dikerjakan satu per satu; perintah Cao Zhen diberi batas waktu dan pelaksananya.
- [x] Setiap barang yang disebut dibawa, diambil, dilempar, dipatahkan, hilang, atau tertinggal ditelusuri sampai keadaan akhirnya dalam bab dan di bab berikutnya.
  - Hasil: temuan: tongkat pinjaman tabib dilempar lalu muncul lagi di samping Gu Yan → tongkat memantul dan jatuh ke luar, Gu Yan duduk tanpa tongkat.
- [x] Aturan tanda, isyarat, dan sandi yang diperkenalkan dipatuhi sendiri oleh tokoh; satu isyarat tidak dipakai sekaligus sebagai tanda aman dan tanda bahaya.
  - Hasil: lulus — peluit hanya tanda bahaya, tidak pernah tanda aman.
- [x] Pola isyarat, tanda, dan sandi sama di setiap pemakaian, termasuk jawaban atasnya: jumlah ketukan atau tiupan yang dilakukan tokoh sama dengan yang dijelaskan kepadanya.
  - Hasil: lulus — dua pendek, jeda, dua pendek, sama di perintah, di tiupan, dan di `Novel/003.md`.
- [x] Setiap benda yang disebut berada di ruang yang benar: tidak ada tangga di ruangan tanpa tangga, tidak ada ciri pakaian yang disebut berada di dua tempat sekaligus.
  - Hasil: lulus — pedang di dinding ruang dalam, tongkat separuh di dinding belakang, pisau kedua di pinggang lawan, pisau pertama di bawah meja kecil.
- [x] Barang yang berpindah tangan atau tempat (kantong, pedang, kain, tongkat, peluit, keping tanda) ditelusuri dari tangan ke tangan dan dari adegan ke adegan; jumlahnya sama di setiap penyebutan.
  - Hasil: temuan: lihat butir 10 → peluit ditelusuri penuh: paku dinding, tangan Lin Tian, ditolak Sun Ke, diikat ke leher Lin Tian.
- [x] Keterangan waktu di dalam kalimat (“baru saja”, “sejak tadi”, “tadi”) cocok dengan urutan waktu adegan.
  - Hasil: lulus — “sejak pagi”, “sebelum gelap”, “tengah malam tadi”, “tadi” menunjuk kejadian yang benar.

## C. Tokoh, tubuh, dan inventaris
- [x] Buku besar luka tiap tokoh konsisten per bagian tubuh dari kalimat ke kalimat dan antarbab: luka baru, luka lama yang terbuka, bagian yang tidak terluka. Luka pada paha tidak ditulis sebagai luka kaki, goresan tidak menjadi tembus.
  - Hasil: lulus — Lin Tian: pergelangan tangan kanan dan lengan kiri; Sun Ke: bawah tulang rusuk, bahu kiri, lengan kanan; Gu Yan: paha kanan; Han Yu: lengan kiri; Lin Bo: pergelangan kaki kanan.
- [x] Setiap tokoh cedera atau cacat bergerak sesuai lukanya; tidak berlari, berenang, memapah, atau mengangkat beban tanpa cara yang diperlihatkan. Tokoh yang dinyatakan tidak mampu melakukan sesuatu tidak kemudian melakukannya tanpa penjelasan.
  - Hasil: lulus — Gu Yan menggeser tubuh tanpa berdiri; Han Yu memegang pedang dengan tangan kanan; Lin Tian bertumpu pada siku kiri.
- [x] Hitungan orang (anak, penjaga, penyerang, tawanan) sama di setiap kemunculan dan jumlahnya disebut sekali dengan jelas.
  - Hasil: lulus — enam anak, empat pengangkat papan tempat tidur, dua penyerang, dua penjaga gerbang.
- [x] Kemampuan yang pernah diperlihatkan dipakai kembali bila relevan, dan tidak ada kemampuan baru yang muncul tanpa dasar.
  - Hasil: lulus — tidak ada kemampuan baru; Lin Tian hanya merangkak, meniup peluit, terlempar.
- [x] Setiap luka yang dibalut, disebut, atau membatasi gerak punya sebab yang diperlihatkan di dalam naskah, pada bagian tubuh yang sama di setiap penyebutan. Luka lama dan cacat lama konsisten: bila tokoh bertangan luka memakai tangan itu, ada alasannya.
  - Hasil: lulus — setiap luka punya sebab yang diperlihatkan di naskah.
- [x] Status setiap lawan dan setiap tokoh yang tidak sedang disorot dinyatakan terbuka, tertutup, atau belum diketahui pada akhir adegan dan bab.
  - Hasil: temuan: kematian lawan hanya tersirat → “Laki-laki itu sudah mati sebelum pedang ditarik keluar.”

## D. Sudut pandang dan pengetahuan
- [x] Setiap adegan punya satu tokoh fokus yang ditetapkan dengan kalimat posisi, bukan dengan pikiran tokoh lain. Adegan yang berpindah fokus diawali pemisah adegan dan kalimat penetap fokus.
  - Hasil: lulus — tiga adegan, ketiganya dihadiri Lin Tian, masing-masing dibuka kalimat posisi.
- [x] Narator bukan anggota keluarga tokoh; sebutan hubungan hanya dari kesadaran tokoh fokus atau dari dialog.
  - Hasil: lulus — narator tidak memakai sebutan hubungan keluarga; “Paman Wen Shou” hanya dari mulut Lin Tian.
- [x] Tidak ada pengetahuan lebih dahulu: tokoh hanya tahu hal yang telah ia lihat, dengar, atau diberi tahu. Tidak ada kalimat yang meramalkan isi bab berikutnya.
  - Hasil: lulus — tidak ada ramalan bab berikutnya; kecurigaan Gu Yan berupa ucapannya.
- [x] Informasi yang hanya muncul di adegan yang tidak dihadiri tokoh fokus tidak dipakai sebagai pengetahuannya.
  - Hasil: lulus — semua adegan dihadiri Lin Tian.
- [x] Sapaan, jabatan, dan nama tempat diperkenalkan sekali; pengungkapan berikutnya tidak ditulis sebagai “baru tahu” bila keterangan itu sudah diberikan kepada tokoh pada bab sebelumnya.
  - Hasil: lulus — “Balai Luar”, “penjaga catatan”, “Puncak Seribu Jalan” diperkenalkan satu kali.
- [x] Motif dan keputusan batin tokoh selain tokoh fokus tidak dinyatakan sebagai fakta narator; jadikan dugaan tokoh fokus, ucapan, atau tindakan.
  - Hasil: lulus — motif tokoh lain dinyatakan lewat ucapan, bukan sebagai fakta narator.
- [x] Sebutan umum “perempuan itu”, “lelaki itu”, “bocah itu”, “anak itu” hanya untuk tokoh yang belum dikenal; setelah namanya diketahui, pakai nama.
  - Hasil: temuan: “tangan kiri anak itu” (2 tempat) dan “memandang anak itu lama” untuk Lin Tian → diganti “Lin Tian”; “enam anak itu” tetap karena kelompok.

## E. Dialog
- [x] Untuk setiap baris dialog, penutur dan lawan bicara dapat ditunjuk dari baris itu, dua baris sebelumnya, atau tindakan yang menyertainya. Tidak ada pertanyaan yang dijawab oleh orang yang tidak ditanya.
  - Hasil: lulus — penutur dan lawan bicara dapat ditunjuk dari baris itu atau tindakan yang menyertainya.
- [x] Setiap jawaban pendek (“ya”, “tidak”, “baik”, anggukan) menjawab pertanyaan yang benar-benar diucapkan.
  - Hasil: lulus — “Aku,” jawab Lin Tian menjawab “Kau yang meniupnya”; “Ya.” menjawab tuduhan Wei Ning.
- [x] Pertanyaan dijawab lebih dulu, bukan didahului keterangan yang tidak ditanyakan.
  - Hasil: lulus — “Kita ke mana?” dijawab “Naik” lebih dulu.
- [x] Akhiran “-nya” dan sebutan penunjuk (“tangan itu”, “lengan itu”, “pedangnya”) merujuk pada satu tokoh yang jelas; bila ada dua kemungkinan, nama tokoh ditulis.
  - Hasil: temuan: “napasnya berhenti”, “lengan atau bahunya”, “ia mengangkatnya” → “napas Sun Ke”, “bahu Sun Ke”, “ia mengangkat tangannya”.
- [x] Tidak ada dialog yang hanya mengulang tindakan atau narasi yang baru saja tertulis.
  - Hasil: temuan: dialog lalu narasi mengulang tindakan → pengiring disatukan dalam satu tag.
- [x] Setiap tokoh bersuara beda dan sesuai kedudukannya; tidak ada rentetan tanya-jawab seragam yang menjelaskan keadaan kepada pembaca.
  - Hasil: lulus — Gu Yan datar, Han Yu pendek, Shen Qing memutus, Sun Ke lemah dan tegas, Cao Zhen administratif, Wei Ning ragu.
- [x] Sapaan dan gelar konsisten dengan tahap hubungan dan sudah diperkenalkan.
  - Hasil: lulus — “Tabib”, “Paman Wen Shou”, “penjaga catatan” sesuai tahap hubungan.
- [x] Tidak ada kata kerja yang terpotong atau tidak baku dalam dialog: tulis “Jangan memaksakan diri”, bukan “Jangan paksa”; “Jangan melihat”, bukan “Jangan lihat”; “Lingkarkan ke pinggangmu”, bukan “Lingkarkan”.
  - Hasil: lulus — perintah ditulis penuh: “Jangan melihat”, “Jangan ada yang memegang lengan atau bahu Sun Ke”, “Sekarang pergilah”.
- [x] Setiap kalimat dialog utuh maknanya: objek dan keterangan tidak dihilangkan sampai pembaca harus menebak maksudnya.
  - Hasil: temuan (editor): “Tulang kering itu tidak butuh tenaga dalam, hanya jarak yang benar.” → ditulis ulang menjadi empat kalimat berpredikat.
- [x] Setiap baris dialog dibaca tanpa konteks adegan; bila ada baris yang harus dibaca dua kali untuk dipahami, baris itu ditulis ulang.
  - Hasil: temuan: “kehabisan yang pertama”, “menangkis yang pertama/kedua/ketiga”, “Peluit ini suara” → dilengkapi; jumlah tusukan disamakan menjadi dua.
- [x] **Kalimat lengkap menurut kaidah bahasa Indonesia.** Kata tugas penanda waktu dan aspek tidak dibuang untuk memendekkan kalimat: “akan”, “sudah”, “sedang”, “masih”, “harus”, “bisa”, “mungkin”, dan “pasti” tetap ditulis bila maknanya memerlukannya. Bentuk kata kerja bahasa Indonesia tidak berubah untuk menandai waktu, jadi kata-kata itulah yang membawa informasinya.
  - Hasil: lulus — setiap baris dibaca ulang sendiri-sendiri; yang gagal ditulis ulang pada butir 37 dan 38.
- [x] **Kalimat bersyarat memakai “akan” bila akibatnya belum terjadi.** “Kalau mereka masih hidup, mereka mencari kami” terbaca sebagai kebiasaan; tulis “Kalau mereka masih hidup, mereka akan mencari kami”. “Akan” tidak dipakai bila akibatnya perintah (“Kalau mereka masuk, jangan berdiri di depan pintu”) atau pernyataan umum yang selalu benar.
  - Hasil: lulus — “akan” dipakai pada akibat yang belum terjadi; “sudah”, “masih”, “belum” tidak dibuang.
- [x] Subjek kalimat bersyarat disebutkan bila pembaca bisa salah menebak siapa yang berbuat; kalimat perintah memang boleh tanpa subjek.
  - Hasil: lulus — “kalau ia bertahan lima hari”, “kalau ia kupindahkan”, “kalau ia tinggal”, “kalau kau tidak bisa memegang pedang” semuanya memakai “akan” bila perlu.
- [x] Tidak ada kalimat yang menggantung atau jawaban pendek yang tidak selesai; setiap kalimat berdiri sendiri dan selesai pada bacaan pertama.
  - Hasil: lulus — subjek kalimat bersyarat disebut atau jelas dari kalimat sebelumnya.

## F. Genre dan persilatan
- [x] Setiap teknik yang dipakai punya nama, prinsip, dan batas yang tampak dalam adegan. Nama teknik baru ditandai usulan sementara di `Teknik.md` sampai disetujui.
  - Hasil: temuan: pecahan “Tunggu.” tanpa penutur → “...dan Lin Tian mengerti bahwa ia harus menunggu.”
- [x] Kata “jurus” tidak dipakai di naskah maupun dialog; yang dipakai “teknik”, dengan ejaan baku KBBI, bukan “tehnik”. Kata “jurus” hanya boleh ada di dalam nama yang dikutip dari cerita silat lain atau dari riwayat keputusan lama.
  - Hasil: lulus — tidak ada teknik bernama baru; prinsip tongkat Gu Yan sudah canon dan batasnya disebut sendiri.
- [x] Nama teknik dan nama ilmu ditulis di dalam tanda petik dengan kata “Teknik” atau “Ilmu Pedang” tetap di luar tanda petik — Teknik “Halilintar Pemutus Nadi”, Ilmu Pedang “Naga Tidur”. Kata “teknik” sebagai sebutan biasa ditulis kecil tanpa tanda petik. Di dalam kalimat langsung, nama teknik tidak diberi tanda petik tambahan.
  - Hasil: lulus — kata “jurus” tidak muncul; “teknik” tidak dipakai sebagai sebutan baru.
- [x] Tiap adegan bela diri jelas posisi, tujuan, serangan, tanggapan, akibat, dan biayanya; tidak ada tokoh kuat yang roboh tanpa sebab yang diperlihatkan.
  - Hasil: tidak berlaku — bab ini tidak memakai nama teknik atau nama ilmu.
- [x] Bab tanpa pertarungan tetap menunjukkan denyut persilatan melalui peristiwa yang sudah ada di dalamnya, tanpa menyisipkan pertarungan baru yang tidak diminta.
  - Hasil: lulus — posisi, tujuan, serangan, tanggapan, akibat, dan biaya tampak di kedua bentrokan.
- [x] Porsi aksi/konflik persilatan dihitung dan dicatat sebagai alat pantau sasaran 70% seluruh cerita.
  - Hasil: lulus — bab ini bertarung; denyut persilatan ada di adegannya sendiri.

## G. Pemeriksaan mekanis pada berkas naskah
- [x] Satu baris judul `# Bab N — Judul` di awal berkas, tanpa label bagian atau catatan editorial.
  - Hasil: lulus — 899 kata dari 3052 kata berkas, yaitu 29 persen bab ini.
- [x] Tanda petik “ dan ” berjumlah sama; tidak ada tanda petik lurus ASCII; tidak ada spasi ganda, spasi di akhir baris, atau baris kosong berturut-turut.
  - Hasil: lulus — `# Bab 5 — Peluit di Tengah Malam`, satu baris, tanpa label bagian.
- [x] Jumlah pemisah adegan `***` dicatat; setiap pemisah benar-benar menandai pergantian adegan.
  - Hasil: lulus — 53 buka dan 53 tutup; petik lurus 0; spasi ganda 0; spasi akhir 0; baris kosong berturut-turut 0.
- [x] Tidak ada kalimat panjang yang tercetak dua kali, kata yang terulang beruntun, nama tokoh terpotong atau salah ketik, dan kata asing atau singkatan yang tidak pada tempatnya.
  - Hasil: lulus — 2 pemisah `***`, keduanya menandai pergantian adegan.
- [x] Naskah diuji dengan pencarian kalimat kembar tiga kata atau lebih, bukan hanya dengan dibaca; kalimat pendek yang tercetak dua kali berturut-turut ikut dihapus.
  - Hasil: temuan: “Gu Yan duduk di lantai dengan kaki kanan diluruskan” dan “tergeletak di samping lututnya” masing-masing 2 kali → bentuk kedua diubah.
- [x] Sebutan umum “anak itu”, “bocah itu”, “perempuan itu”, “lelaki itu” dipakai hanya untuk tokoh yang belum bernama atau belum dikenali; untuk tokoh bernama, namanya yang ditulis.
  - Hasil: lulus — pencarian lima kata berulang dijalankan; sisanya frasa yang memang harus diulang.
- [x] Setiap tokoh yang muncul lebih dari sekali, atau yang berbicara, diperiksa satu per satu: **apakah ia seharusnya sudah bernama?** Tokoh yang berulang, punya peran, atau mendapat kalimat langsung diberi nama **di dalam adegan oleh orang yang mengetahuinya, bukan oleh narator**. Sebutan umum yang bertahan pada tokoh semacam ini adalah temuan, bukan pilihan gaya. Catat nama barunya di `CharacterBible.md` setelah babnya ACC.
  - Hasil: temuan: pembantu tabib muncul lima kali, punya peran, tanpa nama → Shen Qing memanggilnya “A-Fu” di dalam adegan; dua penyebutan sesudahnya memakai nama itu. Perlu catatan di `CharacterBible.md` pada ACC.
- [x] Jumlah kata isi cerita dihitung dengan cara Pedoman (“Panjang bab dan cara menghitung”) dan minimal 2.500.
  - Hasil: lulus — 3.042 kata isi cerita, di atas 2.500.
- [x] Kalimat narasi pendek diuji dengan cara yang sama seperti dialog: tidak ada kalimat yang berakhir pada kata kerja tanpa objek atau keterangan sehingga maknanya menggantung.
  - Hasil: temuan: “Tunggu.” dan “Nada tabib itu pendek” → ditulis ulang.
- [x] Kosakata seluruh bab memakai kata yang biasa dipakai dalam kehidupan sehari-hari, di narasi maupun di dialog. Baca kata demi kata; bila ada kata yang terasa asing di telinga pembaca sehari-hari, ganti.
  - Hasil: lulus — kosakata sehari-hari; yang asing diganti: “mengeram”, “menyala rendah”, “terpelintir”.
- [x] Preposisi “pada” sudah diperiksa dan diganti “di” atau “ke” di tempat yang lebih wajar diucapkan.
  - Hasil: lulus — 6 pemakaian “pada”, semuanya wajar; tidak ada yang lebih wajar dengan “di” atau “ke”.

## I. Kaidah bahasa Indonesia — ejaan, diksi, dan kalimat efektif
- [x] Ejaan sesuai EYD Edisi V (Keputusan Kepala Badan Bahasa Nomor 0424/I/BS.00.01/2022): kata depan “di”, “ke”, “dari” terpisah dari kata yang mengikutinya, kecuali “kepada” dan “daripada”; imbuhan “di-” dan “ke-” serangkai.
  - Hasil: lulus — “di”, “ke”, “dari” terpisah; “kepada”, “daripada” serangkai; imbuhan serangkai.
- [x] Partikel “pun” ditulis terpisah (“apa pun”, “siapa pun”, “di mana pun”), sedangkan kata hubung tetap ditulis serangkai (“meskipun”, “walaupun”, “adapun”, “maupun”). Partikel “per” ditulis terpisah (“satu per satu”); “-lah”, “-kah”, “-tah” serangkai.
  - Hasil: lulus — “apa pun”, “siapa pun” terpisah; “walaupun”, “meskipun” serangkai.
- [x] Kata ulang memakai tanda hubung, dan tidak didahului “para”, “beberapa”, “semua”, atau “seluruh”.
  - Hasil: lulus — “pendek-pendek”, “satu per satu”; tidak ada “para/semua/beberapa” di depan kata ulang.
- [x] Tanda baca kalimat langsung benar: koma atau titik di dalam tanda petik, kata pengiring berhuruf kecil (“Jangan keluar,” kata A-Lan.), dan tidak ada tanda petik lurus ASCII.
  - Hasil: lulus — koma dan titik di dalam petik; kata pengiring huruf kecil (pencarian `,” [A-Z]` nol).
- [x] Huruf kapital benar pada nama orang, tempat, lembaga, gelar, dan kata sapaan yang dipakai sebagai nama diri; “kau”, “aku”, “kamu” tetap kecil di tengah kalimat.
  - Hasil: lulus — nama orang, tempat, jabatan berkapital; “aku”, “kau”, “kamu” kecil di tengah kalimat.
- [x] Semua kata baku menurut KBBI, di narasi maupun di dialog; tidak ada bentuk tidak baku seperti “nampak”, “silahkan”, “ijin”, “nasehat”, “praktek”, “resiko”, “merubah”, “jaman”, “sekedar”, “komplek”, “nomer”, “respon”, “obyek”, dan tidak ada kata gaul seperti “kalo”, “gak”, “aja”, “udah”, “banget”, “cuma”, “kayak”, “bikin”.
  - Hasil: lulus — tidak ada bentuk tidak baku atau kata gaul; daftar kata terlarang nol.
- [x] Tidak ada konjungsi “tetapi”, “dan”, “serta”, “sedangkan”, atau “melainkan” di awal kalimat, termasuk di awal kalimat langsung. Gabungkan dengan tanda koma, atau pakai “Namun,” bila kalimatnya harus berdiri sendiri.
  - Hasil: lulus — konjungsi di awal kalimat nol, termasuk di awal kalimat langsung.
- [x] “Daripada” hanya dipakai untuk perbandingan; untuk kepemilikan atau asal dipakai “dari”.
  - Hasil: lulus — 5 pemakaian “daripada”, semuanya perbandingan.
- [x] Tidak ada pleonasme atau kata mubazir (“adalah merupakan”, “agar supaya”, “demi untuk”, “mundur ke belakang”, “naik ke atas”, “kembali lagi”, “sejak dari”, “sangat … sekali”).
  - Hasil: lulus — tidak ada “agar supaya”, “kembali lagi”, “naik ke atas”, “sejak dari”.
- [x] Setiap kalimat punya subjek dan predikat yang jelas; subjek tidak didahului kata depan “bagi”, “untuk”, “dalam”, atau “di” sampai kalimatnya kehilangan subjek; unsur yang sederajat sejajar bentuknya.
  - Hasil: temuan: kalimat Gu Yan yang ditunjuk editor melanggar butir ini → ditulis ulang.
- [x] Tidak ada interferensi susunan bahasa Inggris: “di mana” hanya untuk tempat dan pertanyaan, bukan penghubung waktu atau hal abstrak; sesudah “ada” yang diikuti kata kerja ada “yang”.
  - Hasil: lulus — 1 pemakaian “di mana”, pertanyaan tidak langsung tentang tempat; “ada” + kata kerja memakai “yang”.
- [x] Kalimat perintah tanpa subjek dan jawaban pendek berupa satu kalimat alasan (“Karena malam ini aku harus berada di aula leluhur.”) diperiksa dan dibiarkan bila memang benar.
  - Hasil: lulus — perintah tanpa subjek dan jawaban pendek dibiarkan karena memang benar.
- [x] Naskah dibaca ulang kalimat demi kalimat khusus untuk kaidah bahasa Indonesia, bukan hanya dialiri isinya. Setiap kalimat yang gagal salah satu butir di atas ditulis ulang, lalu diperiksa kembali.
  - Hasil: lulus — naskah dibaca ulang kalimat demi kalimat; temuannya ada di butir 32, 33, 37, 38, 43, 58.

## H. Lintas bab dan berkas acuan
- [x] Satu baris keadaan masuk dan keluar ditulis untuk setiap bab dari Bab 1 sampai bab ini; keluar bab n cocok dengan masuk bab n+1.
  - Hasil: terbuka: butir masuk-keluar Bab 5 sudah ditulis di `Progres.md`, belum dipindahkan ke `Kesinambungan.md` (menunggu ACC).
- [x] `Kesinambungan.md`, `CharacterBible.md`, `Progres.md`, dan `Teknik.md` dibaca ulang setelah revisi; catatan yang bertentangan dengan naskah ditandai untuk editor, bukan diubah diam-diam.
  - Hasil: terbuka: `Kesinambungan.md`, `CharacterBible.md`, `Teknik.md`, `Kekuatan.md` belum diperbarui; sesuai aturan, pencatatan nama dilakukan setelah ACC. `Progres.md` sudah.
- [x] Konflik antara aturan lama dan naskah ACC ditandai untuk editor (Pedoman, “Proses editorial yang disepakati”); penulis naskah tidak memilih sendiri di antara keduanya.
  - Hasil: lulus — tidak ada pertentangan baru antara aturan lama dan naskah ACC pada bab ini.
- [x] Hasil seluruh butir dicatat dalam daftar temuan internal: lulus, temuan beserta lokasi, perbaikan, dan hasil uji ulang. Status “lulus pemeriksaan” tidak sama dengan ACC.
  - Hasil: lulus — berkas ini daftar temuannya; catatan naratif ada di `Temuan-005-catatan.md`.

## Audit ketegasan adegan kekerasan — wajib
- [x] Tidak ada eufemisme atau ungkapan lunak yang menyamarkan luka, mutilasi, atau kematian yang benar-benar terjadi.
  - Hasil: lulus — kematian dinyatakan terbuka: tulang rusuk tertembus, leher dipotong, “sudah mati sebelum pedang ditarik keluar”.
- [x] Sebutkan secara tepat bagian tubuh yang terkena dan akibat serangan; jangan mengganti luka fatal dengan “berhenti melawan” atau frasa kabur lain.
  - Hasil: lulus — bagian tubuh disebut tepat di setiap luka, termasuk pergelangan sampai pertengahan hasta.
- [x] Jika anggota tubuh terputus, kepala terpenggal, leher terputus, tubuh tertembus, tulang patah, atau tokoh tewas, nyatakan akibat tersebut secara eksplisit sesuai kejadian.
  - Hasil: lulus — tidak ada anggota tubuh terputus; tubuh tertembus dinyatakan “sampai pangkal”; kematian dinyatakan.
- [x] Bedakan luka ringan, luka berat, luka fatal, dan kematian; jangan membuat pembaca menebak tingkat akibatnya.
  - Hasil: lulus — luka ringan, berat, fatal, dan kematian dibedakan.
- [x] Pastikan detail kekerasan relevan dengan koreografi, rasa sakit, kemampuan bertarung, sebab-akibat, dan konsekuensi; hindari gore dekoratif yang tidak menambah pemahaman.
  - Hasil: lulus — setiap rincian kekerasan dipakai untuk koreografi, rasa sakit, atau sebab-akibat.
- [x] Terapkan pemeriksaan yang sama kepada seluruh tokoh dan seluruh adegan, bukan hanya contoh kalimat yang dikoreksi penulis.
  - Hasil: lulus — pemeriksaan yang sama dikenakan pada semua tokoh dan semua adegan.

## Rujukan Pedoman yang dipakai bab ini — wajib, minimal 8

Satu baris untuk satu aturan yang benar-benar dipakai pada naskah ini: nomor baris di `Novel/Pedoman.md`, lalu kutipan harfiah dari baris itu. Gerbang mencocokkan kutipan dengan isi berkas, jadi bagian ini tidak dapat diisi tanpa membuka Pedoman.

- :017 “Kewajiban membaca repositori sebelum setiap pekerjaan — aturan wajib”
- :053 “Variasi struktur konflik antar bab — wajib. Sebelum menyusun konflik utama, bandingkan bentuk”
- :110 “Uji “enak dibaca” — wajib untuk setiap bab dan setiap revisi”
- :124 “Kata benda yang berdiri sendiri padahal orang menyebutnya lengkap. “Ambang” seorang diri terdengar”
- :128 “Kalimat yang butuh tafsir. Larangan editor 24 Desember 2026: “berhenti menulis kalimat yang butuh”
- :129 “Kalimat padat yang memutus rantai sebabnya. Memadatkan kalimat sampai sebab dan akibatnya terlepas”
- :131 “Pemeriksaan mekanis tidak menggantikan uji ini. Menghitung tanda petik, spasi, konjungsi, dan”
- :237 “Setiap adegan aksi wajib punya paling sedikit satu bunyi dan satu warna atau gerak.”
- :566 “Setiap kalimat harus memiliki makna yang jelas pada pembacaan pertama. Pembaca tidak boleh dipaksa”
- :573 “Akhiran “-nya” harus punya satu rujukan. Pada “bahunya”, “lengannya”, “tangannya”, “lukanya”,”
- :574 “Sebutan umum hanya untuk tokoh yang belum bernama atau belum dikenali. “Anak itu”, “bocah itu”,”
- :685 “Setiap kalimat harus utuh maknanya pada pembacaan pertama. Jangan hilangkan objek atau keterangan”
- :827 “Konjungsi “tetapi”, “dan”, “serta”, “sedangkan”, dan “melainkan” tidak boleh diletakkan di awal”
- :831 “Unsur yang sederajat ditulis sejajar bentuknya. Bila unsur pertama berupa kata kerja berimbuhan”
- :837 “Ketegasan penggambaran kekerasan — keputusan penulis”
