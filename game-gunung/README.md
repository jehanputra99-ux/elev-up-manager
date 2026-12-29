# Puncak Bersama Jehan

Game 3D mendaki dan bertahan hidup di lima gunung Indonesia. Berdiri sendiri: tidak ikut aplikasi training, tidak ikut `npm run build`, dan tidak menyentuh data crew.

Gaya gambar: lukisan anime. Semua bahan dibuat lewat `toon()` di `dunia.js` (MeshToonMaterial, gradasi 4 tingkat); garis tepi lewat `beriTepi()`; kabut memakai `scene.fog` (FogExp2). Semua gambar dibuat oleh kode, tidak ada aset dari game lain.

- `data.js` gunung, barang, resep, tanaman, misi (ubah angka di sini)
- `dunia.js` medan, jalur, hutan, langit, air, cuaca
- `efek.js` garis tinta, cahaya, dan penjaga kelancaran, `partikel.js` bara, asap, debu, kunang-kunang
- `bentuk.js` model 3D, `suara.js` suara, `main.js` permainan dan panel
- Coba di komputer: `npx serve game-gunung` (perlu internet untuk pustaka three.js)
