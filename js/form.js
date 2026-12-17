// Lembar "Catat transaksi": nominal dengan kalkulator, kategori pintar, dompet,
// tanggal, catatan, dan opsi jadikan rutin. Dipakai untuk tambah & edit.
import { esc, ikon, modal, toast, rupiah, hariIni, tambahHari, jamSekarang, uid, getar, labelTanggal, keTanggal } from './util.js';
import { state, simpan, kategori, dompet, hapusTransaksi } from './data.js';
import { hitungEkspresi, anggaranPeriode, periode } from './hitung.js';

const JUDUL = { keluar: 'Pengeluaran', masuk: 'Pemasukan', transfer: 'Transfer' };
const sentuh = () => window.matchMedia('(pointer:coarse)').matches;

// Kategori diurutkan dari yang paling sering dipakai 60 hari terakhir
function urutKategori(jenis) {
  const S = state(), batas = tambahHari(hariIni(), -60), n = new Map();
  for (const t of S.transaksi) if (t.jenis === jenis && t.tanggal >= batas) n.set(t.kategori, (n.get(t.kategori) || 0) + 1);
  const daftar = S.kategori.filter((k) => k.jenis === jenis && !k.arsip);
  return daftar.map((k, i) => [k, n.get(k.id) || 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
}
function dompetUtama() {
  const S = state(), n = new Map();
  for (const t of S.transaksi.slice(-60)) n.set(t.dompet, (n.get(t.dompet) || 0) + 1);
  const aktif = S.dompet.filter((d) => !d.arsip);
  return [...aktif].sort((a, b) => (n.get(b.id) || 0) - (n.get(a.id) || 0))[0]?.id || aktif[0]?.id;
}

export function bukaForm(awal = null, { jenis: jenisAwal, kategori: katAwal, dompet: dompetAwal } = {}) {
  const S = state();
  const edit = !!awal;
  const f = {
    jenis: awal?.jenis || jenisAwal || 'keluar',
    ekspresi: awal ? String(awal.jumlah) : '',
    kategori: awal?.kategori || katAwal || null,
    dompet: awal?.dompet || dompetAwal || dompetUtama(),
    ke: awal?.ke || null,
    tanggal: awal?.tanggal || hariIni(),
    jam: awal?.jam ?? jamSekarang(),
    catatan: awal?.catatan || '',
    biaya: '',
    rutin: false, frekuensi: 'bulanan',
  };
  if (f.jenis === 'transfer' && !f.ke) f.ke = S.dompet.find((d) => !d.arsip && d.id !== f.dompet)?.id;

  const d = modal(edit ? 'Ubah transaksi' : 'Catat transaksi', '<div data-isi></div>', {
    kelas: 'lembar form-trx',
    atas: `<div class="segmen" role="tablist">${['keluar', 'masuk', 'transfer'].map((j) => `<button type="button" role="tab" data-jenis="${j}" aria-selected="${f.jenis === j}">${JUDUL[j]}</button>`).join('')}</div>
      <div class="nominal-kotak" data-nominal-kotak><span class="rp">Rp</span><input class="nominal-input" data-nominal ${sentuh() ? 'inputmode="none"' : 'inputmode="decimal"'} autocomplete="off" placeholder="0" aria-label="Nominal" value="${esc(f.ekspresi)}"><span class="hasil" data-hasil></span></div>`,
    kaki: `${edit ? `<button type="button" class="btn bahaya-garis" data-hapus>${ikon('hapus')}<span>Hapus</span></button>` : `<button type="button" class="btn" data-lagi title="Simpan lalu catat lagi">${ikon('tambah')}<span>Simpan & lagi</span></button>`}<button type="button" class="btn utama" data-simpan>${ikon('centang')}Simpan</button>`,
  });
  const isi = d.querySelector('[data-isi]');
  const inp = d.querySelector('[data-nominal]');
  const hasil = d.querySelector('[data-hasil]');

  const nilai = () => hitungEkspresi(f.ekspresi);
  function perbaruiNominal() {
    const v = nilai();
    const adaOp = /[+\-×÷*/]/.test(f.ekspresi.replace(/^-/, ''));
    hasil.textContent = isNaN(v) ? 'cek lagi' : adaOp ? '= ' + rupiah(v) : '';
    hasil.classList.toggle('galat', isNaN(v));
    d.querySelector('[data-nominal-kotak]').dataset.jenis = f.jenis;
  }
  // Tampilkan ekspresi dengan pemisah ribuan saat mengetik (12500 → 12.500)
  function rapikan(s) {
    return s.replace(/\d+/g, (x) => x.length > 3 ? Number(x).toLocaleString('id-ID') : x).replace(/\*/g, '×').replace(/\//g, '÷');
  }
  function setEkspresi(s) {
    // boleh akhiran rb/k/jt (mis. 15rb, 1,5jt) selain angka & operator
    f.ekspresi = s.toLowerCase().replace(/\./g, '').replace(/[^\d+\-×÷*/rbjtk]/g, '');
    inp.value = rapikan(f.ekspresi);
    perbaruiNominal();
  }

  function gambar() {
    const k = urutKategori(f.jenis === 'transfer' ? 'keluar' : f.jenis);
    if (f.jenis !== 'transfer' && f.kategori && kategori(f.kategori)?.jenis !== f.jenis) f.kategori = null;
    const dompetAktif = S.dompet.filter((x) => !x.arsip || x.id === f.dompet || x.id === f.ke);
    const chipDompet = (sel, attr) => `<div class="chip-gulir">${dompetAktif.map((x) => `<button type="button" class="chip-dompet" ${attr}="${esc(x.id)}" aria-pressed="${sel === x.id}" style="--w:${x.warna}"><i></i>${esc(x.nama)}</button>`).join('')}</div>`;
    const sarCatatan = [...new Set(S.transaksi.filter((t) => t.catatan && (f.jenis === 'transfer' ? t.jenis === 'transfer' : t.kategori === f.kategori)).slice(-40).reverse().map((t) => t.catatan))].slice(0, 6);
    isi.innerHTML = `
      ${sentuh() ? `<div class="pad-nominal">${['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '000', '0', '⌫', '+'].map((x) => `<button type="button" data-tombol="${x}" class="${'÷×−+'.includes(x) ? 'op' : ''}${x === '⌫' ? ' hapus' : ''}" aria-label="${x === '⌫' ? 'Hapus' : x}">${x === '⌫' ? ikon('hapusKiri') : x}</button>`).join('')}</div>` : ''}
      ${f.jenis === 'transfer' ? `
        <div class="bidang"><span class="lbl">Dari</span>${chipDompet(f.dompet, 'data-dari')}</div>
        <div class="bidang"><span class="lbl">Ke</span>${chipDompet(f.ke, 'data-ke')}</div>
        ${edit ? '' : `<label class="bidang baris-input"><span class="lbl">Biaya admin <small>(opsional, dicatat sebagai pengeluaran)</small></span><input type="text" inputmode="numeric" data-biaya placeholder="mis. 2.500" value="${esc(f.biaya)}"></label>`}`
    : `
        <div class="bidang"><span class="lbl">Kategori</span>
          <div class="grid-kat">${k.map((x) => `<button type="button" data-kat="${esc(x.id)}" aria-pressed="${f.kategori === x.id}" style="--w:${x.warna}"><span class="emo">${esc(x.emoji)}</span><span>${esc(x.nama)}</span></button>`).join('')}
            <a class="tambah-kat" href="#/kategori" data-tutup>${ikon('tambah')}<span>Kelola</span></a></div></div>
        <div class="bidang"><span class="lbl">${f.jenis === 'masuk' ? 'Masuk ke' : 'Dari dompet'}</span>${chipDompet(f.dompet, 'data-dompet')}</div>`}
      <div class="bidang"><span class="lbl">Tanggal</span>
        <div class="chip-gulir">
          <button type="button" class="chip" data-tgl="${hariIni()}" aria-pressed="${f.tanggal === hariIni()}">Hari ini</button>
          <button type="button" class="chip" data-tgl="${tambahHari(hariIni(), -1)}" aria-pressed="${f.tanggal === tambahHari(hariIni(), -1)}">Kemarin</button>
          <label class="chip pilih-tgl" aria-pressed="${f.tanggal !== hariIni() && f.tanggal !== tambahHari(hariIni(), -1)}">${ikon('kalender')}<span>${f.tanggal !== hariIni() && f.tanggal !== tambahHari(hariIni(), -1) ? esc(labelTanggal(f.tanggal)) : 'Pilih'}</span><input type="date" data-tgl-pilih value="${f.tanggal}" max="${tambahHari(hariIni(), 366)}" aria-label="Pilih tanggal"></label>
          <label class="chip jam">${ikon('jam')}<input type="time" data-jam value="${esc(f.jam)}" aria-label="Jam"></label>
        </div></div>
      <label class="bidang baris-input"><span class="lbl">Catatan</span><input type="text" data-catatan maxlength="120" placeholder="${f.jenis === 'transfer' ? 'mis. isi saldo e-wallet' : 'mis. nasi padang, bensin, token listrik'}" value="${esc(f.catatan)}" enterkeyhint="done"></label>
      ${sarCatatan.length ? `<div class="saran-catatan">${sarCatatan.map((c) => `<button type="button" class="chip kecil" data-saran="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      ${edit ? '' : `<div class="bidang rutin-baris"><label class="saklar"><input type="checkbox" data-rutin ${f.rutin ? 'checked' : ''}><span></span>Jadikan transaksi rutin</label>
        ${f.rutin ? `<div class="segmen kecil">${[['harian', 'Harian'], ['mingguan', 'Mingguan'], ['bulanan', 'Bulanan'], ['tahunan', 'Tahunan']].map(([v, n]) => `<button type="button" data-frek="${v}" aria-selected="${f.frekuensi === v}">${n}</button>`).join('')}</div>
        <p class="kecil redup">${ikon('ulang')} Dicatat otomatis ${f.frekuensi === 'bulanan' ? `tiap tanggal ${keTanggal(f.tanggal).getDate()}` : f.frekuensi === 'mingguan' ? 'tiap minggu di hari yang sama' : f.frekuensi === 'harian' ? 'tiap hari' : 'tiap tahun di tanggal yang sama'} mulai ${esc(labelTanggal(f.tanggal))}. Atur di menu Transaksi rutin.</p>` : ''}</div>`}`;
    perbaruiNominal();
  }

  // ---------- Interaksi ----------
  d.querySelectorAll('[data-jenis]').forEach((b) => b.onclick = () => {
    f.jenis = b.dataset.jenis;
    d.querySelectorAll('[data-jenis]').forEach((x) => x.setAttribute('aria-selected', x === b));
    if (f.jenis === 'transfer' && (!f.ke || f.ke === f.dompet)) f.ke = S.dompet.find((x) => !x.arsip && x.id !== f.dompet)?.id;
    gambar();
    if (!sentuh()) inp.focus();
  });
  inp.addEventListener('input', () => setEkspresi(inp.value.replace(/−/g, '-')));
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); simpanForm(false); } });
  isi.addEventListener('click', (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.tombol) {
      getar();
      const x = t.dataset.tombol;
      let s = f.ekspresi;
      if (x === '⌫') s = s.slice(0, -1);
      else if ('÷×−+'.includes(x)) { const op = { '÷': '/', '×': '*', '−': '-', '+': '+' }[x]; s = s.replace(/[+\-*/×÷]$/, '') + (s ? op : ''); }
      else if (s.replace(/[^\d]/g, '').length < 15) s += x;
      setEkspresi(s);
      return;
    }
    if (t.dataset.kat) { f.kategori = t.dataset.kat; getar(); gambar(); return; }
    if (t.dataset.dompet) { f.dompet = t.dataset.dompet; gambar(); return; }
    if (t.dataset.dari) { f.dompet = t.dataset.dari; if (f.ke === f.dompet) f.ke = S.dompet.find((x) => !x.arsip && x.id !== f.dompet)?.id; gambar(); return; }
    if (t.dataset.ke) { f.ke = t.dataset.ke; if (f.ke === f.dompet) f.dompet = S.dompet.find((x) => !x.arsip && x.id !== f.ke)?.id; gambar(); return; }
    if (t.dataset.tgl) { f.tanggal = t.dataset.tgl; gambar(); return; }
    if (t.dataset.saran) { f.catatan = t.dataset.saran; d.querySelector('[data-catatan]').value = f.catatan; return; }
    if (t.dataset.frek) { f.frekuensi = t.dataset.frek; gambar(); }
  });
  isi.addEventListener('change', (e) => {
    if (e.target.matches('[data-tgl-pilih]') && e.target.value) { f.tanggal = e.target.value; gambar(); }
    if (e.target.matches('[data-jam]')) f.jam = e.target.value;
    if (e.target.matches('[data-rutin]')) { f.rutin = e.target.checked; gambar(); }
  });
  isi.addEventListener('input', (e) => {
    if (e.target.matches('[data-catatan]')) f.catatan = e.target.value;
    if (e.target.matches('[data-biaya]')) f.biaya = e.target.value;
  });

  function simpanForm(lagi) {
    const v = nilai();
    const salah = (pesan) => { toast(pesan, { jenis: 'galat' }); getar(30); return false; };
    if (!(v > 0)) { inp.focus(); return salah('Isi nominal dulu (lebih dari 0)'); }
    if (v > 1e13) return salah('Nominal terlalu besar');
    if (f.jenis !== 'transfer' && !f.kategori) return salah('Pilih kategori dulu');
    if (!f.dompet || !dompet(f.dompet)) return salah('Pilih dompet dulu');
    if (f.jenis === 'transfer' && (!f.ke || f.ke === f.dompet)) return salah('Pilih dompet tujuan yang berbeda');
    const biaya = f.jenis === 'transfer' ? hitungEkspresi(String(f.biaya).replace(/\./g, '')) : 0;
    if (f.biaya && !(biaya >= 0)) return salah('Biaya admin tidak valid');

    const data = { jenis: f.jenis, jumlah: v, kategori: f.jenis === 'transfer' ? null : f.kategori, dompet: f.dompet, ke: f.jenis === 'transfer' ? f.ke : null, tanggal: f.tanggal, jam: f.jam || '', catatan: f.catatan.trim() };
    let baru;
    if (edit) {
      Object.assign(awal, data);
      baru = awal;
    } else {
      baru = { id: uid(), dibuat: Date.now(), ...data };
      S.transaksi.push(baru);
      if (biaya > 0) S.transaksi.push({ id: uid(), dibuat: Date.now(), jenis: 'keluar', jumlah: biaya, kategori: kategori('admin') ? 'admin' : S.kategori.find((k) => k.jenis === 'keluar')?.id, dompet: f.dompet, tanggal: f.tanggal, jam: f.jam, catatan: `Biaya transfer ke ${dompet(f.ke)?.nama || ''}`, induk: baru.id });
      if (f.rutin) {
        const r = { id: uid(), nama: f.catatan.trim() || (f.jenis === 'transfer' ? 'Transfer rutin' : kategori(f.kategori)?.nama), jenis: f.jenis, jumlah: v, kategori: data.kategori, dompet: f.dompet, ke: data.ke, catatan: data.catatan, frekuensi: f.frekuensi, tgl: keTanggal(f.tanggal).getDate(), mulai: f.tanggal, terakhir: f.tanggal, aktif: true };
        S.rutin.push(r);
        baru.rutin = r.id;
      }
    }
    simpan();
    getar(12);
    const idBaru = baru.id;
    toast(edit ? 'Perubahan disimpan' : `${JUDUL[f.jenis]} ${rupiah(v)} dicatat`, edit ? {} : {
      aksi: 'Urungkan', onAksi: () => {
        hapusTransaksi(idBaru);
        S.transaksi = S.transaksi.filter((t) => t.induk !== idBaru);
        if (baru.rutin && f.rutin) S.rutin = S.rutin.filter((r) => r.id !== baru.rutin);
        simpan(); toast('Dibatalkan');
      },
    });
    if (f.jenis === 'keluar') setTimeout(() => peringatanAnggaran(f.kategori), 2700);
    if (lagi) {
      d.close();
      bukaForm(null, { jenis: f.jenis, dompet: f.dompet });
    } else d.close();
    return true;
  }
  d.querySelector('[data-simpan]').onclick = () => simpanForm(false);
  d.querySelector('[data-lagi]')?.addEventListener('click', () => simpanForm(true));
  d.querySelector('[data-hapus]')?.addEventListener('click', () => {
    const x = hapusTransaksi(awal.id);
    d.close();
    if (x) toast('Transaksi dihapus', { aksi: 'Urungkan', onAksi: () => { S.transaksi.push(x); simpan(); } });
  });

  gambar();
  setEkspresi(f.ekspresi);
  if (!sentuh()) { inp.focus(); inp.select(); }
  return d;
}

// Beri tahu kalau anggaran kategori ini hampir habis / terlewati
function peringatanAnggaran(idKat) {
  const S = state();
  const p = periode(hariIni(), S.pengaturan.awalPeriode);
  const a = anggaranPeriode(S, p);
  const x = a.kat.find((k) => k.id === idKat);
  const k = kategori(idKat);
  if (x && x.status === 'lewat') toast(`⚠️ Anggaran ${k?.nama} lewat ${rupiah(-x.sisa)}`, { jenis: 'peringatan' });
  else if (x && x.status === 'hampir') toast(`Anggaran ${k?.nama} tinggal ${rupiah(x.sisa)}`, { jenis: 'peringatan' });
  else if (a.total && a.total.status === 'lewat') toast(`⚠️ Total anggaran bulan ini sudah lewat ${rupiah(-a.total.sisa)}`, { jenis: 'peringatan' });
}

// Buka transaksi yang diklik di daftar mana pun (pakai delegasi)
export function pasangKlikTransaksi(el) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-trx]');
    if (!b) return;
    const t = state().transaksi.find((x) => x.id === b.dataset.trx);
    if (!t) return;
    if (t.jenis === 'tabung' || t.jenis === 'sesuai') detailKhusus(t);
    else bukaForm(t);
  });
}
// Setoran tabungan & penyesuaian saldo: cukup lihat & hapus
function detailKhusus(t) {
  const S = state();
  const judul = t.jenis === 'tabung' ? (t.jumlah >= 0 ? 'Setoran tabungan' : 'Ambil dari tabungan') : 'Penyesuaian saldo';
  const d = modal(judul, `<div class="rincian">
    <div><span>Nominal</span><b>${esc(rupiah(t.jumlah, { tanda: t.jenis === 'sesuai' }))}</b></div>
    <div><span>Dompet</span><b>${esc(dompet(t.dompet)?.nama || '-')}</b></div>
    <div><span>Tanggal</span><b>${esc(labelTanggal(t.tanggal, { panjang: true }))}</b></div>
    ${t.catatan ? `<div><span>Catatan</span><b>${esc(t.catatan)}</b></div>` : ''}</div>
    <p class="kecil redup">${t.jenis === 'tabung' ? 'Ubah setoran lewat menu Tabungan. Menghapus ini mengembalikan saldo dompet.' : 'Menghapus penyesuaian mengembalikan saldo dompet seperti sebelumnya.'}</p>`,
  { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Tutup</button><button type="button" class="btn bahaya" data-hapus>${ikon('hapus')}Hapus</button>` });
  d.querySelector('[data-hapus]').onclick = () => {
    const x = hapusTransaksi(t.id); d.close();
    if (x) toast('Dihapus', { aksi: 'Urungkan', onAksi: () => { S.transaksi.push(x); simpan(); } });
  };
}
