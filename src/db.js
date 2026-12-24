import { Fail } from './util.js';

// Semua data aplikasi ada di satu tabel dokumen. Kolom di luar `data` hanya untuk pencarian & hak akses.
//   ref: sessions=kode, att=id sesi, materi=status, inbox=tujuan
//   staff_id: pemilik data (audit: pelakunya)     seq: nomor urut perubahan, dipakai sinkronisasi
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS docs (coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, outlet_id TEXT, staff_id TEXT, ref TEXT, deleted INTEGER NOT NULL DEFAULT 0, seq INTEGER NOT NULL, PRIMARY KEY (coll, id)) WITHOUT ROWID`,
  `CREATE UNIQUE INDEX IF NOT EXISTS docs_seq ON docs (seq)`,
  `CREATE INDEX IF NOT EXISTS docs_outlet ON docs (coll, outlet_id)`,
  `CREATE INDEX IF NOT EXISTS docs_staff ON docs (coll, staff_id)`,
  `CREATE INDEX IF NOT EXISTS docs_ref ON docs (coll, ref)`,
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, role TEXT NOT NULL, name TEXT, salt TEXT, hash TEXT, code_salt TEXT, code_hash TEXT, code_exp INTEGER, fails INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, last_login INTEGER) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS logins (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, exp INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS logins_user ON logins (user_id)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`,
  // attempts: post-test cara lama (dikerjakan sendiri), hanya disimpan sebagai arsip
  `CREATE TABLE IF NOT EXISTS attempts (sid TEXT NOT NULL, staff_id TEXT NOT NULL, qs TEXT NOT NULL, PRIMARY KEY (sid, staff_id)) WITHOUT ROWID`,
  // post-test serempak. live: satu baris per ronde (qi -1 = ruang tunggu; done 1 = selesai, 2 = dibatalkan)
  `CREATE TABLE IF NOT EXISTS live (sid TEXT NOT NULL, round INTEGER NOT NULL, qs TEXT NOT NULL, qi INTEGER NOT NULL DEFAULT -1, t0 INTEGER NOT NULL DEFAULT 0, closed INTEGER, done INTEGER NOT NULL DEFAULT 0, host TEXT, at INTEGER, PRIMARY KEY (sid, round)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS live_players (sid TEXT NOT NULL, round INTEGER NOT NULL, staff_id TEXT NOT NULL, name TEXT, at INTEGER, PRIMARY KEY (sid, round, staff_id)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS live_ans (sid TEXT NOT NULL, round INTEGER NOT NULL, qi INTEGER NOT NULL, staff_id TEXT NOT NULL, ans TEXT NOT NULL, ok INTEGER NOT NULL, pts INTEGER NOT NULL, ms INTEGER NOT NULL, PRIMARY KEY (sid, round, qi, staff_id)) WITHOUT ROWID`,
  // materi yang sedang dibawakan (show.js): idx = bagian yang tampil, n naik setiap berubah
  `CREATE TABLE IF NOT EXISTS shows (sid TEXT PRIMARY KEY, mid TEXT NOT NULL, idx INTEGER NOT NULL, live INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT, type TEXT NOT NULL, size INTEGER NOT NULL, chunks INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS chunks (file_id TEXT NOT NULL, n INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (file_id, n))`,
];
let ready = null;
export const init = (db) => (ready = ready || db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => { ready = null; throw e; }));

const row = (r) => r && { coll: r.coll, id: r.id, seq: r.seq, deleted: !!r.deleted, d: JSON.parse(r.data) };
export const getDocs = async (db, keys) => {
  const map = new Map();
  if (keys.length) {
    const { results } = await db.prepare(`SELECT d.coll, d.id, d.data, d.deleted, d.seq FROM json_each(?1) j CROSS JOIN docs d ON d.coll = json_extract(j.value, '$[0]') AND d.id = json_extract(j.value, '$[1]')`).bind(JSON.stringify(keys)).all();
    results.forEach((r) => map.set(r.coll + '/' + r.id, row(r)));
  }
  return map;
};
// Indeksnya disebut langsung: tanpa itu SQLite memilih membaca seluruh koleksi, dan kuota harian cepat habis.
export const queryDocs = async (db, where, ...args) => {
  const ix = /^coll = '\w+' AND (ref|staff)(_id)? = \?/.exec(where);
  return (await db.prepare(`SELECT coll, id, data, deleted, seq FROM docs ${ix ? 'INDEXED BY docs_' + ix[1] : ''} WHERE deleted = 0 AND ${where}`).bind(...args).all()).results.map(row);
};

// Simpan sekaligus, atomik. `checks` = [[coll, id, seq]]: bila salah satu dokumen sudah berubah sejak dibaca, tidak ada yang ditulis.
export const save = async (db, writes, checks) => {
  if (!writes.length) return [];
  const rows = writes.map((w) => [w.coll, w.id, JSON.stringify(w.d), w.outlet || null, w.staff || null, w.ref || null, w.d.deleted ? 1 : 0]);
  const { results } = await db.prepare(`INSERT INTO docs (coll, id, data, outlet_id, staff_id, ref, deleted, seq)
    SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'), json_extract(value, '$[4]'), json_extract(value, '$[5]'), json_extract(value, '$[6]'),
      (SELECT COALESCE(MAX(seq), 0) FROM docs) + key + 1 FROM json_each(?1)
    WHERE NOT EXISTS (SELECT 1 FROM json_each(?2) c LEFT JOIN docs d ON d.coll = json_extract(c.value, '$[0]') AND d.id = json_extract(c.value, '$[1]') WHERE COALESCE(d.seq, 0) <> json_extract(c.value, '$[2]'))
    ON CONFLICT (coll, id) DO UPDATE SET data = excluded.data, outlet_id = excluded.outlet_id, staff_id = excluded.staff_id, ref = excluded.ref, deleted = excluded.deleted, seq = excluded.seq
    RETURNING coll, id, seq`).bind(JSON.stringify(rows), JSON.stringify(checks || [])).all();
  if (!results.length) throw new Fail(409, 'Data ini baru saja diubah orang lain. Halaman sudah dimuat ulang, silakan ulangi.');
  return results;
};

export const audit = (actor, action, target, detail) => {
  const id = 'AUD-' + Date.now().toString(36) + crypto.randomUUID().slice(0, 8);
  return { coll: 'audit', id, staff: actor.id, d: { id, ts: new Date().toISOString(), by: actor.name, byId: actor.id, role: actor.role, action, target: String(target || ''), detail: String(detail || ''), _ts: Date.now() } };
};
