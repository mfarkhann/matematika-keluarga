import * as B from "./backend.js?v=20261227a";
import PUB from "./soal-publik.js?v=20261227a";
import { RENCANA, FASE, MULAI, LIBUR, LIBUR_MULAI } from "./rencana-osn.js?v=20261227a";

// ---------- konfigurasi ----------
// Versi aplikasi. Setiap rilis, ganti angka ini SAMA di: index.html (?v=), impor di atas (?v=), dan sw.js (VERSI).
const VERSI = "20261227a";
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
const batas = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: "unavailable", message: "tidak ada jawaban" }), ms))]);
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
    "auth/operation-not-allowed": "Metode masuk belum diaktifkan di Firebase (lihat README, langkah A2).",
    "auth/admin-restricted-operation": "Metode masuk belum diaktifkan di Firebase (lihat README, langkah A2).",
    "auth/network-request-failed": "Tidak ada koneksi internet.",
    "permission-denied": "Ditolak oleh aturan keamanan. Pastikan aturan Firestore sudah dipasang (README, langkah A4).",
    "unavailable": "Tidak ada koneksi internet."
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
  const k = dayKey(ts), d = p.days[k] || (p.days[k] = { n: 0, k: 0 });
  d.n++; if (ok) d.k++;
}
function answer(q, ok, a) { const ts = Date.now(); applyA(P, q.id, ok, ts, a); DQ.add(q.id); DD.add(dayKey(ts)); sched(); }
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
  Object.keys(a.days || {}).forEach(k => { if (a.days[k] && typeof a.days[k] === "object") { P.days[k] = a.days[k]; DD.add(k); } });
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
  if (ds.length) { patch.days = {}; ds.forEach(k => { patch.days[k] = P.days[k]; }); }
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
  try { await batas(B.ready(), 8000); } catch (e) { /* lanjut */ }
  KODE = ls.get("mat.kode") || "";
  if (!KODE) { clearTimeout(slowT); clearTimeout(amanT); scr = "kode"; render(true); return; }
  await enter(KODE, true);
}
async function enter(kode, silent) {
  try {
    const fid = await B.famId(kode);
    tahap("masuk");
    if (!B.user()) await batas(B.signAnon(), 15000);
    // Kode yang sudah tersimpan di perangkat ini cukup dicek dari salinan di perangkat (keluarga tidak bisa dihapus),
    // jadi data anak langsung dimuat tanpa menunggu server.
    let info = silent ? await batas(B.famInfoCache(fid), 3000).catch(() => null) : null, cek = false;
    if (!info) {
      tahap("memeriksa kode keluarga");
      try { info = await batas(B.famInfo(fid), 8000); }
      catch (e) { if (silent && e && e.code === "unavailable") { info = { exists: true, ownerUid: null }; cek = true; } else throw e; }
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
  amanT = setTimeout(() => { if (scr === "muat" && !READY && !B.aman && !offline() && !ss.get("mat.cobaAman")) { ss.set("mat.cobaAman", "1"); B.setAman(true); location.reload(); } }, 20000);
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
    if (scr !== "home") render(false);
  }, e => { ERR = (e && e.code) || "error"; MSG = errText(e); clearTimeout(slowT); if (scr === "muat") render(true); }));
  UN.push(B.watchBank(FID, list => {
    const f = list.find(b => b.id === FINAL_DOC);
    FIN_ON = f && Array.isArray(f.data.items) ? f.data.items.filter(x => typeof x === "string") : [];
    BANKS = list.filter(b => b.id !== FINAL_DOC).map(b => ({ id: b.id, judul: b.data.judul || b.id, items: Array.isArray(b.data.items) ? b.data.items : [] }))
      .sort((a, b) => String(a.judul).localeCompare(String(b.judul)));
    rebuild();
    if (scr === "dash" || scr === "home" || scr === "riwayat") render(false);
  }, () => { /* soal tambahan tidak wajib */ }));
  lambat();
}
function onReady() {
  if (scr !== "muat") return;
  const r = ls.get("mat.anak");
  if (r && KIDS[r]) pilih(r); else { scr = "pilih"; render(true); }
}
function refreshP() { if (CUR && KIDS[CUR] && !DQ.size && !DD.size && !LOGD && !PEND && !Z) P = norm(clone(dataAnak(CUR))); }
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
A.openDash = () => { if (!PARENT) return; scr = "dash"; render(true); };
A.tutupDash = () => { CONFIRM = null; CONFIRMB = null; RWK = null; scr = CUR ? "home" : "pilih"; render(true); };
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
  if (!force && (Z || typing())) return;
  net();
  try { ({ setup: vSetup, muat: vMuat, kode: vKode, ortu: vOrtu, pilih: vPilih, home: vHome, dash: vDash, riwayat: vRiwayat })[scr](); }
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
  $.innerHTML = `<h1>Latihan Matematika</h1><div class="note">Aplikasi belum dihubungkan ke Firebase. Isi file <code>js/firebase-config.js</code> sesuai README, langkah A5.</div>`;
}
function vMuat() {
  const bad = ERR ? `<div class="note" role="alert">Penyimpanan tidak bisa dibuka (${esc(ERR)}). ${esc(MSG)}</div>` : "";
  $.innerHTML = `<h1>Latihan Matematika</h1><p class="mut" role="status">Menghubungkan…</p>${bad}
  ${(SLOW || ERR) ? `<div class="card"><p>${offline() ? "HP sedang offline. Bila aplikasi belum pernah dibuka di HP ini dengan internet, sambungkan internet dulu sekali." : "Terlalu lama? Periksa koneksi internet, dan tutup tab lain yang membuka situs ini."}</p>
  <p class="mut"><small>Langkah sekarang: ${esc(TAHAP || "memulai")}${B.aman ? " · mode aman" : ""}</small></p>
  ${B.aman ? `<button data-act="muatUlang">Muat ulang</button>` : `<button data-act="muatAman">Muat ulang (mode aman)</button>`}<button class="g" data-act="gantiKode">Masukkan kode lagi</button></div>` : ""}`;
}
function vKode() {
  $.innerHTML = `<h1>Latihan Matematika</h1><p class="mut">Masukkan kode keluarga untuk mulai. Minta kodenya ke orang tua.</p>${note()}
  <div class="card"><label for="ko"><b>Kode keluarga</b></label><br>
  <input id="ko" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="contoh: jeruk-biru-meja-72" value="${esc(KODE_IN)}" data-enter="kodeMasuk" style="width:100%"><br>
  <button data-act="kodeMasuk">Masuk</button></div>
  <button class="g" data-act="keOrtu">Orang tua? Masuk atau buat keluarga baru</button>`;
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
  <p><button class="g" data-act="gantiKode"><small>Ganti kode keluarga</small></button></p>`;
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
  if (e.target && e.target.id === "simb") { SIMB = e.target.checked; ls.set("mat.simBelum", SIMB ? "1" : "0"); if (scr === "home" && !Z) render(true); }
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
  return `<div class="card"><h2>${st.selesai ? "✓ " : ""}Tugas ${i === now ? "hari ini" : "hari ke-" + i}</h2>
  <small class="mut">${kap} · Hari ${i} dari ${N} · ${esc(tgl)} · Program liburan</small>
  <p><b>${esc(h.m)}</b></p>
  <ol class="tugas">${h.x.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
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

function vHome() {
  const rows = T.map(t => { let b = 0, n = 0; Q.filter(x => x.t === t).forEach(q => { const r = P.q[q.id]; if (r) { b += r.b; n += r.b + r.s; } }); const p = n ? Math.round(b / n * 100) : 0; return `<div class="row"><span>${esc(t)}</span><div class="bar"><i style="width:${p}%"></i></div><small>${n ? p + "%" : "–"}</small></div>`; }).join("");
  const wr = Q.filter(q => P.q[q.id] && P.q[q.id].last === 0).length;
  const td = P.days[dayKey()], nToday = td ? td.n : 0;
  $.innerHTML = `<div class="top"><div><h1>Halo, ${esc(P.name)}</h1><small class="mut">${nToday ? `Hari ini sudah ${nToday} soal dijawab.` : "Ayo mulai latihan hari ini."} · ${Q.length} soal · ID ${esc(FID.slice(0, 5))}</small></div>
  <div class="right"><small id="sync" class="mut" role="status">${esc(OFFLINE && !SYNC ? "Tidak ada koneksi" : SYNC)}</small><button class="g" data-act="ganti">Ganti</button></div></div>
  <p id="w" class="mut" role="status"></p>
  <p><button class="g" data-act="tes"><small>Tes koneksi</small></button> <small id="tesw" class="mut" role="status"></small></p>
  ${lbAktif() ? lbCard() : rnCard()}
  <div class="card"><h2>Latihan per topik</h2><select id="ft" aria-label="Topik"><option value="">Semua topik</option>${T.map(t => `<option>${esc(t)}</option>`).join("")}</select><select id="fl" aria-label="Tingkat"><option value="0">Semua tingkat</option>${[1, 2, 3].map(i => `<option value="${i}">${L[i]}</option>`).join("")}</select><br><button data-act="lat">Mulai latihan</button></div>
  ${finCard()}
  <div class="card"><h2>Simulasi ujian</h2><label class="chk"><input id="simb" type="checkbox" ${SIMB ? "checked" : ""}><span>Hanya soal yang belum dijawab benar</span></label>${SIMS.map(simRow).join("")}</div>
  <div class="card"><h2>Ulangi soal yang salah</h2><p class="mut">${wr} soal menunggu</p><button ${wr ? "" : "disabled"} data-act="ulang">Ulangi</button></div>
  <div class="card"><h2>Perkembangan</h2>${rows}</div>`;
}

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
  Z = { list: list, i: 0, sm: sm, ans: [], done: false, t: t || 0, label: label, t0: Date.now(), fin: !!final }; clearInterval(tm);
  if (sm) { Z.rec = new Set(); Z.le = { t: Z.t0, l: label, n: list.length, k: 0, s: 0, y: "s", st: "m", a: 0, e: 0 }; if (Z.fin) Z.le.f = 1; P.log.push(Z.le); P.log = P.log.slice(-60); LOGD = true; sched(); }
  if (sm) tm = setInterval(() => { Z.t--; upd(); if (Z.t <= 0) fin(); }, 1000);
  show();
}
A.lat = () => { const t = $id("ft").value, l = +$id("fl").value; start(shuf(Q.filter(q => tersedia(q) && (!t || q.t === t) && (!l || q.l === l))), false, 0, "Latihan" + (t ? " · " + t : "")); };
A.sim = d => { const s = SIMS[+d.i], l = simList(s, SIMB); if (SIMB && !l.length) { warn("Semua soal simulasi ini sudah dijawab benar."); return; } start(shuf(l).slice(0, s.n), true, s.m * 60, s.nama + (SIMB ? " (belum benar)" : "")); };
A.ulang = () => start(shuf(Q.filter(q => P.q[q.id] && P.q[q.id].last === 0)), false, 0, "Ulangi soal salah");
A.goHome = () => { clearInterval(tm); if (Z && Z.sm && !Z.done && Z.ans.some(x => x !== undefined)) finEarly(); Z = null; scr = "home"; flush(); render(true); };
function upd() { const e = $id("tm"); if (e && Z) { const m = Math.floor(Z.t / 60), s = Z.t % 60; e.textContent = "⏱ " + m + ":" + String(s).padStart(2, "0"); } }
function show() {
  const q = Z.list[Z.i], a = Z.ans[Z.i], fb = !Z.sm && a !== undefined;
  $.innerHTML = `<div class="top"><button class="g" data-act="goHome">← Keluar</button><b>${Z.i + 1}/${Z.list.length}</b>${Z.sm ? `<b id="tm"></b>` : ""}</div>
  <div class="card"><small class="mut">${Z.fin ? "Simulasi Final · " + esc(q.k || q.t) : esc(q.t) + " · " + L[q.l] + " · " + esc(q.s)}</small><p class="q">${q.q}</p>
  ${q.g ? `<div class="fig">${q.g}</div>` : ""}${(q.o || []).map((o, k) => { let c = "opt"; if (fb) { if (k === q.a) c += " ok"; else if (k === a) c += " bad"; } else if (a === k) c += " sel"; return `<button class="${c}" ${fb ? "disabled" : ""} data-act="opt" data-k="${k}">${"ABCD"[k]}. ${o}</button>`; }).join("")}
  ${q.o ? "" : `<input id="in" type="text" inputmode="decimal" autocomplete="off" aria-label="Jawaban" value="${esc(a === undefined ? "" : a)}" ${fb ? "disabled" : ""} placeholder="Ketik jawaban" style="width:55%" data-enter="isi"> <button data-act="isi" ${fb ? "disabled" : ""}>Jawab</button>
  <div class="kp" role="group" aria-label="Tombol tambahan">${KP.map(([c, t, l]) => `<button type="button" class="g" data-act="sisip" data-c="${c}" aria-label="${l}" ${fb ? "disabled" : ""}>${t}</button>`).join("")}</div>
  ${fb ? "" : `<small class="mut">Pecahan: ketik 3/4. Pecahan campuran: 1 1/2 (pakai spasi).</small>`}`}${fb ? `<div class="exp" role="status"><b>${cek(q, a) ? "Benar! 🎉" : "Belum tepat."}</b><br>${q.p}${q.o ? "" : `<br>Jawaban: ${esc(q.a)}`}</div>` : ""}</div>
  <button ${a === undefined ? "disabled" : ""} data-act="nxt">${Z.i + 1 === Z.list.length ? "Selesai" : "Lanjut"}</button>`;
  upd();
  const inp = $id("in"); if (inp && !inp.disabled && a === undefined) inp.focus();
}
A.opt = d => { const k = +d.k, q = Z.list[Z.i]; if (!Z.sm && Z.ans[Z.i] !== undefined) return; Z.ans[Z.i] = k; if (!Z.sm) answer(q, cek(q, k), k); show(); };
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
A.isi = () => { const q = Z.list[Z.i], v = $id("in").value.trim(); if (!v || (!Z.sm && Z.ans[Z.i] !== undefined)) return; Z.ans[Z.i] = v; if (!Z.sm) answer(q, cek(q, v), v); show(); };
A.nxt = () => { if (Z.sm) simSave(Z.i); if (Z.i + 1 === Z.list.length) fin(); else { Z.i++; show(); } };
// Simulasi: jawaban satu soal disimpan saat anak menekan Lanjut; catatan sesi diperbarui di tiap langkah.
function simSave(i) {
  if (!Z.sm || Z.rec.has(i)) return;
  const q = Z.list[i]; answer(q, Z.ans[i] === undefined ? false : cek(q, Z.ans[i]), Z.ans[i]); Z.rec.add(i);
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
  flush();
  if (Z.fin) { finHasil(AL, n); return; }
  $.innerHTML = `<h1>Hasil: ${n}/${AL.length}</h1><p class="mut">${n === AL.length ? "Sempurna! Hebat sekali!" : n >= AL.length * 0.7 ? "Bagus sekali, terus berlatih!" : "Tidak apa-apa. Pelajari pembahasannya lalu coba lagi."}</p>
  <div class="card">${Object.entries(by).map(([t, v]) => `<div class="row"><span>${esc(t)}</span><b>${v[0]}/${v[1]}</b></div>`).join("")}</div>
  ${w.length ? `<h2>Pembahasan soal yang salah</h2>` + w.map(q => `<div class="card"><small class="mut">${esc(q.t)}</small><p class="q">${q.q}</p>${q.g ? `<div class="fig">${q.g}</div>` : ""}<div class="exp">Jawaban: ${q.o ? q.o[q.a] : esc(q.a)}<br>${q.p}</div></div>`).join("") : ""}
  <button data-act="goHome">Kembali ke beranda</button>`;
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
  <div class="card"><div class="hd">Nilai per materi</div>${Object.entries(by).map(([t, v]) => `<div class="row"><span>${esc(t)}</span><b>${v[0]}/${v[1]}</b></div>`).join("")}</div>
  <p class="mut"><small>Simulasi final tidak menampilkan pembahasan. Orang tua bisa melihat soal yang salah di dashboard.</small></p>
  <button data-act="goHome">Kembali ke beranda</button>`;
}

// ---------- dashboard orang tua ----------
function streak(days) { let n = 0, t = Date.now(); if (!(days[dayKey(t)] || {}).n) t -= 864e5; while ((days[dayKey(t)] || {}).n) { n++; t -= 864e5; } return n; }
function vDash() {
  if (!PARENT) { scr = CUR ? "home" : "pilih"; return render(true); }
  const ids = Object.keys(KIDS).sort((a, b) => (KIDS[b].last || 0) - (KIDS[a].last || 0));
  $.innerHTML = `<div class="top"><div><h1>Dashboard orang tua</h1><small class="mut">Diperbarui otomatis saat anak latihan.</small></div><div class="right"><button class="g" data-act="tutupDash">Kembali</button><button class="g" data-act="keluarAkun">Keluar akun</button></div></div>
  <div class="note">Kode keluarga: <code>${esc(KODE)}</code><br><small>Masukkan kode ini di perangkat anak. Jangan dibagikan ke orang lain.</small><br><small class="mut">ID keluarga: ${esc(FID.slice(0, 5))} (harus sama di semua perangkat) · versi ${VERSI}${B.aman ? " · mode aman (tanpa cache di perangkat)" : ""}</small><br><button class="g" data-act="tes"><small>Tes koneksi</small></button>${B.aman ? ` <button class="g" data-act="amanOff"><small>Matikan mode aman</small></button>` : ""} <small id="tesd" class="mut" role="status"></small></div>
  ${rnDash()}
  ${finDash()}
  ${ids.length ? ids.map(id => kidCard(id, KIDS[id])).join("") : `<div class="card"><p class="mut">Belum ada anak. Buka aplikasi di perangkat anak, masukkan kode keluarga, lalu tambahkan namanya.</p></div>`}
  ${bankCard()}`;
}
function rnDash() {
  if (lbAktif()) {
    const now = lbNow(), N = LIBUR.length, i = Math.min(Math.max(now, 1), N);
    const t = (now < 1 ? "Program liburan mulai Senin, " + tglPendek(lbTgl(1)) + ". Hari 1: " : "Program liburan hari " + now + " dari " + N + ": ") + LIBUR[i - 1].m + ".";
    const kids = Object.keys(KIDS).map(id => { const k = KIDS[id]; let n = 0; for (let j = 1; j <= Math.min(now, N); j++) if (lbStatus(j, k.log).selesai) n++; return esc(k.name) + ": " + n + " dari " + Math.max(0, Math.min(now, N)) + " hari selesai" + (now >= 1 && lbStatus(i, k.log).selesai ? " (hari ini sudah)" : now >= 1 ? " (hari ini belum)" : ""); });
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
  const t = e.target; if (!t || !t.id || t.id.indexOf("fon-") !== 0 || scr !== "dash" || !PARENT) return;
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
  const w = []; for (let i = 6; i >= 0; i--) { const t = Date.now() - i * 864e5, d = days[dayKey(t)]; w.push({ t: t, n: d ? d.n : 0 }); }
  const mx = Math.max(1, ...w.map(x => x.n)), wtot = w.reduce((s, x) => s + x.n, 0);
  const lbl = w.map(x => HARI[new Date(x.t).getDay()] + " " + x.n).join(", ");
  return `<div class="card"><h2>${esc(k.name)}</h2><small class="mut">Terakhir latihan: ${rel(k.last)}</small>
  <div class="stats"><div class="stat"><b>${tn}</b><small>soal dijawab</small></div><div class="stat"><b>${acc === null ? "–" : acc + "%"}</b><small>jawaban benar</small></div><div class="stat"><b>${streak(days)}</b><small>hari berturut-turut</small></div><div class="stat"><b>${wrong}</b><small>soal perlu diulang</small></div></div>
  ${ps ? `<p><button class="g" data-act="rwBuka" data-id="${id}">Riwayat soal yang pernah salah (${ps})</button></p>` : ""}
  <p>${!tn ? "Belum ada data latihan." : weak.length ? "Perlu latihan: " + weak.map(x => esc(x.t) + " (" + x.p + "%)").join(", ") + "." : "Belum ada topik yang lemah."}</p>
  <div class="hd">7 hari terakhir · ${wtot} soal</div>
  <div class="wk" role="img" aria-label="Soal dijawab 7 hari terakhir: ${esc(lbl)}">${w.map(x => `<div class="wd"><span class="wv">${x.n || ""}</span><i style="height:${x.n ? Math.max(6, Math.round(x.n / mx * 48)) : 2}px;${x.n ? "" : "opacity:.25"}"></i><small>${HARI[new Date(x.t).getDay()]}</small></div>`).join("")}</div>
  ${tops.length ? `<div class="hd">Per topik · terlemah di atas</div>${tops.map(x => `<div class="row"><span>${esc(x.t)}</span><div class="bar"><i class="${x.p >= 75 ? "" : x.p >= 50 ? "w" : "b"}" style="width:${x.p}%"></i></div><small>${x.p}% · ${x.n}</small></div>`).join("")}` : ""}
  ${simBlock(log)}
  ${log.filter(l => l && !Array.isArray(l) && !isSimLog(l)).length ? `<div class="hd">Sesi latihan terakhir</div>${log.filter(l => l && !Array.isArray(l) && !isSimLog(l)).slice(-5).reverse().map(l => `<div class="ses"><span>${new Date(l.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · ${esc(l.l)}</span><span>${l.k}/${l.n} · ${Math.max(1, Math.round(l.s / 60))} mnt</span></div>`).join("")}` : ""}
  <div style="margin-top:14px">${CONFIRM === id ? `<small>Hapus semua data ${esc(k.name)}? Ini tidak bisa dibatalkan.</small><br><button class="d" data-act="delKid" data-id="${id}">Ya, hapus</button><button class="g" data-act="delNo">Batal</button>` : `<button class="d" data-act="delAsk" data-id="${id}">Hapus data anak</button>`}</div></div>`;
}

// ---------- riwayat soal yang pernah salah (dashboard orang tua) ----------
// "Pernah salah" = pernah dijawab salah minimal sekali (s > 0), termasuk yang sekarang sudah benar.
// Tanggal salah terakhir (w) baru dicatat sejak versi 20261219b; data lama tidak punya tanggal.
let RWK = null, RWN = 20, RWF = { k: "", t: "", u: "banyak" }, RWO = new Set();
const pernahSalah = q => Object.keys(q || {}).filter(i => q[i] && q[i].s > 0);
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
A.rwBuka = d => { if (!PARENT || !KIDS[d.id]) return; RWK = d.id; RWN = 20; RWO = new Set(); scr = "riwayat"; render(true); window.scrollTo(0, 0); };
A.rwTutup = () => { RWK = null; scr = "dash"; render(true); };
A.rwLagi = () => { RWN += 20; render(true); };
document.addEventListener("change", e => {
  const t = e.target; if (!t || scr !== "riwayat") return;
  const f = { rwk: "k", rwt: "t", rwu: "u" }[t.id]; if (!f) return;
  RWF[f] = t.value; RWN = 20; render(true);
});
// Pembahasan yang sedang dibuka tetap terbuka saat data diperbarui otomatis.
document.addEventListener("toggle", e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.rw) return;
  if (t.open) RWO.add(t.dataset.rw); else RWO.delete(t.dataset.rw);
}, true);
function vRiwayat() {
  const k = RWK && KIDS[RWK];
  if (!PARENT || !k) { RWK = null; scr = PARENT ? "dash" : (CUR ? "home" : "pilih"); return render(true); }
  const q = k.q || {}, ids = pernahSalah(q);
  const ada = ids.filter(i => QB[i]), hilang = ids.length - ada.length;
  const nBenar = ada.filter(i => sdhBenar(q[i])).length, nSalah = ada.length - nBenar;
  const tops = [...new Set(ada.map(i => QB[i].t))].sort();
  if (RWF.t && !tops.includes(RWF.t)) RWF.t = "";
  let list = ada.filter(i => (!RWF.t || QB[i].t === RWF.t) && (!RWF.k || (RWF.k === "benar") === sdhBenar(q[i])));
  const byBanyak = (a, b) => q[b].s - q[a].s || (q[b].w || 0) - (q[a].w || 0) || +a - +b;
  list.sort(RWF.u === "baru" ? (a, b) => (q[b].w || 0) - (q[a].w || 0) || byBanyak(a, b) : RWF.u === "topik" ? (a, b) => String(QB[a].t).localeCompare(String(QB[b].t)) || byBanyak(a, b) : byBanyak);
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
  <label class="field"><b>Topik</b><select id="rwt">${opt("", "Semua topik", RWF.t)}${tops.map(t => opt(t, t, RWF.t)).join("")}</select></label>
  <label class="field"><b>Urutkan</b><select id="rwu">${opt("banyak", "Paling sering salah", RWF.u)}${opt("baru", "Terakhir salah", RWF.u)}${opt("topik", "Topik", RWF.u)}</select></label></div>` : ""}
  <p class="mut"><small>Tanggal salah terakhir baru dicatat mulai versi 20261219b, dan jawaban yang dipilih anak baru dicatat mulai versi 20261220a (maksimal 3 jawaban salah terakhir per soal). Kesalahan sebelum itu tampil tanpa tanggal atau tanpa jawaban anak.${hilang ? " " + hilang + " soal tidak ditampilkan karena file soalnya sudah dihapus." : ""}</small></p>
  ${!ada.length ? `<div class="card"><p class="mut">Belum ada soal yang pernah dijawab salah.</p></div>` : !list.length ? `<div class="card"><p class="mut">Tidak ada soal untuk pilihan ini.</p></div>` : list.slice(0, RWN).map(item).join("")}
  ${list.length > RWN ? `<p class="mut"><small>Menampilkan ${RWN} dari ${list.length} soal.</small></p><button class="g" data-act="rwLagi">Tampilkan 20 lagi</button>` : ""}
  <p><button class="g" data-act="rwTutup">Kembali ke dashboard</button></p>`;
}

// ---------- offline dan pembaruan ----------
// Bar kecil di atas halaman: status offline, atau tawaran memuat versi baru (tidak saat sedang mengerjakan soal).
function net() {
  const e = $id("net"); if (!e) return;
  let h = "";
  if (UPD && !Z) h = `Versi baru aplikasi sudah siap. <button class="g" data-act="muatUlang">Muat ulang</button>`;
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
