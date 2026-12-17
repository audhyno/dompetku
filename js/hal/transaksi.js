import { esc, ikon, labelTanggal } from '../util.js';
import { state, kategori } from '../data.js';
import { ringkasan, dalam } from '../hitung.js';
import { uang, baris, navPeriode, kosong } from '../bersama.js';
import { pasangKlikTransaksi } from '../form.js';
import { bukaEkspor } from '../ekspor.js';

let geser = 0, q = '', fJenis = '', fKat = '', fDompet = '';

export function render(el) {
  const S = state();
  const PER_HAL = 120;
  let tampilN = PER_HAL;

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Transaksi</h1><p data-ringkas class="redup"></p></div>
    <div class="aksi-kepala"><button type="button" class="btn kaca" data-ekspor>${ikon('unduh')}<span class="lbl-lebar">Ekspor</span></button></div></header>
  <div class="alat">
    <div data-nav></div>
    <label class="cari">${ikon('cari')}<input type="search" data-q placeholder="Cari catatan, kategori, nominal…" value="${esc(q)}" enterkeyhint="search"></label>
    <div class="filter-baris">
      <div class="segmen kecil" data-fjenis>${[['', 'Semua'], ['keluar', 'Keluar'], ['masuk', 'Masuk'], ['transfer', 'Transfer']].map(([v, n]) => `<button type="button" data-v="${v}" aria-selected="${fJenis === v}">${n}</button>`).join('')}</div>
      <select data-fkat aria-label="Filter kategori"><option value="">Semua kategori</option>${S.kategori.filter((k) => !k.arsip).map((k) => `<option value="${esc(k.id)}" ${fKat === k.id ? 'selected' : ''}>${esc(k.emoji)} ${esc(k.nama)}${k.jenis === 'masuk' ? ' (masuk)' : ''}</option>`).join('')}</select>
      <select data-fdompet aria-label="Filter dompet"><option value="">Semua dompet</option>${S.dompet.map((d) => `<option value="${esc(d.id)}" ${fDompet === d.id ? 'selected' : ''}>${esc(d.nama)}</option>`).join('')}</select>
    </div>
  </div>
  <div class="kartu ringkas-periode" data-total></div>
  <div data-daftar class="daftar-hari"></div>`;

  function saring() {
    const { p } = navPeriode(geser);
    const kata = q.trim().toLowerCase();
    const angkaQ = kata.replace(/[^\d]/g, '');
    return S.transaksi.filter((t) => {
      if (!kata && !dalam(t, p)) return false;
      if (fJenis && !(t.jenis === fJenis || (fJenis === 'transfer' && (t.jenis === 'tabung' || t.jenis === 'sesuai')))) return false;
      if (fKat && t.kategori !== fKat) return false;
      if (fDompet && t.dompet !== fDompet && t.ke !== fDompet) return false;
      if (kata) {
        const k = kategori(t.kategori);
        const teks = `${t.catatan || ''} ${k?.nama || ''} ${t.jenis}`.toLowerCase();
        if (!teks.includes(kata) && !(angkaQ.length >= 3 && String(t.jumlah).includes(angkaQ))) return false;
      }
      return true;
    }).sort((a, b) => (b.tanggal + (b.jam || '')).localeCompare(a.tanggal + (a.jam || '')) || b.dibuat - a.dibuat);
  }

  function gambar() {
    const nav = navPeriode(geser);
    el.querySelector('[data-nav]').innerHTML = q.trim() ? '<div class="nav-periode"><span class="label">Hasil dari semua periode</span></div>' : nav.html;
    const list = saring();
    const r = ringkasan(list);
    el.querySelector('[data-ringkas]').textContent = `${list.length} transaksi${q.trim() ? ' ditemukan' : ' · ' + nav.p.label}`;
    el.querySelector('[data-total]').innerHTML = `<div><small>Pemasukan</small><b class="masuk">${uang(r.masuk)}</b></div><div><small>Pengeluaran</small><b class="keluar">${uang(r.keluar)}</b></div><div><small>Selisih</small><b class="${r.selisih < 0 ? 'minus' : ''}">${uang(r.selisih, { tanda: true })}</b></div>`;
    const daftar = el.querySelector('[data-daftar]');
    if (!list.length) {
      daftar.innerHTML = kosong(q || fJenis || fKat || fDompet ? 'cari' : 'daftar', q || fJenis || fKat || fDompet ? 'Tidak ada yang cocok' : 'Belum ada transaksi', q || fJenis || fKat || fDompet ? 'Coba kata kunci atau filter lain.' : 'Transaksi di periode ini akan muncul di sini.');
      return;
    }
    // kelompokkan per tanggal
    const grup = new Map();
    for (const t of list.slice(0, tampilN)) { if (!grup.has(t.tanggal)) grup.set(t.tanggal, []); grup.get(t.tanggal).push(t); }
    daftar.innerHTML = [...grup].map(([tgl, arr]) => {
      const rr = ringkasan(arr);
      return `<section class="hari-grup"><div class="hari-kepala"><span>${esc(labelTanggal(tgl, { panjang: true }))}</span><span class="${rr.selisih < 0 ? 'minus' : 'plus'}">${rr.masuk || rr.keluar ? uang(rr.selisih, { tanda: true }) : ''}</span></div><div class="kartu daftar-trx">${arr.map((t) => baris(t)).join('')}</div></section>`;
    }).join('') + (list.length > tampilN ? `<button type="button" class="btn lebar" data-lagi>Tampilkan ${Math.min(PER_HAL, list.length - tampilN)} lagi</button>` : '');
    daftar.querySelector('[data-lagi]')?.addEventListener('click', () => { tampilN += PER_HAL; gambar(); });
  }

  el.querySelector('[data-nav]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-geser]');
    if (!b) return;
    const g = Number(b.dataset.geser);
    geser = g === 0 ? 0 : Math.min(0, geser + g);
    tampilN = PER_HAL; gambar();
  });
  el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; tampilN = PER_HAL; gambar(); });
  el.querySelector('[data-fjenis]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    fJenis = b.dataset.v;
    el.querySelectorAll('[data-fjenis] [data-v]').forEach((x) => x.setAttribute('aria-selected', x === b));
    gambar();
  });
  el.querySelector('[data-fkat]').onchange = (e) => { fKat = e.target.value; gambar(); };
  el.querySelector('[data-fdompet]').onchange = (e) => { fDompet = e.target.value; gambar(); };
  el.querySelector('[data-ekspor]').onclick = () => bukaEkspor(navPeriode(geser).p);
  pasangKlikTransaksi(el.querySelector('[data-daftar]'));
  gambar();
}
