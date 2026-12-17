// Layar sambutan pertama kali + pembuat data contoh untuk mencoba aplikasi.
import { esc, ikon, modal, toast, bacaAngka, hariIni, tambahHari, keTanggal, uid } from './util.js';
import { state, simpan, gantiData, dataAwal } from './data.js';
import { periode } from './hitung.js';

// Acak yang bisa diulang (supaya data contoh selalu masuk akal)
function acak(benih) {
  let a = benih >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function buatContoh() {
  const d = dataAwal();
  const r = acak(20261217);
  const antara = (a, b, bulat = 500) => Math.round((a + r() * (b - a)) / bulat) * bulat;
  const pilih = (arr) => arr[Math.floor(r() * arr.length)];
  const hari = hariIni();
  // contoh memakai periode gajian tanggal 25 supaya fitur periode terlihat
  d.pengaturan.awalPeriode = 25;
  const mulai = periode(hari, 25, -2).mulai;
  d.pengaturan.mulai = mulai;
  d.pengaturan.sudahSambut = true;
  d.pengaturan.contoh = true;
  d.dompet = [
    { id: 'tunai', nama: 'Tunai', jenis: 'tunai', saldoAwal: 350000, warna: '#00b894', arsip: false },
    { id: 'bank', nama: 'BCA', jenis: 'bank', saldoAwal: 6500000, warna: '#257de0', arsip: false },
    { id: 'ewallet', nama: 'GoPay', jenis: 'ewallet', saldoAwal: 150000, warna: '#6a4ce2', arsip: false },
    { id: 'kartu', nama: 'Kartu kredit', jenis: 'kartu', saldoAwal: 0, warna: '#ec4647', arsip: false },
  ];
  d.anggaran = { total: 6500000, kategori: { makan: 1800000, transport: 600000, belanja: 1000000, hiburan: 400000, pulsa: 150000 } };
  d.rutin = [
    { id: 'r-gaji', nama: 'Gaji kantor', jenis: 'masuk', jumlah: 9000000, kategori: 'gaji', dompet: 'bank', frekuensi: 'bulanan', tgl: 25, mulai, aktif: true, catatan: 'Gaji kantor', sampai: '' },
    { id: 'r-kos', nama: 'Bayar kos', jenis: 'keluar', jumlah: 1500000, kategori: 'kos', dompet: 'bank', frekuensi: 'bulanan', tgl: 1, mulai, aktif: true, catatan: 'Bayar kos', sampai: '' },
    { id: 'r-net', nama: 'Internet rumah', jenis: 'keluar', jumlah: 250000, kategori: 'tagihan', dompet: 'bank', frekuensi: 'bulanan', tgl: 5, mulai: tambahHari(mulai, 4), aktif: true, catatan: 'Internet rumah', sampai: '' },
    { id: 'r-pulsa', nama: 'Paket data', jenis: 'keluar', jumlah: 100000, kategori: 'pulsa', dompet: 'ewallet', frekuensi: 'bulanan', tgl: 10, mulai: tambahHari(mulai, 9), aktif: true, catatan: 'Paket data', sampai: '' },
    { id: 'r-stream', nama: 'Langganan streaming', jenis: 'keluar', jumlah: 54000, kategori: 'hiburan', dompet: 'kartu', frekuensi: 'bulanan', tgl: 15, mulai: tambahHari(mulai, 14), aktif: true, catatan: 'Langganan streaming', sampai: '' },
  ];
  d.tabungan = [
    { id: 'g-darurat', nama: 'Dana darurat', target: 20000000, awal: 3000000, tenggat: '', emoji: '🛡️', warna: '#00b894', arsip: false, dibuat: Date.now(), dompet: 'bank' },
    { id: 'g-liburan', nama: 'Liburan ke Bali', target: 6000000, awal: 0, tenggat: tambahHari(hari, 150), emoji: '🏖️', warna: '#f47230', arsip: false, dibuat: Date.now(), dompet: 'bank' },
  ];
  const T = d.transaksi;
  const catat = (o) => T.push({ id: uid() + T.length, dibuat: Date.now(), catatan: '', ...o });
  const jam = (a, b) => `${String(Math.floor(a + r() * (b - a))).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}`;
  for (let t = mulai; t <= hari; t = tambahHari(t, 1)) {
    const dow = keTanggal(t).getDay(), tg = keTanggal(t).getDate();
    // makan 1–3 kali sehari
    const nMakan = 1 + Math.floor(r() * 2.6);
    for (let i = 0; i < nMakan; i++) catat({ jenis: 'keluar', jumlah: antara(12000, 45000), kategori: 'makan', dompet: r() < 0.55 ? 'tunai' : 'ewallet', tanggal: t, jam: jam(7 + i * 5, 9 + i * 5), catatan: pilih(['Nasi padang', 'Mie ayam', 'Kopi susu', 'Warteg', 'Bakso', 'Sarapan bubur', 'Ayam geprek', 'Es teh', 'Gado-gado']) });
    if (dow >= 1 && dow <= 5 && r() < 0.6) catat({ jenis: 'keluar', jumlah: antara(10000, 28000), kategori: 'transport', dompet: 'ewallet', tanggal: t, jam: jam(7, 9), catatan: pilih(['Ojol ke kantor', 'KRL', 'Ojol pulang']) });
    if (r() < 0.18) catat({ jenis: 'keluar', jumlah: antara(25000, 50000, 1000), kategori: 'transport', dompet: 'tunai', tanggal: t, jam: jam(16, 20), catatan: 'Bensin' });
    if (dow === 6 || (dow === 0 && r() < 0.4)) catat({ jenis: 'keluar', jumlah: antara(120000, 420000, 1000), kategori: 'belanja', dompet: r() < 0.5 ? 'bank' : 'kartu', tanggal: t, jam: jam(10, 17), catatan: pilih(['Belanja bulanan', 'Indomaret', 'Pasar', 'Sabun & deterjen']) });
    if ((dow === 5 || dow === 6) && r() < 0.35) catat({ jenis: 'keluar', jumlah: antara(40000, 180000, 1000), kategori: 'hiburan', dompet: 'ewallet', tanggal: t, jam: jam(19, 22), catatan: pilih(['Nonton bioskop', 'Nongkrong', 'Karaoke', 'Game top up']) });
    if (r() < 0.04) catat({ jenis: 'keluar', jumlah: antara(35000, 250000, 1000), kategori: 'kesehatan', dompet: 'tunai', tanggal: t, jam: jam(9, 20), catatan: pilih(['Apotek', 'Vitamin', 'Klinik']) });
    if (r() < 0.035) catat({ jenis: 'keluar', jumlah: antara(99000, 350000, 1000), kategori: 'pakaian', dompet: 'kartu', tanggal: t, jam: jam(12, 21), catatan: pilih(['Kaos', 'Sepatu', 'Celana kerja']) });
    if (dow === 5 && r() < 0.7) catat({ jenis: 'keluar', jumlah: antara(10000, 50000, 5000), kategori: 'sedekah', dompet: 'tunai', tanggal: t, jam: '12:15', catatan: 'Jumat berkah' });
    if (dow === 1) catat({ jenis: 'transfer', jumlah: 350000, dompet: 'bank', ke: 'ewallet', tanggal: t, jam: '08:00', catatan: 'Isi saldo GoPay', biaya: 0 });
    if (dow === 3) catat({ jenis: 'transfer', jumlah: 400000, dompet: 'bank', ke: 'tunai', tanggal: t, jam: '18:00', catatan: 'Tarik tunai', biaya: 0 });
    if (tg === 26) {
      catat({ jenis: 'tabung', tabungan: 'g-darurat', jumlah: 750000, dompet: 'bank', tanggal: t, jam: '09:00', catatan: 'Sisihkan gaji' });
      catat({ jenis: 'tabung', tabungan: 'g-liburan', jumlah: 500000, dompet: 'bank', tanggal: t, jam: '09:05', catatan: '' });
      catat({ jenis: 'keluar', jumlah: 500000, kategori: 'keluarga', dompet: 'bank', tanggal: t, jam: '10:00', catatan: 'Kirim ke orang tua' });
    }
    if (tg === 20) catat({ jenis: 'transfer', jumlah: 1250000, dompet: 'bank', ke: 'kartu', tanggal: t, jam: '19:00', catatan: 'Bayar tagihan kartu kredit', biaya: 0 });
    if (r() < 0.05) catat({ jenis: 'masuk', jumlah: antara(250000, 1200000, 50000), kategori: 'freelance', dompet: 'bank', tanggal: t, jam: jam(10, 20), catatan: pilih(['Desain logo', 'Edit video', 'Jasa ketik']) });
  }
  return d;
}

export function sambut() {
  const S = state();
  let langkah = 1;
  const saldo = { tunai: '', bank: '', ewallet: '' };
  const d = modal('Selamat datang 👋', '<div data-isi></div>', {
    kelas: 'sambut',
    onTutup: () => { if (!state().pengaturan.sudahSambut) { state().pengaturan.sudahSambut = true; simpan(); } },
  });
  const isi = d.querySelector('[data-isi]');
  function gambar() {
    if (langkah === 1) {
      isi.innerHTML = `
        <div class="sambut-logo">${ikon('dompet')}</div>
        <h3 class="sambut-judul">Catat uang masuk & keluar dalam 5 detik</h3>
        <ul class="sambut-poin">
          <li>${ikon('kilat')}<span><b>Catat cepat</b> dengan kalkulator, kategori pintar, dan transaksi rutin otomatis.</span></li>
          <li>${ikon('target')}<span><b>Anggaran & tabungan</b>: tahu sisa jatah per hari dan progres target impian.</span></li>
          <li>${ikon('grafik')}<span><b>Laporan</b> per kategori & tren bulanan, ekspor ke Excel.</span></li>
          <li>${ikon('perisai')}<span><b>Data hanya di perangkat ini</b>. Tanpa akun, tanpa server. Bisa dikunci PIN.</span></li>
        </ul>
        <div class="sambut-aksi">
          <button type="button" class="btn utama besar" data-mulai>Mulai dari nol</button>
          <button type="button" class="btn besar" data-contoh>Coba dengan data contoh</button>
        </div>
        <p class="kecil redup tengah-teks">Data contoh bisa dihapus kapan saja di Pengaturan.</p>`;
      isi.querySelector('[data-mulai]').onclick = () => { langkah = 2; gambar(); };
      isi.querySelector('[data-contoh]').onclick = () => { gantiData(buatContoh()); d.close(); toast('Data contoh dimuat. Silakan dicoba!'); import('./app.js').then((m) => { m.jalankanRutin(); m.tampil(); }); };
      return;
    }
    if (langkah === 2) {
      isi.innerHTML = `
        <h3 class="sambut-judul">Berapa saldo kamu sekarang?</h3>
        <p class="redup kecil">Isi kira-kira saja, nanti bisa disesuaikan. Kosongkan yang tidak dipakai.</p>
        ${S.dompet.map((x) => `<label class="bidang"><span>${esc(x.nama)}</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-saldo="${esc(x.id)}" value="${esc(saldo[x.id] || '')}" placeholder="0" autocomplete="off"></div></label>`).join('')}
        <label class="bidang"><span>Tanggal gajian / awal periode bulanan</span><select data-awal>${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${S.pengaturan.awalPeriode === i + 1 ? 'selected' : ''}>${i === 0 ? 'Tanggal 1 (bulan kalender)' : 'Tanggal ' + (i + 1)}</option>`).join('')}</select>
          <small class="redup">Kalau gajian tanggal 25, pilih 25: laporan & anggaran dihitung 25 → 24 bulan berikutnya.</small></label>
        <div class="sambut-aksi"><button type="button" class="btn utama besar" data-selesai>Selesai, mulai catat</button><button type="button" class="btn polos" data-kembali>Kembali</button></div>`;
      isi.querySelector('[data-kembali]').onclick = () => { langkah = 1; gambar(); };
      isi.querySelector('[data-selesai]').onclick = () => {
        for (const x of S.dompet) x.saldoAwal = bacaAngka(saldo[x.id]) || 0;
        S.pengaturan.awalPeriode = Number(isi.querySelector('[data-awal]').value) || 1;
        S.pengaturan.sudahSambut = true;
        simpan(); d.close();
        toast('Siap! Tekan + untuk mencatat transaksi pertama.');
      };
    }
  }
  isi.addEventListener('input', (e) => {
    const i = e.target.closest('[data-saldo]'); if (!i) return;
    const a = i.value.replace(/[^\d]/g, ''); i.value = a ? Number(a).toLocaleString('id-ID') : '';
    saldo[i.dataset.saldo] = i.value;
  });
  gambar();
}
