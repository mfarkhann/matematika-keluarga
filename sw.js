// Service worker: membuat aplikasi bisa dibuka dan dipakai tanpa internet.
// - Saat dipasang, semua file aplikasi dan modul Firebase disimpan di HP (cache INTI).
// - Halaman utama: diambil dari internet dulu (supaya versi baru langsung tampil). Bila internet mati atau lambat
//   (lebih dari 4 detik), dipakai salinan di HP.
// - File berversi (?v=) dan modul Firebase: dari salinan di HP, karena isinya tidak pernah berubah.
// - Data anak dan soal tambahan TIDAK lewat sini: itu disimpan oleh Firestore sendiri (cache di perangkat).
//
// VERSI diisi oleh alat/rilis.mjs dari README.md, sama dengan ?v= di index.html dan js/app.js. Jangan diganti dengan tangan.
// Bila VERSI berubah, HP mengunduh versi baru di latar belakang lalu menawarkan "Muat ulang".
const VERSI = "2.4.0";
const CACHE = "mk-" + VERSI;
const FONT = "mk-font";
const FB = "https://www.gstatic.com/firebasejs/12.19.0/";
const INTI = [
  "./",
  "style.css?v=" + VERSI,
  "js/app.js?v=" + VERSI,
  "js/backend.js?v=" + VERSI,
  "js/soal-publik.js?v=" + VERSI,
  "js/rencana-osn.js?v=" + VERSI,
  "js/materi.js?v=" + VERSI,
  "js/tentang.js?v=" + VERSI,
  "js/firebase-config.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "icons/apple-touch-icon.png",
  FB + "firebase-app.js",
  FB + "firebase-auth.js",
  FB + "firebase-firestore.js"
];
const ROOT = new URL("./", self.location).href;
const isRoot = u => { const x = new URL(u); x.search = ""; x.hash = ""; return x.href === ROOT || x.href === ROOT + "index.html"; };

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(INTI.map(u =>
    fetch(new Request(u, { cache: "reload" })).then(r => {
      if (!r.ok) throw new Error("gagal mengunduh " + u + " (" + r.status + ")");
      return c.put(u, r);
    })
  ))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.indexOf("mk-") === 0 && k !== CACHE && k !== FONT).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", e => {
  if (e.data === "versi" && e.source) e.source.postMessage({ versi: VERSI });
});

const tunggu = ms => new Promise(r => setTimeout(r, ms));

async function halaman(e) {
  const c = await caches.open(CACHE);
  const dariNet = fetch(e.request).then(r => {
    if (r.ok && isRoot(r.url || e.request.url)) c.put("./", r.clone());
    return r;
  });
  e.waitUntil(dariNet.then(() => {}, () => {}));
  const lama = await c.match("./");
  if (!lama) return dariNet;
  return Promise.race([dariNet.catch(() => lama), tunggu(4000).then(() => lama)]);
}

async function aset(e) {
  const req = e.request, c = await caches.open(CACHE);
  const ambil = () => fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; });
  const ada = await c.match(req);
  if (!ada) return ambil();
  // File tanpa versi (mis. firebase-config.js): pakai salinan, sambil memperbarui salinan di latar belakang.
  const berversi = /[?&]v=/.test(req.url) || req.url.indexOf(FB) === 0;
  if (!berversi) e.waitUntil(ambil().then(() => {}, () => {}));
  return ada;
}

async function font(e) {
  const c = await caches.open(FONT), ada = await c.match(e.request);
  const ambil = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; });
  if (ada) { e.waitUntil(ambil.then(() => {}, () => {})); return ada; }
  return ambil;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (req.mode === "navigate" && u.origin === location.origin) { if (isRoot(req.url)) e.respondWith(halaman(e)); return; }
  if (u.origin === location.origin || req.url.indexOf(FB) === 0) { e.respondWith(aset(e)); return; }
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") { e.respondWith(font(e)); return; }
  // Lainnya (Firestore, login Firebase) langsung ke internet.
});
