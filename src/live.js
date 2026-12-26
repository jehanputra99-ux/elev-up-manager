// Post-test serempak: Store Trainer memandu, crew menjawab soal yang sama bersamaan.
// Ronde, waktu, kunci jawaban, poin, dan nilai semuanya diputuskan di sini. HP hanya menampilkan.
import { need, Fail, today } from './util.js';
import { getDocs, save, audit } from './db.js';
import { build } from './quiz.js';

const LIMIT = 30000, LEAD = 4000, GRACE = 1200; // waktu menjawab, aba-aba sebelum soal terbuka, toleransi sinyal (milidetik)
const PASS = 70, L = ['A', 'B', 'C', 'D', 'E'];
const current = (db, sid) => db.prepare('SELECT * FROM live WHERE sid = ? ORDER BY round DESC LIMIT 1').bind(sid).first();
const phaseOf = (g, now) => (!g || g.done === 2 ? 'none' : g.done ? 'done' : g.qi < 0 ? 'lobby' : g.closed || now > g.t0 + LIMIT + GRACE ? 'reveal' : 'q');
const openQ = (x) => ({ pertanyaan: x.pertanyaan, tipe: x.tipe, opts: x.opts });
const standings = async (db, sid, round) => (await db.prepare(`SELECT p.staff_id id, p.name, COALESCE(SUM(a.pts), 0) pts, COALESCE(SUM(a.ok), 0) ok, COUNT(a.qi) n, COALESCE(SUM(a.ms), 0) ms
  FROM live_players p LEFT JOIN live_ans a ON a.sid = p.sid AND a.round = p.round AND a.staff_id = p.staff_id WHERE p.sid = ? AND p.round = ? GROUP BY p.staff_id ORDER BY pts DESC, ms, p.name`).bind(sid, round).all()).results;
const top = (rows, n) => rows.slice(0, n).map((r) => ({ name: r.name, pts: r.pts, ok: r.ok }));

const session = async (db, sid) => { const s = (await getDocs(db, [['sessions', sid]])).get('sessions/' + sid); need(s && !s.deleted, 'Sesi tidak ditemukan.', 404); return s; };
const hostSession = async (db, me, sid) => {
  need(me.role === 'store_trainer', 'Post-test hanya bisa dijalankan Store Trainer.', 403);
  const s = await session(db, sid); need(s.d.outletId === me.outletId, 'Sesi ini bukan milik outletmu.', 403);
  return s;
};
const player = async (db, me, sid) => {
  need(me.role === 'staff', 'Post-test dikerjakan oleh crew.', 403);
  const id = sid + '__' + me.id, m = await getDocs(db, [['sessions', sid], ['att', id]]), s = m.get('sessions/' + sid), a = m.get('att/' + id);
  need(s && !s.deleted, 'Sesi tidak ditemukan.', 404); need(a && !a.deleted && a.d.status === 'Hadir', 'Absen dulu sebelum post-test.', 403);
  return { s, a };
};
const counts = async (db, g) => db.prepare(`SELECT (SELECT COUNT(*) FROM live_players WHERE sid = ?1 AND round = ?2) players, (SELECT COUNT(*) FROM live_ans WHERE sid = ?1 AND round = ?2 AND qi = ?3) answered`).bind(g.sid, g.round, g.qi).first();
const base = (g, now, title) => {
  const phase = phaseOf(g, now), r = { phase, title, round: g ? g.round : 0 };
  if (phase !== 'q' && phase !== 'reveal') return r;
  const qs = JSON.parse(g.qs), x = qs[g.qi]; Object.assign(r, { qi: g.qi, total: qs.length, q: openQ(x) });
  if (phase === 'q') Object.assign(r, { wait: Math.max(0, g.t0 - now), left: Math.max(0, g.t0 + LIMIT - now), limit: LIMIT }); else Object.assign(r, { key: x.key.split(','), why: x.why || '' });
  return r;
};

// ---- keadaan permainan, ditanyakan berkala oleh setiap HP
// known: pembahasan yang sudah tampil di HP ("ronde:soal"). Isinya tidak berubah lagi, jadi peringkat tidak dihitung ulang.
export const state = async (db, me, sid, known) => {
  const now = Date.now();
  if (me.role === 'staff') {
    const { s, a } = await player(db, me, sid);
    if (a.d.score != null) { // sudah dinilai: tampilkan hasil dari ronde yang ia ikuti
      const z = a.d.quiz, rows = z ? (await standings(db, sid, z.round)).filter((r) => r.n) : [];
      return { phase: 'done', title: s.d.title, score: a.d.score, quiz: z || null, top: top(rows, 3) };
    }
    const g = await current(db, sid);
    if (known && phaseOf(g, now) === 'reveal' && known === g.round + ':' + g.qi) return { phase: 'reveal', same: true };
    const r = base(g, now, s.d.title);
    if (r.phase === 'none') return r;
    if (r.phase === 'done') return { phase: 'none', title: s.d.title, missed: true };
    const mine = await db.prepare('SELECT p.staff_id, a.ans, a.ok, a.pts FROM live_players p LEFT JOIN live_ans a ON a.sid = p.sid AND a.round = p.round AND a.staff_id = p.staff_id AND a.qi = ? WHERE p.sid = ? AND p.round = ? AND p.staff_id = ?').bind(g.qi, sid, g.round, me.id).first();
    if (r.phase === 'lobby') return { ...r, joined: !!mine, players: (await counts(db, g)).players };
    if (!mine) return { phase: 'late', title: s.d.title };
    r.ans = mine.ans ? mine.ans.split(',') : null;
    if (r.phase === 'reveal') { const rows = await standings(db, sid, g.round), i = rows.findIndex((x) => x.id === me.id); Object.assign(r, { ok: !!mine.ok, got: mine.pts || 0, pts: rows[i].pts, rank: i + 1, of: rows.length, top: top(rows, 3) }); }
    return r;
  }
  const s = await hostSession(db, me, sid), g = await current(db, sid), r = base(g, now, s.d.title);
  if (r.phase === 'none') return r;
  if (r.phase === 'lobby') return { ...r, total: JSON.parse(g.qs).length, names: (await db.prepare('SELECT name FROM live_players WHERE sid = ? AND round = ? ORDER BY at').bind(sid, g.round).all()).results.map((x) => x.name) };
  if (r.phase === 'done') { const rows = (await standings(db, sid, g.round)).filter((x) => x.n); return { ...r, top: top(rows, 3), of: rows.length }; }
  Object.assign(r, await counts(db, g));
  if (r.phase === 'reveal') {
    const n = r.q.opts.map(() => 0); (await db.prepare('SELECT ans FROM live_ans WHERE sid = ? AND round = ? AND qi = ?').bind(sid, g.round, g.qi).all()).results.forEach((x) => x.ans.split(',').forEach((k) => { n[L.indexOf(k)]++; }));
    Object.assign(r, { picks: n, top: top(await standings(db, sid, g.round), 3) });
  }
  return r;
};

// ---- crew
export const join = async (db, me, sid) => {
  const { s, a } = await player(db, me, sid); need(a.d.score == null, `Post-test sudah dikerjakan (skor ${a.d.score}).`); need(s.d.status !== 'Terverifikasi', 'Training sudah selesai, post-test ditutup.');
  await db.prepare(`INSERT INTO live_players (sid, round, staff_id, name, at) SELECT sid, round, ?2, ?3, ?4 FROM live g WHERE sid = ?1 AND done = 0 AND qi < 0 AND round = (SELECT MAX(round) FROM live WHERE sid = ?1) ON CONFLICT DO NOTHING`).bind(sid, me.id, me.name, Date.now()).run();
  return state(db, me, sid);
};
export const answer = async (db, me, sid, b) => {
  const now = Date.now(); need(me.role === 'staff', 'Post-test dikerjakan oleh crew.', 403);
  const g = await current(db, sid), late = 'Waktunya sudah habis.';
  need(g && phaseOf(g, now) === 'q' && g.round === b.round && g.qi === b.qi, late, 409); need(now >= g.t0 - 300, 'Soal belum dibuka.', 409);
  const x = JSON.parse(g.qs)[g.qi], ans = Array.isArray(b.ans) ? [...new Set(b.ans.map(String))].sort() : [];
  need(ans.length && ans.every((k) => L.indexOf(k) >= 0 && L.indexOf(k) < x.opts.length) && (x.tipe === 'MULTI' || ans.length === 1), 'Pilih jawaban dulu.');
  const ms = Math.min(LIMIT, Math.max(0, now - g.t0)), ok = ans.join(',') === x.key, pts = ok ? Math.round(1000 - 500 * (ms / LIMIT)) : 0;
  await db.batch([
    db.prepare(`INSERT INTO live_ans (sid, round, qi, staff_id, ans, ok, pts, ms) SELECT g.sid, g.round, g.qi, p.staff_id, ?5, ?6, ?7, ?8 FROM live g JOIN live_players p ON p.sid = g.sid AND p.round = g.round AND p.staff_id = ?4
      WHERE g.sid = ?1 AND g.round = ?2 AND g.qi = ?3 AND g.closed IS NULL AND g.done = 0 ON CONFLICT DO NOTHING`).bind(sid, g.round, g.qi, me.id, ans.join(','), ok ? 1 : 0, pts, ms),
    // semua sudah menjawab: soal langsung ditutup, tidak perlu menunggu waktu habis
    db.prepare(`UPDATE live SET closed = ?4 WHERE sid = ?1 AND round = ?2 AND qi = ?3 AND closed IS NULL AND (SELECT COUNT(*) FROM live_ans WHERE sid = ?1 AND round = ?2 AND qi = ?3) >= (SELECT COUNT(*) FROM live_players WHERE sid = ?1 AND round = ?2)`).bind(sid, g.round, g.qi, now)]);
  const saved = await db.prepare('SELECT ans FROM live_ans WHERE sid = ? AND round = ? AND qi = ? AND staff_id = ?').bind(sid, g.round, g.qi, me.id).first(); need(saved, late, 409);
  return { ans: saved.ans.split(',') };
};

// ---- Store Trainer. `round` & `qi` ikut dikirim supaya tombol yang tertekan dua kali tidak melompati soal.
const finish = async (db, me, sid, g) => {
  const qs = JSON.parse(g.qs), max = qs.reduce((t, x) => t + x.bobot, 0), rows = (await standings(db, sid, g.round)).filter((r) => r.n), got = {};
  (await db.prepare('SELECT staff_id, qi FROM live_ans WHERE sid = ? AND round = ? AND ok = 1').bind(sid, g.round).all()).results.forEach((r) => { got[r.staff_id] = (got[r.staff_id] || 0) + qs[r.qi].bobot; });
  for (let i = 0; ; i++) {
    const m = await getDocs(db, [['sessions', sid], ...rows.map((r) => ['att', sid + '__' + r.id])]), s = m.get('sessions/' + sid);
    need(s && !s.deleted && s.d.status !== 'Terverifikasi', 'Training sudah selesai, nilainya tidak bisa diubah.');
    const w = [], c = [['sessions', sid, s.seq]], sc = [];
    rows.forEach((r, k) => {
      const id = sid + '__' + r.id, a = m.get('att/' + id); if (!a || a.deleted || a.d.status !== 'Hadir' || a.d.score != null) return;
      const score = Math.round(((got[r.id] || 0) / max) * 100); sc.push(score); c.push(['att', id, a.seq]);
      w.push({ coll: 'att', id, outlet: s.d.outletId, staff: r.id, ref: sid, d: { ...a.d, score, quiz: { round: g.round, rank: k + 1, of: rows.length, pts: r.pts, ok: r.ok, total: qs.length }, _ts: Date.now() } });
    });
    if (!w.length) break;
    try { await save(db, [...w, audit(me, 'Post-test selesai', sid, `${sc.length} crew, rata-rata ${Math.round(sc.reduce((t, x) => t + x, 0) / sc.length)}`)], c); break; } catch (e) { if (!(e instanceof Fail) || e.status !== 409 || i >= 3) throw e; }
  }
  await db.prepare('UPDATE live SET done = 1 WHERE sid = ? AND round = ? AND done = 0').bind(sid, g.round).run();
};
export const host = async (db, me, sid, b) => {
  const s = await hostSession(db, me, sid), now = Date.now(); let g = await current(db, sid);
  need(s.d.status !== 'Terverifikasi', 'Training sudah selesai, post-test ditutup.');
  if (b.act === 'open') {
    need(s.d.date <= today(), 'Post-test baru bisa dibuka di hari sesi.');
    if (g && g.done === 1) need(await db.prepare(`SELECT 1 FROM docs INDEXED BY docs_ref WHERE coll = 'att' AND ref = ? AND deleted = 0 AND json_extract(data, '$.status') = 'Hadir' AND json_extract(data, '$.score') IS NULL LIMIT 1`).bind(sid).first(), 'Semua crew yang hadir sudah punya nilai.');
    const qs = !g || g.done ? await build(db, s.d) : null;
    // Trainer diberi tahu dulu sebelum soalnya terkunci. Belum ada yang disimpan di langkah ini.
    if (qs && qs.thin && b.check) return { phase: 'thin', title: s.d.title, own: qs.own, total: qs.length };
    if (qs) await db.prepare('INSERT INTO live (sid, round, qs, host, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(sid, g ? g.round + 1 : 1, JSON.stringify(qs), me.id, now).run();
    return state(db, me, sid);
  }
  need(g && !g.done && g.round === b.round && g.qi === b.qi, 'Layar ini sudah tidak terbaru. Coba lagi.', 409);
  const p = phaseOf(g, now), go = (sql, ...a) => db.prepare(`UPDATE live SET ${sql} WHERE sid = ? AND round = ? AND qi = ? AND done = 0`).bind(...a, sid, g.round, g.qi).run();
  if (b.act === 'cancel') await go('done = 2');
  else if (b.act === 'start') { need(p === 'lobby', 'Post-test sudah berjalan.'); need((await counts(db, g)).players, 'Belum ada crew yang masuk.'); await go('qi = 0, t0 = ?', now + LEAD); }
  else if (b.act === 'close') { if (p === 'q') await go('closed = COALESCE(closed, ?)', now); }
  else if (b.act === 'next') { need(p === 'reveal', 'Soal ini belum ditutup.'); if (g.qi + 1 < JSON.parse(g.qs).length) await go('qi = qi + 1, closed = NULL, t0 = ?', now + LEAD); else await finish(db, me, sid, g); }
  else throw new Fail(400, 'Permintaan tidak valid.');
  return state(db, me, sid);
};

// ---- hasil per soal, untuk Master Trainer dan Store Trainer outletnya
export const report = async (db, me, sid) => {
  need(me.role !== 'staff', 'Tidak ada akses.', 403); const s = await session(db, sid); need(me.role === 'master_trainer' || s.d.outletId === me.outletId, 'Tidak ada akses.', 403);
  const [g, a, c] = (await db.batch([db.prepare('SELECT round, qs FROM live WHERE sid = ? AND done = 1 ORDER BY round').bind(sid), db.prepare('SELECT round, qi, COUNT(*) n, SUM(ok) ok FROM live_ans WHERE sid = ? GROUP BY round, qi').bind(sid),
    db.prepare('SELECT round, COUNT(DISTINCT staff_id) n FROM live_ans WHERE sid = ? GROUP BY round').bind(sid)])).map((x) => x.results);
  return { pass: PASS, rounds: g.map((x) => ({ round: x.round, questions: JSON.parse(x.qs).map((q, i) => { const t = a.find((y) => y.round === x.round && y.qi === i); return { pertanyaan: q.pertanyaan, jawaban: q.key.split(',').map((k) => q.opts[L.indexOf(k)]), n: (c.find((y) => y.round === x.round) || { n: 0 }).n, blank: (c.find((y) => y.round === x.round) || { n: 0 }).n - (t ? t.n : 0), ok: t ? t.ok : 0 }; }) })) };
};
