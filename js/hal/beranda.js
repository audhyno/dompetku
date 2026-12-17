import { esc, ikon, hariIni, tambahHari, selisihHari, labelTanggal, BULAN, HARI, keTanggal } from '../util.js';
import { state, simpan, kategori, pinAktif } from '../data.js';
import { saldoDompet, periode, transaksiPeriode, ringkasan, perKategori, anggaranPeriode, berikutnya, statusTabungan, kumulatif } from '../hitung.js';
import { uang, baris, bilahStatus, JENIS_DOMPET, kosong } from '../bersama.js';
import { bukaForm, pasangKlikTransaksi } from '../form.js';
import { peringkatKategori } from '../grafik.js';
import { kunci } from '../app.js';

function sapaan() {
  const j = new Date().getHours();
  return j < 4 ? 'Selamat malam' : j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam';
}

export function render(el) {
  const S = state();
  const hari = hariIni();
  const p = periode(hari, S.pengaturan.awalPeriode);
  const list = transaksiPeriode(S, p);
  const r = ringkasan(list);
  const saldo = saldoDompet(S);
  const aktif = S.dompet.filter((d) => !d.arsip);
  const total = aktif.reduce((s, d) => s + (saldo.get(d.id) || 0), 0);
  const ang = anggaranPeriode(S, p);
  const katKeluar = perKategori(list, 'keluar');
  const terbaru = [...S.transaksi].sort((a, b) => (b.tanggal + (b.jam || '')).localeCompare(a.tanggal + (a.jam || '')) || b.dibuat - a.dibuat).slice(0, 6);

  // Wawasan: bandingkan pengeluaran sampai hari ini vs periode lalu di hari ke-sama
  const hariKe = selisihHari(p.mulai, hari) + 1;
  const lalu = periode(hari, S.pengaturan.awalPeriode, -1);
  const kumLalu = kumulatif(transaksiPeriode(S, lalu), lalu, tambahHari(lalu.mulai, hariKe - 1));
  const keluarLalu = kumLalu.length ? kumLalu[kumLalu.length - 1].total : 0;
  const rataHarian = r.keluar / Math.max(1, hariKe);
  let wawasan = '';
  if (r.keluar > 0 && keluarLalu > 0) {
    const beda = (r.keluar - keluarLalu) / keluarLalu;
    wawasan = Math.abs(beda) < 0.05 ? `Pengeluaran kamu mirip periode lalu di hari yang sama.`
      : beda > 0 ? `Pengeluaran <b>${Math.round(beda * 100)}% lebih tinggi</b> dibanding periode lalu di hari ke-${hariKe}.`
        : `Mantap! Pengeluaran <b>${Math.round(-beda * 100)}% lebih hemat</b> dibanding periode lalu di hari ke-${hariKe}.`;
  }

  // Rutin 7 hari ke depan
  const mendatang = S.rutin.filter((x) => x.aktif).map((x) => {
    const dari = [tambahHari(hari, 1), x.terakhir ? tambahHari(x.terakhir, 1) : x.mulai].sort().pop();
    return { x, tgl: berikutnya(x, dari) };
  }).filter((o) => o.tgl <= tambahHari(hari, 7) && (!o.x.sampai || o.tgl <= o.x.sampai)).sort((a, b) => a.tgl.localeCompare(b.tgl));
  const tabungan = S.tabungan.filter((g) => !g.arsip && !statusTabungan(S, g, hari).tercapai).slice(0, 3);
  const sisaHari = selisihHari(hari, p.akhir) + 1;
  const sisaAnggaran = ang.total ? ang.total.sisa : null;

  el.innerHTML = `
  <header class="kepala-hal beranda-kepala">
    <div><p class="alis">${esc(`${HARI[keTanggal(hari).getDay()]}, ${keTanggal(hari).getDate()} ${BULAN[keTanggal(hari).getMonth()]}`)}${S.pengaturan.awalPeriode !== 1 ? ` · periode ${esc(p.label)}` : ''}</p><h1>${sapaan()} 👋</h1></div>
    <div class="aksi-kepala">
      <button type="button" class="btn ikon kaca" data-sembunyi aria-label="${S.pengaturan.sembunyi ? 'Tampilkan saldo' : 'Sembunyikan saldo'}" title="Mode privasi">${ikon(S.pengaturan.sembunyi ? 'mataTutup' : 'mata')}</button>
      ${pinAktif() ? `<button type="button" class="btn ikon kaca" data-kunci aria-label="Kunci sekarang" title="Kunci">${ikon('gembok')}</button>` : ''}
    </div>
  </header>

  <section class="kartu-saldo">
    <div class="ks-atas"><span>Total saldo</span><span class="ks-chip">${aktif.length} dompet</span></div>
    <div class="ks-nilai">${uang(total)}</div>
    <div class="ks-bawah">
      <div><span class="ks-ikon masuk">${ikon('masuk')}</span><div><small>Pemasukan</small><b>${uang(r.masuk)}</b></div></div>
      <div><span class="ks-ikon keluar">${ikon('keluar')}</span><div><small>Pengeluaran</small><b>${uang(r.keluar)}</b></div></div>
    </div>
    ${sisaAnggaran !== null ? `<div class="ks-anggaran">${sisaAnggaran >= 0 ? `Sisa anggaran <b>${uang(sisaAnggaran)}</b> · ± ${uang(sisaAnggaran / Math.max(1, sisaHari))}/hari selama ${sisaHari} hari` : `Anggaran periode ini lewat <b>${uang(-sisaAnggaran)}</b>`}</div>` : ''}
  </section>

  <div class="aksi-cepat">
    <button type="button" data-cepat="keluar"><span class="ac-ikon keluar">${ikon('keluar')}</span>Keluar</button>
    <button type="button" data-cepat="masuk"><span class="ac-ikon masuk">${ikon('masuk')}</span>Masuk</button>
    <button type="button" data-cepat="transfer"><span class="ac-ikon transfer">${ikon('transfer')}</span>Transfer</button>
    <a href="#/tabungan"><span class="ac-ikon tabung">🐷</span>Tabung</a>
  </div>

  <div class="judul-seksi"><h2>Dompet</h2><a href="#/dompet">Kelola</a></div>
  <div class="dompet-gulir">
    ${aktif.map((d) => `<a class="dompet-kartu" href="#/dompet" style="--w:${d.warna}"><span class="dk-emo">${esc(d.emoji || JENIS_DOMPET[d.jenis]?.[1] || '👛')}</span><span class="dk-nama">${esc(d.nama)}</span><b class="${(saldo.get(d.id) || 0) < 0 ? 'minus' : ''}">${uang(saldo.get(d.id) || 0)}</b></a>`).join('')}
    <a class="dompet-kartu tambah" href="#/dompet?baru">${ikon('tambah')}<span>Tambah dompet</span></a>
  </div>

  <div class="grid-beranda">
    <div class="tumpuk">
      ${wawasan || r.keluar ? `<div class="kartu wawasan">${ikon('kilat')}<div><p>${wawasan || 'Catat terus pengeluaranmu supaya ada perbandingan dengan periode lalu.'}</p><p class="kecil redup">Rata-rata ${uang(rataHarian)}/hari di periode ini.</p></div></div>` : ''}
      <section class="kartu">
        <div class="judul-seksi dalam"><h2>Anggaran</h2><a href="#/anggaran">${ang.total || ang.kat.length ? 'Atur' : 'Buat'}</a></div>
        ${ang.total || ang.kat.length ? `
          ${ang.total ? `<div class="ang-baris utama"><div class="ang-atas"><span>Total periode ini</span><span>${uang(ang.total.terpakai)} <small>/ ${uang(ang.total.batas)}</small></span></div>${bilahStatus(ang.total)}</div>` : ''}
          ${ang.kat.slice(0, 3).map((a) => { const k = kategori(a.id); return `<div class="ang-baris"><div class="ang-atas"><span>${esc(k?.emoji || '')} ${esc(k?.nama || '?')}</span><span>${uang(a.terpakai)} <small>/ ${uang(a.batas)}</small></span></div>${bilahStatus(a)}</div>`; }).join('')}`
    : `<p class="redup kecil">Tentukan batas belanja per bulan atau per kategori. Nanti kamu diingatkan kalau hampir habis.</p><a class="btn" href="#/anggaran">${ikon('target')}Buat anggaran</a>`}
      </section>
      <section class="kartu">
        <div class="judul-seksi dalam"><h2>Pengeluaran terbesar</h2><a href="#/laporan">Laporan</a></div>
        ${katKeluar.length ? peringkatKategori(katKeluar, { total: r.keluar, batas: 5, kategoriFn: kategori }) : '<p class="redup kecil">Belum ada pengeluaran di periode ini.</p>'}
      </section>
    </div>
    <div class="tumpuk">
      <section class="kartu">
        <div class="judul-seksi dalam"><h2>Transaksi terakhir</h2><a href="#/transaksi">Semua</a></div>
        <div class="daftar-trx" data-daftar>${terbaru.length ? terbaru.map((t) => baris(t, { tanggal: true })).join('') : kosong('daftar', 'Belum ada transaksi', 'Tekan tombol + untuk mencatat pengeluaran atau pemasukan pertamamu.')}</div>
      </section>
      ${mendatang.length ? `<section class="kartu"><div class="judul-seksi dalam"><h2>Rutin 7 hari ke depan</h2><a href="#/rutin">Atur</a></div>
        <div class="daftar-mini">${mendatang.map(({ x, tgl }) => `<div class="mini"><span class="gel" style="--w:${kategori(x.kategori)?.warna || '#257de0'}">${x.jenis === 'transfer' ? ikon('transfer') : esc(kategori(x.kategori)?.emoji || '🔁')}</span><span class="tengah"><b>${esc(x.nama || kategori(x.kategori)?.nama || 'Rutin')}</b><small>${esc(labelTanggal(tgl))}</small></span><span class="nominal ${x.jenis === 'masuk' ? 'masuk' : ''}">${uang(x.jumlah)}</span></div>`).join('')}</div></section>` : ''}
      ${tabungan.length ? `<section class="kartu"><div class="judul-seksi dalam"><h2>Target tabungan</h2><a href="#/tabungan">Semua</a></div>
        <div class="daftar-mini">${tabungan.map((g) => { const st = statusTabungan(S, g, hari); return `<a class="mini" href="#/tabungan"><span class="gel" style="--w:${g.warna}">${esc(g.emoji || '🎯')}</span><span class="tengah"><b>${esc(g.nama)}</b><span class="bilah aman tipis"><i style="width:${(st.persen * 100).toFixed(1)}%"></i></span></span><span class="persen">${Math.round(st.persen * 100)}%</span></a>`; }).join('')}</div></section>` : ''}
    </div>
  </div>`;

  pasangKlikTransaksi(el.querySelector('[data-daftar]'));
  el.querySelectorAll('[data-cepat]').forEach((b) => b.onclick = () => bukaForm(null, { jenis: b.dataset.cepat }));
  el.querySelector('[data-sembunyi]').onclick = () => { S.pengaturan.sembunyi = !S.pengaturan.sembunyi; simpan(); };
  el.querySelector('[data-kunci]')?.addEventListener('click', kunci);
}
