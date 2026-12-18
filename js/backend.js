// Lapisan data: semua akses Firebase ada di file ini.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInAnonymously,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager,
  doc, getDoc, getDocFromServer, setDoc, deleteDoc, collection, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

export const configured = () => !!firebaseConfig.apiKey && !/^ISI/.test(firebaseConfig.apiKey);

let auth = null, db = null, authReady = Promise.resolve();
if (configured()) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Cache offline: jawaban yang ditulis saat sinyal hilang dikirim otomatis begitu online lagi.
  db = initializeFirestore(app, {
    // Satu tab saja yang memakai cache di perangkat. Tab lain otomatis memakai memori dan langsung ke server.
    // Mode banyak tab bisa macet di "Menghubungkan…" bila tab lama situs ini masih terbuka di latar belakang.
    localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }),
    // Beberapa jaringan, filter, atau HP berpengawasan memblokir koneksi streaming. Mode ini otomatis beralih ke long polling.
    experimentalAutoDetectLongPolling: true
  });
  authReady = new Promise(resolve => {
    const off = onAuthStateChanged(auth, () => { off(); resolve(); });
  });
}

export const ready = () => authReady;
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

export async function famInfo(fid) {
  const s = await getDoc(fam(fid));
  return s.exists() ? { exists: true, ownerUid: s.data().ownerUid } : { exists: false };
}
export const createFamily = fid =>
  setDoc(fam(fid), { ownerUid: auth.currentUser.uid, createdAt: Date.now() });

const watch = (ref, cb, err) =>
  onSnapshot(ref, { includeMetadataChanges: true }, s => cb(s.docs.map(d => ({ id: d.id, data: d.data() })), s.metadata.fromCache),
    e => { if (err) err(e); });

export const watchKids = (fid, cb, err) => watch(collection(db, "families", fid, "kids"), cb, err);
export const watchBank = (fid, cb, err) => watch(collection(db, "families", fid, "bank"), cb, err);

export const createKid = (fid, id, data) => setDoc(doc(db, "families", fid, "kids", id), data);
export const saveKid = (fid, id, patch) => setDoc(doc(db, "families", fid, "kids", id), patch, { merge: true });
export const deleteKid = (fid, id) => deleteDoc(doc(db, "families", fid, "kids", id));

export const putBank = (fid, nama, obj) => setDoc(doc(db, "families", fid, "bank", nama), obj);
export const delBank = (fid, nama) => deleteDoc(doc(db, "families", fid, "bank", nama));

// Tes koneksi: memaksa membaca dari server (bukan dari salinan di HP) dan mengembalikan hasil atau kode galatnya.
export const pingServer = fid => getDocFromServer(fam(fid)).then(() => "ok");
