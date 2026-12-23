// Service worker: Dompetku tetap jalan tanpa internet.
const VERSI = '26613e4c96';
const INTI = 'dk-inti-' + VERSI;
const FILE = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'font/jakarta-latin.woff2', 'font/jakarta-latin-ext.woff2',
  'ikon/ikon.svg', 'ikon/ikon-192.png',
  'js/tema.js', 'js/app.js', 'js/util.js', 'js/data.js', 'js/hitung.js', 'js/bersama.js', 'js/form.js', 'js/grafik.js', 'js/ekspor.js', 'js/sambut.js',
  'js/hal/beranda.js', 'js/hal/transaksi.js', 'js/hal/laporan.js', 'js/hal/anggaran.js', 'js/hal/dompet.js', 'js/hal/tabungan.js',
  'js/hal/rutin.js', 'js/hal/kategori.js', 'js/hal/pengaturan.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(INTI).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('dk-inti-') && k !== INTI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Cache dulu (cepat & offline), perbarui di belakang layar
  e.respondWith(caches.open(INTI).then(async (c) => {
    const ada = await c.match(e.request, { ignoreSearch: true });
    const baru = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => ada);
    return ada || baru;
  }));
});
