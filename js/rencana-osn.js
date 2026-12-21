// Rencana belajar OSN 2027 Matematika SD (36 minggu). Sama dengan dokumen rencana untuk orang tua.
// Tanggal masih perkiraan dari jadwal OSN 2026. Bila panduan OSN 2027 terbit, cukup geser MULAI.
// Isi tiap minggu:
//   m = materi, x = latihan, t = topik di aplikasi
//   k = kata kunci per topik (soal dipilih bila teksnya memuat salah satu kata; bila soalnya terlalu sedikit, dipakai semua soal topik itu)
//   l = tingkat yang dipakai (kosong = semua), y = "pg" | "isian" (kosong = semua), n = jumlah soal per sesi (bawaan 10)
//   sim = simulasi yang disarankan ("OSN-K" | "OSN-P"), lemah = latihan topik terlemah ke-1/2/3, cek = titik cek
export const MULAI = "2026-12-21";
const SEMUA = ["Bilangan", "Pecahan", "Pola", "Geometri", "Pengukuran", "Statistika", "Kombinatorika", "Aljabar Sederhana", "Logika dan Cerita"];
export const FASE = ["", "Fondasi dan seleksi sekolah", "Seluruh materi silabus", "Gaya OSN-K (30 soal, 60 menit)", "Menuju OSN-P (isian singkat)", "Menuju Nasional (hanya bila lolos)"];
export const RENCANA = [
  { f: 1, m: "Tes awal; nilai tempat dan operasi hitung cepat", x: "Kerjakan 1 simulasi OSN-K untuk tes awal, lalu catat 3 topik terlemah", t: ["Bilangan"], l: [1, 2], sim: "OSN-K" },
  { f: 1, m: "Faktor, kelipatan, bilangan prima", x: "10 soal per sesi, mulai dari yang mudah", t: ["Bilangan"], k: { Bilangan: ["faktor", "kelipatan", "prima", "habis dibagi"] } },
  { f: 1, m: "FPB dan KPK, termasuk soal cerita (jadwal berulang, membagi rata)", x: "Soal cerita FPB dan KPK", t: ["Bilangan", "Logika dan Cerita"], k: { Bilangan: ["fpb", "kpk", "persekutuan", "kelipatan", "bersamaan", "bersama-sama"], "Logika dan Cerita": ["fpb", "kpk", "bersamaan", "bersama-sama", "sama banyak", "dibagi rata"] } },
  { f: 1, m: "Pecahan senilai, operasi pecahan, desimal, persen", x: "Membandingkan dan mengurutkan pecahan", t: ["Pecahan"] },
  { f: 1, m: "Pola bilangan dan gambar; keliling dan luas persegi, persegi panjang, segitiga", x: "Mencari suku ke-n dengan tabel", t: ["Pola", "Geometri"], k: { Geometri: ["keliling", "luas", "persegi", "segitiga"] } },
  { f: 1, m: "Titik cek 1", x: "1 simulasi OSN-K penuh, lalu bahas semua soal yang salah. Bandingkan nilainya dengan tes awal Minggu 1", t: ["Bilangan", "Pecahan", "Pola", "Geometri", "Logika dan Cerita"], y: "pg", sim: "OSN-K", cek: 1 },
  { f: 2, m: "Sudut, simetri lipat dan putar, sifat bangun datar", x: "Menghitung sudut pada gambar", t: ["Geometri"], k: { Geometri: ["sudut", "simetri", "segi", "jajar genjang", "trapesium", "belah ketupat", "layang"] } },
  { f: 2, m: "Luas bangun gabungan dan daerah arsir", x: "Memotong bangun menjadi bagian sederhana", t: ["Geometri"], k: { Geometri: ["arsir", "gabungan", "daerah", "luas"] } },
  { f: 2, m: "Lingkaran: unsur, taksiran keliling dan luas", x: "Soal dengan pi = 22/7 atau 3,14", t: ["Geometri"], k: { Geometri: ["lingkaran", "jari-jari", "diameter", "22/7", "3,14"] } },
  { f: 2, m: "Kubus dan balok: volume, luas permukaan, jaring-jaring", x: "Menyusun jaring-jaring dari kertas", t: ["Geometri"], k: { Geometri: ["kubus", "balok", "jaring", "volume", "rusuk", "permukaan"] } },
  { f: 2, m: "Satuan panjang, berat, waktu; kecepatan dan debit", x: "Konversi satuan dan soal perjalanan", t: ["Pengukuran"] },
  { f: 2, m: "Tabel, diagram, rata-rata, median, modus", x: "Membaca diagram, mencari rata-rata yang hilang", t: ["Statistika"] },
  { f: 2, m: "Bilangan bulat negatif; operasi campuran; rasio dan perbandingan", x: "Garis bilangan, soal perbandingan umur atau uang", t: ["Bilangan", "Aljabar Sederhana"], k: { Bilangan: ["negatif", "−", "suhu", "bulat", "perbandingan", "rasio", "garis bilangan"], "Aljabar Sederhana": ["perbandingan", "rasio", "umur", "uang"] } },
  { f: 2, m: "Persamaan sederhana lewat soal cerita (model timbangan); titik cek 2", x: "1 simulasi OSN-K penuh. Target pribadi, misalnya 60% benar", t: ["Aljabar Sederhana"], sim: "OSN-K", cek: 2 },
  { f: 3, m: "Kombinatorika: mendaftar dengan rapi, aturan perkalian", x: "Banyak cara memilih baju, menyusun angka", t: ["Kombinatorika"] },
  { f: 3, m: "Menghitung banyak persegi, segitiga, jalur", x: "Menggambar dan menandai", t: ["Kombinatorika", "Geometri"], k: { Geometri: ["berapa banyak persegi", "banyak segitiga", "kubus kecil", "jalur", "rute"] } },
  { f: 3, m: "Teka-teki logika dan matematika rekreasi", x: "Soal benar atau salah, urutan, umur", t: ["Logika dan Cerita"] },
  { f: 3, m: "Bilangan lanjutan: angka satuan, sisa pembagian, banyak angka", x: "Pola angka satuan perpangkatan", t: ["Bilangan", "Pola"], k: { Bilangan: ["satuan", "sisa", "angka", "digit"] } },
  { f: 3, m: "Strategi pilihan ganda: eliminasi, cek jawaban, lewati soal sulit", x: "1 simulasi penuh dengan pengatur waktu", t: SEMUA, y: "pg", sim: "OSN-K" },
  { f: 3, m: "Topik terlemah ke-1 (dari hasil latihan)", x: "Uji coba OSN-K resmi biasanya di minggu ini. Ikuti bila sekolah mengadakannya", lemah: 1 },
  { f: 3, m: "Topik terlemah ke-2", x: "1 simulasi OSN-K penuh", lemah: 2, sim: "OSN-K" },
  { f: 3, m: "Topik terlemah ke-3; soal OSN-K tahun lalu", x: "1 simulasi OSN-K penuh", lemah: 3, sim: "OSN-K" },
  { f: 3, m: "Titik cek 3", x: "2 simulasi OSN-K penuh, bahas kesalahan", t: SEMUA, y: "pg", sim: "OSN-K", cek: 3 },
  { f: 3, m: "Minggu ringan: ulang rumus dan catatan kesalahan, tidur cukup. OSN-K perkiraan awal Juni", x: "Paling banyak 1 kuis pendek", t: SEMUA, l: [1, 2], ringan: true },
  { f: 4, m: "Istirahat setelah OSN-K; pindah ke soal tanpa pilihan", x: "Menuliskan jawaban akhir dengan tepat", t: SEMUA, y: "isian" },
  { f: 4, m: "Bilangan dan aljabar tingkat sulit", x: "8 soal sulit per sesi", t: ["Bilangan", "Aljabar Sederhana"], l: [3], y: "isian", n: 8 },
  { f: 4, m: "Geometri tingkat sulit", x: "Bangun gabungan dan daerah arsir", t: ["Geometri"], l: [3], y: "isian", n: 8 },
  { f: 4, m: "Kombinatorika dan pola tingkat sulit", x: "1 simulasi OSN-P", t: ["Kombinatorika", "Pola"], l: [3], y: "isian", n: 8, sim: "OSN-P" },
  { f: 4, m: "Topik terlemah dari simulasi", x: "1 simulasi OSN-P", lemah: 1, y: "isian", sim: "OSN-P" },
  { f: 4, m: "Titik cek 4; uji coba OSN-P dari panitia", x: "1 simulasi OSN-P, bahas kesalahan", t: SEMUA, y: "isian", sim: "OSN-P", cek: 4 },
  { f: 4, m: "Minggu ringan, lalu OSN-P (perkiraan akhir Juli)", x: "Paling banyak 1 kuis pendek", t: SEMUA, l: [1, 2], y: "isian", ringan: true },
  { f: 5, m: "Latihan uraian: tulis setiap langkah dengan kalimat", x: "Kerjakan soal sulit di kertas, tulis langkahnya, lalu minta orang tua memeriksa", t: SEMUA, l: [3], y: "isian", n: 4 },
  { f: 5, m: "Latihan uraian: tulis setiap langkah dengan kalimat", x: "Kerjakan soal sulit di kertas, tulis langkahnya, lalu minta orang tua memeriksa", t: SEMUA, l: [3], y: "isian", n: 4 },
  { f: 5, m: "Soal eksplorasi: mulai dari kasus kecil, buat tabel, tebak polanya, jelaskan mengapa", x: "Tulis alasanmu di kertas", t: ["Pola", "Kombinatorika"], l: [2, 3], n: 6 },
  { f: 5, m: "Soal eksplorasi dan latihan penuh tiga sesi (isian, uraian, eksplorasi) di hari berbeda", x: "Tulis alasanmu di kertas", t: ["Pola", "Kombinatorika", "Bilangan"], l: [3], n: 6 },
  { f: 5, m: "Minggu ringan, lalu OSN Nasional (perkiraan akhir Agustus)", x: "Paling banyak 1 kuis pendek", t: SEMUA, l: [1, 2], ringan: true }
];

// Program liburan intensif: 14 hari, 21 Des 2026 sampai 3 Jan 2027. Semua silabus selesai dan diukur ulang di hari terakhir.
// Selama tanggal ini beranda menampilkan "Tugas hari ini"; mulai 4 Jan kembali ke rencana mingguan (Minggu 3).
// Isi tiap hari sama dengan rencana mingguan, ditambah x = daftar tugas, sim = daftar simulasi hari itu,
// dan final = tes memakai soal final baru (file final-osn-liburan) bila sudah diunggah.
export const LIBUR_MULAI = "2026-12-21";
const BELAJAR = "Belajar konsep 20 menit bersama orang tua: ";
const ULANG = "Ulangi soal yang salah, lalu tulis 1 hal baru yang dipelajari hari ini";
export const LIBUR = [
  { m: "Tes awal semua silabus", x: ["Simulasi OSN-K: 30 soal, 60 menit, tanpa bantuan", "Baca pembahasan semua soal yang salah", "Orang tua mencatat 3 topik terlemah dari dashboard"], sim: ["OSN-K"] },
  { m: "Bilangan: nilai tempat, operasi hitung cepat, faktor, kelipatan, bilangan prima", x: [BELAJAR + "faktor, kelipatan, dan cara mencari bilangan prima", "Latihan 15 soal di aplikasi", ULANG], t: ["Bilangan"], k: { Bilangan: ["faktor", "kelipatan", "prima", "habis dibagi"] }, n: 15 },
  { m: "FPB dan KPK, termasuk soal cerita (jadwal berulang, membagi rata)", x: [BELAJAR + "pohon faktor, FPB untuk membagi rata, KPK untuk jadwal yang bertemu lagi", "Latihan 15 soal di aplikasi", ULANG], t: ["Bilangan", "Logika dan Cerita"], k: { Bilangan: ["fpb", "kpk", "persekutuan", "kelipatan", "bersamaan", "bersama-sama"] }, n: 15 },
  { m: "Pecahan senilai, operasi pecahan, desimal, persen", x: [BELAJAR + "menyamakan penyebut, mengubah pecahan ke desimal dan persen", "Latihan 15 soal di aplikasi", ULANG], t: ["Pecahan"], n: 15 },
  { m: "Pola bilangan dan pola gambar (hari ringan)", x: [BELAJAR + "mencari aturan pola dengan tabel dan menentukan suku ke-n", "Latihan 10 soal di aplikasi", ULANG], t: ["Pola"], n: 10 },
  { m: "Bilangan bulat negatif, operasi campuran, rasio dan perbandingan", x: [BELAJAR + "garis bilangan, urutan operasi hitung, model satuan bagian untuk perbandingan", "Latihan 15 soal di aplikasi", ULANG], t: ["Bilangan", "Aljabar Sederhana"], k: { Bilangan: ["negatif", "−", "suhu", "bulat", "perbandingan", "rasio", "garis bilangan"], "Aljabar Sederhana": ["perbandingan", "rasio", "umur", "uang"] }, n: 15 },
  { m: "Kombinatorika dan logika: mendaftar dengan rapi, aturan perkalian, teka-teki", x: [BELAJAR + "mendaftar semua kemungkinan tanpa terlewat, lalu aturan perkalian", "Latihan 15 soal di aplikasi", ULANG], t: ["Kombinatorika", "Logika dan Cerita"], n: 15 },
  { m: "Geometri 1: keliling dan luas bangun datar, sudut, simetri lipat dan putar", x: [BELAJAR + "rumus keliling dan luas, jumlah sudut segitiga, sumbu simetri", "Latihan 15 soal di aplikasi", ULANG], t: ["Geometri"], k: { Geometri: ["keliling", "luas", "sudut", "simetri", "segitiga", "persegi"] }, n: 15 },
  { m: "Geometri 2: bangun gabungan, daerah arsir, lingkaran", x: [BELAJAR + "memotong bangun gabungan, luas arsir, keliling dan luas lingkaran (pi = 22/7 atau 3,14)", "Latihan 15 soal di aplikasi", ULANG], t: ["Geometri"], k: { Geometri: ["arsir", "gabungan", "daerah", "lingkaran", "jari-jari", "diameter"] }, n: 15 },
  { m: "Geometri 3: kubus dan balok, volume, luas permukaan, jaring-jaring", x: [BELAJAR + "volume dan luas permukaan, menggunting jaring-jaring kubus dari kertas", "Latihan 15 soal di aplikasi", ULANG], t: ["Geometri"], k: { Geometri: ["kubus", "balok", "jaring", "volume", "rusuk", "permukaan"] }, n: 15 },
  { m: "Pengukuran: satuan panjang, berat, waktu, kecepatan, debit", x: [BELAJAR + "tangga satuan, jarak = kecepatan × waktu, debit = volume ÷ waktu", "Latihan 15 soal di aplikasi", ULANG], t: ["Pengukuran"], n: 15 },
  { m: "Statistika: tabel, diagram batang dan garis, rata-rata, median, modus (hari ringan)", x: [BELAJAR + "membaca diagram, rata-rata, median, modus", "Latihan 12 soal di aplikasi", ULANG], t: ["Statistika"], n: 12 },
  { m: "Aljabar sederhana: persamaan lewat soal cerita (model timbangan), lalu kuis campuran", x: [BELAJAR + "kotak kosong sebagai bilangan yang dicari, model timbangan", "Latihan 15 soal di aplikasi", "Ulangi semua soal yang salah selama liburan (kartu Ulangi soal yang salah)"], t: ["Aljabar Sederhana"], n: 15 },
  { m: "Tes akhir semua silabus", x: ["Pagi: Simulasi OSN-K, 30 soal, 60 menit", "Sore: Simulasi OSN-P, 20 soal isian, 60 menit", "Bandingkan nilai dengan tes awal 21 Des, dan lihat persen per topik di dashboard"], sim: ["OSN-K", "OSN-P"], final: true }
];
