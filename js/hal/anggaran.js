import { esc, ikon, angka, bacaAngka, hariIni, selisihHari, toast, modal, rupiah } from '../util.js';
import { state, simpan } from '../data.js';
import { transaksiPeriode, perKategori, ringkasan, statusAnggaran, rataRataKategori } from '../hitung.js';
import { uang, navPeriode, bilahStatus } from '../bersama.js';

let geser = 0;

export function render(el) {
  const S = state();
  const { p, html } = navPeriode(geser);
  const list = transaksiPeriode(S, p);
  const perKat = new Map(perKategori(list, 'keluar'));
  const keluar = ringkasan(list).keluar;
  const kini = geser === 0;
  const sisaHari = kini ? selisihHari(hariIni(), p.akhir) + 1 : 0;
  const katKeluar = S.kategori.filter((k) => k.jenis === 'keluar' && !k.arsip);
  const adaBatas = katKeluar.filter((k) => S.anggaran.kategori[k.id] > 0);
  const tanpa = katKeluar.filter((k) => !(S.anggaran.kategori[k.id] > 0));
  const jumlahKat = adaBatas.reduce((s, k) => s + S.anggaran.kategori[k.id], 0);
  const tot = S.anggaran.total > 0 ? statusAnggaran(S.anggaran.total, keluar) : null;

  const inputNominal = (attr, v) => `<input type="text" data-fokus="${esc(attr)}" inputmode="numeric" class="input-rp" ${attr} value="${v > 0 ? angka(v) : ''}" placeholder="0" aria-label="Batas anggaran">`;
  const kartuKat = (k) => {
    const v = S.anggaran.kategori[k.id] || 0;
    const st = statusAnggaran(v, perKat.get(k.id) || 0);
    return `<div class="ang-item ${v > 0 ? '' : 'tanpa'}">
      <div class="ang-kepala"><span class="gel" style="--w:${k.warna}">${esc(k.emoji)}</span><div class="tengah"><b>${esc(k.nama)}</b><small>Terpakai ${uang(st.terpakai)}${v > 0 ? ` · ${st.sisa >= 0 ? 'sisa ' + uang(st.sisa) : 'lewat ' + uang(-st.sisa)}` : ''}</small></div>
        <label class="rp-kecil"><span>Rp</span>${inputNominal(`data-kat="${esc(k.id)}"`, v)}</label></div>
      ${v > 0 ? bilahStatus(st) : ''}
    </div>`;
  };

  el.innerHTML = `<div class="akar">
  <header class="kepala-hal"><div><h1>Anggaran</h1><p class="redup">Batas belanja yang berulang tiap periode</p></div>
    <div class="aksi-kepala"><button type="button" class="btn kaca" data-saran>${ikon('kilat')}<span class="lbl-lebar">Isi otomatis</span></button></div></header>
  <div data-nav>${html}</div>
  <section class="kartu ang-total">
    <div class="ang-kepala"><span class="gel besar" style="--w:#0e9f6e">${ikon('target')}</span><div class="tengah"><b>Total pengeluaran per periode</b><small>${tot ? `Terpakai ${uang(tot.terpakai)} dari ${uang(tot.batas)}` : 'Belum diatur (opsional)'}</small></div>
      <label class="rp-kecil"><span>Rp</span>${inputNominal('data-total', S.anggaran.total)}</label></div>
    ${tot ? bilahStatus(tot) : ''}
    ${tot && kini && tot.sisa > 0 ? `<p class="kecil redup">${ikon('info')}<span>Supaya aman, belanja maksimal <b>${uang(tot.sisa / Math.max(1, sisaHari))}</b> per hari untuk ${sisaHari} hari tersisa.</span></p>` : ''}
    ${jumlahKat > 0 && S.anggaran.total > 0 && jumlahKat > S.anggaran.total ? `<p class="kecil peringatan-teks">${ikon('peringatan')}<span>Jumlah anggaran per kategori (${uang(jumlahKat)}) melebihi total (${uang(S.anggaran.total)}).</span></p>` : ''}
  </section>
  ${adaBatas.length ? `<div class="judul-seksi"><h2>Per kategori</h2><span class="kecil redup">${adaBatas.length} kategori · ${uang(jumlahKat)}</span></div><div class="kartu daftar-ang">${adaBatas.sort((a, b) => statusAnggaran(S.anggaran.kategori[b.id], perKat.get(b.id) || 0).rasio - statusAnggaran(S.anggaran.kategori[a.id], perKat.get(a.id) || 0).rasio).map(kartuKat).join('')}</div>` : ''}
  <div class="judul-seksi"><h2>${adaBatas.length ? 'Kategori lain' : 'Atur per kategori'}</h2><span class="kecil redup">isi nominal untuk memasang batas</span></div>
  <div class="kartu daftar-ang">${tanpa.map(kartuKat).join('')}</div></div>`;
  const akar = el.firstElementChild;

  el.querySelector('[data-nav]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-geser]'); if (!b) return;
    const g = Number(b.dataset.geser);
    geser = g === 0 ? 0 : Math.min(0, geser + g);
    render(el);
  });
  // simpan saat selesai mengetik; format ribuan saat mengetik
  akar.addEventListener('input', (e) => {
    const i = e.target.closest('.input-rp'); if (!i) return;
    const mentah = i.value.replace(/[^\d]/g, '');
    i.value = mentah ? Number(mentah).toLocaleString('id-ID') : '';
  });
  akar.addEventListener('change', (e) => {
    const i = e.target.closest('.input-rp'); if (!i) return;
    const v = bacaAngka(i.value) || 0;
    if (i.dataset.total !== undefined) S.anggaran.total = v;
    else if (i.dataset.kat) { if (v > 0) S.anggaran.kategori[i.dataset.kat] = v; else delete S.anggaran.kategori[i.dataset.kat]; }
    simpan();
    toast(v > 0 ? `Anggaran ${rupiah(v)} disimpan` : 'Anggaran dihapus');
  });
  akar.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.input-rp')) e.target.blur(); });

  el.querySelector('[data-saran]').onclick = () => {
    const rata = rataRataKategori(S, S.pengaturan.awalPeriode, hariIni(), 3);
    const daftar = [...rata].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (!daftar.length) { toast('Butuh data pengeluaran minimal 1 periode sebelumnya'); return; }
    const bulat = (v) => Math.ceil(v / 10000) * 10000;
    const d = modal('Isi anggaran otomatis', `<p class="redup kecil">Berdasarkan rata-rata pengeluaran 3 periode terakhir, dibulatkan ke atas per Rp10.000. Centang yang mau dipakai.</p>
      <div class="daftar-cek">${daftar.map(([id, v]) => { const k = S.kategori.find((x) => x.id === id); return k ? `<label class="cek-baris"><input type="checkbox" data-id="${esc(id)}" data-v="${bulat(v)}" checked><span class="gel kecil" style="--w:${k.warna}">${esc(k.emoji)}</span><span class="tengah">${esc(k.nama)}</span><b>${esc(rupiah(bulat(v)))}</b></label>` : ''; }).join('')}</div>
      <label class="cek-baris"><input type="checkbox" data-pakai-total checked><span class="tengah">Pasang total = jumlah di atas</span></label>`,
    { kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-pakai>Pakai</button>' });
    d.querySelector('[data-pakai]').onclick = () => {
      let jml = 0;
      d.querySelectorAll('[data-id]').forEach((c) => { if (c.checked) { S.anggaran.kategori[c.dataset.id] = Number(c.dataset.v); jml += Number(c.dataset.v); } });
      if (d.querySelector('[data-pakai-total]').checked && jml) S.anggaran.total = jml;
      simpan(); d.close(); toast('Anggaran diisi dari rata-rata');
    };
  };
}
