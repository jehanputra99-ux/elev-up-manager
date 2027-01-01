# Kepuncak Sabang Sampai Merauke

Game 3D mendaki dan bertahan hidup di tujuh gunung Indonesia, bisa sendiri atau bareng sampai sepuluh orang. Berdiri sendiri: tidak ikut aplikasi training, tidak ikut `npm run build`, dan tidak menyentuh data crew.

Gaya gambar: lukisan anime. Semua bahan dibuat lewat `toon()` di `dunia.js` (MeshToonMaterial, gradasi 4 tingkat); garis tepi lewat `beriTepi()`; kabut memakai `scene.fog` (FogExp2). Semua gambar dibuat oleh kode, tidak ada aset dari game lain.

- `data.js` gunung, barang, resep, tanaman, misi, bekal awal, dan tautan dukungan (ubah angka di sini)
- `orang.js` enam tokoh, pilihan warna, dan cara jalannya, `bentuk.js` model 3D lain
- `pratinjau.js` pengganti server mabar khusus di halaman pratinjau (artifact), tidak ikut dipasang online
- `suasana.js` suara hutan siang dan malam (rekaman di `suara/`, sisanya dibentuk dari kode)
- `seram.js` macan, ular, penampakan, dan jump scare (aktif untuk semua pemain begitu hari gelap; api unggun menahannya)
- `ikon/`, `app.webmanifest` logo (`ikon/logo.svg`) dan ikon untuk dipasang di layar utama. Berkas PNG dibuat dari `logo.svg`
- `timbul.js` batu dan lekuk jalur (displacement map) di dekat pemain, hanya mutu HD dan Ultra
- `tembus.js` cahaya yang tembus daun dan kulit (subsurface scattering), hanya mutu HD dan Ultra
- `genggam.js` letak lengan dan jari saat memegang busur, senter, botol, dan makanan
- Bayangan celah sempit: lintasan `mCl` di `efek.js`, resolusinya diatur `celah` di `MUTU` (`main.js`)
- `badai.js` hujan, kabut, dan petir tiap malam: jadwal petir ikut jam room, kilat, dan guntur
- `aus.js` pinggiran aus, gores, noda di bangunan, dan lumpur di sepatu; debu halus ada di `mote` (`partikel.js`)
- `uap.js` uap bervolume; letaknya diatur di `uapWarung`, `uapGunung`, `uapMasak`, `uapPegang` (`main.js`)
- `kilap.js` kilau cahaya di logam, kaca, batu, dan benda basah; pembiasan air ada di `air()` (`dunia.js`) dan `salin()` (`efek.js`)
- `buru.js` berburu: hewan buruan bersama, busur, anak panah. Pemain yang paling lama di gunung menggerakkan hewannya, yang lain mengikuti
- `penunjuk.js` panah arah teman dan tanda lokasi
- Masuk room dicoba sampai lima kali (`gabung` di `mabar.js`); kalau tetap gagal, `kenapa` menanyakan sebabnya ke server
- `pasang.js` ajakan memasang game ke layar utama. Muncul tiap game dibuka dari tautan, tidak muncul di pratinjau atau kalau sudah dibuka dari ikonnya
- `kebun.js` ladang, kebun teh, taman bunga, undakan kayu, dan akar di jalur. Isi tiap gunung diatur di `data.js` (`ladang`, `bunga`, `flora`, `jalur`, `sabana`, `paving`, `pos`). Tanaman jauh digambar sebagai baris sederhana supaya ringan
- `danau.js` perahu, kursi pancing, letak air yang sebenarnya, dan gambar teman yang naik perahu atau berenang. Pesan ke server tidak berubah: teman yang duduk di atas air digambar naik perahu. Ombaknya dihitung di `dunia.js` (`GEL`, `ombak`): kalau rumusnya diubah, perahu dan gambarnya ikut berubah bersama
- `kabar.js` dan `versi.json` pemberitahuan update. **Setiap kali ada perubahan yang tayang, naikkan `v` di `versi.json` dan tulis isinya di paling atas `riwayat`.** Pemain yang sedang main diberi tahu paling lama 5 menit, dan daftar perubahannya muncul saat mereka membuka versi baru
- `mik.js` dan `mik-olah.js` ngobrol pakai suara, lewat server room dan tidak direkam
- `jejak.js` menebak posisi teman di antara kabar yang datang, supaya gerak bareng tidak terasa telat
- `lava.js` lava Merapi: kubah, aliran (`lava` di `data.js`), warna pijar di tanah, dan batu pijar yang berguguran
- `alam.js` ciri khas tiap gunung (kebun sayur, kebun teh, menara, anak gunung), satwa, dan tenda malam
- `dunia.js` medan, jalur, hutan, langit, air, cuaca
- `efek.js` garis tinta, cahaya, dan penjaga kelancaran, `partikel.js` bara, asap, debu, kunang-kunang
- `mabar.js` sisi pemain untuk main bareng, `online/server.js` server room (satu room = satu gunung = satu kode; setiap pemain bisa membuat room sendiri)
- `suara.js` suara, `main.js` permainan, menu, dan panel
- Coba di komputer tanpa mabar: `npx serve game-gunung` (perlu internet untuk pustaka three.js)
- Coba dengan mabar: `cd game-gunung && npx wrangler dev`

## Memasang tautan dukungan

Di `data.js`, isi `DUKUNGAN.tautan` dengan alamat Saweria atau Trakteer (harus diawali `https://`). Selama kosong, tombolnya tertulis "Tautan dukungan menyusul".

## Mengaktifkan alamat online dan mabar

Dipasang sebagai Worker kedua di Cloudflare, terpisah dari aplikasi training.

1. Buka dash.cloudflare.com, pilih Workers & Pages, lalu buat aplikasi baru dari repo GitHub ini.
2. Nama proyek: `puncak-bersama-jehan` (harus sama persis; ini nama lama game, jangan diganti karena alamat game dan data room menempel padanya).
3. Root directory: `game-gunung`. Build command dikosongkan. Deploy command: `npx wrangler deploy`.
4. Tekan Deploy. Percobaan pertama gagal kalau game belum ada di `main`: buka Settings, bagian Builds, ganti Production branch ke cabang yang berisi game ini. Setelah itu setiap push ke cabang tersebut langsung tayang ke pemain.
5. Buka alamat `puncak-bersama-jehan.<akunmu>.workers.dev`, pilih Muncak bareng, pilih gunung, buat room, lalu bagikan kode atau tautannya. Room bebas tampil di daftar dan bisa dimasuki siapa saja; room berkode hanya bisa dimasuki lewat kodenya.

Server tidak menyimpan akun, obrolan, atau nama. Kalau ketua mengeluarkan orang, tanda acak perangkatnya diingat sampai room terhapus. Pemain yang meninggalkan game lebih dari 5 menit keluar dari room, dan room terhapus sendiri 5 menit setelah kosong.

## Di HP

Game dimainkan mendatar. Kalau HP dipegang tegak, permainan berhenti dan pemain diminta memiringkan HP. Setiap kali dibuka, pemain juga ditawari layar penuh (di iPhone: Tambah ke Layar Utama, karena Safari iPhone tidak menyediakan layar penuh). Bagian ini ada di `main.js`, "layar HP".
