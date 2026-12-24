// Foto absensi trainer (bukti sesi benar-benar berjalan) dan foto profil trainer. HP sudah mengecilkan fotonya jadi JPEG; hak akses dicek di sini.
import { need, token, today, nowLocal } from './util.js';
import { getDocs, save, audit } from './db.js';

const MAX = 280000; // panjang base64, kira-kira 210 KB
export const MAX_PHOTOS = 3;
const store = async (db, name, data, max = MAX) => {
  need(typeof data === 'string' && data.length > 100 && data.length <= max, 'Foto terlalu besar. Coba foto lain.');
  need(data.startsWith('/9j/') && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data), 'Foto tidak valid.');
  const id = 'F-' + token(12);
  await db.batch([
    db.prepare(`INSERT INTO files (id, name, type, size, chunks) VALUES (?, ?, 'image/jpeg', ?, 1)`).bind(id, name, Math.floor(data.length * 0.75)),
    db.prepare('INSERT INTO chunks (file_id, n, data) VALUES (?, 0, ?)').bind(id, data)]);
  return id;
};
export const drop = (db, id) => db.batch([db.prepare('DELETE FROM chunks WHERE file_id = ?').bind(id), db.prepare('DELETE FROM files WHERE id = ?').bind(id)]);
// Simpan file dulu, lalu datanya. Kalau datanya gagal disimpan, filenya ikut dihapus supaya tidak menumpuk.
export const attach = async (db, name, data, fn, max) => { const id = await store(db, name, data, max); try { await fn(id); } catch (e) { await drop(db, id); throw e; } return id; };

// Selfie absen disimpan 3 bulan supaya database tidak penuh. Catatan hadir, jam absen, dan nilainya tetap ada; foto trainer (bukti sesi) dan foto profil tidak disentuh.
const SELFIE_DAYS = 90, TIDY = 100; // per hari; sisanya dilanjutkan besok
export const tidy = async (db) => {
  const cut = Date.now() - SELFIE_DAYS * 864e5, day = new Date(cut + 7 * 36e5).toISOString().slice(0, 10);
  const { results } = await db.prepare(`SELECT id, seq, data, outlet_id, staff_id, ref FROM docs WHERE coll = 'att' AND deleted = 0 AND json_extract(data, '$.photoId') IS NOT NULL
    AND CASE WHEN json_extract(data, '$.checkIn') IS NULL THEN json_extract(data, '$._ts') < ?1 ELSE json_extract(data, '$.checkIn') < ?2 END ORDER BY id LIMIT ?3`).bind(cut, day, TIDY).all();
  if (!results.length) return 0;
  const rows = results.map((r) => ({ ...r, d: JSON.parse(r.data) })), files = JSON.stringify(rows.map((r) => r.d.photoId));
  // file dulu: kalau langkah kedua gagal, besok diulang untuk presensi yang sama
  await db.batch(['chunks WHERE file_id', 'files WHERE id'].map((x) => db.prepare(`DELETE FROM ${x} IN (SELECT value FROM json_each(?))`).bind(files)));
  await save(db, [...rows.map(({ id, outlet_id: outlet, staff_id: staff, ref, d: { photoId, ...d } }) => ({ coll: 'att', id, outlet, staff, ref, d: { ...d, photoOld: true, _ts: Date.now() } })),
    audit({ id: null, name: 'Sistem', role: 'sistem' }, 'Selfie lama dihapus', rows.length + ' selfie', 'Lebih dari 3 bulan')], rows.map((r) => ['att', r.id, r.seq]));
  return rows.length;
};

const sessionFor = async (db, me, sid) => {
  const s = (await getDocs(db, [['sessions', sid]])).get('sessions/' + sid);
  need(s && !s.deleted, 'Sesi tidak ditemukan.', 404);
  if (me.role !== 'master_trainer') {
    need(me.role === 'store_trainer' && s.d.outletId === me.outletId, 'Sesi ini bukan milik outletmu.', 403);
    need(s.d.status !== 'Terverifikasi', 'Training sudah selesai, fotonya terkunci.', 403);
  }
  return s;
};
const saveSession = (db, me, s, photos, action, more = [], checks = []) => save(db, [...more, { coll: 'sessions', id: s.id, outlet: s.d.outletId, ref: s.d.code, d: { ...s.d, photos, _ts: Date.now() } }, audit(me, action, s.id, s.d.title)], [['sessions', s.id, s.seq], ...checks]);

export const add = async (db, me, sid, data) => {
  const s = await sessionFor(db, me, sid), old = s.d.photos || [];
  need(s.d.date <= today(), 'Foto baru bisa diambil di hari sesi.');
  need(old.length < MAX_PHOTOS, `Maksimal ${MAX_PHOTOS} foto per sesi.`);
  // Trainer yang juga peserta sesinya: fotonya sekaligus absennya (ia tidak punya tombol Absen Selfie)
  const aid = sid + '__' + me.id, a = s.d.expected.includes(me.id) && (await getDocs(db, [['att', aid]])).get('att/' + aid), here = s.d.expected.includes(me.id) && (!a || a.deleted);
  const more = here ? [{ coll: 'att', id: aid, outlet: s.d.outletId, staff: me.id, ref: sid, d: { id: aid, sid, staffId: me.id, status: 'Hadir', checkIn: s.d.date === today() ? nowLocal() : null, score: null, _ts: Date.now() } }] : [];
  return { id: await attach(db, 'absensi-trainer.jpg', data, (id) => saveSession(db, me, s, [...old, { id, at: new Date().toISOString(), by: me.name, byId: me.id }], 'Foto absensi trainer', more, here ? [['att', aid, a ? a.seq : 0]] : [])) };
};
export const remove = async (db, me, sid, id) => {
  const s = await sessionFor(db, me, sid), old = s.d.photos || [];
  need(old.some((p) => p.id === id), 'Foto tidak ditemukan.', 404);
  await saveSession(db, me, s, old.filter((p) => p.id !== id), 'Foto absensi trainer dihapus'); await drop(db, id);
  return { ok: true };
};
// Crew: foto disimpan di data crew. Trainer lain (Master Trainer): di data `profiles`.
export const profile = async (db, me, pid, data) => {
  need(me.role === 'master_trainer' || (me.role === 'store_trainer' && pid === me.id), 'Kamu hanya bisa mengganti fotomu sendiri.', 403);
  const m = await getDocs(db, [['staff', pid], ['profiles', pid]]), p = [m.get('staff/' + pid), m.get('profiles/' + pid)].find((x) => x && !x.deleted); need(p, 'Profil tidak ditemukan.', 404);
  const id = await attach(db, 'profil.jpg', data, (f) => save(db, [{ coll: p.coll, id: pid, outlet: p.coll === 'staff' ? p.d.outletId : null, d: { ...p.d, photoId: f, _ts: Date.now() } }, audit(me, 'Foto profil diganti', pid, p.d.name)], [[p.coll, pid, p.seq]]));
  if (p.d.photoId) await drop(db, p.d.photoId);
  return { id };
};
