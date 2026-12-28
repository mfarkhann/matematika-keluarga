// PRATINJAU SAJA: backend tiruan di localStorage, tanpa Firebase. Tidak untuk digabung.
export const configured = () => true;
export const offlineAwal = false;
export const aman = false;
export function setAman() {}
const KEY = "mock.db";
const day = off => { const d = new Date(Date.now() - off * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function seed() {
  const q = {}; for (let i = 1; i <= 30; i++) q[i] = { b: i % 4 ? 2 : 0, s: i % 4 ? 0 : 1, last: i % 4 ? 1 : 0 };
  const kali = { "kali2x3": { n: 2, b: 2, s: 0, t: 1800, r: 2100, last: 1 }, "kali7x8": { n: 3, b: 2, s: 1, t: 4200, r: 4200, last: 1 }, "kali6x9": { n: 1, b: 1, s: 0, t: 7400, r: 7400, last: 1 }, "kali4x7": { n: 2, b: 0, s: 2, last: 0 }, "kali3x9": { n: 1, b: 1, s: 0, t: 12500, r: 12500, last: 1 } };
  Object.assign(q, kali);
  const days = {}; days[day(3)] = { n: 30, k: 23 }; days[day(2)] = { n: 15, k: 12 }; days[day(1)] = { n: 20, k: 17 };
  return { fam: { ownerUid: "parent" }, kids: { a1: { name: "Khansa", created: Date.now() - 9e8, last: Date.now() - 864e5, q: q, days: days, log: [] } }, bank: {} };
}
let DB; try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = null; }
if (!DB) { DB = seed(); localStorage.setItem(KEY, JSON.stringify(DB)); localStorage.setItem("mat.kode", "kode-pratinjau-123"); localStorage.setItem("mat.anak", "a1"); }
if (!DB.kids.a2) { DB.kids.a2 = { name: "Athalla", created: Date.now() - 5e8, last: Date.now() - 2 * 864e5, q: { 1: { b: 1, s: 0, last: 1 } }, days: { [day(9)]: { n: 10, k: 8 }, [day(2)]: { n: 5, k: 4, p: 60 } }, log: [] }; localStorage.setItem(KEY, JSON.stringify(DB)); }
const simpan = () => localStorage.setItem(KEY, JSON.stringify(DB));
const U = { uid: "parent", isAnonymous: false };
export const ready = () => Promise.resolve();
export const siap = () => true;
export const user = () => U;
export async function famId(code) { return "pratinjau" + code.length; }
export const signAnon = async () => U;
export const parentLogin = async () => U;
export const parentSignup = async () => U;
export const logout = async () => {};
export const famInfo = async () => ({ exists: true, ownerUid: "parent" });
export const famInfoCache = async () => ({ exists: true, ownerUid: "parent" });
export const createFamily = async () => {};
const subK = [], subB = [];
const clone = x => JSON.parse(JSON.stringify(x));
const kirimK = () => subK.forEach(cb => cb(Object.keys(DB.kids).map(id => ({ id: id, data: clone(DB.kids[id]) })), false, false));
const kirimB = () => subB.forEach(cb => cb(Object.keys(DB.bank).map(id => ({ id: id, data: clone(DB.bank[id]) })), false, false));
export const watchKids = (fid, cb) => { subK.push(cb); setTimeout(kirimK, 50); return () => {}; };
export const watchBank = (fid, cb) => { subB.push(cb); setTimeout(kirimB, 50); return () => {}; };
function merge(a, b) { Object.keys(b).forEach(k => { const v = b[k]; if (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) merge(a[k], v); else a[k] = clone(v); }); return a; }
export const createKid = async (fid, id, data) => { DB.kids[id] = clone(data); simpan(); setTimeout(kirimK, 30); };
export const saveKid = async (fid, id, patch) => { DB.kids[id] = merge(DB.kids[id] || {}, patch); simpan(); setTimeout(kirimK, 30); };
export const deleteKid = async (fid, id) => { delete DB.kids[id]; simpan(); setTimeout(kirimK, 30); };
if (!DB.bank['uji-a']) { Object.assign(DB.bank, {"uji-a": {"judul": "uji-a", "items": [{"id": 9001, "t": "Bilangan", "l": 1, "s": "Kelompok Uji A", "q": "Soal uji 9001: 3 + 4 = ...", "o": ["7", "8", "6", "9"], "a": 0, "p": "3 + 4 = 7."}, {"id": 9002, "t": "Geometri", "l": 1, "s": "Kelompok Uji A", "q": "Soal uji 9002: 5 + 6 = ...", "o": ["11", "12", "10", "13"], "a": 0, "p": "5 + 6 = 11."}, {"id": 9003, "t": "Bilangan", "l": 1, "s": "Kelompok Uji A", "q": "Soal uji 9003: 7 + 8 = ...", "o": ["15", "16", "14", "17"], "a": 0, "p": "7 + 8 = 15."}]}, "uji-b": {"judul": "uji-b", "items": [{"id": 9101, "t": "Pecahan", "l": 1, "s": "Kelompok Uji B", "q": "Soal uji 9101: 2 + 2 = ...", "o": ["4", "5", "3", "6"], "a": 0, "p": "2 + 2 = 4."}, {"id": 9102, "t": "Bilangan", "l": 1, "s": "Kelompok Uji B", "q": "Soal uji 9102: 9 + 1 = ...", "o": ["10", "11", "9", "12"], "a": 0, "p": "9 + 1 = 10."}]}}); merge(DB.kids.a1.q, {"9001": {"b": 0, "s": 1, "last": 0}, "9002": {"b": 1, "s": 2, "last": 1}, "9003": {"b": 0, "s": 3, "last": 0}, "9101": {"b": 2, "s": 1, "last": 1}, "9102": {"b": 0, "s": 1, "last": 0}}); localStorage.setItem(KEY, JSON.stringify(DB)); }
if (!DB.kids.a1.days[day(8)]) { [8,9,10,11,15].forEach((o,i) => { DB.kids.a1.days[day(o)] = { n: 10, k: 8, p: 90 + 30*i }; }); localStorage.setItem(KEY, JSON.stringify(DB)); }
export const putBank = async (fid, nama, obj) => { DB.bank[nama] = clone(obj); simpan(); setTimeout(kirimB, 30); };
export const delBank = async (fid, nama) => { delete DB.bank[nama]; simpan(); setTimeout(kirimB, 30); };
export const pingServer = async () => "ok";
