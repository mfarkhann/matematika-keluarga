import * as B from "./backend.js?v=2.5.0";
import PUB from "./soal-publik.js?v=2.5.0";
import { RENCANA, FASE, MULAI, LIBUR, LIBUR_MULAI } from "./rencana-osn.js?v=2.5.0";
import { MATERI } from "./materi.js?v=2.5.0";
import { VERSI, README, RIWAYAT } from "./tentang.js?v=2.5.0";

// ---------- konfigurasi ----------
// Nomor versi (VERSI) dan semua ?v= diisi oleh alat/rilis.mjs dari "Riwayat versi" di README.md. Jangan diganti dengan tangan.
const L = ["", "Mudah", "Sedang", "Sulit"];
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
// Simulasi: n = jumlah soal, m = menit, tipe = "isian" | "pg" | "" (semua), src = awalan sumber soal.
// Sesuaikan dengan panduan resmi tiap lomba.
const SIMS = [
  { nama: "OSN-P SD (isian singkat)", n: 20, m: 60, tipe: "isian", src: "OSN", cat: "Hanya soal OSN. Format 2026: 20 soal isian singkat, 60 menit" },
  { nama: "OSN-K SD (pilihan ganda)", n: 30, m: 60, tipe: "pg", src: "OSN", cat: "Hanya soal OSN. Format 2026: 30 soal pilihan ganda, 60 menit" },
  { nama: "IOB Kelas 4 (campuran)", n: 20, m: 60, tipe: "", src: "IOB", cat: "Soal IOB. Waktu 60 menit hanya perkiraan, cek panduan IOB" },
  { nama: "IMC Level 2 (Intan Mutia)", n: 25, m: 45, tipe: "pg", src: "IMC", cat: "Soal IMC. Waktu 45 menit sesuai lembar soal. Level 2 tergolong mudah" },
  { nama: "JSO Level 2 (Junior Science Olympiad)", n: 30, m: 60, tipe: "pg", src: "JSO", cat: "Soal JSO. Waktu 60 menit sesuai lembar soal. Level 2 tergolong mudah" },
  { nama: "Olimpiade swasta (campuran)", n: 20, m: 60, tipe: "", cat: "Atur sesuai penyelenggara" }
];
// Simulasi Final: soal baru tanpa pembahasan. Soalnya dari file soal tambahan yang namanya diawali "final-",
// dan soal itu TIDAK muncul di latihan, simulasi biasa, atau "Ulangi soal yang salah".
// Orang tua memilih di dashboard kompetisi mana yang tampil di menu anak (disimpan di bank/_final).
// k = kunci kompetisi, src = awalan sumber soal (seperti SIMS).
const FINALS = [
  { k: "IMC", nama: "IMC Level 2 (Intan Mutia)", n: 25, m: 45, tipe: "pg", src: "IMC" },
  { k: "OSN-K", nama: "OSN-K SD (pilihan ganda)", n: 30, m: 60, tipe: "pg", src: "OSN" },
  { k: "OSN-P", nama: "OSN-P SD (isian singkat)", n: 20, m: 60, tipe: "isian", src: "OSN" },
  { k: "IOB", nama: "IOB Kelas 4 (campuran)", n: 20, m: 60, tipe: "", src: "IOB" },
  { k: "JSO", nama: "JSO Level 2 (Junior Science Olympiad)", n: 30, m: 60, tipe: "pg", src: "JSO" }
];
const FINAL_DOC = "_final"; // nama dokumen pengaturan; tidak bisa bentrok dengan file unggahan (nama unggahan tanpa garis bawah)
const isFinalBank = b => String(b.id).indexOf("final-") === 0;

// ---------- util ----------
const $ = document.getElementById("app");
const $id = i => document.getElementById(i);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Jawaban isian: spasi di sekitar "/" diabaikan, tanda minus apa pun dianggap "-", koma desimal jadi titik.
// Pecahan campuran "1 1/2" tetap memakai satu spasi supaya tidak terbaca sebagai 11/2.
const nrm = v => {
  v = String(v).trim().replace(/[\u2212\u2013\u2014]/g, "-").replace(/\s*\/\s*/g, "/").replace(",", ".");
  v = /^-?\d+\s+\d+\/\d+$/.test(v) ? v.replace(/\s+/, " ") : v.replace(/\s/g, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, "");
  return v;
};
const fpb = (x, y) => (y ? fpb(y, x % y) : x);
// Nilai angka dari jawaban yang sudah dinormalkan: bilangan bulat/desimal, pecahan a/b, atau pecahan campuran "w a/b".
// s = false bila pecahannya belum paling sederhana (mis. 6/8), sehingga tidak dihitung setara.
function nilai(v) {
  let m;
  if (/^-?\d+(\.\d+)?$/.test(v)) return { v: +v, s: true };
  if ((m = v.match(/^(-?)(\d+)\/(\d+)$/)) && +m[3] > 0) return { v: (m[1] ? -1 : 1) * m[2] / m[3], s: fpb(+m[2], +m[3]) === 1 };
  if ((m = v.match(/^(-?)(\d+) (\d+)\/(\d+)$/)) && +m[3] > 0 && +m[3] < +m[4]) return { v: (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]), s: fpb(+m[3], +m[4]) === 1 };
  return null;
}
// Isian benar bila teksnya sama, atau nilainya sama (3/4 = 0,75; 1 1/2 = 3/2) dan pecahan anak sudah paling sederhana.
function cekIsian(a, k) {
  const x = nrm(a), y = nrm(k);
  if (x === y) return true;
  const nx = nilai(x), ny = nilai(y);
  return !!(nx && ny && nx.s && Math.abs(nx.v - ny.v) < 1e-9);
}
const cek = (q, a) => a !== undefined && a !== null && (q.o ? a === q.a : cekIsian(a, q.a));
const shuf = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const clone = x => JSON.parse(JSON.stringify(x));
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* abaikan */ } }
};
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* abaikan */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
};
const dayKey = t => { const d = new Date(t == null ? Date.now() : t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const blank = name => ({ name: name, created: Date.now(), last: 0, q: {}, days: {}, log: [] });
const norm = p => { p.q = p.q || {}; p.days = p.days || {}; p.log = (p.log || []).filter(l => l && !Array.isArray(l)); return p; };
// Batas waktu: bila server atau cache tidak menjawab, jangan menunggu selamanya.
const batas = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: "timeout", message: "tidak ada jawaban" }), ms))]);
const okId = id => /^[A-Za-z0-9_-]{1,60}$/.test(id);
const normKode = s => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const rel = ts => { if (!ts) return "belum pernah"; const d = Math.round((new Date(dayKey() + "T00:00:00") - new Date(dayKey(ts) + "T00:00:00")) / 864e5); return d <= 0 ? "hari ini" : d === 1 ? "kemarin" : d + " hari lalu"; };
function errText(e) {
  const c = (e && e.code) || "";
  const M = {
    "auth/invalid-credential": "Email atau password salah.",
    "auth/wrong-password": "Email atau password salah.",
    "auth/user-not-found": "Email atau password salah.",
    "auth/email-already-in-use": "Email ini sudah terdaftar. Gunakan Masuk.",
    "auth/weak-password": "Password minimal 6 karakter.",
    "auth/invalid-email": "Format email salah.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
    "auth/operation-not-allowed": "Metode masuk belum diaktifkan di Firebase (lihat docs/PANDUAN.md, langkah A2).",
    "auth/admin-restricted-operation": "Metode masuk belum diaktifkan di Firebase (lihat docs/PANDUAN.md, langkah A2).",
    "auth/network-request-failed": "Tidak ada koneksi internet.",
    "permission-denied": "Ditolak oleh aturan keamanan. Pastikan aturan Firestore sudah dipasang (docs/PANDUAN.md, langkah A4).",
    "unavailable": "Server tidak terjangkau. Periksa koneksi internet.",
    "timeout": "Server belum menjawab. Biasanya karena sinyal lemah atau jaringan yang lambat.",
    "auth-lambat": "Server login belum menjawab. Biasanya karena sinyal lemah, atau jaringan (Wi-Fi kantor/sekolah, DNS pemblokir iklan) menghambat layanan Google. Coba ganti Wi-Fi atau data seluler, lalu Muat ulang."
  };
  return M[c] || ("Terjadi kesalahan" + (c ? " (" + c + ")" : "") + ".");
}

// ---------- bank soal ----------
// Q = soal latihan biasa, QF = soal Simulasi Final (terpisah), QB = semua soal menurut id (untuk dashboard orang tua).
let Q = [], QF = [], T = [], QB = {}, BANKS = [], FIN_ON = [];
function rebuild() {
  Q = []; QF = []; QB = {};
  PUB.concat(...BANKS.filter(b => !isFinalBank(b)).map(b => b.items)).forEach(x => { if (x && x.id != null && !QB[x.id]) { QB[x.id] = x; Q.push(x); } });
  BANKS.filter(isFinalBank).forEach(b => b.items.forEach(x => { if (x && x.id != null && !QB[x.id]) { QB[x.id] = x; QF.push(x); } }));
  T = [...new Set(Q.map(x => x.t))];
}
rebuild();

// ---------- state ----------
let FID = null, KODE = "", KODE_IN = "", PARENT = false, KIDS = {}, READY = false, OFFLINE = false, SLOW = false, ERR = null, MSG = "", MSGB = "";
let CUR = null, P = null, SYNC = "", UPD = false;
let scr = "muat", Z = null, tm = null, ft = null, slowT = null, amanT = null, TAHAP = "";
let DQ = new Set(), DD = new Set(), LOGD = false;
let CONFIRM = null, CONFIRMB = null;
let UN = [];
let KZ = null, ktm = null, kNext = null; // latihan perkalian yang sedang berjalan
// Layar anak: beranda berisi menu, lalu satu layar per menu. Tombol kembali di HP kembali ke layar induknya.
const LAYAR_ANAK = new Set(["home", "tugas", "topik", "simulasi", "final", "kali", "prestasi", "materi"]);
let NAVD = 0, MI = 0, MAT_DARI = "tugas", TENTANG_DARI = "kode";
const INDUK = { tugas: "home", topik: "home", simulasi: "home", final: "home", kali: "home", prestasi: "home", materi: () => MAT_DARI, dash: () => (CUR ? "home" : "pilih"), dashPerf: "dash", dashSet: "dash", dashSoal: "dash", riwayat: "dashPerf", tentang: () => TENTANG_DARI };
function induk(s) { const x = INDUK[s]; return typeof x === "function" ? x() : x; }
function go(s) { scr = s; NAVD++; try { history.pushState({ s: s }, ""); } catch (e) { /* abaikan */ } render(true); window.scrollTo(0, 0); }
function up() {
  if (NAVD > 0) { history.back(); return; }
  const x = induk(scr); if (x) { scr = x; render(true); window.scrollTo(0, 0); }
}
window.addEventListener("popstate", () => {
  NAVD = Math.max(0, NAVD - 1);
  // Saat mengerjakan soal, tombol kembali di HP tidak menutup latihan (pakai tombol Keluar).
  if (Z || KZ) { NAVD++; try { history.pushState({ s: scr }, ""); } catch (e) { /* abaikan */ } return; }
  const x = induk(scr); if (x) { scr = x; render(true); window.scrollTo(0, 0); }
});

// ---------- data anak ----------
// Jawaban salah yang dipilih anak disimpan di q[id].j: daftar {a, t}, paling baru di akhir, maksimal JMAX.
// a = nomor pilihan (0 = A) untuk pilihan ganda, teks untuk isian, null bila tidak dijawab (mis. waktu habis).
// Jawaban benar tidak perlu disimpan: isinya sama dengan kunci. Dicatat mulai versi 20261220a.
const JMAX = 3;
const jwb = a => a === undefined || a === null ? null : typeof a === "number" ? a : String(a).trim().slice(0, 30);
function applyA(p, id, ok, ts, a) {
  const r = p.q[id] || (p.q[id] = { b: 0, s: 0 });
  if (ok) r.b++;
  else {
    r.s++; r.w = ts;
    r.j = (Array.isArray(r.j) ? r.j.filter(x => x && typeof x === "object") : []).concat([{ a: jwb(a), t: ts }]).slice(-JMAX);
  }
  r.last = ok ? 1 : 0; p.last = ts;
  const d = hariRec(p, ts);
  d.n++; if (ok) d.k++;
}
function answer(q, ok, a) { const ts = Date.now(); applyA(P, q.id, ok, ts, a); DQ.add(q.id); DD.add(dayKey(ts)); sched(); }

// ---------- poin dan level ----------
// Poin disimpan per hari di days[tanggal].p, jadi ikut tersinkron seperti data lain (aturan Firestore tidak berubah).
// Hari dari versi lama (belum punya p) dihitung 10 poin per jawaban benar, supaya latihan sebelumnya ikut dihargai.
// Kolom lain di days[tanggal]: x = jawaban perkalian, tb = bonus tugas hari ini sudah diberikan, m = materi yang sudah dibaca,
// kb = bonus ronde perkalian sempurna sudah diberikan.
const POIN_L = [10, 10, 15, 20]; // jawaban benar menurut tingkat (1 mudah, 2 sedang, 3 sulit)
const POIN_SALAH = 2, POIN_KOMBO = 5, POIN_SESI = 10, POIN_SEMPURNA = 20, POIN_SIM = 30, POIN_TUGAS = 50, POIN_MATERI = 10;
const perlu = L => 50 * L * (L - 1); // poin minimal untuk mencapai level L
const level = p => { let L = 1; while (perlu(L + 1) <= p) L++; return L; };
const JUDUL = [[25, "Legenda Matematika"], [18, "Master Matematika"], [14, "Juara Olimpiade"], [10, "Penakluk Rumus"], [7, "Pendekar Angka"], [5, "Pemburu Soal"], [3, "Penjelajah"], [1, "Pemula"]];
const judul = L => JUDUL.find(x => L >= x[0])[1];
const poinAsli = d => !d ? 0 : d.p !== undefined ? (+d.p || 0) : (d.k || 0) * 10;
// kor = koreksi dari orang tua (nol atau negatif), terpisah dari p supaya tidak tertimpa saat perangkat anak mengirim poin baru.
const poinHari = d => Math.max(0, poinAsli(d) + ((d && +d.kor) || 0));
const totalPoin = days => Object.keys(days || {}).reduce((s, k) => s + poinHari(days[k]), 0);
function hariRec(p, ts) {
  const k = dayKey(ts), d = p.days[k] || (p.days[k] = { n: 0, k: 0, p: 0 });
  if (d.p === undefined) d.p = (d.k || 0) * 10; // hari lama: poin awalnya dari jawaban benar hari itu
  return d;
}
function tambahPoin(n) {
  if (!n || !P) return;
  const ts = Date.now(), d = hariRec(P, ts);
  d.p += n; P.last = ts; DD.add(dayKey(ts)); sched();
}
// Soal yang sudah pernah dijawab benar (b > 0 sebelum jawaban ini) dapat separuh poin, dibulatkan ke atas
// (mudah/sedang/sulit 10/15/20 menjadi 5/8/10), supaya poin mencerminkan kemajuan, bukan mengulang soal yang sudah dikuasai.
const separuh = n => Math.ceil(n / 2);
const pernahBenar = id => !!(P && P.q[id] && (P.q[id].b || 0) > 0);
const poinBenar = (q, ulang) => ulang ? separuh(POIN_L[q.l] || 10) : POIN_L[q.l] || 10;
// Bonus sekali sehari saat tugas hari ini (program liburan) selesai.
function tugasBonus() {
  if (!P || !lbAktif()) return 0;
  const i = lbNow(); if (i < 1 || i > LIBUR.length) return 0;
  const d = hariRec(P, Date.now()); if (d.tb || !lbStatus(i, P.log).selesai) return 0;
  d.tb = 1; tambahPoin(POIN_TUGAS); return POIN_TUGAS;
}
let toastT = null;
function toast(t) { const e = $id("toast"); if (!e) return; e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }
// Hari aktif = ada jawaban soal atau perkalian.
const aktif = d => !!d && ((d.n || 0) + (d.x || 0)) > 0;

// ---------- latihan perkalian 1–10 ----------
// Data per pasangan di q["kali3x7"]: bilangan kecil dulu, jadi 7 × 3 dan 3 × 7 memakai data yang sama (tabel cermin).
// n = berapa kali muncul, b = benar, s = salah, t = waktu benar tercepat (ms), r = waktu jawaban terakhir (ms),
// last = 1/0 jawaban terakhir benar/salah, w = waktu salah terakhir. Kunci "kali…" bukan id soal, jadi dilewati di daftar soal.
const kaliKey = (a, b) => "kali" + Math.min(a, b) + "x" + Math.max(a, b);
const isKali = id => String(id).indexOf("kali") === 0;
// Rekor per minggu: mg = { tanggal Senin: waktu benar tercepat minggu itu (ms), 0 = muncul tetapi belum benar }.
// Tidak ada yang dihapus saat minggu berganti, jadi minggu-minggu lama bisa dibandingkan. t tetap rekor sepanjang waktu.
// Data sebelum mg ada (latihan perkalian baru dimulai akhir Desember 2026) dianggap rekor minggu KALI_AWAL.
// Sebelum KALI_MINGGUAN tabel dan poin masih memakai rekor sepanjang waktu.
const KALI_MINGGUAN = "2027-01-04", KALI_AWAL = "2026-12-28";
const mingguKali = ts => { const d = new Date(dayKey(ts) + "T00:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); };
const kaliReset = () => mingguKali() >= KALI_MINGGUAN;
const kaliMg = r => (r && r.mg) || (r && r.t ? { [KALI_AWAL]: r.t } : {});
// Data pasangan untuk satu minggu, dengan bentuk seperti data biasa (n, t). undefined = tidak muncul minggu itu.
// wk = tanggal Senin, "semua" untuk rekor sepanjang waktu, atau kosong untuk yang berlaku sekarang.
function kaliLihat(r, wk) {
  if (wk === "semua" || (!wk && !kaliReset())) return r;
  const t = kaliMg(r)[wk || mingguKali()];
  return t === undefined ? undefined : { n: 1, t: t };
}
const kaliIni = r => kaliLihat(r);
function applyKali(p, a, b, ok, ms, ts) {
  const id = kaliKey(a, b), r = p.q[id] || (p.q[id] = { n: 0, b: 0, s: 0 }), mg = mingguKali(ts);
  r.mg = Object.assign({}, kaliMg(r));
  r.mg[mg] = ok ? Math.min(r.mg[mg] || ms, ms) : r.mg[mg] || 0;
  r.n = (r.n || 0) + 1;
  if (ok) { r.b = (r.b || 0) + 1; r.t = r.t ? Math.min(r.t, ms) : ms; } else { r.s = (r.s || 0) + 1; r.w = ts; }
  r.r = ms; r.last = ok ? 1 : 0; p.last = ts;
  const d = hariRec(p, ts); d.x = (d.x || 0) + 1;
  return id;
}
// Warna penguasaan: g hijau (< 3 detik), y kuning (3–5), o oranye (> 5–10), r merah (belum pernah benar atau > 10), a abu (belum pernah muncul).
const kaliWarna = r => !r || !r.n ? "a" : !r.t || r.t > 10000 ? "r" : r.t > 5000 ? "o" : r.t >= 3000 ? "y" : "g";
const kaliPoin = (ok, ms) => !ok ? 0 : ms < 3000 ? 10 : ms <= 5000 ? 7 : ms <= 10000 ? 4 : 2;
// Pasangan yang sudah pernah benar: separuh poin saat pertama kali benar minggu ini, atau bila menyamai atau memecahkan
// waktu tercepat minggu ini; 1 poin bila lebih lambat.
// Dibandingkan per 0,1 detik, sama seperti waktu yang dilihat anak. r = data pasangan SEBELUM jawaban ini dicatat.
const POIN_KALI_LAMBAT = 1, POIN_KALI_SEMPURNA = 10;
const kaliRekor = r => (kaliIni(r) || {}).t || 0;
const kaliLambat = (r, ms) => { const t = kaliRekor(r); return !!(r && r.b > 0 && t && Math.round(ms / 100) > Math.round(t / 100)); };
const kaliDapat = (r, ok, ms) => !ok ? 0 : !(r && r.b > 0) ? kaliPoin(ok, ms) : kaliLambat(r, ms) ? POIN_KALI_LAMBAT : separuh(kaliPoin(ok, ms));
const PASANG = []; for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) PASANG.push([a, b]);
// wk: lihat kaliLihat.
function kaliRingkas(q, wk) { const c = { g: 0, y: 0, o: 0, r: 0, a: 0 }; PASANG.forEach(([a, b]) => { const r = (q || {})[kaliKey(a, b)]; c[kaliWarna(kaliLihat(r, wk))]++; }); return c; }
const detik = ms => (ms / 1000).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const WARNA_KALI = { g: "kurang dari 3 detik", y: "3 sampai 5 detik", o: "lebih dari 5 sampai 10 detik", r: "belum benar atau lebih dari 10 detik", a: "belum muncul" };
function kaliTabel(q, wk) {
  q = q || {};
  let h = `<table class="mx" aria-label="Tabel penguasaan perkalian 1 sampai 10"><tr><th>×</th>${[...Array(10)].map((_, j) => `<th>${j + 1}</th>`).join("")}</tr>`;
  for (let a = 1; a <= 10; a++) {
    h += `<tr><th>${a}</th>`;
    for (let b = 1; b <= 10; b++) {
      const r0 = q[kaliKey(a, b)], r = r0 && (x => x && Object.assign({}, r0, x))(kaliLihat(r0, wk)), w = kaliWarna(r);
      const tip = `${a} × ${b} = ${a * b}: ` + (!r || !r.n ? "belum muncul" : (r.t ? "tercepat " + detik(r.t) + " detik" : "belum benar") + ` · sejak awal benar ${r.b || 0}× · salah ${r.s || 0}×`);
      h += `<td class="m-${w}" title="${esc(tip)}">${r && r.t ? detik(r.t) : ""}</td>`;
    }
    h += "</tr>";
  }
  return h + "</table>";
}
function kaliLegenda(q, wk) {
  const c = kaliRingkas(q, wk);
  return `<div class="leg">${["g", "y", "o", "r", "a"].map(w => `<span><i class="m-${w}"></i>${WARNA_KALI[w]} (${c[w]})</span>`).join("")}</div>
  <p class="mut"><small>Angka di kotak = waktu jawaban benar tercepat (detik). Tabel cermin: 7 × 8 dan 8 × 7 dihitung satu pasangan, jadi ada 55 pasangan. Angka dalam kurung = banyak pasangan.</small></p>`;
}
function logSession(e) { P.log.push(e); P.log = P.log.slice(-60); LOGD = true; sched(); }
function sync(s) { SYNC = s; const e = $id("sync"); if (e) e.textContent = s; }
function sched() { clearTimeout(ft); ft = setTimeout(flush, 1200); sync("Belum tersimpan"); }
const offline = () => navigator.onLine === false;

// ---------- antrean jawaban di HP ----------
// Setiap kiriman jawaban juga disalin ke localStorage sampai server menerimanya. Firestore sendiri sudah mengantre
// tulisan di cache perangkat, tetapi salinan ini menjaga jawaban di mode aman (tanpa cache), di tab kedua,
// dan bila aplikasi ditutup sebelum sempat tersambung internet. Saat profil anak dibuka lagi, salinan yang lebih baru
// dari data server dikirim ulang (lihat pakaiAntre).
// Bentuk: { "<fid>/<id anak>": { n, last, q: {...}, days: {...}, log? } }
const ANTRE = "mat.antre";
let SEQ = Date.now(), PEND = 0;
function antreAll() { try { const a = JSON.parse(ls.get(ANTRE) || "{}"); return a && typeof a === "object" ? a : {}; } catch (e) { return {}; } }
function antreSet(all) { if (Object.keys(all).length) ls.set(ANTRE, JSON.stringify(all)); else ls.del(ANTRE); net(); }
function antreTambah(key, patch, n) {
  const all = antreAll(), a = all[key] || (all[key] = { q: {}, days: {} });
  a.n = n; a.last = patch.last;
  if (patch.q) a.q = Object.assign(a.q || {}, patch.q);
  if (patch.days) a.days = Object.assign(a.days || {}, patch.days);
  if (patch.log) a.log = patch.log;
  antreSet(all);
}
// Server sudah menerima tulisan ke-n. Tulisan diterima berurutan, jadi bila n yang terakhir, semua sudah terkirim.
function antreSelesai(key, n) { const all = antreAll(); if (all[key] && (n == null || all[key].n === n)) { delete all[key]; antreSet(all); } }
// Salinan data anak yang terakhir diterima dari server, juga di localStorage. Dipakai saat HP offline dan cache
// Firestore di HP lebih lama (mis. setelah memakai mode aman, yang tidak menyimpan cache di HP).
const SALIN = "mat.salinan";
function salinSimpan(id) {
  if (!FID || !id || !KIDS[id]) return;
  try { ls.set(SALIN, JSON.stringify({ k: FID + "/" + id, d: KIDS[id] })); } catch (e) { /* abaikan */ }
}
function salinBaca(id) {
  try { const s = JSON.parse(ls.get(SALIN) || "null"); return s && s.k === FID + "/" + id && s.d && typeof s.d === "object" ? s.d : null; } catch (e) { return null; }
}
// Data anak yang paling baru: dari Firestore (server atau cache), atau salinan di localStorage bila lebih baru.
function dataAnak(id) { const sl = salinBaca(id), k = KIDS[id]; return sl && (sl.last || 0) > ((k && k.last) || 0) ? sl : k; }
const antreAda = () => Object.keys(antreAll()).some(k => k.indexOf(FID + "/") === 0);
// Data dari server (bukan cache, tanpa tulisan tertunda) sudah memuat jawaban di salinan: salinan dihapus.
function antreCek(fromCache, pending) {
  if (fromCache || pending || !FID) return;
  const all = antreAll(); let ubah = false;
  Object.keys(all).forEach(k => {
    const [f, id] = k.split("/");
    if (f === FID && KIDS[id] && (KIDS[id].last || 0) >= (all[k].last || 0) && !(id === CUR && PEND)) { delete all[k]; ubah = true; }
  });
  if (ubah) antreSet(all);
}
// Saat profil dibuka: jawaban di salinan yang belum ada di data (server atau cache) dimasukkan lagi dan dikirim.
function pakaiAntre(id) {
  const a = antreAll()[FID + "/" + id];
  if (!a || !P || !((a.last || 0) > (P.last || 0))) return;
  Object.keys(a.q || {}).forEach(k => { if (a.q[k] && typeof a.q[k] === "object") { P.q[k] = a.q[k]; DQ.add(k); } });
  Object.keys(a.days || {}).forEach(k => { if (a.days[k] && typeof a.days[k] === "object") { const kor = P.days[k] && P.days[k].kor; P.days[k] = a.days[k]; if (kor !== undefined) P.days[k].kor = kor; DD.add(k); } });
  if (Array.isArray(a.log)) { P.log = norm({ log: a.log }).log; LOGD = true; }
  P.last = a.last;
  sched();
}
function status() {
  if (PEND) sync(offline() || OFFLINE ? "Tersimpan di HP, dikirim saat online" : "Mengirim…");
  else if (!DQ.size && !DD.size && !LOGD && SYNC) sync("Tersimpan");
  net();
}
// Mengirim jawaban yang belum terkirim. Tidak menunggu jawaban server: saat offline, tulisan masuk antrean di HP
// dan langsung bisa disusul tulisan berikutnya.
function flush() {
  clearTimeout(ft);
  if (!FID || !CUR || !P) return;
  if (!DQ.size && !DD.size && !LOGD) return;
  const qs = [...DQ], ds = [...DD], lg = LOGD;
  DQ.clear(); DD.clear(); LOGD = false;
  // Peta kosong jangan ikut dikirim: pada setDoc merge, peta kosong MENIMPA isi lama (q atau days jadi kosong).
  const patch = { last: P.last };
  if (qs.length) { patch.q = {}; qs.forEach(id => { patch.q[id] = P.q[id]; }); }
  // kor hanya ditulis dari dashboard orang tua, jadi tidak ikut dikirim dari sini.
  if (ds.length) { patch.days = {}; ds.forEach(k => { const d = Object.assign({}, P.days[k]); delete d.kor; patch.days[k] = d; }); }
  if (lg) patch.log = P.log;
  const fid = FID, kid = CUR, key = fid + "/" + kid, n = ++SEQ;
  antreTambah(key, patch, n);
  PEND++; status();
  B.saveKid(fid, kid, patch).then(() => { PEND--; antreSelesai(key, n); status(); }, e => {
    PEND--;
    if (e && (e.code === "permission-denied" || e.code === "invalid-argument")) {
      // Ditolak server: mengirim ulang tidak akan berhasil, jadi salinannya dibuang.
      antreSelesai(key, null);
      sync(e.code === "permission-denied" ? "Data anak ini tidak bisa disimpan" : "Gagal menyimpan: data ditolak (" + String(e.message || "").slice(0, 80) + ")");
      net(); return;
    }
    if (FID === fid && CUR === kid) { qs.forEach(i => DQ.add(i)); ds.forEach(k => DD.add(k)); if (lg) LOGD = true; }
    sync("Belum tersimpan, mencoba lagi"); ft = setTimeout(flush, 8000); net();
  });
}
window.addEventListener("pagehide", flush);
window.addEventListener("online", () => { status(); flush(); });
window.addEventListener("offline", status);
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

// ---------- masuk keluarga ----------
function tahap(t) { TAHAP = t; if (scr === "muat" && (SLOW || ERR)) render(true); }
async function boot() {
  if (!B.configured()) { scr = "setup"; render(true); return; }
  render(true);
  lambat();
  tahap("menyiapkan akun");
  // Firebase Auth bisa butuh sampai 30 detik saat jaringan lambat (memeriksa akun ke server login). Tunggu sampai selesai.
  try { await batas(B.ready(), 40000); } catch (e) { /* lanjut, enter() menangani */ }
  KODE = ls.get("mat.kode") || "";
  if (!KODE) { clearTimeout(slowT); clearTimeout(amanT); scr = "kode"; render(true); return; }
  await enter(KODE, true);
}
async function enter(kode, silent) {
  try {
    const fid = await B.famId(kode);
    tahap("masuk");
    if (!B.siap()) { tahap("menunggu server login"); await batas(B.ready(), 40000).catch(() => {}); tahap("masuk"); }
    // Akun belum terbaca: jangan masuk sebagai tamu, karena itu bisa mengeluarkan akun orang tua yang tersimpan di HP ini.
    if (!B.siap()) throw { code: "auth-lambat" };
    if (!B.user()) await batas(B.signAnon(), 20000);
    // Kode yang sudah tersimpan di perangkat ini cukup dicek dari salinan di perangkat (keluarga tidak bisa dihapus),
    // jadi data anak langsung dimuat tanpa menunggu server.
    let info = silent ? await batas(B.famInfoCache(fid), 3000).catch(() => null) : null, cek = false;
    if (!info) {
      tahap("memeriksa kode keluarga");
      try { info = await batas(B.famInfo(fid), 8000); }
      catch (e) { if (silent && e && (e.code === "unavailable" || e.code === "timeout")) { info = { exists: true, ownerUid: null }; cek = true; } else throw e; }
    }
    if (!info.exists) { ls.del("mat.kode"); KODE = ""; MSG = "Kode keluarga tidak ditemukan. Periksa penulisannya."; clearTimeout(slowT); clearTimeout(amanT); scr = "kode"; render(true); return; }
    unsub();
    FID = fid; KODE = kode; ls.set("mat.kode", kode); MSG = "";
    PARENT = isOwner(info);
    READY = false; SLOW = false; ERR = null; scr = "muat"; render(true);
    tahap("mengambil data anak");
    subscribe();
    // Server belum menjawab tadi: cek lagi di belakang layar supaya tombol dashboard orang tua tetap muncul.
    if (cek) B.famInfo(fid).then(i => { if (FID === fid && i.exists && isOwner(i) !== PARENT) { PARENT = isOwner(i); render(false); } }).catch(() => {});
  } catch (e) { MSG = errText(e); scr = silent ? "muat" : "kode"; ERR = silent ? (e && e.code) || "error" : null; render(true); }
}
function isOwner(info) { const u = B.user(); return !!(u && !u.isAnonymous && info && info.ownerUid && u.uid === info.ownerUid); }
// Bila masih di layar "Menghubungkan…" setelah 10 detik, tampilkan tombol bantuan.
// Setelah 20 detik, muat ulang sekali dalam mode aman (tanpa cache di perangkat, long polling).
function lambat() {
  clearTimeout(slowT); clearTimeout(amanT);
  slowT = setTimeout(() => { SLOW = true; if (scr === "muat") render(true); }, 10000);
  // Tanpa internet, mode aman tidak membantu (justru tidak bisa membuka data dari HP), jadi tidak dipakai.
  // Mode aman hanya membantu bila macet di Firestore. Saat masih menunggu server login, memuat ulang justru mengulang dari awal.
  amanT = setTimeout(() => { if (scr === "muat" && !READY && B.siap() && !B.aman && !offline() && !ss.get("mat.cobaAman")) { ss.set("mat.cobaAman", "1"); B.setAman(true); location.reload(); } }, 20000);
}
function unsub() { UN.forEach(f => { try { f(); } catch (e) { /* abaikan */ } }); UN = []; clearTimeout(slowT); clearTimeout(amanT); }
function subscribe() {
  UN.push(B.watchKids(FID, (list, fromCache, pending) => {
    KIDS = {}; list.forEach(k => { if (okId(k.id)) KIDS[k.id] = k.data; });
    OFFLINE = fromCache;
    antreCek(fromCache, pending);
    if (!fromCache && CUR) salinSimpan(CUR);
    if (!READY) { READY = true; clearTimeout(slowT); clearTimeout(amanT); onReady(); }
    else refreshP();
    if (!LAYAR_ANAK.has(scr)) render(false);
  }, e => { ERR = (e && e.code) || "error"; MSG = errText(e); clearTimeout(slowT); if (scr === "muat") render(true); }));
  UN.push(B.watchBank(FID, list => {
    const f = list.find(b => b.id === FINAL_DOC);
    FIN_ON = f && Array.isArray(f.data.items) ? f.data.items.filter(x => typeof x === "string") : [];
    BANKS = list.filter(b => b.id !== FINAL_DOC).map(b => ({ id: b.id, judul: b.data.judul || b.id, items: Array.isArray(b.data.items) ? b.data.items : [] }))
      .sort((a, b) => String(a.judul).localeCompare(String(b.judul)));
    rebuild();
    if (scr.indexOf("dash") === 0 || scr === "riwayat" || LAYAR_ANAK.has(scr)) render(false);
  }, () => { /* soal tambahan tidak wajib */ }));
  lambat();
}
function onReady() {
  if (scr !== "muat") return;
  const r = ls.get("mat.anak");
  if (r && KIDS[r]) pilih(r); else { scr = "pilih"; render(true); }
}
function refreshP() { if (CUR && KIDS[CUR] && !DQ.size && !DD.size && !LOGD && !PEND && !Z && !KZ) P = norm(clone(dataAnak(CUR))); }
function pilih(id) {
  if (!KIDS[id]) return;
  CUR = id; P = norm(clone(dataAnak(id))); DQ.clear(); DD.clear(); LOGD = false; ls.set("mat.anak", id); sync(""); pakaiAntre(id); scr = "home"; render(true);
}

// ---------- aksi (delegasi event) ----------
const A = {};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const f = A[b.dataset.act];
  if (f) { e.preventDefault(); f(b.dataset, b); }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  const t = e.target;
  if (t && t.dataset && t.dataset.enter && A[t.dataset.enter]) { e.preventDefault(); A[t.dataset.enter](t.dataset, t); }
});

A.kodeMasuk = () => {
  const k = normKode($id("ko").value); KODE_IN = $id("ko").value;
  if (k.length < 10) { MSG = "Kode keluarga minimal 10 karakter."; render(true); return; }
  MSG = ""; scr = "muat"; render(true); enter(k, false);
};
A.keOrtu = () => { const i = $id("ko"); if (i) KODE_IN = i.value; MSG = ""; scr = "ortu"; render(true); };
A.keKode = () => { MSG = ""; scr = "kode"; render(true); };
function amsg(t) { const e = $id("am"); if (e) e.innerHTML = t ? `<div class="note" role="alert">${esc(t)}</div>` : ""; else { MSG = t; render(true); } }
async function ortuAuth(mode) {
  const kodeRaw = $id("ko").value, em = $id("em").value.trim(), pw = $id("pw").value;
  KODE_IN = kodeRaw; const kode = normKode(kodeRaw);
  if (kode.length < 10) { amsg("Kode keluarga minimal 10 karakter. Contoh: tiga kata acak dan angka, seperti jeruk-biru-meja-72."); return; }
  if (!em || !pw) { amsg("Isi email dan password."); return; }
  amsg("Memproses…");
  try {
    const fid = await B.famId(kode);
    if (mode === "signup") {
      await B.parentSignup(em, pw);
      const info = await B.famInfo(fid);
      if (info.exists) { await B.logout(); amsg("Kode ini sudah dipakai keluarga lain. Pilih kode lain, atau gunakan Masuk."); return; }
      await B.createFamily(fid);
    } else {
      await B.parentLogin(em, pw);
      const info = await B.famInfo(fid);
      if (!info.exists || info.ownerUid !== B.user().uid) { await B.logout(); amsg("Kode keluarga tidak cocok dengan akun ini."); return; }
    }
    MSG = ""; await enter(kode, false);
  } catch (e) { amsg(errText(e)); }
}
A.ortuLogin = () => ortuAuth("login");
A.ortuSignup = () => ortuAuth("signup");
A.pilih = d => pilih(d.id);
A.tes = async () => {
  const els = ["tesw", "tesd"].map($id).filter(Boolean); const put = t => els.forEach(e => { e.textContent = t; });
  put("Menguji koneksi ke server…");
  const t0 = Date.now();
  try {
    await Promise.race([B.pingServer(FID), new Promise((_, rej) => setTimeout(() => rej({ code: "timeout", message: "tidak ada jawaban dalam 15 detik" }), 15000))]);
    put("Server terjangkau (" + (Date.now() - t0) + " ms). Koneksi baik.");
  } catch (e) { put("Gagal: " + ((e && e.code) || "?") + " – " + ((e && e.message) || "").slice(0, 160)); }
};
A.ganti = async () => { await flush(); CUR = null; P = null; DQ.clear(); DD.clear(); LOGD = false; ls.del("mat.anak"); sync(""); scr = "pilih"; render(true); };
A.gantiKode = async () => {
  await flush(); unsub(); ls.del("mat.kode"); ls.del("mat.anak");
  KODE = ""; FID = null; KIDS = {}; BANKS = []; FIN_ON = []; rebuild(); CUR = null; P = null; READY = false; PARENT = false; MSG = ""; scr = "kode"; render(true);
};
A.addKid = async () => {
  const m = $id("msg"), name = $id("nm").value.trim().slice(0, 20);
  if (!name) { m.textContent = "Tulis nama panggilan dulu."; return; }
  if (Object.values(KIDS).some(k => String(k.name).toLowerCase() === name.toLowerCase())) { m.textContent = "Nama itu sudah ada. Pilih dari daftar di atas."; return; }
  const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  m.textContent = "Menyimpan…";
  const w = B.createKid(FID, id, blank(name));
  // Tanpa internet, profil tersimpan di HP dan dikirim nanti; tidak perlu menunggu server.
  if (offline()) { w.catch(() => {}); KIDS[id] = KIDS[id] || blank(name); pilih(id); return; }
  try { await w; KIDS[id] = KIDS[id] || blank(name); pilih(id); }
  catch (e) { m.textContent = errText(e); }
};
A.delAsk = d => { CONFIRM = d.id; render(true); };
A.delNo = () => { CONFIRM = null; render(true); };
A.delKid = async d => {
  try { await B.deleteKid(FID, d.id); delete KIDS[d.id]; if (CUR === d.id) { CUR = null; P = null; ls.del("mat.anak"); } } catch (e) { /* tampilkan ulang */ }
  CONFIRM = null; render(true);
};
A.openDash = () => { if (!PARENT) return; go("dash"); };
A.tutupDash = () => { CONFIRM = null; CONFIRMB = null; RWK = null; up(); };
A.keluarAkun = async () => {
  await flush();
  try { await B.logout(); await B.signAnon(); } catch (e) { /* abaikan */ }
  PARENT = false; scr = CUR ? "home" : "pilih"; render(true);
};
function checkBank(d) {
  if (!d || typeof d !== "object") return "bukan JSON yang benar";
  if (!/^[a-z0-9-]{1,40}$/.test(d.nama || "")) return "\"nama\" harus huruf kecil, angka, atau tanda minus";
  if (!Array.isArray(d.items) || !d.items.length) return "tidak ada soal";
  if (JSON.stringify(d).length > 900000) return "terlalu besar (maksimal 900 KB per file)";
  for (const x of d.items) {
    if (!Number.isInteger(x.id) || typeof x.t !== "string" || ![1, 2, 3].includes(x.l) || typeof x.q !== "string" || typeof x.p !== "string") return "format soal salah (id " + x.id + ")";
    if (x.o) { if (!Array.isArray(x.o) || !Number.isInteger(x.a)) return "pilihan atau jawaban salah (id " + x.id + ")"; }
    else if (typeof x.a !== "string") return "jawaban isian harus berupa teks (id " + x.id + ")";
  }
  return "";
}
A.upBank = async () => {
  const files = [...($id("fb").files || [])];
  if (!files.length) { MSGB = "Pilih file JSON dulu."; render(true); return; }
  const out = [];
  for (const f of files) {
    try {
      const d = JSON.parse(await f.text()), v = checkBank(d);
      if (v) { out.push(f.name + ": " + v); continue; }
      await B.putBank(FID, d.nama, { judul: d.judul || d.nama, items: d.items });
      out.push(f.name + ": berhasil, " + d.items.length + " soal");
    } catch (e) { out.push(f.name + ": gagal. " + errText(e)); }
  }
  MSGB = out.join(" · "); render(true);
};
A.bankAsk = d => { CONFIRMB = d.id; render(true); };
A.bankNo = () => { CONFIRMB = null; render(true); };
A.bankDel = async d => { try { await B.delBank(FID, d.id); } catch (e) { MSGB = errText(e); } CONFIRMB = null; render(true); };

// ---------- tampilan ----------
function typing() { const a = document.activeElement; return !!a && a.tagName === "INPUT"; }
function render(force) {
  if (!force && (Z || KZ || typing())) return;
  net();
  if (!force && scr === "tentang") return; // isinya tetap; bagian yang sedang dibuka jangan tertutup lagi
  try { ({ setup: vSetup, muat: vMuat, kode: vKode, ortu: vOrtu, pilih: vPilih, home: vHome, dash: vDash, dashPerf: vDashPerf, dashSet: vDashSet, dashSoal: vDashSoal, riwayat: vRiwayat,
    tugas: vTugas, topik: vTopik, simulasi: vSimulasi, final: vFinal, kali: vKali, prestasi: vPrestasi, materi: vMateri, tentang: vTentang })[scr](); }
  catch (e) {
    // Jangan diam-diam macet: tampilkan pesan galat dan jalan keluar.
    $.innerHTML = `<h1>Latihan Matematika</h1><div class="note" role="alert">Halaman tidak bisa ditampilkan (${esc((e && e.message) || e)}).</div>
    <div class="card"><button data-act="muatUlang">Muat ulang</button>${scr !== "pilih" && READY ? `<button class="g" data-act="kePilih">Pilih nama lagi</button>` : ""}</div>`;
  }
}
A.muatUlang = () => location.reload();
// Dari layar "Menghubungkan…": muat ulang dalam mode aman.
A.muatAman = () => { B.setAman(true); location.reload(); };
A.amanOff = () => { B.setAman(false); location.reload(); };
A.kePilih = () => { ls.del("mat.anak"); CUR = null; P = null; scr = "pilih"; render(true); };
const note = () => MSG ? `<div class="note" role="alert">${esc(MSG)}</div>` : "";
function warn(t) { const e = $id("w"); if (e) e.textContent = t; }

function vSetup() {
  $.innerHTML = `<h1>Latihan Matematika</h1><div class="note">Aplikasi belum dihubungkan ke Firebase. Isi file <code>js/firebase-config.js</code> sesuai docs/PANDUAN.md, langkah A5.</div>`;
}
function vMuat() {
  const bad = ERR ? `<div class="note" role="alert">Penyimpanan tidak bisa dibuka (${esc(ERR)}). ${esc(MSG)}</div>` : "";
  $.innerHTML = `<h1>Latihan Matematika</h1><p class="mut" role="status">Menghubungkan…</p>${bad}
  ${(SLOW || ERR) ? `<div class="card"><p>${offline() ? "HP sedang offline. Bila aplikasi belum pernah dibuka di HP ini dengan internet, sambungkan internet dulu sekali." : !B.siap() ? "Sedang menunggu server login. Bila sinyal lemah, ini bisa sampai 30 detik, jadi tunggu dulu sebelum menekan tombol." : "Terlalu lama? Periksa koneksi internet, dan tutup tab lain yang membuka situs ini."}</p>
  <p class="mut"><small>Langkah sekarang: ${esc(TAHAP || "memulai")}${B.aman ? " · mode aman" : ""}</small></p>
  ${B.aman ? `<button data-act="muatUlang">Muat ulang</button>` : `<button data-act="muatAman">Muat ulang (mode aman)</button>`}<button class="g" data-act="gantiKode">Masukkan kode lagi</button></div>` : ""}`;
}
function vKode() {
  $.innerHTML = `<h1>Latihan Matematika</h1><p class="mut">Masukkan kode keluarga untuk mulai. Minta kodenya ke orang tua.</p>${note()}
  <div class="card"><label for="ko"><b>Kode keluarga</b></label><br>
  <input id="ko" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="contoh: jeruk-biru-meja-72" value="${esc(KODE_IN)}" data-enter="kodeMasuk" style="width:100%"><br>
  <button data-act="kodeMasuk">Masuk</button></div>
  <button class="g" data-act="keOrtu">Orang tua? Masuk atau buat keluarga baru</button>
  ${kakiVersi()}`;
}
function vOrtu() {
  $.innerHTML = `<div class="top"><h1>Akun orang tua</h1><button class="g" data-act="keKode">Kembali</button></div><div id="am">${note()}</div>
  <div class="card">
  <label class="field"><b>Kode keluarga</b><input id="ko" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="kode untuk keluarga ini" value="${esc(KODE_IN)}"></label>
  <label class="field"><b>Email</b><input id="em" type="email" autocomplete="username" autocapitalize="none"></label>
  <label class="field"><b>Password</b><input id="pw" type="password" autocomplete="current-password" data-enter="ortuLogin"></label>
  <button data-act="ortuLogin">Masuk</button><button class="g" data-act="ortuSignup">Buat keluarga baru</button>
  <p class="mut"><small>Keluarga baru: pilih kode yang panjang dan sulit ditebak (minimal 10 karakter), lalu buat akun. Catat kodenya. Kode inilah yang dimasukkan di perangkat anak.</small></p></div>`;
}
function vPilih() {
  const ids = Object.keys(KIDS).sort((a, b) => String(KIDS[a].name).localeCompare(String(KIDS[b].name)));
  $.innerHTML = `<h1>Siapa yang latihan?</h1><p class="mut">Pilih namamu. Progres tersimpan otomatis.</p>
  <div class="card">${ids.length ? ids.map(id => `<button class="kid" data-act="pilih" data-id="${id}">${esc(KIDS[id].name)}<br><small class="mut">Terakhir latihan: ${rel(KIDS[id].last)}</small></button>`).join("") : (OFFLINE && offline() ? `<p class="mut">Daftar anak belum tersimpan di HP ini. Sambungkan internet sekali, lalu buka lagi.</p>` : `<p class="mut">Belum ada profil. Tulis nama anak di bawah untuk memulai.</p>`)}</div>
  <div class="card"><h2>Tambah anak</h2><input id="nm" maxlength="20" placeholder="Nama panggilan" autocomplete="off" data-enter="addKid"><button data-act="addKid">Tambah</button><p id="msg" class="mut" role="status"></p></div>
  ${PARENT ? `<button class="g" data-act="openDash">Dashboard orang tua</button>` : ""}
  <p><button class="g" data-act="gantiKode"><small>Ganti kode keluarga</small></button></p>
  ${kakiVersi()}`;
}
// Soal yang sudah benar: jawaban terakhirnya benar (data lama tanpa "last" dianggap benar bila pernah benar).
const benar = id => { const r = P && P.q[id]; return !!r && (r.last === 1 || (r.last === undefined && r.b > 0)); };
// Pilihan "hanya soal yang belum benar" disimpan di perangkat ini.
let SIMB = ls.get("mat.simBelum") === "1";
// Soal latihan harian liburan (punya "h" = hari ke-) baru muncul di latihan lain setelah harinya tiba.
const tersedia = q => !q.h || q.h <= lbNow();
function simList(s, belum) { return Q.filter(q => tersedia(q) && (!s.src || String(q.s).indexOf(s.src) === 0) && (!s.tipe || (s.tipe === "isian") === !q.o) && (!belum || !benar(q.id))); }
function simRow(s, i) {
  const all = simList(s).length, c = SIMB ? simList(s, true).length : all;
  const info = `${all && !c ? "" : (Math.min(s.n, c) || s.n) + " soal · "}${s.m} menit · ${esc(s.cat)}`;
  let act;
  if (!all) act = `<small class="mut">Belum ada soalnya. Orang tua bisa mengunggahnya di dashboard.</small>`;
  else if (!c) act = `<small class="mut">Semua ${all} soal sudah dijawab benar. Hebat! Matikan pilihan di atas untuk mengulang semua soal.</small>`;
  else act = `<button data-act="sim" data-i="${i}">Mulai</button>`;
  return `<p><b>${esc(s.nama)}</b><br><small class="mut">${SIMB && all ? `${c} dari ${all} soal belum benar · ` : ""}${info}</small><br>${act}</p>`;
}
document.addEventListener("change", e => {
  if (e.target && e.target.id === "simb") { SIMB = e.target.checked; ls.set("mat.simBelum", SIMB ? "1" : "0"); if (scr === "simulasi" && !Z) render(true); }
});
// ---------- rencana OSN ----------
// Minggu ke berapa hari ini di rencana (bisa < 1 sebelum mulai, atau > 36 setelah selesai).
let RW = 0; // minggu yang sedang dilihat di beranda; 0 = minggu ini
const tglPendek = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
function rnAwal(i) { const d = new Date(MULAI + "T00:00:00"); d.setDate(d.getDate() + 7 * (i - 1)); return d; }
function rnNow() { return Math.floor(Math.round((new Date(dayKey() + "T00:00:00") - new Date(MULAI + "T00:00:00")) / 864e5) / 7) + 1; }
function rnTanggal(i) { const a = rnAwal(i), b = rnAwal(i); b.setDate(b.getDate() + 6); return tglPendek(a) + " – " + tglPendek(b); }
// Topik terlemah: akurasi terendah di antara topik yang sudah dijawab minimal 5 kali.
function topikLemah() {
  return T.map(t => { let b = 0, n = 0; Q.filter(x => x.t === t).forEach(q => { const r = P.q[q.id]; if (r) { b += r.b; n += r.b + r.s; } }); return { t: t, n: n, p: n ? b / n : 0 }; })
    .filter(x => x.n >= 5).sort((a, b) => a.p - b.p);
}
function rnTopik(w) {
  if (!w.lemah) return { t: w.t || [], lemah: "" };
  const x = topikLemah()[w.lemah - 1];
  return x ? { t: [x.t], lemah: x.t } : { t: T.slice(), lemah: "" };
}
const teksSoal = q => String(q.q || "").replace(/<[^>]*>/g, " ").toLowerCase();
// Soal yang cocok dengan materi minggu itu: per topik, lalu disaring tingkat dan kata kunci bila soalnya cukup.
function rnList(w) {
  let out = [];
  rnTopik(w).t.forEach(tp => {
    let base = Q.filter(q => q.t === tp && tersedia(q) && (!w.y || (w.y === "isian") === !q.o));
    if (w.l) { const f = base.filter(q => w.l.includes(q.l)); if (f.length >= 3) base = f; }
    const kw = w.k && w.k[tp];
    if (kw) { const f = base.filter(q => { const s = teksSoal(q); return kw.some(k => s.indexOf(k) >= 0); }); if (f.length >= 3) base = f; }
    out = out.concat(base);
  });
  return out;
}
// Soal yang belum benar didahulukan, lalu diurutkan dari yang mudah.
function rnPilih(list, n) { return shuf(list.filter(q => !benar(q.id))).concat(shuf(list.filter(q => benar(q.id)))).slice(0, n).sort((a, b) => a.l - b.l); }
const simIdx = nama => SIMS.findIndex(s => s.nama.indexOf(nama) === 0);
function rnCard() {
  const now = rnNow(), N = RENCANA.length;
  const i = RW || Math.min(Math.max(now, 1), N), w = RENCANA[i - 1];
  const nav = `<p><button class="g" data-act="rnGo" data-d="-1" ${i <= 1 ? "disabled" : ""}>‹ Sebelumnya</button><button class="g" data-act="rnGo" data-d="1" ${i >= N ? "disabled" : ""}>Berikutnya ›</button>${RW && RW !== now ? `<button class="g" data-act="rnGo" data-d="0">Minggu ini</button>` : ""}</p>`;
  if (now > N && !RW) return `<div class="card"><h2>Rencana OSN</h2><p>Rencana 36 minggu sudah selesai. Hebat sudah sampai sini!</p><p><button class="g" data-act="rnGo" data-d="-1">‹ Lihat minggu terakhir</button></p></div>`;
  const kap = i === now ? "Minggu ini" : now < 1 && i === 1 ? "Mulai Senin, " + tglPendek(rnAwal(1)) : i < now ? "Minggu yang sudah lewat" : "Minggu yang akan datang";
  const tp = rnTopik(w), list = rnList(w), n = w.n || 10, ok = list.filter(q => benar(q.id)).length;
  const si = w.sim ? simIdx(w.sim) : -1;
  const topik = w.lemah ? (tp.lemah ? "Topik terlemahmu sekarang: <b>" + esc(tp.lemah) + "</b>" : "Belum cukup data untuk memilih topik terlemah, jadi latihannya campuran semua topik.") : esc(tp.t.length > 4 ? "Semua topik" : tp.t.join(", "));
  return `<div class="card"><h2>Latihan minggu ini</h2>
  <small class="mut">${kap} · Minggu ${i} dari ${N} · ${rnTanggal(i)} · Fase ${w.f}: ${esc(FASE[w.f])}</small>
  <p><b>Materi:</b> ${esc(w.m)}</p><p><b>Latihan:</b> ${esc(w.x)}</p>
  <p class="mut"><small>${topik}${w.y ? " · " + (w.y === "isian" ? "isian singkat" : "pilihan ganda") : ""}${list.length ? " · " + ok + " dari " + list.length + " soal sudah benar" : ""}</small></p>
  ${list.length ? `<button data-act="rnLat" data-i="${i}">Latihan ${Math.min(n, list.length)} soal</button>` : `<p class="mut"><small>Belum ada soal untuk materi ini. Orang tua bisa mengunggahnya di dashboard.</small></p>`}
  ${si >= 0 ? `<button class="g" data-act="sim" data-i="${si}">Simulasi ${esc(w.sim)}</button>` : ""}
  ${materiUntuk(tp.t).length ? `<div class="hd">Materi singkat</div>${materiUntuk(tp.t).map(j => `<button class="g lebar" data-act="materi" data-i="${j}">📖 ${esc(MATERI[j].j)}</button>`).join("")}` : ""}
  ${nav}</div>`;
}
// ---------- program liburan (tugas harian) ----------
let RD = 0; // hari yang sedang dilihat; 0 = hari ini
function lbTgl(i) { const d = new Date(LIBUR_MULAI + "T00:00:00"); d.setDate(d.getDate() + i - 1); return d; }
function lbNow() { return Math.round((new Date(dayKey() + "T00:00:00") - new Date(LIBUR_MULAI + "T00:00:00")) / 864e5) + 1; }
const lbAktif = () => lbNow() <= LIBUR.length;
// Hari dianggap selesai bila latihan hari itu sudah dikerjakan dan simulasinya sudah dicoba pada tanggal itu.
function lbStatus(i, log) {
  const h = LIBUR[i - 1], k = dayKey(lbTgl(i)), lg = (log || []).filter(l => l && !Array.isArray(l));
  const lat = h.t ? lg.filter(l => String(l.l || "").indexOf("Hari " + i + " ·") === 0) : [];
  const sims = (h.sim || []).map(nm => lg.filter(l => l.y === "s" && dayKey(l.t) === k && String(l.l || "").indexOf(nm) >= 0 && (l.st === "s" || l.st === "w")));
  const selesai = (!h.t || lat.length > 0) && sims.every(x => x.length > 0);
  return { lat: lat, sims: sims, selesai: selesai };
}
function lbCard() {
  const now = lbNow(), N = LIBUR.length, i = RD || Math.min(Math.max(now, 1), N), h = LIBUR[i - 1];
  const tgl = lbTgl(i).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
  const kap = i === now ? "Hari ini" : now < 1 && i === 1 ? "Mulai" : i < now ? "Sudah lewat" : "Akan datang";
  const st = lbStatus(i, P.log), D = lbSoal(i), list = h.t ? (D.length ? D : rnList(h)) : [], n = h.n || 15;
  const ok = list.filter(q => benar(q.id)).length, baru = D.filter(q => !P.q[q.id]).length;
  const done = [];
  if (h.t && st.lat.length) { const l = st.lat[st.lat.length - 1]; done.push("Latihan sudah dikerjakan (" + l.k + "/" + l.n + " benar)"); }
  (h.sim || []).forEach((nm, j) => { const x = st.sims[j]; if (x.length) { const l = x[x.length - 1]; done.push("Simulasi " + nm + ": " + l.k + "/" + l.n + " benar"); } });
  const nav = `<p><button class="g" data-act="lbGo" data-d="-1" ${i <= 1 ? "disabled" : ""}>‹ Kemarin</button><button class="g" data-act="lbGo" data-d="1" ${i >= N ? "disabled" : ""}>Besok ›</button>${RD && RD !== now && now >= 1 ? `<button class="g" data-act="lbGo" data-d="0">Hari ini</button>` : ""}</p>`;
  return `<div class="card"><h2>${st.selesai ? "✓ " : ""}Tugas ${i === now ? "hari ini" : "hari ke-" + i}</h2>${i === now && st.selesai ? `<p class="poin">Tugas hari ini selesai. Bonus ${POIN_TUGAS} poin sudah masuk!</p>` : i === now ? `<p class="mut"><small>Selesaikan tugas hari ini untuk bonus ${POIN_TUGAS} poin.</small></p>` : ""}
  <small class="mut">${kap} · Hari ${i} dari ${N} · ${esc(tgl)} · Program liburan</small>
  <p><b>${esc(h.m)}</b></p>
  <ol class="tugas">${h.x.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
  ${MATERI[i] ? `<button class="g lebar" data-act="materi" data-i="${i}">📖 Materi singkat: ${esc(MATERI[i].j)}</button>` : ""}
  ${done.length ? `<p class="mut"><small>${done.map(esc).join(" · ")}</small></p>` : ""}
  ${h.t ? (list.length ? `<p class="mut"><small>${esc(rnTopik(h).t.join(", "))} · ${D.length ? D.length + " soal khusus hari ini, " + baru + " belum pernah dikerjakan" : ok + " dari " + list.length + " soal sudah benar"}</small></p><button data-act="lbLat" data-i="${i}">Latihan ${Math.min(n, list.length)} soal</button>` : `<p class="mut"><small>Belum ada soal untuk materi ini. Orang tua bisa mengunggahnya di dashboard.</small></p>`) : ""}
  ${(h.sim || []).map(nm => lbSimBtn(h, i, nm, now)).join("")}
  ${nav}</div>`;
}
A.lbGo = d => { const k = +d.d, N = LIBUR.length, cur = RD || Math.min(Math.max(lbNow(), 1), N); RD = k === 0 ? 0 : Math.min(Math.max(cur + k, 1), N); if (RD === lbNow()) RD = 0; render(true); };
// Soal khusus hari itu (dari file osn-liburan): yang belum pernah dikerjakan dulu, lalu yang belum benar.
// Bila kurang, ditambah dari soal lain yang cocok dengan materinya.
const lbSoal = i => Q.filter(q => q.h === i);
A.lbLat = d => {
  const i = +d.i, h = LIBUR[i - 1]; if (!h || !h.t) return;
  const n = h.n || 15, D = lbSoal(i);
  let pick = shuf(D.filter(q => !P.q[q.id])).concat(shuf(D.filter(q => P.q[q.id] && !benar(q.id))), shuf(D.filter(q => benar(q.id)))).slice(0, n);
  if (pick.length < n) { const ada = new Set(pick.map(q => q.id)); pick = pick.concat(rnPilih(rnList(h).filter(q => !ada.has(q.id)), n - pick.length)); }
  start(pick.sort((a, b) => a.l - b.l), false, 0, "Hari " + i + " · " + h.t.join(", "));
};
// Hari tes akhir: bila ada soal final OSN yang belum pernah dikerjakan, tes memakai soal itu (tanpa pembahasan, anak hanya melihat nilai).
// Soal final baru bisa dibuka mulai tanggal hari itu, dan tidak perlu dicentang dulu di dashboard.
function lbSimBtn(h, i, nm, now) {
  const cls = h.t ? `class="g" ` : "";
  const f = h.final ? FINALS.find(x => x.k === nm) : null, baru = f ? finBaru(f).length : 0;
  if (f && baru) return now >= i ? `<button ${cls}data-act="lbFin" data-k="${esc(nm)}">Tes akhir ${esc(nm)} (soal baru)</button>` : `<p class="mut"><small>Tes akhir ${esc(nm)}: ${baru} soal baru siap, terbuka ${esc(tglPendek(lbTgl(i)))}.</small></p>`;
  const si = simIdx(nm);
  return si >= 0 ? `<button ${cls}data-act="sim" data-i="${si}">Simulasi ${esc(nm)}</button>` : "";
}
A.lbFin = d => {
  const i = LIBUR.findIndex(x => x.final) + 1, f = FINALS.find(x => x.k === d.k);
  if (!i || !f || lbNow() < i) return;
  const list = finBaru(f).slice(0, f.n);
  if (!list.length) { warn("Belum ada soal tes akhir yang baru."); return; }
  start(shuf(list), true, finMenit(f, list.length) * 60, "Simulasi Final · " + f.nama + " (tes akhir liburan)", true);
};
A.rnGo = d => { const k = +d.d, N = RENCANA.length, cur = RW || Math.min(Math.max(rnNow(), 1), N + 1); RW = k === 0 ? 0 : Math.min(Math.max(cur + k, 1), N); if (RW === rnNow()) RW = 0; render(true); };
A.rnLat = d => { const i = +d.i, w = RENCANA[i - 1]; if (!w) return; const tp = rnTopik(w); start(rnPilih(rnList(w), w.n || 10), false, 0, "Rencana M" + i + " · " + (tp.lemah || (tp.t.length > 4 ? "Semua topik" : tp.t.join(", ")))); };

// ---------- beranda (menu) dan layar menu ----------
function levelInfo() {
  const tot = totalPoin(P.days), Lv = level(tot), a = perlu(Lv), b = perlu(Lv + 1);
  return { tot: tot, L: Lv, pct: Math.round((tot - a) / (b - a) * 100), sisa: b - tot };
}
function heroCard() {
  const li = levelInfo(), td = P.days[dayKey()] || {};
  return `<section class="hero"><div class="lv"><span><b>Level ${li.L}</b> · ${esc(judul(li.L))}</span><span class="poin">${li.tot.toLocaleString("id-ID")} poin</span></div>
  <div class="bar" role="img" aria-label="Menuju level ${li.L + 1}: ${li.pct}%"><i style="width:${li.pct}%"></i></div><small>${li.sisa.toLocaleString("id-ID")} poin lagi ke Level ${li.L + 1}</small>
  <div class="statbaris"><div class="stat"><b>🔥 ${streak(P.days)}</b><span>hari beruntun</span></div><div class="stat"><b>${poinHari(td)}</b><span>poin hari ini</span></div><div class="stat"><b>${(td.n || 0) + (td.x || 0)}</b><span>soal hari ini</span></div></div>
  ${mingguHero(P.days)}</section>`;
}
const tile = (s, cls, ik, judulT, sub, cek) => `<button class="tile ${cls}" data-act="menu" data-s="${s}">${cek ? `<span class="cek">✓</span>` : ""}<span class="ik" aria-hidden="true">${ik}</span><b>${judulT}</b><small>${sub}</small></button>`;
function vHome() {
  refreshP(); // perubahan dari perangkat lain yang tiba saat mengerjakan soal (mis. poin dihitung ulang orang tua)
  const wr = Q.filter(q => P.q[q.id] && P.q[q.id].last === 0).length;
  let tg;
  if (lbAktif()) {
    const now = lbNow(), i = Math.min(Math.max(now, 1), LIBUR.length), h = LIBUR[i - 1];
    tg = tile("tugas", "t1", "📅", now < 1 ? "Tugas liburan" : "Tugas hari ini", esc("Hari " + i + " · " + h.m.split(/[:(,]/)[0]), now >= 1 && lbStatus(i, P.log).selesai);
  } else {
    const now = rnNow(), N = RENCANA.length, i = Math.min(Math.max(now, 1), N);
    tg = tile("tugas", "t1", "📅", "Latihan minggu ini", esc(now > N ? "Rencana selesai" : "Minggu " + i + " · " + RENCANA[i - 1].m.split(/[:(,]/)[0]));
  }
  const fin = finAktif().length, c = kaliRingkas(P.q);
  const tiles = [tg,
    tile("topik", "t2", "🎯", "Latihan topik", wr ? wr + " soal salah menunggu diulang" : "Pilih topik dan tingkat"),
    tile("simulasi", "t3", "⏱️", "Simulasi", "OSN, IMC, IOB, JSO"),
    fin ? tile("final", "t4", "🏆", "Simulasi Final", "Soal baru, tanpa pembahasan") : "",
    tile("kali", "t5", "✖️", "Perkalian 1–10", c.g + " dari 55 hijau" + (kaliReset() ? " minggu ini" : "")),
    tile("prestasi", "t6" + (fin ? "" : " lebar2"), "🏅", "Prestasiku", "Poin mingguan, lencana, perkembangan")];
  $.innerHTML = `<div class="kepala"><span class="ava" aria-hidden="true">${esc(String(P.name).charAt(0).toUpperCase())}</span><span class="nama"><b>Halo, ${esc(P.name)}!</b><small id="sync" class="mut" role="status">${esc(OFFLINE && !SYNC ? "Tidak ada koneksi" : SYNC)}</small></span><button class="g" data-act="ganti">Ganti</button></div>
  ${kabarVersi()}${heroCard()}
  <p id="w" class="mut" role="status"></p>
  <nav class="menu" aria-label="Menu latihan">${tiles.join("")}</nav>
  <div class="kaki"><button class="g" data-act="tes">Tes koneksi</button>${PARENT ? `<button class="g" data-act="openDash">Dashboard orang tua</button>` : ""}<br><small id="tesw" class="mut" role="status"></small><br><small class="mut">${Q.length} soal · ID ${esc(FID.slice(0, 5))}</small><br>${tombolVersi()}</div>`;
}
A.menu = d => { if (LAYAR_ANAK.has(d.s) || (PARENT && /^dash(Perf|Set|Soal)$/.test(d.s))) go(d.s); };
A.naik = () => up();
const kepalaMenu = (judulT, sub) => `<div class="kembali"><button class="g" data-act="naik" aria-label="Kembali">‹ Kembali</button><h1>${judulT}</h1></div>${sub ? `<p class="mut"><small>${sub}</small></p>` : ""}<p id="w" class="mut" role="status"></p>`;
function vTugas() {
  $.innerHTML = kepalaMenu(lbAktif() ? "📅 Tugas harian" : "📅 Latihan minggu ini") + (lbAktif() ? lbCard() : rnCard());
}
// Soal yang masih salah (jawaban terakhir salah), bisa dipilih per topik. Pilihan topik diingat selama aplikasi terbuka.
let UT = "";
const soalSalah = t => Q.filter(q => P.q[q.id] && P.q[q.id].last === 0 && (!t || q.t === t));
function vTopik() {
  const sal = soalSalah(""), nT = {}; sal.forEach(q => { nT[q.t] = (nT[q.t] || 0) + 1; });
  const tps = T.filter(t => nT[t]); if (UT && !nT[UT]) UT = "";
  const wr = UT ? nT[UT] : sal.length;
  $.innerHTML = kepalaMenu("🎯 Latihan topik", "Setiap jawaban benar dapat poin: mudah 10, sedang 15, sulit 20. Soal yang sudah pernah benar dapat separuh poin. Benar 3 kali berturut-turut dapat bonus kombo.") +
  `<div class="card"><h2>Pilih latihan</h2><label class="field"><b>Topik</b><select id="ft" class="lebar"><option value="">Semua topik</option>${T.map(t => `<option>${esc(t)}</option>`).join("")}</select></label>
  <label class="field"><b>Tingkat</b><select id="fl" class="lebar"><option value="0">Semua tingkat</option>${[1, 2, 3].map(i => `<option value="${i}">${L[i]}</option>`).join("")}</select></label><button class="lebar" data-act="lat">Mulai latihan</button></div>
  <div class="card"><h2>🔁 Ulangi soal yang salah</h2>${tps.length > 1 ? `<label class="field"><b>Topik</b><select id="fu" class="lebar"><option value="">Semua topik (${sal.length})</option>${tps.map(t => `<option value="${esc(t)}" ${t === UT ? "selected" : ""}>${esc(t)} (${nT[t]})</option>`).join("")}</select></label>` : ""}<p class="mut" id="fuw">${wr ? wr + " soal menunggu. Kalau sekarang benar, poinnya tetap dapat (separuh bila soal itu dulu pernah benar)." : "Tidak ada soal yang salah. Hebat!"}</p><button class="lebar" ${wr ? "" : "disabled"} data-act="ulang">Ulangi</button></div>`;
}
function vSimulasi() {
  $.innerHTML = kepalaMenu("⏱️ Simulasi ujian", "Seperti ujian sungguhan: ada waktu, pembahasan muncul di akhir. Poin dihitung setelah selesai, ditambah bonus 30 poin bila dikerjakan sampai habis.") +
  `<div class="card"><label class="chk"><input id="simb" type="checkbox" ${SIMB ? "checked" : ""}><span>Hanya soal yang belum dijawab benar</span></label>${SIMS.map(simRow).join("")}</div>`;
}
function vFinal() {
  $.innerHTML = kepalaMenu("🏆 Simulasi Final") + (finCard() || `<div class="card"><p class="mut">Belum ada Simulasi Final yang dibuka orang tua.</p></div>`);
}
function lencana() {
  const q = P.q, days = P.days, c = kaliRingkas(q, "semua");
  let benarN = 0; Object.keys(q).forEach(k => { if (!isKali(k) && q[k]) benarN += q[k].b || 0; });
  let tugasN = 0; for (let j = 1; j <= LIBUR.length; j++) if (lbStatus(j, P.log).selesai) tugasN++;
  const st = streak(days), fin = P.log.some(l => l && l.f && (l.st === "s" || l.st === "w")), Lv = level(totalPoin(days));
  return [["🎯", "Tugas harian pertama", tugasN >= 1], ["🏅", "5 tugas harian", tugasN >= 5], ["🗓️", "Semua tugas liburan", tugasN >= LIBUR.length],
    ["🔥", "Rentetan 3 hari", st >= 3], ["🌋", "Rentetan 7 hari", st >= 7], ["💪", "100 jawaban benar", benarN >= 100], ["🏆", "500 jawaban benar", benarN >= 500],
    ["⚡", "10 perkalian kilat (hijau)", c.g >= 10], ["👑", "Semua perkalian hijau", c.g >= 55], ["🎓", "Simulasi Final selesai", fin], ["⭐", "Level 10", Lv >= 10]];
}
function vPrestasi() {
  const rows = T.map(t => { let b = 0, n = 0; Q.filter(x => x.t === t).forEach(q => { const r = P.q[q.id]; if (r) { b += r.b; n += r.b + r.s; } }); const p = n ? Math.round(b / n * 100) : 0; return `<div class="row"><span>${esc(t)}</span><div class="bar"><i class="${p >= 75 ? "" : p >= 50 ? "w" : "b"}" style="width:${p}%"></i></div><small>${n ? p + "%" : "–"}</small></div>`; }).join("");
  const lc = lencana();
  $.innerHTML = kepalaMenu("🏅 Prestasiku") + heroCard() +
  `<div class="card"><h2>📊 Poin mingguan</h2>${poinBlock(P.days, true)}</div>
  <div class="card"><h2>Lencana · ${lc.filter(x => x[2]).length} dari ${lc.length}</h2><div class="lencana">${lc.map(l => `<span class="${l[2] ? "" : "mati"}">${l[0]} ${esc(l[1])}</span>`).join("")}</div></div>
  <div class="card"><h2>Cara dapat poin</h2><ul class="tugas"><li>Jawaban benar: mudah 10, sedang 15, sulit 20 poin</li><li>Soal yang sudah pernah dijawab benar: separuh poin (5, 8, 10)</li><li>Sudah mencoba tetapi belum tepat: 2 poin</li><li>Benar 3 kali berturut-turut: bonus kombo 5 poin</li><li>Selesai satu latihan: 10 poin, semua benar: tambah 20</li><li>Selesai simulasi: 30 poin</li><li>Tugas hari ini selesai: bonus 50 poin</li><li>Membaca materi singkat: 10 poin</li><li>Perkalian: makin cepat makin banyak, sampai 10 poin per soal. Pasangan yang sudah pernah benar: separuh poin ${kaliReset() ? "saat pertama kali benar minggu ini, atau " : ""}bila menyamai atau memecahkan rekormu${kaliReset() ? " minggu ini" : ""}, 1 poin bila lebih lambat</li><li>Ronde perkalian semua benar: bonus 10 poin, sekali sehari</li></ul></div>
  <div class="card"><h2>Perkembangan per topik</h2>${rows || `<p class="mut">Belum ada data.</p>`}</div>`;
}

// ---------- materi singkat ----------
A.materi = d => { MI = +d.i; MAT_DARI = scr; go("materi"); };
function vMateri() {
  const m = MATERI[MI], h = LIBUR[MI - 1];
  if (!m || !h) { scr = induk("materi") || "home"; return render(true); }
  const d = P.days[dayKey()] || {}, sudah = Array.isArray(d.m) && d.m.includes(MI);
  $.innerHTML = kepalaMenu(`${m.e} Materi singkat`, "Hari " + MI + " · " + esc(tglPendek(lbTgl(MI)))) +
  `<div class="materi"><div class="card"><h2>${esc(m.j)}</h2><ul class="ide">${m.ide.map(x => `<li>${x}</li>`).join("")}</ul>${m.gambar ? `<div class="fig">${m.gambar}</div>` : ""}</div>
  ${m.contoh ? `<div class="card"><h2>Contoh</h2>${m.contoh.map(c => `<div class="contoh"><p><b>${c[0]}</b></p><p>${c[1]}</p></div>`).join("")}</div>` : ""}
  ${m.coba ? `<div class="card"><h2>Coba sendiri</h2><p class="mut"><small>Kerjakan di kertas dulu, baru buka jawabannya.</small></p>${m.coba.map(c => `<details><summary>${c[0]}</summary><div>${c[1]}</div></details>`).join("")}</div>` : ""}
  ${m.awas ? `<div class="card"><h2>Hati-hati</h2><ul class="awas">${m.awas.map(x => `<li>${x}</li>`).join("")}</ul></div>` : ""}
  <div class="note">Masih bingung? Tidak apa-apa. Tandai bagian yang belum paham, lalu tanyakan ke Ayah atau Bunda.</div>
  <button class="lebar" data-act="materiBaca" ${sudah ? "disabled" : ""}>${sudah ? "✓ Sudah dibaca hari ini" : "Aku sudah membaca · +" + POIN_MATERI + " poin"}</button>
  <button class="g lebar" data-act="naik">Kembali ke tugas</button></div>`;
}
A.materiBaca = () => {
  const d = hariRec(P, Date.now()); if (!Array.isArray(d.m)) d.m = [];
  if (d.m.includes(MI)) return;
  d.m.push(MI); tambahPoin(POIN_MATERI); toast("Hebat, sudah belajar! +" + POIN_MATERI + " poin"); render(true);
};
// Tombol materi untuk rencana mingguan: materi liburan yang topiknya sama dengan topik minggu itu.
function materiUntuk(topik) { const ts = new Set(topik); return LIBUR.map((h, j) => j + 1).filter(j => MATERI[j] && LIBUR[j - 1].t && LIBUR[j - 1].t.some(t => ts.has(t))).slice(0, 4); }

// ---------- perkalian 1–10 ----------
function vKali() {
  if (KZ) return vKaliMain();
  const c = kaliRingkas(P.q), lalu = kaliReset() ? kaliRingkas(P.q, mingguKali(senin(1))).g : 0, td = P.days[dayKey()] || {};
  $.innerHTML = kepalaMenu("✖️ Perkalian 1–10", "Ketik jawabannya secepat dan setepat mungkin. Makin cepat, makin banyak poin.") +
  `<div class="card"><h2>Mulai tantangan</h2><div class="baris">${[5, 7, 10].map(n => `<button data-act="kaliMulai" data-n="${n}">${n} soal</button>`).join("")}</div>
  <p class="mut"><small>Benar kurang dari 3 detik: 10 poin · 3 sampai 5 detik: 7 · sampai 10 detik: 4 · lebih lama: 2.<br>Sudah pernah benar: separuh poin ${kaliReset() ? "saat pertama kali benar minggu ini, atau " : ""}bila menyamai atau memecahkan rekormu${kaliReset() ? " minggu ini" : ""}, 1 poin bila lebih lambat.<br>${td.kb ? "✓ Bonus ronde sempurna hari ini sudah didapat." : "Ronde pertama yang semua benar hari ini: bonus 10."}</small></p></div>
  <div class="card"><h2>${kaliReset() ? "Peta perkalianmu minggu ini" : "Peta perkalianmu"}</h2><div class="stats"><div class="stat"><b>${c.g}/55</b><small>kotak hijau</small></div><div class="stat"><b>${c.a}</b><small>belum muncul</small></div><div class="stat"><b>${td.x || 0}</b><small>dijawab hari ini</small></div></div>
  <p class="mut"><small>${c.g === 55 ? "Semua hijau. Luar biasa! 👑" : kaliReset() ? (lalu ? "Minggu lalu kamu dapat " + lalu + " kotak hijau. " : "") + "Hijaukan semua kotak sebelum hari Minggu berakhir. Senin tabelnya kosong lagi." : "Mulai Senin, 4 Januari, tabel ini kosong lagi tiap minggu. Siap menghijaukannya?"}</small></p>
  <details ${kaliReset() ? "open" : ""}><summary>Lihat tabel warna</summary>${kaliTabel(P.q)}${kaliLegenda(P.q)}</details></div>`;
}
A.kaliMulai = d => {
  const n = Math.min(10, Math.max(5, +d.n || 5));
  // Yang belum benar minggu ini didahulukan, lalu yang belum hijau, lalu sisanya. Urutan di dalam ronde tetap acak.
  const kel = ([a, b]) => { const r = P.q[kaliKey(a, b)]; return !kaliRekor(r) ? 0 : kaliWarna(kaliIni(r)) !== "g" ? 1 : 2; };
  const list = shuf(shuf(PASANG).sort((x, y) => kel(x) - kel(y)).slice(0, n)).map(([a, b]) => (Math.random() < 0.5 ? [a, b] : [b, a]));
  clearTimeout(kNext); clearInterval(ktm);
  KZ = { list: list, i: 0, v: "", res: [], pt: 0, t0: Date.now(), q0: Date.now(), fb: null, done: false, bonus: 0, L0: level(totalPoin(P.days)) };
  ktm = setInterval(kaliJam, 100);
  render(true);
};
function kaliJam() { const e = $id("kj"); if (e && KZ && !KZ.fb && !KZ.done) e.textContent = "⏱ " + detik(Date.now() - KZ.q0) + " detik"; }
function vKaliMain() {
  const z = KZ;
  if (z.done) {
    const ok = z.res.filter(r => r.ok).length, mnt = Math.round((z.res.length ? z.res[z.res.length - 1].at - z.t0 : 0) / 1000);
    $.innerHTML = `<h1 class="pop">${ok === z.list.length ? "Sempurna! 🎉" : ok >= z.list.length * 0.7 ? "Bagus sekali! 👏" : "Terus berlatih! 💪"}</h1>
    <div class="stats"><div class="stat"><b>${ok}/${z.list.length}</b><small>benar</small></div><div class="stat"><b class="poin">+${z.pt + z.bonus}</b><small>poin${z.bonus ? " (bonus " + z.bonus + ")" : ""}</small></div><div class="stat"><b>${mnt}</b><small>detik</small></div></div>
    ${z.bonusSudah ? `<p class="mut"><small>Bonus ronde sempurna hari ini sudah didapat. Besok ada lagi!</small></p>` : ""}
    <div class="card">${z.res.map(r => `<div class="ses"><span>${r.a} × ${r.b} = ${r.ok ? r.a * r.b : `<s>${esc(r.v)}</s> ${r.a * r.b}`}</span><span><span class="tag m-${r.ok ? kaliWarna({ n: 1, t: r.ms }) : "r"}">${detik(r.ms)} dtk</span> ${r.pt ? "+" + r.pt : ""}</span></div>`).join("")}</div>
    <div class="baris"><button data-act="kaliMulai" data-n="${z.list.length}">Main lagi</button><button class="g" data-act="kaliKeluar">Selesai</button></div>`;
    return;
  }
  const [a, b] = z.list[z.i], fb = z.fb;
  $.innerHTML = `<div class="top"><button class="g" data-act="kaliKeluar">← Keluar</button><b>${z.i + 1}/${z.list.length}</b><b class="poin">${z.pt} poin</b></div>
  <div class="bar" style="margin:6px 0 10px"><i class="p" style="width:${Math.round(z.i / z.list.length * 100)}%;background:var(--pri)"></i></div>
  <div class="card"><p id="kj" class="jam" role="timer">${fb ? "⏱ " + detik(fb.ms) + " detik" : "⏱ 0,0 detik"}</p>
  <p class="kali-soal" aria-live="polite">${a} × ${b} = <span id="kv" class="kali-isi${fb && !fb.ok ? " salah" : ""}">${esc(fb ? fb.v : z.v) || "?"}</span></p>
  ${fb ? `<div class="kali-umpan ${fb.ok ? "ok" : "no"}" role="status">${fb.ok ? `Benar! <span class="poin">+${fb.pt} poin</span>${fb.ul ? ` <small>(${fb.lb ? "rekormu " + detik(fb.rk) + " detik" : fb.rk ? "rekor baru atau sama, separuh poin" : "pertama kali benar minggu ini"})</small>` : ""}` : `Belum tepat. ${a} × ${b} = ${a * b}`}</div>` : `<div class="kali-umpan" aria-hidden="true">&nbsp;</div>`}
  ${fb && !fb.ok ? `<button class="lebar" data-act="kaliLanjut" style="margin-top:12px;min-height:60px">Lanjut</button>` : `<div class="pad" role="group" aria-label="Tombol angka">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-act="kaliKetik" data-k="${k}" ${fb ? "disabled" : ""}>${k}</button>`).join("")}<button data-act="kaliHapus" aria-label="Hapus" ${fb ? "disabled" : ""}>⌫</button><button data-act="kaliKetik" data-k="0" ${fb ? "disabled" : ""}>0</button><button class="jawab" data-act="kaliJawab" ${fb ? "disabled" : ""}>Jawab</button></div>`}</div>`;
}
A.kaliKetik = d => { if (!KZ || KZ.fb || KZ.done) return; if (KZ.v.length < 3) KZ.v += d.k; const e = $id("kv"); if (e) e.textContent = KZ.v || "?"; };
A.kaliHapus = () => { if (!KZ || KZ.fb || KZ.done) return; KZ.v = KZ.v.slice(0, -1); const e = $id("kv"); if (e) e.textContent = KZ.v || "?"; };
A.kaliJawab = () => {
  const z = KZ; if (!z || z.fb || z.done || !z.v) return;
  const ts = Date.now(), ms = ts - z.q0, [a, b] = z.list[z.i], ok = +z.v === a * b, r0 = P.q[kaliKey(a, b)], rk = kaliRekor(r0), ul = ok && pernahBenar(kaliKey(a, b)), lb = ok && kaliLambat(r0, ms), pt = kaliDapat(r0, ok, ms);
  const id = applyKali(P, a, b, ok, ms, ts); DQ.add(id); DD.add(dayKey(ts));
  z.res.push({ a: a, b: b, v: z.v, ok: ok, ms: ms, pt: pt, at: ts }); z.pt += pt; z.fb = { ok: ok, ms: ms, pt: pt, v: z.v, ul: ul, lb: lb, rk: rk };
  if (pt) tambahPoin(pt); else sched();
  render(true);
  if (ok) kNext = setTimeout(A.kaliLanjut, 800);
};
A.kaliLanjut = () => {
  const z = KZ; clearTimeout(kNext); if (!z || !z.fb) return;
  z.fb = null; z.v = ""; z.i++;
  if (z.i >= z.list.length) {
    z.done = true; clearInterval(ktm);
    if (z.res.every(r => r.ok)) {
      const d = hariRec(P, Date.now());
      if (d.kb) z.bonusSudah = true; else { d.kb = 1; z.bonus = POIN_KALI_SEMPURNA; tambahPoin(z.bonus); }
    }
    const L1 = level(totalPoin(P.days)); if (L1 > z.L0) toast("Naik ke Level " + L1 + "! " + judul(L1));
    flush();
  } else z.q0 = Date.now();
  render(true);
};
A.kaliKeluar = () => { clearTimeout(kNext); clearInterval(ktm); KZ = null; flush(); render(true); };
// Papan ketik fisik (laptop/tablet dengan keyboard) juga bisa dipakai.
document.addEventListener("keydown", e => {
  if (scr !== "kali" || !KZ || KZ.done || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); A.kaliKetik({ k: e.key }); }
  else if (e.key === "Backspace") { e.preventDefault(); A.kaliHapus(); }
  else if (e.key === "Enter") { e.preventDefault(); if (KZ.fb) A.kaliLanjut(); else A.kaliJawab(); }
});

// ---------- simulasi final ----------
function finList(f) { return QF.filter(q => String(q.s).indexOf(f.src) === 0 && (!f.tipe || (f.tipe === "isian") === !q.o)); }
// Soal baru = belum pernah dijawab anak ini. Diambil berurutan menurut id, jadi tiap paket soal keluar utuh.
const finBaru = f => finList(f).filter(q => !(P && P.q[q.id])).sort((a, b) => a.id - b.id);
const finAktif = () => FINALS.filter(f => FIN_ON.includes(f.k));
function finCard() {
  const fs = finAktif();
  if (!fs.length) return "";
  return `<div class="card fin"><h2>Simulasi Final</h2><p class="mut"><small>Soal baru, tanpa pembahasan. Setelah selesai hanya nilai yang ditampilkan. Kerjakan dengan tenang seperti ujian sungguhan.</small></p>` + fs.map(f => {
    const all = finList(f).length, baru = finBaru(f).length;
    let act;
    if (!all) act = `<small class="mut">Belum ada soalnya. Orang tua bisa mengunggahnya di dashboard.</small>`;
    else if (!baru) act = `<small class="mut">Semua ${all} soal final sudah dikerjakan. Orang tua bisa menambah soal baru di dashboard.</small><br><button class="g" data-act="finMulai" data-k="${esc(f.k)}" data-ulang="1">Ulangi dengan soal lama</button>`;
    else act = `<button data-act="finMulai" data-k="${esc(f.k)}">Mulai</button>`;
    const n = Math.min(f.n, baru || all), m = finMenit(f, n);
    return `<p><b>${esc(f.nama)}</b><br><small class="mut">${n} soal · ${m} menit${all ? " · " + baru + " soal baru tersisa" : ""}</small><br>${act}</p>`;
  }).join("") + `</div>`;
}
// Bila soal baru kurang dari jumlah normal, waktunya ikut disesuaikan.
const finMenit = (f, n) => n >= f.n ? f.m : Math.max(5, Math.ceil(f.m * n / f.n));
A.finMulai = d => {
  const f = FINALS.find(x => x.k === d.k); if (!f || !FIN_ON.includes(f.k)) return;
  const baru = finBaru(f), lama = !!d.ulang;
  const list = lama ? shuf(finList(f)).slice(0, f.n) : baru.slice(0, f.n);
  if (!list.length) { warn("Belum ada soal untuk simulasi final ini."); return; }
  start(shuf(list), true, finMenit(f, list.length) * 60, "Simulasi Final · " + f.nama + (lama ? " (soal lama)" : ""), true);
};

// ---------- latihan ----------
function start(list, sm, t, label, final) {
  if (!list.length) { warn("Belum ada soal untuk pilihan ini."); return; }
  Z = { list: list, i: 0, sm: sm, ans: [], done: false, t: t || 0, label: label, t0: Date.now(), fin: !!final, pt: 0, pts: [], ul: [], kombo: 0, ks: [], L0: level(totalPoin(P.days)) }; clearInterval(tm);
  if (sm) { Z.rec = new Set(); Z.le = { t: Z.t0, l: label, n: list.length, k: 0, s: 0, y: "s", st: "m", a: 0, e: 0 }; if (Z.fin) Z.le.f = 1; P.log.push(Z.le); P.log = P.log.slice(-60); LOGD = true; sched(); }
  if (sm) tm = setInterval(() => { Z.t--; upd(); if (Z.t <= 0) fin(); }, 1000);
  show();
}
A.lat = () => { const t = $id("ft").value, l = +$id("fl").value; start(shuf(Q.filter(q => tersedia(q) && (!t || q.t === t) && (!l || q.l === l))), false, 0, "Latihan" + (t ? " · " + t : "")); };
A.sim = d => { const s = SIMS[+d.i], l = simList(s, SIMB); if (SIMB && !l.length) { warn("Semua soal simulasi ini sudah dijawab benar."); return; } start(shuf(l).slice(0, s.n), true, s.m * 60, s.nama + (SIMB ? " (belum benar)" : "")); };
A.ulang = () => { const e = $id("fu"); if (e) UT = e.value; start(shuf(soalSalah(UT)), false, 0, "Ulangi soal salah" + (UT ? " · " + UT : "")); };
// Ganti topik: perbarui jumlahnya saja, supaya pilihan di kartu Pilih latihan tidak ikut berubah.
document.addEventListener("change", e => { if (e.target && e.target.id === "fu" && scr === "topik") { UT = e.target.value; const w = $id("fuw"), n = soalSalah(UT).length; if (w) w.textContent = n + " soal menunggu" + (UT ? " di topik " + UT : "") + ". Kalau sekarang benar, poinnya tetap dapat (separuh bila soal itu dulu pernah benar)."; } });
// Keluar dari latihan: kembali ke layar menu asal latihan (scr tidak berubah selama latihan).
A.goHome = () => { clearInterval(tm); if (Z && Z.sm && !Z.done && Z.ans.some(x => x !== undefined)) finEarly(); Z = null; flush(); render(true); window.scrollTo(0, 0); };
function upd() { const e = $id("tm"); if (e && Z) { const m = Math.floor(Z.t / 60), s = Z.t % 60; e.textContent = "⏱ " + m + ":" + String(s).padStart(2, "0"); } }
function show() {
  const q = Z.list[Z.i], a = Z.ans[Z.i], fb = !Z.sm && a !== undefined;
  $.innerHTML = `<div class="top"><button class="g" data-act="goHome">← Keluar</button><b>${Z.i + 1}/${Z.list.length}</b>${Z.sm ? `<b id="tm"></b>` : `<b class="poin">${Z.pt} poin</b>`}</div>
  <div class="bar" style="margin:6px 0 0"><i style="width:${Math.round((Z.i + (fb || (Z.sm && a !== undefined) ? 1 : 0)) / Z.list.length * 100)}%;background:var(--pri)"></i></div>
  <div class="card"><small class="mut">${Z.fin ? "Simulasi Final · " + esc(q.k || q.t) : esc(q.t) + " · " + L[q.l] + " · " + esc(q.s)}</small><p class="q">${q.q}</p>
  ${q.g ? `<div class="fig">${q.g}</div>` : ""}${(q.o || []).map((o, k) => { let c = "opt"; if (fb) { if (k === q.a) c += " ok"; else if (k === a) c += " bad"; } else if (a === k) c += " sel"; return `<button class="${c}" ${fb ? "disabled" : ""} data-act="opt" data-k="${k}"><span class="hr">${"ABCDEFGH"[k]}</span><span>${o}</span></button>`; }).join("")}
  ${q.o ? "" : `<input id="in" type="text" inputmode="decimal" autocomplete="off" aria-label="Jawaban" value="${esc(a === undefined ? "" : a)}" ${fb ? "disabled" : ""} placeholder="Ketik jawaban" style="width:55%" data-enter="isi"> <button data-act="isi" ${fb ? "disabled" : ""}>Jawab</button>
  <div class="kp" role="group" aria-label="Tombol tambahan">${KP.map(([c, t, l]) => `<button type="button" class="g" data-act="sisip" data-c="${c}" aria-label="${l}" ${fb ? "disabled" : ""}>${t}</button>`).join("")}</div>
  ${fb ? "" : `<small class="mut">Pecahan: ketik 3/4. Pecahan campuran: 1 1/2 (pakai spasi).</small>`}`}${fb ? `<div class="exp ${cek(q, a) ? "ok" : "no"}" role="status"><b>${cek(q, a) ? "Benar! 🎉" : "Belum tepat."} <span class="poin">+${Z.pts[Z.i] || 0} poin</span>${Z.ul[Z.i] ? ` <small class="mut">(sudah pernah benar, separuh poin)</small>` : ""}${Z.ks[Z.i] >= 3 ? ` <span class="kombo">kombo ${Z.ks[Z.i]}!</span>` : ""}</b>${cek(q, a) ? "" : `<br><small>Poin karena sudah mencoba. Baca pembahasannya ya.</small>`}<br>${q.p}${q.o ? "" : `<br>Jawaban: ${esc(q.a)}`}</div>` : ""}</div>
  <button class="lebar" ${a === undefined ? "disabled" : ""} data-act="nxt">${Z.i + 1 === Z.list.length ? "Selesai" : "Lanjut"}</button>`;
  upd();
  const inp = $id("in"); if (inp && !inp.disabled && a === undefined) inp.focus();
}
A.opt = d => { const k = +d.k, q = Z.list[Z.i]; if (!Z.sm && Z.ans[Z.i] !== undefined) return; Z.ans[Z.i] = k; if (!Z.sm) { const ul = pernahBenar(q.id); answer(q, cek(q, k), k); poinLatihan(q, cek(q, k), ul); } show(); };
// Poin latihan (bukan simulasi): langsung dihitung tiap jawaban. Benar 3 kali beruntun atau lebih: bonus kombo.
function poinLatihan(q, ok, ulang) {
  Z.kombo = ok ? Z.kombo + 1 : 0;
  const n = ok ? poinBenar(q, ulang) + (Z.kombo >= 3 ? POIN_KOMBO : 0) : POIN_SALAH;
  Z.pts[Z.i] = n; Z.ul[Z.i] = ok && ulang; Z.ks[Z.i] = Z.kombo; Z.pt += n; tambahPoin(n);
}
// Papan kecil di bawah kotak isian: keyboard angka di HP tidak punya "/" (dan kadang tidak punya "-" atau spasi).
const KP = [["/", "/", "garis miring"], ["-", "−", "tanda minus"], [",", ",", "koma"], [" ", "spasi", "spasi"]];
A.sisip = d => {
  const inp = $id("in"); if (!inp || inp.disabled) return;
  const v = inp.value, i = inp.selectionStart == null ? v.length : inp.selectionStart, j = inp.selectionEnd == null ? i : inp.selectionEnd;
  inp.value = v.slice(0, i) + d.c + v.slice(j); inp.focus(); inp.setSelectionRange(i + d.c.length, i + d.c.length);
};
// Tekan tombol papan kecil tanpa memindahkan fokus dari kotak jawaban, supaya keyboard HP tetap terbuka.
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest(".kp button")) e.preventDefault(); });
document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".kp button")) e.preventDefault(); });
A.isi = () => { const q = Z.list[Z.i], v = $id("in").value.trim(); if (!v || (!Z.sm && Z.ans[Z.i] !== undefined)) return; Z.ans[Z.i] = v; if (!Z.sm) { const ul = pernahBenar(q.id); answer(q, cek(q, v), v); poinLatihan(q, cek(q, v), ul); } show(); };
A.nxt = () => { if (Z.sm) simSave(Z.i); if (Z.i + 1 === Z.list.length) fin(); else { Z.i++; show(); } };
// Simulasi: jawaban satu soal disimpan saat anak menekan Lanjut; catatan sesi diperbarui di tiap langkah.
function simSave(i) {
  if (!Z.sm || Z.rec.has(i)) return;
  const q = Z.list[i], ok = Z.ans[i] === undefined ? false : cek(q, Z.ans[i]), ul = pernahBenar(q.id); answer(q, ok, Z.ans[i]); Z.rec.add(i);
  const n = ok ? poinBenar(q, ul) : Z.ans[i] === undefined ? 0 : POIN_SALAH; Z.pt += n; tambahPoin(n);
  simLog();
}
function simLog(st) {
  const le = Z.le; le.k = [...Z.rec].filter(i => Z.ans[i] !== undefined && cek(Z.list[i], Z.ans[i])).length; le.a = Z.rec.size;
  le.s = Math.round((Date.now() - Z.t0) / 1000); if (st) { le.st = st; le.e = Date.now(); }
  LOGD = true; sched();
}
// Keluar di tengah simulasi: jawaban yang sudah dipilih tetap dicatat, sesi ditandai "keluar".
function finEarly() {
  Z.done = true;
  Z.ans.forEach((a, i) => { if (a !== undefined) simSave(i); });
  simLog("k");
}
function fin() {
  if (Z.done) return; Z.done = true; clearInterval(tm);
  const AL = Z.list;
  if (Z.sm) { AL.forEach((q, i) => simSave(i)); simLog(Z.t <= 0 ? "w" : "s"); }
  else AL.forEach((q, i) => { if (Z.ans[i] === undefined) answer(q, false, null); });
  const w = AL.filter((q, i) => !cek(q, Z.ans[i])), n = AL.length - w.length, by = {};
  AL.forEach((q, i) => { by[q.t] = by[q.t] || [0, 0]; by[q.t][1]++; if (cek(q, Z.ans[i])) by[q.t][0]++; });
  if (!Z.sm) logSession({ t: Date.now(), l: Z.label, n: AL.length, k: n, s: Math.round((Date.now() - Z.t0) / 1000), y: "l" });
  // Bonus: selesai latihan atau simulasi, semua benar, dan tugas hari ini selesai.
  const L0 = Z.L0, bon = [];
  const b1 = Z.sm ? POIN_SIM : POIN_SESI; tambahPoin(b1); bon.push(["selesai", b1]);
  if (n === AL.length) { tambahPoin(POIN_SEMPURNA); bon.push(["semua benar", POIN_SEMPURNA]); }
  const tb = tugasBonus(); if (tb) bon.push(["tugas hari ini selesai", tb]);
  Z.bon = bon; Z.naik = level(totalPoin(P.days)) > L0 ? level(totalPoin(P.days)) : 0;
  flush();
  if (Z.naik) toast("Naik ke Level " + Z.naik + "! " + judul(Z.naik));
  else if (tb) toast("Tugas hari ini selesai! Bonus " + tb + " poin");
  if (Z.fin) { finHasil(AL, n); return; }
  $.innerHTML = `<h1 class="pop">Hasil: ${n}/${AL.length}</h1><p class="mut">${n === AL.length ? "Sempurna! Hebat sekali!" : n >= AL.length * 0.7 ? "Bagus sekali, terus berlatih!" : "Tidak apa-apa. Pelajari pembahasannya lalu coba lagi."}</p>
  ${poinHasil()}
  <div class="card">${Object.entries(by).map(([t, v]) => `<div class="row"><span>${esc(t)}</span><b>${v[0]}/${v[1]}</b></div>`).join("")}</div>
  ${w.length ? `<h2>Pembahasan soal yang salah</h2>` + w.map(q => `<div class="card"><small class="mut">${esc(q.t)}</small><p class="q">${q.q}</p>${q.g ? `<div class="fig">${q.g}</div>` : ""}<div class="exp">Jawaban: ${q.o ? q.o[q.a] : esc(q.a)}<br>${q.p}</div></div>`).join("") : ""}
  <button class="lebar" data-act="goHome">Kembali ke menu</button>`;
}

// Kotak poin di layar hasil: poin dari jawaban, bonus, dan kabar naik level.
function poinHasil() {
  const tot = Z.pt + (Z.bon || []).reduce((s, b) => s + b[1], 0);
  return `<div class="hero pop"><div class="lv"><b class="poin">+${tot} poin</b><span>${Z.naik ? "🎉 Naik ke Level " + Z.naik + ": " + esc(judul(Z.naik)) : "Level " + level(totalPoin(P.days))}</span></div>
  <small>${Z.pt} dari jawaban${(Z.bon || []).map(b => " · bonus " + esc(b[0]) + " " + b[1]).join("")}</small></div>`;
}
// Hasil Simulasi Final: hanya nilai, tanpa soal, kunci, atau pembahasan.
function finHasil(AL, n) {
  const by = {};
  AL.forEach((q, i) => { const m = q.k || q.t; by[m] = by[m] || [0, 0]; by[m][1]++; if (cek(q, Z.ans[i])) by[m][0]++; });
  const nilai = Math.round(n / AL.length * 100), dij = Z.ans.filter(a => a !== undefined).length;
  const mnt = Math.max(1, Math.round((Date.now() - Z.t0) / 60000));
  $.innerHTML = `<h1>Nilai Simulasi Final</h1><p class="mut">${esc(String(Z.label).replace(/^Simulasi Final · /, ""))}</p>
  <div class="stats"><div class="stat"><b>${nilai}</b><small>nilai (0–100)</small></div><div class="stat"><b>${n}/${AL.length}</b><small>jawaban benar</small></div><div class="stat"><b>${dij}</b><small>soal dijawab</small></div><div class="stat"><b>${mnt}</b><small>menit</small></div></div>
  <p>${nilai === 100 ? "Sempurna! Hebat sekali!" : nilai >= 80 ? "Bagus sekali! Kamu sudah siap." : nilai >= 60 ? "Cukup baik. Tetap teliti dan tenang ya." : "Tidak apa-apa. Ini latihan, bukan ujian sesungguhnya."}</p>
  ${poinHasil()}
  <div class="card"><div class="hd">Nilai per materi</div>${Object.entries(by).map(([t, v]) => `<div class="row"><span>${esc(t)}</span><b>${v[0]}/${v[1]}</b></div>`).join("")}</div>
  <p class="mut"><small>Simulasi final tidak menampilkan pembahasan. Orang tua bisa melihat soal yang salah di dashboard.</small></p>
  <button class="lebar" data-act="goHome">Kembali ke menu</button>`;
}

// ---------- dashboard orang tua ----------
function streak(days) { let n = 0, t = Date.now(); if (!aktif(days[dayKey(t)])) t -= 864e5; while (aktif(days[dayKey(t)])) { n++; t -= 864e5; } return n; }
function vDash() {
  if (!PARENT) { scr = CUR ? "home" : "pilih"; return render(true); }
  const ids = Object.keys(KIDS), id = dashAnak(), k = id && KIDS[id];
  const sub = k ? esc(k.name) + ": " + poinMinggu(k.days || {}, 0).toLocaleString("id-ID") + " poin minggu ini" : "Belum ada anak";
  $.innerHTML = `<div class="kembali"><button class="g" data-act="tutupDash" aria-label="Kembali">‹ Kembali</button><h1>👪 Dashboard orang tua</h1></div>
  <p class="mut"><small>Diperbarui otomatis saat anak latihan.</small></p>
  ${kabarVersi()}
  <nav class="menu" aria-label="Menu orang tua">
  ${tile("dashPerf", "t1 lebar2", "📈", "Performa anak", sub)}
  ${tile("dashSet", "t2", "⚙️", "Pengaturan", "Kode keluarga, Simulasi Final, data anak")}
  ${tile("dashSoal", "t3", "📤", "Soal tambahan", BANKS.length + " file soal")}
  </nav>
  <div class="kaki"><button class="g" data-act="keluarAkun">Keluar akun orang tua</button><br><small class="mut">${ids.length} anak</small><br>${tombolVersi()}</div>`;
}
// Anak yang sedang dilihat di Performa: pilihan terakhir di perangkat ini, lalu Khansa, lalu yang terakhir latihan.
let DK = ls.get("mat.dashAnak") || "";
function dashAnak() {
  if (DK && KIDS[DK]) return DK;
  const ids = Object.keys(KIDS).sort((a, b) => (KIDS[b].last || 0) - (KIDS[a].last || 0));
  return ids.find(i => String(KIDS[i].name).trim().toLowerCase() === "khansa") || ids[0] || "";
}
A.dashPilih = d => { if (!KIDS[d.id]) return; DK = d.id; ls.set("mat.dashAnak", d.id); CONFIRM = null; render(true); };
// Minggu dihitung Senin sampai Minggu. w = 0 minggu ini, 1 minggu lalu, dst.
function senin(w) { const d = new Date(dayKey() + "T00:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * w); return d; }
function hariMinggu(w) { const a = senin(w); return [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(a.getDate() + i); return d; }); }
const poinMinggu = (days, w) => hariMinggu(w).reduce((s, d) => s + poinHari(days[dayKey(d)]), 0);
// Untuk anak: poin minggu ini dibanding minggu lalu, dengan kalimat penyemangat.
function bandingMinggu(days) {
  const a = poinMinggu(days, 0), b = poinMinggu(days, 1), f = n => n.toLocaleString("id-ID");
  let t;
  if (!a && !b) t = "Ayo kumpulkan poin pertama minggu ini!";
  else if (a > b) t = b ? "Naik " + f(a - b) + " poin dari minggu lalu. Keren! 🚀" : "Minggu lalu belum ada poin, minggu ini sudah " + f(a) + ". Hebat!";
  else if (a === b) t = "Sudah sama dengan minggu lalu. Sedikit lagi lewat! 💪";
  else t = "Kurang " + f(b - a) + " poin lagi untuk menyamai minggu lalu. Ayo! 💪";
  return { a: a, b: b, t: t };
}
function mingguHero(days) {
  const m = bandingMinggu(days);
  return `<div class="mg"><span>📆 Minggu ini <b>${m.a.toLocaleString("id-ID")}</b> poin</span><span class="mut">Minggu lalu ${m.b.toLocaleString("id-ID")}</span></div><small class="mgt">${m.t}</small>`;
}
function poinBlock(days, anak) {
  const N = 8, ws = [...Array(N)].map((_, w) => ({ w: w, p: poinMinggu(days, w), a: senin(w) }));
  const mx = Math.max(1, ...ws.map(x => x.p));
  const ini = hariMinggu(0).map(d => ({ d: d, p: poinHari(days[dayKey(d)]) })), mx2 = Math.max(1, ...ini.map(x => x.p));
  const rentang = a => { const b = new Date(a); b.setDate(a.getDate() + 6); return tglPendek(a) + " – " + tglPendek(b); };
  return `${anak ? `<div class="hd">Poin minggu ini · Senin sampai Minggu</div>
  <div class="wk" role="img" aria-label="Poin per hari minggu ini: ${esc(ini.map(x => HARI[x.d.getDay()] + " " + x.p).join(", "))}">${ini.map(x => `<div class="wd"><span class="wv">${x.p || ""}</span><i style="height:${x.p ? Math.max(6, Math.round(x.p / mx2 * 48)) : 2}px;${x.p ? "" : "opacity:.25"};background:var(--pri)"></i><small>${HARI[x.d.getDay()]}</small></div>`).join("")}</div>` : ""}
  <div class="hd">Poin per minggu · ${N} minggu terakhir</div>
  ${ws.map(x => `<div class="row"><span>${x.w === 0 ? "Minggu ini" : x.w === 1 ? "Minggu lalu" : esc(rentang(x.a))}</span><div class="bar"><i style="width:${Math.round(x.p / mx * 100)}%;background:var(--pri)"></i></div><small>${x.p.toLocaleString("id-ID")}</small></div>`).join("")}
  ${anak ? "" : `<p class="mut"><small>Hari sebelum ada poin dihitung 10 poin per jawaban benar.</small></p>`}`;
}
// Dashboard orang tua: ringkasan 7 hari terakhir (hari ini paling atas): soal dikerjakan, benar, dan poin per hari.
// Soal = soal latihan, tugas, dan simulasi (days.n); soal perkalian (days.x) disebut terpisah karena benarnya tidak dicatat per hari.
function ringkasan7(days) {
  const w = []; for (let i = 0; i < 7; i++) { const t = new Date(dayKey() + "T00:00:00"); t.setDate(t.getDate() - i); const d = days[dayKey(t)] || {}; w.push({ t: t, i: i, n: d.n || 0, k: d.k || 0, x: d.x || 0, p: poinHari(d) }); }
  const tot = w.reduce((a, x) => ({ n: a.n + x.n, k: a.k + x.k, x: a.x + x.x, p: a.p + x.p }), { n: 0, k: 0, x: 0, p: 0 });
  const f = n => n.toLocaleString("id-ID"), pct = (k, n) => n ? ` <small class="mut">${Math.round(k / n * 100)}%</small>` : "";
  const hari = x => x.i === 0 ? "Hari ini" : x.i === 1 ? "Kemarin" : HARI[x.t.getDay()] + ", " + tglPendek(x.t);
  return `<div class="hd">Ringkasan 7 hari terakhir</div>
  <table class="r7"><thead><tr><th scope="col">Hari</th><th scope="col">Soal</th><th scope="col">Benar</th><th scope="col">Poin</th></tr></thead><tbody>
  ${w.map(x => `<tr class="${x.n || x.x || x.p ? "" : "kosong"}"><th scope="row">${esc(hari(x))}</th><td>${f(x.n)}${x.x ? ` <small class="mut">+${x.x} ×</small>` : ""}</td><td>${f(x.k)}${pct(x.k, x.n)}</td><td>${f(x.p)}</td></tr>`).join("")}
  </tbody><tfoot><tr><th scope="row">Jumlah</th><td>${f(tot.n)}${tot.x ? ` <small class="mut">+${tot.x} ×</small>` : ""}</td><td>${f(tot.k)}${pct(tot.k, tot.n)}</td><td>${f(tot.p)}</td></tr></tfoot></table>
  ${tot.x ? `<p class="mut"><small>+× = soal perkalian 1–10 di hari itu (benar dan kecepatannya ada di tabel perkalian). Poin sudah termasuk perkalian dan bonus.</small></p>` : `<p class="mut"><small>Poin sudah termasuk bonus.</small></p>`}`;
}
// ---------- hitung ulang poin (orang tua) ----------
// Untuk hari-hari sebelum aturan poin perkalian 2.4.0. Waktu tiap jawaban tidak tersimpan, jadi hasilnya perkiraan:
// - perkalian: tiap pasangan poin penuh sekali menurut waktu tercepatnya, jawaban benar lainnya 1 poin, ditambah satu bonus ronde;
//   banyak jawaban benar hari itu = soal perkalian hari itu × persentase benar semua perkalian;
// - soal lain: poin tingkat soal, kombo terbanyak yang mungkin, dan bonusnya, supaya latihan biasa tidak dirugikan.
const POIN_LAMA_SAMPAI = "2026-12-30", KALI_BANYAK = 55;
const hariUlang = days => [...Array(7)].map((_, i) => { const t = new Date(dayKey() + "T00:00:00"); t.setDate(t.getDate() - i); return { k: dayKey(t), i: i, t: t }; })
  .find(x => x.k <= POIN_LAMA_SAMPAI && days[x.k] && (days[x.k].x || 0) > KALI_BANYAK);
function poinUlang(kid, hk) {
  const q = kid.q || {}, d = kid.days[hk]; let B = 0, S = 0, ps = 0, penuh = 0;
  PASANG.forEach(([a, b]) => { const r = q[kaliKey(a, b)]; if (!r) return; B += r.b || 0; S += r.s || 0; if (r.b > 0) { ps++; penuh += kaliPoin(true, r.t || 0); } });
  const bn = B + S ? Math.round(d.x * B / (B + S)) : 0;
  const kali = penuh + Math.max(0, bn - ps) * POIN_KALI_LAMBAT + POIN_KALI_SEMPURNA;
  const n = d.n || 0, k = d.k || 0, i = Math.round((new Date(hk + "T00:00:00") - new Date(LIBUR_MULAI + "T00:00:00")) / 864e5) + 1;
  const tugas = lbSoal(i).filter(x => q[x.id]);
  let soal = 0;
  if (n) {
    const cocok = tugas.length === n && tugas.filter(x => q[x.id].last === 1).length === k;
    soal = (cocok ? tugas.reduce((s, x) => s + (q[x.id].last === 1 ? poinBenar(x, false) : 0), 0) : k * POIN_L[3]) + (n - k) * POIN_SALAH
      + Math.max(0, k - 2) * POIN_KOMBO + POIN_SESI + (k === n ? POIN_SEMPURNA : 0);
  }
  const lain = soal + (d.tb ? POIN_TUGAS : 0) + (Array.isArray(d.m) ? d.m.length * POIN_MATERI : 0);
  return { kali: kali, lain: lain, tot: Math.min(poinAsli(d), kali + lain) };
}
let HU = null; // { id, m: pesan } saat perkiraannya ditampilkan
function hitungUlang(id, kid) {
  const h = hariUlang(kid.days || {}); if (!h) return "";
  const d = kid.days[h.k], f = n => n.toLocaleString("id-ID"), hari = h.i === 0 ? "hari ini" : h.i === 1 ? "kemarin" : tglPendek(h.t), m = HU && HU.id === id && HU.m ? `<p class="mut" role="status">${esc(HU.m)}</p>` : "";
  if (d.kor) return `<div class="note">Poin ${esc(hari)} sudah dihitung ulang: ${f(poinHari(d))} (sebelumnya ${f(poinAsli(d))}).</div>${m}<p><button class="g" data-act="huBatalkan">Kembalikan ke poin asli</button></p>`;
  if (!HU || HU.id !== id || !HU.buka) return `${m}<p><button class="g" data-act="huBuka">Hitung ulang poin ${esc(hari)}</button></p>`;
  const r = poinUlang(kid, h.k);
  return `<div class="hd">Hitung ulang poin ${esc(hari)}</div>
  <p><b>${f(poinHari(d))} → ${f(r.tot)} poin</b></p>
  <p class="mut"><small>Dengan aturan baru: perkalian sekitar ${f(r.kali)}, latihan lain dan bonus sekitar ${f(r.lain)}. Ini perkiraan, karena waktu tiap jawaban tidak tersimpan. Level anak ikut menyesuaikan. Poin asli tetap tersimpan dan bisa dikembalikan.</small></p>${m}
  <div class="baris"><button data-act="huSimpan">Simpan</button><button class="g" data-act="huTutup">Batal</button></div>`;
}
function huKirim(ulang) {
  const id = dashAnak(), kid = KIDS[id], h = kid && hariUlang(kid.days || {}); if (!PARENT || !h) return;
  const d = kid.days[h.k], u = HU = { id: id, buka: false, m: "" }, lama = d.kor || 0;
  const pesan = t => { u.m = t; if (HU === u && scr === "dashPerf") render(true); };
  d.kor = ulang ? poinUlang(kid, h.k).tot - poinAsli(d) : 0;
  B.saveKid(FID, id, { days: { [h.k]: { kor: d.kor } } }).then(() => pesan("Tersimpan."), e => { const x = KIDS[id] && (KIDS[id].days || {})[h.k]; if (x) x.kor = lama; pesan("Gagal menyimpan: " + errText(e)); });
  pesan(offline() ? "Tersimpan di HP ini, dikirim saat online." : "Mengirim…");
}
A.huBuka = () => { HU = { id: dashAnak(), buka: true, m: "" }; render(true); };
A.huTutup = () => { HU = null; render(true); };
A.huSimpan = () => huKirim(true);
A.huBatalkan = () => huKirim(false);
function vDashPerf() {
  if (!PARENT) { scr = CUR ? "home" : "pilih"; return render(true); }
  const ids = Object.keys(KIDS).sort((a, b) => String(KIDS[a].name).localeCompare(String(KIDS[b].name))), id = dashAnak();
  $.innerHTML = kepalaMenu("📈 Performa anak") +
  (ids.length ? `<div class="baris" role="group" aria-label="Pilih anak">${ids.map(i => `<button class="${i === id ? "" : "g"}" data-act="dashPilih" data-id="${esc(i)}" aria-pressed="${i === id}">${esc(KIDS[i].name)}</button>`).join("")}</div>
  ${rnDash(id)}${kidCard(id, KIDS[id])}` : `<div class="card"><p class="mut">Belum ada anak. Buka aplikasi di perangkat anak, masukkan kode keluarga, lalu tambahkan namanya.</p></div>`);
}
function vDashSet() {
  if (!PARENT) { scr = CUR ? "home" : "pilih"; return render(true); }
  const ids = Object.keys(KIDS).sort((a, b) => String(KIDS[a].name).localeCompare(String(KIDS[b].name)));
  $.innerHTML = kepalaMenu("⚙️ Pengaturan") +
  `<div class="card"><h2>Kode keluarga</h2><p><code>${esc(KODE)}</code></p><p class="mut"><small>Masukkan kode ini di perangkat anak. Jangan dibagikan ke orang lain. ID keluarga: ${esc(FID.slice(0, 5))} (harus sama di semua perangkat) · versi ${VERSI}${B.aman ? " · mode aman (tanpa cache di perangkat)" : ""}</small></p>
  <button class="g" data-act="tes">Tes koneksi</button>${B.aman ? `<button class="g" data-act="amanOff">Matikan mode aman</button>` : ""} <small id="tesd" class="mut" role="status"></small></div>
  ${finDash()}
  <div class="card"><h2>Data anak</h2>${ids.length ? ids.map(i => `<div class="ses"><span>${esc(KIDS[i].name)} <small class="mut">· terakhir latihan ${rel(KIDS[i].last)}</small></span><span>${CONFIRM === i ? `<button class="d" data-act="delKid" data-id="${esc(i)}">Ya, hapus</button><button class="g" data-act="delNo">Batal</button>` : `<button class="d" data-act="delAsk" data-id="${esc(i)}">Hapus</button>`}</span></div>${CONFIRM === i ? `<p class="mut"><small>Hapus semua data ${esc(KIDS[i].name)}? Ini tidak bisa dibatalkan.</small></p>` : ""}`).join("") : `<p class="mut">Belum ada anak.</p>`}</div>
  <div class="card"><button class="g lebar" data-act="keluarAkun">Keluar akun orang tua</button></div>`;
}
function vDashSoal() {
  if (!PARENT) { scr = CUR ? "home" : "pilih"; return render(true); }
  $.innerHTML = kepalaMenu("📤 Soal tambahan") + bankCard();
}
function rnDash(only) {
  if (lbAktif()) {
    const now = lbNow(), N = LIBUR.length, i = Math.min(Math.max(now, 1), N);
    const t = (now < 1 ? "Program liburan mulai Senin, " + tglPendek(lbTgl(1)) + ". Hari 1: " : "Program liburan hari " + now + " dari " + N + ": ") + LIBUR[i - 1].m + ".";
    const kids = Object.keys(KIDS).filter(id => !only || id === only).map(id => { const k = KIDS[id]; let n = 0; for (let j = 1; j <= Math.min(now, N); j++) if (lbStatus(j, k.log).selesai) n++; return esc(k.name) + ": " + n + " dari " + Math.max(0, Math.min(now, N)) + " hari selesai" + (now >= 1 && lbStatus(i, k.log).selesai ? " (hari ini sudah)" : now >= 1 ? " (hari ini belum)" : ""); });
    return `<div class="card"><h2>Rencana OSN</h2><p>${esc(t)}</p>${now >= 1 && kids.length ? `<p>${kids.join("<br>")}</p>` : ""}<small class="mut">Hari dihitung selesai bila latihan hari itu dan simulasinya (di hari tes) sudah dikerjakan. Mulai 4 Jan kembali ke rencana mingguan.</small></div>`;
  }
  const now = rnNow(), N = RENCANA.length;
  const t = now < 1 ? "Rencana mulai Senin, " + tglPendek(rnAwal(1)) + ". Minggu 1: " + RENCANA[0].m + "."
    : now > N ? "Rencana 36 minggu sudah selesai."
    : "Minggu " + now + " dari " + N + " (" + rnTanggal(now) + "): " + RENCANA[now - 1].m + ".";
  return `<div class="card"><h2>Rencana OSN</h2><p>${esc(t)}</p><small class="mut">Tanggal masih perkiraan dari jadwal OSN 2026. Bila jadwal OSN 2027 berbeda, ubah MULAI di js/rencana-osn.js.</small></div>`;
}
let MSGF = "";
function finDash() {
  return `<div class="card"><h2>Simulasi Final</h2>
  <p class="mut">Simulasi dengan soal baru dan tanpa pembahasan. Anak hanya melihat nilainya. Centang kompetisi yang boleh tampil di menu Simulasi Final anak. Soalnya dari file soal tambahan yang namanya diawali <code>final-</code>, dan soal itu tidak muncul di latihan biasa.</p>
  ${FINALS.map(f => {
    const all = finList(f).length;
    const kids = Object.keys(KIDS).map(id => { const q = KIDS[id].q || {}; return esc(KIDS[id].name) + " " + finList(f).filter(x => !q[x.id]).length; });
    return `<label class="chk"><input type="checkbox" id="fon-${esc(f.k)}" data-k="${esc(f.k)}" ${FIN_ON.includes(f.k) ? "checked" : ""}><span>${esc(f.nama)} <small class="mut">· ${all} soal final${all && kids.length ? " · soal baru tersisa: " + kids.join(", ") : ""}</small></span></label>`;
  }).join("")}
  <p class="mut" role="status">${esc(MSGF)}</p></div>`;
}
document.addEventListener("change", async e => {
  const t = e.target; if (!t || !t.id || t.id.indexOf("fon-") !== 0 || scr !== "dashSet" || !PARENT) return;
  const on = FINALS.filter(f => { const c = $id("fon-" + f.k); return c ? c.checked : FIN_ON.includes(f.k); }).map(f => f.k);
  MSGF = "Menyimpan…"; const m = t.closest(".card").querySelector("[role=status]"); if (m) m.textContent = MSGF;
  try { await B.putBank(FID, FINAL_DOC, { judul: "Pengaturan Simulasi Final", items: on }); FIN_ON = on; MSGF = on.length ? "Tersimpan. Tampil di menu anak: " + on.join(", ") + "." : "Tersimpan. Menu Simulasi Final disembunyikan dari anak."; }
  catch (err) { MSGF = "Gagal menyimpan. " + errText(err); }
  render(true);
});
function bankCard() {
  return `<div class="card"><h2>Soal tambahan</h2>
  <p class="mut">Soal yang tidak boleh ada di repositori publik, misalnya soal IOB. Tersimpan di Firestore dan hanya terbaca oleh perangkat yang memasukkan kode keluarga.</p>
  ${BANKS.length ? BANKS.map(b => `<div class="ses"><span>${esc(b.judul)} · ${b.items.length} soal${isFinalBank(b) ? " · khusus Simulasi Final" : ""}</span><span>${CONFIRMB === b.id ? `<button class="d" data-act="bankDel" data-id="${esc(b.id)}">Ya, hapus</button><button class="g" data-act="bankNo">Batal</button>` : `<button class="d" data-act="bankAsk" data-id="${esc(b.id)}">Hapus</button>`}</span></div>`).join("") : `<p class="mut">Belum ada soal tambahan.</p>`}
  <div class="hd">Unggah file soal (.json)</div>
  <input id="fb" type="file" accept=".json,application/json" multiple><br><button data-act="upBank">Unggah</button>
  <p class="mut" role="status">${esc(MSGB)}</p></div>`;
}
// Tabel penguasaan perkalian 1–10 di kartu anak (dashboard orang tua).
// Ringkasan tiap minggu yang ada latihannya, terbaru dulu (minggu ini selalu ada).
let KW = ""; // minggu yang tabelnya sedang dilihat; kosong = minggu ini
function kaliMinggu(q) {
  const wks = new Set([mingguKali()]), rs = PASANG.map(([a, b]) => kaliMg(q[kaliKey(a, b)]));
  rs.forEach(m => Object.keys(m).forEach(k => wks.add(k)));
  const urut = [...wks].sort().reverse();
  return urut.map((wk, i) => {
    const w = rs.map(m => m[wk] || 0), l = rs.map(m => m[urut[i + 1]] || 0), ada = w.filter(t => t), a = new Date(wk + "T00:00:00"), z = new Date(a); z.setDate(a.getDate() + 6);
    const dua = w.map((t, j) => [t, l[j]]).filter(x => x[0] && x[1]);
    return { wk: wk, nama: wk === mingguKali() ? "Minggu ini" : tglPendek(a) + " – " + tglPendek(z), g: w.filter(t => t && t < 3000).length, n: ada.length, rata: ada.length ? ada.reduce((s, t) => s + t, 0) / ada.length : 0,
      sama: dua.length, cepat: dua.filter(x => Math.round(x[0] / 100) < Math.round(x[1] / 100)).length };
  });
}
document.addEventListener("change", e => { if (e.target && e.target.id === "kwk") { KW = e.target.value === mingguKali() ? "" : e.target.value; e.target.blur(); render(true); } });
function kaliBlock(q, days) {
  let x7 = 0; for (let i = 0; i < 7; i++) x7 += ((days[dayKey(Date.now() - i * 864e5)] || {}).x || 0);
  const c = kaliRingkas(q, "semua");
  if (kaliReset() && c.a < 55) {
    const ms = kaliMinggu(q), wk = KW === "semua" || ms.some(x => x.wk === KW) ? KW : ms[0].wk, m = kaliRingkas(q, wk);
    return `<div class="hd">Perkalian 1–10 · perbandingan per minggu</div>
  <table class="r7"><thead><tr><th scope="col">Minggu</th><th scope="col">Hijau</th><th scope="col">Rata-rata</th><th scope="col">Lebih cepat</th></tr></thead><tbody>
  ${ms.slice(0, 8).map(x => `<tr class="${x.n ? "" : "kosong"}"><th scope="row">${esc(x.nama)}</th><td>${x.g}</td><td>${x.n ? detik(x.rata) + " dtk" : "–"}</td><td>${x.sama ? x.cepat + ` <small class="mut">dari ${x.sama}</small>` : "–"}</td></tr>`).join("")}
  </tbody></table>
  <p class="mut"><small>Hijau = pasangan yang dijawab benar kurang dari 3 detik, dari 55. Rata-rata = waktu tercepat tiap pasangan minggu itu. Lebih cepat = pasangan yang rekornya lebih cepat daripada minggu latihan sebelumnya, dari pasangan yang benar di kedua minggu.</small></p>
  <label class="field"><b>Lihat tabel</b><select id="kwk" class="lebar">${ms.map(x => `<option value="${x.wk}" ${x.wk === wk ? "selected" : ""}>${esc(x.nama)} (${x.g} hijau)</option>`).join("")}<option value="semua" ${wk === "semua" ? "selected" : ""}>Rekor sepanjang waktu (${c.g} hijau)</option></select></label>
  <p class="mut"><small>${m.g} dari 55 hijau. Tabel anak kosong lagi tiap Senin. ${x7} soal perkalian dijawab dalam 7 hari terakhir.</small></p>
  ${kaliTabel(q, wk)}${kaliLegenda(q, wk)}`;
  }
  return `<div class="hd">Penguasaan perkalian 1–10 · ${c.g} dari 55 lancar</div>
  <p class="mut"><small>${c.a === 55 ? "Belum pernah latihan perkalian." : "Warna menurut jawaban benar tercepat. " + x7 + " soal perkalian dijawab dalam 7 hari terakhir."}</small></p>
  ${kaliTabel(q, "semua")}${kaliLegenda(q, "semua")}`;
}
function isSimLog(l) { return l && !Array.isArray(l) && l.y === "s"; }
function simBlock(log) {
  const ss = log.filter(isSimLog); if (!ss.length) return `<div class="hd">Simulasi ujian</div><p class="mut">Belum ada simulasi. Sesi akan tercatat begitu anak menekan Mulai di bagian Simulasi ujian.</p>`;
  const ST = { m: "belum selesai (aplikasi ditutup atau masih berjalan)", k: "keluar sebelum selesai", w: "waktu habis" };
  const done = ss.filter(l => l.st === "s" || l.st === "w"), avg = done.length ? Math.round(done.reduce((a, l) => a + l.k / l.n * 100, 0) / done.length) : null;
  const hm = t => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
  return `<div class="hd">Simulasi ujian · ${ss.length} sesi${avg === null ? "" : " · rata-rata " + avg + "%"}</div>` + ss.slice(-8).reverse().map(l => {
    const p = Math.round(l.k / l.n * 100), end = l.e ? "–" + hm(l.e) : "";
    const note = ST[l.st] ? ` <small class="mut">(${ST[l.st]}${l.st === "w" ? "" : ", " + (l.a || 0) + " soal dijawab"})</small>` : "";
    return `<div class="ses"><span>${new Date(l.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} ${hm(l.t)}${end} · ${esc(l.l)}${note}</span><span>${l.k}/${l.n} (${p}%) · ${Math.max(1, Math.round(l.s / 60))} mnt</span></div>`;
  }).join("");
}
function kidCard(id, k) {
  const q = k.q || {}, days = k.days || {}, log = k.log || [];
  const tops = T.map(t => { let b = 0, n = 0; Object.keys(q).forEach(qid => { const x = QB[qid]; if (x && x.t === t) { b += q[qid].b; n += q[qid].b + q[qid].s; } }); return { t: t, b: b, n: n, p: n ? Math.round(b / n * 100) : 0 }; }).filter(x => x.n).sort((a, b) => a.p - b.p);
  let tb = 0, tn = 0; tops.forEach(x => { tb += x.b; tn += x.n; });
  const acc = tn ? Math.round(tb / tn * 100) : null;
  const wrong = Object.keys(q).filter(i => QB[i] && q[i].last === 0).length;
  const ps = pernahSalah(q).filter(i => QB[i]).length;
  const weak = tops.filter(x => x.n >= 3 && x.p < 60).slice(0, 2);
  return `<div class="card"><h2>${esc(k.name)} · Level ${level(totalPoin(days))}</h2><small class="mut">Terakhir latihan: ${rel(k.last)}</small>
  <div class="stats"><div class="stat"><b>${tn}</b><small>soal dijawab</small></div><div class="stat"><b>${acc === null ? "–" : acc + "%"}</b><small>jawaban benar</small></div><div class="stat"><b>${streak(days)}</b><small>hari berturut-turut</small></div><div class="stat"><b>${wrong}</b><small>soal perlu diulang</small></div><div class="stat"><b>${totalPoin(days).toLocaleString("id-ID")}</b><small>poin · Level ${level(totalPoin(days))}</small></div><div class="stat"><b>${poinHari(days[dayKey()])}</b><small>poin hari ini</small></div></div>
  ${ps ? `<p><button class="g" data-act="rwBuka" data-id="${id}">Riwayat soal yang pernah salah (${ps})</button></p>` : ""}
  <p>${!tn ? "Belum ada data latihan." : weak.length ? "Perlu latihan: " + weak.map(x => esc(x.t) + " (" + x.p + "%)").join(", ") + "." : "Belum ada topik yang lemah."}</p>
  ${ringkasan7(days)}
  ${hitungUlang(id, k)}
  ${poinBlock(days)}
  ${tops.length ? `<div class="hd">Per topik · terlemah di atas</div>${tops.map(x => `<div class="row"><span>${esc(x.t)}</span><div class="bar"><i class="${x.p >= 75 ? "" : x.p >= 50 ? "w" : "b"}" style="width:${x.p}%"></i></div><small>${x.p}% · ${x.n}</small></div>`).join("")}` : ""}
  ${kaliBlock(q, days)}
  ${simBlock(log)}
  ${log.filter(l => l && !Array.isArray(l) && !isSimLog(l)).length ? `<div class="hd">Sesi latihan terakhir</div>${log.filter(l => l && !Array.isArray(l) && !isSimLog(l)).slice(-5).reverse().map(l => `<div class="ses"><span>${new Date(l.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · ${esc(l.l)}</span><span>${l.k}/${l.n} · ${Math.max(1, Math.round(l.s / 60))} mnt</span></div>`).join("")}` : ""}
  </div>`;
}

// ---------- riwayat soal yang pernah salah (dashboard orang tua) ----------
// "Pernah salah" = pernah dijawab salah minimal sekali (s > 0), termasuk yang sekarang sudah benar.
// Tanggal salah terakhir (w) baru dicatat sejak versi 20261219b; data lama tidak punya tanggal.
let RWK = null, RWN = 20, RWF = { k: "", g: "", t: "", u: "banyak" }, RWO = new Set();
const pernahSalah = q => Object.keys(q || {}).filter(i => !isKali(i) && q[i] && q[i].s > 0);
const sdhBenar = r => r.last === 1 || (r.last === undefined && r.b > 0);
const tglSalah = t => t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "";
const tglJam = t => t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + " " + new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".") : "";
// Teks jawaban anak: pilihan ganda "C. isi pilihan", isian teksnya, null "tidak dijawab".
function teksJwb(x, a) {
  if (a === null || a === undefined) return "<i>tidak dijawab</i>";
  if (x.o && typeof a === "number") return x.o[a] === undefined ? esc("pilihan " + (a + 1)) : "ABCDEFGH"[a] + ". " + x.o[a];
  return esc(a);
}
const pilihan = r => (Array.isArray(r.j) ? r.j.filter(x => x && typeof x === "object" && "a" in x) : []).slice().reverse();
A.rwBuka = d => { if (!PARENT || !KIDS[d.id]) return; RWK = d.id; RWN = 20; RWO = new Set(); go("riwayat"); };
A.rwTutup = () => up();
A.rwLagi = () => { RWN += 20; render(true); };
document.addEventListener("change", e => {
  const t = e.target; if (!t || scr !== "riwayat") return;
  const f = { rwk: "k", rwg: "g", rwt: "t", rwu: "u" }[t.id]; if (!f) return;
  RWF[f] = t.value; RWN = 20; render(true);
});
// Pembahasan yang sedang dibuka tetap terbuka saat data diperbarui otomatis.
document.addEventListener("toggle", e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.rw) return;
  if (t.open) RWO.add(t.dataset.rw); else RWO.delete(t.dataset.rw);
}, true);
function vRiwayat() {
  const k = RWK && KIDS[RWK];
  if (!PARENT || !k) { RWK = null; scr = PARENT ? "dashPerf" : (CUR ? "home" : "pilih"); return render(true); }
  const q = k.q || {}, ids = pernahSalah(q);
  const ada = ids.filter(i => QB[i]), hilang = ids.length - ada.length;
  const nBenar = ada.filter(i => sdhBenar(q[i])).length, nSalah = ada.length - nBenar;
  // Kelompok soal = sumber soal (mis. "IMC Final Des 2026"), dengan jumlah soal pernah salah per kelompok.
  const grp = i => String(QB[i].s || "Tanpa kelompok"), nGrp = {};
  ada.forEach(i => { nGrp[grp(i)] = (nGrp[grp(i)] || 0) + 1; });
  const grps = Object.keys(nGrp).sort((a, b) => a.localeCompare(b, "id"));
  if (RWF.g && !nGrp[RWF.g]) RWF.g = "";
  const diG = ada.filter(i => !RWF.g || grp(i) === RWF.g);
  const tops = [...new Set(diG.map(i => QB[i].t))].sort();
  if (RWF.t && !tops.includes(RWF.t)) RWF.t = "";
  let list = diG.filter(i => (!RWF.t || QB[i].t === RWF.t) && (!RWF.k || (RWF.k === "benar") === sdhBenar(q[i])));
  const byBanyak = (a, b) => q[b].s - q[a].s || (q[b].w || 0) - (q[a].w || 0) || +a - +b;
  list.sort(RWF.u === "baru" ? (a, b) => (q[b].w || 0) - (q[a].w || 0) || byBanyak(a, b) : RWF.u === "topik" ? (a, b) => String(QB[a].t).localeCompare(String(QB[b].t)) || byBanyak(a, b) : RWF.u === "kelompok" ? (a, b) => grp(a).localeCompare(grp(b), "id") || byBanyak(a, b) : byBanyak);
  const opt = (v, t, cur) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(t)}</option>`;
  const item = i => {
    const x = QB[i], r = q[i], ok = sdhBenar(r), w = tglSalah(r.w), pj = pilihan(r);
    return `<div class="card rw"><small class="mut">${esc(x.t)} · ${L[x.l] || ""} · ${esc(x.s)}</small>
    <p class="rwst"><span class="tag ${ok ? "ok" : "bad"}">${ok ? "Sekarang sudah benar" : "Masih salah"}</span> <small>Salah ${r.s}× · benar ${r.b || 0}×${w ? " · terakhir salah " + w : ""}</small></p>
    <p class="q">${x.q}</p>${x.g ? `<div class="fig">${x.g}</div>` : ""}
    ${pj.length ? `<p class="rwj"><b>Jawaban salah ${esc(k.name)}:</b> ${pj.map((y, n) => `<span class="${n ? "mut" : ""}">${teksJwb(x, y.a)} <small class="mut">(${tglJam(y.t)})</small></span>`).join("<br>")}</p>` : ""}
    <details data-rw="${esc(i)}" ${RWO.has(String(i)) ? "open" : ""}><summary>Kunci dan pembahasan</summary><div class="exp">Kunci: ${x.o ? "ABCD"[x.a] + ". " + x.o[x.a] : esc(x.a)}${pj.length ? `<br>Jawaban salah terakhir ${esc(k.name)}: ${teksJwb(x, pj[0].a)}` : ""}<br>${x.p}</div></details></div>`;
  };
  $.innerHTML = `<div class="top"><div><h1>Soal yang pernah salah</h1><small class="mut">${esc(k.name)} · termasuk yang sekarang sudah benar</small></div><div class="right"><button class="g" data-act="rwTutup">Kembali</button></div></div>
  <div class="stats"><div class="stat"><b>${ada.length}</b><small>pernah salah</small></div><div class="stat"><b>${nSalah}</b><small>masih salah</small></div><div class="stat"><b>${nBenar}</b><small>sekarang sudah benar</small></div></div>
  ${ada.length ? `<div class="card"><label class="field"><b>Tampilkan</b><select id="rwk">${opt("", "Semua", RWF.k)}${opt("salah", "Masih salah", RWF.k)}${opt("benar", "Sekarang sudah benar", RWF.k)}</select></label>
  <label class="field"><b>Kelompok soal</b><select id="rwg">${opt("", "Semua kelompok", RWF.g)}${grps.map(g => opt(g, g + " (" + nGrp[g] + ")", RWF.g)).join("")}</select></label>
  <label class="field"><b>Topik</b><select id="rwt">${opt("", "Semua topik", RWF.t)}${tops.map(t => opt(t, t, RWF.t)).join("")}</select></label>
  <label class="field"><b>Urutkan</b><select id="rwu">${opt("banyak", "Paling sering salah", RWF.u)}${opt("baru", "Terakhir salah", RWF.u)}${opt("topik", "Topik", RWF.u)}${opt("kelompok", "Kelompok soal", RWF.u)}</select></label></div>` : ""}
  <p class="mut"><small>Tanggal salah terakhir baru dicatat mulai 19 Desember 2026, dan jawaban yang dipilih anak baru dicatat mulai 20 Desember 2026 (maksimal 3 jawaban salah terakhir per soal). Kesalahan sebelum itu tampil tanpa tanggal atau tanpa jawaban anak.${hilang ? " " + hilang + " soal tidak ditampilkan karena file soalnya sudah dihapus." : ""}</small></p>
  ${!ada.length ? `<div class="card"><p class="mut">Belum ada soal yang pernah dijawab salah.</p></div>` : !list.length ? `<div class="card"><p class="mut">Tidak ada soal untuk pilihan ini.</p></div>` : list.slice(0, RWN).map(item).join("")}
  ${list.length > RWN ? `<p class="mut"><small>Menampilkan ${RWN} dari ${list.length} soal.</small></p><button class="g" data-act="rwLagi">Tampilkan 20 lagi</button>` : ""}
  <p><button class="g" data-act="rwTutup">Kembali ke dashboard</button></p>`;
}

// ---------- tentang: isi README dan riwayat versi ----------
// Isinya (js/tentang.js) dibuat dari README.md oleh alat/rilis.mjs, jadi README dan aplikasi selalu sama.
const LIHAT = "mat.versi"; // versi terakhir yang catatannya sudah dibuka atau ditutup di perangkat ini
const tombolVersi = () => `<button class="g" data-act="tentang">Tentang · Versi ${VERSI}</button>`;
const kakiVersi = () => `<div class="kaki">${tombolVersi()}</div>`;
const kabarVersi = () => ls.get(LIHAT) === VERSI ? "" : `<div class="note kabar" role="status"><span>✨ <b>Versi ${VERSI}</b> sudah hadir.</span><span><button data-act="tentang">Lihat yang baru</button><button class="g" data-act="kabarTutup">Tutup</button></span></div>`;
A.kabarTutup = () => { ls.set(LIHAT, VERSI); render(true); };
A.tentang = () => { ls.set(LIHAT, VERSI); TENTANG_DARI = scr; go("tentang"); };
function vTentang() {
  const lipat = (judul, isi, buka) => `<details${buka ? " open" : ""}><summary>${judul}</summary><div class="isi">${isi}</div></details>`;
  $.innerHTML = kepalaMenu("ℹ️ Tentang aplikasi", "Versi " + VERSI + " · " + RIWAYAT[0].tgl) +
  `<div class="card tentang"><h2>Riwayat versi</h2>${RIWAYAT.map((v, i) => lipat(`${v.v}${v.j ? ": " + v.j : ""} · ${v.tgl}`, v.html, !i)).join("")}</div>
  <div class="card tentang"><h2>Readme</h2>${README.pembuka}${README.bagian.map(b => lipat(b.j, b.html)).join("")}</div>`;
}

// ---------- offline dan pembaruan ----------
// Bar kecil di atas halaman: status offline, atau tawaran memuat versi baru (tidak saat sedang mengerjakan soal).
function net() {
  const e = $id("net"); if (!e) return;
  let h = "";
  if (UPD && !Z && !KZ) h = `Versi baru aplikasi sudah siap. <button class="g" data-act="muatUlang">Muat ulang</button>`;
  else if (offline()) h = FID && antreAda() ? "Sedang offline. Jawaban tersimpan di HP dan dikirim otomatis saat tersambung internet." : "Sedang offline. Latihan tetap bisa dikerjakan.";
  if (e.innerHTML !== h) e.innerHTML = h;
  e.hidden = !h;
}
// Service worker: menyimpan aplikasi dan Firebase di HP supaya bisa dibuka tanpa internet (lihat sw.js).
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  sw.addEventListener("message", e => { if (e.data && e.data.versi && e.data.versi !== VERSI) { UPD = true; net(); } });
  // Service worker baru aktif: tanyakan versinya. Bila lebih baru dari halaman ini, tawarkan muat ulang.
  sw.addEventListener("controllerchange", () => { if (sw.controller) sw.controller.postMessage("versi"); });
  sw.register("sw.js", { updateViaCache: "none" }).then(reg => {
    // Aplikasi di HP sering dibuka lagi dari latar belakang tanpa memuat ulang: cek pembaruan saat itu.
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !offline()) reg.update().catch(() => {}); });
  }).catch(() => { /* tanpa service worker, aplikasi tetap jalan online */ });
}

boot();
