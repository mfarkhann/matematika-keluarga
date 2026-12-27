// Materi singkat untuk anak, satu halaman per hari program liburan (hari 1 sampai 14).
// Diringkas dari materi belajar bersama orang tua (materi-liburan-osn.html), ditulis untuk anak kelas 4.
// Setiap hari: ide penting, contoh dengan pembahasan, soal "coba sendiri" (jawaban disembunyikan), dan hal yang perlu diwaspadai.
// Isi berupa HTML buatan sendiri (bukan dari pengguna), jadi aman ditampilkan apa adanya.

const LINGKARAN = `<svg viewBox="0 0 220 170" role="img" aria-label="Bagian lingkaran: pusat, jari-jari, diameter, tali busur, busur" style="max-width:300px">
<circle cx="90" cy="85" r="70" fill="none" stroke="currentColor" stroke-width="2"/>
<circle cx="90" cy="85" r="3" fill="currentColor"/><text x="96" y="100" font-size="11" fill="currentColor">pusat</text>
<line x1="20" y1="85" x2="160" y2="85" stroke="#5fd3ff" stroke-width="3"/><text x="28" y="80" font-size="11" fill="#5fd3ff">diameter</text>
<line x1="90" y1="85" x2="90" y2="15" stroke="#c8f43c" stroke-width="3"/><text x="95" y="45" font-size="11" fill="#c8f43c">jari-jari</text>
<line x1="40" y1="134" x2="145" y2="128" stroke="#ffa94d" stroke-width="3"/><text x="62" y="124" font-size="11" fill="#ffa94d">tali busur</text>
<path d="M 145 128 A 70 70 0 0 0 160 85" fill="none" stroke="#ff6b81" stroke-width="5"/><text x="166" y="118" font-size="11" fill="#ff6b81">busur</text>
</svg>`;

const PITA = `<svg viewBox="0 0 240 132" role="img" aria-label="Pita pecahan: 1, setengah, sepertiga, seperempat, seperenam" style="max-width:320px">
${[[1, "1"], [2, "1/2"], [3, "1/3"], [4, "1/4"], [6, "1/6"]].map(([n, t], r) => Array.from({ length: n }, (_, i) =>
    `<rect x="${4 + i * 232 / n}" y="${4 + r * 25}" width="${232 / n}" height="21" rx="3" fill="${["#c8f43c", "#5fd3ff", "#ffd24a", "#ff9fb2", "#b79bff"][r]}" stroke="#16133d" stroke-width="2"/>` +
    (i === 0 ? `<text x="${4 + 116 / n}" y="${19 + r * 25}" font-size="11" font-weight="700" text-anchor="middle" fill="#16133d">${t}</text>` : "")).join("")).join("")}
</svg>`;

const TES = {
  ide: [
    "Tes ini untuk tahu topik mana yang sudah kuat dan mana yang perlu dilatih. Bukan nilai rapor, jadi tenang saja.",
    "Siapkan kertas coretan dan pensil. Kerjakan sendiri, tanpa bantuan.",
    "Waktunya 60 menit. <b>Pakai semua waktunya.</b> Kalau sudah selesai lebih cepat, periksa lagi soal yang kamu ragukan.",
    "Baca soal dua kali. Garis bawahi apa yang ditanya: banyaknya, sisanya, atau yang paling kecil?",
    "Soal yang sulit dilewati dulu, nanti kembali lagi. Jangan habiskan waktu di satu soal."
  ],
  awas: ["Tergesa-gesa lalu salah baca soal.", "Lupa mengecek jawaban yang sudah dipilih."]
};

export const MATERI = {
  1: Object.assign({ j: "Tes awal: siap-siap ujian", e: "🧭" }, TES),
  2: {
    j: "Bilangan: hitung cepat, faktor, kelipatan, prima", e: "🔢",
    ide: [
      "<b>Nilai tempat:</b> 4.725 = 4 ribuan + 7 ratusan + 2 puluhan + 5 satuan. Angka 7 bernilai 700.",
      "<b>Hitung cepat:</b> × 5 sama dengan × 10 lalu ÷ 2. × 25 sama dengan × 100 lalu ÷ 4. × 9 sama dengan × 10 lalu dikurangi bilangan itu.",
      "<b>Faktor</b> adalah bilangan yang membagi habis. Cari berpasangan: 36 = 1×36 = 2×18 = 3×12 = 4×9 = 6×6. Jadi faktor 36 ada 9.",
      "<b>Kelipatan</b> adalah hasil kali: kelipatan 6 adalah 6, 12, 18, 24, …",
      "<b>Bilangan prima</b> punya tepat 2 faktor: 1 dan dirinya sendiri. 1 bukan prima. 2 satu-satunya prima genap.",
      "<b>Habis dibagi 3 atau 5:</b> hitung kelipatan 3, tambah kelipatan 5, lalu <b>kurangi kelipatan 15</b> karena terhitung dua kali. Dari 1 sampai 100: 33 + 20 − 6 = 47."
    ],
    contoh: [
      ["48 × 25 = …", "48 × 100 ÷ 4 = 4.800 ÷ 4 = 1.200."],
      ["Berapa banyak faktor dari 48?", "Pasangannya 1×48, 2×24, 3×16, 4×12, 6×8. Ada 5 pasangan, jadi 10 faktor."]
    ],
    coba: [
      ["125 × 16 = …", "2.000. Pecah 16 = 8 × 2: 125 × 8 = 1.000, lalu × 2."],
      ["Ada berapa bilangan prima antara 20 dan 40?", "4, yaitu 23, 29, 31, 37."],
      ["Ada berapa bilangan dari 1 sampai 50 yang habis dibagi 2 atau 5?", "30. Kelipatan 2 ada 25, kelipatan 5 ada 10, kelipatan 10 ada 5: 25 + 10 − 5."]
    ],
    awas: ["1 bukan bilangan prima.", "51 bukan prima, karena 51 = 3 × 17.", "Pada soal \"habis dibagi 3 atau 5\", jangan lupa mengurangi yang terhitung dua kali."]
  },
  3: {
    j: "FPB dan KPK", e: "🌳",
    ide: [
      "<b>Pohon faktor:</b> pecah bilangan sampai ujungnya prima. 24 = 2 × 2 × 2 × 3. 36 = 2 × 2 × 3 × 3.",
      "<b>FPB:</b> ambil faktor prima yang sama, sebanyak yang paling sedikit. FPB(24, 36) = 2 × 2 × 3 = 12.",
      "<b>KPK:</b> ambil semua faktor prima, sebanyak yang paling banyak. KPK(24, 36) = 2 × 2 × 2 × 3 × 3 = 72.",
      "Soal <b>FPB</b>: membagi rata sebanyak-banyaknya, atau memotong sepanjang-panjangnya tanpa sisa.",
      "Soal <b>KPK</b>: kejadian berulang yang bertemu lagi, misalnya lampu berkedip atau jadwal bersamaan.",
      "Cek jawaban: FPB × KPK = hasil kali kedua bilangan. 12 × 72 = 864 = 24 × 36."
    ],
    contoh: [
      ["24 apel dan 36 jeruk dibagi ke kantong sebanyak-banyaknya, isi tiap kantong sama. Berapa kantong?", "Membagi rata sebanyak-banyaknya, jadi FPB(24, 36) = 12 kantong. Tiap kantong isi 2 apel dan 3 jeruk."],
      ["Lampu A berkedip tiap 6 detik, lampu B tiap 8 detik. Kapan berkedip bersamaan lagi?", "Bertemu lagi, jadi KPK(6, 8) = 24 detik kemudian."]
    ],
    coba: [
      ["FPB dan KPK dari 18 dan 30?", "FPB 6, KPK 90. Cek: 6 × 90 = 540 = 18 × 30."],
      ["Ani berenang tiap 4 hari, Budi tiap 6 hari. Bersama tanggal 2 Januari. Kapan bersama lagi?", "KPK(4, 6) = 12 hari, jadi 14 Januari."],
      ["Pita 48 cm dan 60 cm dipotong sama panjang, sepanjang-panjangnya. Berapa potongan semuanya?", "FPB = 12 cm. 48 ÷ 12 + 60 ÷ 12 = 4 + 5 = 9 potong."]
    ],
    awas: ["FPB tidak mungkin lebih besar dari bilangan terkecil. KPK tidak mungkin lebih kecil dari bilangan terbesar.", "Baca lagi pertanyaannya: yang ditanya banyak kantong, atau isi tiap kantong?"]
  },
  4: {
    j: "Pecahan 1: arti, senilai, membandingkan", e: "🍕",
    ide: [
      "<b>3/8</b> artinya satu benda dibagi jadi 8 potong sama besar, lalu diambil 3 potong. Penyebut = ukuran potongan. Pembilang = banyak potongan.",
      "Lihat pita di bawah: <b>makin besar penyebut, makin kecil potongannya</b>. Jadi 1/2 &gt; 1/3 &gt; 1/4 &gt; 1/6.",
      "<b>Pecahan senilai:</b> kali atau bagi atas dan bawah dengan bilangan yang sama. 1/2 = 2/4 = 3/6 = 4/8.",
      "<b>Membandingkan:</b> samakan penyebut, lalu bandingkan pembilang. 2/3 = 8/12 dan 3/4 = 9/12, jadi 3/4 lebih besar.",
      "<b>Mengurutkan pecahan dan desimal:</b> ubah semua ke desimal dulu. Ingat: 1/2 = 0,5 · 1/4 = 0,25 · 3/4 = 0,75 · 1/5 = 0,2 · 2/5 = 0,4 · 3/5 = 0,6 · 1/3 ≈ 0,33 · 2/3 ≈ 0,67.",
      "<b>Penyebut sama:</b> hanya pembilang yang dijumlah. 2/7 + 3/7 = 5/7. Penyebutnya tetap 7."
    ],
    gambar: PITA,
    contoh: [
      ["Urutkan dari yang terkecil: 2/3; 3/5; 0,7.", "Ubah ke desimal: 0,67; 0,6; 0,7. Urutannya 3/5; 2/3; 0,7."],
      ["Pecahan mana yang ada di antara 1/3 dan 1/2: 3/5, 2/5, 1/4, atau 1/6?", "1/3 ≈ 0,33 dan 1/2 = 0,5. Yang di antaranya hanya 2/5 = 0,4. Ingat, 1/4 lebih kecil dari 1/3."]
    ],
    coba: [
      ["Mana yang lebih besar, 3/4 atau 5/8?", "3/4, karena 3/4 = 6/8."],
      ["Urutkan dari yang terkecil: 0,5; 2/5; 3/4.", "2/5; 0,5; 3/4 (desimalnya 0,4; 0,5; 0,75)."],
      ["Rina menulis 1/3 + 1/3 = 2/6. Benar atau salah?", "Salah. Dua potong sepertiga adalah 2/3. Lagi pula 2/6 = 1/3, masa ditambah malah tetap?"]
    ],
    awas: ["Penyebut tidak ikut dijumlah: 1/2 + 1/4 bukan 2/6.", "Penyebut lebih besar bukan berarti pecahan lebih besar. 1/4 lebih kecil dari 1/3."]
  },
  5: {
    j: "Pecahan 2: jumlah, kurang, kali, bagi, persen", e: "➗",
    ide: [
      "<b>Kenapa penyebut tidak dijumlah?</b> Potongan 1/2 dan 1/4 beda ukuran. Potong dulu jadi ukuran sama: 1/2 = 2/4. Lalu 2/4 + 1/4 = 3/4.",
      "<b>Langkah:</b> (1) cari KPK penyebut, (2) ubah tiap pecahan, (3) jumlah atau kurangi pembilangnya saja, (4) sederhanakan.",
      "Contoh: 2/3 + 3/4 = 8/12 + 9/12 = 17/12 = 1 5/12.",
      "<b>Cek masuk akal:</b> hasil penjumlahan harus lebih besar dari tiap pecahan yang dijumlah.",
      "<b>Kali:</b> atas × atas, bawah × bawah. <b>Bagi:</b> kali dengan kebalikannya. 3/4 ÷ 1/2 = 3/4 × 2/1 = 1 1/2.",
      "<b>Persen</b> artinya per seratus. 30% dari 80 = 30/100 × 80 = 24. Diskon 25% = 1/4 harga."
    ],
    gambar: PITA,
    contoh: [
      ["2/3 + 3/4 = …", "Bukan 5/7! KPK(3, 4) = 12, jadi 8/12 + 9/12 = 17/12 = 1 5/12."],
      ["Harga sepatu Rp120.000 didiskon 25%. Berapa yang dibayar?", "25% = 1/4. Diskon 30.000. Bayar Rp90.000."]
    ],
    coba: [
      ["1/2 + 1/4 = …", "3/4."],
      ["5/6 − 1/4 = …", "7/12. Penyebut 12: 10/12 − 3/12."],
      ["Budi menulis 2/5 + 1/2 = 3/7. Apa jawaban yang benar?", "9/10. 4/10 + 5/10. (3/7 lebih kecil dari 1/2, jadi pasti salah.)"],
      ["1 1/2 × 2/3 = …", "1. Ubah 1 1/2 = 3/2, lalu 3/2 × 2/3 = 6/6 = 1."]
    ],
    awas: ["Jangan menjumlah penyebut, walaupun penyebutnya sudah sama (2/7 + 3/7 = 5/7, bukan 5/14).", "Ubah pecahan campuran ke pecahan biasa dulu sebelum mengali atau membagi."]
  },
  6: {
    j: "Bilangan negatif, operasi campuran, perbandingan", e: "🌡️",
    ide: [
      "<b>Garis bilangan:</b> ditambah bergerak ke kanan, dikurangi bergerak ke kiri. −3 + 5 = 2. 4 − 7 = −3.",
      "<b>Suhu:</b> −2°C naik 6 derajat jadi 4°C.",
      "<b>Urutan operasi:</b> (1) dalam kurung, (2) kali dan bagi dari kiri, (3) tambah dan kurang dari kiri.",
      "<b>Perbandingan, model bagian:</b> A : B = 2 : 3 artinya A 2 bagian, B 3 bagian. Jika jumlahnya 40, maka 5 bagian = 40, 1 bagian = 8.",
      "Jika yang diketahui <b>selisih</b>, pakai selisih bagian: 3 − 2 = 1 bagian."
    ],
    contoh: [
      ["24 − 6 × 3 + 12 ÷ 4 = …", "Kali dan bagi dulu: 18 dan 3. Lalu 24 − 18 + 3 = 9."],
      ["Umur adik : kakak = 2 : 3. Umur kakak 12 tahun. Umur adik?", "3 bagian = 12, jadi 1 bagian = 4. Adik 2 bagian = 8 tahun."]
    ],
    coba: [
      ["Suhu pagi −4°C, siang naik 9 derajat. Suhu siang?", "5°C."],
      ["50 − (8 + 12) ÷ 4 × 3 = …", "35."],
      ["Uang Ali : Budi = 3 : 5. Selisihnya Rp12.000. Uang Budi?", "Rp30.000. 2 bagian = 12.000, 1 bagian = 6.000."]
    ],
    awas: ["Kali dan bagi dikerjakan sebelum tambah dan kurang.", "Perhatikan: yang diketahui jumlah atau selisih?"]
  },
  7: {
    j: "Kombinatorika dan logika", e: "🌲",
    ide: [
      "<b>Daftar rapi:</b> tulis berurutan supaya tidak ada yang terlewat atau terulang.",
      "<b>Aturan perkalian:</b> 3 baju dan 4 celana = 3 × 4 = 12 pasangan.",
      "<b>Koin dilempar 3 kali:</b> tiap lemparan punya 2 hasil, jadi 2 × 2 × 2 = 8 hasil. Bukan 3 × 3.",
      "<b>Angka 0</b> tidak boleh di depan bilangan.",
      "<b>Jabat tangan</b> setiap pasangan sekali: n × (n − 1) ÷ 2. 5 kota → 10 jalan, 6 titik → 15 garis.",
      "<b>Dibagi 2 atau tidak?</b> Jabat tangan Ani-Budi sama dengan Budi-Ani, jadi dibagi 2. Kartu dari Ani ke Budi beda dengan dari Budi ke Ani, jadi tidak dibagi 2.",
      "<b>Tambah satu titik:</b> titik baru dihubungkan ke semua titik lama. 4 rumah ditambah 1 rumah: kabel bertambah 4."
    ],
    contoh: [
      ["Berapa bilangan 2 angka dari 1, 2, 3, 4 tanpa angka berulang?", "Puluhan 4 pilihan, satuan 3 pilihan: 4 × 3 = 12."],
      ["6 anak saling berjabat tangan sekali. Berapa jabat tangan?", "6 × 5 ÷ 2 = 15."]
    ],
    coba: [
      ["3 jenis roti dan 2 jenis minuman. Berapa paket roti + minuman?", "6."],
      ["Berapa bilangan 3 angka dari 0, 1, 2, 3 tanpa angka berulang?", "18. Ratusan 3 pilihan (bukan 0), puluhan 3, satuan 2."],
      ["6 titik, setiap dua titik dihubungkan garis. Jika ditambah 1 titik, garis bertambah berapa?", "Bertambah 6. Dari 15 jadi 21."]
    ],
    awas: ["Lupa membagi 2 pada jabat tangan, atau membagi 2 padahal urutan berbeda (kartu, ketua dan wakil).", "Menaruh angka 0 di depan."]
  },
  8: {
    j: "Geometri 1: keliling, luas, sudut, simetri", e: "📐",
    ide: [
      "<b>Keliling</b> = jumlah semua sisi.",
      "<b>Luas:</b> persegi s × s · persegi panjang p × l · segitiga alas × tinggi ÷ 2.",
      "<b>Sudut:</b> siku-siku 90°, garis lurus 180°, satu putaran 360°. Jumlah sudut segitiga 180°, segi empat 360°.",
      "<b>Jarum jam:</b> tiap angka 30°. Pukul 3.00 = 90°, pukul 4.00 = 120°.",
      "<b>Simetri lipat:</b> persegi 4, persegi panjang 2, segitiga sama sisi 3, jajar genjang 0.",
      "<b>Simetri putar:</b> persegi 4, persegi panjang 2, segitiga sama sisi 3, jajar genjang 2."
    ],
    contoh: [
      ["Dua sudut segitiga 50° dan 70°. Sudut ketiga?", "180° − 50° − 70° = 60°."],
      ["Keliling persegi panjang 30 cm, panjang 9 cm. Luasnya?", "p + l = 15, jadi l = 6. Luas 9 × 6 = 54 cm²."]
    ],
    coba: [
      ["Luas segitiga alas 12 cm, tinggi 7 cm?", "42 cm²."],
      ["Luas persegi 64 cm². Kelilingnya?", "32 cm (sisi 8 cm)."],
      ["Simetri lipat dan simetri putar jajar genjang?", "Lipat 0, putar 2."]
    ],
    awas: ["Tinggi segitiga harus tegak lurus alas, bukan sisi miring.", "Jajar genjang tidak punya simetri lipat. Coba lipat kertasnya!"]
  },
  9: {
    j: "Geometri 2: lingkaran dan daerah arsir", e: "⭕",
    ide: [
      "<b>Kenali bagian lingkaran</b> (lihat gambar): pusat, jari-jari (pusat ke tepi), diameter (tepi ke tepi lewat pusat), tali busur (tepi ke tepi, tidak harus lewat pusat), busur (garis lengkung).",
      "<b>Diameter = 2 × jari-jari.</b> Jari-jari 7 berarti diameter 14.",
      "<b>Keliling lingkaran</b> = π × diameter. <b>Luas</b> = π × r × r.",
      "Pakai π = 22/7 jika jari-jari kelipatan 7, dan 3,14 untuk yang lain. Ingat: r = 7 → keliling 44, luas 154.",
      "<b>Daerah arsir</b> = luas bangun besar − luas bagian yang tidak diarsir.",
      "<b>Bangun gabungan:</b> potong jadi bangun sederhana, lalu jumlahkan."
    ],
    gambar: LINGKARAN,
    contoh: [
      ["Lingkaran berjari-jari 7 cm. Keliling dan luasnya?", "Keliling 22/7 × 14 = 44 cm. Luas 22/7 × 7 × 7 = 154 cm²."],
      ["Lingkaran tepat di dalam persegi bersisi 14 cm. Luas persegi di luar lingkaran?", "196 − 154 = 42 cm²."]
    ],
    coba: [
      ["Jari-jari 9 cm. Diameternya?", "18 cm."],
      ["Keliling lingkaran berdiameter 20 cm (π = 3,14)?", "62,8 cm."],
      ["Luas setengah lingkaran berjari-jari 14 cm?", "308 cm² (lingkaran penuh 616)."]
    ],
    awas: ["Diameter tertukar dengan tali busur atau jari-jari.", "Rumus luas memakai jari-jari, bukan diameter."]
  },
  10: {
    j: "Geometri 3: kubus, balok, jaring-jaring", e: "🧊",
    ide: [
      "<b>Kubus:</b> 6 sisi, 12 rusuk, 8 titik sudut. Volume = s × s × s. Luas permukaan = 6 × s × s.",
      "<b>Balok:</b> volume = p × l × t. Luas permukaan = 2 × (pl + pt + lt).",
      "<b>Panjang semua rusuk balok</b> = 4 × (p + l + t).",
      "<b>1 liter = 1 dm³ = 1.000 cm³.</b>",
      "Pada <b>jaring-jaring kubus</b>, dua sisi yang berhadapan tidak pernah bersebelahan."
    ],
    contoh: [
      ["Balok 5 × 4 × 3 cm. Volume dan luas permukaannya?", "Volume 60 cm³. Luas permukaan 2 × (20 + 15 + 12) = 94 cm²."],
      ["Kubus dicat lalu dipotong jadi 27 kubus kecil. Berapa yang catnya 3 sisi?", "8, yaitu kubus di pojok."]
    ],
    coba: [
      ["Volume kubus rusuk 6 cm?", "216 cm³."],
      ["Akuarium 50 × 30 × 40 cm diisi penuh. Berapa liter?", "60 liter (60.000 cm³ ÷ 1.000)."],
      ["Luas permukaan kubus 150 cm². Rusuknya?", "5 cm (150 ÷ 6 = 25 = 5 × 5)."]
    ],
    awas: ["Volume memakai cm³, luas permukaan memakai cm².", "1 liter = 1.000 cm³, bukan 100 cm³."]
  },
  11: {
    j: "Pengukuran dan pola bilangan", e: "📏",
    ide: [
      "<b>Tangga satuan:</b> km, hm, dam, m, dm, cm, mm. Turun satu tangga × 10, naik ÷ 10.",
      "<b>Berat:</b> 1 kg = 1.000 g. <b>Waktu:</b> 1 jam = 60 menit, bukan 100.",
      "<b>Jarak</b> = kecepatan × waktu. <b>Debit</b> = volume ÷ waktu.",
      "<b>Liter dan cm³:</b> ubah ukuran bak ke dm dulu. 80 × 50 × 60 cm = 8 × 5 × 6 dm = 240 liter.",
      "<b>Pola selisih tetap:</b> suku ke-n = suku pertama + (n − 1) × selisih. Pola 3, 7, 11, …: suku ke-20 = 3 + 19 × 4 = 79.",
      "<b>Bilangan persegi</b> 1, 4, 9, 16: n × n. <b>Bilangan segitiga</b> 1, 3, 6, 10: n × (n + 1) ÷ 2."
    ],
    contoh: [
      ["Mobil melaju 60 km/jam selama 2 jam 30 menit. Jaraknya?", "2 jam 30 menit = 2,5 jam. 60 × 2,5 = 150 km."],
      ["Keran 6 liter per menit. Berapa lama mengisi 180 liter?", "180 ÷ 6 = 30 menit."]
    ],
    coba: [
      ["2 jam 15 menit = … menit", "135 menit."],
      ["Berangkat 07.45, perjalanan 1 jam 40 menit. Tiba pukul?", "09.25."],
      ["Suku ke-15 dari 5, 8, 11, …", "47 (5 + 14 × 3)."]
    ],
    awas: ["2 jam 30 menit bukan 2,3 jam, tetapi 2,5 jam.", "Pada pola, pakai (n − 1) × selisih, bukan n × selisih."]
  },
  12: {
    j: "Statistika: rata-rata, median, modus, diagram", e: "📊",
    ide: [
      "<b>Rata-rata</b> = jumlah semua data ÷ banyak data.",
      "<b>Median</b> = data tengah setelah <b>diurutkan</b>. Kalau datanya genap, rata-rata dua data tengah.",
      "<b>Modus</b> = data yang paling sering muncul.",
      "<b>Rata-rata dari tabel:</b> kalikan tiap nilai dengan banyak anaknya, jumlahkan, lalu bagi dengan <b>banyak anak</b>, bukan banyak baris tabel.",
      "<b>Kenaikan di diagram garis:</b> hitung selisih tiap dua titik berurutan. Titik paling tinggi belum tentu kenaikan paling besar."
    ],
    contoh: [
      ["Nilai 6 diperoleh 2 anak, nilai 7 diperoleh 5 anak, nilai 8 diperoleh 3 anak. Rata-ratanya?", "(12 + 35 + 24) ÷ 10 = 7,1. Bukan (6 + 7 + 8) ÷ 3."],
      ["Penjualan roti: 20, 25, 40, 45, 50. Kenaikan terbesar?", "Dari 25 ke 40 (naik 15). Hari terakhir paling tinggi, tetapi naiknya hanya 5."]
    ],
    coba: [
      ["Median dari 4, 9, 2, 7, 5, 8?", "6. Urut 2, 4, 5, 7, 8, 9; tengahnya (5 + 7) ÷ 2."],
      ["Rata-rata 4 ulangan 80. Nilai ulangan ke-5 berapa agar rata-ratanya 82?", "90 (5 × 82 − 4 × 80)."],
      ["Sepatu 33 ada 4 anak, 34 ada 10 anak, 35 ada 6 anak. Rata-ratanya?", "34,1 (682 ÷ 20)."]
    ],
    awas: ["Urutkan data dulu sebelum mencari median.", "Pada tabel, kalikan nilai dengan banyak anaknya."]
  },
  13: {
    j: "Aljabar sederhana: model timbangan", e: "⚖️",
    ide: [
      "<b>Kotak kosong</b> adalah bilangan yang dicari. 3 × □ + 7 = 40.",
      "<b>Model timbangan:</b> apa pun yang dilakukan di satu sisi, lakukan juga di sisi lain. Kurangi 7: 3 × □ = 33. Bagi 3: □ = 11.",
      "<b>Tiga bilangan berurutan</b> berjumlah S: yang tengah = S ÷ 3.",
      "<b>Soal dua benda:</b> bandingkan dua keterangan, lihat selisihnya.",
      "<b>Kepala dan kaki:</b> anggap semuanya ayam dulu, hitung kekurangan kaki, lalu bagi dengan selisih kaki."
    ],
    contoh: [
      ["2 pensil + 1 buku = Rp9.000. 1 pensil + 1 buku = Rp7.000. Harga pensil?", "Selisihnya 1 pensil = Rp2.000. Buku Rp5.000."],
      ["Ayam dan kambing: kepala 20, kaki 56. Berapa kambing?", "Semua ayam: 40 kaki. Kurang 16. 16 ÷ 2 = 8 kambing."]
    ],
    coba: [
      ["□ × 4 − 6 = 30. □ = …", "9."],
      ["Tiga bilangan berurutan berjumlah 48. Bilangan-bilangannya?", "15, 16, 17."],
      ["1/2 + 1/3 = …", "5/6."],
      ["Koin dilempar 4 kali. Berapa hasil yang mungkin?", "16 (2 × 2 × 2 × 2)."]
    ],
    awas: ["Kurangi dulu, baru bagi: 3 × □ + 7 = 40.", "Cek jawaban dengan memasukkannya kembali ke soal."]
  },
  14: Object.assign({ j: "Tes akhir: tunjukkan hasil belajarmu", e: "🏁" }, TES)
};
