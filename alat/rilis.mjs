// Menyiapkan rilis. README.md adalah satu-satunya sumber: versi teratas di "Riwayat versi" menjadi versi aplikasi.
//   node alat/rilis.mjs              mengisi nomor versi di semua file dan membuat js/tentang.js dari README.md
//   node alat/rilis.mjs --cek [ref]  hanya memeriksa. Dengan ref (mis. origin/main), aplikasi yang berubah harus punya versi baru
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const AKAR = new URL("../", import.meta.url);
const REPO = "https://github.com/mfarkhann/matematika-keluarga/blob/main/";
const APLIKASI = ["index.html", "style.css", "sw.js", "manifest.webmanifest", "js", "icons"];
const baca = f => readFileSync(new URL(f, AKAR), "utf8");
const gagal = t => { console.error("GAGAL: " + t); process.exit(1); };

// ---------- README -> HTML (hanya bentuk yang dipakai README ini) ----------
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const tautan = (url, teks) => `<a href="${/^https:/.test(url) ? url : REPO + url}" target="_blank" rel="noopener">${teks}</a>`;
// Kode, tautan, dan alamat dikerjakan sekali jalan supaya tidak saling mengubah.
const baris = s => esc(s)
  .replace(/`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(https:\/\/[^\s<*]+)/g, (_, kode, teks, url, polos) =>
    kode ? `<code>${kode}</code>` : url ? tautan(url, teks) : tautan(polos, polos))
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
function html(md) {
  let out = "", daftar = "", kode = null;
  const tutup = () => { if (daftar) { out += `</${daftar}>`; daftar = ""; } };
  for (const b of md.split("\n")) {
    if (b.startsWith("```")) { if (kode) { out += `<pre><code>${esc(kode.join("\n"))}</code></pre>`; kode = null; } else { tutup(); kode = []; } continue; }
    if (kode) { kode.push(b); continue; }
    const li = b.match(/^(-|\d+\.) (.+)$/);
    if (li) {
      const jenis = li[1] === "-" ? "ul" : "ol";
      if (daftar !== jenis) { tutup(); out += `<${jenis}>`; daftar = jenis; }
      out += `<li>${baris(li[2])}</li>`;
      continue;
    }
    if (!b.trim()) continue;
    if (/^(\s|[|>*+] |\|)/.test(b)) gagal(`README.md: bentuk ini belum didukung halaman Tentang: "${b}"`);
    tutup();
    const h = b.match(/^### (.+)$/);
    out += h ? `<h3>${baris(h[1])}</h3>` : `<p>${baris(b)}</p>`;
  }
  tutup();
  return out;
}

// ---------- membaca README ----------
const JUDUL = "Riwayat versi";
const pecah = (md, tanda) => md.split(new RegExp(`^${tanda} `, "m")).map(x => { const i = x.indexOf("\n"); return [x.slice(0, i).trim(), x.slice(i + 1)]; });
function riwayat(md) {
  const r = pecah(md, "##").find(b => b[0] === JUDUL);
  if (!r) return null;
  return pecah("\n" + r[1], "###").slice(1).map(([judul, isi]) => {
    const m = judul.match(/^(\d+\.\d+\.\d+) \((\d{1,2} [A-Z][a-z]+ \d{4})\)(?:: (.+))?$/);
    if (!m) gagal(`judul versi harus seperti "### 2.3.0 (30 Desember 2026): judul", bukan "### ${judul}"`);
    if (!/^- /m.test(isi)) gagal(`versi ${m[1]} belum punya catatan`);
    return { v: m[1], tgl: m[2], j: m[3] ? baris(m[3]) : "", html: html(isi) };
  });
}
const banding = (a, b) => { const x = a.split("."), y = b.split("."); for (let i = 0; i < 3; i++) if (+x[i] !== +y[i]) return x[i] - y[i]; return 0; };

const md = baca("README.md").replace(/\r/g, "");
const RIWAYAT = riwayat(md);
if (!RIWAYAT || !RIWAYAT.length) gagal(`README.md tidak punya bagian "${JUDUL}"`);
RIWAYAT.forEach((r, i) => { if (i && banding(RIWAYAT[i - 1].v, r.v) <= 0) gagal(`urutan versi salah: ${RIWAYAT[i - 1].v} harus lebih baru dari ${r.v}`); });
const VERSI = RIWAYAT[0].v;
const [awal, ...bagian] = pecah(md, "##");
const README = { pembuka: html(awal[1]), bagian: bagian.filter(b => b[0] !== JUDUL).map(([j, isi]) => ({ j: baris(j), html: html(isi) })) };

// ---------- isi file ----------
const ganti = (f, pola, isi) => { const s = baca(f); if (!s.match(pola)) gagal(`tempat nomor versi tidak ditemukan di ${f}`); return s.replace(pola, isi); };
const HASIL = {
  "index.html": ganti("index.html", /\?v=[\w.]+/g, "?v=" + VERSI),
  "js/app.js": ganti("js/app.js", /(from "\.\/[\w-]+\.js\?v=)[\w.]+/g, "$1" + VERSI),
  "sw.js": ganti("sw.js", /^const VERSI = "[\w.]+";/m, `const VERSI = "${VERSI}";`),
  "js/tentang.js": `// Dibuat otomatis dari README.md oleh alat/rilis.mjs. Jangan diubah langsung.
export const VERSI = ${JSON.stringify(VERSI)};
export const RIWAYAT = ${JSON.stringify(RIWAYAT, null, 1)};
export const README = ${JSON.stringify(README, null, 1)};
`
};
const beda = Object.keys(HASIL).filter(f => !existsSync(new URL(f, AKAR)) || baca(f) !== HASIL[f]);

if (!process.argv.includes("--cek")) {
  beda.forEach(f => writeFileSync(new URL(f, AKAR), HASIL[f]));
  console.log(`Versi ${VERSI}. ${beda.length ? "Diperbarui: " + beda.join(", ") : "Semua file sudah sesuai."}`);
} else {
  if (beda.length) gagal(`belum sesuai README.md (versi ${VERSI}): ${beda.join(", ")}. Jalankan: node alat/rilis.mjs`);
  const ref = process.argv[process.argv.indexOf("--cek") + 1];
  if (ref) {
    const git = (...a) => execFileSync("git", a, { cwd: AKAR, encoding: "utf8" });
    const berubah = git("diff", "--name-only", ref, "--", ...APLIKASI).trim();
    const lama = riwayat(git("show", ref + ":README.md").replace(/\r/g, ""));
    if (berubah && lama && banding(VERSI, lama[0].v) <= 0)
      gagal(`aplikasi berubah tetapi versinya masih ${VERSI} (di ${ref}: ${lama[0].v}). Tambahkan versi baru di README.md. File: ${berubah.split("\n").join(", ")}`);
  }
  console.log(`Versi ${VERSI} sesuai di semua file.`);
}
