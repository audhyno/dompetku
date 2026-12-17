import { esc, ikon, modal, toast, konfirmasi, bacaAngka, angka, hariIni, tambahHari, selisihHari, uid, labelTanggal, keTanggal, HARI, BULAN } from '../util.js';
import { state, simpan, kategori, dompet } from '../data.js';
import { berikutnya } from '../hitung.js';
import { uang, kosong } from '../bersama.js';
import { jalankanRutin } from '../app.js';

const FREK = [['harian', 'Harian'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan'], ['tahunan', 'Tahunan']];
const PER_BULAN = { harian: 30.44, mingguan: 4.345, bulanan: 1, tahunan: 1 / 12 };
const JENIS = { keluar: 'Pengeluaran', masuk: 'Pemasukan', transfer: 'Transfer' };

const tglBerikut = (r) => berikutnya(r, r.terakhir ? tambahHari(r.terakhir, 1) : r.mulai);
const selesai = (r) => r.sampai && tglBerikut(r) > r.sampai;
export function teksFrekuensi(r) {
  const d = keTanggal(r.mulai);
  if (r.frekuensi === 'harian') return 'Tiap hari';
  if (r.frekuensi === 'mingguan') return `Tiap ${HARI[keTanggal(tglBerikut(r)).getDay()]}`;
  if (r.frekuensi === 'bulanan') return `Tiap tanggal ${r.tgl || d.getDate()}`;
  return `Tiap ${d.getDate()} ${BULAN[d.getMonth()]}`;
}

export function render(el) {
  const S = state();
  const hari = hariIni();
  const urut = [...S.rutin].sort((a, b) => (b.aktif - a.aktif) || tglBerikut(a).localeCompare(tglBerikut(b)));
  const aktif = urut.filter((r) => r.aktif && !selesai(r));
  const lain = urut.filter((r) => !r.aktif || selesai(r));
  const estKeluar = aktif.filter((r) => r.jenis === 'keluar').reduce((s, r) => s + r.jumlah * PER_BULAN[r.frekuensi], 0);
  const estMasuk = aktif.filter((r) => r.jenis === 'masuk').reduce((s, r) => s + r.jumlah * PER_BULAN[r.frekuensi], 0);

  const barisR = (r) => {
    const k = r.jenis === 'transfer' ? null : kategori(r.kategori);
    const nx = tglBerikut(r), sel = selisihHari(hari, nx);
    const n = S.transaksi.filter((t) => t.rutin === r.id).length;
    const ket = !r.aktif ? 'Dijeda' : selesai(r) ? 'Sudah berakhir' : `Berikutnya ${labelTanggal(nx)}${sel > 1 ? ` (${sel} hari lagi)` : ''}`;
    return `<div class="baris-rutin ${r.aktif && !selesai(r) ? '' : 'mati'}">
      <button type="button" class="trx" data-r="${esc(r.id)}">
        ${r.jenis === 'transfer' ? `<span class="gel" style="--w:#257de0">${ikon('transfer')}</span>` : `<span class="gel" style="--w:${k?.warna || '#8a8f98'}">${esc(k?.emoji || '❔')}</span>`}
        <span class="tengah"><span class="judul">${esc(r.nama)}</span><span class="sub">${esc(teksFrekuensi(r))} · ${esc(ket)}${n ? ` · ${n}× tercatat` : ''}</span></span>
        <span class="nominal ${r.jenis === 'masuk' ? 'masuk' : r.jenis === 'keluar' ? 'keluar' : 'netral'}">${uang(r.jenis === 'keluar' ? -r.jumlah : r.jumlah, { tanda: r.jenis === 'masuk' })}</span>
      </button>
      <label class="saklar tanpa-teks" title="${r.aktif ? 'Jeda' : 'Aktifkan'}"><input type="checkbox" data-aktif="${esc(r.id)}" ${r.aktif ? 'checked' : ''} ${selesai(r) ? 'disabled' : ''} aria-label="Aktif: ${esc(r.nama)}"><span></span></label>
    </div>`;
  };

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Transaksi rutin</h1><p class="redup">Gaji, kos, cicilan, langganan: tercatat otomatis</p></div>
    <div class="aksi-kepala"><button type="button" class="btn utama" data-baru>${ikon('tambah')}<span>Rutin</span></button></div></header>
  ${S.rutin.length ? `<section class="kartu ringkas-dompet">
    <div><span class="redup kecil">Perkiraan keluar/bulan</span><b class="teks-keluar">${uang(estKeluar)}</b></div>
    <div><span class="redup kecil">Perkiraan masuk/bulan</span><b class="teks-masuk">${uang(estMasuk)}</b></div>
    <div><span class="redup kecil">Aktif</span><b>${aktif.length}</b></div></section>` : ''}
  ${aktif.length ? `<div class="kartu daftar">${aktif.map(barisR).join('')}</div>` : S.rutin.length ? '' : kosong('ulang', 'Belum ada transaksi rutin', 'Catat sekali, berikutnya otomatis: gaji tiap tanggal 25, kos tiap tanggal 1, Netflix tiap bulan, dan lainnya.', `<button type="button" class="btn utama" data-baru2>${ikon('tambah')}Tambah transaksi rutin</button>`)}
  ${lain.length ? `<div class="judul-seksi"><h2>Dijeda & berakhir</h2></div><div class="kartu daftar">${lain.map(barisR).join('')}</div>` : ''}
  <p class="kecil redup catatan-bawah">${ikon('info')} Transaksi dibuat otomatis saat aplikasi dibuka pada atau setelah tanggal jatuh tempo, termasuk yang terlewat waktu aplikasi tidak dibuka.</p>`;

  el.querySelector('[data-baru]').onclick = () => bukaRutin();
  el.querySelector('[data-baru2]')?.addEventListener('click', () => bukaRutin());
  el.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => bukaRutin(S.rutin.find((r) => r.id === b.dataset.r)));
  el.querySelectorAll('[data-aktif]').forEach((c) => c.onchange = async () => {
    const r = S.rutin.find((x) => x.id === c.dataset.aktif);
    if (c.checked) {
      const terlewat = r.terakhir && berikutnya(r, tambahHari(r.terakhir, 1)) < hari;
      if (terlewat && !(await konfirmasi('Catat juga transaksi yang jatuh tempo selama dijeda?', { judul: 'Aktifkan lagi', ya: 'Ya, catat', bahaya: false }))) r.terakhir = tambahHari(hari, -1);
      r.aktif = true; simpan(); jalankanRutin();
      toast(`${r.nama} aktif lagi`);
    } else { r.aktif = false; simpan(); toast(`${r.nama} dijeda`); }
  });
}

export function bukaRutin(r = null) {
  const S = state();
  const katPertama = (j) => S.kategori.find((k) => k.jenis === j && !k.arsip)?.id;
  const aktifD = S.dompet.filter((d) => !d.arsip || d.id === r?.dompet || d.id === r?.ke);
  const nxAwal = r ? tglBerikut(r) : hariIni();
  const f = r ? { ...r, berikut: nxAwal } : { nama: '', jenis: 'keluar', jumlah: 0, kategori: katPertama('keluar'), dompet: aktifD[0]?.id, ke: aktifD[1]?.id, frekuensi: 'bulanan', berikut: hariIni(), sampai: '', catatan: '' };

  const m = modal(r ? 'Ubah transaksi rutin' : 'Transaksi rutin baru', '<div data-isi></div>', {
    kelas: 'kecil',
    kaki: `${r ? `<button type="button" class="btn bahaya-garis" data-hapus>${ikon('hapus')}<span>Hapus</span></button>` : '<button type="button" class="btn" data-tutup>Batal</button>'}<button type="button" class="btn utama" data-ok>Simpan</button>`,
  });
  const isi = m.querySelector('[data-isi]');
  const opsiDompet = (sel) => aktifD.map((d) => `<option value="${esc(d.id)}" ${d.id === sel ? 'selected' : ''}>${esc(d.nama)}</option>`).join('');
  function gambar() {
    const kat = S.kategori.filter((k) => k.jenis === f.jenis && (!k.arsip || k.id === f.kategori));
    const d = keTanggal(f.berikut);
    const ket = f.frekuensi === 'harian' ? 'tiap hari' : f.frekuensi === 'mingguan' ? `tiap ${HARI[d.getDay()]}` : f.frekuensi === 'bulanan' ? `tiap tanggal ${d.getDate()}${d.getDate() > 28 ? ' (bulan yang lebih pendek: tanggal terakhir)' : ''}` : `tiap ${d.getDate()} ${BULAN[d.getMonth()]}`;
    isi.innerHTML = `
      <div class="segmen" data-jenis>${Object.entries(JENIS).map(([v, n]) => `<button type="button" data-v="${v}" aria-selected="${f.jenis === v}">${n}</button>`).join('')}</div>
      <label class="bidang"><span>Nama</span><input type="text" data-nama maxlength="40" value="${esc(f.nama)}" placeholder="${f.jenis === 'masuk' ? 'mis. Gaji kantor' : f.jenis === 'transfer' ? 'mis. Isi GoPay' : 'mis. Kos, Netflix, Cicilan motor'}" autocomplete="off"></label>
      <label class="bidang"><span>Nominal</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-jumlah value="${f.jumlah ? angka(f.jumlah) : ''}" placeholder="0" autocomplete="off"></div></label>
      ${f.jenis === 'transfer'
    ? `<div class="dua-kolom"><label class="bidang"><span>Dari</span><select data-dompet>${opsiDompet(f.dompet)}</select></label><label class="bidang"><span>Ke</span><select data-ke>${opsiDompet(f.ke)}</select></label></div>`
    : `<div class="dua-kolom"><label class="bidang"><span>Kategori</span><select data-kat>${kat.map((k) => `<option value="${esc(k.id)}" ${k.id === f.kategori ? 'selected' : ''}>${esc(k.emoji)} ${esc(k.nama)}</option>`).join('')}</select></label>
        <label class="bidang"><span>${f.jenis === 'masuk' ? 'Masuk ke' : 'Dari dompet'}</span><select data-dompet>${opsiDompet(f.dompet)}</select></label></div>`}
      <div class="bidang"><span>Ulangi</span><div class="segmen kecil" data-frek>${FREK.map(([v, n]) => `<button type="button" data-v="${v}" aria-selected="${f.frekuensi === v}">${n}</button>`).join('')}</div></div>
      <div class="dua-kolom"><label class="bidang"><span>${r ? 'Jatuh tempo berikutnya' : 'Mulai'}</span><input type="date" data-berikut value="${esc(f.berikut)}"></label>
        <label class="bidang"><span>Berakhir (opsional)</span><input type="date" data-sampai value="${esc(f.sampai || '')}" min="${esc(f.berikut)}"></label></div>
      <p class="kecil redup">${ikon('ulang')} Dicatat ${esc(ket)} mulai ${esc(labelTanggal(f.berikut, { panjang: true }))}${f.sampai ? ` sampai ${esc(labelTanggal(f.sampai, { panjang: true }))}` : ''}.${f.berikut < hariIni() ? ' <b>Tanggal yang sudah lewat akan langsung dicatat.</b>' : ''}</p>
      ${r ? `<p class="kecil redup">${S.transaksi.filter((t) => t.rutin === r.id).length} transaksi sudah tercatat dari aturan ini. Mengubah aturan tidak mengubah transaksi yang sudah ada.</p>` : ''}`;
  }
  const baca = () => {
    f.nama = isi.querySelector('[data-nama]').value;
    f.jumlah = bacaAngka(isi.querySelector('[data-jumlah]').value) || 0;
    f.kategori = isi.querySelector('[data-kat]')?.value || f.kategori;
    f.dompet = isi.querySelector('[data-dompet]')?.value || f.dompet;
    f.ke = isi.querySelector('[data-ke]')?.value || f.ke;
    f.berikut = isi.querySelector('[data-berikut]').value || f.berikut;
    f.sampai = isi.querySelector('[data-sampai]').value;
  };
  isi.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    baca();
    if (b.closest('[data-jenis]')) { f.jenis = b.dataset.v; if (f.jenis !== 'transfer' && kategori(f.kategori)?.jenis !== f.jenis) f.kategori = katPertama(f.jenis); }
    else if (b.closest('[data-frek]')) f.frekuensi = b.dataset.v;
    gambar();
  });
  isi.addEventListener('input', (e) => {
    if (e.target.matches('[data-jumlah]')) { const a = e.target.value.replace(/[^\d]/g, ''); e.target.value = a ? Number(a).toLocaleString('id-ID') : ''; }
  });
  isi.addEventListener('change', (e) => { if (e.target.matches('[data-berikut],[data-sampai]')) { baca(); gambar(); } });
  gambar();

  m.querySelector('[data-ok]').onclick = () => {
    baca();
    if (f.jumlah <= 0) { toast('Isi nominal'); isi.querySelector('[data-jumlah]').focus(); return; }
    if (f.jenis === 'transfer' && f.dompet === f.ke) { toast('Dompet asal dan tujuan harus berbeda'); return; }
    if (f.sampai && f.sampai < f.berikut) { toast('Tanggal berakhir sebelum tanggal mulai'); return; }
    const nama = f.nama.trim() || (f.jenis === 'transfer' ? `Transfer ke ${dompet(f.ke)?.nama}` : kategori(f.kategori)?.nama || 'Rutin');
    const data = { nama, jenis: f.jenis, jumlah: f.jumlah, kategori: f.jenis === 'transfer' ? undefined : f.kategori, dompet: f.dompet, ke: f.jenis === 'transfer' ? f.ke : undefined, frekuensi: f.frekuensi, sampai: f.sampai || '' };
    const jadwalBerubah = !r || f.berikut !== nxAwal || f.frekuensi !== r.frekuensi;
    if (jadwalBerubah) Object.assign(data, { mulai: f.berikut, tgl: keTanggal(f.berikut).getDate(), terakhir: tambahHari(f.berikut, -1) });
    if (r) Object.assign(r, data);
    else S.rutin.push({ id: uid(), aktif: true, catatan: '', ...data });
    simpan(); m.close();
    jalankanRutin();
    toast(r ? 'Aturan rutin disimpan' : `${nama} akan dicatat otomatis`);
  };
  m.querySelector('[data-hapus]')?.addEventListener('click', async () => {
    const n = S.transaksi.filter((t) => t.rutin === r.id).length;
    if (!(await konfirmasi(`Hapus aturan "${r.nama}"?${n ? ` ${n} transaksi yang sudah tercatat tetap disimpan.` : ''}`, { ya: 'Hapus' }))) return;
    S.rutin = S.rutin.filter((x) => x.id !== r.id);
    simpan(); m.close(); toast('Aturan rutin dihapus');
  });
}
