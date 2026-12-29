// Isi game: gunung, barang, resep, misi. Ubah angka di sini untuk menyetel permainan.
export const GUNUNG = [
  { id:'artapela', nama:'Artapela', prov:'Kab. Bandung, Jawa Barat', mdpl:2194, basis:1520, sulit:'Pemula', seed:58,
    ket:'Landai dan ramah pemula. Lewat ladang dan hutan pinus, lalu padang rumput luas di puncaknya.',
    H:205, tajam:1.02, ridge:.2, kawah:null, datar:[{x:0,z:-170,r:85},{x:-120,z:150,r:70},{x:110,z:330,r:60}], danau:[],
    batasHutan:.66, hutan:.85, abu:1.3, rumput:['#6d7f2c','#a89a48'], batu:'#7a7165', pasir:'#8f7c5c', tinggiRumput:.95,
    pohon:[['cemara',0,.72,1],['rimba',0,.5,.55],['paku',0,.4,.3],['cantigi',.6,.95,.35]], hujan:.3, jauh:[[3400,-3800,900,2300],[-4300,-3200,1000,2500]] },
  { id:'gede', nama:'Gede', prov:'Jawa Barat', mdpl:2958, basis:1450, sulit:'Pemula', seed:11,
    ket:'Hutan lumut yang rapat, lalu padang Suryakencana yang penuh edelweiss di dekat kawah.',
    H:330, tajam:1.35, ridge:.2, kawah:{r:70,dalam:42,miring:26}, datar:[{x:210,z:60,r:75}], danau:[],
    batasHutan:.8, hutan:1, abu:.93, rumput:['#3f5f1f','#6f7a33'], batu:'#6d675e', pasir:'#8a8172', tinggiRumput:.55,
    pohon:[['rimba',0,.75,1],['paku',0,.6,.4],['cemara',.35,.8,.25],['cantigi',.6,.97,1]], hujan:.4, jauh:[[-3600,-2600,900,2400],[4200,-4200,1100,2600]] },
  { id:'merbabu', nama:'Merbabu', prov:'Jawa Tengah', mdpl:3145, basis:1600, sulit:'Pemula', seed:27,
    ket:'Punggungan sabana terbuka. Pemandangan paling luas, tapi anginnya kencang.',
    H:345, tajam:1.15, ridge:.3, kawah:null, datar:[{x:-130,z:240,r:60},{x:90,z:60,r:55}], danau:[],
    batasHutan:.42, hutan:.75, abu:1.2, rumput:['#647529','#988840'], batu:'#77706a', pasir:'#8a7a5e', tinggiRumput:.85,
    pohon:[['cemara',0,.5,1],['rimba',0,.35,.8],['paku',0,.3,.3],['cantigi',.4,.98,.7]], hujan:.2, jauh:[[1500,4600,1250,2100],[-5200,-2200,1250,2300],[-6900,-3500,1200,2300]] },
  { id:'semeru', nama:'Semeru', prov:'Jawa Timur', mdpl:3676, basis:2100, sulit:'Sulit', seed:44,
    ket:'Danau Ranu Kumbolo di tengah jalan, lalu lereng pasir terjal sampai Mahameru.',
    H:400, tajam:1.75, ridge:.13, kawah:{r:42,dalam:24,miring:16}, datar:[{x:-190,z:130,r:55}], danau:[{x:170,z:330,r:115}],
    batasHutan:.5, hutan:.8, abu:.55, rumput:['#55692a','#857d3c'], batu:'#5c5753', pasir:'#6a6460', tinggiRumput:.7,
    pohon:[['cemara',0,.56,1],['rimba',0,.3,.6],['paku',0,.25,.3],['cantigi',.38,.6,.6]], hujan:.25, jauh:[[-900,-5200,700,2600],[-6000,-1500,1000,2600]] },
  { id:'rinjani', nama:'Rinjani', prov:'Lombok, NTB', mdpl:3726, basis:1150, sulit:'Sulit', seed:63,
    ket:'Kaldera raksasa dengan Danau Segara Anak. Bisa turun memancing sebelum ke puncak.',
    H:400, tajam:1.3, ridge:.22, kawah:{r:200,dalam:105,miring:62,danau:118}, datar:[{x:-170,z:330,r:50}], danau:[],
    batasHutan:.45, hutan:.8, abu:.86, rumput:['#5f712b','#958845'], batu:'#6a625b', pasir:'#7d7367', tinggiRumput:.8,
    pohon:[['rimba',0,.4,1],['cemara',.2,.66,1],['paku',0,.3,.35],['cantigi',.45,.85,.5]], hujan:.25, jauh:[[-6500,1200,900,2600]] },
  { id:'kerinci', nama:'Kerinci', prov:'Jambi dan Sumatera Barat', mdpl:3805, basis:1700, sulit:'Ahli', seed:85,
    ket:'Gunung api tertinggi di Indonesia. Rimba Sumatra basah, sering hujan, babi hutan banyak.',
    H:415, tajam:1.5, ridge:.18, kawah:{r:58,dalam:48,miring:20}, datar:[{x:180,z:250,r:45}], danau:[{x:-230,z:380,r:80}],
    batasHutan:.7, hutan:1.15, abu:.76, rumput:['#365a1e','#5c7230'], batu:'#5e5a55', pasir:'#7b6a5c', tinggiRumput:.6,
    pohon:[['rimba',0,.72,1],['paku',0,.62,.7],['cantigi',.55,.88,1]], hujan:.55, jauh:[[5200,-3800,900,2600]] },
];
// t: jenis, k: berat (kg), l/h/d/s: tambah kenyang / minum / darah / hangat, j: harga jual, b: harga beli
export const BARANG = {
  ranting:{n:'Ranting kayu',k:.5,j:1}, batu:{n:'Batu',k:.8,j:0}, serat:{n:'Serat ilalang',k:.1,j:1},
  air:{n:'Air minum',k:.5,h:32}, pakis:{n:'Pucuk pakis',k:.1,l:4,j:3}, arbei:{n:'Arbei hutan',k:.1,l:7,h:5,j:4},
  cantigi:{n:'Buah cantigi',k:.1,l:5,h:3,j:4}, jamur:{n:'Jamur kuping',k:.1,l:5,j:5}, jamurracun:{n:'Jamur merah',k:.1,l:3,d:-28,j:0,awas:'Beracun. Jangan dimakan.'},
  selada:{n:'Selada air',k:.1,l:5,h:3,j:4}, jahe:{n:'Jahe hutan',k:.2,j:6,s:4}, singkong:{n:'Singkong',k:.6,l:5,j:5}, pisang:{n:'Pisang hutan',k:.4,l:14,h:4,j:6},
  ceri:{n:'Ceri kopi',k:.1,j:8}, ikan:{n:'Ikan mujair',k:.5,l:4,d:-4,j:10}, sampah:{n:'Sampah pendaki',k:.2,j:5},
  kentang:{n:'Kentang',k:.3,l:4,j:9}, wortel:{n:'Wortel',k:.2,l:9,h:2,j:10}, stroberi:{n:'Stroberi',k:.1,l:9,h:6,j:14},
  b_kentang:{n:'Bibit kentang',k:.1,b:6}, b_wortel:{n:'Benih wortel',k:.05,b:7}, b_stroberi:{n:'Bibit stroberi',k:.05,b:10}, b_kopi:{n:'Bibit kopi',k:.1,b:16},
  roti:{n:'Roti',k:.2,l:20,b:8}, mi:{n:'Mi instan',k:.1,l:9,b:5},
  mirebus:{n:'Mi rebus',k:.4,l:36,h:10,s:18}, ikanbakar:{n:'Ikan bakar',k:.4,l:42,j:18}, supjamur:{n:'Sup jamur',k:.4,l:30,h:14,s:16,d:6,j:16}, tumis:{n:'Tumis pakis',k:.2,l:24,j:12},
  singkongbakar:{n:'Singkong bakar',k:.5,l:30,s:6,j:11}, kentangrebus:{n:'Kentang rebus',k:.3,l:28,s:8,j:16}, sayursop:{n:'Sayur sop',k:.5,l:46,h:18,s:20,d:12,j:32},
  wedang:{n:'Wedang jahe',k:.3,h:20,s:38,d:4,j:14}, kopi:{n:'Kopi gunung',k:.3,h:12,s:24,e:60,j:22},
  salep:{n:'Salep herbal',k:.1,d:40,j:15}, pancing:{n:'Alat pancing',k:.8}, 
  jaket:{n:'Jaket gunung',k:0,b:120,alat:'Badan jauh lebih tahan dingin'}, sepatu:{n:'Sepatu gunung',k:0,b:90,alat:'Jalan lebih cepat, tenaga lebih awet'}, carrier:{n:'Carrier 60 liter',k:0,b:110,alat:'Tas muat 45 kg'},
};
// Isi carrier sebelum mendaki gunung baru. Angka: jumlah untuk Ringan, Aman, Nekat, lalu batas paling banyak.
export const BEKAL = { batas:11, barang:{ air:[3,6,1,8], roti:[2,5,1,8], mi:[2,4,0,8], pisang:[0,2,0,5], salep:[0,1,0,3], jahe:[0,2,0,5], ranting:[4,4,0,12], batu:[3,3,0,6], serat:[6,6,0,12], b_kentang:[3,3,0,6] } };
// Dukungan untuk pembuat game. Isi `tautan` dengan alamat Saweria/Trakteer milikmu, contoh: 'https://saweria.co/namamu'
export const DUKUNGAN = { tautan:'', teks:'Game ini dibuat Jehan dan gratis dimainkan. Kalau kamu senang muncak di sini, dukunganmu bantu gunung berikutnya cepat jadi.' };
export const RESEP = [
  {id:'api',n:'Api unggun',bangun:1,b:{ranting:4,batu:3},ket:'Menghangatkan badan dan untuk masak'},
  {id:'tenda',n:'Tenda',bangun:1,b:{ranting:4,serat:6},ket:'Tidur sampai pagi, tenaga pulih'},
  {id:'kebun',n:'Kebun kecil',bangun:1,b:{ranting:4,batu:4},ket:'Enam petak untuk menanam'},
  {id:'tadah',n:'Penampung hujan',bangun:1,b:{ranting:3,serat:4},ket:'Terisi sendiri, cepat kalau hujan'},
  {id:'pancing',n:'Alat pancing',b:{ranting:1,serat:3},ket:'Untuk menangkap ikan di danau'},
  {id:'salep',n:'Salep herbal',b:{jahe:2,pakis:1},ket:'Mengobati luka'},
  {id:'mirebus',n:'Mi rebus',masak:1,b:{mi:1,air:1}}, {id:'ikanbakar',n:'Ikan bakar',masak:1,b:{ikan:1}},
  {id:'supjamur',n:'Sup jamur',masak:1,b:{jamur:2,air:1}}, {id:'tumis',n:'Tumis pakis',masak:1,b:{pakis:3}},
  {id:'singkongbakar',n:'Singkong bakar',masak:1,b:{singkong:1}}, {id:'kentangrebus',n:'Kentang rebus',masak:1,b:{kentang:1,air:1}},
  {id:'sayursop',n:'Sayur sop',masak:1,b:{kentang:1,wortel:1,selada:1,air:1}}, {id:'wedang',n:'Wedang jahe',masak:1,b:{jahe:1,air:1}},
  {id:'kopi',n:'Kopi gunung',masak:1,b:{ceri:2,air:1}},
];
export const TANAMAN = { // hari sampai panen, hasil
  b_kentang:{n:'Kentang',hari:1,hasil:['kentang',3]}, b_wortel:{n:'Wortel',hari:1.2,hasil:['wortel',3]},
  b_stroberi:{n:'Stroberi',hari:1.6,hasil:['stroberi',4]}, b_kopi:{n:'Kopi',hari:2.4,hasil:['ceri',6]},
};
// Tumbuhan & benda liar: dari/ke = pita ketinggian (0 basecamp, 1 puncak), n = jumlah, dapat = hasil
export const LIAR = {
  ranting:{n:95,dari:0,ke:.8,dapat:['ranting',2],kata:'Ambil ranting',hutan:1},
  batu:{n:60,dari:0,ke:1,dapat:['batu',2],kata:'Ambil batu'},
  serat:{n:55,dari:.05,ke:.8,dapat:['serat',3],kata:'Potong ilalang'},
  pakis:{n:45,dari:0,ke:.65,dapat:['pakis',2],kata:'Petik pucuk pakis',hutan:1},
  arbei:{n:40,dari:.15,ke:.8,dapat:['arbei',3],kata:'Petik arbei hutan'},
  cantigi:{n:28,dari:.5,ke:.95,dapat:['cantigi',3],kata:'Petik buah cantigi'},
  jamur:{n:32,dari:0,ke:.6,dapat:['jamur',2],kata:'Petik jamur kuping',hutan:1},
  jamurracun:{n:18,dari:0,ke:.65,dapat:['jamurracun',1],kata:'Petik jamur merah',hutan:1},
  selada:{n:24,dari:0,ke:1,dapat:['selada',2],kata:'Petik selada air',air:1},
  jahe:{n:28,dari:0,ke:.5,dapat:['jahe',2],kata:'Gali jahe hutan'},
  singkong:{n:22,dari:0,ke:.35,dapat:['singkong',2],kata:'Cabut singkong'},
  pisang:{n:20,dari:0,ke:.35,dapat:['pisang',3],kata:'Ambil pisang hutan'},
  ceri:{n:18,dari:0,ke:.4,dapat:['ceri',3],kata:'Petik ceri kopi'},
  sampah:{n:26,dari:0,ke:1,dapat:['sampah',1],kata:'Pungut sampah',jalur:1},
  edelweis:{n:40,dari:.55,ke:.97,kata:'Foto edelweiss',tetap:1},
};
export const MISI = [
  {id:'kayu',n:'Kumpulkan 10 ranting',c:'ranting',t:10,koin:15,h:{b_kentang:2}},
  {id:'api',n:'Nyalakan api unggun',c:'b_api',t:1,koin:15,h:{mi:2}},
  {id:'mata',n:'Isi air di sumber air 3 kali',c:'isiair',t:3,koin:10,h:{roti:1}},
  {id:'pos',n:'Klaim 2 pos pendakian',c:'pos',t:2,koin:25,h:{salep:1}},
  {id:'masak',n:'Masak 3 hidangan',c:'masak',t:3,koin:20,h:{b_wortel:3}},
  {id:'kebun',n:'Buat kebun kecil',c:'b_kebun',t:1,koin:15,h:{b_stroberi:2}},
  {id:'panen',n:'Panen kebun 6 kali',c:'panen',t:6,koin:50,h:{b_kopi:2}},
  {id:'sampah',n:'Bawa 8 sampah pendaki',c:'sampah',t:8,koin:40,h:{}},
  {id:'foto',n:'Foto 5 edelweiss, tanpa memetik',c:'foto',t:5,koin:30,h:{}},
  {id:'ikan',n:'Tangkap 3 ikan',c:'ikan',t:3,koin:30,h:{}},
  {id:'puncak1',n:'Capai puncak pertama',c:'puncak',t:1,koin:80,h:{kopi:2}},
  {id:'album',n:'Ambil foto di puncak',c:'fotopuncak',t:1,koin:40,h:{}},
  {id:'berbagi',n:'Beri barang ke teman 5 kali',c:'beri',t:5,koin:40,h:{salep:1}},
  {id:'gotong',n:'Tolong teman yang pingsan',c:'tolong',t:1,koin:60,h:{salep:2}},
  {id:'puncak5',n:'Taklukkan lima gunung',c:'puncak',t:5,koin:400,h:{}},
];
// Ikon kecil (SVG 24x24)
const o=(x,y,r,f,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry||r}" fill="${f}"/>`, p=(d,f)=>`<path d="${d}" fill="${f}"/>`, g=(d,c,w=1.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mangkuk=(isi,x='')=>o(12,11,9,isi,3.5)+x+p('M3 11c0 6 4 9 9 9s9-3 9-9c-2 2.600-16 2.600-18 0z','#e9e4d8');
const gelas=isi=>p('M5 8h11v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z','#d9483b')+o(10.5,8,5.500,isi,1.800)+g('M16 11h2.500a2 2 0 0 1 0 5H16','#d9483b')+g('M8 4c1-1-1-1 0-2M13 4c1-1-1-1 0-2','#fff',1.2);
const bibit=c=>p('M5 5h14v16H5z','#efe6cf')+p('M5 5h14v4H5z',c)+g('M12 18v-5','#4d8a35')+o(9.500,13,2.500,'#5fa544',1.500)+o(14.500,12,2.500,'#5fa544',1.500);
const IK={
 ranting:g('M4 19L19 6','#8a5a33',3.500)+g('M5 8l14 10','#6f4526',3)+g('M12 12l2-6','#8a5a33',2), batu:p('M3 17l4-9 7-3 6 6 1 7-8 3z','#8f8a83')+p('M7 8l7-3 1 7-6 3z','#b5afa6'),
 serat:g('M12 21C11 13 8 8 4 5M12 21c0-9 0-12 1-18M12 21c1-7 4-11 8-13','#b9b04e',2), air:p('M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z','#4fb3e8')+g('M8.500 15a3.500 3.500 0 0 0 3 3.500','#fff',1.500),
 pakis:g('M7 21c0-8 2-14 8-14a3 3 0 1 1-3 3','#6fae3c',2.600)+g('M8 15l-4-2M9 12L5 9','#6fae3c'), arbei:o(12,14,6.500,'#d8303f')+o(9,12,2,'#f0626c')+o(14,12,2,'#f0626c')+o(12,16,2,'#f0626c')+p('M6 8l6-4 6 4-6 2z','#4d8a35'),
 cantigi:o(8,15,4.500,'#5b2d62')+o(16,14,4.500,'#7a3a7e')+g('M8 11l4-7 4 6','#a2442f'), jamur:p('M3 13c1-8 17-10 18 0-4 5-6-1-9 2s-7 2-9-2z','#8c5a43')+p('M6 12c3-5 9-5 12-1-4-1-8-1-12 1z','#b57f63'),
 jamurracun:p('M10 12h4l1 9H9z','#f0e8d6')+p('M2 13C3 1 21 1 22 13z','#d42a22')+o(8,8,1.500,'#fff')+o(14,6,1.300,'#fff')+o(17,10,1.200,'#fff'), selada:g('M12 21V9','#7cc05a',2)+o(12,7,4,'#6db64a')+o(7,11,3.500,'#58a23a')+o(17,11,3.500,'#58a23a'),
 jahe:p('M3 14c0-4 4-3 5-6s5-3 5 0 6 0 7 4-4 3-6 3-1 5-4 5-2-4-4-4-3 0-3-2z','#d2a869')+g('M7 13l2 1M13 10l1 2','#a87d42',1.200), singkong:p('M4 5c5-2 15 8 16 15C12 20 3 12 4 5z','#8c5f3c')+p('M4 5c3 0 5 1 6 3L7 11C5 9 4 7 4 5z','#f3ead4'),
 pisang:p('M5 4c0 9 6 14 15 13-3 5-18 4-17-12z','#f0c93a')+p('M4 3h2v3H4z','#5d4a20'), ceri:o(8,14,4.500,'#c9302c')+o(16,13,4.500,'#e04a38')+p('M12 8c0-5 6-6 9-4-2 4-5 5-9 4z','#3f8a3a'),
 ikan:p('M2 12c5-7 12-6 16-1l4-4v10l-4-4c-4 5-11 6-16-1z','#7fa0ac')+o(6.500,11,1,'#13242a'), sampah:p('M6 8h12l2 12H4z','#4a4f55')+g('M9 8l3-4 3 4','#4a4f55')+g('M9 12v5M15 12v5','#8a9198'),
 kentang:o(12,13,8.500,'#c99a55',6.500)+o(9,12,.8,'#8a6430')+o(14,15,.8,'#8a6430')+o(15,10,.8,'#8a6430'), wortel:p('M9 8c5-1 8 1 7 4-2 5-7 9-11 10 0-5 1-11 4-14z','#ec7d2c')+g('M14 8c0-3 3-5 6-5M14 8c2-1 5-1 7 1','#4d9a3a',2),
 stroberi:p('M12 21C5 17 4 11 6 8h12c2 3 1 9-6 13z','#e0313c')+p('M5 8l7-4 7 4-7 2z','#4d9a3a')+o(9,13,.7,'#ffe08a')+o(14,13,.7,'#ffe08a')+o(12,16,.7,'#ffe08a'),
 b_kentang:bibit('#c99a55'), b_wortel:bibit('#ec7d2c'), b_stroberi:bibit('#e0313c'), b_kopi:bibit('#6b3f26'),
 roti:p('M3 11c0-6 18-6 18 0 0 2-2 2-2 3v5H5v-5c0-1-2-1-2-3z','#d59a55')+p('M6 11c0-3 12-3 12 0v6H6z','#f0cf94'), mi:p('M4 5l16-1v16l-16 1z','#f2b632')+p('M4 9l16-1v5l-16 1z','#d9342b'),
 mirebus:mangkuk('#f0c04a',g('M6 11c2-2 3 2 5 0s3 2 6-1','#fff3c4')), supjamur:mangkuk('#b98a55',o(9,11,2,'#5f3a28',1)+o(15,11,2,'#5f3a28',1)), tumis:mangkuk('#4f8f34'), sayursop:mangkuk('#e8c777',o(8,11,1.500,'#ec7d2c')+o(14,11,1.500,'#5fa544')), 
 ikanbakar:p('M3 12c4-6 11-5 14-1l4-3v8l-4-3c-3 5-10 5-14-1z','#a8622c')+g('M8 9l2 6M12 9l1 6','#4f2a12'), singkongbakar:p('M4 6c5-2 15 7 16 13C12 20 3 13 4 6z','#5a3520')+p('M9 9c4 1 7 5 8 8-4-1-7-4-8-8z','#f5d98f'), kentangrebus:mangkuk('#e6c37c',o(9,10,3,'#f0d797',2)+o(15,10,3,'#f0d797',2)),
 wedang:gelas('#d99a3c'), kopi:gelas('#3b2015'), salep:p('M5 9h14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z','#5fa57a')+p('M4 5h16v4H4z','#e9e4d8')+g('M12 12v6M9 15h6','#fff',2), pancing:g('M4 21L18 3','#8a5a33',2.500)+g('M18 3v12a2 2 0 0 1-4 0','#dfe6e8',1.300),
 jaket:p('M8 3h8l6 5-3 5-2-1v9H7v-9l-2 1-3-5z','#d9483b')+g('M12 4v17','#fff',1.200), sepatu:p('M4 4h7v7l9 4v4H4z','#8a5a33')+p('M3 19h18v2H3z','#2c2522'), carrier:p('M6 6a6 5 0 0 1 12 0v15H6z','#2f7f6b')+p('M8 12h8v6H8z','#e0b04a'),
 api:p('M12 2c1 5 7 7 6 13a6 6 0 0 1-12 1c0-4 3-5 3-8 2 1 2 3 2 4 2-3 1-7 1-10z','#f07a24')+p('M12 12c2 2 3 4 2 6a2.500 2.500 0 0 1-5-1c0-2 2-2 3-5z','#ffd75a'), tenda:p('M12 4l10 16H2z','#d9713b')+p('M12 9l5 11H7z','#3a2a22'), kebun:p('M2 14h20v6H2z','#6b4528')+g('M7 14V9M12 14V7M17 14V9','#5fa544',2.500), tadah:p('M3 5h18l-7 7v2h-4v-2z','#4fb3e8')+p('M7 15h10v6H7z','#6b7c83'),
 senter:p('M3 9h9l5-4v14l-5-4H3z','#d9483b')+p('M17 5l5-1v16l-5-1z','#ffe08a')+o(8,12,1.6,'#fff'), lari:p('M9 3h5l1 8 6 3v3H7z','#d9622b')+g('M1 8h5M2 12h4M1 16h4','#fff3d6',2)+p('M6 18h16v2.500H6z','#2c2522'),
 koin:o(12,12,9,'#d9a520')+o(12,12,6.500,'#f3cf57')+g('M10 9h4M12 9v6','#a87a10'),
};
export const ikon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IK[n]||IK.batu}</svg>`;
