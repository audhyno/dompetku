// Perhitungan murni (tanpa DOM) supaya mudah diuji.
import { keTanggal, isoDari, tambahHari, selisihHari, BULAN, BLN } from './util.js';

// Jenis transaksi:
//  masuk / keluar : pemasukan & pengeluaran biasa (masuk laporan)
//  transfer       : pindah antar dompet (dompet → ke), tidak masuk laporan
//  tabung         : setor (+) / ambil (−) ke target tabungan, mengurangi/menambah dompet
//  sesuai         : penyesuaian saldo (jumlah bertanda), tidak masuk laporan
export function saldoDompet(S) {
  const m = new Map(S.dompet.map((d) => [d.id, d.saldoAwal || 0]));
  const tambah = (id, v) => { if (m.has(id)) m.set(id, m.get(id) + v); };
  for (const t of S.transaksi) {
    if (t.jenis === 'masuk') tambah(t.dompet, t.jumlah);
    else if (t.jenis === 'keluar') tambah(t.dompet, -t.jumlah);
    else if (t.jenis === 'transfer') { tambah(t.dompet, -t.jumlah - (t.biaya || 0)); tambah(t.ke, t.jumlah); }
    else if (t.jenis === 'tabung') tambah(t.dompet, -t.jumlah);
    else if (t.jenis === 'sesuai') tambah(t.dompet, t.jumlah);
  }
  return m;
}
export const totalSaldo = (S) => { let s = 0; const m = saldoDompet(S); for (const d of S.dompet) if (!d.arsip) s += m.get(d.id) || 0; return s; };

// ---------- Periode (bisa mulai tanggal gajian) ----------
const akhirBulan = (y, m) => new Date(y, m + 1, 0).getDate();
const tglAman = (y, m, d) => new Date(y, m, Math.min(d, akhirBulan(y, m)));
export function periode(iso, awal = 1, geser = 0) {
  const d = keTanggal(iso);
  let y = d.getFullYear(), m = d.getMonth();
  if (d.getDate() < Math.min(awal, akhirBulan(y, m))) m -= 1;
  m += geser;
  const mulaiD = tglAman(y, m, awal);
  const akhirD = tglAman(y, m + 1, awal); akhirD.setDate(akhirD.getDate() - 1);
  const mulai = isoDari(mulaiD), akhir = isoDari(akhirD);
  const label = awal === 1
    ? `${BULAN[mulaiD.getMonth()]} ${mulaiD.getFullYear()}`
    : `${mulaiD.getDate()} ${BLN[mulaiD.getMonth()]}${mulaiD.getFullYear() !== akhirD.getFullYear() ? ' ' + mulaiD.getFullYear() : ''} – ${akhirD.getDate()} ${BLN[akhirD.getMonth()]} ${akhirD.getFullYear()}`;
  const pendek = awal === 1 ? `${BLN[mulaiD.getMonth()]} ${String(mulaiD.getFullYear()).slice(2)}` : `${BLN[akhirD.getMonth()]} ${String(akhirD.getFullYear()).slice(2)}`;
  return { mulai, akhir, label, pendek, hari: selisihHari(mulai, akhir) + 1 };
}
export const dalam = (t, p) => t.tanggal >= p.mulai && t.tanggal <= p.akhir;
export const transaksiPeriode = (S, p) => S.transaksi.filter((t) => dalam(t, p));

export function ringkasan(list) {
  let masuk = 0, keluar = 0;
  for (const t of list) { if (t.jenis === 'masuk') masuk += t.jumlah; else if (t.jenis === 'keluar') keluar += t.jumlah; }
  return { masuk, keluar, selisih: masuk - keluar };
}
export function perKategori(list, jenis = 'keluar') {
  const m = new Map();
  for (const t of list) if (t.jenis === jenis) m.set(t.kategori, (m.get(t.kategori) || 0) + t.jumlah);
  return [...m].sort((a, b) => b[1] - a[1]);
}
// Pengeluaran kumulatif per hari dalam periode (sampai batas tanggal)
export function kumulatif(list, p, sampai = p.akhir) {
  const perHari = new Map();
  for (const t of list) if (t.jenis === 'keluar') perHari.set(t.tanggal, (perHari.get(t.tanggal) || 0) + t.jumlah);
  const out = []; let jml = 0;
  for (let i = 0; i < p.hari; i++) {
    const tgl = tambahHari(p.mulai, i);
    if (tgl > sampai) break;
    jml += perHari.get(tgl) || 0;
    out.push({ tgl, harian: perHari.get(tgl) || 0, total: jml });
  }
  return out;
}
export function tren(S, n, awal, ref) {
  const out = [];
  for (let g = -(n - 1); g <= 0; g++) {
    const p = periode(ref, awal, g);
    out.push({ ...p, ...ringkasan(transaksiPeriode(S, p)) });
  }
  return out;
}

// ---------- Anggaran ----------
// status: aman (<80%), hampir (80–100%), lewat (>100%)
export function statusAnggaran(batas, terpakai) {
  const r = batas > 0 ? terpakai / batas : 0;
  return { batas, terpakai, sisa: batas - terpakai, rasio: r, status: r > 1 ? 'lewat' : r >= 0.8 ? 'hampir' : 'aman' };
}
export function anggaranPeriode(S, p) {
  const list = transaksiPeriode(S, p);
  const perKat = new Map(perKategori(list, 'keluar'));
  const total = S.anggaran.total > 0 ? statusAnggaran(S.anggaran.total, ringkasan(list).keluar) : null;
  const kat = Object.entries(S.anggaran.kategori).filter(([, v]) => v > 0).map(([id, v]) => ({ id, ...statusAnggaran(v, perKat.get(id) || 0) }));
  kat.sort((a, b) => b.rasio - a.rasio);
  return { total, kat };
}
// Rata-rata pengeluaran per kategori dari n periode penuh sebelumnya (saran anggaran)
export function rataRataKategori(S, awal, ref, n = 3) {
  const jml = new Map();
  for (let g = -n; g < 0; g++) {
    const p = periode(ref, awal, g);
    for (const [id, v] of perKategori(transaksiPeriode(S, p), 'keluar')) jml.set(id, (jml.get(id) || 0) + v);
  }
  return new Map([...jml].map(([id, v]) => [id, v / n]));
}

// ---------- Transaksi rutin ----------
// frekuensi: harian | mingguan | bulanan (tanggal tertentu) | tahunan
export function berikutnya(r, dari) {
  // tanggal jatuh tempo pertama yang >= dari
  const m0 = r.mulai > dari ? r.mulai : dari;
  if (r.frekuensi === 'harian') return m0;
  if (r.frekuensi === 'mingguan') {
    const sel = selisihHari(r.mulai, m0);
    return tambahHari(m0, (7 - (sel % 7)) % 7);
  }
  const d = keTanggal(m0);
  if (r.frekuensi === 'bulanan') {
    const tgl = r.tgl || keTanggal(r.mulai).getDate();
    let c = tglAman(d.getFullYear(), d.getMonth(), tgl);
    if (isoDari(c) < m0) c = tglAman(d.getFullYear(), d.getMonth() + 1, tgl);
    return isoDari(c);
  }
  // tahunan
  const a = keTanggal(r.mulai);
  let c = tglAman(d.getFullYear(), a.getMonth(), a.getDate());
  if (isoDari(c) < m0) c = tglAman(d.getFullYear() + 1, a.getMonth(), a.getDate());
  return isoDari(c);
}
// Semua tanggal jatuh tempo yang belum dibuat, sampai `sampai` (inklusif)
export function jatuhTempo(r, sampai, batas = 400) {
  const out = [];
  let dari = r.terakhir ? tambahHari(r.terakhir, 1) : r.mulai;
  while (out.length < batas) {
    const t = berikutnya(r, dari);
    if (t > sampai || (r.sampai && t > r.sampai)) break;
    out.push(t);
    dari = tambahHari(t, 1);
  }
  return out;
}

// ---------- Target tabungan ----------
export function statusTabungan(S, g, hari) {
  let terkumpul = g.awal || 0;
  for (const t of S.transaksi) if (t.jenis === 'tabung' && t.tabungan === g.id) terkumpul += t.jumlah;
  const sisa = Math.max(0, g.target - terkumpul);
  const persen = g.target > 0 ? Math.min(1, terkumpul / g.target) : 0;
  let perBulan = null, sisaHari = null;
  if (g.tenggat && sisa > 0) {
    sisaHari = selisihHari(hari, g.tenggat);
    const bulan = Math.max(1, Math.ceil(sisaHari / 30.44));
    perBulan = sisaHari >= 0 ? Math.ceil(sisa / bulan) : null;
  }
  return { terkumpul, sisa, persen, perBulan, sisaHari, tercapai: terkumpul >= g.target && g.target > 0 };
}

// ---------- Kalkulator sederhana untuk kolom nominal: "50000+12.000-3rb" ----------
export function hitungEkspresi(s) {
  const t = String(s).replace(/\s/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.');
  if (!t) return 0;
  // token angka (boleh pakai titik ribuan & akhiran rb/jt) dan operator
  const tok = t.match(/(\d[\d.]*(?:rb|jt|k)?|[+\-*/])/gi);
  if (!tok || tok.join('') !== t) return NaN;
  const nilai = (x) => {
    let m = x.toLowerCase(), k = 1;
    if (m.endsWith('rb') || m.endsWith('k')) { k = 1e3; m = m.replace(/(rb|k)$/, ''); }
    if (m.endsWith('jt')) { k = 1e6; m = m.slice(0, -2); }
    // titik: kalau polanya ribuan (1.000 / 12.500.000) anggap pemisah ribuan
    const v = /^\d{1,3}(\.\d{3})+$/.test(m) ? Number(m.replace(/\./g, '')) : Number(m);
    return v * k;
  };
  // * dan / dulu, lalu + dan −
  const arr = [];
  for (let i = 0; i < tok.length; i++) {
    const x = tok[i];
    if ('+-*/'.includes(x)) arr.push(x); else arr.push(nilai(x));
  }
  if (typeof arr[0] !== 'number' || typeof arr[arr.length - 1] !== 'number') return NaN;
  const lv1 = [arr[0]];
  for (let i = 1; i < arr.length; i += 2) {
    const op = arr[i], v = arr[i + 1];
    if (typeof v !== 'number') return NaN;
    if (op === '*') lv1[lv1.length - 1] *= v;
    else if (op === '/') lv1[lv1.length - 1] = v ? lv1[lv1.length - 1] / v : NaN;
    else lv1.push(op, v);
  }
  let hasil = lv1[0];
  for (let i = 1; i < lv1.length; i += 2) hasil = lv1[i] === '+' ? hasil + lv1[i + 1] : hasil - lv1[i + 1];
  return Math.round(hasil);
}
