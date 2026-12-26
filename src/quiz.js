// Check-in crew dan pemilihan soal post-test. Permainannya ada di live.js.
import { need, Fail, nowLocal, rint, absenState } from './util.js';
import { attach } from './photo.js';
import { getDocs, queryDocs, save, audit } from './db.js';

const L = ['A', 'B', 'C', 'D', 'E'], COUNT = 20, OWN = 5, MIX = [['Dasar', 10], ['Menengah', 6], ['Lanjut', 4]];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const filled = (x) => x != null && String(x).trim() !== '';
const norm = (d) => {
  const opts = d.tipe === 'BS' ? ['Benar', 'Salah'] : L.map((l) => d['opsi' + l]);
  const n = d.tipe === 'BS' ? 2 : opts.filter(filled).length;
  if (n < 2 || opts.slice(0, n).some((o) => !filled(o))) return null; // opsi bolong
  const key = [...new Set(String(d.jawaban || '').toUpperCase().replace(/\s/g, '').split(',').map((x) => (x === 'BENAR' ? 'A' : x === 'SALAH' ? 'B' : x)).filter(Boolean))].sort();
  if (!key.length || key.some((k) => L.indexOf(k) < 0 || L.indexOf(k) >= n) || (d.tipe !== 'MULTI' && key.length > 1)) return null;
  return { pertanyaan: d.pertanyaan, opts: opts.slice(0, n), key: key.join(','), bobot: +d.bobot > 0 ? +d.bobot : 1, tipe: d.tipe, level: d.level, why: String(d.pembahasan || '').trim().slice(0, 1000) };
};
const draw = (rows) => {
  const pool = shuffle(rows.map((r) => r.x)), out = [];
  MIX.forEach(([lv, n]) => out.push(...pool.filter((x) => x.level === lv).slice(0, n)));
  pool.forEach((x) => { if (out.length < COUNT && !out.includes(x)) out.push(x); });
  return out;
};
// Soal diambil dari materi yang dipasang atau sudah dipresentasikan di sesi ini. Kalau soal materinya kurang dari OWN, sisanya dari kategori sesi. EU.quizPlan di web/js/quiz.js meniru aturan ini.
export const build = async (db, s) => {
  const mats = [...new Set([s.materiId, ...(s.presentations || []).map((p) => p.materiId)].filter(Boolean))];
  const all = (await queryDocs(db, `coll = 'quiz' AND COALESCE(json_extract(data, '$.aktif'), 1) <> 0 AND (json_extract(data, '$.kategori') = ? OR json_extract(data, '$.materiId') IN (SELECT value FROM json_each(?)))`, s.category, JSON.stringify(mats)))
    .map((r) => ({ m: r.d.materiId || null, topik: String(r.d.topik || '').toLowerCase(), x: norm(r.d) })).filter((r) => r.x);
  const own = all.filter((r) => mats.includes(r.m)), rest = all.filter((r) => !mats.includes(r.m)), free = rest.filter((r) => !r.m);
  const tag = (list) => Object.assign(list, { thin: mats.length > 0 && own.length < OWN, own: own.length }); // thin: soal materinya belum cukup, sebagian besar dari soal umum
  if (own.length >= OWN) return tag(draw(own));
  const bank = own.length || free.length ? free : rest; // soal milik materi lain hanya dipakai kalau tidak ada pilihan lain
  need(own.length + bank.length, 'Belum ada soal untuk kategori training ini. Minta Master Trainer mengisi Bank Soal. Training tetap bisa diselesaikan tanpa post-test.');
  const t = String(s.title || '').toLowerCase(), topical = bank.filter((r) => r.topik && (t.includes(r.topik) || r.topik.includes(t)));
  return tag([...own.map((r) => r.x), ...draw(topical.length >= 5 ? topical : bank)].slice(0, COUNT));
};

// Absen crew: kehadiran baru tercatat bersama selfie-nya. step 'cek' hanya memeriksa kodenya sebelum kamera dibuka.
const SELFIE = 110000; // panjang base64, kira-kira 80 KB
export const checkin = async (db, me, b) => {
  // Dua jalan: tombol Absen Selfie di aplikasi (sid), atau QR dari trainer (code).
  const sid = String(b.sid || '').slice(0, 80), code = String(b.code || '').trim().toUpperCase(); need(sid || (code && code.length <= 40), 'Sesi belum dipilih.');
  const s = sid ? (await getDocs(db, [['sessions', sid]])).get('sessions/' + sid) : (await queryDocs(db, `coll = 'sessions' AND ref = ?`, code))[0];
  need(s && !s.deleted && s.d.expected.includes(me.id), sid ? 'Sesi ini tidak ada di jadwalmu.' : 'Kode tidak valid untuk akunmu.', 404);
  const id = s.id + '__' + me.id, cur = (await getDocs(db, [['att', id]])).get('att/' + id), here = cur && !cur.deleted && cur.d.status === 'Hadir', open = s.d.status === 'Terjadwal' && absenState(s.d) === 'open';
  // scan ulang tidak mencatat dobel. Yang ditandai hadir oleh trainer masih boleh melengkapi selfie-nya.
  if (here && (cur.d.photoId || cur.d.photoOld || cur.d.score != null || !open)) return { sid: s.id, title: s.d.title, again: true, score: cur.d.score == null ? null : cur.d.score };
  need(s.d.status === 'Terjadwal', 'Sesi ini sudah ditutup untuk check-in.');
  const when = absenState(s.d); need(when !== 'early', s.d.startTime ? 'Absen baru dibuka 1 jam sebelum training dimulai.' : 'Check-in hanya bisa di hari sesi.'); need(when === 'open', 'Waktu absen training ini sudah lewat. Hubungi Store Trainer.');
  // tanpa QR, crew tidak bisa membatalkan catatan trainer (misalnya Izin)
  need(!sid || !cur || cur.deleted || here, `Trainer mencatat kamu "${cur && cur.d.status}". Hubungi trainer kalau keliru.`, 403);
  if (b.step === 'cek') return { sid: s.id, title: s.d.title, photo: true };
  need(b.photo, 'Absen sekarang pakai selfie. Tutup lalu buka lagi aplikasinya, kemudian absen ulang.'); // aplikasi versi lama tidak mengirim foto
  const d = here ? { ...cur.d, checkIn: cur.d.checkIn || nowLocal() } : { id, sid: s.id, staffId: me.id, status: 'Hadir', checkIn: nowLocal(), score: null };
  await attach(db, 'selfie-crew.jpg', b.photo, (photoId) => save(db, [{ coll: 'att', id, outlet: s.d.outletId, staff: me.id, ref: s.id, d: { ...d, photoId, _ts: Date.now() } }, audit(me, 'Check-in', s.id, me.name)],
    [['sessions', s.id, s.seq], ['att', id, cur ? cur.seq : 0]]), SELFIE);
  return { sid: s.id, title: s.d.title, again: false, score: null };
};
