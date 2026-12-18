// Penyimpanan data di perangkat (localStorage). Bila PIN aktif, seluruh data
// dienkripsi AES-GCM 256 dengan kunci dari PIN (PBKDF2-SHA256, 250.000 iterasi).
import { uid, hariIni, toast } from './util.js';

const KUNCI = 'dompetku-v1';
const ITERASI = 250000;

export const KATEGORI_AWAL = [
  // pengeluaran
  ['makan', 'Makan & minum', 'keluar', '🍜', '#f47230'],
  ['belanja', 'Belanja harian', 'keluar', '🛒', '#00b894'],
  ['transport', 'Transportasi', 'keluar', '🛵', '#257de0'],
  ['tagihan', 'Tagihan & listrik', 'keluar', '💡', '#f2a600'],
  ['pulsa', 'Pulsa & internet', 'keluar', '📶', '#6a4ce2'],
  ['kos', 'Kos / sewa', 'keluar', '🏠', '#008a17'],
  ['hiburan', 'Hiburan', 'keluar', '🎮', '#ee7fac'],
  ['kesehatan', 'Kesehatan', 'keluar', '💊', '#ec4647'],
  ['pendidikan', 'Pendidikan', 'keluar', '📚', '#257de0'],
  ['pakaian', 'Pakaian', 'keluar', '👕', '#6a4ce2'],
  ['keluarga', 'Keluarga', 'keluar', '👨‍👩‍👧', '#00b894'],
  ['sedekah', 'Sedekah & donasi', 'keluar', '🤲', '#008a17'],
  ['cicilan', 'Cicilan & utang', 'keluar', '🧾', '#ec4647'],
  ['admin', 'Biaya admin & bank', 'keluar', '🏧', '#8a8f98'],
  ['lainnya-k', 'Lainnya', 'keluar', '📦', '#8a8f98'],
  // pemasukan
  ['gaji', 'Gaji', 'masuk', '💼', '#257de0'],
  ['bonus', 'Bonus & THR', 'masuk', '🎁', '#f47230'],
  ['usaha', 'Usaha / jualan', 'masuk', '🏪', '#00b894'],
  ['freelance', 'Freelance', 'masuk', '💻', '#6a4ce2'],
  ['kiriman', 'Kiriman', 'masuk', '💌', '#ee7fac'],
  ['lainnya-m', 'Lainnya', 'masuk', '✨', '#8a8f98'],
];
// Kategori sistem (tidak tampil di pilihan): penyesuaian saldo
export const KAT_PENYESUAIAN = 'penyesuaian';

export function dataAwal() {
  return {
    versi: 1,
    dompet: [
      { id: 'tunai', nama: 'Tunai', jenis: 'tunai', saldoAwal: 0, warna: '#00b894', arsip: false },
      { id: 'bank', nama: 'Rekening bank', jenis: 'bank', saldoAwal: 0, warna: '#257de0', arsip: false },
      { id: 'ewallet', nama: 'E-wallet', jenis: 'ewallet', saldoAwal: 0, warna: '#6a4ce2', arsip: false },
    ],
    kategori: KATEGORI_AWAL.map(([id, nama, jenis, emoji, warna]) => ({ id, nama, jenis, emoji, warna, arsip: false })),
    transaksi: [],
    anggaran: { total: 0, kategori: {} },
    rutin: [],
    tabungan: [],
    pengaturan: { tema: 'auto', awalPeriode: 1, sembunyi: false, kunciOtomatis: 1, mulai: hariIni(), sudahSambut: false },
  };
}

let S = null;          // data aktif di memori
let kunciAes = null;   // CryptoKey ketika PIN aktif
let terenkripsi = false;
let garamPin = null;
const pendengar = new Set();

export const state = () => S;
export const pinAktif = () => terenkripsi;
export const dengar = (f) => { pendengar.add(f); return () => pendengar.delete(f); };

function lengkapi(d) {
  // migrasi ringan: isi kunci yang belum ada
  const a = dataAwal();
  for (const k of Object.keys(a)) if (d[k] === undefined) d[k] = a[k];
  d.pengaturan = { ...a.pengaturan, ...d.pengaturan };
  d.anggaran = { total: 0, kategori: {}, ...d.anggaran };
  return d;
}

// ---------- Kriptografi ----------
const enc = new TextEncoder(), dec = new TextDecoder();
// Dipotong per 32 KB: spread ke fromCharCode gagal untuk data besar (batas jumlah argumen)
const b64 = (buf) => { const u = new Uint8Array(buf); let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function turunkanKunci(pin, garam) {
  const bahan = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: garam, iterations: ITERASI, hash: 'SHA-256' }, bahan, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function enkripsi(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kunciAes, enc.encode(JSON.stringify(obj)));
  return JSON.stringify({ enc: 1, garam: b64(garamPin), iv: b64(iv), data: b64(ct), iter: ITERASI });
}

// Muat: kembalikan 'siap' atau 'terkunci'
export function muat() {
  const mentah = localStorage.getItem(KUNCI);
  if (!mentah) { S = dataAwal(); return 'baru'; }
  let obj;
  try { obj = JSON.parse(mentah); } catch { S = dataAwal(); return 'rusak'; }
  if (obj.enc) { terenkripsi = true; garamPin = unb64(obj.garam); return 'terkunci'; }
  S = lengkapi(obj);
  return 'siap';
}

export async function bukaDenganPin(pin) {
  const obj = JSON.parse(localStorage.getItem(KUNCI));
  const k = await turunkanKunci(pin, unb64(obj.garam));
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, k, unb64(obj.data));
    kunciAes = k; garamPin = unb64(obj.garam);
    S = lengkapi(JSON.parse(dec.decode(pt)));
    return true;
  } catch { return false; }
}

export function kunciSekarang() {
  if (!terenkripsi) return false;
  simpanSegera();
  S = null; kunciAes = null;
  return true;
}

export async function aturPin(pinBaru) {
  const lama = { garamPin, kunciAes, terenkripsi };
  garamPin = crypto.getRandomValues(new Uint8Array(16));
  kunciAes = await turunkanKunci(pinBaru, garamPin);
  terenkripsi = true;
  try { await tulis(); } catch (e) { ({ garamPin, kunciAes, terenkripsi } = lama); throw e; }
}
export async function hapusPin() {
  terenkripsi = false; kunciAes = null; garamPin = null;
  await tulis();
}
export async function cekPin(pin) {
  const obj = JSON.parse(localStorage.getItem(KUNCI) || '{}');
  if (!obj.enc) return true;
  const k = await turunkanKunci(pin, unb64(obj.garam));
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, k, unb64(obj.data)); return true; } catch { return false; }
}

// ---------- Simpan ----------
let tunda = null, antre = Promise.resolve();
async function tulis() {
  if (!S) return;
  try { localStorage.setItem(KUNCI, terenkripsi && kunciAes ? await enkripsi(S) : JSON.stringify(S)); gagalSimpan = false; } catch (e) {
    console.error('Gagal menyimpan', e);
    if (!gagalSimpan) toast('Gagal menyimpan data: penyimpanan browser penuh atau diblokir. Unduh cadangan di Pengaturan.', { jenis: 'galat' });
    gagalSimpan = true; throw e;
  }
}
let gagalSimpan = false;
export function simpan() {
  clearTimeout(tunda);
  tunda = setTimeout(() => { antre = antre.then(tulis).catch(() => {}); }, 250);
  pendengar.forEach((f) => f());
}
export function simpanSegera() { clearTimeout(tunda); antre = antre.then(tulis).catch(() => {}); return antre; }
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (S) simpanSegera(); });

// ---------- Cadangan ----------
export const ekspor = () => JSON.stringify({ aplikasi: 'dompetku', diekspor: new Date().toISOString(), data: S }, null, 1);
export function impor(teks) {
  const o = JSON.parse(teks);
  const d = o.aplikasi === 'dompetku' ? o.data : o;
  if (!d || !Array.isArray(d.transaksi) || !Array.isArray(d.dompet)) throw new Error('Berkas bukan cadangan Dompetku');
  S = lengkapi(d);
  simpan();
}
export async function hapusSemua() {
  S = dataAwal(); terenkripsi = false; kunciAes = null;
  localStorage.removeItem(KUNCI);
  simpan();
}
export function gantiData(d) { S = lengkapi(d); simpan(); }

// ---------- Bantuan akses ----------
export const kategori = (id) => S.kategori.find((k) => k.id === id);
export const dompet = (id) => S.dompet.find((d) => d.id === id);
export const tabungan = (id) => S.tabungan.find((t) => t.id === id);

export function tambahTransaksi(t) {
  const x = { id: uid(), dibuat: Date.now(), catatan: '', ...t };
  S.transaksi.push(x);
  simpan();
  return x;
}
export function hapusTransaksi(id) {
  const i = S.transaksi.findIndex((t) => t.id === id);
  if (i < 0) return null;
  const [x] = S.transaksi.splice(i, 1);
  simpan();
  return x;
}
