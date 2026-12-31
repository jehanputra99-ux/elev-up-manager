// Tes server: hak akses, keamanan, konflik. Jalankan: npm test
import { absenState } from '../src/util.js';
import { generate } from '../src/soal.js';
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'eu-')), port = 8790, base = `http://localhost:${port}`, KEY = 'kode-setup-untuk-tes';
const srv = spawn('npx', ['wrangler', 'dev', '--port', port, '--local', '--persist-to', dir, '--var', 'SETUP_KEY:' + KEY], { detached: true, stdio: 'ignore' });
const stop = () => { try { process.kill(-srv.pid); } catch {} rmSync(dir, { recursive: true, force: true }); };
let ok = 0, bad = 0; const T = (n, c, i) => { if (c) ok++; else { bad++; console.log('GAGAL', n, i === undefined ? '' : JSON.stringify(i).slice(0, 300)); } };
const hexOf = (s) => Buffer.from(await0(s)).toString('hex'); function await0(s) { return s.padEnd(32, '.').slice(0, 32); }
class C { async call(path, body, o = {}) { const r = await fetch(base + '/api/' + path, { method: o.method || (body === undefined ? 'GET' : 'POST'), headers: { ...(o.noOrigin ? {} : { origin: o.origin || base }), ...(this.ck ? { cookie: this.ck } : {}) }, body: body === undefined ? undefined : o.raw ? body : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc) this.ck = sc.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, sc }; }
  put(...ops) { return this.call('write', { ops: ops.map(([coll, data, base, x]) => ({ coll, id: data.id, data, base: base ?? 0, ...x })) }); }
  async all(since = 0, scope = '') { const { j } = await this.call(`sync?since=${since}&scope=${encodeURIComponent(scope)}`); const m = {}; j.docs.forEach((d) => { (m[d.c] = m[d.c] || {})[d.i] = { ...d.d, _s: d.s }; }); return { ...j, m }; } }
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/api/status')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const M = new C(), anon = new C(), day = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), A = 'OUT-KRANGGAN', B = 'OUT-BUAH_BATU';
  T('setup kode salah', (await M.call('setup', { id: 'MT-01', name: 'Bos', key: hexOf('m'), code: 'x' })).s === 401);
  const su = await M.call('setup', { id: 'mt-01', name: 'Bos', key: hexOf('m'), code: KEY }); T('setup', su.s === 200 && su.j.me.role === 'master_trainer', su);
  T('cookie aman', /HttpOnly/.test(su.sc) && /Secure/.test(su.sc) && /SameSite=Strict/.test(su.sc));
  T('tanpa login ditolak', (await anon.call('sync')).s === 401 && (await anon.call('write', { ops: [] })).s === 401 && (await anon.call('accounts')).s === 401);
  T('asal situs lain ditolak', (await M.call('write', { ops: [] }, { origin: 'https://jahat.id' })).s === 403 && (await M.call('write', { ops: [] }, { noOrigin: true })).s === 403);
  T('outlet awal terisi', Object.keys((await M.all()).m.outlets).length === 31);
  const crew = (id, name, o) => ['staff', { id, name, outletId: o, workType: 'Barista', belt: 'Putih', email: id + '@x.id', active: true }];
  const r1 = await M.put(crew('BK-9001', 'Budi', A), crew('BK-9002', 'Sari', A), crew('BK-9003', 'Tono', A), crew('BK-9004', 'Dewi', B)); T('tambah crew', r1.s === 200, r1);
  // syarat Store Trainer: sabuk Hitam dan semua skill. sah() membuat orangnya memenuhi syarat, bersih() menghapus daftar skill lagi
  const BH = { id: 'BELT-Hitam', kind: 'belt', name: 'Hitam', span: '', goal: '', skills: [{ id: 'S21', name: 'Satu', need: '' }, { id: 'S22', name: 'Dua', need: '' }], published: false };
  const jobs = async () => (await M.call('sync?since=0&scope=&v=3')).j.docs.filter((x) => x.c === 'jobs'), hitam = async (d) => { const c = (await jobs()).find((x) => x.i === BH.id); return M.call('write', { ops: [{ coll: 'jobs', id: BH.id, data: d, ...(c ? { base: c.s } : {}) }] }); };
  const sah = async (...l) => { await hitam(BH); const m = (await M.all()).m, k = Object.fromEntries((await jobs()).flatMap((j) => j.d.skills || []).map((x) => [x.id, day])); const r = await M.put(...l.map((id) => ['staff', { ...m.staff[id], _s: undefined, belt: 'Hitam', skills: k }, m.staff[id]._s])); if (r.s !== 200) throw new Error('sah: ' + JSON.stringify(r)); }, bersih = () => hitam({ deleted: true });
  { const o = (await M.all()).m.outlets[A], pick = (x) => M.put(['outlets', { ...o, _s: undefined, storeTrainerIds: ['BK-9001'], ...x }, o._s]), st = async (x) => { const s = (await M.all()).m.staff['BK-9001']; return M.put(['staff', { ...s, _s: undefined, ...x }, s._s]); };
    T('Store Trainer: ditolak kalau daftar skill belum ada', (await pick()).s === 400); await hitam(BH);
    T('Store Trainer: sabuk Putih ditolak', (await pick()).s === 400 && (await pick({ storeTrainerIds: undefined, storeTrainerId: 'BK-9001' })).s === 400);
    await st({ belt: 'Hitam', skills: { S21: day } }); const r = await pick(); T('Store Trainer: skill kurang satu ditolak', r.s === 400 && /1 dari 2/.test(JSON.stringify(r.j)), r);
    await st({ belt: 'Merah', skills: { S21: day, S22: day } }); T('Store Trainer: semua skill tapi belum Hitam ditolak', (await pick()).s === 400); }
  await sah('BK-9001', 'BK-9004');
  { const os = (await M.all()).m.outlets; T('atur Store Trainer', (await M.put(['outlets', { ...os[A], storeTrainerIds: ['BK-9001'] }, os[A]._s], ['outlets', { ...os[B], storeTrainerIds: ['BK-9004'] }, os[B]._s])).s === 200); }
  { const m = (await M.all()).m, p = m.staff['BK-9001']; await M.put(['staff', { ...p, _s: undefined, belt: 'Merah' }, p._s]); const o = m.outlets[A]; T('Store Trainer lama tetap bertugas walau belum memenuhi syarat', (await M.put(['outlets', { ...o, _s: undefined, active: true }, o._s])).s === 200);
    const b = (await M.all()).m.outlets[B]; T('Store Trainer lama bisa ikut penggabungan outlet', (await M.put(['outlets', { ...b, _s: undefined, storeTrainerIds: ['BK-9004', 'BK-9001'] }, b._s])).s === 200); const c = (await M.all()).m.outlets[B]; await M.put(['outlets', { ...c, _s: undefined, storeTrainerIds: ['BK-9004'] }, c._s]); await bersih(); }
  T('crew tanpa outlet sah ditolak', (await M.put(crew('BK-9', 'Zed', 'OUT-X'))).s === 400);
  T('ID Master Trainer tidak bisa dipakai crew', (await M.put(crew('MT-01', 'Bentrok', A))).s === 400 && (await M.put(crew('mt-01', 'Bentrok', A))).s === 400 && !(await M.all()).m.staff['MT-01']);
  T('tidak bisa menambah / membuat kode Master Trainer', (await M.call('master-add', { id: 'MT-9', name: 'xx' })).s === 404 && (await M.call('codes', { ids: ['MT-01'] })).s === 400);
  const codes = Object.fromEntries((await M.call('codes', { ids: ['BK-9001', 'BK-9002', 'BK-9003', 'BK-9004'] })).j.codes.map((c) => [c.id, c.code]));
  const inn = async (id) => { const c = new C(); const r = await c.call('activate', { id, code: codes[id].toLowerCase(), key: hexOf(id) }); T('aktivasi ' + id, r.s === 200, r); c.role = r.j.me?.role; return c; };
  T('kode salah', (await new C().call('activate', { id: 'BK-9002', code: 'AAAAA-AAAAA', key: hexOf('z') })).s === 401);
  const ST = await inn('BK-9001'), S = await inn('BK-9002'), S2 = await inn('BK-9003'), STB = await inn('BK-9004');
  T('peran', ST.role === 'store_trainer' && S.role === 'staff' && STB.role === 'store_trainer', [ST.role, S.role, STB.role]);
  T('kode sekali pakai', (await new C().call('activate', { id: 'BK-9002', code: codes['BK-9002'], key: hexOf('z') })).s === 401);
  const ses = (id, o, x) => ['sessions', { id, title: 'Sesi ' + id, category: 'Mandatory', outletId: o, batch: 'Batch 1', date: day, durationHours: 2, trainerName: 'Budi', trainerLevel: 'Store', code: 'BK-' + id, status: 'Terjadwal', proof: 'Kode Sesi', expected: ['BK-9001', 'BK-9002'], ...x }];
  // Store Trainer
  T('hanya Master Trainer yang menjadwalkan', (await ST.put(ses('S1', A))).s === 403 && !(await M.all()).m.sessions && (await M.put(ses('S1', A))).s === 200);
  let m = await M.all(); const s1 = m.m.sessions.S1; T('trainer menerima jadwalnya, area dari server', s1.areaId === 'JBR 1' && (await ST.all()).m.sessions.S1.title === 'Sesi S1', s1);
  await M.put(ses('SB', B, { expected: ['BK-9004'] }));
  { const c = (await M.all()).m.sessions.S1, bad = (await M.put(['sessions', { ...c, startTime: '25:00' }, c._s])).s, ok = (await M.put(['sessions', { ...c, startTime: '09:30' }, c._s])).s, t = (await ST.all()).m.sessions.S1;
    T('jam mulai diperiksa server', bad === 400 && ok === 200 && t.startTime === '09:30', { bad, ok });
    const r = await ST.put(['sessions', { ...t, startTime: '10:00', materiId: null }, t._s]); T('trainer tidak bisa mengubah jam', r.s === 200 && (await M.all()).m.sessions.S1.startTime === '09:30', r);
    const z = (await M.all()).m.sessions.S1; await M.put(['sessions', { ...z, startTime: null }, z._s]); } // tes berikutnya tidak bergantung pada jam
  T('trainer tidak bisa ubah sesi outlet lain', (await ST.put(['sessions', { ...ses('SB', B)[1], outletId: A }, (await M.all()).m.sessions.SB._s])).s === 403);
  T('trainer tidak bisa ubah crew/outlet/materi/soal', (await Promise.all([ST.put(crew('BK-9001', 'X', A)), ST.put(['outlets', { id: A, name: 'x', areaId: 'JBR 1' }]), ST.put(['materi', { id: 'M', title: 'x' }]), ST.put(['quiz', { id: 'Q' }])])).every((r) => r.s === 403 || r.s === 409));
  T('trainer tidak bisa kelola akun', (await ST.call('accounts')).s === 403 && (await ST.call('codes', { ids: ['BK-9002'], reset: true })).s === 403 && (await ST.call('master-remove', { id: 'MT-01' })).s === 403);
  T('tautan notifikasi diperiksa', (await ST.put(['inbox', { id: 'I2', to: 'role:master_trainer', subject: 'x', ts: 'x', link: 'sessions/S1' }])).s === 200 && (await ST.put(['inbox', { id: 'I3', to: 'role:master_trainer', subject: 'x', ts: 'x', link: 'https://jahat.id' }])).s === 400);
  T('trainer tidak bisa kirim pesan ke outlet lain', (await ST.put(['inbox', { id: 'I1', to: 'outlet:' + B, subject: 'x', ts: 'x' }])).s === 403);
  const v = await ST.all(), txt = JSON.stringify(v.docs); T('trainer hanya melihat outletnya', !v.m.sessions.SB && !v.m.staff['BK-9004'] && !/BK-9004@x/.test(txt) && v.m.belts['BK-9004'].name === 'Dewi' && !v.m.belts['BK-9004'].email && !v.m.quiz);
  T('trainer lain tidak melihat S1', !(await STB.all()).m.sessions.S1);
  // crew
  const sv = await S.all(); T('crew melihat sesinya tanpa kode', sv.m.sessions.S1 && !('code' in sv.m.sessions.S1) && Object.keys(sv.m.staff).join() === 'BK-9002' && !sv.m.audit && !sv.m.tna, sv.m);
  T('crew bukan peserta tidak melihat sesi', !(await S2.all()).m.sessions);
  T('crew tidak bisa menulis', (await S.put(['att', { id: 'S1__BK-9002', sid: 'S1', staffId: 'BK-9002', status: 'Hadir', score: 100 }])).s === 403);
  const selfie = '/9j/' + 'B'.repeat(400);
  T('check-in kode salah / bukan peserta', (await S.call('checkin', { code: 'BK-NGASAL' })).s === 404 && (await S2.call('checkin', { code: 'BK-S1', photo: selfie })).s === 404);
  T('post-test sebelum check-in ditolak', (await S.call('live?sid=S1')).s === 403 && (await S.call('live-join', { sid: 'S1' })).s === 403);
  await M.put(['quiz', { id: 'Q1', kategori: 'Mandatory', topik: 'x', level: 'Dasar', tipe: 'PG', pertanyaan: 'Satu?', opsiA: 'a', opsiB: 'b', jawaban: 'B', bobot: 1, aktif: true }], ['quiz', { id: 'Q2', kategori: 'Mandatory', topik: 'x', level: 'Dasar', tipe: 'MULTI', pertanyaan: 'Dua?', opsiA: 'a', opsiB: 'b', opsiC: 'c', jawaban: 'C,A', bobot: 3, aktif: true }]);
  { const c = await S.call('checkin', { code: 'BK-S1', step: 'cek' }); T('cek kode belum mencatat hadir', c.j.photo === true && !(await M.all()).m.att, c); }
  T('absen tanpa selfie / selfie tidak sah ditolak', (await S.call('checkin', { code: 'BK-S1' })).s === 400 && (await S.call('checkin', { code: 'BK-S1', photo: 'x'.repeat(400) })).s === 400 && (await S.call('checkin', { code: 'BK-S1', photo: '/9j/' + 'B'.repeat(150000) })).s === 400 && !(await M.all()).m.att);
  T('check-in', (await S.call('checkin', { code: 'bk-s1', photo: selfie })).s === 200); { const seq = (await M.all()).seq, ag = await S.call('checkin', { code: 'BK-S1', photo: selfie }); T('scan ulang tidak mencatat dobel', ag.s === 200 && ag.j.again && ag.j.sid === 'S1' && ag.j.score === null && (await M.all()).seq === seq, ag); }
  // post-test serempak
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), H = (c, sid, act, g) => c.call('live-host', { sid, act, round: g?.round, qi: g?.qi ?? -1 }), G = (c, sid) => c.call('live?sid=' + sid);
  const ANS = { 'Satu?': ['B'], 'Dua?': ['C', 'A'] }, sendA = (c, sid, g, ans) => c.call('live-answer', { sid, round: g.round, qi: g.qi, ans });
  T('hanya Store Trainer outletnya yang bisa memandu', (await Promise.all([M, S, STB].map((c) => H(c, 'S1', 'open')))).every((r) => r.s === 403) && (await G(M, 'S1')).s === 403 && (await G(STB, 'S1')).s === 403);
  T('belum dibuka', (await G(S, 'S1')).j.phase === 'none' && (await S.call('quiz-start', { sid: 'S1' })).s === 400);
  let h = (await H(ST, 'S1', 'open')).j; T('ruang tunggu', h.phase === 'lobby' && h.total === 2 && !h.names.length, h); T('mulai tanpa crew ditolak', (await H(ST, 'S1', 'start', h)).s === 400);
  T('crew masuk, bukan peserta ditolak', (await S.call('live-join', { sid: 'S1' })).j.joined && (await S2.call('live-join', { sid: 'S1' })).s === 403 && (await ST.call('live-join', { sid: 'S1' })).s === 403);
  h = (await H(ST, 'S1', 'start', h)).j; T('soal pertama', h.phase === 'q' && h.wait > 2000 && h.players === 1, h); T('jawab sebelum soal terbuka ditolak', (await sendA(S, 'S1', h, ['A'])).s === 409);
  T('tombol tertekan dua kali diabaikan', (await H(ST, 'S1', 'start', { round: 1, qi: -1 })).s === 409 && (await H(ST, 'S1', 'next', h)).s === 400);
  T('kunci tidak bocor sebelum ditutup', !/"(key|why|jawaban|bobot|pts|picks|ok)"/.test(JSON.stringify([(await G(S, 'S1')).j, h])));
  for (let i = 0; i < 2; i++) {
    await nap(4100); T('jawaban tidak sah ditolak', (await sendA(S, 'S1', h, ['Z'])).s === 400 && (await sendA(S, 'S1', h, [])).s === 400);
    const multi = h.q.pertanyaan === 'Dua?', r = await sendA(S, 'S1', h, multi ? ['C', 'A'] : ['A']); T('jawaban masuk', r.s === 200 && !('ok' in r.j), r); T('jawaban tidak bisa diganti', (await sendA(S, 'S1', h, ['B'])).s === 409);
    const g = (await G(S, 'S1')).j; T('semua menjawab: langsung dibahas', g.phase === 'reveal' && g.ok === multi && g.rank === 1 && (multi ? g.pts > 500 : g.got === 0), g); { const k = async (v) => (await S.call(`live?sid=S1&known=${v}`)).j; T('pembahasan yang sudah tampil tidak dihitung ulang', (await k(g.round + ':' + g.qi)).same === true && !(await k(g.round + ':' + (g.qi + 1))).same); } h = (await H(ST, 'S1', 'next', h)).j;
  }
  T('selesai', h.phase === 'done' && h.of === 1 && h.top[0].name === 'Sari', h);
  { const g = (await G(S, 'S1')).j; T('nilai berbobot = 75', g.phase === 'done' && g.score === 75 && g.quiz.ok === 1 && g.quiz.total === 2, g); T('post-test kedua ditolak', (await S.call('live-join', { sid: 'S1' })).s === 400 && (await H(ST, 'S1', 'open')).s === 400);
    const rp = await M.call('live-report?sid=S1'); T('laporan per soal', rp.j.rounds[0].questions.length === 2 && rp.j.rounds[0].questions.find((x) => x.pertanyaan === 'Dua?').ok === 1 && (await S.call('live-report?sid=S1')).s === 403 && (await STB.call('live-report?sid=S1')).s === 403, rp); }
  T('trainer melihat skor', (await ST.all()).m.att['S1__BK-9002'].score === 75); T('crew lain tidak melihat skor', !(await S2.all()).m.att);
  { const a = (await ST.all()).m.att['S1__BK-9002'], { _s, ...d } = a; T('selfie terlihat trainer, crew tidak bisa membuka file', (await ST.call(`file?id=${a.photoId}&n=0`)).j === selfie && (await S.call('file?id=' + a.photoId)).s === 403);
    await ST.put(['att', { ...d, photoId: 'F-palsu' }, _s]); T('selfie tidak bisa diganti trainer', (await M.all()).m.att['S1__BK-9002'].photoId === a.photoId); }
  { const by = (c, sid, x) => c.call('checkin', { sid, ...x }), att = async (id) => ((await M.all()).m.att || {})[id];
    await M.put(ses('LA', A, { expected: ['BK-9002'] })); await M.put(ses('LB', A, { expected: ['BK-9002'], date: '2099-01-01' })); await M.put(ses('LC', A, { expected: ['BK-9002'] }));
    T('absen langsung: bukan peserta / bukan hari sesi / tanpa selfie ditolak', (await by(S2, 'LA', { photo: selfie })).s === 404 && (await by(S, 'LB', { photo: selfie })).s === 400 && (await by(S, 'LA')).s === 400 && (await by(S, 'NGASAL', { photo: selfie })).s === 404 && !(await att('LA__BK-9002')));
    const c = await by(S, 'LA', { photo: selfie }), a = await att('LA__BK-9002'); T('absen langsung dengan selfie', c.s === 200 && a.status === 'Hadir' && !!a.photoId && (await by(S, 'LA', { photo: selfie })).j.again, c);
    const p = await ST.put(['att', { id: 'LC__BK-9002', sid: 'LC', staffId: 'BK-9002', status: 'Izin', checkIn: null, score: null }]); T('catatan Izin dari trainer tidak bisa ditimpa crew', p.s === 200 && (await by(S, 'LC', { photo: selfie })).s === 403 && (await att('LC__BK-9002')).status === 'Izin', p); }
  { await M.put(ses('SP', A, { expected: ['BK-9002'] })); await ST.put(['att', { id: 'SP__BK-9002', sid: 'SP', staffId: 'BK-9002', status: 'Hadir', checkIn: day + 'T09:00:00', score: null }]);
    const c = await S.call('checkin', { code: 'BK-SP', photo: selfie }), a = (await M.all()).m.att['SP__BK-9002']; T('ditandai trainer, selfie menyusul', c.s === 200 && !!a.photoId && a.checkIn === day + 'T09:00:00', a);
    T('trainer tidak bisa membatalkan absen selfie', (await ST.put(['att', { id: a.id, deleted: true }, a._s])).s === 403 && (await ST.put(['att', { ...a, status: 'Izin' }, a._s])).s === 403); await M.put(['att', { id: a.id, deleted: true }, a._s]); T('presensi dihapus, selfie ikut terhapus', (await M.call('file?id=' + a.photoId)).s === 404); }
  { const at = (h) => { const x = new Date(Date.now() + 7 * 36e5 + h * 36e5).toISOString(); return { date: x.slice(0, 10), startTime: x.slice(11, 16) }; }, go = (sid) => S.call('checkin', { sid, photo: selfie });
    await M.put(ses('W1', A, { expected: ['BK-9002'], ...at(1.2) }), ses('W2', A, { expected: ['BK-9002'], ...at(0.8) }), ses('W3', A, { expected: ['BK-9002'], ...at(-1) }), ses('W4', A, { expected: ['BK-9002'], ...at(-30) }));
    const r = await Promise.all(['W1', 'W4'].map(go)), a = await go('W2'), b = await go('W3'); T('absen dibuka 1 jam sebelum mulai, ditutup setelah lewat', r[0].s === 400 && /1 jam/.test(r[0].j.error) && r[1].s === 400 && a.s === 200 && b.s === 200, [r, a, b]);
    const i = [['23:50', '00:30', 'open'], ['23:50', '02:00', 'closed'], ['20:00', '00:10', 'closed']].map(([st, now]) => absenState({ date: '2026-12-23', startTime: st, durationHours: 2 }, Date.parse(`2026-12-24T${now}:00+07:00`))); T('training lewat tengah malam masih bisa absen', i.join() === 'open,closed,closed', i);
    T('jadwal lama tanpa jam: sepanjang hari itu', ['2026-12-22T23:59', '2026-12-23T00:00', '2026-12-23T23:59', '2026-12-24T00:00'].map((x) => absenState({ date: '2026-12-23', durationHours: 2 }, Date.parse(x + ':00+07:00'))).join() === 'early,open,open,closed'); 
    await M.put(ses('NQ', A, { category: 'Certification' })); T('kategori tanpa soal: post-test ditolak', (await H(ST, 'NQ', 'open')).s === 400); }
  // dua pemain: peringkat, telat masuk, ronde susulan, poin tidak bisa dipalsukan
  await M.put(ses('SL', A, { expected: ['BK-9002', 'BK-9003'] })); await S.call('checkin', { code: 'BK-SL', photo: selfie }); h = (await H(ST, 'SL', 'open')).j; await S.call('live-join', { sid: 'SL' });
  h = (await H(ST, 'SL', 'start', h)).j; await S2.call('checkin', { code: 'BK-SL', photo: selfie }); T('telat masuk menunggu susulan', (await S2.call('live-join', { sid: 'SL' })).j.phase === 'late' && (await sendA(S2, 'SL', h, ['A'])).s === 409);
  T('batal: tidak ada nilai', (await H(ST, 'SL', 'cancel', h)).j.phase === 'none' && (await G(S, 'SL')).j.phase === 'none');
  h = (await H(ST, 'SL', 'open')).j; T('ronde baru', h.phase === 'lobby' && h.round === 2, h); await S.call('live-join', { sid: 'SL' }); await S2.call('live-join', { sid: 'SL' }); h = (await H(ST, 'SL', 'start', h)).j;
  for (let i = 0; i < 2; i++) {
    await nap(4050); await sendA(S2, 'SL', h, ANS[h.q.pertanyaan]); if (!i) { const g = (await G(ST, 'SL')).j; T('menunggu yang lain', g.phase === 'q' && g.answered === 1 && g.players === 2, g); } await nap(900); await sendA(S, 'SL', h, ANS[h.q.pertanyaan]); h = (await H(ST, 'SL', 'next', h)).j;
  }
  { const at = (await M.all()).m.att, a = at['SL__BK-9002'], b = at['SL__BK-9003']; T('yang lebih cepat juara, nilai tetap sama', h.phase === 'done' && a.score === 100 && b.score === 100 && b.quiz.rank === 1 && a.quiz.rank === 2 && b.quiz.pts > a.quiz.pts, [a, b]);
    const { _s, ...d } = (await ST.all()).m.att['SL__BK-9002']; await ST.put(['att', { ...d, score: 90, quiz: { ...d.quiz, rank: 1, pts: 99999 } }, _s]); const c = (await M.all()).m.att['SL__BK-9002']; T('nilai & poin tidak bisa dipalsukan', c.score === 100 && c.quiz.rank === 2 && c.quiz.pts === a.quiz.pts, c);
    await ST.put(['att', { ...d, score: null }, c._s]); T('nilai dikosongkan: bisa ikut susulan', !('quiz' in (await M.all()).m.att['SL__BK-9002']) && (await H(ST, 'SL', 'open')).j.round === 3 && (await S.call('live-join', { sid: 'SL' })).j.joined && (await S2.call('live-join', { sid: 'SL' })).s === 400); }
  // konflik & pengajuan
  let cur = (await ST.all()).m.sessions.S1;
  T('versi basi ditolak', (await ST.put(['att', { id: 'S1__BK-9002', sid: 'S1', staffId: 'BK-9002', status: 'Hadir', score: 10 }, 0])).s === 409);
  T('selesai tanpa foto / status lain ditolak', (await ST.put(['sessions', { ...cur, status: 'Terverifikasi' }, cur._s])).s === 400 && (await ST.put(['sessions', { ...cur, status: 'Ditolak' }, cur._s])).s === 403);
  // foto absensi trainer
  const jpg = '/9j/' + 'A'.repeat(400);
  T('ajukan tanpa foto ditolak', (await ST.put(['sessions', { ...cur, status: 'Pending', photos: [{ id: 'F-palsu', at: 'x' }] }, cur._s])).s === 400);
  T('foto: crew & trainer lain ditolak', (await S.call('photo', { sid: 'S1', data: jpg })).s === 403 && (await STB.call('photo', { sid: 'S1', data: jpg })).s === 403 && (await anon.call('photo', { sid: 'S1', data: jpg })).s === 401);
  T('foto bukan JPEG / terlalu besar ditolak', (await ST.call('photo', { sid: 'S1', data: Buffer.from('<html>').toString('base64').padEnd(400, 'A') })).s === 400 && (await ST.call('photo', { sid: 'S1', data: '/9j/' + 'A'.repeat(400000) })).s === 400);
  await M.put(ses('SF', A, { date: '2099-01-01' })); T('foto sebelum hari sesi ditolak', (await ST.call('photo', { sid: 'SF', data: jpg })).s === 400);
  const f1 = await ST.call('photo', { sid: 'S1', data: jpg }), f2 = await ST.call('photo', { sid: 'S1', data: jpg }); T('foto tersimpan', f1.s === 200 && f2.s === 200 && (await ST.call(`file?id=${f1.j.id}&n=0`)).j === jpg, f1);
  T('crew tidak menerima foto', !('photos' in (await S.all()).m.sessions.S1) && (await S.call(`file?id=${f1.j.id}&n=0`)).s === 403);
  T('hapus foto', (await STB.call('photo-remove', { sid: 'S1', id: f2.j.id })).s === 403 && (await ST.call('photo-remove', { sid: 'S1', id: f2.j.id })).s === 200 && (await ST.call('file?id=' + f2.j.id)).s === 404);
  // materi yang dibawakan trainer diikuti dari HP crew
  { const fg = (await M.call('file-new', { type: 'image/png', size: 30 })).j; await M.call(`file?id=${fg.id}&n=0`, 'A'.repeat(40), { method: 'PUT', raw: true });
    await M.put(['materi', { id: 'MSHOW', title: 'Ikuti', category: 'Mandatory', type: 'slide', status: 'Published', notes: 'RAHASIA-1', slides: [{ title: 'Satu', bullets: ['a'], notes: 'RAHASIA-2', imageId: null, art: { h: 562.5, bg: '#FAF7F2', e: [{ x: 0, y: 0, w: 10, h: 10, i: fg.id }] } }, { title: 'Dua', bullets: [] }] }], ['materi', { id: 'MDRAF', title: 'Draf', category: 'Mandatory', type: 'slide', status: 'Draft', slides: [] }]);
    await M.put(ses('SHOW', A, { materiId: 'MSHOW', expected: ['BK-9002', 'BK-9003'] })); const show = (c, n, have = '') => c.call(`show?sid=SHOW&n=${n}&have=${encodeURIComponent(have)}`), cast = (c, b) => c.call('show', { sid: 'SHOW', mid: 'MSHOW', ...b });
    T('ikuti materi: harus absen dulu', (await show(S, -1)).s === 403); const ci = await S.call('checkin', { sid: 'SHOW', photo: selfie }); let r = (await show(S, -1)).j; T('sebelum dimulai: menunggu', ci.s === 200 && r.live === false && !r.shown && r.n === 0, [ci, r]);
    T('hanya trainer outletnya yang bisa menampilkan', (await cast(S, { idx: 0 })).s === 403 && (await cast(STB, { idx: 0 })).s === 403 && (await cast(ST, { idx: 0, mid: 'MDRAF' })).s === 403 && (await cast(ST, { idx: -1 })).s === 400);
    T('file materi tertutup sebelum ditampilkan', (await S.call(`file?id=${fg.id}&sid=SHOW`)).s === 403);
    const t0 = Date.now(), wait = show(S, 0); await nap(1000); await cast(ST, { idx: 0 }); r = (await wait).j; T('HP crew langsung menerima materi', r.live && r.idx === 0 && r.materi.slides.length === 2 && Date.now() - t0 < 5000 && Date.now() - t0 > 900, r);
    T('catatan trainer tidak ikut terkirim', !/RAHASIA/.test(JSON.stringify(r)));
    T('tata letak slide dan gambarnya sampai ke HP crew', r.materi.slides[0].art.e[0].i === fg.id && (await S.call(`file?id=${fg.id}&sid=SHOW`)).s === 200);
    T('tata letak slide yang tidak wajar ditolak', (await M.put(['materi', { id: 'MART', title: 'Aneh', category: 'Mandatory', type: 'slide', status: 'Draft', slides: [{ title: 'x', bullets: [], art: { h: 562, e: 'x' } }] }])).s === 400);
    await cast(ST, { idx: 1 }); const r2 = (await show(S, r.n, r.key)).j; T('pindah slide tanpa mengirim ulang isinya', r2.live && r2.idx === 1 && !r2.materi, r2);
    T('crew hanya bisa membuka file materi itu', (await S.call(`file?id=${fg.id}&sid=SHOW`)).s === 200 && (await S.call(`file?id=${fg.id}&n=0&sid=SHOW`)).s === 200 && (await S.call(`file?id=${fg.id}`)).s === 403 && (await S.call(`file?id=${f1.j.id}&sid=SHOW`)).s === 403 && (await S2.call(`file?id=${fg.id}&sid=SHOW`)).s === 403);
    await cast(ST, { off: true }); const r3 = (await show(S, r2.n, r.key)).j; T('presentasi ditutup: materi selesai', !r3.live && r3.shown && !r3.quiz, r3);
    const w2 = show(S, r3.n); await nap(300); await H(ST, 'SHOW', 'open'); T('ruang tunggu dibuka: crew diarahkan ke post-test', (await w2).j.quiz === true); }
  cur = (await ST.all()).m.sessions.S1; T('data foto dari server', cur.photos.length === 1 && cur.photos[0].byId === 'BK-9001' && cur.photos[0].by === 'Budi', cur.photos);
  for (let i = 0; i < 2; i++) await ST.call('photo', { sid: 'S1', data: jpg }); T('maksimal 3 foto', (await ST.call('photo', { sid: 'S1', data: jpg })).s === 400); cur = (await ST.all()).m.sessions.S1;
  T('trainer menyelesaikan sendiri', (await STB.put(['sessions', { ...cur, status: 'Terverifikasi' }, cur._s])).s === 403 && (await ST.put(['sessions', { ...cur, status: 'Terverifikasi', reviewedBy: 'palsu', title: 'DIGANTI', durationHours: 12 }, cur._s])).s === 200);
  m = await M.all(); T('kolom lain tidak ikut berubah', m.m.sessions.S1.title === 'Sesi S1' && m.m.sessions.S1.durationHours === 2 && m.m.sessions.S1.status === 'Terverifikasi' && m.m.sessions.S1.submittedBy === 'Budi' && !m.m.sessions.S1.reviewedBy);
  T('foto terkunci setelah selesai', (await ST.call('photo-remove', { sid: 'S1', id: f1.j.id })).s === 403);
  { await M.put(ses('SK', A, { expected: ['BK-9001', 'BK-9002'] })); await ST.call('photo', { sid: 'SK', data: jpg }); const at = (await M.all()).m.att, a = at['SK__BK-9001'];
    T('trainer yang juga peserta: foto = hadir', a && a.status === 'Hadir' && !!a.checkIn && !at['SK__BK-9002'], a); T('foto kedua tidak mengubah absen', (await ST.call('photo', { sid: 'SK', data: jpg })).s === 200 && (await M.all()).m.att['SK__BK-9001']._s === a._s);
    const fin = async (sid) => { const c = (await ST.all()).m.sessions[sid]; return ST.put(['sessions', { ...c, status: 'Terverifikasi' }, c._s]); }, x = await fin('SK'); T('selesai tanpa crew hadir ditolak', x.s === 400 && /crew/.test(x.j.error), x);
    await M.put(ses('SM', A, { trainerLevel: 'Master', expected: ['BK-9001'] })); await ST.call('photo', { sid: 'SM', data: jpg }); T('training Master untuk Store Trainer tetap bisa selesai', (await fin('SM')).s === 200); }
  // profil trainer
  { await M.put(['profiles', { id: 'N-bos', name: 'Bos', department: 'HR', position: 'Trainer', joined: '2020-01-01' }]);
    T('profil: trainer tidak bisa ubah', (await ST.put(['profiles', { id: 'N-x', name: 'x' }])).s === 403 && (await ST.call('profile-photo', { id: 'N-bos', data: jpg })).s === 403 && (await S.call('profile-photo', { id: 'BK-9002', data: jpg })).s === 403);
    T('foto profil sendiri & oleh master', (await ST.call('profile-photo', { id: 'BK-9001', data: jpg })).s === 200 && (await M.call('profile-photo', { id: 'N-bos', data: jpg })).s === 200);
    const lama = await M.all(), baru = await M.call('sync?since=0&scope=&v=2'), ch = await M.call(`sync?since=1&scope=${encodeURIComponent(lama.scope)}`);
    T('aplikasi versi lama tidak menerima profil', !lama.m.profiles && !ch.j.full && !ch.j.changed.some((c) => c[0] === 'profiles') && baru.j.docs.some((x) => x.c === 'profiles') && (await ST.call('sync?since=0&scope=&v=2')).j.docs.some((x) => x.c === 'profiles') && !(await S.call('sync?since=0&scope=&v=2')).j.docs.some((x) => x.c === 'profiles')); }
  // rapot: isinya hanya sampai ke orangnya sendiri, dan hanya setelah lengkap
  { const v = async (c, ver = 4, since = 0, scope = '') => (await c.call(`sync?since=${since}&scope=${encodeURIComponent(scope)}&v=${ver}`)).j, of = (r) => r.docs.filter((x) => x.c === 'rapot'), it = (c, x) => ({ c, t: 'Contoh', g: 'Bermutu', n: 2, v: x });
    const doc = (id, l, x) => ['rapot', { id: id + '__2026-1', staffId: id, period: '2026-1', job: 'Barista', items: l, ...x }], sq = async (id) => of(await v(M)).find((x) => x.i === id + '__2026-1').s, full = [it('B1', 3), it('B2', 1)];
    const st0 = await v(S), a = await M.put(doc('BK-9002', [it('B1', 3), it('B2', null)], { by: 'Orang Lain' })); T('rapot: belum lengkap hanya untuk master', a.s === 200 && of(await v(M)).length === 1 && !of(await v(S)).length && !of(await v(ST)).length, a);
    T('rapot: penilai dari akun, tidak bisa dipalsukan', of(await v(M))[0].d.by === 'Bos');
    T('rapot: selain master tidak bisa menilai', (await S.put([...doc('BK-9002', full), await sq('BK-9002')])).s === 403 && (await ST.put([...doc('BK-9002', full), await sq('BK-9002')])).s === 403 && (await ST.put(doc('BK-9001', full))).s === 403);
    await M.put([...doc('BK-9002', full), await sq('BK-9002')], doc('BK-9001', full), doc('BK-9004', full)); const me = async (c) => of(await v(c)).map((x) => x.d.staffId).join();
    T('rapot: crew hanya menerima miliknya', (await me(S)) === 'BK-9002' && of(await v(S, 4, st0.seq, st0.scope)).length === 1, await me(S)); T('rapot: Store Trainer tidak menerima rapot crew-nya', (await me(ST)) === 'BK-9001', await me(ST));
    const l3 = await v(M, 3), i3 = await v(S, 3, 1, (await v(S, 3)).scope), p3 = (await M.call('sync?since=0&scope=&v=3&p=1')).j; T('aplikasi versi 3 tidak menerima rapot', !of(l3).length && !of(i3).length && !of(p3).length && !i3.changed.some((c) => c[0] === 'rapot'));
    T('rapot: pemuatan per bagian ikut mengirim', of((await M.call('sync?since=0&scope=&v=4&p=1')).j).length === 3);
    const b4 = await v(S); await M.put([...doc('BK-9002', [it('B1', null), it('B2', 1)]), await sq('BK-9002')]); const b5 = await v(S, 4, b4.seq, b4.scope); T('rapot: ditarik ikut hilang dari HP crew', !of(b5).length && b5.changed.some((c) => c[0] === 'rapot'));
    const no = async (d) => (await M.put(d)).s === 400; T('rapot: isi rusak ditolak', (await no(doc('BK-9003', [it('B1', 5)]))) && (await no(doc('BK-9003', []))) && (await no(doc('BK-9003', [it('B1', 1), it('B1', 2)]))) && (await no(['rapot', { id: 'BK-9003__2026-3', staffId: 'BK-9003', period: '2026-3', items: full }])) && (await no(['rapot', { id: 'X', staffId: 'BK-9003', period: '2026-1', items: full }])) && (await no(['rapot', { id: 'BK-9003__2098-1', staffId: 'BK-9003', period: '2098-1', items: full }])) && (await no(doc('BK-TIDAKADA', full)))); }
  // profil & skill sabuk
  { const v3 = async (c, since = 0, scope = '') => (await c.call(`sync?since=${since}&scope=${encodeURIComponent(scope)}&v=3`)).j, job = (x) => ['jobs', { id: 'BELT-Putih', kind: 'belt', name: 'Putih', span: '', goal: '', skills: [{ id: 'S01', name: 'Contoh', need: '' }], published: false, ...x }], has = (r) => r.docs.some((x) => x.c === 'jobs');
    const mk = await M.put(job()), sq = async () => (await v3(M)).docs.find((x) => x.c === 'jobs').s; T('profil sabuk: draf hanya untuk master', mk.s === 200 && has(await v3(M)) && !has(await v3(ST)) && !has(await v3(S)), mk);
    T('profil sabuk: selain master tidak bisa mengubah', (await ST.put([...job({ published: true }), await sq()])).s === 403 && (await S.put([...job({ published: true }), await sq()])).s === 403);
    await M.put([...job({ published: true }), await sq()]); const st = await v3(ST); T('profil sabuk: terbit terlihat semua', has(st) && has(await v3(S)));
    await M.put([...job(), await sq()]); const d = await v3(ST, st.seq, st.scope); T('profil sabuk: ditarik ikut hilang', !has(d) && d.changed.some((c) => c[0] === 'jobs') && !has(await v3(S)));
    const o2 = await v3(M).then(() => M.call('sync?since=0&scope=&v=2')), inc = await M.call(`sync?since=1&scope=${encodeURIComponent(o2.j.scope)}&v=2`); T('aplikasi versi 2 tidak menerima profil sabuk', !has(o2.j) && !has(inc.j) && !inc.j.changed.some((c) => c[0] === 'jobs'));
    { const og = (x) => ['jobs', { id: 'ORG', kind: 'org', name: 'Struktur', nodes: [{ b: 'Toko', t: 'Head Store', up: '', s: '' }], published: false, ...x }], see = async (c) => (await v3(c)).docs.some((d) => d.i === 'ORG');
      const a = await M.put(og()); T('struktur: draf hanya untuk master', a.s === 200 && (await see(M)) && !(await see(S)) && !(await see(ST)), a); const q = (await v3(M)).docs.find((d) => d.i === 'ORG').s;
      T('struktur: selain master tidak bisa mengubah', (await ST.put([...og({ published: true }), q])).s === 403 && (await S.put([...og({ published: true }), q])).s === 403);
      T('struktur: isi rusak ditolak', (await M.put([...og({ nodes: [{ b: 'Toko', t: '' }] }), q])).s === 400 && (await M.put(['jobs', { ...og()[1], id: 'ORG2' }])).s === 400);
      await M.put([...og({ published: true }), q]); T('struktur: terbit terlihat semua', (await see(S)) && (await see(ST))); await M.put(['jobs', { id: 'ORG', deleted: true }, (await v3(M)).docs.find((d) => d.i === 'ORG').s]); }
    T('profil sabuk: isi rusak ditolak', (await M.put([...job({ skills: [{ id: 'a b', name: '' }] }), await sq()])).s === 400 && (await M.put(['jobs', { id: 'BELT-Ungu', kind: 'belt', name: 'Ungu', skills: [], published: true }])).s === 400);
    const who = (await M.all()).m.staff['BK-9002'], w = (x) => ['staff', { ...who, _s: undefined, skills: x }, who._s]; T('uji skill: hanya master', (await ST.put(w({ S01: '2026-01-02' }))).s === 403 && (await S.put(w({ S01: '2026-01-02' }))).s === 403);
    T('uji skill: isi rusak ditolak', (await M.put(w({ S01: 'ya' }))).s === 400); T('uji skill: tersimpan dan terlihat crew', (await M.put(w({ S01: '2026-01-02' }))).s === 200 && (await S.all()).m.staff['BK-9002'].skills.S01 === '2026-01-02'); }
  T('presensi terkunci setelah selesai', (await ST.put(['att', { id: 'S1__BK-9001', sid: 'S1', staffId: 'BK-9001', status: 'Izin' }, (await ST.all()).m.att['S1__BK-9001']._s])).s === 403);
  const atomic = await M.put(['tna', { id: 'T1', topic: 'uji', outletId: A, priority: 'Low', status: 'Pending', date: day }], ['att', { id: 'NIHIL__BK-9001', sid: 'NIHIL', staffId: 'BK-9001', status: 'Hadir' }]); T('satu gagal, semua batal', atomic.s === 400 && !(await M.all()).m.tna);
  const race = await Promise.all([1, 2, 3, 4].map((n) => M.put(['sessions', { ...m.m.sessions.S1, notes: 'n' + n }, m.m.sessions.S1._s]))); T('balapan simpan: hanya satu menang', race.filter((r) => r.s === 200).length === 1 && race.every((r) => [200, 409].includes(r.s)), race.map((r) => r.s));
  { const c1 = (await M.all()).m.sessions.S1; await M.put(['sessions', { ...c1, status: 'Ditolak', rejectReason: 'uji' }, c1._s]); const r = (await ST.all()).m.sessions.S1;
    T('dikembalikan, lalu diselesaikan lagi (juga dari aplikasi lama)', r.status === 'Ditolak' && r.reviewedBy === 'Bos' && (await ST.put(['sessions', { ...r, status: 'Pending' }, r._s])).s === 200 && (await M.all()).m.sessions.S1.status === 'Terverifikasi'); const c = (await M.all()).m.sessions.S1; await M.put(['sessions', { ...c, status: 'Pending' }, c._s]); }
  const c2 = (await M.all()).m.sessions.S1; T('master menyelesaikan sesi lama yang masih menunggu', (await M.put(['sessions', { ...c2, status: 'Terverifikasi', reviewedBy: 'palsu' }, c2._s])).s === 200);
  const c3 = (await ST.all()).m.sessions.S1; T('nama master dari server', c3.reviewedBy === 'Bos'); T('training selesai terkunci', (await ST.put(['sessions', { ...c3, notes: 'x' }, c3._s])).s === 403);
  // sinkron bertahap
  const b0 = await ST.all(); await M.put(crew('BK-0200', 'Baru', A)); const b1 = await ST.all(b0.seq, b0.scope); T('sinkron hanya kirim perubahan', !b1.full && b1.m.staff['BK-0200'] && !b1.m.outlets && b1.docs.length <= 3, b1);
  const b2 = await ST.all(b1.seq, b1.scope); T('tanpa perubahan = kosong', b2.docs.length === 0 && b2.changed.length === 0);
  let sari = (await M.all()).m.staff['BK-9002']; await M.put(['certs', { id: 'C1', staffId: 'BK-9002', certType: 'Halal Awareness', belt: 'Putih', issued: day, expires: '2030-01-01' }]);
  await M.put(['staff', { ...sari, outletId: B }, sari._s]); const b3 = await ST.all(b2.seq, b2.scope); T('crew pindah outlet: hilang dari outlet lama', b3.changed.some((c) => c.join() === 'staff,BK-9002') && !b3.m.staff && !b3.m.certs);
  { const x = ['certs', { id: 'C-X', staffId: 'BK-9002', certType: 'Halal Awareness', belt: 'Putih', issued: day, expires: '2030-01-01' }]; T('sertifikat: crew dan Store Trainer tidak bisa menerbitkan', (await S.put(x)).s === 403 && (await STB.put(x)).s === 403); }
  { const c = (await M.all()).m.certs.C1; await M.put(['certs', { ...c, by: 'Orang Lain', byRole: 'Direktur' }, c._s]); const z = (await M.all()).m.certs.C1; T('penerbit sertifikat dari akun pembuatnya, tidak bisa dipalsukan', c.by === 'Bos' && z.by === 'Bos' && z.byRole === 'Master Trainer', z); }
  T('dan muncul di outlet baru beserta sertifikatnya', (await STB.all()).m.certs?.C1 && (await STB.all()).m.staff['BK-9002']);
  T('crew pindah tetap melihat riwayatnya', (await S.all()).m.sessions?.S1 && (await S.all()).m.att['S1__BK-9002']);
  const cur1 = (await M.all()).m.sessions.SB; await M.put(['sessions', { id: 'SB', deleted: true }, cur1._s]); T('sesi dihapus tidak bisa dihidupkan trainer', !(await STB.all()).m.sessions?.SB && (await STB.put(ses('SB', B, { expected: ['BK-9004'] }))).s >= 400);
  await sah('BK-9003');
  const o = (await M.all()).m.outlets[A]; await M.put(['outlets', { ...o, storeTrainerIds: ['BK-9003'] }, o._s]); T('peran dicabut langsung berlaku', (await ST.call('me')).j.me.role === 'staff' && (await S2.call('me')).j.me.role === 'store_trainer' && (await ST.all(b3.seq, b3.scope)).full);
  // audit
  const au = Object.values((await M.all()).m.audit); T('audit mencatat', au.some((a) => a.action === 'Check-in') && au.some((a) => a.action === 'Post-test selesai') && au.some((a) => a.action === 'Login' || a.action === 'Aktivasi akun'));
  T('audit tidak bisa diubah', (await M.put(['audit', { ...au[0], action: 'x' }, au[0]._s])).s === 403 && (await M.put(['audit', { id: au[0].id, deleted: true }, au[0]._s])).s === 403);
  await S2.put(['audit', { id: 'AUDX', action: 'Tes', by: 'Bos', role: 'master_trainer', target: '', detail: '' }]); T('pelaku audit tidak bisa dipalsukan', (await M.all()).m.audit.AUDX.by === 'Tono');
  // file
  const bytes = Buffer.alloc(1_500_000, 7), nf = (await M.call('file-new', { name: 'a.pdf', type: 'application/pdf', size: bytes.length })).j, b64 = bytes.toString('base64'); T('file dipotong', nf.chunks === 3, nf);
  for (let n = 0; n < nf.chunks; n++) await M.call(`file?id=${nf.id}&n=${n}`, b64.slice(n * nf.chunk, (n + 1) * nf.chunk), { method: 'PUT', raw: true });
  let back = ''; for (let n = 0; n < nf.chunks; n++) back += (await S2.call(`file?id=${nf.id}&n=${n}`)).j; T('file utuh kembali', back === b64); T('crew tidak bisa buka file, trainer tidak bisa unggah', (await S.call('file?id=' + nf.id)).s === 403 && (await S2.call('file-new', { type: 'application/pdf', size: 5 })).s === 403);
  T('jenis file dibatasi', (await M.call('file-new', { type: 'text/html', size: 5 })).s === 400);
  // akun
  T('ganti password butuh yang lama', (await S.call('password', { old: hexOf('salah'), key: hexOf('baru') })).s === 401); const other = new C(); await other.call('login', { id: 'bk-0070', key: hexOf('BK-9002') });
  T('ganti password', (await S.call('password', { old: hexOf('BK-9002'), key: hexOf('baru') })).s === 200 && (await S.call('me')).s === 200); T('perangkat lain keluar', (await other.call('me')).s === 401);
  await M.call('codes', { ids: ['BK-9002'], reset: true }); T('reset mematikan sesi & password', (await S.call('me')).s === 401 && (await new C().call('login', { id: 'BK-9002', key: hexOf('baru') })).s === 401);
  sari = (await M.all()).m.staff['BK-9004']; await M.put(['staff', { ...sari, active: false }, sari._s]); T('crew nonaktif langsung keluar', (await STB.call('me')).s === 401 && (await new C().call('login', { id: 'BK-9004', key: hexOf('BK-9004') })).s === 403);
  for (let i = 0; i < 5; i++) await new C().call('login', { id: 'BK-9003', key: hexOf('tebak' + i) }); T('dikunci setelah 5 kali salah', (await new C().call('login', { id: 'BK-9003', key: hexOf('BK-9003') })).s === 429);
  T('logout', (await S2.call('logout', {})).s === 200 && (await S2.call('me')).s === 401);
  // akun pengelola: hak sama dengan Master Trainer, kecuali mengatur akun pengelola dan memulihkan backup
  { const G = new C(), G2 = new C(), mk = await M.call('manager', { name: 'Manajer Tes' }), v = mk.j.codes?.[0] || {}, own = (await M.call('accounts')).j.owner; T('pengelola: hanya master yang bisa membuat', mk.s === 200 && v.id === 'PGL-01' && (await ST.call('manager', { name: 'Orang' })).s >= 401 && (await new C().call('manager', { name: 'Orang' })).s === 401, mk);
    const on = await G.call('activate', { id: v.id, code: v.code, key: hexOf('g') }); T('pengelola: aktivasi', on.s === 200 && on.j.me.role === 'master_trainer' && on.j.me.manager === true && (await G2.call('activate', { id: v.id, code: v.code, key: hexOf('g') })).s === 401, on);
    const a = (await G.call('sync?since=0&scope=&v=3')).j, n = (await M.call('sync?since=0&scope=&v=3')).j; T('pengelola: melihat semua data', a.docs.length === n.docs.length);
    await M.put(['tna', { id: 'T-PGL', topic: 'Usulan tes', outletId: A, priority: 'Low', status: 'Pending', date: '2026-01-01' }]); const t = (await M.all()).m.tna['T-PGL'];
    T('pengelola: bisa menyetujui dan mengubah', (await G.put(['tna', { ...t, _s: undefined, status: 'Approved' }, t._s])).s === 200 && (await G.put(crew('BK-7001', 'Baru', A))).s === 200 && (await G.put(ses('S-PGL', A))).s === 200 && (await G.call('codes', { ids: ['BK-7001'] })).s === 200);
    await G.put(['audit', { id: 'AUD-G', action: 'Tes', by: 'Bos', target: '', detail: '' }]); T('pengelola: tercatat atas namanya', (await M.all()).m.audit['AUD-G'].by === 'Manajer Tes');
    T('pengelola: tidak bisa mengatur akun pengelola atau master', (await G.call('manager', { name: 'Teman' })).s === 403 && (await G.call('manager', { id: v.id })).s === 403 && (await G.call('manager-remove', { id: v.id })).s === 403 && (await G.call('master-remove', { id: own })).s === 403 && (await G.call('codes', { ids: [own], reset: true })).s === 400 && (await G.call('accounts')).j.owner === own && (await M.call('me')).s === 200);
    T('pengelola: tidak bisa menulis ulang audit lewat pemulihan', (await G.put(['audit', { id: 'AUD-P', action: 'x', by: 'Palsu', ts: '2020-01-01T00:00:00Z', target: '', detail: '' }, 0, { restore: true }])).s === 200 && (await M.all()).m.audit['AUD-P'].by === 'Manajer Tes');
    T('pengelola: ID-nya tidak bisa dipakai crew', (await M.put(crew('PGL-01', 'Tiruan', A))).s === 400 && (await M.call('manager', { id: 'BK-9002' })).s === 404 && (await M.call('manager-remove', { id: 'BK-9002' })).s === 404);
    const rs = await M.call('manager', { id: v.id }); T('pengelola: reset mematikan login lama', rs.s === 200 && (await G.call('me')).s === 401 && (await G2.call('activate', { id: v.id, code: rs.j.codes[0].code, key: hexOf('g2') })).s === 200);
    T('pengelola: dicabut langsung keluar', (await M.call('manager-remove', { id: v.id })).s === 200 && (await G2.call('me')).s === 401 && (await new C().call('login', { id: v.id, key: hexOf('g2') })).s === 401); }
  // pemulihan backup
  const rs = await M.put(['audit', { id: 'OLD1', action: 'Lama', by: 'Orang Lama', ts: '2025-01-01T00:00:00Z', target: '', detail: '' }, 0, { restore: true }]); T('restore audit lama', rs.s === 200 && (await M.all()).m.audit.OLD1.by === 'Orang Lama');
  // Master Trainer hanya satu: setup ulang (butuh SETUP_KEY) memindahkan hak, akun yang lama langsung mati
  // selfie lebih dari 3 bulan dihapus otomatis, catatan hadirnya tetap ada
  { const at = async (id) => (await M.all()).m.att[id], rows = Object.values((await M.all()).m.att), src = rows.find((x) => x.photoId), pid = src.photoId, ago = (n) => new Date(Date.now() + 7 * 36e5 - n * 864e5).toISOString().slice(0, 10) + 'T09:00:00';
    const sid = 'OLDS', put = await M.put(ses(sid, A, { date: ago(120).slice(0, 10), expected: ['BK-9002', 'BK-9003'] }));
    const mk = (who, days, f) => ['att', { id: sid + '__' + who, sid, staffId: who, status: 'Hadir', checkIn: ago(days), score: null, photoId: f }, 0, { restore: true }];
    const pr = await M.put(mk('BK-9002', 120, pid), mk('BK-9003', 80, 'F-masihbaru')); T('siapkan selfie lama', put.s === 200 && pr.s === 200, [put, pr]);
    const cron = await fetch(base + '/cdn-cgi/handler/scheduled'); const o = await at(sid + '__BK-9002'), n = await at(sid + '__BK-9003');
    T('selfie lama dihapus, hadir tetap', cron.ok && !o.photoId && o.photoOld === true && o.status === 'Hadir' && o.checkIn === ago(120) && (await M.call('file?id=' + pid)).s === 404, [cron.status, o]);
    T('selfie yang belum 3 bulan tetap ada', n.photoId === 'F-masihbaru' && !n.photoOld);
    T('trainer tidak bisa membatalkan hadir yang selfie-nya sudah dihapus', (await ST.put(['att', { ...o, status: 'Izin' }, o._s])).s === 403);
    await M.put(['att', { ...o, score: null }, o._s]); T('tanda selfie lama tidak hilang saat diedit', (await at(sid + '__BK-9002')).photoOld === true); }
  // data Master Trainer dimuat per bagian: hasil gabungannya sama dengan sekali muat, termasuk yang berubah di tengah jalan
  { for (let k = 0; k < 4; k++) await M.put(...Array.from({ length: 400 }, (_, i) => ['quiz', { id: `UJI-${k}-${i}`, kategori: 'Mandatory', topik: 'uji', level: 'Dasar', tipe: 'PG', pertanyaan: 'Uji ' + i, opsiA: 'a', opsiB: 'b', jawaban: 'B', bobot: 1, aktif: false }])).then((r) => { if (r.s !== 200) T('isi soal uji', false, r); });
    const pg = async (since, scope, more) => (await M.call(`sync?since=${since}&scope=${encodeURIComponent(scope)}&v=3&p=1${more ? '&more=' + more : ''}`)).j, a = await pg(0, ''), map = new Map(), add = (r) => r.docs.forEach((d) => map.set(d.c + '/' + d.i, d));
    add(a); T('bagian pertama dibatasi', a.full && a.docs.length === 1500 && !!a.more);
    const x = a.docs.find((d) => d.c === 'outlets'), z = a.docs.find((d) => d.c === 'quiz' && d.i.startsWith('UJI')); await M.put(['outlets', { ...x.d, name: 'Diganti Saat Memuat' }, x.s], ['quiz', { id: z.i, deleted: true }, z.s]);
    let r = a, n = 0; while (r.more && n++ < 9) { r = await pg(r.seq, r.scope, r.more); T('bagian lanjutan', !r.full); add(r); }
    const full = (await M.call('sync?since=0&scope=&v=3')).j, live = [...map.values()].filter((d) => !d.d.deleted || d.c === 'staff'), key = (d) => d.c + '/' + d.i + ':' + d.s;
    const want = full.docs.map(key).sort().join(), got = live.map(key).sort().join(); T('gabungan bagian = data utuh', want === got && r.seq === full.seq && map.get('outlets/' + x.i).d.name === 'Diganti Saat Memuat', [live.length, full.docs.length, r.seq, full.seq]);
    const inc = await pg(r.seq, r.scope); T('sesudahnya hanya yang baru', !inc.full && !inc.docs.length && !inc.more); }
  // post-test memakai soal dari materi yang dibahas di sesinya
  { const mat = (id) => ['materi', { id, title: 'Materi ' + id, category: 'Mandatory', type: 'slide', status: 'Published', slides: [] }], q = (m, i, k = 'Certification') => ['quiz', { id: `QM-${m}-${i}`, kategori: k, materiId: m, topik: 'x', level: ['Dasar', 'Menengah', 'Lanjut'][i % 3], tipe: 'PG', pertanyaan: `${m} soal ${i}`, opsiA: 'a', opsiB: 'b', jawaban: 'B', bobot: 1, aktif: true }], n = (k) => Array.from({ length: k }, (_, i) => i);
    const w = await M.put(mat('MA'), mat('MB'), mat('MC'), ...n(23).map((i) => q('MA', i)), ...n(16).map((i) => q('MB', i)), ...n(2).map((i) => q('MC', i, 'Mandatory'))); T('isi soal per materi', w.s === 200, w);
    const { build } = await import('../src/quiz.js'), docs = (await M.all()).m.quiz, db = { prepare: (sql) => ({ bind: (cat, ms) => ({ all: async () => ({ results: Object.values(docs).filter((d) => !d.deleted && d.aktif !== false && (d.kategori === cat || JSON.parse(ms).includes(d.materiId))).map((d) => ({ coll: 'quiz', id: d.id, seq: 1, deleted: 0, data: JSON.stringify(d) })) }) }) }) };
    const of = async (s) => (await build(db, { title: '', category: 'Mandatory', ...s })).map((x) => x.pertanyaan), a = await of({ materiId: 'MA' }), b = await of({ materiId: 'MB' }), ab = await of({ materiId: 'MA', presentations: [{ materiId: 'MB' }] }), c = await of({ materiId: 'MC' }), z = await of({});
    T('soal hanya dari materinya, paling banyak 20', a.length === 20 && new Set(a).size === 20 && a.every((x) => x.startsWith('MA')) && b.length === 16 && b.every((x) => x.startsWith('MB')), [a.length, b.length]);
    T('dua materi dibahas: soalnya dari keduanya', ab.length === 20 && ab.every((x) => /^M[AB]/.test(x)));
    T('soal materi kurang: ditambah dari kategori', c.filter((x) => x.startsWith('MC')).length === 2 && c.length > 2 && !c.some((x) => /^M[AB]/.test(x)), c);
    T('tanpa materi: soal milik materi lain tidak dipakai', z.length > 0 && !z.some((x) => /^M[ABC]/.test(x)), z);
    await sah('BK-9001');
    { const x = (await M.all()).m.outlets[A]; await M.put(['outlets', { ...x, storeTrainerIds: ['BK-9001'] }, x._s]); }
    await M.put(ses('SMAT', A, { materiId: 'MB', expected: ['BK-9002'] })); const o = (await H(ST, 'SMAT', 'open')).j; T('ruang tunggu memakai soal materi', o.phase === 'lobby' && o.total === 16, o); }
  { const M2 = new C(), seq = async (c) => (await c.call('me')).s; await M2.call('setup', { id: 'MT-02', name: 'Baru', key: hexOf('m2'), code: KEY });
    T('hanya satu Master Trainer yang berlaku', (await seq(M2)) === 200 && (await seq(M)) === 401 && (await new C().call('login', { id: 'MT-01', key: hexOf('m') })).s === 403 && (await M.put(crew('BK-7777', 'X', A))).s === 401);
    await M.call('setup', { id: 'MT-01', name: 'Bos', key: hexOf('m'), code: KEY }); T('hak kembali, akun lain bisa dihapus', (await seq(M)) === 200 && (await seq(M2)) === 401 && (await M.call('master-remove', { id: 'MT-02' })).s === 200); }
  // soal materi belum siap: trainer diingatkan sebelum soalnya terkunci
  { const tr = await (async () => { const os = (await M.all()).m.outlets; for (const c of [ST, STB]) { const me = (await c.call('me')).j; const o = me.me && os[me.me.outletId]; if (o && (o.storeTrainerIds || []).includes(me.me.id)) return { c, o: o.id }; } })(), open = (x) => (tr ? tr.c : M).call('live-host', { sid: 'THIN', act: 'open', qi: -1, ...x }); T('trainer uji tersedia', !!tr);
    await M.put(ses('THIN', tr.o, { materiId: 'MTHIN' }), ['materi', { id: 'MTHIN', title: 'Tipis', category: 'Mandatory', type: 'slide', status: 'Published', slides: [] }], ...[1, 2, 3].map((i) => ['quiz', { id: 'QT' + i, kategori: 'Mandatory', topik: 'u', level: 'Dasar', tipe: 'PG', pertanyaan: 'Umum ' + i, opsiA: 'a', opsiB: 'b', jawaban: 'A' }]));
    let r = await open({ check: true }); T('soal materi kosong: diingatkan', r.j.phase === 'thin' && r.j.own === 0 && r.j.total > 0, r); T('peringatan tidak membuka ruang tunggu', (await tr.c.call('live?sid=THIN')).j.phase === 'none');
    await M.put(...[1, 2, 3, 4, 5].map((i) => ['quiz', { id: 'QM' + i, materiId: 'MTHIN', kategori: 'Mandatory', topik: 'm', level: 'Dasar', tipe: 'PG', pertanyaan: 'Materi ' + i, opsiA: 'a', opsiB: 'b', jawaban: 'A', aktif: i < 5 }])); r = await open({ check: true }); T('soal materi kurang: diingatkan dengan jumlahnya', r.j.phase === 'thin' && r.j.own === 4, r);
    r = await open({}); T('trainer tetap bisa lanjut', r.j.phase === 'lobby', r); await tr.c.call('live-host', { sid: 'THIN', act: 'cancel', round: r.j.round, qi: -1 });
    const q5 = (await M.all()).m.quiz.QM5; await M.put(['quiz', { ...q5, aktif: true }, q5._s]); r = await open({ check: true }); T('soal materi cukup: langsung dibuka', r.j.phase === 'lobby' && r.j.total === 5, r); }
  // soal otomatis dari materi: AI tiruan, karena yang asli hanya ada di Cloudflare
  { const text = 'Sambut tamu dalam 10 detik pertama. '.repeat(10), q = (p, o = {}) => ({ pertanyaan: p, jawaban_benar: '10 detik', jawaban_salah: ['1 menit', '5 menit', '30 detik'], level: 'Dasar', topik: 'Sambutan', pembahasan: 'x', kutipan: 'y', ...o }), log = [];
    const list = [q('Berapa lama menyambut tamu?'), q('Soal yang kuncinya diragukan?'), q('Pilihan kembar tidak dipakai?', { jawaban_salah: ['10 Detik.', 'a'] }), q('Berapa lama menyambut tamu?'), q('Soal lama yang sudah ada?'), q('Pilihannya kurang banyak?', { jawaban_salah: ['a'] })];
    const cek = (u) => ({ jawaban: [...u.split('</MATERI>')[1].matchAll(/(\d+)\. (.+)\nA\. (.+)\nB\. (.+)\nC\. (.+)\nD\. (.+)/g)].map((m) => ({ no: +m[1], huruf: /diragukan/.test(m[2]) ? 'X' : 'ABCD'[m.slice(3).indexOf('10 detik')] })) });
    const ai = { run: async (m, o) => { log.push(m); const u = o.messages ? o.messages[1].content : o.input, j = /diulang/.test(u) ? { soal: list } : cek(u); if (o.messages && ai.down) throw new Error('5035: Model requires Workers Paid plan'); return o.messages ? { response: ai.txt ? 'Ini: ' + JSON.stringify(j) : j } : { output: [{ type: 'reasoning' }, { type: 'message', content: [{ text: JSON.stringify(j) }] }] }; } }, b = { text, n: 7, avoid: ['Soal lama yang sudah ada?'] };
    const good = (r) => r.soal.length === 2 && !r.soal[0].ragu && r.soal[1].ragu === true && r.soal[0]['opsi' + r.soal[0].jawaban] === '10 detik' && r.soal[0].level === 'Dasar';
    let r = await generate(ai, b); T('soal otomatis: kunci yang diragukan ditandai', good(r), r); ai.txt = 1; T('soal otomatis: jawaban berupa teks', good(await generate(ai, b))); ai.down = 1; log.length = 0; T('soal otomatis: pindah ke AI cadangan', good(await generate(ai, b)) && log.length === 4, log);
    const err = async (a, x) => { try { await generate(a, x); return ''; } catch (e) { return e.status + e.message; } };
    T('soal otomatis: pesan jatah habis', /^429.*07\.00/.test(await err({ run: async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); } }, b))); T('soal otomatis: isi terlalu sedikit ditolak', /^400/.test(await err(ai, { text: 'pendek', n: 5 })) && /^400/.test(await err(ai, { text, n: 99 })));
    const odd = (a, c) => ({ run: async (m, o) => ({ response: /diulang/.test(o.messages ? o.messages[1].content : o.input) ? a : c }) }), one = [{ soal: 'Berapa lama menyambut tamu?', jawabanBenar: 'A. 10 detik', jawaban_salah: { b: '1 menit', c: '5 menit' } }];
    r = await generate(odd(JSON.stringify(one), { hasil: [{ nomor: '1', huruf: 'a' }] }), b); T('soal otomatis: bentuk jawaban AI yang berbeda tetap terbaca', r.soal.length === 1 && r.soal[0]['opsi' + r.soal[0].jawaban] === '10 detik', r);
    r = await generate(odd({ soal: one }, 'maaf'), b); T('soal otomatis: pemeriksa gagal, soal tetap ada dan ditandai', r.soal.length === 1 && r.soal[0].ragu === true, r); T('soal otomatis: tidak ada soal', (await generate(odd({ soal: [] }, {}), b)).soal.length === 0);
    const right = async (p, benar, salah) => (await generate({ run: async (m, o) => { const u = o.messages[1].content; return { response: /diulang/.test(u) ? { soal: [{ pertanyaan: p, jawaban_benar: benar, jawaban_salah: salah }] } : { jawaban: [{ no: 1, huruf: 'ABCD'[[...u.split('</MATERI>')[1].matchAll(/\n[A-D]\. (.+)/g)].map((x) => x[1]).indexOf(benar)] }] } }; } }, b)).soal[0];
    r = await right('Menurut materi, kapan gelas perlu dipanaskan dulu?', 'Ketika gelas perlu dipanaskan', ['Setelah tutup toko', 'Saat stok habis', 'Setiap ganti shift']); T('soal otomatis: jawaban mengulang pertanyaan ditandai', r.ragu === true && /pertanyaan/.test(r.alasan) && /^Kapan gelas/.test(r.pertanyaan), r);
    r = await right('Kapan gelas dipanaskan?', 'Sebelum espresso dituang', ['Setelah espresso dituang', 'Hanya saat toko baru buka', 'Setelah susu selesai dikukus']); T('soal otomatis: soal yang baik tidak ditandai', !r.ragu && !r.alasan, r);
    r = await right('Apa yang dilakukan lebih dulu?', 'Menyapa tamu dengan ramah lalu menanyakan apa yang ia butuhkan hari ini', ['Mencatat pesanan', 'Membuka laci', 'Menyiapkan gelas']); T('soal otomatis: kunci terlalu panjang ditandai', r.ragu === true && /panjang/.test(r.alasan), r);
    T('soal otomatis hanya untuk Master Trainer', (await ST.call('soal', b)).s === 403 && (await new C().call('soal', b)).s === 401); T('soal otomatis tanpa AI: gagal dengan jelas', (await M.call('soal', b)).s === 503);
    const dq = { kategori: 'Mandatory', topik: 'x', level: 'Dasar', tipe: 'PG', pertanyaan: 'Usulan soal?', opsiA: 'a', opsiB: 'b', jawaban: 'A' }; T('usulan soal tersimpan', (await M.put(['quiz', { ...dq, id: 'QDRAF', draf: true, aktif: false, sumber: 'z' }])).s === 200 && (await M.put(['quiz', { ...dq, id: 'QDR2', draf: 'ya' }])).s === 400); T('usulan soal tidak terlihat trainer', !((await ST.all()).m.quiz || {}).QDRAF); }
  // volume
  const big = Array.from({ length: 400 }, (_, i) => crew('BK-' + (3000 + i), 'Crew ' + i, B)); const t0 = Date.now(), br = await M.put(...big); T('400 crew sekali kirim', br.s === 200, br); console.log(`  400 crew: ${Date.now() - t0} ms`);
  const bc = await M.call('codes', { ids: big.map((b) => b[1].id) }); T('400 kode aktivasi', bc.j.codes?.length === 400, bc);
} catch (e) { bad++; console.log(e); } finally { stop(); }
console.log(`${ok} lolos, ${bad} gagal`); process.exit(bad ? 1 : 0);
