# Dompetku

Catatan keuangan pribadi yang cepat, lengkap, dan privat. Catat pemasukan & pengeluaran dalam hitungan detik, pasang anggaran, kejar target tabungan, dan lihat laporan. Semua berjalan di browser: **tanpa akun, tanpa server, data hanya di perangkatmu**.

**Coba langsung:** https://dompetku.vercel.app

## Fitur

- **Catat super cepat**: kolom nominal dengan kalkulator (`25rb+5000`, `1,5jt`, `×`, `÷`), keypad angka di HP, kategori yang paling sering dipakai muncul duluan, saran catatan, tanggal & jam, tombol "Simpan & lagi", dan urungkan.
- **Banyak dompet**: tunai, rekening bank, e-wallet, kartu kredit (saldo minus), investasi. Ada arsip dan **sesuaikan saldo** kalau beda dengan saldo asli.
- **Transfer antar dompet** dengan biaya admin opsional (otomatis dicatat sebagai pengeluaran).
- **Anggaran** total dan per kategori, berulang tiap periode, dengan status *Aman / Hampir habis / Lewat batas* (warna + ikon + teks), sisa jatah per hari, dan **isi otomatis** dari rata-rata 3 periode terakhir.
- **Periode gajian**: periode bulanan bisa mulai tanggal berapa saja (mis. 25 → 24).
- **Transaksi rutin**: gaji, kos, cicilan, langganan (harian/mingguan/bulanan/tahunan, tanggal berakhir opsional) dicatat otomatis saat aplikasi dibuka, termasuk yang terlewat. Bisa dijeda.
- **Target tabungan** dengan cincin progres, tenggat, berapa yang perlu disisihkan per bulan/minggu, setor & ambil dari dompet mana pun.
- **Laporan**: 5 angka ringkas (termasuk porsi ditabung), grafik laju pengeluaran vs jatah ideal, peringkat kategori, tren 6 periode (grafik atau tabel), pengeluaran terbesar, rekap per dompet. Grafik bisa disentuh/diarahkan untuk melihat angka.
- **Cari & filter** transaksi (kata kunci, nominal, jenis, kategori, dompet).
- **Ekspor Excel (.xlsx)** 3 lembar (transaksi, ringkasan per kategori, tren bulanan) atau **CSV**.
- **Cadangan & pulihkan** (.json), pengingat kalau sudah lama tidak mencadangkan.
- **Kunci PIN** dengan enkripsi AES-256-GCM (kunci diturunkan dari PIN, PBKDF2-SHA256 250.000 iterasi), kunci otomatis saat ditinggal.
- **Mode privasi** (sembunyikan nominal), tema terang/gelap/otomatis.
- **PWA**: bisa dipasang ke layar utama dan dipakai **offline**.
- Data contoh 3 bulan untuk mencoba semua fitur.

## Privasi & batasan

- Semua data disimpan di `localStorage` browser ini. Tidak ada yang dikirim ke server mana pun.
- Tidak terhubung ke rekening bank/e-wallet, jadi transaksi dicatat manual (atau otomatis lewat transaksi rutin).
- Data tidak tersinkron antar-perangkat. Pindahkan dengan berkas cadangan `.json`.
- Kalau PIN lupa, data terenkripsi tidak bisa dibuka. Simpan cadangan secara berkala.
- Menghapus data browser akan menghapus data Dompetku.

## Teknis

HTML + CSS + JavaScript modul tanpa framework dan tanpa build step. Grafik SVG buatan sendiri, berkas XLSX dibuat langsung di browser (ZIP + SpreadsheetML), kriptografi lewat Web Crypto API. Font: Plus Jakarta Sans (SIL Open Font License, lihat `font/OFL.txt`).

```
index.html            kerangka + CSP
css/app.css           seluruh tampilan (terang & gelap)
js/app.js             rute, navigasi, kunci PIN, transaksi rutin otomatis
js/data.js            penyimpanan, enkripsi, cadangan
js/hitung.js          perhitungan murni (periode, saldo, anggaran, rutin, tabungan, kalkulator)
js/form.js            lembar catat transaksi
js/grafik.js          grafik SVG
js/ekspor.js          CSV & XLSX
js/hal/*.js           halaman
sw.js                 service worker (offline)
alat/versi-sw.mjs     perbarui versi cache sebelum deploy
```

Jalankan lokal: `python3 -m http.server` di folder ini lalu buka `http://localhost:8000`. Sebelum deploy, jalankan `node alat/versi-sw.mjs`.

## Lisensi

Kode bebas dipakai dan dimodifikasi. Font mengikuti lisensinya masing-masing.
