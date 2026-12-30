# Latihan Matematika

Aplikasi web latihan matematika berbahasa Indonesia untuk anak SD yang bersiap ikut OSN dan olimpiade lain (IMC, IOB, JSO), dengan orang tua yang ikut memantau.

**Buka aplikasinya: https://mfarkhann.github.io/matematika-keluarga/**

Gratis, dan bisa dipasang di HP seperti aplikasi biasa.

## Fitur

- **Tugas hari ini dan Latihan minggu ini.** Latihan harian selama libur sekolah, lalu rencana belajar 36 minggu menuju OSN 2027.
- **Latihan topik.** Pilih topik dan tingkat, atau ulangi soal yang salah per topik. Setiap soal ada pembahasannya.
- **Simulasi.** Ujian dengan waktu untuk OSN-K, OSN-P, IMC, IOB, dan JSO.
- **Simulasi Final.** Soal baru tanpa pembahasan. Orang tua yang memilih kompetisinya.
- **Perkalian 1–10.** Tantangan cepat dengan tabel 55 pasangan yang dikosongkan tiap Senin.
- **Materi singkat.** Ide penting, contoh, dan coba sendiri untuk tiap topik.
- **Poin, level, dan lencana.** Poin mingguan dibandingkan dengan minggu sebelumnya.
- **Dashboard orang tua.** Ringkasan 7 hari, perkembangan per topik, hasil simulasi, dan riwayat soal yang pernah salah.
- **Tanpa internet.** Setelah dibuka sekali saat online, latihan tetap bisa dikerjakan. Jawaban dikirim saat tersambung lagi.

## Cara mulai

1. **Orang tua:** buka aplikasi, pilih **Orang tua? Masuk atau buat keluarga baru**, lalu buat kode keluarga, email, dan password.
2. **Anak:** buka aplikasi di HP atau tablet anak, masukkan kode keluarga, lalu pilih atau tambahkan nama.
3. Pilih **Tambahkan ke layar utama** di menu peramban supaya mudah dibuka.
4. Soal tambahan diunggah orang tua di **Dashboard orang tua**, bagian **Soal tambahan**.

## Privasi

- Anak tidak perlu akun. Kode keluarga tidak dikirim ke server; yang dipakai hanya hasil acaknya (hash).
- Siapa pun yang tahu kode keluarga bisa membuka data latihan, jadi pilih kode yang panjang dan sulit ditebak.
- Hanya akun orang tua yang bisa menghapus data anak dan mengunggah soal.

## Untuk pengembang

Situs statis tanpa proses build di GitHub Pages, dengan Firebase untuk menyimpan data latihan. Cara memasang, format soal, dan catatan teknis ada di [panduan lengkap](docs/PANDUAN.md).

### Merilis versi baru

1. Tambahkan versi baru di paling atas bagian **Riwayat versi** di `README.md`.
2. Jalankan `node alat/rilis.mjs`. Nomor versi di semua file dan halaman Tentang di aplikasi ikut diperbarui.
3. Buat pull request. Pemeriksaan otomatis menolak bila nomor versi tidak sama di semua file, atau bila aplikasi berubah tanpa versi baru. Setelah digabung ke `main`, versi itu langsung tayang.

Arti nomor versi, misalnya 2.3.1:

- **2 (utama):** tampilan atau cara pakai berubah besar.
- **3 (fitur):** ada fitur baru.
- **1 (perbaikan):** perbaikan kecil, tanpa fitur baru.

## Riwayat versi

### 2.5.0 (30 Desember 2026): tabel perkalian mingguan

- **Baru:** mulai Senin, 4 Januari 2027, tabel perkalian dikosongkan tiap Senin, supaya ada tantangan baru tiap minggu. Pasangan yang sudah pernah benar dapat separuh poin saat pertama kali benar di minggu itu.
- **Baru:** pasangan yang belum hijau muncul lebih dulu.
- **Baru:** rekor perkalian tersimpan per minggu. Dashboard orang tua membandingkan kotak hijau dan kecepatan tiap minggu, dan tabel minggu mana pun bisa dilihat lagi.

### 2.4.0 (30 Desember 2026): poin perkalian

- **Baru:** orang tua bisa menghitung ulang poin 30 Desember dengan aturan perkalian yang baru di Performa anak, dan mengembalikannya lagi.
- **Diperbarui:** perkalian yang sudah pernah benar hanya dapat 1 poin bila lebih lambat dari waktu tercepatnya. Bila menyamai atau memecahkan rekor, tetap separuh poin.
- **Diperbarui:** bonus 10 poin untuk ronde perkalian yang semua benar hanya sekali sehari.

### 2.3.0 (30 Desember 2026): Tentang dan nomor versi

- **Baru:** halaman Tentang berisi Readme dan riwayat versi. Buka dari tombol **Tentang** di bagian bawah halaman.
- **Baru:** pemberitahuan saat ada versi baru.
- **Diperbarui:** versi memakai nomor seperti 2.3.0, menggantikan kode tanggal seperti 20261229a.

### 2.2.0 (29 Desember 2026): ulangi per topik

- **Baru:** Ulangi soal yang salah bisa dipilih per topik, dengan jumlah soal salah tiap topik.

### 2.1.0 (28 Desember 2026): dashboard baru

- **Baru:** dashboard orang tua berupa menu Performa anak, Pengaturan, dan Soal tambahan.
- **Baru:** ringkasan 7 hari terakhir dan poin per minggu, juga di Prestasiku.
- **Baru:** riwayat soal yang pernah salah bisa disaring per kelompok soal.
- **Diperbarui:** soal yang sudah pernah benar dapat separuh poin.
- **Diperbaiki:** aplikasi macet di "Menghubungkan…" saat jaringan lambat.

### 2.0.0 (27 Desember 2026): tampilan baru

- **Baru:** tampilan berwarna dengan menu, poin, level, dan lencana.
- **Baru:** materi singkat untuk tiap hari program liburan.
- **Baru:** latihan perkalian 1–10 dengan tabel penguasaan.

### 1.5.0 (27 Desember 2026): jawaban pecahan

- **Baru:** tombol untuk mengetik pecahan, tanda minus, dan koma pada isian singkat.
- **Diperbarui:** jawaban yang senilai diterima, misalnya 3/4 dan 0,75.

### 1.4.0 (26 Desember 2026): tanpa internet

- **Baru:** aplikasi bisa dipasang di layar utama HP dan dipakai tanpa internet.

### 1.3.1 (21 Desember 2026)

- **Diperbarui:** program liburan disesuaikan dengan hasil tes awal.
- **Diperbaiki:** aplikasi lebih cepat terbuka.

### 1.3.0 (20 Desember 2026): soal harian baru

- **Baru:** soal khusus untuk tiap hari program liburan, dan soal baru untuk tes akhir.
- **Baru:** jawaban salah yang dipilih anak tampil di riwayat soal yang pernah salah.

### 1.2.0 (19 Desember 2026): tugas harian dan Simulasi Final

- **Baru:** tugas harian program liburan 21 Desember 2026 sampai 3 Januari 2027.
- **Baru:** Simulasi Final dengan soal baru tanpa pembahasan.
- **Baru:** riwayat soal yang pernah salah untuk orang tua.
- **Diperbaiki:** aplikasi macet di "Menghubungkan…".

### 1.1.0 (18 Desember 2026): rencana mingguan

- **Baru:** Latihan minggu ini dari rencana belajar OSN 2027.
- **Baru:** simulasi bisa memakai hanya soal yang belum dijawab benar.
- **Diperbarui:** simulasi OSN-K berisi 30 soal, dan simulasi OSN hanya memakai soal OSN.

### 1.0.0 (15 Desember 2026): versi pertama

- **Baru:** latihan per topik dengan pembahasan, simulasi ujian, dan dashboard orang tua.
- **Baru:** data latihan tersimpan dengan kode keluarga dan bisa dibuka dari beberapa perangkat.
