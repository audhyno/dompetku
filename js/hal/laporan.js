import { esc, ikon, hariIni, selisihHari } from '../util.js';
import { state, kategori } from '../data.js';
import { transaksiPeriode, ringkasan, perKategori, kumulatif, tren } from '../hitung.js';
import { uang, navPeriode, baris } from '../bersama.js';
import { grafikLaju, grafikTren, tabelTren, peringkatKategori } from '../grafik.js';
import { pasangKlikTransaksi } from '../form.js';
import { bukaEkspor } from '../ekspor.js';

let geser = 0, jenisKat = 'keluar', modeTren = 'grafik';
let lepas = []; // pembersih grafik (ResizeObserver) dari render terakhir
const bersihkan = () => { lepas.forEach((f) => f()); lepas = []; };

export function render(el) {
  bersihkan();
  const S = state();
  const { p, html } = navPeriode(geser);
  const hari = hariIni();
  const list = transaksiPeriode(S, p);
  const r = ringkasan(list);
  const kini = geser === 0;
  const hariBerjalan = kini ? selisihHari(p.mulai, hari) + 1 : p.hari;
  const rata = r.keluar / Math.max(1, hariBerjalan);
  const rasioTabung = r.masuk > 0 ? r.selisih / r.masuk : null;
  const kat = perKategori(list, jenisKat);
  const dataTren = tren(S, 6, S.pengaturan.awalPeriode, p.mulai);
  const terbesar = list.filter((t) => t.jenis === 'keluar').sort((a, b) => b.jumlah - a.jumlah).slice(0, 5);
  const perDompet = S.dompet.map((d) => {
    let m = 0, k = 0;
    for (const t of list) {
      if (t.jenis === 'masuk' && t.dompet === d.id) m += t.jumlah;
      if (t.jenis === 'keluar' && t.dompet === d.id) k += t.jumlah;
    }
    return { d, m, k };
  }).filter((x) => x.m || x.k);

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Laporan</h1><p class="redup">${esc(p.label)}${kini ? ` · hari ke-${hariBerjalan} dari ${p.hari}` : ''}</p></div>
    <div class="aksi-kepala"><button type="button" class="btn kaca" data-ekspor>${ikon('unduh')}<span class="lbl-lebar">Ekspor</span></button></div></header>
  <div data-nav>${html}</div>
  <div class="ubin-grid">
    <div class="ubin"><small>Pemasukan</small><b class="masuk">${uang(r.masuk)}</b></div>
    <div class="ubin"><small>Pengeluaran</small><b class="keluar">${uang(r.keluar)}</b></div>
    <div class="ubin"><small>Selisih</small><b class="${r.selisih < 0 ? 'minus' : ''}">${uang(r.selisih, { tanda: true })}</b></div>
    <div class="ubin"><small>Rata-rata keluar/hari</small><b>${uang(rata)}</b></div>
    <div class="ubin"><small>Porsi ditabung</small><b>${rasioTabung === null ? '–' : Math.round(rasioTabung * 100) + '%'}</b><span class="kecil redup">${rasioTabung === null ? 'belum ada pemasukan' : rasioTabung >= 0.2 ? 'sehat (≥ 20%)' : rasioTabung >= 0 ? 'coba naikkan ke 20%' : 'pengeluaran > pemasukan'}</span></div>
  </div>

  <div class="grid-2">
    <section class="kartu"><div class="judul-seksi dalam"><h2>Laju pengeluaran</h2>${S.anggaran.total ? '' : '<a href="#/anggaran">Pasang anggaran</a>'}</div>
      ${r.keluar ? '<div data-laju></div>' : '<p class="redup kecil">Belum ada pengeluaran di periode ini.</p>'}
      ${S.anggaran.total && r.keluar ? `<p class="kecil redup">${ikon('info')} Garis putus-putus = jatah ideal kalau anggaran dipakai rata tiap hari. Di atas garis berarti lebih boros dari rencana.</p>` : ''}
    </section>
    <section class="kartu"><div class="judul-seksi dalam"><h2>Per kategori</h2>
      <div class="segmen kecil" data-jkat><button type="button" data-v="keluar" aria-selected="${jenisKat === 'keluar'}">Keluar</button><button type="button" data-v="masuk" aria-selected="${jenisKat === 'masuk'}">Masuk</button></div></div>
      ${kat.length ? peringkatKategori(kat, { jenis: jenisKat, total: jenisKat === 'keluar' ? r.keluar : r.masuk, batas: 8, kategoriFn: kategori }) : `<p class="redup kecil">Belum ada ${jenisKat === 'keluar' ? 'pengeluaran' : 'pemasukan'} di periode ini.</p>`}
    </section>
  </div>

  <section class="kartu"><div class="judul-seksi dalam"><h2>Tren 6 periode</h2>
    <div class="segmen kecil" data-mtren><button type="button" data-v="grafik" aria-selected="${modeTren === 'grafik'}">${ikon('grafik')}Grafik</button><button type="button" data-v="tabel" aria-selected="${modeTren === 'tabel'}">${ikon('tabel')}Tabel</button></div></div>
    ${modeTren === 'grafik' ? '<div data-tren></div>' : tabelTren(dataTren)}
  </section>

  <div class="grid-2">
    <section class="kartu"><div class="judul-seksi dalam"><h2>Pengeluaran terbesar</h2></div>
      <div class="daftar-trx" data-besar>${terbesar.length ? terbesar.map((t) => baris(t, { tanggal: true })).join('') : '<p class="redup kecil">Belum ada.</p>'}</div></section>
    <section class="kartu"><div class="judul-seksi dalam"><h2>Per dompet</h2></div>
      ${perDompet.length ? `<div class="tabel-wrap"><table><thead><tr><th>Dompet</th><th class="kanan">Masuk</th><th class="kanan">Keluar</th></tr></thead><tbody>${perDompet.map(({ d, m, k }) => `<tr><td><i class="titik" style="--w:${d.warna}"></i>${esc(d.nama)}</td><td class="kanan">${uang(m)}</td><td class="kanan">${uang(k)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="redup kecil">Belum ada.</p>'}</section>
  </div>`;

  el.querySelector('[data-nav]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-geser]'); if (!b) return;
    const g = Number(b.dataset.geser);
    geser = g === 0 ? 0 : Math.min(0, geser + g);
    render(el);
  });
  el.querySelector('[data-jkat]').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; jenisKat = b.dataset.v; render(el); };
  el.querySelector('[data-mtren]').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; modeTren = b.dataset.v; render(el); };
  el.querySelector('[data-ekspor]').onclick = () => bukaEkspor(p);
  const laju = el.querySelector('[data-laju]');
  if (laju) lepas.push(grafikLaju(laju, { kum: kumulatif(list, p, kini ? hari : p.akhir), p, batas: S.anggaran.total || 0, hariIniIso: hari }));
  const tr = el.querySelector('[data-tren]');
  if (tr) lepas.push(grafikTren(tr, dataTren));
  pasangKlikTransaksi(el.querySelector('[data-besar]'));
  return bersihkan;
}
