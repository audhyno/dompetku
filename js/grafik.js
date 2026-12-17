// Grafik SVG ringan tanpa pustaka. Warna mengikuti entitas:
// pemasukan = seri 1 (biru), pengeluaran = seri 2 (oranye). Semua grafik
// punya tooltip saat disentuh/diarahkan, dan grafik tren punya tampilan tabel.
import { esc, rupiah, ringkas, labelTanggal, keTanggal } from './util.js';

const NS = 'http://www.w3.org/2000/svg';

// Batang dengan ujung atas membulat 4px, menempel di garis dasar
function batang(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}
function skalaBagus(maks) {
  if (maks <= 0) return { atas: 1, langkah: [0, 1] };
  const kasar = maks / 3;
  const p = 10 ** Math.floor(Math.log10(kasar));
  const k = [1, 2, 2.5, 5, 10].find((x) => x * p >= kasar) * p;
  const atas = Math.ceil(maks / k) * k;
  const langkah = []; for (let v = 0; v <= atas + 1e-9; v += k) langkah.push(v);
  return { atas, langkah };
}

// Pasang tooltip & ukuran ulang otomatis pada wadah grafik
function wadahGrafik(el, gambar) {
  el.classList.add('grafik');
  let lebar = 0;
  const ro = new ResizeObserver(() => { const w = Math.round(el.clientWidth); if (w && w !== lebar) { lebar = w; gambar(w); } });
  ro.observe(el);
  return () => ro.disconnect();
}
function tooltip(el) {
  let t = el.querySelector('.tip');
  if (!t) { t = document.createElement('div'); t.className = 'tip'; t.setAttribute('role', 'status'); el.append(t); }
  return {
    tampil(html, x, y) {
      t.innerHTML = html; t.classList.add('tampil');
      const w = t.offsetWidth, W = el.clientWidth;
      t.style.left = Math.max(4, Math.min(W - w - 4, x - w / 2)) + 'px';
      t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px';
    },
    sembunyi() { t.classList.remove('tampil'); },
  };
}

// ---------- 1. Tren pemasukan vs pengeluaran (batang berkelompok) ----------
export function grafikTren(el, data) {
  const tip = tooltip(el);
  const gambar = (W) => {
    const H = 220, kiri = 44, kanan = 8, atas = 12, bawah = 26;
    const maks = Math.max(...data.map((d) => Math.max(d.masuk, d.keluar)), 0);
    const { atas: puncak, langkah } = skalaBagus(maks);
    const lw = W - kiri - kanan, lh = H - atas - bawah;
    const kel = lw / data.length;
    const bw = Math.max(6, Math.min(28, (kel - 14) / 2));
    const y = (v) => atas + lh - (v / puncak) * lh;
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik pemasukan dan pengeluaran ${data.length} periode terakhir">`;
    for (const v of langkah) s += `<line class="grid" x1="${kiri}" x2="${W - kanan}" y1="${y(v)}" y2="${y(v)}"/><text class="sumbu" x="${kiri - 6}" y="${y(v) + 4}" text-anchor="end">${v ? esc(ringkas(v)) : '0'}</text>`;
    data.forEach((d, i) => {
      const cx = kiri + kel * i + kel / 2;
      s += `<path class="seri-1" d="${batang(cx - bw - 1, y(d.masuk), bw, atas + lh - y(d.masuk))}"/>`;
      s += `<path class="seri-2" d="${batang(cx + 1, y(d.keluar), bw, atas + lh - y(d.keluar))}"/>`;
      s += `<text class="sumbu ${i === data.length - 1 ? 'tebal' : ''}" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(d.pendek)}</text>`;
      s += `<rect class="hit" data-i="${i}" x="${kiri + kel * i}" y="${atas}" width="${kel}" height="${lh}"/>`;
    });
    s += `<line class="dasar" x1="${kiri}" x2="${W - kanan}" y1="${atas + lh}" y2="${atas + lh}"/></svg>`;
    el.querySelector('.kanvas').innerHTML = s;
    el.querySelectorAll('.hit').forEach((r) => {
      const tunjuk = () => {
        const d = data[r.dataset.i];
        el.querySelectorAll('.hit').forEach((x) => x.classList.toggle('aktif', x === r));
        tip.tampil(`<b>${esc(d.label)}</b><span><i class="kotak seri-1"></i>Pemasukan <b>${esc(rupiah(d.masuk))}</b></span><span><i class="kotak seri-2"></i>Pengeluaran <b>${esc(rupiah(d.keluar))}</b></span><span class="redup">Selisih ${esc(rupiah(d.selisih, { tanda: true }))}</span>`, Number(r.getAttribute('x')) + kel / 2, y(Math.max(d.masuk, d.keluar)));
      };
      r.addEventListener('pointerenter', tunjuk);
      r.addEventListener('click', tunjuk);
    });
    el.querySelector('svg').addEventListener('pointerleave', () => { tip.sembunyi(); el.querySelectorAll('.hit').forEach((x) => x.classList.remove('aktif')); });
  };
  el.innerHTML = `<div class="legenda"><span><i class="kotak seri-1"></i>Pemasukan</span><span><i class="kotak seri-2"></i>Pengeluaran</span></div><div class="kanvas"></div>`;
  return wadahGrafik(el, gambar);
}
export function tabelTren(data) {
  return `<div class="tabel-wrap"><table><thead><tr><th>Periode</th><th class="kanan">Pemasukan</th><th class="kanan">Pengeluaran</th><th class="kanan">Selisih</th></tr></thead><tbody>${data.map((d) => `<tr><td>${esc(d.label)}</td><td class="kanan">${esc(rupiah(d.masuk))}</td><td class="kanan">${esc(rupiah(d.keluar))}</td><td class="kanan ${d.selisih < 0 ? 'minus' : ''}">${esc(rupiah(d.selisih, { tanda: true }))}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- 2. Laju pengeluaran: kumulatif vs jatah anggaran ----------
export function grafikLaju(el, { kum, p, batas, hariIniIso }) {
  const tip = tooltip(el);
  const gambar = (W) => {
    const H = 200, kiri = 44, kanan = 12, atas = 14, bawah = 24;
    const akhir = kum.length ? kum[kum.length - 1].total : 0;
    const maks = Math.max(akhir, batas || 0) * 1.05;
    const { atas: puncak, langkah } = skalaBagus(maks);
    const lw = W - kiri - kanan, lh = H - atas - bawah;
    const x = (i) => kiri + (p.hari <= 1 ? 0 : (i / (p.hari - 1)) * lw);
    const y = (v) => atas + lh - (v / puncak) * lh;
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pengeluaran kumulatif periode ${esc(p.label)}">`;
    for (const v of langkah) s += `<line class="grid" x1="${kiri}" x2="${W - kanan}" y1="${y(v)}" y2="${y(v)}"/><text class="sumbu" x="${kiri - 6}" y="${y(v) + 4}" text-anchor="end">${v ? esc(ringkas(v)) : '0'}</text>`;
    // label sumbu-x: awal, tengah, akhir
    for (const i of [0, Math.floor((p.hari - 1) / 2), p.hari - 1]) {
      const d = keTanggal(p.mulai); d.setDate(d.getDate() + i);
      s += `<text class="sumbu" x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === p.hari - 1 ? 'end' : 'middle'}">${d.getDate()}/${d.getMonth() + 1}</text>`;
    }
    if (batas > 0) {
      // garis jatah ideal (rata dari 0 ke batas) + garis batas anggaran
      s += `<line class="ideal" x1="${x(0)}" y1="${y(0)}" x2="${x(p.hari - 1)}" y2="${y(batas)}"/>`;
      s += `<line class="batas" x1="${kiri}" x2="${W - kanan}" y1="${y(batas)}" y2="${y(batas)}"/><text class="label-batas" x="${W - kanan}" y="${y(batas) - 5}" text-anchor="end">Anggaran ${esc(ringkas(batas))}</text>`;
    }
    if (kum.length) {
      const titik = kum.map((k, i) => `${x(i).toFixed(1)},${y(k.total).toFixed(1)}`);
      s += `<path class="area seri-2" d="M${x(0)},${y(0)}L${titik.join('L')}L${x(kum.length - 1)},${y(0)}Z"/>`;
      s += `<polyline class="garis seri-2" points="${titik.join(' ')}"/>`;
      const li = kum.length - 1;
      s += `<circle class="titik-akhir seri-2" cx="${x(li)}" cy="${y(akhir)}" r="4.5"/>`;
    }
    s += `<line class="dasar" x1="${kiri}" x2="${W - kanan}" y1="${atas + lh}" y2="${atas + lh}"/><line class="silang" y1="${atas}" y2="${atas + lh}" x1="-10" x2="-10"/><circle class="titik-silang" r="4.5" cx="-10" cy="-10"/>`;
    s += `<rect class="hit-area" x="${kiri}" y="${atas}" width="${lw}" height="${lh}"/></svg>`;
    el.querySelector('.kanvas').innerHTML = s;
    const svg = el.querySelector('svg'), sil = svg.querySelector('.silang'), tit = svg.querySelector('.titik-silang');
    const gerak = (e) => {
      if (!kum.length) return;
      const r = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(kum.length - 1, Math.round(((e.clientX - r.left - kiri) / lw) * (p.hari - 1))));
      const k = kum[i];
      svg.classList.add('aktif');
      sil.setAttribute('x1', x(i)); sil.setAttribute('x2', x(i));
      tit.setAttribute('cx', x(i)); tit.setAttribute('cy', y(k.total));
      const jatah = batas > 0 ? (batas * (i + 1)) / p.hari : null;
      tip.tampil(`<b>${esc(labelTanggal(k.tgl, { panjang: true }))}</b><span>Hari itu <b>${esc(rupiah(k.harian))}</b></span><span><i class="kotak seri-2"></i>Total sejauh ini <b>${esc(rupiah(k.total))}</b></span>${jatah !== null ? `<span class="redup">Jatah ideal ${esc(rupiah(jatah))}</span>` : ''}`, x(i), y(k.total));
    };
    svg.addEventListener('pointermove', gerak);
    svg.addEventListener('pointerdown', gerak);
    svg.addEventListener('pointerleave', () => { tip.sembunyi(); svg.classList.remove('aktif'); });
  };
  el.innerHTML = `<div class="legenda"><span><i class="garis-leg seri-2"></i>Pengeluaran kumulatif</span>${batas > 0 ? '<span><i class="garis-leg ideal"></i>Jatah ideal</span>' : ''}</div><div class="kanvas"></div>`;
  return wadahGrafik(el, gambar);
}

// ---------- 3. Peringkat kategori (batang horizontal, satu warna) ----------
export function peringkatKategori(baris, { jenis = 'keluar', total, batas = 8, kategoriFn }) {
  if (!baris.length) return '';
  const maks = baris[0][1];
  const tampil = baris.slice(0, batas);
  const sisa = baris.slice(batas).reduce((s, x) => s + x[1], 0);
  const item = (emo, nama, v, warna) => `<div class="pk-baris"><span class="pk-emo" style="--w:${warna}">${esc(emo)}</span><div class="pk-tengah"><div class="pk-atas"><span class="pk-nama">${esc(nama)}</span><span class="pk-nilai">${esc(rupiah(v))} <small>${total ? Math.round((v / total) * 100) : 0}%</small></span></div><div class="pk-bar ${jenis === 'masuk' ? 'seri-1' : 'seri-2'}"><i style="width:${Math.max(1.5, (v / maks) * 100).toFixed(1)}%"></i></div></div></div>`;
  return `<div class="peringkat">${tampil.map(([id, v]) => { const k = kategoriFn(id); return item(k?.emoji || '❔', k?.nama || 'Tanpa kategori', v, k?.warna || '#8a8f98'); }).join('')}${sisa ? item('➕', `${baris.length - batas} kategori lain`, sisa, '#8a8f98') : ''}</div>`;
}
