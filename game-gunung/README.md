# Puncak Bersama Jehan

Game 3D mendaki dan bertahan hidup di lima gunung Indonesia. Berdiri sendiri: tidak ikut aplikasi training, tidak ikut `npm run build`, dan tidak menyentuh data crew.

- `data.js` gunung, barang, resep, tanaman, misi (ubah angka di sini)
Gaya gambar: lukisan anime (warna rata bertingkat, garis tinta, papan kayu). Semua gambar dibuat oleh kode, tidak ada aset dari game lain.

- `dunia.js` medan, jalur, hutan, langit, air, cuaca
- `efek.js` garis tinta, cahaya, dan penjaga kelancaran, `partikel.js` bara, asap, debu, kunang-kunang
- `bentuk.js` model 3D, `suara.js` suara, `main.js` permainan dan panel
- Coba di komputer: `npx serve game-gunung` (perlu internet untuk pustaka three.js)
