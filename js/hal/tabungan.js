import { esc, ikon, modal, toast, konfirmasi, bacaAngka, angka, hariIni, jamSekarang, uid, rupiah, labelTanggal, keTanggal, BULAN } from '../util.js';
import { state, simpan, tambahTransaksi } from '../data.js';
import { statusTabungan, saldoDompet } from '../hitung.js';
import { uang, kosong, baris } from '../bersama.js';
import { pasangKlikTransaksi } from '../form.js';

const EMOJI = ['🎯', '🏍️', '🚗', '🏠', '✈️', '💍', '📱', '💻', '🎓', '🕋', '🛡️', '👶', '🎁', '🏖️', '🐷'];
const WARNA = ['#00b894', '#257de0', '#6a4ce2', '#f47230', '#ee7fac', '#f2a600', '#008a17', '#ec4647'];

const formatInput = (i) => { const a = i.value.replace(/[^\d]/g, ''); i.value = a ? Number(a).toLocaleString('id-ID') : ''; };
const tglPanjang = (iso) => { const d = keTanggal(iso); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };

export function render(el) {
  const S = state();
  const hari = hariIni();
  const semua = S.tabungan.map((g) => ({ g, s: statusTabungan(S, g, hari) }));
  const jalan = semua.filter((x) => !x.s.tercapai && !x.g.arsip);
  const selesai = semua.filter((x) => x.s.tercapai || x.g.arsip);
  const totalTerkumpul = semua.filter((x) => !x.g.arsip).reduce((s, x) => s + x.s.terkumpul, 0);
  const totalTarget = jalan.reduce((s, x) => s + x.g.target, 0);
  const perBulan = jalan.reduce((s, x) => s + (x.s.perBulan || 0), 0);

  const kartu = ({ g, s }) => {
    let info;
    if (s.tercapai) info = `<span class="status-lbl aman">${ikon('centang')}Tercapai</span>`;
    else if (g.arsip) info = '<span class="lencana">Diarsipkan</span>';
    else if (g.tenggat && s.sisaHari < 0) info = `<span class="status-lbl lewat">${ikon('peringatan')}Lewat tenggat ${esc(tglPanjang(g.tenggat))}</span>`;
    else if (s.perBulan) info = `<span class="kecil redup">Nabung <b>${uang(s.perBulan)}</b>/bulan sampai ${esc(tglPanjang(g.tenggat))}</span>`;
    else info = `<span class="kecil redup">Kurang ${uang(s.sisa)}</span>`;
    const r = 26, kel = 2 * Math.PI * r;
    return `<button type="button" class="kartu-tabung" data-g="${esc(g.id)}" style="--w:${g.warna}">
      <svg class="cincin" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="jalur"/><circle cx="32" cy="32" r="${r}" class="isi" stroke-dasharray="${(kel * s.persen).toFixed(2)} ${kel.toFixed(2)}"/></svg>
      <span class="kt-emoji">${esc(g.emoji || '🎯')}</span>
      <span class="tengah"><b>${esc(g.nama)}</b><span class="kt-angka">${uang(s.terkumpul)} <small class="redup">/ ${uang(g.target)}</small></span>${info}</span>
      <span class="kt-persen">${Math.floor(s.persen * 100)}%</span>
    </button>`;
  };

  el.innerHTML = `
  <header class="kepala-hal"><div><h1>Tabungan</h1><p class="redup">Target impian dan progresnya</p></div>
    <div class="aksi-kepala"><button type="button" class="btn utama" data-baru>${ikon('tambah')}<span>Target</span></button></div></header>
  ${S.tabungan.length ? `<section class="kartu ringkas-dompet">
    <div><span class="redup kecil">Total terkumpul</span><b class="besar">${uang(totalTerkumpul)}</b></div>
    <div><span class="redup kecil">Target berjalan</span><b>${jalan.length} · ${uang(totalTarget)}</b></div>
    ${perBulan ? `<div><span class="redup kecil">Perlu disisihkan</span><b>${uang(perBulan)}<small class="redup">/bln</small></b></div>` : ''}
  </section>` : ''}
  ${jalan.length ? `<div class="grid-tabung">${jalan.map(kartu).join('')}</div>` : S.tabungan.length ? '' : kosong('target', 'Belum ada target', 'Mau beli motor, liburan, atau dana darurat? Bikin target, setor sedikit-sedikit, dan lihat progresnya.', `<button type="button" class="btn utama" data-baru2>${ikon('tambah')}Bikin target pertama</button>`)}
  ${selesai.length ? `<div class="judul-seksi"><h2>Selesai & arsip</h2></div><div class="grid-tabung">${selesai.map(kartu).join('')}</div>` : ''}
  <p class="kecil redup catatan-bawah">${ikon('info')} Setoran mengurangi saldo dompet sumber dan tidak dihitung sebagai pengeluaran di laporan.</p>`;

  el.querySelector('[data-baru]').onclick = () => bukaTarget();
  el.querySelector('[data-baru2]')?.addEventListener('click', () => bukaTarget());
  el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => detail(S.tabungan.find((g) => g.id === b.dataset.g)));
}

function detail(g) {
  const S = state();
  const s = statusTabungan(S, g, hariIni());
  const riwayat = S.transaksi.filter((t) => t.jenis === 'tabung' && t.tabungan === g.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.dibuat - a.dibuat);
  const m = modal(g.nama, `
    <div class="detail-tabung" style="--w:${g.warna}">
      <span class="kt-emoji besar">${esc(g.emoji || '🎯')}</span>
      <div class="tengah"><b class="besar">${uang(s.terkumpul)}</b><span class="redup">dari ${uang(g.target)} · ${Math.floor(s.persen * 100)}%</span></div>
    </div>
    <div class="bilah tebal"><i style="width:${(s.persen * 100).toFixed(1)}%;background:${g.warna}"></i></div>
    <div class="rincian">
      <div><span>Kurang</span><b>${uang(s.sisa)}</b></div>
      ${g.tenggat ? `<div><span>Tenggat</span><b>${esc(tglPanjang(g.tenggat))}${s.sisaHari != null && s.sisaHari >= 0 ? ` <small class="redup">(${s.sisaHari} hari lagi)</small>` : ''}</b></div>` : ''}
      ${s.perBulan ? `<div><span>Perlu per bulan</span><b>${uang(s.perBulan)}</b></div><div><span>Atau per minggu</span><b>${uang(Math.ceil(s.sisa / Math.max(1, Math.ceil(s.sisaHari / 7))))}</b></div>` : ''}
      ${g.awal ? `<div><span>Sudah ada sebelum dicatat</span><b>${uang(g.awal)}</b></div>` : ''}
    </div>
    <div class="baris-tombol">
      <button type="button" class="btn utama" data-setor ${g.arsip ? 'disabled' : ''}>${ikon('masuk')}Setor</button>
      <button type="button" class="btn" data-ambil ${s.terkumpul - (g.awal || 0) <= 0 ? 'disabled' : ''}>${ikon('keluar')}Ambil</button>
    </div>
    <div class="judul-seksi"><h3>Riwayat setoran</h3><span class="kecil redup">${riwayat.length}</span></div>
    <div class="daftar" data-riwayat>${riwayat.length ? riwayat.map((t) => baris(t, { tanggal: true })).join('') : '<p class="redup kecil">Belum ada setoran.</p>'}</div>`,
  { kelas: 'lembar', kaki: `<button type="button" class="btn" data-ubah>${ikon('pensil')}Ubah</button><button type="button" class="btn" data-arsip>${ikon('arsip')}${g.arsip ? 'Aktifkan' : 'Arsipkan'}</button><button type="button" class="btn bahaya-garis" data-hapus>${ikon('hapus')}<span>Hapus</span></button>` });
  m.querySelector('[data-riwayat]').addEventListener('click', (e) => { if (e.target.closest('[data-trx]')) m.close(); }, true);
  pasangKlikTransaksi(m.querySelector('[data-riwayat]'));
  m.querySelector('[data-setor]').onclick = () => { m.close(); setor(g, 1); };
  m.querySelector('[data-ambil]').onclick = () => { m.close(); setor(g, -1); };
  m.querySelector('[data-ubah]').onclick = () => { m.close(); bukaTarget(g); };
  m.querySelector('[data-arsip]').onclick = () => { g.arsip = !g.arsip; simpan(); m.close(); toast(g.arsip ? 'Target diarsipkan' : 'Target aktif lagi'); };
  m.querySelector('[data-hapus]').onclick = async () => {
    const ada = riwayat.length;
    const pesan = ada ? `Hapus target "${g.nama}"? ${ada} setoran ikut dihapus dan saldonya kembali ke dompet masing-masing.` : `Hapus target "${g.nama}"?`;
    if (!(await konfirmasi(pesan, { ya: 'Hapus' }))) return;
    S.tabungan = S.tabungan.filter((x) => x.id !== g.id);
    S.transaksi = S.transaksi.filter((t) => !(t.jenis === 'tabung' && t.tabungan === g.id));
    simpan(); m.close(); toast('Target dihapus');
  };
}

function setor(g, arah) {
  const S = state();
  const s = statusTabungan(S, g, hariIni());
  const saldo = saldoDompet(S);
  const aktif = S.dompet.filter((d) => !d.arsip);
  // bawaan: dompet terakhir dipakai untuk target ini, kalau belum ada dompet dengan saldo terbesar
  let pilihDompet = g.dompet && aktif.some((d) => d.id === g.dompet) ? g.dompet : [...aktif].sort((a, b) => (saldo.get(b.id) || 0) - (saldo.get(a.id) || 0))[0]?.id;
  const bisaAmbil = s.terkumpul - (g.awal || 0);
  const saran = arah > 0 ? [s.perBulan, 50000, 100000, 500000, s.sisa].filter((v, i, a) => v > 0 && a.indexOf(v) === i).slice(0, 4) : [bisaAmbil];
  const m = modal(arah > 0 ? `Setor ke ${g.nama}` : `Ambil dari ${g.nama}`, `
    <label class="bidang"><span>Nominal</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-v placeholder="0" autocomplete="off"></div></label>
    <div class="pilihan-chip">${saran.map((v) => `<button type="button" class="chip" data-saran="${v}">${esc(rupiah(v))}${v === s.sisa && arah > 0 ? ' (lunas)' : v === s.perBulan ? ' (per bulan)' : ''}</button>`).join('')}</div>
    <div class="bidang"><span>${arah > 0 ? 'Diambil dari dompet' : 'Masuk ke dompet'}</span><div class="pilihan-chip" data-dompet>${aktif.map((d) => `<button type="button" class="chip" data-v="${esc(d.id)}" aria-pressed="${d.id === pilihDompet}">${esc(d.nama)} <small class="redup">${uang(saldo.get(d.id) || 0)}</small></button>`).join('')}</div></div>
    <label class="bidang"><span>Tanggal</span><input type="date" data-tgl value="${hariIni()}" max="${hariIni()}"></label>
    <label class="bidang"><span>Catatan</span><input type="text" data-cat maxlength="80" placeholder="opsional"></label>`,
  { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-ok>${arah > 0 ? 'Setor' : 'Ambil'}</button>` });
  const i = m.querySelector('[data-v]');
  i.oninput = () => formatInput(i);
  m.querySelectorAll('[data-saran]').forEach((b) => b.onclick = () => { i.value = angka(Number(b.dataset.saran)); i.focus(); });
  m.querySelector('[data-dompet]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    pilihDompet = b.dataset.v;
    m.querySelectorAll('[data-dompet] [data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  });
  setTimeout(() => i.focus(), 60);
  const ok = () => {
    const v = bacaAngka(i.value) || 0;
    if (v <= 0) { toast('Isi nominal dulu'); i.focus(); return; }
    if (!pilihDompet) { toast('Pilih dompet'); return; }
    if (arah < 0 && v > bisaAmbil) { toast(`Maksimal ${rupiah(bisaAmbil)}`); return; }
    const sumber = saldo.get(pilihDompet) || 0;
    tambahTransaksi({ jenis: 'tabung', tabungan: g.id, jumlah: arah * v, dompet: pilihDompet, tanggal: m.querySelector('[data-tgl]').value || hariIni(), jam: jamSekarang(), catatan: m.querySelector('[data-cat]').value.trim() });
    g.dompet = pilihDompet; simpan();
    m.close();
    const baru = statusTabungan(state(), g, hariIni());
    if (arah > 0 && baru.tercapai && !s.tercapai) toast(`🎉 Target ${g.nama} tercapai!`);
    else toast(arah > 0 ? `Setor ${rupiah(v)} · ${Math.floor(baru.persen * 100)}% tercapai` : `Diambil ${rupiah(v)}`);
    if (arah > 0 && v > sumber) setTimeout(() => toast('Catatan: saldo dompet sumber jadi minus', { jenis: 'peringatan' }), 2700);
  };
  i.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  m.querySelector('[data-ok]').onclick = ok;
}

export function bukaTarget(g = null) {
  const S = state();
  const f = g ? { ...g } : { nama: '', target: 0, awal: 0, tenggat: '', emoji: '🎯', warna: WARNA[S.tabungan.length % WARNA.length] };
  const m = modal(g ? 'Ubah target' : 'Target tabungan baru', `
    <div class="bidang"><span>Ikon</span><div class="pilihan-emoji" data-emoji>${EMOJI.map((e) => `<button type="button" data-v="${e}" aria-pressed="${f.emoji === e}">${e}</button>`).join('')}</div></div>
    <label class="bidang"><span>Nama target</span><input type="text" data-nama maxlength="40" value="${esc(f.nama)}" placeholder="mis. Dana darurat, Motor baru" autocomplete="off"></label>
    <label class="bidang"><span>Target</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-target value="${f.target ? angka(f.target) : ''}" placeholder="0" autocomplete="off"></div></label>
    <label class="bidang"><span>Tenggat (opsional)</span><input type="date" data-tenggat value="${esc(f.tenggat || '')}" min="${hariIni()}"><small class="redup">Diisi supaya kelihatan berapa yang perlu disisihkan tiap bulan.</small></label>
    <label class="bidang"><span>Sudah terkumpul sebelumnya (opsional)</span><div class="rp-besar"><span>Rp</span><input type="text" inputmode="numeric" data-awal value="${f.awal ? angka(f.awal) : ''}" placeholder="0" autocomplete="off"></div><small class="redup">Uang yang sudah ada di luar dompet yang dicatat. Tidak mengurangi saldo dompet.</small></label>
    <div class="bidang"><span>Warna</span><div class="pilihan-warna" data-warna>${WARNA.map((w) => `<button type="button" style="--w:${w}" data-v="${w}" aria-pressed="${f.warna === w}" aria-label="Warna ${w}"></button>`).join('')}</div></div>
    <p class="kecil" data-hitung></p>`,
  { kelas: 'kecil', kaki: `<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" data-ok>${g ? 'Simpan' : 'Buat target'}</button>` });
  const pilih = (w, k) => m.querySelector(w).addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    f[k] = b.dataset.v; m.querySelectorAll(w + ' [data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  });
  pilih('[data-emoji]', 'emoji'); pilih('[data-warna]', 'warna');
  const iT = m.querySelector('[data-target]'), iA = m.querySelector('[data-awal]'), iD = m.querySelector('[data-tenggat]'), out = m.querySelector('[data-hitung]');
  const hitung = () => {
    const t = bacaAngka(iT.value) || 0, a = bacaAngka(iA.value) || 0;
    if (!t || !iD.value) { out.textContent = ''; return; }
    const uji = statusTabungan({ transaksi: S.transaksi }, { id: g?.id || '_', target: t, awal: a, tenggat: iD.value }, hariIni());
    out.innerHTML = uji.perBulan ? `${ikon('info')} Perlu sekitar <b>${esc(rupiah(uji.perBulan))}</b> per bulan sampai ${esc(labelTanggal(iD.value, { panjang: true }))}.` : '';
  };
  [iT, iA].forEach((i) => i.addEventListener('input', () => { formatInput(i); hitung(); }));
  iD.addEventListener('change', hitung);
  hitung();
  setTimeout(() => m.querySelector('[data-nama]').focus(), 60);
  m.querySelector('[data-ok]').onclick = () => {
    const nama = m.querySelector('[data-nama]').value.trim();
    const target = bacaAngka(iT.value) || 0;
    if (!nama) { toast('Isi nama target'); m.querySelector('[data-nama]').focus(); return; }
    if (target <= 0) { toast('Isi nominal target'); iT.focus(); return; }
    const data = { nama, target, awal: bacaAngka(iA.value) || 0, tenggat: iD.value || '', emoji: f.emoji, warna: f.warna };
    if (g) Object.assign(g, data); else S.tabungan.push({ id: uid(), dibuat: Date.now(), arsip: false, ...data });
    simpan(); m.close(); toast(g ? 'Target disimpan' : `Target ${nama} dibuat`);
  };
}
