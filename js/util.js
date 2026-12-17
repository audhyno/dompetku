// Utilitas umum: DOM, format Rupiah & tanggal, ikon, modal, toast.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Angka ----------
const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
export const angka = (n) => fmt.format(Math.round(n || 0));
export const rupiah = (n, { tanda = false } = {}) => {
  const v = Math.round(n || 0);
  const s = (v < 0 ? '−' : tanda && v > 0 ? '+' : '') + 'Rp' + fmt.format(Math.abs(v));
  return s;
};
// Ringkas: 1,2 jt · 350 rb · 2,5 M
export function ringkas(n) {
  const a = Math.abs(n || 0), t = n < 0 ? '−' : '';
  const f = (x, d) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('id-ID');
  if (a >= 1e12) return t + f(a / 1e12, 1) + ' T';
  if (a >= 1e9) return t + f(a / 1e9, 1) + ' M';
  if (a >= 1e6) return t + f(a / 1e6, a >= 1e8 ? 0 : 1) + ' jt';
  if (a >= 1e3) return t + f(a / 1e3, 0) + ' rb';
  return t + f(a, 0);
}
// "12.500" / "12500" / "12,5rb" → 12500
export function bacaAngka(s) {
  if (typeof s === 'number') return s;
  const t = String(s || '').toLowerCase().replace(/rp|\s/g, '');
  const m = t.match(/^([\d.,]+)(rb|k|jt|m)?$/);
  if (!m) return NaN;
  let num = m[1];
  // titik = ribuan, koma = desimal (gaya Indonesia)
  num = num.replace(/\./g, '').replace(',', '.');
  let v = parseFloat(num);
  if (m[2] === 'rb' || m[2] === 'k') v *= 1e3;
  if (m[2] === 'jt') v *= 1e6;
  if (m[2] === 'm') v *= 1e9;
  return Math.round(v);
}

// ---------- Tanggal (selalu waktu lokal, format ISO YYYY-MM-DD) ----------
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const pad = (n) => String(n).padStart(2, '0');
export const isoDari = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hariIni = () => isoDari(new Date());
export const keTanggal = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const tambahHari = (iso, n) => { const d = keTanggal(iso); d.setDate(d.getDate() + n); return isoDari(d); };
export const selisihHari = (a, b) => Math.round((keTanggal(b) - keTanggal(a)) / 864e5);
export const jamSekarang = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export function labelTanggal(iso, { panjang = false } = {}) {
  const h = hariIni();
  if (iso === h) return 'Hari ini';
  if (iso === tambahHari(h, -1)) return 'Kemarin';
  if (iso === tambahHari(h, 1)) return 'Besok';
  const d = keTanggal(iso);
  const tahun = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  return panjang ? `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}${tahun}` : `${d.getDate()} ${BLN[d.getMonth()]}${tahun}`;
}

// ---------- Ikon garis ----------
const P = {
  rumah: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  daftar: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  grafik: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  dompet: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18v3"/><rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M16.5 13.5h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  ulang: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  tag: '<path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  gir: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>',
  tutup: '<path d="M6 6l12 12M18 6 6 18"/>',
  cari: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
  mata: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mataTutup: '<path d="M3 3l18 18"/><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a9.5 9.5 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  gembok: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  unduh: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  unggah: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  hapus: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/>',
  pensil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  kiri: '<path d="m15 6-6 6 6 6"/>',
  kanan: '<path d="m9 6 6 6-6 6"/>',
  bawah: '<path d="m6 9 6 6 6-6"/>',
  transfer: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  masuk: '<path d="M12 4v16M6 14l6 6 6-6"/>',
  keluar: '<path d="M12 20V4M6 10l6-6 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  centang: '<path d="m4.5 12.5 5 5 10-11"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  kalender: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  peringatan: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  bulan: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>',
  filter: '<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',
  tabel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 10v10"/>',
  salin: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  arsip: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  kilat: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  catatan: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  hapusKiri: '<path d="M21 5H8l-6 7 6 7h13z"/><path d="m11 9 6 6M17 9l-6 6"/>',
  perisai: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
};
export const ikon = (n, kelas = '') => `<svg class="i ${kelas}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

// ---------- Toast (bisa dengan tombol Urungkan) ----------
let tTimer;
export function toast(pesan, { aksi, onAksi, jenis = '' } = {}) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t); }
  t.className = 'toast tampil ' + jenis + (aksi ? ' ada-aksi' : '');
  t.textContent = pesan;
  if (aksi) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = aksi;
    b.onclick = () => { clearTimeout(tTimer); t.classList.remove('tampil'); onAksi?.(); };
    t.append(b);
  }
  clearTimeout(tTimer);
  tTimer = setTimeout(() => t.classList.remove('tampil'), aksi ? 6000 : 2600);
}

// ---------- Modal / lembar bawah ----------
// atas: bagian tetap di bawah judul; kaki: tombol aksi yang selalu terlihat.
export function modal(judul, isi, { kelas = '', atas = '', kaki = '', onTutup } = {}) {
  const d = document.createElement('dialog');
  d.className = 'modal ' + kelas;
  d.innerHTML = `<div class="modal-kepala"><h2 tabindex="-1" autofocus>${esc(judul)}</h2><button type="button" class="btn ikon polos" data-tutup aria-label="Tutup">${ikon('tutup')}</button></div>${atas ? `<div class="modal-atas">${atas}</div>` : ''}<div class="modal-isi">${isi}</div>${kaki ? `<div class="modal-kaki">${kaki}</div>` : ''}`;
  document.body.append(d);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); });
  d.addEventListener('close', () => { onTutup?.(); d.remove(); });
  d.showModal();
  return d;
}
export function konfirmasi(pesan, { ya = 'Ya', bahaya = true, judul = 'Yakin?' } = {}) {
  return new Promise((res) => {
    let jawab = false;
    const d = modal(judul, `<p class="pesan">${esc(pesan)}</p>`, { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn ${bahaya ? 'bahaya' : 'utama'}" data-ya>${esc(ya)}</button>`, onTutup: () => res(jawab) });
    d.querySelector('[data-ya]').onclick = () => { jawab = true; d.close(); };
  });
}

export function unduhFile(nama, isi, tipe = 'application/json') {
  const blob = isi instanceof Blob ? isi : new Blob([isi], { type: tipe });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nama; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

// Getar halus di HP (diabaikan bila tidak didukung)
export const getar = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* tidak didukung */ } };
