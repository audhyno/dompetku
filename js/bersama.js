// Potongan tampilan yang dipakai banyak halaman.
import { esc, ikon, rupiah, labelTanggal, hariIni } from './util.js';
import { state, kategori, dompet, tabungan } from './data.js';
import { periode } from './hitung.js';

export const JENIS_DOMPET = { tunai: ['Tunai', '💵'], bank: ['Bank', '🏦'], ewallet: ['E-wallet', '📱'], kartu: ['Kartu kredit', '💳'], investasi: ['Investasi', '📈'], lain: ['Lainnya', '👛'] };

// Nominal yang bisa disembunyikan (mode privasi)
export const uang = (n, opsi) => (state().pengaturan.sembunyi ? '<span class="tersembunyi" aria-label="disembunyikan">Rp•••••</span>' : esc(rupiah(n, opsi)));

export function gelembung(t) {
  if (t.jenis === 'transfer') return `<span class="gel" style="--w:#257de0">${ikon('transfer')}</span>`;
  if (t.jenis === 'tabung') return `<span class="gel" style="--w:#00b894">🐷</span>`;
  if (t.jenis === 'sesuai') return `<span class="gel" style="--w:#8a8f98">${ikon('pensil')}</span>`;
  const k = kategori(t.kategori);
  return `<span class="gel" style="--w:${k?.warna || '#8a8f98'}">${esc(k?.emoji || '❔')}</span>`;
}
export function judulTransaksi(t) {
  if (t.jenis === 'transfer') return `Transfer ke ${dompet(t.ke)?.nama || '?'}`;
  if (t.jenis === 'tabung') return `${t.jumlah >= 0 ? 'Setor ke' : 'Ambil dari'} ${tabungan(t.tabungan)?.nama || 'tabungan'}`;
  if (t.jenis === 'sesuai') return 'Penyesuaian saldo';
  return kategori(t.kategori)?.nama || 'Tanpa kategori';
}
export function baris(t, { tanggal = false } = {}) {
  const d = dompet(t.dompet);
  const sub = t.jenis === 'transfer'
    ? [`dari ${d?.nama || '?'}`, t.biaya ? `biaya ${rupiah(t.biaya)}` : '', t.catatan]
    : [t.catatan, d?.nama];
  sub.push(tanggal ? labelTanggal(t.tanggal) : t.jam);
  const kls = t.jenis === 'masuk' ? 'masuk' : t.jenis === 'keluar' ? 'keluar' : 'netral';
  // tanda nominal: masuk +, keluar −, setor tabungan −, penyesuaian sesuai tandanya
  const nilai = t.jenis === 'masuk' || t.jenis === 'sesuai' ? t.jumlah : -t.jumlah;
  return `<button type="button" class="trx" data-trx="${esc(t.id)}">
    ${gelembung(t)}
    <span class="tengah"><span class="judul">${esc(judulTransaksi(t))}${t.rutin ? ` <span class="lencana" title="Transaksi rutin">${ikon('ulang')}</span>` : ''}</span><span class="sub">${sub.filter(Boolean).map(esc).join(' · ')}</span></span>
    <span class="nominal ${kls}">${state().pengaturan.sembunyi ? uang(0) : esc(t.jenis === 'transfer' ? rupiah(t.jumlah) : rupiah(nilai, { tanda: t.jenis === 'masuk' }))}</span>
  </button>`;
}

// Navigasi periode ‹ Desember 2026 ›
export function navPeriode(geser) {
  const S = state();
  const p = periode(hariIni(), S.pengaturan.awalPeriode, geser);
  return { p, html: `<div class="nav-periode"><button type="button" class="btn ikon polos" data-geser="-1" aria-label="Periode sebelumnya">${ikon('kiri')}</button><button type="button" class="label" data-geser="0" title="Kembali ke periode ini">${esc(p.label)}${geser ? '' : ' <span class="kini">sekarang</span>'}</button><button type="button" class="btn ikon polos" data-geser="1" aria-label="Periode berikutnya" ${geser >= 0 ? 'disabled' : ''}>${ikon('kanan')}</button></div>` };
}

export function bilahStatus(s, { label = true } = {}) {
  const ik = s.status === 'lewat' ? ikon('peringatan') : s.status === 'hampir' ? ikon('info') : ikon('centang');
  const teks = s.status === 'lewat' ? 'Lewat batas' : s.status === 'hampir' ? 'Hampir habis' : 'Aman';
  return `<div class="bilah ${s.status}"><i style="width:${Math.min(100, s.rasio * 100).toFixed(1)}%"></i></div>${label ? `<span class="status-lbl ${s.status}">${ik}${teks}</span>` : ''}`;
}

export const kosong = (ik, judul, teks, tombol = '') => `<div class="kosong">${ikon(ik)}<b>${esc(judul)}</b><p>${esc(teks)}</p>${tombol}</div>`;
