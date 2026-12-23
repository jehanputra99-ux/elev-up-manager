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
