import { esc, ikon, modal, toast, konfirmasi, bacaAngka, angka, hariIni, jamSekarang, uid, rupiah } from '../util.js';
import { state, simpan, tambahTransaksi } from '../data.js';
import { saldoDompet, totalSaldo } from '../hitung.js';
import { uang, JENIS_DOMPET, kosong, baris } from '../bersama.js';
import { bukaForm, pasangKlikTransaksi } from '../form.js';

const WARNA = ['#00b894', '#257de0', '#6a4ce2', '#f47230', '#ee7fac', '#f2a600', '#008a17', '#ec4647', '#0e7c66', '#8a8f98'];
let lihatArsip = false;

export function render(el) {
  const S = state();
  const saldo = saldoDompet(S);
  const aktif = S.dompet.filter((d) => !d.arsip);
  const arsip = S.dompet.filter((d) => d.arsip);
  const total = totalSaldo(S);
  const positif = aktif.reduce((s, d) => s + Math.max(0, saldo.get(d.id) || 0), 0);
  const utang = aktif.reduce((s, d) => s + Math.min(0, saldo.get(d.id) || 0), 0);

  const kartu = (d) => {
    const v = saldo.get(d.id) || 0;
    const [jn, em] = JENIS_DOMPET[d.jenis] || JENIS_DOMPET.lain;
    const n = S.transaksi.filter((t) => t.dompet === d.id || t.ke === d.id).length;
    const porsi = positif > 0 && v > 0 ? v / positif : 0;
    return `<button type="button" class="kartu-dompet ${d.arsip ? 'diarsip' : ''}" data-dompet="${esc(d.id)}" style="--w:${d.warna}">
      <span class="kd-atas"><span class="gel" style="--w:${d.warna}">${esc(d.emoji || em)}</span><span class="tengah"><b>${esc(d.nama)}</b><small>${esc(jn)} · ${n} transaksi</small></span>${ikon('kanan')}</span>
      <span class="kd-saldo ${v < 0 ? 'minus' : ''}">${uang(v)}</span>
      ${d.arsip ? '<span class="lencana">Diarsipkan</span>' : `<span class="bilah tipis"><i style="width:${(porsi * 100).toFixed(1)}%;background:${d.warna}"></i></span>`}
    </button>`;
  };

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Dompet</h1><p class="redup">Tunai, rekening, e-wallet, kartu kredit</p></div>
    <div class="aksi-kepala"><button type="button" class="btn kaca" data-transfer>${ikon('transfer')}<span class="lbl-lebar">Transfer</span></button><button type="button" class="btn utama" data-baru>${ikon('tambah')}<span>Dompet</span></button></div></header>
  <section class="kartu ringkas-dompet">
    <div><span class="redup kecil">Total saldo</span><b class="besar">${uang(total)}</b></div>
    ${utang < 0 ? `<div><span class="redup kecil">Aset</span><b>${uang(positif)}</b></div><div><span class="redup kecil">Utang kartu/minus</span><b class="minus">${uang(utang)}</b></div>` : `<div><span class="redup kecil">Dompet aktif</span><b>${aktif.length}</b></div>`}
  </section>
  ${aktif.length ? `<div class="grid-dompet">${aktif.map(kartu).join('')}</div>` : kosong('dompet', 'Belum ada dompet', 'Tambahkan tempat uangmu disimpan: tunai, rekening, atau e-wallet.')}
  ${arsip.length ? `<button type="button" class="btn polos lebar" data-arsip>${ikon('arsip')}${lihatArsip ? 'Sembunyikan' : 'Lihat'} ${arsip.length} dompet diarsipkan</button>${lihatArsip ? `<div class="grid-dompet">${arsip.map(kartu).join('')}</div>` : ''}` : ''}
  <p class="kecil redup catatan-bawah">${ikon('info')} Saldo dihitung dari saldo awal + semua transaksi. Kalau beda dengan saldo asli, buka dompetnya lalu pilih <b>Sesuaikan saldo</b>.</p>`;

  el.querySelector('[data-baru]').onclick = () => bukaDompet();
  el.querySelector('[data-transfer]').onclick = () => {
    if (aktif.length < 2) { toast('Butuh minimal 2 dompet untuk transfer'); return; }
    bukaForm(null, { jenis: 'transfer' });
  };
  el.querySelector('[data-arsip]')?.addEventListener('click', () => { lihatArsip = !lihatArsip; render(el); });
  el.querySelectorAll('[data-dompet]').forEach((b) => b.onclick = () => detail(S.dompet.find((d) => d.id === b.dataset.dompet)));

  // #/dompet?baru → langsung buka form tambah
  if (location.hash.includes('?baru')) {
    history.replaceState(null, '', '#/dompet');
    setTimeout(() => bukaDompet(), 60);
  }
}

function detail(d) {
  const S = state();
  const v = saldoDompet(S).get(d.id) || 0;
  const terkait = S.transaksi.filter((t) => t.dompet === d.id || t.ke === d.id).sort((a, b) => (b.tanggal + (b.jam || '')).localeCompare(a.tanggal + (a.jam || '')) || b.dibuat - a.dibuat);
  const [jn, em] = JENIS_DOMPET[d.jenis] || JENIS_DOMPET.lain;
  const m = modal(d.nama, `
    <div class="detail-dompet" style="--w:${d.warna}"><span class="gel besar" style="--w:${d.warna}">${esc(d.emoji || em)}</span><div><small class="redup">${esc(jn)}</small><b class="besar ${v < 0 ? 'minus' : ''}">${uang(v)}</b></div></div>
    <div class="baris-tombol">
      <button type="button" class="btn" data-catat>${ikon('keluar')}Catat</button>
      <button type="button" class="btn" data-tf ${S.dompet.filter((x) => !x.arsip).length < 2 || d.arsip ? 'disabled' : ''}>${ikon('transfer')}Transfer</button>
      <button type="button" class="btn" data-sesuai>${ikon('pensil')}Sesuaikan saldo</button>
    </div>
    <div class="judul-seksi"><h3>Riwayat</h3><span class="kecil redup">${terkait.length} transaksi</span></div>
    <div class="daftar" data-riwayat>${terkait.length ? terkait.slice(0, 40).map((t) => baris(t, { tanggal: true })).join('') : '<p class="redup kecil">Belum ada transaksi.</p>'}</div>
    ${terkait.length > 40 ? '<p class="kecil redup">Menampilkan 40 terbaru. Lihat semua di halaman Transaksi (filter dompet).</p>' : ''}`,
  { kelas: 'lembar', kaki: `<button type="button" class="btn" data-ubah>${ikon('pensil')}Ubah</button><button type="button" class="btn" data-arsipkan>${ikon('arsip')}${d.arsip ? 'Aktifkan lagi' : 'Arsipkan'}</button><button type="button" class="btn bahaya-garis" data-hapus>${ikon('hapus')}<span>Hapus</span></button>` });
  pasangKlikTransaksi(m.querySelector('[data-riwayat]'));
  m.querySelector('[data-riwayat]').addEventListener('click', (e) => { if (e.target.closest('[data-trx]')) m.close(); }, true);
  m.querySelector('[data-catat]').onclick = () => { m.close(); bukaForm(null, { dompet: d.id }); };
  m.querySelector('[data-tf]').onclick = () => { m.close(); bukaForm(null, { jenis: 'transfer', dompet: d.id }); };
  m.querySelector('[data-sesuai]').onclick = () => { m.close(); sesuaikan(d, v); };
  m.querySelector('[data-ubah]').onclick = () => { m.close(); bukaDompet(d); };
  m.querySelector('[data-arsipkan]').onclick = () => {
    if (!d.arsip && S.dompet.filter((x) => !x.arsip).length <= 1) { toast('Minimal harus ada 1 dompet aktif'); return; }
    d.arsip = !d.arsip; simpan(); m.close();
    toast(d.arsip ? `${d.nama} diarsipkan. Saldonya tidak dihitung di total.` : `${d.nama} aktif lagi`);
  };
  m.querySelector('[data-hapus]').onclick = async () => {
    if (terkait.length) {
      toast(`Tidak bisa dihapus: ada ${terkait.length} transaksi. Arsipkan saja supaya riwayat tetap utuh.`, { jenis: 'peringatan' });
      return;
    }
    if (S.dompet.length <= 1) { toast('Minimal harus ada 1 dompet'); return; }
    if (!(await konfirmasi(`Hapus dompet "${d.nama}"?`, { ya: 'Hapus' }))) return;
    S.dompet = S.dompet.filter((x) => x.id !== d.id);
    S.rutin = S.rutin.filter((r) => r.dompet !== d.id && r.ke !== d.id);
    simpan(); m.close(); toast('Dompet dihapus');
  };
}

function sesuaikan(d, sekarang) {
  const m = modal('Sesuaikan saldo', `
    <p class="redup kecil">Masukkan saldo <b>sebenarnya</b> di ${esc(d.nama)} sekarang. Selisihnya dicatat sebagai penyesuaian (tidak dihitung sebagai pemasukan/pengeluaran).</p>
    <label class="bidang"><span>Saldo tercatat</span><b>${esc(rupiah(sekarang))}</b></label>
    <label class="bidang"><span>Saldo sebenarnya</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-v value="${angka(sekarang)}" autocomplete="off"></div></label>
    <p class="kecil" data-selisih></p>`,
  { kelas: 'kecil', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-ok>Simpan</button>' });
  const i = m.querySelector('[data-v]'), sel = m.querySelector('[data-selisih]');
  const baca = () => { const neg = /^\s*[-−]/.test(i.value); const v = bacaAngka(i.value.replace(/[-−]/g, '')) || 0; return neg ? -v : v; };
  const tampil = () => { const s = baca() - sekarang; sel.textContent = s ? `Selisih ${rupiah(s, { tanda: true })}` : 'Tidak ada selisih'; sel.className = 'kecil ' + (s > 0 ? 'teks-masuk' : s < 0 ? 'teks-keluar' : 'redup'); };
  i.oninput = () => {
    const neg = /^\s*[-−]/.test(i.value), angkaSaja = i.value.replace(/[^\d]/g, '');
    i.value = (neg ? '−' : '') + (angkaSaja ? Number(angkaSaja).toLocaleString('id-ID') : '');
    tampil();
  };
  tampil();
  setTimeout(() => { i.focus(); i.select(); }, 60);
  const ok = () => {
    const s = baca() - sekarang;
    if (!s) { m.close(); return; }
    tambahTransaksi({ jenis: 'sesuai', jumlah: s, dompet: d.id, tanggal: hariIni(), jam: jamSekarang(), catatan: 'Penyesuaian saldo' });
    m.close(); toast(`Saldo ${d.nama} disesuaikan`);
  };
  i.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  m.querySelector('[data-ok]').onclick = ok;
}

export function bukaDompet(d = null) {
  const S = state();
  const f = d ? { ...d } : { nama: '', jenis: 'bank', saldoAwal: 0, warna: WARNA[S.dompet.length % WARNA.length], emoji: '' };
  const m = modal(d ? 'Ubah dompet' : 'Dompet baru', `
    <label class="bidang"><span>Nama</span><input type="text" data-nama maxlength="40" value="${esc(f.nama)}" placeholder="mis. BCA, GoPay, Dompet harian" autocomplete="off" required></label>
    <div class="bidang"><span>Jenis</span><div class="pilihan-chip" data-jenis>${Object.entries(JENIS_DOMPET).map(([k, [n, e]]) => `<button type="button" class="chip" data-v="${k}" aria-pressed="${f.jenis === k}">${e} ${n}</button>`).join('')}</div></div>
    ${d ? '' : `<label class="bidang"><span>Saldo saat ini</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-saldo placeholder="0" autocomplete="off"></div><small class="redup">Untuk kartu kredit, isi tagihan berjalan dengan tanda minus (mis. −1.500.000).</small></label>`}
    <div class="bidang"><span>Warna</span><div class="pilihan-warna" data-warna>${WARNA.map((w) => `<button type="button" style="--w:${w}" data-v="${w}" aria-pressed="${f.warna === w}" aria-label="Warna ${w}"></button>`).join('')}</div></div>
    <label class="bidang"><span>Emoji (opsional)</span><input type="text" data-emoji maxlength="4" value="${esc(f.emoji || '')}" placeholder="${(JENIS_DOMPET[f.jenis] || JENIS_DOMPET.lain)[1]}"></label>`,
  { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-ok>${d ? 'Simpan' : 'Tambah'}</button>` });
  const pilih = (wadah, kunci) => m.querySelector(wadah).addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    f[kunci] = b.dataset.v;
    m.querySelectorAll(wadah + ' [data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (kunci === 'jenis') m.querySelector('[data-emoji]').placeholder = JENIS_DOMPET[f.jenis][1];
  });
  pilih('[data-jenis]', 'jenis'); pilih('[data-warna]', 'warna');
  const sInp = m.querySelector('[data-saldo]');
  if (sInp) sInp.oninput = () => { const neg = /^\s*[-−]/.test(sInp.value), a = sInp.value.replace(/[^\d]/g, ''); sInp.value = (neg ? '−' : '') + (a ? Number(a).toLocaleString('id-ID') : ''); };
  setTimeout(() => m.querySelector('[data-nama]').focus(), 60);
  const ok = () => {
    const nama = m.querySelector('[data-nama]').value.trim();
    if (!nama) { m.querySelector('[data-nama]').focus(); toast('Isi nama dompet dulu'); return; }
    const emoji = m.querySelector('[data-emoji]').value.trim();
    if (d) Object.assign(d, { nama, jenis: f.jenis, warna: f.warna, emoji });
    else {
      const neg = /^\s*[-−]/.test(sInp.value), v = bacaAngka(sInp.value.replace(/[-−]/g, '')) || 0;
      S.dompet.push({ id: uid(), nama, jenis: f.jenis, saldoAwal: neg ? -v : v, warna: f.warna, emoji, arsip: false });
    }
    simpan(); m.close(); toast(d ? 'Dompet disimpan' : `Dompet ${nama} ditambahkan`);
  };
  m.querySelector('[data-nama]').onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  m.querySelector('[data-ok]').onclick = ok;
}
