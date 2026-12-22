# Elev-Up Manager

Aplikasi training Bagi Kopi: Cloudflare Worker + D1 + PWA. Pemiliknya bukan programmer; jelaskan dalam bahasa Indonesia santai, tanpa jargon.

- `web/` tampilan (JS biasa, tanpa framework), `src/` server, `scripts/build.mjs` menyusun `dist/` (jangan diedit). Lihat `PANDUAN.md`.
- Push ke `main` = tayang ke semua pengguna, kalau repo terhubung ke Cloudflare. Sebelum push: `npm ci`, `npm run build`, `npm test`, dan coba perubahan tampilan di browser (laptop dan HP).
- Pemilik mau mencoba dulu sebelum tayang: push perubahan ke branch `uji-coba` (alamat `elev-up-manager-coba`, database terpisah, lihat `PANDUAN.md`), minta ia mencobanya, dan push ke `main` hanya setelah ia setuju.
- Data asli ada di D1. Perubahan bentuk data harus tetap bisa membaca data lama; jangan pernah menghapus atau mengganti nama kolom tanpa persetujuan pemilik.
- Hak akses dan nilai post-test diputuskan di server (`src/write.js`, `src/sync.js`, `src/quiz.js`), bukan hanya disembunyikan di tampilan. Kolom baru perlu ditambahkan ke validasi di `src/write.js`, dan tes hak aksesnya ke `test/run.mjs`.
- Batas paket gratis: 10 ms CPU per permintaan, 500 MB database.
- Repo bisa dibaca publik: jangan commit data crew, ID karyawan, backup, kode aktivasi, atau rahasia.
