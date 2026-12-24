// Soal contoh untuk pratinjau. Sertifikasi sengaja dikosongkan supaya peringatannya terlihat.
const L = ['A', 'B', 'C', 'D'];
const q = (pertanyaan, opts, key) => ({ pertanyaan, opsiA: opts[0], opsiB: opts[1], opsiC: opts[2], opsiD: opts[3], jawaban: L[key], bobot: 1, tipe: 'PG', level: 'Dasar', topik: 'Contoh', aktif: true });
const SAMPLE = {
  "Mandatory": [
    q("Berapa lama maksimal bahan siap saji disimpan pada suhu ruang sebelum wajib dibuang?", ["Sesuai label masa simpan di SOP","Sampai habis","Seminggu","Tidak ada batas"], 0),
    q("Aturan stok yang dipakai agar bahan lama keluar lebih dulu adalah…", ["LIFO","FIFO","Acak","Sesuai selera"], 1),
    q("Saat alarm kebakaran berbunyi, langkah pertama yang benar adalah…", ["Menyelesaikan order","Mengevakuasi pelanggan dan tim ke titik kumpul","Mengambil barang pribadi","Mematikan semua lampu"], 1),
  ],
  "Generic & External": [
    q("Menghadapi komplain pelanggan, langkah pertama yang tepat adalah…", ["Membela diri","Mendengarkan dan meminta maaf","Mengabaikan","Memanggil manajer tanpa bicara"], 1),
    q("Tujuan performance review awal tahun adalah…", ["Menghukum staf","Menyepakati target dan kompetensi","Mengganti jadwal","Menghitung gaji"], 1),
    q("Saat antrean ojol menumpuk di jam sibuk, prioritas bar flow adalah…", ["Mengerjakan sesuai urutan masuk dan label order","Mengerjakan yang termudah dulu","Menutup kasir","Menolak order"], 0),
  ],
  "Outlet Technical": [
    q("Dial-in espresso dimulai dengan menyesuaikan…", ["Ukuran gelas","Gilingan (grind size) dan waktu ekstraksi","Warna cup","Musik outlet"], 1),
    q("Microfoam yang baik pada susu ditandai dengan…", ["Busa kasar besar","Tekstur halus mengkilap","Suhu mendidih","Tanpa busa"], 1),
    q("Waste control di bar dilakukan dengan…", ["Mencatat dan menimbang sisa bahan","Membuang tanpa catat","Menyimpan semua","Mengurangi stok"], 0),
  ],
};
export const SOAL = Object.entries(SAMPLE).flatMap(([kategori, l]) => l.map((x, i) => ({ id: `Q-${kategori[0]}${i + 1}`, kategori, ...x })));
// Soal milik satu materi (MAT-1): dipakai post-test sesi yang memasang materi itu
const DASAR = [["Tiga hal utama yang dijaga saat menyeduh espresso adalah…", ["Takaran kopi, ukuran gilingan, dan waktu ekstraksi", "Warna gelas, musik, dan lampu", "Harga, promo, dan stok", "Suhu ruangan, meja, dan kursi"]],
  ["Kalau espresso terasa terlalu asam, gilingan sebaiknya dibuat…", ["Lebih halus", "Lebih kasar", "Tetap sama", "Dicampur air"]],
  ["Kalau espresso terasa terlalu pahit, gilingan sebaiknya dibuat…", ["Lebih kasar", "Lebih halus", "Tetap sama", "Didinginkan dulu"]],
  ["Setelah mengubah gilingan, langkah berikutnya adalah…", ["Menyeduh ulang dan mencatat hasilnya", "Langsung menyajikan ke pelanggan", "Mengganti mesin", "Menutup bar"]],
  ["Alat yang dipakai untuk memastikan takaran kopi selalu sama adalah…", ["Timbangan", "Sendok makan", "Gelas ukur air", "Perkiraan tangan"]],
  ["Kenapa hasil kalibrasi perlu dicatat?", ["Supaya shift berikutnya bisa mengikuti", "Supaya terlihat sibuk", "Untuk dibuang", "Tidak ada gunanya"]],
  ["Ekstraksi yang terlalu cepat biasanya disebabkan gilingan yang…", ["Terlalu kasar", "Terlalu halus", "Terlalu wangi", "Terlalu dingin"]],
  ["Ekstraksi yang terlalu lambat biasanya disebabkan gilingan yang…", ["Terlalu halus", "Terlalu kasar", "Terlalu ringan", "Terlalu baru"]],
  ["Saat mencari resep yang pas, sebaiknya ubah berapa hal dalam sekali coba?", ["Satu", "Semuanya", "Tiga", "Lima"]],
  ["Kapan kalibrasi espresso sebaiknya dilakukan?", ["Sebelum outlet buka", "Setelah tutup saja", "Sebulan sekali", "Saat ada komplain saja"]],
  ["Kopi yang sudah digiling lalu dibiarkan terbuka lama akan…", ["Kehilangan aroma", "Makin wangi", "Makin berat", "Berubah jadi gula"]],
  ["Permukaan kopi di portafilter harus rata supaya air…", ["Mengalir merata", "Berhenti mengalir", "Menjadi dingin", "Berubah warna"]],
  ["Yang dilakukan pertama kali sebelum mencicipi hasil kalibrasi adalah…", ["Mengaduk espresso", "Menambah es", "Menambah gula", "Menunggu satu jam"]],
  ["Portafilter yang kotor bisa membuat rasa kopi…", ["Tidak bersih", "Lebih manis", "Lebih segar", "Tidak berubah"]],
  ["Kalau hasil kalibrasi belum sesuai standar, espresso sebaiknya…", ["Tidak disajikan dulu", "Tetap disajikan", "Dijual murah", "Disimpan untuk besok"]]];
SOAL.push(...DASAR.map(([t, o], i) => { const k = i % 4, x = o.slice(1); x.splice(k, 0, o[0]); return { id: 'Q-M1-' + (i + 1), kategori: 'Outlet Technical', materiId: 'MAT-1', ...q(t, x, k), topik: 'Dasar Espresso', level: i < 8 ? 'Dasar' : i < 12 ? 'Menengah' : 'Lanjut' }; }));
