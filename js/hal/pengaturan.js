import { esc, ikon, modal, toast, konfirmasi, unduhFile, hariIni, selisihHari, labelTanggal } from '../util.js';
import { state, simpan, simpanSegera, pinAktif, aturPin, hapusPin, cekPin, ekspor, impor, hapusSemua, gantiData } from '../data.js';
import { periode } from '../hitung.js';
import { bukaEkspor } from '../ekspor.js';
import { terapkanTema, jalankanRutin, kunci } from '../app.js';

const KUNCI_OTOMATIS = [[0, 'Langsung'], [1, '1 menit'], [5, '5 menit'], [15, '15 menit'], [-1, 'Tidak pernah']];

function ukuranData() {
  const b = (localStorage.getItem('dompetku-v1') || '').length * 2;
  return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
}

export function render(el) {
  const S = state();
  const P = S.pengaturan;
  const pin = pinAktif();
  const cad = P.cadanganTerakhir;
  const lamaCad = cad ? selisihHari(cad, hariIni()) : null;
  const pasang = window.__dkPasang;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Pengaturan</h1><p class="redup">Tampilan, keamanan, dan data</p></div></header>

  <section class="kartu grup-atur">
    <h2 class="judul-grup">${ikon('matahari')}Tampilan</h2>
    <div class="atur"><div class="tengah"><b>Tema</b><small>Ikuti sistem, terang, atau gelap</small></div>
      <div class="segmen kecil" data-tema>${[['auto', 'Otomatis'], ['terang', 'Terang'], ['gelap', 'Gelap']].map(([v, n]) => `<button type="button" data-v="${v}" aria-selected="${P.tema === v}">${n}</button>`).join('')}</div></div>
    <label class="atur"><div class="tengah"><b>Sembunyikan nominal</b><small>Tampilkan Rp••••• saat buka di tempat umum</small></div><span class="saklar tanpa-teks"><input type="checkbox" data-sembunyi ${P.sembunyi ? 'checked' : ''}><span></span></span></label>
  </section>

  <section class="kartu grup-atur">
    <h2 class="judul-grup">${ikon('kalender')}Periode</h2>
    <label class="atur"><div class="tengah"><b>Awal periode bulanan</b><small>Pilih tanggal gajian supaya anggaran & laporan pas. Sekarang: ${esc(periode(hariIni(), P.awalPeriode).label)}</small></div>
      <select data-awal>${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${P.awalPeriode === i + 1 ? 'selected' : ''}>Tanggal ${i + 1}</option>`).join('')}</select></label>
  </section>

  <section class="kartu grup-atur">
    <h2 class="judul-grup">${ikon('gembok')}Keamanan</h2>
    <div class="atur"><div class="tengah"><b>Kunci PIN</b><small>${pin ? 'Aktif: data dienkripsi AES-256 di perangkat ini' : 'Mati: siapa pun yang pegang HP bisa membuka'}</small></div>
      <div class="baris-tombol rapat">${pin ? `<button type="button" class="btn" data-ganti-pin>Ganti</button><button type="button" class="btn bahaya-garis" data-hapus-pin>Matikan</button>` : `<button type="button" class="btn utama" data-atur-pin>${ikon('gembok')}Pasang PIN</button>`}</div></div>
    ${pin ? `<label class="atur"><div class="tengah"><b>Kunci otomatis</b><small>Setelah aplikasi ditinggal</small></div>
      <select data-kunci-oto>${KUNCI_OTOMATIS.map(([v, n]) => `<option value="${v}" ${P.kunciOtomatis === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="atur"><div class="tengah"><b>Kunci sekarang</b></div><button type="button" class="btn" data-kunci>${ikon('gembok')}Kunci</button></div>` : ''}
  </section>

  <section class="kartu grup-atur">
    <h2 class="judul-grup">${ikon('arsip')}Data & cadangan</h2>
    ${!cad || lamaCad > 30 ? `<div class="info-kotak peringatan">${ikon('peringatan')}<span>${cad ? `Cadangan terakhir ${lamaCad} hari lalu.` : 'Belum pernah membuat cadangan.'} Data hanya tersimpan di browser ini, jadi bisa hilang kalau data browser dihapus atau HP ganti. Unduh cadangan secara berkala.</span></div>` : ''}
    <div class="atur"><div class="tengah"><b>Ekspor ke Excel / CSV</b><small>Untuk dibuka di Excel, Google Sheets, atau dilaporkan</small></div><button type="button" class="btn" data-ekspor>${ikon('tabel')}Ekspor</button></div>
    <div class="atur"><div class="tengah"><b>Unduh cadangan</b><small>${cad ? `Terakhir ${esc(labelTanggal(cad, { panjang: true }))}` : 'Berkas .json berisi semua data'}${pin ? '. Isi berkas tidak dienkripsi, simpan baik-baik.' : ''}</small></div><button type="button" class="btn utama" data-cadang>${ikon('unduh')}Unduh</button></div>
    <div class="atur"><div class="tengah"><b>Pulihkan dari cadangan</b><small>Menimpa semua data sekarang</small></div><label class="btn">${ikon('unggah')}Pilih berkas<input type="file" accept=".json,application/json" data-pulih hidden></label></div>
    <div class="atur"><div class="tengah"><b>Data contoh</b><small>${P.contoh ? 'Sedang memakai data contoh' : 'Isi 3 bulan transaksi contoh untuk mencoba fitur'}</small></div><button type="button" class="btn" data-contoh>${P.contoh ? 'Hapus & mulai baru' : 'Muat contoh'}</button></div>
    <div class="atur"><div class="tengah"><b>Hapus semua data</b><small>${S.transaksi.length} transaksi · ${esc(ukuranData())}</small></div><button type="button" class="btn bahaya-garis" data-hapus-semua>${ikon('hapus')}Hapus</button></div>
  </section>

  <section class="kartu grup-atur">
    <h2 class="judul-grup">${ikon('info')}Tentang</h2>
    ${!standalone ? `<div class="atur"><div class="tengah"><b>Pasang aplikasi</b><small>${pasang ? 'Buka dari layar utama seperti aplikasi biasa, bisa offline' : 'Di Chrome: menu ⋮ → Tambahkan ke layar utama. Di iPhone (Safari): Bagikan → Tambah ke Layar Utama.'}</small></div>${pasang ? `<button type="button" class="btn utama" data-pasang>${ikon('unduh')}Pasang</button>` : ''}</div>` : ''}
    <div class="tentang">
      <p><b>Dompetku</b> adalah pencatat keuangan pribadi yang berjalan sepenuhnya di browser. Tidak ada akun, tidak ada server, tidak ada iklan atau pelacak. Semua data tersimpan di penyimpanan lokal perangkat ini.</p>
      <p class="kecil redup">Batasan: tidak terhubung ke rekening bank atau e-wallet, jadi transaksi dicatat manual (atau otomatis lewat transaksi rutin). Data tidak tersinkron antar-perangkat. Pindahkan dengan cadangan .json.</p>
      <p class="kecil redup">Pintasan keyboard: <kbd>N</kbd> catat transaksi.</p>
      <p class="kecil redup">Dibuat oleh <a href="https://audhyno.vercel.app" target="_blank" rel="noopener">Dude Audhyno Danarto</a>.</p>
    </div>
  </section>`;

  el.querySelector('[data-tema]').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; P.tema = b.dataset.v; simpan(); terapkanTema(); };
  el.querySelector('[data-sembunyi]').onchange = (e) => { P.sembunyi = e.target.checked; simpan(); };
  el.querySelector('[data-awal]').onchange = (e) => { P.awalPeriode = Number(e.target.value); simpan(); toast(`Periode sekarang ${periode(hariIni(), P.awalPeriode).label}`); };
  el.querySelector('[data-atur-pin]')?.addEventListener('click', () => dialogPin('pasang'));
  el.querySelector('[data-ganti-pin]')?.addEventListener('click', () => dialogPin('ganti'));
  el.querySelector('[data-hapus-pin]')?.addEventListener('click', () => dialogPin('hapus'));
  el.querySelector('[data-kunci-oto]')?.addEventListener('change', (e) => { P.kunciOtomatis = Number(e.target.value); simpan(); });
  el.querySelector('[data-kunci]')?.addEventListener('click', kunci);
  el.querySelector('[data-ekspor]').onclick = () => bukaEkspor(periode(hariIni(), P.awalPeriode));
  el.querySelector('[data-cadang]').onclick = () => {
    P.cadanganTerakhir = hariIni();
    unduhFile(`dompetku-cadangan-${hariIni()}.json`, ekspor());
    simpan(); toast('Cadangan diunduh');
  };
  el.querySelector('[data-pulih]').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    let teks;
    try { teks = await f.text(); JSON.parse(teks); } catch { toast('Berkas tidak bisa dibaca', { jenis: 'galat' }); return; }
    if (!(await konfirmasi('Semua data sekarang akan diganti dengan isi cadangan. Lanjutkan?', { ya: 'Pulihkan', judul: 'Pulihkan cadangan' }))) return;
    try {
      impor(teks);
      state().pengaturan.sudahSambut = true;
      simpan(); terapkanTema(); jalankanRutin();
      toast(`Dipulihkan: ${state().transaksi.length} transaksi`);
    } catch (err) { toast(err.message || 'Gagal memulihkan', { jenis: 'galat' }); }
  };
  el.querySelector('[data-contoh]').onclick = async () => {
    if (P.contoh) {
      if (!(await konfirmasi('Hapus data contoh dan mulai dari nol?', { ya: 'Hapus contoh' }))) return;
      await hapusSemua(); location.reload(); return;
    }
    if (S.transaksi.length && !(await konfirmasi(`Data contoh akan MENIMPA ${S.transaksi.length} transaksimu. Unduh cadangan dulu kalau perlu. Lanjutkan?`, { ya: 'Timpa dengan contoh' }))) return;
    const { buatContoh } = await import('../sambut.js');
    gantiData(buatContoh()); jalankanRutin(); toast('Data contoh dimuat');
  };
  el.querySelector('[data-hapus-semua]').onclick = () => {
    const d = modal('Hapus semua data', `<p class="pesan">Semua transaksi, dompet, anggaran, tabungan, dan PIN akan dihapus dari perangkat ini. <b>Tidak bisa dibatalkan.</b></p>
      <label class="bidang"><span>Ketik <b>HAPUS</b> untuk konfirmasi</span><input type="text" data-konf autocomplete="off" autocapitalize="characters"></label>`,
    { kelas: 'kecil', kaki: `<button type="button" class="btn" data-cadang2>${ikon('unduh')}Cadangan dulu</button><button type="button" class="btn bahaya" data-ya disabled>Hapus semua</button>` });
    const i = d.querySelector('[data-konf]'), ya = d.querySelector('[data-ya]');
    i.oninput = () => { ya.disabled = i.value.trim().toUpperCase() !== 'HAPUS'; };
    d.querySelector('[data-cadang2]').onclick = () => { unduhFile(`dompetku-cadangan-${hariIni()}.json`, ekspor()); P.cadanganTerakhir = hariIni(); simpan(); };
    ya.onclick = async () => { await hapusSemua(); await simpanSegera(); location.reload(); };
  };
  el.querySelector('[data-pasang]')?.addEventListener('click', async () => {
    const e = window.__dkPasang; if (!e) return;
    e.prompt();
    const { outcome } = await e.userChoice;
    window.__dkPasang = null;
    if (outcome === 'accepted') toast('Dompetku dipasang');
    render(el);
  });
}

function dialogPin(mode) {
  const judul = { pasang: 'Pasang PIN', ganti: 'Ganti PIN', hapus: 'Matikan PIN' }[mode];
  const lama = mode !== 'pasang';
  const baru = mode !== 'hapus';
  const d = modal(judul, `
    ${mode === 'pasang' ? `<div class="info-kotak">${ikon('perisai')}<span>Data akan dienkripsi dengan PIN. <b>Kalau lupa PIN, data tidak bisa dibuka</b> (tidak ada reset). Unduh cadangan dulu supaya aman.</span></div>` : ''}
    ${lama ? '<label class="bidang"><span>PIN sekarang</span><input type="password" inputmode="numeric" autocomplete="current-password" data-lama maxlength="6" class="input-pin"></label>' : ''}
    ${baru ? `<label class="bidang"><span>PIN baru (4–6 angka)</span><input type="password" inputmode="numeric" autocomplete="new-password" data-baru maxlength="6" class="input-pin"></label>
      <label class="bidang"><span>Ulangi PIN baru</span><input type="password" inputmode="numeric" autocomplete="new-password" data-ulang maxlength="6" class="input-pin"></label>` : ''}
    <p class="kecil teks-keluar" data-galat role="alert"></p>`,
  { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn ${mode === 'hapus' ? 'bahaya' : 'utama'}" data-ok>${mode === 'hapus' ? 'Matikan' : 'Simpan'}</button>` });
  const galat = d.querySelector('[data-galat]'), ok = d.querySelector('[data-ok]');
  d.querySelectorAll('.input-pin').forEach((i) => { i.oninput = () => { i.value = i.value.replace(/\D/g, ''); }; i.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); }; });
  setTimeout(() => d.querySelector('.input-pin').focus(), 60);
  ok.onclick = async () => {
    galat.textContent = '';
    const vLama = d.querySelector('[data-lama]')?.value, vBaru = d.querySelector('[data-baru]')?.value, vUlang = d.querySelector('[data-ulang]')?.value;
    if (baru && !/^\d{4,6}$/.test(vBaru)) { galat.textContent = 'PIN harus 4–6 angka'; return; }
    if (baru && vBaru !== vUlang) { galat.textContent = 'PIN baru tidak sama'; return; }
    ok.disabled = true; ok.textContent = 'Memproses…';
    try {
      if (lama && !(await cekPin(vLama))) { galat.textContent = 'PIN sekarang salah'; return; }
      if (mode === 'hapus') await hapusPin(); else await aturPin(vBaru);
      d.close();
      toast(mode === 'hapus' ? 'PIN dimatikan, data tidak lagi dienkripsi' : mode === 'ganti' ? 'PIN diganti' : 'PIN aktif. Data dienkripsi.');
      simpan();
    } catch { galat.textContent = 'Gagal. Coba lagi.'; } finally { ok.disabled = false; ok.textContent = mode === 'hapus' ? 'Matikan' : 'Simpan'; }
  };
}
