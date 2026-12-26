import { NAMA, AYAT, TAJ } from "./data.js?v=20261226a";
import { JADWAL, MATERI } from "./jadwal.js?v=20261226a";

// ---------- dasar ----------
const $ = document.getElementById("app");
const AUD = document.getElementById("aud");
const SURAT = Object.keys(AYAT).map(Number).sort((a, b) => a - b);
const BAS = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const nm = s => NAMA[s][0];
const pad3 = n => String(n).padStart(3, "0");
const hari = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const tglTeks = iso => { const [y, m, d] = iso.split("-").map(Number); const t = new Date(y, m - 1, d); return `${HARI[t.getDay()]}, ${d} ${BULAN[m - 1]} ${y}`; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const words = t => t.split(" ").filter(w => w && !/^[\u06D6-\u06ED]+$/.test(w));

const ATURAN = {
  ghunnah: "Ghunnah musyaddadah", idghaam_ghunnah: "Idgham bighunnah", idghaam_no_ghunnah: "Idgham bilaghunnah",
  ikhfa: "Ikhfa haqiqi", iqlab: "Iqlab", ikhfa_shafawi: "Ikhfa syafawi", idghaam_shafawi: "Idgham mimi",
  idghaam_mutajanisayn: "Idgham mutajanisain", idghaam_mutaqaribayn: "Idgham mutaqaribain",
  madd_2: "Mad thabi'i", madd_246: "Mad 'aridh lissukun", madd_muttasil: "Mad wajib muttashil",
  madd_munfasil: "Mad jaiz munfashil", madd_6: "Mad lazim", qalqalah: "Qalqalah", lam_shamsiyyah: "Alif lam syamsiyah",
  hamzat_wasl: "Hamzah washal", silent: "Huruf tidak dibaca",
};
const KUIS_ATURAN = Object.keys(ATURAN).filter(r => !["hamzat_wasl", "silent", "idghaam_mutajanisayn", "idghaam_mutaqaribayn"].includes(r));
const QARI = { Husary_128kbps: "Al-Husary", Husary_Muallim_128kbps: "Al-Husary (mode guru, sangat pelan)", Alafasy_128kbps: "Mishary Alafasy" };
const audioUrl = (s, a) => `https://everyayah.com/data/${S.qari || "Husary_128kbps"}/${pad3(s)}${pad3(a)}.mp3`;

// ---------- penyimpanan ----------
const KEY = "mq.v1";
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
S.marks ||= {}; S.grade ||= {}; S.quiz ||= []; S.days ||= {}; S.tests ||= [];
const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Penyimpanan penuh atau diblokir"); } };
const hariIni = () => (S.days[hari()] ||= { steps: {} });
const tandaiLangkah = k => { const d = hariIni(); if (!d.steps[k]) { d.steps[k] = Date.now(); simpan(); } };

// Rekaman disimpan di IndexedDB (hanya di perangkat ini).
const idb = new Promise(res => {
  try {
    const r = indexedDB.open("mq-rekaman", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("rec");
    r.onsuccess = () => res(r.result); r.onerror = () => res(null);
  } catch (e) { res(null); }
});
async function recPut(k, v) { const db = await idb; if (!db) throw new Error("IndexedDB tidak tersedia"); return new Promise((ok, no) => { const t = db.transaction("rec", "readwrite"); t.objectStore("rec").put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
async function recGet(k) { const db = await idb; if (!db) return null; return new Promise(ok => { const q = db.transaction("rec").objectStore("rec").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); }
async function recKeys() { const db = await idb; if (!db) return []; return new Promise(ok => { const q = db.transaction("rec").objectStore("rec").getAllKeys(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ok([]); }); }

// ---------- status hafalan ----------
function statusSurat(s) {
  const g = S.grade[s];
  const n = AYAT[s].length;
  let l = 0, t = 0, b = 0;
  for (let a = 1; a <= n; a++) { const m = S.marks[`${s}:${a}`]; if (!m) continue; if (m.m === "l") l++; else if (m.m === "t") t++; else b++; }
  let st = "";
  if (b) st = "b"; else if (t) st = "t"; else if (l === n) st = "l";
  if (g && g.g && (!g.d || g.d >= (lastMarkDate(s) || ""))) st = g.g;
  return { st, l, t, b, n, g };
}
function lastMarkDate(s) { let d = ""; for (let a = 1; a <= AYAT[s].length; a++) { const m = S.marks[`${s}:${a}`]; if (m && m.d > d) d = m.d; } return d; }
const ayatLemah = () => Object.entries(S.marks).filter(([, v]) => v.m !== "l").map(([k]) => k.split(":").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);

// ---------- pemutar audio ----------
const P = { q: [], i: 0, rep: 1, k: 0, on: false, s: 0 };
function putar(list, opsi = {}) {
  P.q = list; P.i = 0; P.k = 0; P.rep = opsi.rep || S.rep || 1; P.on = true; P.s = opsi.s || 0;
  AUD.playbackRate = S.speed || 1;
  mainkan();
}
function mainkan() {
  if (!P.on || P.i >= P.q.length) { P.on = false; sorot(null); render(); return; }
  const [s, a] = P.q[P.i];
  AUD.src = audioUrl(s, a); AUD.playbackRate = S.speed || 1;
  AUD.play().catch(() => { P.on = false; toast("Audio tidak bisa diputar. Periksa internet."); render(); });
  sorot(s === 1 ? null : `${s}:${a}`);
  render();
}
AUD.addEventListener("ended", () => { if (!P.on) return; P.k++; if (P.k < P.rep) { AUD.currentTime = 0; AUD.play(); return; } P.k = 0; P.i++; mainkan(); });
AUD.addEventListener("error", () => { if (P.on) { P.on = false; toast("Audio gagal dimuat. Periksa internet."); render(); } });
function berhenti() { P.on = false; AUD.pause(); sorot(null); render(); }
function sorot(k) {
  document.querySelectorAll(".ayah.now").forEach(e => e.classList.remove("now"));
  if (!k) return;
  const el = document.querySelector(`[data-key="${k}"]`);
  if (el) { el.classList.add("now"); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
}

// ---------- tampilan teks ----------
function teksTajwid(s, a, mark) {
  const t = AYAT[s][a - 1], sp = TAJ[s][a - 1];
  if (!sp) return esc(t);
  const list = mark ? [mark] : sp.filter(x => S.warna !== false);
  let out = "", pos = 0;
  for (const [st, en, r] of list.slice().sort((x, y) => x[0] - y[0])) {
    if (st < pos) continue;
    out += esc(t.slice(pos, st)) + `<span class="${mark ? "mark" : "tj tj-" + r}">${esc(t.slice(st, en))}</span>`; pos = en;
  }
  return out + esc(t.slice(pos));
}
const nomor = a => `<span class="num">${a}</span>`;

// ---------- state layar ----------
let V = { scr: S.name ? "home" : "nama" };
let Q = null; // kuis berjalan
let REC = null; // perekaman berjalan
let SIM = null; // simulasi
let TES = null; // tes ala penguji (orang tua)
let toastT;
function toast(m) { clearTimeout(toastT); document.querySelector(".toast")?.remove(); const d = document.createElement("div"); d.className = "toast"; d.textContent = m; document.body.appendChild(d); toastT = setTimeout(() => d.remove(), 2600); }
const go = (scr, extra = {}) => { if (P.on && scr !== V.scr) berhenti(); V = { scr, ...extra }; render(); window.scrollTo(0, 0); };

function jadwalHari(d = hari()) {
  const j = JADWAL[d];
  if (j) return j;
  if (d < "2026-12-26") return JADWAL["2026-12-26"];
  return null;
}

// ---------- layar ----------
function vNama() {
  return `<h1>Assalamu'alaikum!</h1><div class="card"><p>Siapa nama panggilanmu?</p>
  <input id="nm" maxlength="20" placeholder="nama panggilan" style="width:100%"><br>
  <button data-act="simpanNama">Mulai</button></div>
  <p class="mut"><small>Kemajuan latihan disimpan di perangkat ini.</small></p>`;
}

function vHome() {
  const d = hari(), j = jadwalHari(d), dd = S.days[d]?.steps || {};
  const stp = (k, ikon, judul, act, ket) => `<button class="${dd[k] ? "ok" : "w"}" style="width:100%;text-align:left" data-act="${act}">${dd[k] ? "✅" : ikon} ${judul}${ket ? `<br><small class="mut" style="font-weight:400">${ket}</small>` : ""}</button>`;
  let isi = "";
  if (j && j.s.length) {
    const sur = j.s.map(nm).join(", "), n = j.s.reduce((x, s) => x + AYAT[s].length, 0);
    const m = j.t ? MATERI[j.t] : null;
    isi = `<div class="card"><h2>Tugas hari ini</h2><p><b>${esc(sur)}</b> <span class="mut">(${n} ayat)</span>${m ? `<br>Tajwid: <b>${esc(m.j)}</b>` : ""}</p>
      ${stp("dengar", "🎧", "1. Dengarkan", "hDengar", "Ikuti bacaan qari ayat per ayat")}
      ${stp("murojaah", "🙈", "2. Murojaah tutup ayat", "hMurojaah", "Baca dari ingatan, lalu intip dan tandai")}
      ${stp("kuis", "🧩", "3. Kuis sambung ayat", "hKuis", "10 soal")}
      ${m ? stp("tajwid", "🎨", "4. Tajwid hari ini", "hTajwid", esc(m.j)) : ""}
      ${stp("rekam", "🎙️", `${m ? 5 : 4}. Rekam setoran`, "hRekam", "Rekam bacaanmu untuk didengar Ayah atau Bunda")}
      ${Object.keys(dd).length >= 4 ? `<p class="ok-t"><b>MasyaAllah, latihan hari ini hampir atau sudah lengkap!</b></p>` : ""}</div>`;
  } else if (j && j.sim) {
    isi = `<div class="card"><h2>Hari ini</h2><p>${esc(j.ket)}</p><button data-act="goSim">🎯 Mulai simulasi ujian</button> <button class="g" data-act="goLemah">Ulang ayat bertanda</button></div>`;
  } else if (j) {
    isi = `<div class="card"><h2>Hari ini</h2><p>${esc(j.ket)}</p><button class="g" data-act="goLemah">Ulang ayat bertanda</button></div>`;
  } else {
    isi = `<div class="card"><h2>Latihan bebas</h2><p>Tidak ada jatah khusus hari ini. Pilih surat di Peta juz 30, atau ulang ayat yang masih bertanda.</p><button data-act="goPeta">Buka peta</button> <button class="g" data-act="goLemah">Ulang ayat bertanda</button></div>`;
  }
  const lemah = ayatLemah().length;
  return `<div class="top"><h1>Hai, ${esc(S.name)} 🌙</h1><span class="badge">🔥 ${streak()} hari</span></div>
  <p class="mut">${tglTeks(d)}${hitungMundur(d)}</p>${isi}
  <div class="card"><div class="row"><button class="g" data-act="goSim">🎯 Simulasi ujian</button><button class="g" data-act="goLemah">📌 Ayat bertanda (${lemah})</button><button class="g" data-act="goKuisBebas">🧩 Kuis juz 30</button></div></div>`;
}
function hitungMundur(d) {
  const sel = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const p = sel(d, "2027-01-11"), m = sel(d, "2027-01-27");
  if (p > 0) return ` · Pra Munaqosyah ${p} hari lagi`;
  if (m > 0) return ` · Munaqosyah ${m} hari lagi`;
  return "";
}
function streak() {
  let n = 0; const t = new Date();
  if (!Object.keys(S.days[hari(t)]?.steps || {}).length) t.setDate(t.getDate() - 1);
  while (Object.keys(S.days[hari(t)]?.steps || {}).length) { n++; t.setDate(t.getDate() - 1); }
  return n;
}

function pemutarBar(list) {
  return `<div class="card row" style="position:sticky;top:0;z-index:3">
  ${P.on ? `<button class="ba" data-act="stop">⏹ Berhenti</button>` : `<button data-act="playList">▶️ Putar</button>`}
  <select data-chg="rep"><option value="1"${(S.rep || 1) == 1 ? " selected" : ""}>Ulang 1x</option><option value="3"${S.rep == 3 ? " selected" : ""}>Ulang 3x</option><option value="5"${S.rep == 5 ? " selected" : ""}>Ulang 5x</option></select>
  <select data-chg="speed"><option value="1"${(S.speed || 1) == 1 ? " selected" : ""}>Normal</option><option value="0.8"${S.speed == 0.8 ? " selected" : ""}>Pelan</option></select>
  ${P.on ? `<small class="mut">Ayat ${P.q[P.i]?.[1] ?? ""} ${P.rep > 1 ? `(${P.k + 1}/${P.rep})` : ""}</small>` : ""}</div>`;
}

// Dengar dan murojaah: daftar surat dari V.list
function vSurat() {
  const list = V.list, mode = V.mode, i = V.i || 0, s = list[i];
  const n = AYAT[s].length;
  const tabs = list.length > 1 ? `<div class="row">${list.map((x, k) => `<button class="sm ${k === i ? "" : "g"}" data-act="pilihIdx" data-i="${k}">${esc(nm(x))}</button>`).join("")}</div>` : "";
  let body = "";
  for (let a = 1; a <= n; a++) {
    const key = `${s}:${a}`, m = S.marks[key];
    if (mode === "dengar") {
      body += `<div class="ayah" data-key="${key}"><div class="ar">${teksTajwid(s, a)} ${nomor(a)}</div>
      <button class="sm g" data-act="play1" data-s="${s}" data-a="${a}">🔊</button></div>`;
    } else {
      const buka = V.buka?.[key];
      const w = words(AYAT[s][a - 1]);
      const tampil = buka ? teksTajwid(s, a) : V.hint ? `${esc(w[0])} <span class="hide">${esc(w.slice(1).join(" "))}</span>` : `<span class="hide">${esc(AYAT[s][a - 1])}</span>`;
      body += `<div class="ayah" data-key="${key}"><div class="ar">${tampil} ${nomor(a)}</div>
      <div class="row"><button class="sm g" data-act="intip" data-k="${key}">${buka ? "🙈 Tutup" : "👀 Intip"}</button><button class="sm g" data-act="play1" data-s="${s}" data-a="${a}">🔊</button>
      <button class="sm ${m?.m === "l" ? "ok" : "w"}" data-act="tanda" data-k="${key}" data-m="l">Lancar</button><button class="sm ${m?.m === "t" ? "wa" : "w"}" data-act="tanda" data-k="${key}" data-m="t">Tersendat</button><button class="sm ${m?.m === "b" ? "ba" : "w"}" data-act="tanda" data-k="${key}" data-m="b">Lupa</button></div></div>`;
    }
  }
  const st = statusSurat(s);
  return `<div class="top"><button class="g sm" data-act="home">← Kembali</button><span class="badge">${mode === "dengar" ? "🎧 Dengar" : "🙈 Murojaah"}</span></div>
  ${tabs}<h2>${esc(nm(s))} <span class="ar" style="font-size:1.3rem">${NAMA[s][1]}</span></h2>
  ${mode === "murojaah" ? `<p class="mut"><small>Baca satu ayat dari ingatan dengan suara keras, lalu tekan Intip untuk mengecek, dan tandai. Ditandai: ${st.l} lancar, ${st.t} tersendat, ${st.b} lupa dari ${n} ayat.</small></p>
  <div class="row"><label><input type="checkbox" data-chg="hint"${V.hint ? " checked" : ""}> Tampilkan kata pertama</label> <button class="sm g" data-act="bukaSemua">Buka semua</button> <button class="sm g" data-act="tutupSemua">Tutup semua</button></div>` : ""}
  ${pemutarBar()}
  <div class="card"><div class="bas">${BAS}</div>${body}</div>
  ${i < list.length - 1 ? `<button data-act="pilihIdx" data-i="${i + 1}">Surat berikutnya: ${esc(nm(list[i + 1]))} →</button>` : `<button data-act="selesaiSurat">✅ Selesai</button>`}`;
}

// ---------- kuis ----------
function buatSoal(jenis, ss) {
  const pool = ss.flatMap(s => AYAT[s].map((_, i) => [s, i + 1]));
  if (jenis === "sambung") {
    const c = pool.filter(([s, a]) => a < AYAT[s].length);
    const [s, a] = pick(c);
    const benar = AYAT[s][a];
    let lain = AYAT[s].filter((t, i) => i !== a && i !== a - 1 && t !== benar);
    if (lain.length < 3) lain = lain.concat(shuffle(SURAT.filter(x => x !== s)).slice(0, 3).map(x => pick(AYAT[x])));
    const opsi = shuffle([benar, ...shuffle([...new Set(lain)]).slice(0, 3)]);
    return { jenis, tanya: "Ayat sesudahnya adalah…", ar: AYAT[s][a - 1], ref: `${nm(s)} ayat ${a}`, opsi, ok: opsi.indexOf(benar), arOpsi: true, play: [s, a + 1] };
  }
  if (jenis === "lengkapi") {
    const c = pool.filter(([s, a]) => words(AYAT[s][a - 1]).length >= 3);
    const [s, a] = pick(c);
    const w = words(AYAT[s][a - 1]), benar = w[w.length - 1];
    const akhir = list => [...new Set(list.map(([x, y]) => { const q = words(AYAT[x][y - 1]); return q[q.length - 1]; }).filter(x => x !== benar))];
    let lain = shuffle(akhir(pool)).slice(0, 3);
    if (lain.length < 3) lain = [...new Set(lain.concat(shuffle(akhir(SURAT.flatMap(x => AYAT[x].map((_, i) => [x, i + 1]))))))].slice(0, 3);
    const opsi = shuffle([benar, ...lain]);
    return { jenis, tanya: "Lengkapi akhir ayat ini", ar: w.slice(0, -1).join(" ") + " …", ref: `${nm(s)} ayat ${a}`, opsi, ok: opsi.indexOf(benar), arOpsi: true, play: [s, a] };
  }
  if (jenis === "surat") {
    const [s, a] = pick(pool.filter(([, a]) => a > 1));
    const near = SURAT.filter(x => x !== s).sort((x, y) => Math.abs(x - s) - Math.abs(y - s)).slice(0, 6);
    const opsi = shuffle([s, ...shuffle(near).slice(0, 3)]);
    return { jenis, tanya: "Ayat ini dari surat apa?", ar: AYAT[s][a - 1], opsi: opsi.map(nm), ok: opsi.indexOf(s), play: [s, a] };
  }
  if (jenis === "urutan") {
    const sesudah = Math.random() < 0.6, cand = ss.filter(s => sesudah ? s < 114 : s > 78);
    const s = pick(cand.length ? cand : SURAT.slice(1, -1)), benar = sesudah ? s + 1 : s - 1;
    const opsi = shuffle([benar, ...shuffle(SURAT.filter(x => x !== benar && x !== s && Math.abs(x - s) <= 5)).slice(0, 3)]);
    return { jenis, tanya: `Surat ${sesudah ? "sesudah" : "sebelum"} ${nm(s)} adalah…`, opsi: opsi.map(nm), ok: opsi.indexOf(benar) };
  }
  if (jenis === "tajwid") {
    const fokus = FOKUS && FOKUS.length ? FOKUS : KUIS_ATURAN;
    let c = [];
    for (const s of ss) TAJ[s].forEach((sp, i) => sp && sp.forEach(x => { if (fokus.includes(x[2])) c.push([s, i + 1, x]); }));
    if (!c.length) for (const s of ss) TAJ[s].forEach((sp, i) => sp && sp.forEach(x => { if (KUIS_ATURAN.includes(x[2])) c.push([s, i + 1, x]); }));
    if (!c.length) return buatSoal("sambung", ss);
    const [s, a, sp] = pick(c), benar = sp[2];
    const keluarga = r => r.startsWith("madd") ? "m" : r.startsWith("idghaam") || ["ikhfa", "iqlab", "ghunnah", "ikhfa_shafawi"].includes(r) ? "n" : "x";
    const mirip = shuffle(KUIS_ATURAN.filter(r => r !== benar && keluarga(r) === keluarga(benar)));
    const lain = mirip.concat(shuffle(KUIS_ATURAN.filter(r => r !== benar && !mirip.includes(r)))).slice(0, 3);
    const opsi = shuffle([benar, ...lain]);
    return { jenis, tanya: "Hukum tajwid pada bagian yang diberi warna kuning adalah…", arHtml: teksTajwid(s, a, sp), ref: `${nm(s)} ayat ${a}`, opsi: opsi.map(r => ATURAN[r]), ok: opsi.indexOf(benar), play: [s, a] };
  }
}
let FOKUS = [];
function mulaiKuis(judul, jenisList, ss, n = 10, langkah = "kuis", fokus = []) {
  FOKUS = fokus;
  const soal = [];
  for (let i = 0; i < n; i++) soal.push(buatSoal(jenisList[i % jenisList.length], ss));
  Q = { judul, soal: shuffle(soal), i: 0, benar: 0, jawab: null, ss, langkah, jenis: jenisList.join(","), fokus };
  go("kuis");
}
function vKuis() {
  if (!Q) return vHome();
  if (Q.i >= Q.soal.length) {
    const pct = Math.round(Q.benar / Q.soal.length * 100);
    return `<h1>${esc(Q.judul)}</h1><div class="card" style="text-align:center"><div class="big">${Q.benar} / ${Q.soal.length}</div>
    <p>${pct >= 90 ? "MasyaAllah, luar biasa! ⭐⭐⭐" : pct >= 70 ? "Bagus! Sedikit lagi. ⭐⭐" : "Tidak apa-apa, ulangi lagi ya. ⭐"}</p>
    <button data-act="ulangKuis">Coba lagi</button> <button class="g" data-act="home">Selesai</button></div>`;
  }
  const q = Q.soal[Q.i], j = Q.jawab;
  const ops = q.opsi.map((o, k) => {
    let c = "opt" + (q.arOpsi ? " ar" : " ltr");
    if (j !== null) { if (k === q.ok) c += " right"; else if (k === j) c += " wrong"; }
    return `<button class="${c}" data-act="jawab" data-k="${k}"${j !== null ? " disabled" : ""} style="${q.arOpsi ? "font-size:1.35rem;line-height:2" : ""}">${esc(o)}</button>`;
  }).join("");
  return `<div class="top"><button class="g sm" data-act="home">← Keluar</button><span class="badge">${Q.i + 1} / ${Q.soal.length} · ✅ ${Q.benar}</span></div>
  <div class="bar"><i style="width:${Q.i / Q.soal.length * 100}%"></i></div>
  <div class="card"><p><b>${esc(q.tanya)}</b></p>${q.ar ? `<div class="ar">${esc(q.ar)}</div>` : ""}${q.arHtml ? `<div class="ar">${q.arHtml}</div>` : ""}${q.ref && (j !== null || q.jenis === "tajwid") ? `<p class="mut"><small>${esc(q.ref)}</small></p>` : ""}</div>
  ${ops}
  ${j !== null ? `<div class="row">${q.play ? `<button class="g" data-act="play1" data-s="${q.play[0]}" data-a="${q.play[1]}">🔊 Dengar</button>` : ""}<button data-act="lanjut">Lanjut →</button></div>` : ""}`;
}

// ---------- tajwid ----------
function vTajwid() {
  const m = MATERI[V.t] || MATERI.campur, ss = V.ss;
  const s = ss[V.i || 0];
  const ada = new Set(); TAJ[s].forEach(sp => sp && sp.forEach(x => ada.add(x[2])));
  const legend = [...ada].filter(r => r !== "silent").map(r => `<span class="tj-${r}">■ ${esc(ATURAN[r])}</span>`).join("");
  let body = "";
  AYAT[s].forEach((t, i) => { body += `<div class="ayah" data-key="${s}:${i + 1}"><div class="ar">${teksTajwid(s, i + 1)} ${nomor(i + 1)}</div>${TAJ[s][i] ? "" : `<small class="mut">Ayat ini belum diberi warna.</small>`}</div>`; });
  return `<div class="top"><button class="g sm" data-act="home">← Kembali</button><span class="badge">🎨 Tajwid</span></div>
  <div class="card"><h2>${esc(m.j)}</h2><p>${esc(m.k)}</p><p><b>Contoh:</b> <span style="font-family:var(--ar);font-size:1.2rem">${esc(m.c)}</span></p>
  <button data-act="kuisTajwid">🧩 Kuis tajwid (8 soal)</button></div>
  ${ss.length > 1 ? `<div class="row">${ss.map((x, k) => `<button class="sm ${k === (V.i || 0) ? "" : "g"}" data-act="tjIdx" data-i="${k}">${esc(nm(x))}</button>`).join("")}</div>` : ""}
  <div class="card"><h3>${esc(nm(s))} berwarna tajwid</h3><div class="legend">${legend}</div><div class="bas">${BAS}</div>${body}</div>
  <p class="mut"><small>Warna dibuat otomatis dari data quran-tajweed, jadi bisa ada yang kurang tepat. Bila ragu, ikuti mushaf dan guru.</small></p>`;
}

// ---------- rekam ----------
function vRekam() {
  const ss = V.ss;
  return `<div class="top"><button class="g sm" data-act="home">← Kembali</button><span class="badge">🎙️ Rekam setoran</span></div>
  <div class="card"><p>Pilih surat, tekan <b>Mulai rekam</b>, baca dari ingatan dengan pelan dan tartil, lalu tekan <b>Selesai</b>. Ayah atau Bunda bisa mendengarkannya di menu Orang tua.</p></div>
  ${ss.map(s => `<div class="card"><h3>${esc(nm(s))}</h3><div class="row" id="rk-${s}">
    ${REC && REC.s === s ? `<button class="rec" data-act="recStop">⏹ Selesai (${REC.detik || 0} dtk)</button>` : `<button data-act="recStart" data-s="${s}"${REC ? " disabled" : ""}>🎙️ Mulai rekam</button>`}
    <span data-recplay="${s}"></span></div></div>`).join("")}`;
}
async function isiPutarRekaman() {
  for (const el of document.querySelectorAll("[data-recplay]")) {
    const s = el.dataset.recplay, r = await recGet(String(s));
    if (r && r.blob) { const u = URL.createObjectURL(r.blob); el.innerHTML = `<audio controls src="${u}" style="max-width:100%"></audio><br><small class="mut">Direkam ${esc(tglTeks(r.d))}</small>`; }
  }
}
async function recStart(s) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { toast("Perangkat ini tidak bisa merekam."); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream), parts = [];
    mr.ondataavailable = e => e.data.size && parts.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(parts, { type: mr.mimeType || "audio/webm" });
      try { await recPut(String(s), { blob, d: hari(), t: Date.now() }); tandaiLangkah("rekam"); toast("Rekaman tersimpan"); } catch (e) { toast("Rekaman gagal disimpan"); }
      REC = null; render();
    };
    REC = { s, mr, t0: Date.now(), detik: 0 };
    REC.iv = setInterval(() => { if (!REC) return; REC.detik = Math.round((Date.now() - REC.t0) / 1000); const b = document.querySelector('[data-act="recStop"]'); if (b) b.textContent = `⏹ Selesai (${REC.detik} dtk)`; }, 1000);
    mr.start(); render();
  } catch (e) { toast("Izin mikrofon ditolak"); }
}
function recStop() { if (!REC) return; clearInterval(REC.iv); REC.mr.stop(); }

// ---------- peta ----------
function vPeta() {
  const tiles = SURAT.map(s => { const st = statusSurat(s); return `<button class="tile ${st.st ? "st-" + st.st : ""}" data-act="petaSurat" data-s="${s}"><span class="a">${NAMA[s][1]}</span>${esc(nm(s))}<br><small>${s} · ${st.n} ayat</small></button>`; }).join("");
  const c = { l: 0, t: 0, b: 0, "": 0 }; SURAT.forEach(s => c[statusSurat(s).st]++);
  return `<h1>Peta juz 30</h1><p class="mut"><small><span class="tile st-l" style="display:inline;padding:1px 6px">hijau</span> kuat · <span class="tile st-t" style="display:inline;padding:1px 6px">kuning</span> masih tersendat · <span class="tile st-b" style="display:inline;padding:1px 6px">merah</span> ada yang lupa · abu-abu belum dicek</small></p>
  <p>✅ ${c.l} kuat · 🟡 ${c.t} tersendat · 🔴 ${c.b} lupa · ⚪ ${c[""]} belum dicek</p><div class="grid">${tiles}</div>
  ${V.s ? petaAksi(V.s) : ""}`;
}
function petaAksi(s) {
  return `<div class="card" id="aksi"><h2>${esc(nm(s))}</h2><div class="row">
  <button data-act="bukaSurat" data-s="${s}" data-m="dengar">🎧 Dengar</button><button data-act="bukaSurat" data-s="${s}" data-m="murojaah">🙈 Murojaah</button>
  <button class="g" data-act="kuisSurat" data-s="${s}">🧩 Kuis</button><button class="g" data-act="tajwidSurat" data-s="${s}">🎨 Tajwid</button><button class="g" data-act="rekamSurat" data-s="${s}">🎙️ Rekam</button></div></div>`;
}

// ---------- ayat bertanda ----------
function vLemah() {
  const L = ayatLemah();
  return `<div class="top"><button class="g sm" data-act="home">← Kembali</button><span class="badge">📌 Ayat bertanda</span></div>
  <div class="card"><p>Ayat yang ditandai tersendat atau lupa. Baca masing-masing 3 kali, lalu tandai lagi.</p>
  ${L.length ? `<button data-act="playLemah">▶️ Putar semua (ulang 3x)</button>` : `<p class="ok-t"><b>Tidak ada ayat bertanda. Alhamdulillah!</b></p>`}</div>
  ${L.map(([s, a]) => { const k = `${s}:${a}`, m = S.marks[k]; return `<div class="card ayah" data-key="${k}"><small class="mut">${esc(nm(s))} ayat ${a} · ${m.m === "t" ? "tersendat" : "lupa"}</small>
  <div class="ar">${teksTajwid(s, a)} ${nomor(a)}</div><div class="row"><button class="sm g" data-act="play1" data-s="${s}" data-a="${a}">🔊</button>
  <button class="sm ok" data-act="tanda" data-k="${k}" data-m="l">Sudah lancar</button><button class="sm ${m.m === "t" ? "wa" : "w"}" data-act="tanda" data-k="${k}" data-m="t">Tersendat</button><button class="sm ${m.m === "b" ? "ba" : "w"}" data-act="tanda" data-k="${k}" data-m="b">Lupa</button></div></div>`; }).join("")}`;
}

// ---------- simulasi ujian (anak sendiri) ----------
function buatSim() {
  const urut = shuffle(SURAT), langkah = [];
  // 1) dua ayat terakhir lalu surat acak, 2) sambung ayat, 3) tebak surat dan lanjutkan, 4) urutan surat
  for (let i = 0; i < 3; i++) { const s = urut[i]; langkah.push({ k: "akhir", s, a: AYAT[s].length - 1 }); }
  for (let i = 3; i < 6; i++) { const s = urut[i]; langkah.push({ k: "awal", s, a: 1 }); }
  for (let i = 6; i < 10; i++) { const s = urut[i], a = 1 + Math.floor(Math.random() * (AYAT[s].length - 1)); langkah.push({ k: "sambung", s, a }); }
  return { langkah: shuffle(langkah), i: 0, buka: false, hasil: [] };
}
function vSim() {
  if (!SIM) SIM = buatSim();
  if (SIM.i >= SIM.langkah.length) {
    const l = SIM.hasil.filter(x => x === "l").length;
    return `<h1>Hasil simulasi</h1><div class="card" style="text-align:center"><div class="big">${l} / ${SIM.hasil.length}</div><p>lancar tanpa diingatkan</p>
    <button data-act="simBaru">Simulasi lagi</button> <button class="g" data-act="home">Selesai</button></div>`;
  }
  const L = SIM.langkah[SIM.i], s = L.s, n = AYAT[s].length;
  let perintah, tampil = "";
  if (L.k === "akhir") { perintah = `Bacakan <b>dua ayat terakhir surat ${esc(nm(s))}</b> dari ingatan.`; if (SIM.buka) tampil = [n - 1, n].map(a => `<div class="ar">${esc(AYAT[s][a - 1])} ${nomor(a)}</div>`).join(""); }
  else if (L.k === "awal") { perintah = `Bacakan <b>surat ${esc(nm(s))} dari awal</b> sampai penguji berkata cukup (sekitar 5 ayat).`; if (SIM.buka) tampil = AYAT[s].slice(0, 5).map((t, i) => `<div class="ar">${esc(t)} ${nomor(i + 1)}</div>`).join(""); }
  else { perintah = `Dengarkan atau baca ayat ini, lalu <b>lanjutkan 3 ayat berikutnya</b> dari ingatan.`; tampil = `<div class="ar">${esc(AYAT[s][L.a - 1])} ${nomor(L.a)}</div>` + (SIM.buka ? AYAT[s].slice(L.a, L.a + 3).map((t, i) => `<div class="ar" style="background:#fff7df">${esc(t)} ${nomor(L.a + i + 1)}</div>`).join("") : ""); }
  return `<div class="top"><button class="g sm" data-act="home">← Keluar</button><span class="badge">🎯 ${SIM.i + 1} / ${SIM.langkah.length}</span></div>
  <div class="card"><p>${perintah}</p>${L.k === "sambung" ? `<button class="sm g" data-act="play1" data-s="${s}" data-a="${L.a}">🔊 Dengar ayatnya</button>` : ""}${tampil}
  ${SIM.buka ? `<p><b>Bagaimana bacaanmu tadi?</b></p><div class="row"><button class="ok" data-act="simNilai" data-m="l">Lancar</button><button class="wa" data-act="simNilai" data-m="t">Tersendat</button><button class="ba" data-act="simNilai" data-m="b">Lupa</button></div>`
      : `<p class="mut"><small>Baca dengan suara keras dulu, baru tekan Cek.</small></p><button data-act="simBuka">👀 Cek bacaanku</button>`}</div>`;
}

// ---------- orang tua ----------
function vOrtu() {
  const hariList = Object.keys(S.days).sort().reverse().slice(0, 10);
  const rows = SURAT.map(s => { const st = statusSurat(s), g = S.grade[s];
    return `<tr><td><b>${esc(nm(s))}</b><br><small class="mut">${st.l}✓ ${st.t}~ ${st.b}✗ / ${st.n}</small></td>
    <td><select data-chg="grade" data-s="${s}"><option value="">–</option><option value="l"${g?.g === "l" ? " selected" : ""}>Lancar</option><option value="t"${g?.g === "t" ? " selected" : ""}>Ragu</option><option value="b"${g?.g === "b" ? " selected" : ""}>Belum</option></select>
    <input data-chg="note" data-s="${s}" value="${esc(g?.n || "")}" placeholder="catatan" style="width:100%;margin-top:4px"></td>
    <td data-recplay="${s}"></td></tr>`; }).join("");
  const kuis = S.quiz.slice(-12).reverse().map(q => `<tr><td>${esc(q.d.slice(5))}</td><td>${esc(q.judul)}</td><td>${q.ok}/${q.n}</td></tr>`).join("");
  return `<h1>Orang tua</h1>
  <div class="card"><h2>Ringkasan</h2><p>Hari latihan berturut-turut: <b>${streak()}</b>. Ayat bertanda: <b>${ayatLemah().length}</b>.</p>
  <table><tr><th>Tanggal</th><th>Langkah selesai</th></tr>${hariList.map(d => `<tr><td>${esc(d.slice(5))}</td><td>${Object.keys(S.days[d].steps).map(k => ({ dengar: "dengar", murojaah: "murojaah", kuis: "kuis", tajwid: "tajwid", rekam: "rekam", sim: "simulasi" })[k] || k).join(", ") || "–"}</td></tr>`).join("") || `<tr><td colspan="2" class="mut">Belum ada latihan.</td></tr>`}</table></div>
  <div class="card"><h2>Tes ala penguji</h2><p class="mut"><small>Ayah atau Bunda memegang HP ini. Web memilih ayat acak, Anda bacakan, anak melanjutkan tanpa melihat.</small></p>
  ${vTes()}</div>
  <div class="card"><h2>Nilai setoran per surat</h2><p class="mut"><small>Nilai Anda mengalahkan tanda dari anak di Peta juz 30. Rekaman terbaru anak bisa diputar di kolom kanan.</small></p>
  <div style="overflow-x:auto"><table><tr><th>Surat</th><th>Nilai</th><th>Rekaman</th></tr>${rows}</table></div></div>
  <div class="card"><h2>Kuis terakhir</h2><table>${kuis || `<tr><td class="mut">Belum ada kuis.</td></tr>`}</table></div>
  <div class="card"><h2>Pengaturan</h2>
  <p>Suara qari: <select data-chg="qari">${Object.entries(QARI).map(([k, v]) => `<option value="${k}"${(S.qari || "Husary_128kbps") === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></p>
  <p><label><input type="checkbox" data-chg="warna"${S.warna !== false ? " checked" : ""}> Tampilkan warna tajwid saat membaca</label></p>
  <p>Nama anak: <input data-chg="nama" value="${esc(S.name)}" maxlength="20"></p>
  <button class="g" data-act="cadangan">💾 Unduh cadangan data</button>
  <label class="g" style="display:inline-block"><input type="file" accept=".json" data-chg="pulihkan" style="max-width:220px"> <small>Pulihkan cadangan</small></label></div>
  <p class="mut"><small>Teks Al-Qur'an: Tanzil Project (tanzil.net), melalui AlQuran Cloud, tidak diubah. Warna tajwid: data quran-tajweed oleh Collin Fair (CC BY 4.0). Audio: everyayah.com. Semua data latihan tersimpan di perangkat ini saja. Teks bisa dibuka tanpa internet, audio butuh internet.</small></p>`;
}
function vTes() {
  if (!TES) return `<button data-act="tesMulai">Mulai tes (10 ayat)</button>`;
  if (TES.i >= TES.n) { const l = TES.h.filter(x => x === "l").length; return `<p><b>Hasil: ${l} dari ${TES.n} lancar.</b> ${TES.h.filter(x => x !== "l").length ? "Ayat yang belum lancar sudah ditandai untuk diulang." : ""}</p><button data-act="tesMulai">Tes lagi</button>`; }
  const [s, a] = TES.q[TES.i];
  return `<p class="mut"><small>${TES.i + 1} / ${TES.n} · ${esc(nm(s))} ayat ${a}. Bacakan ayat ini, anak melanjutkan 2 sampai 3 ayat.</small></p>
  <div class="ar">${esc(AYAT[s][a - 1])} ${nomor(a)}</div>
  ${TES.lihat ? AYAT[s].slice(a, a + 3).map((t, i) => `<div class="ar" style="background:#fff7df">${esc(t)} ${nomor(a + i + 1)}</div>`).join("") : `<button class="sm g" data-act="tesLihat">Lihat lanjutannya</button>`}
  <div class="row"><button class="ok" data-act="tesNilai" data-m="l">Benar</button><button class="wa" data-act="tesNilai" data-m="t">Ragu</button><button class="ba" data-act="tesNilai" data-m="b">Salah</button></div>`;
}

// ---------- render ----------
function nav() {
  const b = (scr, ikon, t) => `<button class="${V.scr === scr ? "on" : ""}" data-act="nav" data-to="${scr}"><b>${ikon}</b>${t}</button>`;
  return `<div class="nav">${b("home", "🏠", "Hari ini")}${b("peta", "🗺️", "Peta juz 30")}${b("sim", "🎯", "Simulasi")}${b("ortu", "👨‍👩‍👧", "Orang tua")}</div>`;
}
function render() {
  const f = { nama: vNama, home: vHome, surat: vSurat, kuis: vKuis, tajwid: vTajwid, rekam: vRekam, peta: vPeta, lemah: vLemah, sim: vSim, ortu: vOrtu }[V.scr] || vHome;
  $.innerHTML = f() + (V.scr === "nama" ? "" : nav());
  if (V.scr === "rekam" || V.scr === "ortu") isiPutarRekaman();
  if (P.on && P.q[P.i]) sorot(`${P.q[P.i][0]}:${P.q[P.i][1]}`);
}

// ---------- aksi ----------
const listHariIni = () => { const j = jadwalHari(); return j && j.s.length ? j.s : [78]; };
const A = {
  simpanNama() { const v = document.getElementById("nm").value.trim(); if (!v) { toast("Isi nama dulu ya"); return; } S.name = v.slice(0, 20); simpan(); go("home"); },
  nav(e) { if (e.dataset.to === "sim") SIM = null; go(e.dataset.to); },
  home() { go("home"); },
  hDengar() { go("surat", { list: listHariIni(), mode: "dengar", i: 0 }); tandaiLangkah("dengar"); },
  hMurojaah() { go("surat", { list: listHariIni(), mode: "murojaah", i: 0, buka: {} }); },
  hKuis() { mulaiKuis("Kuis sambung ayat", ["sambung", "lengkapi", "surat", "sambung", "urutan"], listHariIni()); },
  hTajwid() { const j = jadwalHari(); go("tajwid", { t: j?.t || "campur", ss: listHariIni(), i: 0, aturan: MATERI[j?.t || "campur"].r }); tandaiLangkah("tajwid"); },
  hRekam() { go("rekam", { ss: listHariIni() }); },
  goSim() { SIM = null; go("sim"); },
  goPeta() { go("peta"); },
  goLemah() { go("lemah"); },
  goKuisBebas() { mulaiKuis("Kuis juz 30", ["sambung", "lengkapi", "surat", "urutan", "tajwid"], SURAT, 10, "kuis"); },
  pilihIdx(e) { if (P.on) berhenti(); V.i = +e.dataset.i; render(); window.scrollTo(0, 0); },
  selesaiSurat() { if (V.mode === "murojaah") tandaiLangkah("murojaah"); toast("Alhamdulillah, selesai!"); go("home"); },
  playList() { const s = V.list[V.i || 0]; putar([[1, 1], ...AYAT[s].map((_, i) => [s, i + 1])], { s }); },
  playLemah() { putar(ayatLemah(), { rep: 3 }); },
  stop() { berhenti(); },
  play1(e) { putar([[+e.dataset.s, +e.dataset.a]], { rep: 1 }); },
  intip(e) { V.buka ||= {}; V.buka[e.dataset.k] = !V.buka[e.dataset.k]; render(); },
  bukaSemua() { const s = V.list[V.i || 0]; V.buka = {}; AYAT[s].forEach((_, i) => V.buka[`${s}:${i + 1}`] = true); render(); },
  tutupSemua() { V.buka = {}; render(); },
  tanda(e) { S.marks[e.dataset.k] = { m: e.dataset.m, d: hari() }; simpan(); if (V.scr === "surat") { const [s] = e.dataset.k.split(":").map(Number); const st = statusSurat(s); if (st.l + st.t + st.b === st.n) tandaiLangkah("murojaah"); } render(); },
  jawab(e) { if (Q.jawab !== null) return; Q.jawab = +e.dataset.k; if (Q.jawab === Q.soal[Q.i].ok) Q.benar++; render(); },
  lanjut() { Q.i++; Q.jawab = null; if (Q.i >= Q.soal.length) { S.quiz.push({ d: hari(), judul: Q.judul, ok: Q.benar, n: Q.soal.length }); S.quiz = S.quiz.slice(-200); simpan(); if (Q.benar / Q.soal.length >= 0.5) tandaiLangkah(Q.langkah); } render(); window.scrollTo(0, 0); },
  ulangKuis() { mulaiKuis(Q.judul, Q.jenis.split(","), Q.ss, Q.soal.length, Q.langkah, Q.fokus); },
  kuisTajwid() { mulaiKuis("Kuis tajwid", ["tajwid"], V.ss, 8, "tajwid", V.aturan || []); },
  tjIdx(e) { V.i = +e.dataset.i; render(); },
  recStart(e) { recStart(+e.dataset.s); },
  recStop() { recStop(); },
  petaSurat(e) { V.s = +e.dataset.s; render(); document.getElementById("aksi")?.scrollIntoView({ behavior: "smooth" }); },
  bukaSurat(e) { go("surat", { list: [+e.dataset.s], mode: e.dataset.m, i: 0, buka: {} }); },
  kuisSurat(e) { const s = +e.dataset.s; mulaiKuis(`Kuis ${nm(s)}`, AYAT[s].length > 4 ? ["sambung", "lengkapi", "sambung", "tajwid"] : ["lengkapi", "surat", "urutan", "tajwid"], [s], 8, "kuis"); },
  tajwidSurat(e) { go("tajwid", { t: "campur", ss: [+e.dataset.s], i: 0, aturan: [] }); },
  rekamSurat(e) { go("rekam", { ss: [+e.dataset.s] }); },
  simBuka() { SIM.buka = true; render(); },
  simNilai(e) { const L = SIM.langkah[SIM.i], m = e.dataset.m; SIM.hasil.push(m);
    if (m !== "l") { const a0 = L.k === "akhir" ? L.a : L.k === "awal" ? 1 : L.a + 1; const k = `${L.s}:${a0}`; if (!S.marks[k] || S.marks[k].m === "l") S.marks[k] = { m, d: hari() }; }
    SIM.i++; SIM.buka = false; if (SIM.i >= SIM.langkah.length) tandaiLangkah("sim"); simpan(); render(); window.scrollTo(0, 0); },
  simBaru() { SIM = buatSim(); render(); },
  tesMulai() { const pool = SURAT.flatMap(s => AYAT[s].slice(0, -1).map((_, i) => [s, i + 1])); TES = { q: shuffle(pool).slice(0, 10), i: 0, n: 10, h: [], lihat: false }; render(); },
  tesLihat() { TES.lihat = true; render(); },
  tesNilai(e) { const [s, a] = TES.q[TES.i], m = e.dataset.m; TES.h.push(m); S.tests.push({ d: hari(), k: `${s}:${a}`, r: m }); if (m !== "l") S.marks[`${s}:${a + 1}`] = { m, d: hari() }; simpan(); TES.i++; TES.lihat = false; render(); },
  cadangan() { const b = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `munaqosyah-${hari()}.json`; a.click(); },
};
$.addEventListener("click", e => { const t = e.target.closest("[data-act]"); if (!t || t.disabled) return; const f = A[t.dataset.act]; if (f) f(t); });
$.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "nm") A.simpanNama(); });
$.addEventListener("change", async e => {
  const t = e.target, c = t.dataset.chg; if (!c) return;
  if (c === "rep") { S.rep = +t.value; P.rep = S.rep; }
  else if (c === "speed") { S.speed = +t.value; AUD.playbackRate = S.speed; }
  else if (c === "hint") { V.hint = t.checked; render(); return; }
  else if (c === "grade") { const s = t.dataset.s; if (t.value) S.grade[s] = { ...(S.grade[s] || {}), g: t.value, d: hari() }; else delete S.grade[s]; }
  else if (c === "note") { const s = t.dataset.s; S.grade[s] = { ...(S.grade[s] || {}), n: t.value.slice(0, 200) }; if (!S.grade[s].g) S.grade[s].g = ""; }
  else if (c === "qari") S.qari = t.value;
  else if (c === "warna") S.warna = t.checked;
  else if (c === "nama") { if (t.value.trim()) S.name = t.value.trim().slice(0, 20); }
  else if (c === "pulihkan") {
    const f = t.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d.marks || !d.days) throw 0; if (!confirm("Ganti data di perangkat ini dengan cadangan?")) return; S = d; S.marks ||= {}; S.grade ||= {}; S.quiz ||= []; S.days ||= {}; S.tests ||= []; simpan(); toast("Cadangan dipulihkan"); render(); } catch (err) { toast("Berkas cadangan tidak dikenali"); }
    return;
  }
  simpan();
});

render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* tetap jalan tanpa offline */ });
