# Panduan pemasangan dan teknis

Panduan lengkap untuk memasang, mengisi soal, dan merawat aplikasi. Gambaran singkat dan riwayat versi ada di [README](../README.md).

Kode versi berupa tanggal di bawah (misalnya 20261229a) dipakai sampai 29 Desember 2026. Sejak 30 Desember 2026 versi memakai nomor, mulai dari 2.3.0.

## Cara kerja keamanan (singkat)

- Kode keluarga tidak pernah dikirim ke server. Aplikasi mengubahnya menjadi hash SHA-256, dan hash itulah alamat data keluarga di Firestore. Daftar keluarga tidak bisa dibaca siapa pun, jadi orang yang tidak tahu kode tidak bisa menemukan datanya.
- Perangkat anak masuk secara anonim: boleh membaca soal dan menulis progres, tidak boleh menghapus data atau mengubah soal.
- Hanya akun email pemilik keluarga yang boleh menghapus data anak dan mengunggah soal.
- Karena kode keluarga adalah kuncinya, **pilih kode yang panjang dan sulit ditebak**, minimal 10 karakter. Contoh: tiga kata acak dan angka, seperti `jeruk-biru-meja-72`. Jangan pakai nama anak atau tanggal lahir.

## A. Menyiapkan Firebase (sekitar 15 menit, sekali saja)

1. Buka <https://console.firebase.google.com>, masuk dengan akun Google, pilih **Add project**, beri nama (misalnya `matematika-keluarga`). Google Analytics boleh dimatikan.
2. Menu **Build > Authentication > Get started**. Di tab **Sign-in method**, aktifkan dua metode:
   - **Email/Password**
   - **Anonymous**
3. Menu **Build > Firestore Database > Create database**. Pilih mode **production**, lokasi `asia-southeast2 (Jakarta)` atau yang terdekat.
4. Di Firestore, buka tab **Rules**. Hapus isinya, tempel seluruh isi file `firestore.rules` dari proyek ini, lalu klik **Publish**.
5. Buka **Project settings** (ikon roda gigi) > **General** > bagian **Your apps** > pilih ikon web `</>`. Beri nama aplikasi, tidak perlu centang Hosting, lalu **Register app**. Salin nilai `apiKey`, `authDomain`, `projectId`, dan `appId` dari `firebaseConfig` yang tampil, lalu isi ke file `js/firebase-config.js`. Nilai ini boleh ada di repositori publik; keamanan data dijaga oleh aturan di langkah 4.
6. Hanya jika nanti muncul error domain tidak diizinkan: di **Authentication > Settings > Authorized domains**, tambahkan `NAMAKAMU.github.io`.

## B. Menayangkan di GitHub Pages

1. Buat repositori baru di GitHub, misalnya `matematika-keluarga`. Untuk akun gratis, repositori harus **Public** agar bisa memakai Pages. Itu aman karena tidak ada soal IOB atau data anak di dalamnya.
2. Unggah semua file proyek ini ke repositori (isi folder ini, bukan folder `soal-iob-untuk-diunggah`). Pastikan `js/firebase-config.js` sudah terisi.
3. Di repositori: **Settings > Pages > Build and deployment > Source: Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu **Save**.
4. Tunggu satu sampai dua menit. Alamat situs: `https://NAMAKAMU.github.io/matematika-keluarga/`.

## C. Pertama kali dipakai

1. Di HP orang tua, buka alamat situs. Pilih **Orang tua? Masuk atau buat keluarga baru**. Isi kode keluarga (yang kamu karang), email, dan password, lalu tekan **Buat keluarga baru**. Catat kode keluarga di tempat aman.
2. Buka **Dashboard orang tua**. Di bagian **Soal tambahan**, unggah file soal IOB (`iob-prelim-1.json`, `iob-prelim-2.json`, dan seterusnya).
3. Di tablet anak, buka alamat situs yang sama, masukkan kode keluarga, lalu tambahkan nama anak. Setelah itu tablet langsung masuk ke profilnya.
4. Tambahkan alamat situs ke layar utama tablet (menu browser, **Tambahkan ke layar utama**) supaya mudah dibuka.

## D. Menambah soal

Soal tambahan adalah file `.json` dengan bentuk ini:

```json
{
  "nama": "iob-final",
  "judul": "IOB Final",
  "items": [
    { "id": 301, "t": "Bilangan", "l": 2, "s": "IOB Final",
      "q": "Teks soal ...", "o": ["A", "B", "C", "D"], "a": 1,
      "p": "Pembahasan ..." },
    { "id": 302, "t": "Geometri", "l": 3, "s": "IOB Final",
      "q": "Soal isian ...", "a": "40", "p": "Pembahasan ..." }
  ]
}
```

- `nama`: huruf kecil, angka, dan tanda minus. File dengan `nama` yang sama akan menggantikan yang lama.
- `id`: bilangan bulat unik. Soal publik memakai 1 sampai 36, bank OSN Latihan 1 memakai 1001 sampai 1112, OSN Latihan 2 memakai 1201 sampai 1240, OSN Liburan (latihan harian) memakai 1301 sampai 1472, OSN Final Liburan memakai 1501 sampai 1550, IOB Prelim 1 memakai 101 sampai 120, Prelim 2 memakai 201 sampai 220, Prelim 3, Final, Challenge, dan Rising Star memakai 301, 401, 501, dan 601, IMC memakai 701 sampai 725 (lalu IMC Latihan Des 2026 2001 sampai 2033, IMC Persiapan Akhir 2101 sampai 2140, dan Simulasi Final IMC 2201 sampai 2250), dan JSO memakai 801 sampai 830. Pakai rentang baru untuk tiap berkas (misalnya 301, 401).
- `t` topik, `l` tingkat (1 mudah, 2 sedang, 3 sulit), `s` sumber. Sumber yang diawali `OSN` otomatis masuk ke simulasi **OSN-K SD** (pilihan ganda) dan **OSN-P SD** (isian), `IOB` ke simulasi **IOB Kelas 4**, `IMC` ke simulasi **IMC Level 2**, dan `JSO` ke simulasi **JSO Level 2**. Simulasi OSN hanya memakai soal bersumber `OSN`.
- Pilihan ganda: `o` berisi pilihan dan `a` adalah nomor jawaban benar, mulai dari 0. Isian singkat: tanpa `o`, dan `a` berupa teks.
- `g` (opsional) berisi gambar dalam format SVG.

Soal buatan sendiri yang boleh publik bisa ditambahkan ke `js/soal-publik.js`. Soal milik pihak lain sebaiknya hanya lewat unggahan di atas.

## E. Pengaturan simulasi

Jumlah soal dan waktu tiap simulasi ada di daftar `SIMS` di bagian atas `js/app.js`. Ubah sesuai panduan resmi tiap lomba. OSN-K (30 pilihan ganda, 60 menit) dan OSN-P (20 isian, 60 menit) mengikuti panduan OSN SD 2026. Angka IOB masih perkiraan.

Di atas daftar simulasi ada pilihan **Hanya soal yang belum dijawab benar**. Bila dicentang, simulasi hanya mengambil soal yang belum pernah dijawab atau jawaban terakhirnya salah. Kalau semua soal simulasi itu sudah dijawab benar, tombol Mulai diganti pesan bahwa semuanya sudah benar. Pilihan ini tersimpan di perangkat masing-masing.

Di **Dashboard orang tua**, kartu tiap anak punya tombol **Riwayat soal yang pernah salah**. Isinya semua soal yang pernah dijawab salah minimal sekali, termasuk yang sekarang sudah benar: berapa kali salah dan benar, status sekarang, tanggal salah terakhir, serta jawaban dan pembahasannya. Bisa disaring (masih salah atau sudah benar, per kelompok soal seperti IMC Final Des 2026 atau Liburan OSN Des 2026, per topik) dan diurutkan (paling sering salah, terakhir salah, topik, kelompok soal). Kelompok soal diambil dari sumber soal (`s`), dan tiap pilihan kelompok menunjukkan jumlah soal pernah salahnya. Tanggal salah terakhir baru dicatat mulai versi 20261219b. Mulai versi 20261220a, jawaban salah yang dipilih anak juga dicatat (huruf pilihan untuk pilihan ganda, teks untuk isian, atau "tidak dijawab" bila waktu habis), maksimal 3 jawaban salah terakhir per soal beserta tanggal dan jamnya, di semua mode: latihan, rencana OSN, tugas harian, simulasi, dan Simulasi Final. Jawaban sebelum versi itu tidak tersimpan, jadi tidak bisa ditampilkan. Data ini ada di `q[id].j` pada dokumen anak; aturan Firestore tidak perlu diubah.

### Simulasi Final

Simulasi Final adalah simulasi dengan soal baru dan **tanpa pembahasan**. Setelah selesai, anak hanya melihat nilainya (0 sampai 100), jumlah benar, dan nilai per materi. Soal, kunci, dan pembahasannya tidak ditampilkan ke anak. Orang tua bisa melihat soal yang salah lewat **Riwayat soal yang pernah salah** di dashboard.

- Soalnya diunggah lewat **Soal tambahan** di dashboard, dengan `nama` file yang diawali `final-` (contoh: `final-imc-des-2026`). Soal dari file seperti itu hanya dipakai di Simulasi Final dan tidak muncul di latihan per topik, simulasi biasa, rencana OSN, atau "Ulangi soal yang salah".
- Soal dicocokkan ke kompetisi menurut awalan sumber `s`, sama seperti simulasi biasa (misalnya `IMC Final Des 2026` masuk ke IMC). Kolom opsional `k` berisi nama materi untuk nilai per materi.
- Di **Dashboard orang tua**, kartu **Simulasi Final** berisi daftar kompetisi (IMC, OSN-K, OSN-P, IOB, JSO). Hanya kompetisi yang dicentang yang tampil di menu anak. Bila tidak ada yang dicentang, menu Simulasi Final tidak tampil. Pengaturan ini tersimpan di Firestore (dokumen `bank/_final`), jadi berlaku di semua perangkat.
- Tiap simulasi mengambil soal yang belum pernah dijawab anak itu, berurutan menurut `id`, lalu diacak urutannya. Jadi 50 soal final IMC cukup untuk dua simulasi penuh (2201 sampai 2225, lalu 2226 sampai 2250). Bila soal baru tinggal sedikit, simulasi memakai sisanya saja dan waktunya disesuaikan. Bila sudah habis, anak bisa mengulang dengan soal lama.
- Jumlah soal dan waktu tiap kompetisi ada di daftar `FINALS` di bagian atas `js/app.js` (IMC: 25 soal, 45 menit).

## F. Rencana belajar OSN

Beranda anak menampilkan kartu **Latihan minggu ini** dari rencana belajar OSN 2027 (36 minggu, mulai 21 Desember 2026). Kartu itu menyebut materi dan latihan minggu itu, tombol latihan berisi soal yang cocok dengan materinya, dan tombol simulasi pada minggu yang memintanya. Anak bisa melihat minggu sebelumnya dan berikutnya.

- Soal dipilih dari topik minggu itu, lalu disaring dengan tingkat dan kata kunci (misalnya "lingkaran"). Bila hasil saringan kurang dari 3 soal, semua soal topik itu dipakai. Soal yang belum dijawab benar didahulukan, lalu diurutkan dari yang mudah.
- Minggu "topik terlemah" memakai topik dengan persentase benar terendah (minimal 5 jawaban).
- Selama libur sekolah 21 Desember 2026 sampai 3 Januari 2027, kartu itu diganti **Tugas hari ini**: 14 hari yang menutup semua silabus, dengan tes awal (simulasi OSN-K) di hari pertama dan tes akhir (simulasi OSN-K dan OSN-P) di hari terakhir. Hari ditandai ✓ bila latihannya, atau simulasinya pada hari tes, sudah dikerjakan. Dashboard orang tua menampilkan berapa hari yang sudah selesai. Mulai 4 Januari kartu kembali ke rencana mingguan.
- Program liburan direvisi 21 Desember 2026 setelah tes awal: pecahan jadi dua hari (hari 4 konsep, hari 5 operasi), pola pindah ke hari 11 bersama pengukuran, statistika (hari 12) bukan hari ringan, dan hari 13 ditambah kuis ulang topik lemah. Revisi ini butuh `osn-liburan.json` versi 21 Desember (224 soal) diunggah ulang.
- Soal latihan harian liburan ada di file soal tambahan `osn-liburan.json`. Setiap soalnya punya kolom tambahan `h` (hari ke-2 sampai 13). Tombol latihan pada kartu hari itu memakai soal hari itu, yang belum pernah dikerjakan lebih dulu. Soal itu baru muncul di latihan per topik dan simulasi lain setelah harinya tiba.
- Tes akhir hari ke-14 memakai soal final baru dari `final-osn-liburan.json` (30 pilihan ganda dan 20 isian, sumber diawali `OSN`), tanpa pembahasan. Tombolnya baru aktif pada tanggal tes dan tidak perlu dicentang dulu di Simulasi Final. Bila file itu belum diunggah, kartu memakai simulasi biasa.
- Isi rencana ada di `js/rencana-osn.js` (`RENCANA` untuk mingguan, `LIBUR` untuk program liburan). Tanggalnya masih perkiraan dari jadwal OSN 2026. Bila jadwal OSN 2027 berbeda, ubah `MULAI` di file itu.

## G. Catatan

- Biaya: untuk pemakaian keluarga, Firebase (paket gratis Spark) dan GitHub Pages gratis.
- Aplikasi bisa dipakai tanpa internet (lihat bagian H).
- Jika kode keluarga hilang, data lama tidak bisa dibuka lagi. Simpan kodenya.
- Aturan Firestore dan alur aplikasi diuji dengan backend tiruan, belum dengan emulator Firebase. Setelah setup, cek cepat: (1) tablet anak tidak menampilkan tombol dashboard, (2) kode yang salah ditolak, (3) progres anak muncul di dashboard orang tua.
- Jika tulisan di tablet tampak lambat saat pertama dibuka, itu normal: font dan Firebase dimuat dari internet.
- Kode keluarga yang sudah tersimpan di perangkat dicek dari salinan di perangkat, jadi data anak langsung dimuat tanpa menunggu server.
- Mode aman: bila aplikasi masih di "Menghubungkan…" setelah 20 detik, aplikasi memuat ulang sekali tanpa cache di perangkat dan dengan long polling. Mode ini berlaku 3 hari di perangkat itu, lalu mode biasa dicoba lagi. Mode aman tidak dipakai bila HP sedang offline saat aplikasi dibuka, karena tanpa cache di perangkat data tidak bisa dibuka offline. Jawaban yang belum terkirim tetap aman di salinan localStorage (bagian H). Orang tua bisa mematikannya di dashboard (tombol "Matikan mode aman").

## H. Aplikasi di HP dan pemakaian offline (PWA)

Mulai versi 20261226a, situs ini adalah PWA: bisa dipasang di layar utama HP dan dibuka tanpa internet.

- **Syarat:** buka situs sekali di HP itu saat ada internet, masukkan kode keluarga, pilih nama anak, dan tunggu beranda tampil. Sejak itu aplikasi, soal tambahan, dan data anak tersimpan di HP.
- **Memasang:** di Chrome Android, menu ⋮ > **Tambahkan ke layar utama** (atau **Instal aplikasi**). Di iPhone/iPad (Safari), tombol Bagikan > **Tambahkan ke Layar Utama**. Di iPhone, aplikasi di layar utama menyimpan datanya terpisah dari Safari, jadi buka sekali dari ikon itu saat online dan masukkan kode keluarga lagi.
- **Offline:** bar di atas halaman menulis "Sedang offline". Latihan, rencana OSN, simulasi, dan Simulasi Final tetap jalan. Jawaban tersimpan di HP dan dikirim otomatis begitu tersambung internet; status di beranda menulis "Tersimpan di HP, dikirim saat online".
- **Yang tidak bisa offline:** membuka aplikasi pertama kali di HP baru, masuk sebagai orang tua, mengunggah soal, dan Tes koneksi.
- **Cara kerjanya:**
  - `sw.js` (service worker) menyimpan file aplikasi dan modul Firebase di HP. Halaman utama diambil dari internet dulu, lalu dari HP bila internet mati atau lebih dari 4 detik. File berversi (`?v=`) dan Firebase diambil dari HP.
  - Data anak dan soal tambahan disimpan oleh cache Firestore di HP (seperti sebelumnya).
  - Setiap kiriman jawaban juga disalin ke localStorage (`mat.antre`) sampai server menerimanya. Salinan ini menjaga jawaban di mode aman, di tab kedua, atau bila aplikasi ditutup sebelum online. Saat profil anak dibuka lagi, jawaban di salinan yang belum ada di data dikirim ulang. Data anak terakhir dari server juga disalin (`mat.salinan`) supaya tampilan offline tidak memakai data lama.
- **Merilis versi baru:** lihat "Merilis versi baru" di [README](../README.md). Setelah di-merge, HP yang online mengunduh versi baru di latar belakang. Bila aplikasi sedang terbuka, bar di atas menawarkan **Muat ulang** (tidak saat anak sedang mengerjakan soal). Membuka aplikasi saat online selalu memakai versi terbaru.
- Bila mengganti versi Firebase (`firebasejs/12.19.0`), ubah juga alamatnya di `sw.js`.

## I. Tampilan menu, poin, materi singkat, dan perkalian (versi 20261227b)

- **Tampilan** mengikuti Arena Matematika: latar ungu tua dengan aksen hijau muda dan kartu menu berwarna. Beranda anak berisi kartu level dan poin, lalu menu: **Tugas hari ini** (setelah 3 Januari menjadi **Latihan minggu ini**), **Latihan topik** (termasuk Ulangi soal yang salah, yang mulai versi 20261229a bisa dipilih per topik beserta jumlah soal salahnya), **Simulasi**, **Simulasi Final** (hanya bila orang tua mencentang kompetisi), **Perkalian 1–10**, dan **Prestasiku** (poin mingguan, lencana, dan perkembangan per topik). Kartu level di beranda juga menunjukkan poin minggu ini (Senin sampai Minggu) dibanding minggu lalu dengan kalimat penyemangat, dan Prestasiku menunjukkan poin per hari minggu ini serta poin per minggu 8 minggu terakhir. Tombol kembali di HP kembali ke menu; selama mengerjakan soal tombol itu tidak menutup latihan (pakai tombol Keluar).
- **Poin** disimpan per hari di `days[tanggal].p` pada dokumen anak, jadi ikut tersinkron dan bekerja offline seperti data lain. Aturan Firestore tidak berubah. Hari dari versi lama (belum punya `p`) dihitung 10 poin per jawaban benar.
  - Latihan: benar mudah 10, sedang 15, sulit 20; belum tepat 2 (sudah mencoba); benar 3 kali beruntun atau lebih +5 kombo; selesai latihan +10, semua benar +20. Mulai versi 20261228d, soal yang sudah pernah dijawab benar (di latihan, tugas, rencana, atau simulasi) hanya dapat separuh poin benar, dibulatkan ke atas (5, 8, 10); bonus kombo dan bonus sesi tetap. Poin perkalian diatur sendiri, lihat bagian Perkalian di bawah.
  - Simulasi dan Simulasi Final: poin jawaban dihitung di akhir (tanpa memperlihatkan soal mana yang benar), selesai +30, semua benar +20.
  - Tugas hari ini selesai (program liburan): bonus 50, sekali sehari (`days[tanggal].tb`). Membaca materi singkat: 10 per materi per hari (`days[tanggal].m`).
  - Level: perlu 50 × L × (L − 1) poin untuk Level L. Angka-angka ini ada di bagian "poin dan level" di `js/app.js`.
- **Materi singkat** ada di `js/materi.js`, satu halaman per hari program liburan (ide penting, contoh, coba sendiri dengan jawaban tersembunyi, hal yang perlu diwaspadai). Diringkas dari materi belajar bersama orang tua untuk anak kelas 4. Tombolnya ada di kartu Tugas hari ini. Setelah liburan, kartu Latihan minggu ini menampilkan materi yang topiknya sama dengan topik minggu itu.
- **Perkalian 1–10**: anak memilih 5, 7, atau 10 soal (yang belum benar minggu ini dulu, lalu yang belum hijau, lalu sisanya; tanpa pasangan yang sama dalam satu ronde), menjawab dengan papan angka di layar (isian, bukan pilihan ganda; keyboard laptop juga bisa). Waktu dihitung per soal. Poin benar: kurang dari 3 detik 10, 3–5 detik 7, sampai 10 detik 4, lebih lama 2. Mulai versi 2.4.0, pasangan yang sudah pernah benar dapat separuh poin kecepatan (dibulatkan ke atas) hanya bila menyamai atau memecahkan waktu tercepatnya (`t`, dibandingkan per 0,1 detik); bila lebih lambat hanya 1 poin. Ronde semua benar +10, sekali sehari (`days[tanggal].kb`).
  - **Tabel mingguan** (mulai versi 2.5.0, berlaku mulai Senin 4 Januari 2027, `KALI_MINGGUAN` di `js/app.js`): tabel anak dan pembanding poin memakai waktu tercepat minggu ini, jadi kosong lagi tiap Senin tanpa menghapus data. Rekor tiap minggu disimpan di `mg` per pasangan: `{ "2027-01-04": 2100 }` (kunci = tanggal Senin, nilai = ms, 0 = muncul tetapi belum benar). Data sebelum `mg` ada dianggap rekor minggu 28 Desember 2026. Pasangan yang sudah pernah benar dapat separuh poin saat pertama kali benar di minggu itu. Rekor sepanjang waktu (`t`) tetap dipakai untuk lencana dan ditampilkan di dashboard orang tua, bersama perbandingan per minggu.
  - Data per pasangan disimpan di `q["kali3x7"]` (bilangan kecil dulu, jadi 3 × 7 dan 7 × 3 satu data): `n` muncul, `b` benar, `s` salah, `t` waktu benar tercepat (ms), `r` waktu terakhir, `last`, `w`. Kunci `kali…` dilewati di daftar soal dan riwayat salah. Jumlah jawaban perkalian per hari di `days[tanggal].x`.
  - **Dashboard orang tua** menampilkan tabel 10 × 10 di kartu tiap anak, cermin (7 × 8 = 8 × 7), menurut waktu benar tercepat: hijau kurang dari 3 detik, kuning 3–5 detik, oranye lebih dari 5 sampai 10 detik, merah belum pernah benar atau lebih dari 10 detik, abu-abu belum pernah muncul. Angka di kotak = detik tercepat. Anak juga bisa melihat tabelnya di menu Perkalian.
- "Hari berturut-turut" sekarang juga menghitung hari yang hanya berisi latihan perkalian.

## J. Dashboard orang tua (versi 20261228a)

- Dashboard orang tua sekarang berupa menu dengan tampilan yang sama: **Performa anak**, **Pengaturan**, dan **Soal tambahan**. Tombol kembali di HP kembali ke menu dashboard.
- **Performa anak**: pilih nama anak di atas (bawaan Khansa, atau anak terakhir yang dipilih di perangkat itu). Isinya rencana OSN atau tugas liburan anak itu, angka ringkas, **ringkasan 7 hari terakhir** (per hari: soal dikerjakan, soal benar beserta persentase, dan total poin, ditambah baris jumlah; soal perkalian ditulis terpisah sebagai +×), **poin per minggu (Senin sampai Minggu) 8 minggu terakhir**, per topik, tabel perkalian, simulasi, sesi latihan, dan tombol Riwayat soal yang pernah salah.
- **Hitung ulang poin** (versi 2.4.0): muncul di bawah ringkasan 7 hari bila ada hari sampai 30 Desember 2026 dengan lebih dari 55 soal perkalian, dan hilang sendiri setelah hari itu keluar dari ringkasan. Hasilnya perkiraan (rumusnya di `poinUlang` di `js/app.js`). Yang disimpan hanya selisihnya di `days[tanggal].kor` (nol atau negatif). Poin asli `p` tidak berubah, dan perangkat anak tidak pernah menulis `kor`.
- **Pengaturan**: kode keluarga, Tes koneksi, mode aman, centang Simulasi Final, hapus data anak, dan keluar akun orang tua.
- **Soal tambahan**: daftar file soal, hapus, dan unggah file `.json`.

### K. Macet di "Menghubungkan…" (versi 20261228f)

Saat dibuka, Firebase Auth memeriksa akun yang tersimpan ke server login Google. Bila jaringan lambat, pemeriksaan ini bisa sampai 30 detik, dan selama itu akun belum terbaca. Dulu aplikasi menyerah setelah 8 + 15 detik, lalu memuat ulang ke mode aman setelah 20 detik, sehingga pemeriksaan tidak pernah selesai dan muncul "Penyimpanan tidak bisa dibuka (unavailable)". Sekarang aplikasi menunggu sampai 40 detik, tidak masuk sebagai tamu sebelum akun terbaca (supaya akun orang tua di HP itu tidak tergantikan), dan tidak pindah ke mode aman selama masih menunggu server login.
