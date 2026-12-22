// Check-in dan post-test crew. Kunci jawaban tidak pernah dikirim ke HP; skor dihitung di sini.
import { need, Fail, today, nowLocal, rint } from './util.js';
import { getDocs, queryDocs, save, audit } from './db.js';

const L = ['A', 'B', 'C', 'D', 'E'], COUNT = 10, MIX = [['Dasar', 5], ['Menengah', 3], ['Lanjut', 2]];
const q = (pertanyaan, opts, key) => ({ pertanyaan, opts, key: L[key], bobot: 1, tipe: 'PG' });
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
  "Certification": [
    q("Urutan Verified Staff Belt dari level terendah adalah…", ["Putih, Kuning, Merah, Hitam","Hitam, Merah, Kuning, Putih","Merah, Putih, Hitam, Kuning","Kuning, Putih, Hitam, Merah"], 0),
    q("Sertifikat yang melewati tanggal berakhir berstatus…", ["Aktif","Kedaluwarsa","Segera Habis","Terverifikasi"], 1),
    q("Bukti kehadiran sesi dapat berupa…", ["Kode sesi atau foto dokumentasi","Cerita lisan","Tidak perlu bukti","Tebakan"], 0),
  ],
};
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const filled = (x) => x != null && String(x).trim() !== '';
const norm = (d) => {
  const opts = d.tipe === 'BS' ? ['Benar', 'Salah'] : L.map((l) => d['opsi' + l]);
  const n = d.tipe === 'BS' ? 2 : opts.filter(filled).length;
  if (n < 2 || opts.slice(0, n).some((o) => !filled(o))) return null; // opsi bolong
  const key = [...new Set(String(d.jawaban || '').toUpperCase().replace(/\s/g, '').split(',').map((x) => (x === 'BENAR' ? 'A' : x === 'SALAH' ? 'B' : x)).filter(Boolean))].sort();
  if (!key.length || key.some((k) => L.indexOf(k) < 0 || L.indexOf(k) >= n) || (d.tipe !== 'MULTI' && key.length > 1)) return null;
  return { pertanyaan: d.pertanyaan, opts: opts.slice(0, n), key: key.join(','), bobot: +d.bobot > 0 ? +d.bobot : 1, tipe: d.tipe, level: d.level };
};
const build = async (db, s) => {
  const bank = (await queryDocs(db, `coll = 'quiz' AND json_extract(data, '$.kategori') = ? AND COALESCE(json_extract(data, '$.aktif'), 1) <> 0`, s.category)).map((r) => ({ topik: String(r.d.topik || '').toLowerCase(), x: norm(r.d) })).filter((r) => r.x);
  if (!bank.length) return SAMPLE[s.category] || SAMPLE['Generic & External'];
  const t = String(s.title || '').toLowerCase(), topical = bank.filter((r) => r.topik && (t.includes(r.topik) || r.topik.includes(t)));
  const pool = shuffle((topical.length >= 5 ? topical : bank).map((r) => r.x)), out = [];
  MIX.forEach(([lv, n]) => out.push(...pool.filter((x) => x.level === lv).slice(0, n)));
  pool.forEach((x) => { if (out.length < COUNT && !out.includes(x)) out.push(x); });
  return out;
};

export const checkin = async (db, me, code) => {
  code = String(code || '').trim().toUpperCase(); need(code && code.length <= 40, 'Masukkan kode sesi.');
  const [s] = await queryDocs(db, `coll = 'sessions' AND ref = ?`, code);
  need(s && s.d.expected.includes(me.id), 'Kode tidak valid untuk akunmu.', 404);
  const id = s.id + '__' + me.id, cur = (await getDocs(db, [['att', id]])).get('att/' + id);
  // scan ulang tidak mencatat dobel: langsung diarahkan lagi ke post-test
  if (cur && !cur.deleted && cur.d.status === 'Hadir') return { sid: s.id, title: s.d.title, again: true, score: cur.d.score == null ? null : cur.d.score };
  need(s.d.status === 'Terjadwal', 'Sesi ini sudah ditutup untuk check-in.');
  need(s.d.date === today(), 'Check-in hanya bisa di hari sesi.');
  await save(db, [{ coll: 'att', id, outlet: s.d.outletId, staff: me.id, ref: s.id, d: { id, sid: s.id, staffId: me.id, status: 'Hadir', checkIn: nowLocal(), score: null, _ts: Date.now() } }, audit(me, 'Check-in', s.id, me.name)],
    [['sessions', s.id, s.seq], ['att', id, cur ? cur.seq : 0]]);
  return { sid: s.id, title: s.d.title, again: false, score: null };
};

const load = async (db, me, sid) => {
  const id = sid + '__' + me.id, m = await getDocs(db, [['sessions', sid], ['att', id]]), s = m.get('sessions/' + sid), a = m.get('att/' + id);
  need(s && !s.deleted, 'Sesi tidak ditemukan.', 404);
  need(a && !a.deleted && a.d.status === 'Hadir', 'Check-in dulu sebelum post-test.');
  need(a.d.score == null, `Post-test sudah dikerjakan (skor ${a.d.score}).`);
  need(s.d.status !== 'Terverifikasi', 'Sesi sudah diverifikasi, post-test ditutup.');
  return { s, a, id };
};
export const start = async (db, me, sid) => {
  const { s } = await load(db, me, sid);
  // soal dikunci sejak pertama dibuka: menutup lalu membuka lagi tidak mengacak ulang
  await db.prepare('INSERT INTO attempts (sid, staff_id, qs) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(sid, me.id, JSON.stringify(await build(db, s.d))).run();
  const qs = JSON.parse((await db.prepare('SELECT qs FROM attempts WHERE sid = ? AND staff_id = ?').bind(sid, me.id).first()).qs);
  return { title: s.d.title, questions: qs.map((x) => ({ pertanyaan: x.pertanyaan, tipe: x.tipe, opts: x.opts })) };
};
export const submit = async (db, me, sid, answers) => {
  const { s, a, id } = await load(db, me, sid);
  const row = await db.prepare('SELECT qs FROM attempts WHERE sid = ? AND staff_id = ?').bind(sid, me.id).first(); need(row, 'Buka post-test dulu.');
  const qs = JSON.parse(row.qs);
  need(Array.isArray(answers) && answers.length === qs.length && answers.every((x) => Array.isArray(x) && x.length), 'Jawab semua pertanyaan.');
  let got = 0, max = 0;
  qs.forEach((x, i) => { max += x.bobot; if ([...new Set(answers[i].map(String))].sort().join(',') === x.key) got += x.bobot; });
  const score = Math.round((got / max) * 100);
  await save(db, [{ coll: 'att', id, outlet: s.d.outletId, staff: me.id, ref: sid, d: { ...a.d, score, _ts: Date.now() } }, audit(me, 'Post-test', sid, `${me.name}: ${score}`)], [['sessions', sid, s.seq], ['att', id, a.seq]]);
  return { score };
};
