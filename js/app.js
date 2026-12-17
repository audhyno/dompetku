import { $, $$, ikon, esc, toast, modal, hariIni } from './util.js';
import { muat, state, simpan, simpanSegera, bukaDenganPin, kunciSekarang, pinAktif, dengar } from './data.js';
import { jatuhTempo } from './hitung.js';
import { bukaForm } from './form.js';

export const HAL = [
  { id: '', n: 'Beranda', i: 'rumah', m: () => import('./hal/beranda.js') },
  { id: 'transaksi', n: 'Transaksi', i: 'daftar', m: () => import('./hal/transaksi.js') },
  { id: 'laporan', n: 'Laporan', i: 'grafik', m: () => import('./hal/laporan.js') },
  { id: 'anggaran', n: 'Anggaran', i: 'target', m: () => import('./hal/anggaran.js') },
  { id: 'dompet', n: 'Dompet', i: 'dompet', m: () => import('./hal/dompet.js') },
  { id: 'tabungan', n: 'Tabungan', i: 'kilat', m: () => import('./hal/tabungan.js') },
  { id: 'rutin', n: 'Transaksi rutin', i: 'ulang', m: () => import('./hal/rutin.js') },
  { id: 'kategori', n: 'Kategori', i: 'tag', m: () => import('./hal/kategori.js') },
  { id: 'pengaturan', n: 'Pengaturan', i: 'gir', m: () => import('./hal/pengaturan.js') },
];
const BAWAH = ['', 'transaksi', '+', 'laporan', 'menu'];

// ---------- Tema ----------
export function terapkanTema() {
  const t = state()?.pengaturan.tema || localStorage.getItem('dompetku-tema') || 'auto';
  localStorage.setItem('dompetku-tema', t);
  const gelap = t === 'gelap' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang';
  $('meta[name="theme-color"]')?.setAttribute('content', gelap ? '#0d1117' : '#f5f7f6');
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', terapkanTema);

// ---------- Navigasi ----------
function navHTML() {
  $('#navSamping').innerHTML = `
    <button type="button" class="btn utama lebar" data-catat>${ikon('tambah')}Catat transaksi</button>
    <div class="nav-daftar">${HAL.map((h, i) => `${i === 3 ? '<div class="pemisah"></div>' : ''}${i === 8 ? '<div class="pemisah"></div>' : ''}<a href="#/${h.id}" data-hal="${h.id}">${ikon(h.i)}<span>${h.n}</span></a>`).join('')}</div>`;
  $('#navBawah').innerHTML = BAWAH.map((id) => {
    if (id === '+') return `<button type="button" class="fab" data-catat aria-label="Catat transaksi">${ikon('tambah')}</button>`;
    if (id === 'menu') return `<button type="button" data-menu>${ikon('menu')}<span>Lainnya</span></button>`;
    const h = HAL.find((x) => x.id === id);
    return `<a href="#/${h.id}" data-hal="${h.id}">${ikon(h.i)}<span>${h.n}</span></a>`;
  }).join('');
  $$('[data-catat]').forEach((b) => b.onclick = () => bukaForm());
  $('[data-menu]').onclick = () => {
    const kini = halKini();
    const d = modal('Menu', `<div class="menu-grid">${HAL.slice(3).map((h) => `<a class="menu-item" href="#/${h.id}" ${h.id === kini ? 'aria-current="page"' : ''}>${ikon(h.i)}<span>${h.n}</span></a>`).join('')}</div>
      <button type="button" class="btn polos lebar" data-kunci ${pinAktif() ? '' : 'hidden'}>${ikon('gembok')}Kunci sekarang</button>`);
    d.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => d.close()));
    d.querySelector('[data-kunci]').onclick = () => { d.close(); kunci(); };
  };
}
const halKini = () => location.hash.replace(/^#\/?/, '').split('?')[0];

let bersih = null, nomor = 0;
export async function tampil() {
  if (!state()) return;
  const id = halKini();
  const h = HAL.find((x) => x.id === id) || HAL[0];
  $$('[data-hal]').forEach((a) => { if (a.dataset.hal === h.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const no = ++nomor;
  const mod = await h.m();
  if (no !== nomor) return;
  bersih?.();
  const el = $('#isi');
  el.classList.remove('masuk'); void el.offsetWidth; el.classList.add('masuk');
  document.title = (h.id ? h.n + ' · ' : '') + 'Dompetku';
  bersih = mod.render(el) || null;
}
// Gambar ulang halaman aktif tanpa animasi (dipanggil setelah data berubah)
let jadwal = null;
export function segarkan() {
  clearTimeout(jadwal);
  jadwal = setTimeout(async () => {
    const id = halKini();
    const h = HAL.find((x) => x.id === id) || HAL[0];
    const mod = await h.m();
    const el = $('#isi');
    const y = window.scrollY;
    // pertahankan fokus kolom yang ditandai data-fokus (mis. pindah dengan Tab)
    const fokus = document.activeElement?.closest?.('#isi [data-fokus]')?.dataset.fokus;
    bersih?.();
    bersih = mod.render(el) || null;
    window.scrollTo(0, y);
    if (fokus) el.querySelector(`[data-fokus="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }, 30);
}

// ---------- Transaksi rutin otomatis ----------
export function jalankanRutin() {
  const S = state(), hari = hariIni();
  let n = 0;
  for (const r of S.rutin) {
    if (!r.aktif) continue;
    const tgl = jatuhTempo(r, hari);
    for (const t of tgl) {
      S.transaksi.push({ id: r.id + '-' + t, jenis: r.jenis, jumlah: r.jumlah, kategori: r.kategori, dompet: r.dompet, ke: r.ke, catatan: r.catatan || r.nama, tanggal: t, jam: '', rutin: r.id, dibuat: Date.now() });
      n++;
    }
    if (tgl.length) r.terakhir = tgl[tgl.length - 1];
  }
  if (n) { simpan(); toast(`${n} transaksi rutin otomatis dicatat`); }
}

// ---------- Kunci PIN ----------
function layarKunci() {
  const L = $('#kunci');
  L.hidden = false;
  document.body.classList.add('terkunci');
  let pin = '', gagal = 0, tungguSampai = 0;
  const titik = () => { L.querySelector('.pin-titik').innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${i < pin.length ? 'isi' : ''}"></i>`).join(''); };
  L.innerHTML = `<div class="kunci-kotak">
    <div class="logo-besar">${ikon('gembok')}</div>
    <h1>Dompetku terkunci</h1><p class="redup" data-pesan>Masukkan PIN untuk membuka</p>
    <div class="pin-titik" aria-hidden="true"></div>
    <input type="password" inputmode="numeric" autocomplete="current-password" class="pin-input" aria-label="PIN" maxlength="12">
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${k === '⌫' ? ikon('hapusKiri') : k}</button>`).join('')}</div>
    <button type="button" class="btn polos" data-buka disabled>Buka</button>
  </div>`;
  const inp = L.querySelector('.pin-input'), pesan = L.querySelector('[data-pesan]'), tBuka = L.querySelector('[data-buka]');
  const coba = async () => {
    if (pin.length < 4 || Date.now() < tungguSampai) return;
    pesan.textContent = 'Membuka…';
    const ok = await bukaDenganPin(pin);
    if (ok) { L.hidden = true; L.innerHTML = ''; document.body.classList.remove('terkunci'); mulaiAplikasi(); return; }
    gagal++; pin = ''; inp.value = ''; titik();
    L.querySelector('.pin-titik').classList.add('goyang'); setTimeout(() => L.querySelector('.pin-titik')?.classList.remove('goyang'), 400);
    if (gagal >= 5) { tungguSampai = Date.now() + 30000; pesan.textContent = 'Terlalu banyak salah. Coba lagi dalam 30 detik.'; }
    else pesan.textContent = `PIN salah (${gagal}/5)`;
  };
  const ubah = (v) => { pin = v.replace(/\D/g, '').slice(0, 12); inp.value = pin; titik(); tBuka.disabled = pin.length < 4; if (pin.length === 6) coba(); };
  L.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => ubah(b.dataset.k === '⌫' ? pin.slice(0, -1) : pin + b.dataset.k));
  inp.oninput = () => ubah(inp.value);
  inp.onkeydown = (e) => { if (e.key === 'Enter') coba(); };
  tBuka.onclick = coba;
  titik();
  setTimeout(() => inp.focus({ preventScroll: true }), 50);
}
export function kunci() {
  if (!kunciSekarang()) return;
  $$('dialog[open]').forEach((d) => d.close());
  bersih?.(); bersih = null;
  $('#isi').innerHTML = '';
  layarKunci();
}
let waktuSembunyi = 0;
document.addEventListener('visibilitychange', () => {
  const S = state();
  if (document.hidden) { waktuSembunyi = Date.now(); if (S) simpanSegera(); return; }
  const menit = S?.pengaturan.kunciOtomatis ?? 1;
  if (pinAktif() && S && menit >= 0 && Date.now() - waktuSembunyi > menit * 60000) kunci();
});

// ---------- Mulai ----------
let siap = false;
function mulaiAplikasi() {
  terapkanTema();
  jalankanRutin();
  if (!siap) {
    siap = true;
    navHTML();
    window.addEventListener('hashchange', tampil);
    dengar(segarkan);
    document.addEventListener('keydown', (e) => {
      const ketik = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
      if (!ketik && !document.querySelector('dialog[open]') && state() && (e.key === 'n' || e.key === '+')) { e.preventDefault(); bukaForm(); }
    });
  }
  tampil();
  const S = state();
  if (!S.pengaturan.sudahSambut) import('./sambut.js').then((m) => m.sambut());
  else if (location.hash.includes('?catat')) { history.replaceState(null, '', '#/'); bukaForm(); } // pintasan ikon aplikasi
}

const hasil = muat();
terapkanTema();
if (hasil === 'terkunci') { navHTML(); layarKunci(); } else mulaiAplikasi();
if (hasil === 'rusak') toast('Data tersimpan tidak terbaca. Pulihkan dari cadangan di Pengaturan.', { jenis: 'galat' });

// Tombol "Pasang aplikasi" di Pengaturan memakai event ini
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__dkPasang = e; });
window.addEventListener('appinstalled', () => { window.__dkPasang = null; });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__dk = { state, simpan, esc };
