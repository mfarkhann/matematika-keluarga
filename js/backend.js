// Lapisan data: semua akses Firebase ada di file ini.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInAnonymously,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, memoryLocalCache,
  doc, getDoc, getDocFromCache, getDocFromServer, setDoc, deleteDoc, collection, onSnapshot
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const configured = () => !!firebaseConfig.apiKey && !/^ISI/.test(firebaseConfig.apiKey);

let auth = null, db = null, authReady = Promise.resolve(), authSiap = !0;

// Mode aman: tanpa cache di perangkat (IndexedDB) dan selalu long polling.
// Dipakai otomatis bila pemuatan biasa macet di "Menghubungkan…". Berlaku 3 hari, lalu dicoba mode biasa lagi.
const AMAN_KEY = "mat.aman", AMAN_HARI = 3;
function bacaAman() {
  try { const t = +localStorage.getItem(AMAN_KEY); return t > 0 && Date.now() - t < AMAN_HARI * 864e5; } catch (e) { return false; }
}
// Saat dibuka tanpa internet, mode aman tidak dipakai: tanpa cache di perangkat, data anak dan soal tidak bisa dibuka offline.
export const offlineAwal = typeof navigator !== "undefined" && navigator.onLine === false;
export const aman = bacaAman() && !offlineAwal;
export function setAman(on) {
  try { if (on) localStorage.setItem(AMAN_KEY, String(Date.now())); else localStorage.removeItem(AMAN_KEY); } catch (e) { /* abaikan */ }
}

if (configured()) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, aman ? {
    localCache: memoryLocalCache(),
    experimentalForceLongPolling: true
  } : {
    // Cache offline: jawaban yang ditulis saat sinyal hilang dikirim otomatis begitu online lagi.
    // Satu tab saja yang memakai cache di perangkat. Tab lain otomatis memakai memori dan langsung ke server.
    localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }),
    // Beberapa jaringan, filter, atau HP berpengawasan memblokir koneksi streaming. Mode ini otomatis beralih ke long polling.
    experimentalAutoDetectLongPolling: true
  });
  // Saat dibuka, Firebase Auth memeriksa akun yang tersimpan ke server login (bisa sampai 30 detik bila jaringan
  // lambat). Selama itu currentUser masih null, padahal akunnya ada: jangan dianggap "belum masuk".
  authSiap = false;
  authReady = new Promise(resolve => {
    const off = onAuthStateChanged(auth, () => { off(); authSiap = true; resolve(); });
  });
}

export const ready = () => authReady;
// true setelah Firebase Auth selesai membaca akun yang tersimpan di perangkat ini.
export const siap = () => authSiap;
export const user = () => (auth ? auth.currentUser : null);

// Kode keluarga tidak pernah dikirim ke server. Yang dipakai sebagai alamat data adalah hash-nya.
export async function famId(code) {
  const bytes = new TextEncoder().encode("keluarga-matematika:" + code);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export const signAnon = () => signInAnonymously(auth);
export const parentLogin = (email, pw) => signInWithEmailAndPassword(auth, email, pw);
export const parentSignup = (email, pw) => createUserWithEmailAndPassword(auth, email, pw);
export const logout = () => signOut(auth);

const fam = fid => doc(db, "families", fid);

const infoDari = s => s.exists() ? { exists: true, ownerUid: s.data().ownerUid } : { exists: false };
export async function famInfo(fid) { return infoDari(await getDoc(fam(fid))); }
// Hanya dari salinan di perangkat (cepat, tanpa internet). null bila belum pernah tersimpan di perangkat ini.
export async function famInfoCache(fid) {
  try { const s = await getDocFromCache(fam(fid)); return s.exists() ? infoDari(s) : null; } catch (e) { return null; }
}
export const createFamily = fid =>
  setDoc(fam(fid), { ownerUid: auth.currentUser.uid, createdAt: Date.now() });

// cb(daftar, dariCache, adaTulisanTertunda)
const watch = (ref, cb, err) =>
  onSnapshot(ref, { includeMetadataChanges: true }, s => cb(s.docs.map(d => ({ id: d.id, data: d.data() })), s.metadata.fromCache, s.metadata.hasPendingWrites),
    e => { if (err) err(e); });

export const watchKids = (fid, cb, err) => watch(collection(db, "families", fid, "kids"), cb, err);
export const watchBank = (fid, cb, err) => watch(collection(db, "families", fid, "bank"), cb, err);

export const createKid = (fid, id, data) => setDoc(doc(db, "families", fid, "kids", id), data);
// Catatan: janji (Promise) dari setDoc baru selesai setelah server menerima tulisan. Saat offline janji ini menunggu,
// sedangkan tulisannya sudah tersimpan di antrean cache perangkat dan dikirim otomatis saat online.
export const saveKid = (fid, id, patch) => setDoc(doc(db, "families", fid, "kids", id), patch, { merge: true });
export const deleteKid = (fid, id) => deleteDoc(doc(db, "families", fid, "kids", id));

export const putBank = (fid, nama, obj) => setDoc(doc(db, "families", fid, "bank", nama), obj);
export const delBank = (fid, nama) => deleteDoc(doc(db, "families", fid, "bank", nama));

// Tes koneksi: memaksa membaca dari server (bukan dari salinan di HP) dan mengembalikan hasil atau kode galatnya.
export const pingServer = fid => getDocFromServer(fam(fid)).then(() => "ok");
