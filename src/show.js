// Materi yang sedang dibawakan trainer, diikuti dari HP crew. Satu baris per sesi, terpisah dari `docs` supaya pindah slide tidak memicu sinkronisasi semua HP.
import { need } from './util.js';
import { getDocs } from './db.js';

// HP crew bertanya sekali lalu ditahan sampai ada perubahan. Satu permintaan per 50 detik, bukan satu per 2 detik, jadi hemat kuota harian.
// Paket gratis: maksimal 50 panggilan database per permintaan, jadi STEPS jangan lebih dari 40.
const STEP = 2000, STEPS = 25, STALE = 4 * 36e5;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const files = (d) => [d.pdfId, ...(d.slides || []).flatMap((s) => [s.imageId, ...((s.art && s.art.e) || []).map((e) => e.i)])].filter(Boolean);

// ---- trainer: {sid, mid, idx} setiap pindah bagian, {sid, off} saat presentasi ditutup
export const cast = async (db, me, b) => {
  const s = (await getDocs(db, [['sessions', b.sid]])).get('sessions/' + b.sid); need(s && !s.deleted, 'Sesi tidak ditemukan.', 404);
  need(me.role === 'master_trainer' || (me.role === 'store_trainer' && s.d.outletId === me.outletId), 'Sesi ini bukan milik outletmu.', 403);
  if (b.off) { await db.prepare('UPDATE shows SET live = 0, n = n + 1, at = ? WHERE sid = ? AND live = 1').bind(Date.now(), b.sid).run(); return { ok: true }; }
  need(s.d.status !== 'Terverifikasi', 'Training ini sudah selesai.');
  const m = (await getDocs(db, [['materi', b.mid]])).get('materi/' + b.mid); need(m && !m.deleted && (m.d.status === 'Published' || me.role === 'master_trainer'), 'Materi ini belum diterbitkan.', 403);
  const idx = Math.trunc(+b.idx); need(idx >= 0 && idx < 5000, 'Halaman tidak valid.');
  await db.prepare('INSERT INTO shows (sid, mid, idx, live, n, at) VALUES (?1, ?2, ?3, 1, 1, ?4) ON CONFLICT (sid) DO UPDATE SET mid = excluded.mid, idx = excluded.idx, live = 1, n = n + 1, at = excluded.at').bind(b.sid, b.mid, idx, Date.now()).run();
  return { ok: true };
};

// ---- crew yang sudah absen
const present = async (db, me, sid) => {
  const m = await getDocs(db, [['sessions', sid], ['att', sid + '__' + me.id]]), s = m.get('sessions/' + sid), a = m.get('att/' + sid + '__' + me.id);
  need(me.role === 'staff' && s && !s.deleted && s.d.expected.includes(me.id), 'Sesi ini tidak ada di jadwalmu.', 403);
  need(a && !a.deleted && a.d.status === 'Hadir', 'Absen dulu supaya bisa mengikuti materinya.', 403);
  return { s, a };
};
// n: nomor perubahan terakhir di HP (-1 = baru dibuka). have: materi yang isinya sudah dimiliki HP.
export const follow = async (db, me, sid, n, have) => {
  const { s, a } = await present(db, me, sid), test = a.d.score == null; let r;
  for (let i = 0; ; i++) {
    r = await db.prepare('SELECT mid, idx, live, n, at, (SELECT MAX(round) FROM live WHERE sid = ?1 AND done = 0 AND qi < 0) quiz FROM (SELECT ?1 k) LEFT JOIN shows ON sid = k').bind(sid).first();
    if ((r.n || 0) !== n || (test && r.quiz) || i >= STEPS) break;
    await nap(STEP);
  }
  const out = { title: s.d.title, n: r.n || 0, live: !!r.live && r.at > Date.now() - STALE, idx: r.idx || 0, shown: !!r.mid, quiz: !!(test && r.quiz), test: test && s.d.status !== 'Terverifikasi' };
  if (!out.live) return out;
  const m = (await getDocs(db, [['materi', r.mid]])).get('materi/' + r.mid); if (!m || m.deleted) return { ...out, live: false };
  out.key = r.mid + ':' + m.seq;
  // catatan trainer tidak pernah ikut dikirim
  if (have !== out.key) out.materi = { title: m.d.title, type: m.d.type, pdfId: m.d.pdfId || null, linkUrl: m.d.linkUrl || '', slides: (m.d.slides || []).map((x) => ({ title: x.title, bullets: x.bullets, imageId: x.imageId || null, ...(x.art && { art: x.art }) })) };
  return out;
};
// Crew hanya bisa membuka gambar/PDF dari materi yang dibawakan di sesi yang ia hadiri
export const canFile = async (db, me, sid, id) => {
  await present(db, me, sid); const r = await db.prepare('SELECT mid FROM shows WHERE sid = ?').bind(sid).first();
  const m = r && (await getDocs(db, [['materi', r.mid]])).get('materi/' + r.mid); need(m && !m.deleted && files(m.d).includes(id), 'Tidak ada akses.', 403);
};
