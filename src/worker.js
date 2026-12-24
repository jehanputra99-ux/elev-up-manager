// Elev-Up Manager — server (Cloudflare Worker + D1)
import { Fail, need, sha, token, same, pick } from './util.js';
import { init, getDocs, save, audit } from './db.js';
import { sync } from './sync.js';
import { write, isId, isTrainerOf } from './write.js';
import * as quiz from './quiz.js';
import * as live from './live.js';
import { generate } from './soal.js';
import * as show from './show.js';
import * as photo from './photo.js';
import { AREAS, OUTLETS } from './seed.js';

const COOKIE = '__Host-eu', DAY = 86400e3, LOGIN_DAYS = 30, CODE_DAYS = 14, CHUNK = 960000, MAX_FILE = 20 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const json = (body, status = 200, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const upId = (v) => { const id = String(v || '').trim().toUpperCase(); need(isId(id), 'ID atau password salah.', 401); return id; };
// HP mengirim hasil PBKDF2 (300 ribu putaran) dari password, bukan passwordnya. Server menyimpan hash dari hasil itu.
const isKey = (k) => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---- akun
// Master Trainer hanya satu, dicatat lewat ID akunnya (nama bisa ditiru). Akun Master Trainer lain tidak berlaku.
const setOwner = (db, id) => db.prepare(`INSERT INTO settings (k, v) VALUES ('owner', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v`).bind(id).run();
const ownerOf = async (db) => {
  const r = await db.prepare(`SELECT v FROM settings WHERE k = 'owner'`).first(); if (r) return r.v;
  // Database lama belum punya catatan ini: pakai satu-satunya akun yang aktif, atau pembuat aplikasi (setup pertama, butuh SETUP_KEY)
  const on = (await db.prepare(`SELECT id FROM users WHERE role = 'master' AND hash IS NOT NULL`).all()).results.map((x) => x.id);
  const first = on.length > 1 ? await db.prepare(`SELECT staff_id id FROM docs WHERE coll = 'audit' AND json_extract(data, '$.action') = 'Setup Master Trainer' ORDER BY seq LIMIT 1`).first() : null;
  const id = on.length === 1 ? on[0] : first && on.includes(first.id) ? first.id : null;
  if (id) await setOwner(db, id);
  return id;
};
const account = async (db, u) => {
  if (!u) return null;
  if (u.role === 'master') return u.id !== (await ownerOf(db)) ? null : { id: u.id, name: u.name, role: 'master_trainer', outletId: null };
  // pengelola: hak sama dengan Master Trainer, kecuali akun pengelola dan pemulihan backup (lihat OWNER dan write.js)
  if (u.role === 'manager') return { id: u.id, name: u.name, role: 'master_trainer', outletId: null, manager: true };
  const s = (await getDocs(db, [['staff', u.id]])).get('staff/' + u.id); if (!s || s.deleted || s.d.active === false) return null;
  const o = (await getDocs(db, [['outlets', s.d.outletId]])).get('outlets/' + s.d.outletId);
  // peran selalu dihitung dari daftar Store Trainer outlet yang terbaru
  return { id: u.id, name: s.d.name, role: o && !o.deleted && isTrainerOf(o.d, u.id) ? 'store_trainer' : 'staff', outletId: s.d.outletId };
};
const cookieOf = (req) => ((req.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + COOKIE + '=([0-9a-f]{64})')) || [])[1];
const whoami = async (db, req) => {
  const t = cookieOf(req); if (!t) return null;
  const u = await db.prepare('SELECT u.id, u.role, u.name FROM logins l JOIN users u ON u.id = l.user_id WHERE l.token = ? AND l.exp > ?').bind(await sha(t), Date.now()).first();
  return account(db, u);
};
const setCookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
const enter = async (db, me, note) => {
  const t = token(), now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM logins WHERE user_id = ? AND exp < ?').bind(me.id, now),
    db.prepare('INSERT INTO logins (token, user_id, exp) VALUES (?, ?, ?)').bind(await sha(t), me.id, now + LOGIN_DAYS * DAY),
    db.prepare('UPDATE users SET fails = 0, locked_until = 0, last_login = ? WHERE id = ?').bind(now, me.id)]);
  await save(db, [audit(me, note || 'Login', me.id, '')]);
  return json({ me, areas: AREAS }, 200, setCookie(t, LOGIN_DAYS * 86400));
};

// ---- pembatas percobaan
const limit = async (db, k, max) => { const r = await db.prepare('SELECT n FROM hits WHERE k = ? AND until > ?').bind(k, Date.now()).first(); need(!r || r.n < max, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429); };
const hit = (db, k) => { const now = Date.now(); return db.prepare('INSERT INTO hits (k, n, until) VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN until > ?3 THEN n + 1 ELSE 1 END, until = CASE WHEN until > ?3 THEN until ELSE ?2 END').bind(k, now + 15 * 60e3, now).run(); };
const guard = async (db, req, u, ok, message) => {
  const ip = 'ip:' + (req.headers.get('cf-connecting-ip') || 'lokal');
  await limit(db, ip, 60); // satu outlet biasanya berbagi satu IP
  need(!u || u.locked_until <= Date.now(), 'Akun dikunci sementara karena terlalu banyak percobaan. Coba lagi 5 menit lagi.', 429);
  if (await ok()) return;
  await hit(db, ip);
  if (u) await db.prepare('UPDATE users SET locked_until = CASE WHEN fails >= 4 THEN ? ELSE locked_until END, fails = CASE WHEN fails >= 4 THEN 0 ELSE fails + 1 END WHERE id = ?').bind(Date.now() + 5 * 60e3, u.id).run();
  throw new Fail(401, message);
};
const user = (db, id) => db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
const setPassword = async (db, id, key) => {
  need(isKey(key), 'Password tidak valid.'); const salt = token(16);
  await db.batch([db.prepare('UPDATE users SET salt = ?, hash = ?, code_hash = NULL, code_salt = NULL, code_exp = NULL, fails = 0, locked_until = 0 WHERE id = ?').bind(salt, await sha(salt + key), id), db.prepare('DELETE FROM logins WHERE user_id = ?').bind(id)]);
};

const PUBLIC = {
  'GET status': async ({ db, env }) => ({ needSetup: !(await db.prepare(`SELECT 1 FROM users WHERE role = 'master' AND hash IS NOT NULL LIMIT 1`).first()), setupReady: String(env.SETUP_KEY || '').length >= 12 }),
  'POST login': async ({ db, req, body }) => {
    const id = upId(body.id), u = await user(db, id);
    await guard(db, req, u, async () => { const h = await sha((u ? u.salt : 'x') + body.key); return isKey(body.key) && !!u && !!u.hash && same(h, u.hash); }, 'ID atau password salah.');
    const me = await account(db, u); need(me, 'Akun ini sudah tidak aktif. Hubungi Master Trainer.', 403);
    return enter(db, me);
  },
  'POST activate': async ({ db, req, body }) => {
    const id = upId(body.id), u = await user(db, id), msg = 'ID atau kode aktivasi salah, atau kodenya sudah kedaluwarsa.';
    need(isKey(body.key), 'Password tidak valid.');
    await guard(db, req, u, async () => !!u && !!u.code_hash && u.code_exp > Date.now() && same(await sha(u.code_salt + cleanCode(body.code)), u.code_hash), msg);
    const me = await account(db, u); need(me, 'Akun ini sudah tidak aktif. Hubungi Master Trainer.', 403);
    await setPassword(db, id, body.key);
    return enter(db, me, 'Aktivasi akun');
  },
  // Membuat Master Trainer pertama, atau memulihkan akun Master Trainer yang lupa password. Hanya jalan bila SETUP_KEY dipasang di Cloudflare.
  'POST setup': async ({ db, req, env, body }) => {
    const secret = String(env.SETUP_KEY || ''); need(secret.length >= 12, 'SETUP_KEY belum dipasang di Cloudflare (minimal 12 karakter).', 403);
    await guard(db, req, null, async () => same(await sha(secret), await sha(String(body.code || ''))), 'Kode setup salah.');
    const id = upId(body.id), name = String(body.name || '').trim(); need(name.length >= 2 && name.length <= 100, 'Nama wajib diisi.'); need(isKey(body.key), 'Password tidak valid.');
    const old = await user(db, id); need(!old || old.role === 'master', 'ID ini sudah dipakai crew. Pakai ID lain, misalnya MT-01.');
    need(!(await getDocs(db, [['staff', id]])).size, 'ID ini sudah dipakai crew. Pakai ID lain, misalnya MT-01.');
    await db.prepare(`INSERT INTO users (id, role, name) VALUES (?, 'master', ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name`).bind(id, name).run();
    await setPassword(db, id, body.key); await setOwner(db, id);
    if (!(await db.prepare(`SELECT 1 FROM docs WHERE coll = 'outlets' LIMIT 1`).first())) await save(db, OUTLETS.map((o) => ({ coll: 'outlets', id: o.id, d: o })), OUTLETS.map((o) => ['outlets', o.id, 0]));
    return enter(db, { id, name, role: 'master_trainer', outletId: null }, old ? 'Pemulihan Master Trainer' : 'Setup Master Trainer');
  },
};
const PRIVATE = {
  'GET me': ({ me }) => ({ me, areas: AREAS }),
  'POST logout': async ({ db, req }) => { await db.prepare('DELETE FROM logins WHERE token = ?').bind(await sha(cookieOf(req))).run(); return json({ ok: true }, 200, setCookie('', 0)); },
  'POST password': async ({ db, req, me, body }) => {
    const u = await user(db, me.id);
    await guard(db, req, u, async () => isKey(body.old) && same(await sha(u.salt + body.old), u.hash), 'Password lama salah.');
    await setPassword(db, me.id, body.key); return enter(db, me, 'Ganti password');
  },
  'GET sync': async ({ db, me, url }) => json(await sync(db, me, Math.max(0, parseInt(url.searchParams.get('since'), 10) || 0), url.searchParams.get('scope'), +url.searchParams.get('v') || 1, url.searchParams.get('p') === '1', url.searchParams.get('more'))),
  'POST write': async ({ db, me, body }) => ({ saved: await write(db, me, body.ops) }),
  'POST checkin': async ({ db, me, body }) => { const k = 'ci:' + me.id; await limit(db, k, 15); try { return await quiz.checkin(db, me, body); } catch (e) { if (e.status === 404) await hit(db, k); throw e; } },
  'POST quiz-start': () => { throw new Fail(400, 'Post-test sekarang dimulai bersama trainer. Tutup lalu buka lagi aplikasinya.'); }, // aplikasi versi lama
  'GET live': ({ db, me, url }) => { const sid = url.searchParams.get('sid'); need(isId(sid), 'Sesi tidak valid.'); return live.state(db, me, sid, url.searchParams.get('known')); },
  'GET live-report': ({ db, me, url }) => { const sid = url.searchParams.get('sid'); need(isId(sid), 'Sesi tidak valid.'); return live.report(db, me, sid); },
  'POST live-join': ({ db, me, body }) => { need(isId(body.sid), 'Sesi tidak valid.'); return live.join(db, me, body.sid); },
  'POST live-answer': ({ db, me, body }) => { need(isId(body.sid), 'Sesi tidak valid.'); return live.answer(db, me, body.sid, body); },
  'POST live-host': ({ db, me, body }) => { need(isId(body.sid), 'Sesi tidak valid.'); return live.host(db, me, body.sid, body); },
  'POST show': ({ db, me, body }) => { need(isId(body.sid) && (body.off || isId(body.mid)), 'Sesi tidak valid.'); return show.cast(db, me, body); },
  'GET show': ({ db, me, url }) => { const g = (k) => url.searchParams.get(k); need(isId(g('sid')), 'Sesi tidak valid.'); return show.follow(db, me, g('sid'), parseInt(g('n'), 10), g('have')); },
  'POST photo': ({ db, me, body }) => { need(isId(body.sid), 'Sesi tidak valid.'); return photo.add(db, me, body.sid, body.data); },
  'POST photo-remove': ({ db, me, body }) => { need(isId(body.sid) && isId(body.id), 'Foto tidak valid.'); return photo.remove(db, me, body.sid, body.id); },
  'POST profile-photo': ({ db, me, body }) => { need(isId(body.id), 'Profil tidak valid.'); return photo.profile(db, me, body.id, body.data); },
  'GET file': async ({ db, me, url }) => {
    const id = url.searchParams.get('id'), n = url.searchParams.get('n'), sid = url.searchParams.get('sid');
    if (me.role === 'staff') { need(isId(sid), 'Tidak ada akses.', 403); await show.canFile(db, me, sid, id); }
    if (n == null) { const f = await db.prepare('SELECT f.type, f.name, f.chunks, (SELECT COUNT(*) FROM chunks c WHERE c.file_id = f.id) have FROM files f WHERE f.id = ?').bind(id).first(); need(f && f.have === f.chunks, 'File tidak ditemukan.', 404); return f; }
    const c = await db.prepare('SELECT data FROM chunks WHERE file_id = ? AND n = ?').bind(id, +n).first(); need(c, 'File tidak ditemukan.', 404);
    return new Response(c.data, { headers: { 'content-type': 'text/plain', 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  },
};
const MASTER = {
  'POST soal': ({ env, body }) => generate(env.AI, body), // usulan soal dari isi materi; disimpan lewat write setelah tampil di layar
  'GET accounts': async ({ db }) => ({ owner: await ownerOf(db), accounts: (await db.prepare('SELECT id, role, name, hash IS NOT NULL active, code_exp codeExp, last_login lastLogin FROM users').all()).results }),
  // Kode aktivasi sekali pakai. reset=true juga mematikan password & login lama.
  'POST codes': async ({ db, me, body }) => {
    const ids = [...new Set(Array.isArray(body.ids) ? body.ids : [])]; need(ids.length && ids.length <= 400 && ids.every(isId), 'Pilih crew dulu.');
    const reset = body.reset === true; need(!reset || ids.length === 1, 'Reset hanya bisa satu akun sekali jalan.'); need(!reset || ids[0] !== me.id, 'Pakai tombol Password untuk akunmu sendiri.');
    const staff = await getDocs(db, ids.map((id) => ['staff', id])), exp = Date.now() + CODE_DAYS * DAY, out = [], rows = [];
    const known = new Map((await db.prepare('SELECT id, role, hash IS NOT NULL a FROM users WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all()).results.map((r) => [r.id, r]));
    for (const id of ids) {
      const k = known.get(id), s = staff.get('staff/' + id);
      need(!(k && k.role !== 'crew' && s && !s.deleted), `ID ${id} dipakai akun pengelola dan crew sekaligus, jadi kodenya tidak dibuat. Hapus salah satunya dulu.`, 409);
      if ((k && k.role !== 'crew') || (!s || s.deleted || s.d.active === false || id !== id.toUpperCase())) continue;
      if (k && k.a && !reset) continue;
      const code = pick(10), salt = token(8); rows.push([id, salt, await sha(salt + code)]); out.push({ id, code: code.slice(0, 5) + '-' + code.slice(5) });
    }
    need(out.length, 'Tidak ada akun yang perlu kode (sudah aktif atau crew nonaktif).');
    const q = [db.prepare(`INSERT INTO users (id, role, code_salt, code_hash, code_exp) SELECT json_extract(value, '$[0]'), 'crew', json_extract(value, '$[1]'), json_extract(value, '$[2]'), ?2 FROM json_each(?1) WHERE true
      ON CONFLICT (id) DO UPDATE SET code_salt = excluded.code_salt, code_hash = excluded.code_hash, code_exp = excluded.code_exp, fails = 0, locked_until = 0`).bind(JSON.stringify(rows), exp)];
    if (reset) q.push(db.prepare('UPDATE users SET hash = NULL, salt = NULL WHERE id = ?').bind(ids[0]), db.prepare('DELETE FROM logins WHERE user_id = ?').bind(ids[0]));
    await db.batch(q); await save(db, [audit(me, reset ? 'Reset akun' : 'Kode aktivasi dibuat', ids.length === 1 ? ids[0] : out.length + ' akun', '')]);
    return { codes: out, days: CODE_DAYS };
  },
  // Akun pengelola: name = buat baru, id = kode baru untuk yang sudah ada (password & login lamanya mati)
  'POST manager': async ({ db, me, body }) => {
    let id = body.id, name = String(body.name || '').trim(); const old = id && isId(id) ? await user(db, id) : null;
    if (id) { need(old && old.role === 'manager', 'Akun tidak ditemukan.', 404); name = old.name; }
    else {
      need(name.length >= 2 && name.length <= 100, 'Nama wajib diisi.');
      const used = new Set((await db.prepare(`SELECT id FROM users WHERE id LIKE 'PGL-%' UNION SELECT upper(id) FROM docs WHERE coll = 'staff' AND upper(id) LIKE 'PGL-%'`).all()).results.map((r) => r.id));
      need((await db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'manager'`).first()).n < 20, 'Akun pengelola maksimal 20. Cabut yang tidak dipakai dulu.');
      let n = 1; while (used.has('PGL-' + String(n).padStart(2, '0'))) n++; id = 'PGL-' + String(n).padStart(2, '0');
    }
    const code = pick(10), salt = token(8);
    await db.batch([db.prepare(`INSERT INTO users (id, role, name, code_salt, code_hash, code_exp) VALUES (?, 'manager', ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET code_salt = excluded.code_salt, code_hash = excluded.code_hash, code_exp = excluded.code_exp, hash = NULL, salt = NULL, fails = 0, locked_until = 0`).bind(id, name, salt, await sha(salt + code), Date.now() + CODE_DAYS * DAY),
      db.prepare('DELETE FROM logins WHERE user_id = ?').bind(id)]);
    await save(db, [audit(me, old ? 'Reset akun pengelola' : 'Akun pengelola dibuat', id, name)]);
    return { codes: [{ id, name, code: code.slice(0, 5) + '-' + code.slice(5) }], days: CODE_DAYS };
  },
  'POST manager-remove': async ({ db, me, body }) => {
    const r = await db.prepare(`DELETE FROM users WHERE id = ? AND role = 'manager'`).bind(String(body.id)).run(); need(r.meta.changes, 'Akun tidak ditemukan.', 404);
    await db.prepare('DELETE FROM logins WHERE user_id = ?').bind(String(body.id)).run(); await save(db, [audit(me, 'Akun pengelola dicabut', body.id, '')]);
    return { ok: true };
  },
  'POST master-remove': async ({ db, me, body }) => {
    need(body.id !== me.id, 'Kamu tidak bisa mencabut akunmu sendiri.');
    const r = await db.prepare(`DELETE FROM users WHERE id = ? AND role = 'master'`).bind(String(body.id)).run(); need(r.meta.changes, 'Akun tidak ditemukan.', 404);
    await db.prepare('DELETE FROM logins WHERE user_id = ?').bind(String(body.id)).run(); await save(db, [audit(me, 'Master Trainer dicabut', body.id, '')]);
    return { ok: true };
  },
  'POST file-new': async ({ db, body }) => {
    need(TYPES.includes(body.type), 'Jenis file tidak didukung.'); need(body.size > 0 && body.size <= MAX_FILE, 'File maksimal 20 MB.');
    const chunks = Math.ceil((Math.ceil(body.size / 3) * 4) / CHUNK), id = 'F-' + token(12);
    await db.prepare('INSERT INTO files (id, name, type, size, chunks) VALUES (?, ?, ?, ?, ?)').bind(id, String(body.name || '').slice(0, 200), body.type, body.size, chunks).run();
    return { id, chunks, chunk: CHUNK };
  },
  'PUT file': async ({ db, req, url }) => {
    const id = url.searchParams.get('id'), n = +url.searchParams.get('n'), f = await db.prepare('SELECT chunks FROM files WHERE id = ?').bind(id).first();
    need(f && Number.isInteger(n) && n >= 0 && n < f.chunks, 'File tidak ditemukan.', 404);
    const data = await req.text(); need(data.length > 0 && data.length <= CHUNK, 'Potongan file tidak valid.');
    await db.prepare('INSERT INTO chunks (file_id, n, data) VALUES (?, ?, ?) ON CONFLICT (file_id, n) DO UPDATE SET data = excluded.data').bind(id, n, data).run();
    return { ok: true };
  },
};

const OWNER = ['POST manager', 'POST manager-remove', 'POST master-remove'];

export default {
  // sekali sehari (jadwalnya di wrangler.jsonc)
  async scheduled(event, env) { await init(env.DB); await photo.tidy(env.DB); },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const route = req.method + ' ' + url.pathname.slice(5), db = env.DB;
    try {
      need(+(req.headers.get('content-length') || 0) <= 1.5e6, 'Kiriman terlalu besar.', 413);
      if (req.method !== 'GET') need(req.headers.get('origin') === url.origin, 'Permintaan ditolak.', 403);
      const fn = PUBLIC[route] || PRIVATE[route] || MASTER[route]; need(fn, 'Alamat tidak ditemukan.', 404);
      await init(db);
      const ctx = { db, env, req, url, me: null, body: {} };
      if (!PUBLIC[route]) { ctx.me = await whoami(db, req); need(ctx.me, 'Silakan login lagi.', 401); }
      if (MASTER[route]) need(ctx.me.role === 'master_trainer', 'Hanya Master Trainer.', 403);
      if (OWNER.includes(route)) need(!ctx.me.manager, 'Hanya Master Trainer utama yang bisa mengatur akun pengelola.', 403);
      if (req.method === 'POST') { ctx.body = await req.json().catch(() => null); need(ctx.body && typeof ctx.body === 'object', 'Permintaan tidak valid.'); }
      const r = await fn(ctx);
      return r instanceof Response ? r : json(r);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(route, e && e.stack);
      return json({ error: 'Server sedang bermasalah. Coba lagi sebentar.' }, 500);
    }
  },
};
