import { esc, ikon, modal, toast, konfirmasi, uid, hariIni } from '../util.js';
import { state, simpan } from '../data.js';
import { periode, transaksiPeriode, perKategori } from '../hitung.js';
import { uang } from '../bersama.js';

const WARNA = ['#f47230', '#00b894', '#257de0', '#f2a600', '#6a4ce2', '#008a17', '#ee7fac', '#ec4647', '#0e7c66', '#8a8f98'];
const EMOJI = ['🍜', '☕', '🛒', '🛵', '⛽', '🚌', '💡', '💧', '📶', '🏠', '🎮', '🎬', '💊', '🏥', '📚', '👕', '💇', '🐱', '👶', '🎁', '🤲', '🧾', '💳', '🏧', '✈️', '🏋️', '🍰', '🚬', '🧴', '🔧', '💼', '🏪', '💻', '💌', '📈', '✨'];
let tab = 'keluar';

export function render(el) {
  const S = state();
  const p = periode(hariIni(), S.pengaturan.awalPeriode);
  const bulanIni = new Map(perKategori(transaksiPeriode(S, p), tab));
  const jumlah = new Map();
  for (const t of S.transaksi) if (t.kategori) jumlah.set(t.kategori, (jumlah.get(t.kategori) || 0) + 1);
  const daftar = S.kategori.filter((k) => k.jenis === tab);
  const aktif = daftar.filter((k) => !k.arsip), arsip = daftar.filter((k) => k.arsip);

  const barisK = (k, i, arr) => `<div class="baris-kat ${k.arsip ? 'mati' : ''}">
    <button type="button" class="trx" data-k="${esc(k.id)}">
      <span class="gel" style="--w:${k.warna}">${esc(k.emoji)}</span>
      <span class="tengah"><span class="judul">${esc(k.nama)}</span><span class="sub">${jumlah.get(k.id) || 0} transaksi${bulanIni.get(k.id) ? ` · periode ini ${uang(bulanIni.get(k.id))}` : ''}${S.anggaran.kategori[k.id] ? ` · anggaran ${uang(S.anggaran.kategori[k.id])}` : ''}</span></span>
    </button>
    ${k.arsip ? '' : `<span class="urut"><button type="button" class="btn ikon polos" data-naik="${esc(k.id)}" aria-label="Naikkan ${esc(k.nama)}" ${i === 0 ? 'disabled' : ''}>${ikon('kiri', 'putar-90')}</button><button type="button" class="btn ikon polos" data-turun="${esc(k.id)}" aria-label="Turunkan ${esc(k.nama)}" ${i === arr.length - 1 ? 'disabled' : ''}>${ikon('kanan', 'putar-90')}</button></span>`}
  </div>`;

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Kategori</h1><p class="redup">Atur nama, ikon, warna, dan urutan</p></div>
    <div class="aksi-kepala"><button type="button" class="btn utama" data-baru>${ikon('tambah')}<span>Kategori</span></button></div></header>
  <div class="segmen" data-tab>${[['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']].map(([v, n]) => `<button type="button" data-v="${v}" aria-selected="${tab === v}">${n} <small>${S.kategori.filter((k) => k.jenis === v && !k.arsip).length}</small></button>`).join('')}</div>
  <div class="kartu daftar">${aktif.map(barisK).join('')}</div>
  ${arsip.length ? `<div class="judul-seksi"><h2>Diarsipkan</h2><span class="kecil redup">tidak muncul di pilihan, riwayat tetap ada</span></div><div class="kartu daftar">${arsip.map(barisK).join('')}</div>` : ''}
  <p class="kecil redup catatan-bawah">${ikon('info')} Urutan di sini dipakai sebagai cadangan. Di form catat, kategori yang paling sering kamu pakai otomatis muncul di depan.</p>`;

  el.querySelector('[data-tab]').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; tab = b.dataset.v; render(el); };
  el.querySelector('[data-baru]').onclick = () => bukaKategori(null, tab);
  el.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => bukaKategori(S.kategori.find((k) => k.id === b.dataset.k)));
  const geser = (id, arah) => {
    const urutan = S.kategori.filter((k) => k.jenis === tab && !k.arsip);
    const i = urutan.findIndex((k) => k.id === id), j = i + arah;
    if (j < 0 || j >= urutan.length) return;
    const a = S.kategori.indexOf(urutan[i]), b = S.kategori.indexOf(urutan[j]);
    [S.kategori[a], S.kategori[b]] = [S.kategori[b], S.kategori[a]];
    simpan();
  };
  el.querySelectorAll('[data-naik]').forEach((b) => b.onclick = () => geser(b.dataset.naik, -1));
  el.querySelectorAll('[data-turun]').forEach((b) => b.onclick = () => geser(b.dataset.turun, 1));
}

export function bukaKategori(k = null, jenis = 'keluar') {
  const S = state();
  const f = k ? { ...k } : { nama: '', jenis, emoji: jenis === 'masuk' ? '💼' : '🍜', warna: WARNA[S.kategori.length % WARNA.length] };
  const n = k ? S.transaksi.filter((t) => t.kategori === k.id).length : 0;
  const m = modal(k ? 'Ubah kategori' : 'Kategori baru', `
    <div class="pratinjau-kat"><span class="gel besar" data-pv style="--w:${f.warna}">${esc(f.emoji)}</span><b data-pvn>${esc(f.nama || 'Nama kategori')}</b></div>
    ${k ? '' : `<div class="segmen kecil" data-jenis>${[['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']].map(([v, nm]) => `<button type="button" data-v="${v}" aria-selected="${f.jenis === v}">${nm}</button>`).join('')}</div>`}
    <label class="bidang"><span>Nama</span><input type="text" data-nama maxlength="30" value="${esc(f.nama)}" placeholder="mis. Kopi, Bensin, Skincare" autocomplete="off"></label>
    <div class="bidang"><span>Ikon</span><div class="pilihan-emoji" data-emoji>${EMOJI.map((e) => `<button type="button" data-v="${e}" aria-pressed="${f.emoji === e}">${e}</button>`).join('')}</div>
      <label class="baris-input kecil"><span class="redup">atau ketik emoji lain</span><input type="text" data-emoji-bebas maxlength="4" value="${EMOJI.includes(f.emoji) ? '' : esc(f.emoji)}" placeholder="😀"></label></div>
    <div class="bidang"><span>Warna</span><div class="pilihan-warna" data-warna>${WARNA.map((w) => `<button type="button" style="--w:${w}" data-v="${w}" aria-pressed="${f.warna === w}" aria-label="Warna ${w}"></button>`).join('')}</div></div>
    ${k ? `<p class="kecil redup">${n} transaksi memakai kategori ini.</p>` : ''}`,
  { kelas: 'kecil', kaki: k ? `<button type="button" class="btn" data-arsip>${ikon('arsip')}${k.arsip ? 'Aktifkan' : 'Arsipkan'}</button><button type="button" class="btn bahaya-garis" data-hapus>${ikon('hapus')}<span>Hapus</span></button><button type="button" class="btn utama" data-ok>Simpan</button>` : '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-ok>Tambah</button>' });

  const pv = m.querySelector('[data-pv]'), pvn = m.querySelector('[data-pvn]'), iN = m.querySelector('[data-nama]'), iE = m.querySelector('[data-emoji-bebas]');
  const segar = () => { pv.textContent = f.emoji; pv.style.setProperty('--w', f.warna); pvn.textContent = iN.value.trim() || 'Nama kategori'; };
  m.querySelector('.modal-isi').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const w = b.parentElement;
    if (w.matches('[data-emoji]')) { f.emoji = b.dataset.v; iE.value = ''; }
    else if (w.matches('[data-warna]')) f.warna = b.dataset.v;
    else if (w.matches('[data-jenis]')) f.jenis = b.dataset.v;
    else return;
    w.querySelectorAll('[data-v]').forEach((x) => x.setAttribute(w.matches('[data-jenis]') ? 'aria-selected' : 'aria-pressed', x === b));
    segar();
  });
  iN.oninput = segar;
  iE.oninput = () => { const v = iE.value.trim(); if (v) { f.emoji = v; m.querySelectorAll('[data-emoji] [data-v]').forEach((x) => x.setAttribute('aria-pressed', 'false')); segar(); } };
  setTimeout(() => iN.focus(), 60);

  const ok = () => {
    const nama = iN.value.trim();
    if (!nama) { toast('Isi nama kategori'); iN.focus(); return; }
    if (S.kategori.some((x) => x.jenis === f.jenis && x.id !== k?.id && x.nama.toLowerCase() === nama.toLowerCase())) { toast('Nama kategori sudah ada'); return; }
    if (k) Object.assign(k, { nama, emoji: f.emoji, warna: f.warna });
    else S.kategori.push({ id: uid(), nama, jenis: f.jenis, emoji: f.emoji, warna: f.warna, arsip: false });
    simpan(); m.close(); toast(k ? 'Kategori disimpan' : `Kategori ${nama} ditambahkan`);
  };
  iN.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  m.querySelector('[data-ok]').onclick = ok;
  m.querySelector('[data-arsip]')?.addEventListener('click', () => {
    if (!k.arsip && S.kategori.filter((x) => x.jenis === k.jenis && !x.arsip).length <= 1) { toast('Minimal harus ada 1 kategori aktif'); return; }
    k.arsip = !k.arsip; simpan(); m.close(); toast(k.arsip ? 'Kategori diarsipkan' : 'Kategori aktif lagi');
  });
  m.querySelector('[data-hapus]')?.addEventListener('click', () => {
    const lain = S.kategori.filter((x) => x.jenis === k.jenis && x.id !== k.id && !x.arsip);
    if (!n) {
      konfirmasi(`Hapus kategori "${k.nama}"?`, { ya: 'Hapus' }).then((y) => { if (!y) return; hapus(k, null); m.close(); });
      return;
    }
    if (!lain.length) { toast('Tidak ada kategori lain untuk menampung transaksinya'); return; }
    m.close();
    const d = modal('Hapus & pindahkan', `<p class="pesan">${n} transaksi di <b>${esc(k.nama)}</b> akan dipindah ke kategori:</p>
      <label class="bidang"><select data-ke>${lain.map((x) => `<option value="${esc(x.id)}">${esc(x.emoji)} ${esc(x.nama)}</option>`).join('')}</select></label>`,
    { kelas: 'kecil', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn bahaya" data-ya>Pindahkan & hapus</button>' });
    d.querySelector('[data-ya]').onclick = () => { hapus(k, d.querySelector('[data-ke]').value); d.close(); };
  });
}

function hapus(k, ke) {
  const S = state();
  if (ke) {
    for (const t of S.transaksi) if (t.kategori === k.id) t.kategori = ke;
    for (const r of S.rutin) if (r.kategori === k.id) r.kategori = ke;
    if (S.anggaran.kategori[k.id]) S.anggaran.kategori[ke] = (S.anggaran.kategori[ke] || 0) + S.anggaran.kategori[k.id];
  } else S.rutin = S.rutin.filter((r) => r.kategori !== k.id);
  delete S.anggaran.kategori[k.id];
  S.kategori = S.kategori.filter((x) => x.id !== k.id);
  simpan();
  toast(ke ? 'Kategori dihapus, transaksinya dipindahkan' : 'Kategori dihapus');
}
