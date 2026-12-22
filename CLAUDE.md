# Elev-Up Manager

Aplikasi training Bagi Kopi: Cloudflare Worker + D1 + PWA. Pemiliknya bukan programmer; jelaskan dalam bahasa Indonesia santai, tanpa jargon.

- `web/` tampilan (JS biasa, tanpa framework), `src/` server, `scripts/build.mjs` menyusun `dist/` (jangan diedit). Lihat `PANDUAN.md`.
- Push ke `main` = tayang ke semua pengguna, kalau repo terhubung ke Cloudflare. Sebelum push: `npm ci`, `npm run build`, `npm test`, dan coba perubahan tampilan di browser (laptop dan HP).
- Pemilik mau melihat dulu sebelum tayang: jalankan `npm run pratinjau`, lalu terbitkan isi `.pratinjau/hasil` sebagai artifact privat "Pratinjau Elev-Up Manager" (cari yang sudah ada dan perbarui, jangan buat baru). Push ke `main` hanya setelah ia setuju. Pratinjau memakai server asli dengan data karangan (`pratinjau/`); jangan pernah mengisinya dengan data crew asli.
- Data asli ada di D1. Perubahan bentuk data harus tetap bisa membaca data lama; jangan pernah menghapus atau mengganti nama kolom tanpa persetujuan pemilik.
- Hak akses dan nilai post-test diputuskan di server (`src/write.js`, `src/sync.js`, `src/quiz.js`), bukan hanya disembunyikan di tampilan. Kolom baru perlu ditambahkan ke validasi di `src/write.js`, dan tes hak aksesnya ke `test/run.mjs`.
- Batas paket gratis: 10 ms CPU per permintaan, 500 MB database.
- Repo bisa dibaca publik: jangan commit data crew, ID karyawan, backup, kode aktivasi, atau rahasia.
