# Panduan Elev-Up Manager (Cloudflare + PWA)

## Pasang pertama kali

1. **Taruh kode di GitHub.** Kode ada di repository ini. Jangan pernah mengunggah `.dev.vars`, file backup, daftar crew, atau kode aktivasi, apalagi kalau repository-nya public.
2. **Hubungkan ke Cloudflare.** Di dashboard Cloudflare buka *Workers & Pages* → *Create* → impor repository tadi.
   - Nama Worker harus `elev-up-manager` (sama dengan `name` di `wrangler.jsonc`).
   - Build command: kosongkan. Deploy command: `npx wrangler deploy`.
   - Database D1 dibuat otomatis saat deploy pertama. Tabelnya dibuat sendiri oleh aplikasi.
3. **Pasang kode setup.** Di Worker: *Settings* → *Variables and Secrets* → tambah **Secret** bernama `SETUP_KEY`. Isinya kalimat acak minimal 12 karakter. Jangan dibagikan ke siapa pun.
4. **Buat Master Trainer.** Buka alamat aplikasinya (`https://elev-up-manager.<nama-akun>.workers.dev`), isi `SETUP_KEY`, ID (misalnya `MT-01`), nama, dan password.
5. **Hapus `SETUP_KEY`** dari Cloudflare setelah berhasil. Pasang lagi hanya kalau perlu pemulihan (lihat bawah).

Menu di dashboard Cloudflare bisa berganti nama, tapi alurnya sama.

## Pindahkan data dari versi Claude

0. Kalau punya file `Elev-Up_store_trainer_awal.json`, pulihkan **lebih dulu** lewat menu yang sama di versi baru. Isinya daftar Store Trainer per outlet, yang sengaja tidak ditaruh di kode.
1. Di versi lama: *Pengaturan → Data & Developer → Unduh backup (JSON)*.
2. Di versi baru: *Pengaturan → Data & Developer → Pulihkan dari backup*.
3. PDF dan gambar materi tidak ikut di backup, jadi unggah ulang. Password lama tidak ikut; semua orang membuat password baru.
4. Setelah pindah, berhenti memakai versi lama supaya data tidak terpecah dua.

## Daftarkan crew

- **Satu orang:** *Pengaturan → Crew* → **+ Daftarkan Crew**. ID dan kode aktivasinya langsung muncul; tekan **Salin pesan** lalu kirim ke orangnya.
- **Banyak sekaligus:** *Pengaturan → Undang Crew (CSV/XLSX)*, lalu buat kodenya di *Akun Login*.
- **Outlet tercatat dua kali:** kalau muncul peringatan kuning di *Beranda* atau *Pengaturan*, tekan **Gabungkan**. Crew, jadwal, absen, dan usulannya disatukan.
- **Jadikan Store Trainer:** di daftar *Crew*, klik **Jadikan Store Trainer** di samping namanya. Akun dan passwordnya tetap sama. Klik lagi untuk mengembalikannya jadi crew biasa. Syaratnya sabuk Hitam dan lolos semua skill (dicek server, jadi daftar skill harus sudah di-upload). Trainer yang ditunjuk sebelum aturan ini tetap bertugas dan ditandai; daftarnya di *Sabuk Crew → Hitam*.

## Hak Master Trainer

Hanya ada **satu** Master Trainer. Akun Master Trainer lain tidak berlaku dan tidak bisa masuk. Memindahkannya ke akun lain hanya lewat `SETUP_KEY` di Cloudflare (alamat aplikasi dengan akhiran `/?setup`).

**Akun pengelola** (untuk manager atau atasan) punya hak yang sama: mendaftarkan crew, mengatur Store Trainer, menjadwalkan, menyetujui usulan, mengubah soal dan materi, serta menguji sabuk. Bedanya, hanya Master Trainer yang bisa membuat, mereset, dan mencabut akun pengelola, dan memulihkan backup.

- **Membuat:** *Pengaturan → Akun Login → + Tambah Pengelola* → isi nama → **Salin pesan** lalu kirim ke orangnya. ID-nya otomatis (PGL-01, dan seterusnya).
- **Mencabut:** tekan **Cabut** di baris namanya. Dia langsung keluar.
- Semua yang ia ubah tercatat atas namanya di *Laporan → Jejak Audit*.

## Kode aktivasi

*Pengaturan → Akun Login* → pilih outlet → **Buat kode**. Kirim kode langsung ke orangnya. Mereka membuka alamat aplikasi, memilih **Aktifkan akun**, lalu membuat password sendiri. Kode berlaku 14 hari dan sekali pakai. Lupa password: klik **Reset** di halaman yang sama.

Pasang di HP: Android/Chrome lewat tombol *Pasang aplikasi*; iPhone lewat Safari → Bagikan → *Tambah ke Layar Utama*.

## Menjalankan training

Menu Store Trainer hanya lima: *Beranda*, *Jadwal Training*, *Materi Training*, *Absensi Crew* (kehadiran dan perkembangan tiap crew), dan *Post-Test* (siapa yang sudah dan belum mengerjakan).

1. **Master Trainer:** jadwalkan sesi dari *Jadwal Training* atau *Absensi Training*. Isi jam mulainya dan centang pesertanya; Store Trainer dan peserta langsung mendapat pemberitahuan di aplikasi. Untuk mengubah atau membatalkan, buka sesinya lalu tekan **Ubah Jadwal**. Hanya Master Trainer yang bisa menjadwalkan; Store Trainer mengirim **Usulan Training** dari menu *Jadwal Training*-nya, dan usulannya masuk ke *Usulan Training*.
2. **Crew:** buka *Absen Training* → **Absen Selfie** pada sesi hari ini. Tidak perlu kode. Tombolnya muncul mulai 1 jam sebelum training. Kehadiran baru tercatat setelah selfie terkirim. Aplikasi tidak memeriksa lokasi atau wajah, jadi selfie-nya perlu dicek sesekali. Kalau tidak sah, Master Trainer membuka selfie itu lalu menekan **Batalkan absen ini**. Selfie terlihat di detail sesi oleh Store Trainer outletnya dan Master Trainer. Kalau HP crew bermasalah, Store Trainer bisa menekan **Ubah** di samping *Belum Absen*; kolom selfie-nya akan tertulis *Tidak ada*. QR trainer juga masih bisa dipakai lewat kamera HP; kalau belum masuk, aplikasi meminta login dulu.
3. **Store Trainer:** ikuti langkah di *Beranda → Training Hari Ini*: absen crew, foto trainer, materi, post-test, lalu selesaikan. Langkah yang sudah beres dicentang. Tekan **Ambil foto** (maksimal 3 foto per sesi). Foto harus langsung dari kamera, tidak bisa dari galeri, jadi izinkan akses kamera saat diminta. Kalau trainer juga terdaftar sebagai peserta, foto ini sekaligus absennya. Setelah semuanya beres, tekan **Selesaikan Training**: jam dan nilai langsung dihitung, tanpa verifikasi. Tanpa foto trainer atau tanpa peserta hadir, training tidak bisa diselesaikan.
4. **Master Trainer:** tidak perlu memverifikasi. Notifikasi masuk setiap ada training selesai; kalau ada yang salah, buka sesinya lalu tekan **Kembalikan ke Trainer**, dan jamnya berhenti dihitung sampai diperbaiki. Hasilnya masuk ke *Jam Training → Performa Trainer → klik kartu atau nama trainer*, lengkap dengan **Export To PDF**.

### Upload materi

*Materi Training → + Upload Materi*: pilih file PDF atau PowerPoint (.pptx), tekan **Lihat Preview**, lalu **Terbitkan**. Nama materi mengikuti nama file. PDF tampil sama persis dengan aslinya. PowerPoint tampil mengikuti file aslinya (warna, kotak, huruf, gambar, tabel); grafik dan animasi tidak ikut. Materi PowerPoint yang diupload sebelum fitur ini hanya punya teksnya: buka **Edit**, tekan **Ganti file**, pilih file yang sama, lalu terbitkan lagi. Soalnya tetap dipakai. Kalau file materi yang sudah tersimpan diganti, namanya tetap, supaya soal post-test-nya masih cocok. Nama, durasi, isi slide, dan materi berupa tautan ada di **Ubah detail**.

### Soal post-test otomatis

Setelah materi baru diterbitkan, aplikasi membaca isinya dan membuat sampai 20 soal pilihan ganda. Kuncinya diperiksa ulang oleh AI. Kalau hasilnya berbeda, atau jawabannya mudah ditebak, soalnya diberi tanda oranye dan tidak ikut dipakai sampai kamu menekan **Tetap pakai**. Soal **baru dipakai setelah Master Trainer menekan Pakai soal ini**; yang kurang cocok bisa diubah atau dihapus.

- Materi lama: *Materi Training*, tekan **Belum punya soal. Buat otomatis**.
- File materi diganti: soal lama tetap dipakai sampai kamu membuat soal baru dan memilih **Ganti soal lama**.
- Tidak bisa dibaca: PDF berisi gambar atau hasil scan, dan materi berupa tautan.
- Memakai Workers AI dari Cloudflare, gratis 10.000 unit per hari, kira-kira 5 materi. Kalau habis, coba lagi setelah jam 07.00 WIB. Isi materi dikirim ke layanan AI itu.

Kalau soal materinya kurang dari 5 saat trainer menekan **Mulai Post-Test**, muncul peringatan **Soal untuk materi ini belum siap**. Trainer bisa menunggu lalu menekan **Cek lagi**, atau lanjut memakai soal umum kategorinya.

### Materi tampil di HP crew

- Store Trainer menekan **Mulai Presentasi** di sesi hari ini. Tanda **Tampil di HP crew** muncul di atas layarnya.
- Crew yang sudah absen langsung masuk ke layar materi, atau lewat tombol **Ikuti Materi**. Slide berpindah sekitar 2 sampai 3 detik setelah trainer. Crew tidak bisa memindah sendiri, dan catatan trainer tidak ikut tampil.
- Setelah presentasi ditutup, crew masuk post-test otomatis begitu trainer menekan **Mulai Post-Test**.
- Berlaku untuk slide dan PDF. Materi berupa tautan (misalnya Google Slides) tidak ikut berpindah; crew hanya mendapat tombol **Buka materi**.

### Post-test serempak

- Hanya **Store Trainer** outlet itu yang bisa memandu. Tekan **Mulai Post-Test** di kartu *Training Hari Ini* atau detail sesi, tunggu crew masuk, lalu **Mulai**.
- Crew menjawab dari HP masing-masing (menu *Post-Test*). Semua mendapat soal yang sama, 30 detik per soal. Soal ditutup kalau semua sudah menjawab, waktunya habis, atau trainer menekan **Tutup soal sekarang**.
- **Musik latar** berbunyi dari perangkat trainer: santai di ruang tunggu, bersemangat saat soal, makin cepat di 8 detik terakhir. Tombol **♪** di kanan atas mematikan atau menyalakannya. Di HP crew musiknya mati, dan bisa dinyalakan sendiri.
- **Nilai** dihitung dari jawaban benar (lulus ≥ 70). **Poin** (500–1.000 per soal benar, makin cepat makin besar) hanya menentukan juara.
- Crew yang telat atau belum punya nilai ikut **Ronde susulan** setelah ronde pertama selesai. Untuk mengulang nilai seseorang, tekan **Ulangi** di samping nilainya di detail sesi, lalu buka ronde susulan sebelum training diselesaikan.
- **Master Trainer** melihat semua hasil di *Post-Test → Hasil Post-Test*.
- Soal diambil dari *Post-Test → Bank Soal*, dari **materi yang dipasang atau dipresentasikan di sesi itu** (paling banyak 20, acak). Isi 15 sampai 20 soal per materi. Di file Excel, kolom `materi` diisi judul materi yang sama persis dengan di menu Materi Training.
- Materi yang soalnya kurang dari 5 ditambah dari kategori sesi. Kalau keduanya kosong, sesi itu tidak bisa menjalankan post-test; trainingnya tetap bisa diselesaikan.

Selfie crew sekitar 45 KB. Foto dikecilkan otomatis menjadi sekitar 100–140 KB dan disimpan di database. Database 500 MB cukup untuk kira-kira 2.500 foto. Foto tidak ikut di backup JSON.

## Profil & skill sabuk

Ada di halaman *Sabuk Crew*. Isinya di-upload Master Trainer lewat Excel, bukan ditulis di kode, karena repo ini bisa dibaca publik.

1. **Isi:** tekan **Upload Excel**. File punya empat lembar: *Sabuk* (Sabuk, Masa Kerja, Fokus), *Skill* (Kode, Sabuk, Skill, Lulus Kalau), *Jabatan* (Jabatan, Bagian, Judul, Isi), dan *Struktur* (Bagan, Jabatan, Atasan, Keterangan). Untuk mengubah isi: **Unduh Excel**, ubah, lalu upload lagi. Kolom *Kode* jangan diubah, karena hasil uji crew menempel ke kode itu. Skill baru: kosongkan kodenya. Lembar *Skill* mengganti seluruh daftar skill; jabatan yang tidak ada di file dibiarkan.
2. **Terbitkan:** upload pertama tersimpan sebagai draf yang hanya dilihat Master Trainer. Setelah **Terbitkan**, semua crew dan Store Trainer bisa membacanya. **Tarik dari crew** menyembunyikannya lagi.
3. **Uji skill:** pilih sabuk → **Uji skill** pada nama crew → centang yang lolos → **Simpan**. Skill sabuk sebelumnya ikut dihitung. Kalau semua lolos, muncul **Naikkan ke …**, sekaligus membuat sertifikat sabuk 12 bulan. Hanya Master Trainer yang bisa menilai; crew melihat hasilnya sendiri, Store Trainer melihat hasil crew outletnya.
4. **Pemeran utama:** calon diurutkan dari skill yang lolos, lalu nilai post-test, lalu kehadiran. Urutan ini hanya dilihat Master Trainer. Satu orang per sabuk; tempatnya kosong lagi kalau orangnya naik sabuk atau nonaktif.

## Struktur organisasi

Menu *Struktur Organisasi*, terlihat oleh semua yang login setelah diterbitkan. Isinya dari lembar *Struktur*: satu baris per jabatan, kolom *Atasan* berisi nama jabatan di atasnya (kosong untuk yang paling atas), kolom *Bagan* memisahkan misalnya kantor pusat dan toko. Kalau lembarnya kosong atau tidak ada, struktur yang tersimpan tidak berubah. Jabatan yang punya profil bisa ditekan, dan posisi orang yang membuka diberi tanda.

## Rapot crew

Menu *Rapot Crew*. Isinya per semester (Januari–Juni, Juli–Desember): skill sabuk yang lolos, rata-rata post-test, kehadiran training, kompetensi, perilaku kerja, dan daftar yang masih kurang.

1. **Menilai:** tekan **Nilai** pada nama crew, pilih level 1–4 untuk tiap kompetensi dan perilaku, lalu **Simpan**. Boleh disimpan sebagian. Yang bisa dinilai hanya semester ini dan semester sebelumnya.
2. **Yang menilai:** Master Trainer dan pengelola. Nama penilai dicatat server.
3. **Yang melihat:** crew dan Store Trainer hanya melihat rapotnya sendiri di *Rapot Saya*, setelah semua butirnya dinilai. Store Trainer tidak menerima rapot crew outletnya. Ini diputuskan server.
4. **Yang dinilai dan level wajibnya** diambil dari Excel profil jabatan, lembar *Jabatan*, bagian *Kompetensi* (isinya diawali "Level 2 dari 4") dan *Perilaku kerja* (judulnya diawali kode B1, A1, …, isinya seperti "Bermutu • Level wajib 2"). Mengganti nama kompetensi berarti kompetensi itu dinilai ulang. Khusus Store Trainer ada tambahan dari profil jabatan bernama *Store Trainer*, bagian *Cara mengajar* (format isinya sama dengan *Kompetensi*); hanya muncul untuk orang yang ditugaskan sebagai Store Trainer. Jabatan *Waiters* memakai profil *Waitress*; crew baru memakai profil jabatan yang bukan senior. Jabatan tanpa profil belum bisa dinilai.

Rapot belum menjadi syarat naik sabuk.

**Statistik Saya** ada di beranda crew dan Store Trainer: dua grafik jaring, Kompetensi dan Perilaku BAGI, dari rapot terakhir yang selesai dinilai. Garis putus-putus = level wajib, bidang biru = level sekarang. Sebelum ada rapot, hanya level wajib jabatannya yang tampil. Store Trainer mendapat grafik ketiga, *Cara Mengajar*.

**Sertifikat:** *Absensi Training → Sertifikasi Sabuk → Lihat & cetak*. Hanya Master Trainer dan pengelola yang bisa menerbitkan, mengunduh, dan mencetak; crew hanya melihat sertifikatnya di menu *Sertifikat*. Ukurannya A4 mendatar; cetak dengan skala 100%. Penanda tangannya adalah akun yang menerbitkan (dicatat server). Desainnya di `web/js/cert.js`.

## Melihat dulu sebelum tayang

Claude menyusun pratinjau yang bisa dibuka di samping chat: aplikasi lengkap dengan data contoh, tidak tersambung ke data asli. Pilih peran (Master Trainer, Store Trainer, Crew) di bagian atas. Semua isian kembali seperti semula setiap pratinjau dimuat ulang.

## Mengubah aplikasi

Ubah file di GitHub (folder `web/` untuk tampilan, `src/` untuk server). Cloudflare menayangkan versi baru otomatis, dan semua HP mendapat tulisan **"Versi baru tersedia — Muat ulang"**. Kalau versi baru bermasalah, kembalikan lewat tab *Deployments* di Cloudflare.

Folder `dist/` dibuat otomatis, jangan diedit. Menjalankan di komputer sendiri: `npm install`, buat file `.dev.vars` berisi `SETUP_KEY=...`, lalu `npm run dev`. Tes server: `npm test`.

## Kalau ada masalah

- **Master Trainer lupa password:** pasang lagi `SETUP_KEY`, buka alamat aplikasi dengan akhiran `/?setup`, isi ID yang sama dengan password baru, lalu hapus lagi `SETUP_KEY`.
- **Data terhapus tidak sengaja:** D1 punya *Time Travel* untuk kembali ke titik mana pun dalam 7 hari terakhir (paket gratis). Tetap unduh backup JSON tiap minggu.

## Batas paket gratis Cloudflare (dicek Desember 2026)

100.000 permintaan/hari · database maksimal 500 MB · 5 juta baris dibaca/hari · 100.000 baris ditulis/hari. Tiap data yang disimpan memakan sekitar 6 baris tulis karena ikut mengisi indeks. PDF dan gambar disimpan di database yang sama (maks. 20 MB per file), jadi kompres PDF besar atau pakai tautan Google Slides.

Supaya cukup untuk ratusan orang:

- **Selfie absen dihapus otomatis setelah 3 bulan** (tiap malam, maksimal 100 selfie). Catatan hadir, jam absen, dan nilai tetap ada. Foto trainer, foto profil, dan materi tidak dihapus. Lamanya diatur di `SELFIE_DAYS`, `src/photo.js`.
- Saat post-test, HP crew bertanya ke server tiap 3 detik (bukan terus-menerus), dan peringkat hanya dihitung sekali per soal.
- Data Master Trainer dan pengelola dimuat per 1.500 catatan saat pertama login.

## Yang perlu diketahui

- Saat offline, data terakhir tetap bisa dilihat, tapi perubahan tidak bisa disimpan.
- Salinan data tersimpan di HP sampai pengguna menekan **Keluar**. Di HP bersama, selalu tekan Keluar.
- Data orang lain muncul paling lambat sekitar 45 detik, atau saat aplikasi dibuka lagi.
