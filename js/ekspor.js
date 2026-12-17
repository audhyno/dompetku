// Ekspor CSV & Excel (.xlsx) langsung di browser, tanpa pustaka luar.
import { esc, ikon, modal, unduhFile, toast, hariIni } from './util.js';
import { state, kategori, dompet, tabungan } from './data.js';
import { dalam, ringkasan, perKategori, tren } from './hitung.js';
import { judulTransaksi } from './bersama.js';

const JENIS = { masuk: 'Pemasukan', keluar: 'Pengeluaran', transfer: 'Transfer', tabung: 'Tabungan', sesuai: 'Penyesuaian' };

function barisData(list) {
  return list.map((t) => ({
    tanggal: t.tanggal, jam: t.jam || '', jenis: JENIS[t.jenis] || t.jenis,
    kategori: t.jenis === 'masuk' || t.jenis === 'keluar' ? kategori(t.kategori)?.nama || '' : judulTransaksi(t),
    dompet: dompet(t.dompet)?.nama || '', tujuan: t.jenis === 'transfer' ? dompet(t.ke)?.nama || '' : t.jenis === 'tabung' ? tabungan(t.tabungan)?.nama || '' : '',
    catatan: t.catatan || '',
    jumlah: t.jenis === 'masuk' || t.jenis === 'sesuai' ? t.jumlah : t.jenis === 'transfer' ? t.jumlah : -t.jumlah,
  }));
}
const KOLOM = [['tanggal', 'Tanggal'], ['jam', 'Jam'], ['jenis', 'Jenis'], ['kategori', 'Kategori'], ['dompet', 'Dompet'], ['tujuan', 'Tujuan'], ['catatan', 'Catatan'], ['jumlah', 'Jumlah (Rp)']];

// CSV pakai titik koma + BOM supaya langsung rapi di Excel berbahasa Indonesia
export function buatCSV(list) {
  const q = (v) => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [KOLOM.map((k) => k[1]).join(';'), ...barisData(list).map((r) => KOLOM.map(([k]) => q(r[k])).join(';'))];
  return '\ufeff' + rows.join('\r\n');
}

// ---------- XLSX minimal: ZIP tanpa kompresi + SpreadsheetML ----------
const crcTabel = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = crcTabel[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function zip(berkas) {
  const enc = new TextEncoder();
  const bagian = [], pusat = [];
  let offset = 0;
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), d = typeof isi === 'string' ? enc.encode(isi) : isi, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true);
    h.setUint16(26, n.length, true); h.setUint16(28, 0, true);
    bagian.push(new Uint8Array(h.buffer), n, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true);
    c.setUint16(28, n.length, true); c.setUint32(42, offset, true);
    pusat.push(new Uint8Array(c.buffer), n);
    offset += 30 + n.length + d.length;
  }
  const ukPusat = pusat.reduce((s, x) => s + x.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, offset, true);
  return new Blob([...bagian, ...pusat, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const kol = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const serial = (iso) => { const [y, m, d] = iso.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5; };
// sel: {v, t:'s'|'n'|'d', s: indeks gaya}
function lembar(baris, lebar) {
  const rows = baris.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => {
    if (c === null || c === undefined || c === '') return '';
    const ref = kol(j) + (i + 1);
    const o = typeof c === 'object' ? c : { v: c, t: typeof c === 'number' ? 'n' : 's' };
    if (o.t === 'n' || o.t === 'd') return `<c r="${ref}" s="${o.s ?? (o.t === 'd' ? 2 : 1)}"><v>${o.t === 'd' ? serial(o.v) : o.v}</v></c>`;
    return `<c r="${ref}" t="inlineStr" s="${o.s ?? 0}"><is><t xml:space="preserve">${xml(o.v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData></worksheet>`;
}
export function buatXLSX(list, judul) {
  const S = state();
  const H = (v) => ({ v, t: 's', s: 3 });
  // Lembar 1: transaksi
  const b1 = [KOLOM.map((k) => H(k[1])), ...barisData(list).map((r) => [{ v: r.tanggal, t: 'd' }, r.jam, r.jenis, r.kategori, r.dompet, r.tujuan, r.catatan, { v: r.jumlah, t: 'n' }])];
  // Lembar 2: ringkasan per kategori
  const rg = ringkasan(list);
  const kel = perKategori(list, 'keluar'), mas = perKategori(list, 'masuk');
  const b2 = [[H('Ringkasan'), H('')], ['Periode', judul], ['Total pemasukan', { v: rg.masuk, t: 'n' }], ['Total pengeluaran', { v: rg.keluar, t: 'n' }], ['Selisih', { v: rg.selisih, t: 'n' }], [],
    [H('Pengeluaran per kategori'), H('Jumlah (Rp)'), H('Porsi')], ...kel.map(([id, v]) => [kategori(id)?.nama || '-', { v, t: 'n' }, { v: rg.keluar ? v / rg.keluar : 0, t: 'n', s: 4 }]), [],
    [H('Pemasukan per kategori'), H('Jumlah (Rp)'), H('Porsi')], ...mas.map(([id, v]) => [kategori(id)?.nama || '-', { v, t: 'n' }, { v: rg.masuk ? v / rg.masuk : 0, t: 'n', s: 4 }])];
  // Lembar 3: tren 12 periode
  const tr = tren(S, 12, S.pengaturan.awalPeriode, hariIni());
  while (tr.length > 1 && !tr[0].masuk && !tr[0].keluar) tr.shift(); // buang periode kosong sebelum mulai mencatat
  const b3 = [[H('Periode'), H('Pemasukan'), H('Pengeluaran'), H('Selisih')], ...tr.map((d) => [d.label, { v: d.masuk, t: 'n' }, { v: d.keluar, t: 'n' }, { v: d.selisih, t: 'n' }])];
  const gaya = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0%"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0E7C66"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const nama = ['Transaksi', 'Ringkasan', 'Tren bulanan'];
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${nama.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nama.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${nama.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', gaya],
    ['xl/worksheets/sheet1.xml', lembar(b1, [12, 7, 13, 24, 16, 16, 36, 16])],
    ['xl/worksheets/sheet2.xml', lembar(b2, [30, 18, 10])],
    ['xl/worksheets/sheet3.xml', lembar(b3, [28, 16, 16, 16])],
  ]);
}

export function bukaEkspor(p) {
  const S = state();
  const d = modal('Ekspor transaksi', `
    <div class="bidang"><span class="lbl">Rentang</span><div class="segmen" data-rentang><button type="button" data-v="periode" aria-selected="true">${esc(p.label)}</button><button type="button" data-v="semua" aria-selected="false">Semua data</button></div></div>
    <div class="pilihan-ekspor">
      <button type="button" class="kartu-pilih" data-format="xlsx"><span class="kp-ikon hijau">${ikon('tabel')}</span><b>Excel (.xlsx)</b><small>3 lembar: transaksi, ringkasan per kategori, tren 12 bulan</small></button>
      <button type="button" class="kartu-pilih" data-format="csv"><span class="kp-ikon">${ikon('catatan')}</span><b>CSV</b><small>Untuk Google Sheets atau aplikasi lain</small></button>
    </div>
    <p class="kecil redup">${ikon('perisai')} Berkas dibuat di perangkatmu, tidak dikirim ke mana pun.</p>`, { kelas: 'kecil' });
  let rentang = 'periode';
  d.querySelector('[data-rentang]').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; rentang = b.dataset.v; d.querySelectorAll('[data-rentang] [data-v]').forEach((x) => x.setAttribute('aria-selected', x === b)); };
  d.querySelectorAll('[data-format]').forEach((b) => b.onclick = () => {
    const list = (rentang === 'semua' ? [...S.transaksi] : S.transaksi.filter((t) => dalam(t, p))).sort((a, b2) => a.tanggal.localeCompare(b2.tanggal) || (a.jam || '').localeCompare(b2.jam || ''));
    if (!list.length) { toast('Tidak ada transaksi di rentang ini', { jenis: 'galat' }); return; }
    const judul = rentang === 'semua' ? 'Semua data' : p.label;
    const dasar = `dompetku-${rentang === 'semua' ? 'semua' : p.mulai.slice(0, 7)}`;
    if (b.dataset.format === 'csv') unduhFile(dasar + '.csv', buatCSV(list), 'text/csv;charset=utf-8');
    else unduhFile(dasar + '.xlsx', buatXLSX(list, judul));
    d.close();
    toast(`${list.length} transaksi diekspor`);
  });
}
