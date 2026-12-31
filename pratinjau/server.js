// Pratinjau di samping chat: server asli (src/) dijalankan di dalam browser, dengan data contoh yang hilang saat halaman dimuat ulang.
import worker from '../src/worker.js';
import { write } from '../src/write.js';
import { checkin } from '../src/quiz.js';
import { add, tidy } from '../src/photo.js';
import { cast } from '../src/show.js';
import * as live from '../src/live.js';
import { SOAL } from './soal.js';
import { SABUK } from './sabuk.js';
import { sha, today, nowLocal } from '../src/util.js';

// ---- pengganti D1
const d1 = (raw) => {
  const run = (sql, args) => {
    const st = raw.prepare(sql), results = [];
    try { if (args.length) st.bind(args.map((a) => (a === undefined ? null : typeof a === 'boolean' ? +a : a))); while (st.step()) results.push(st.getAsObject()); } finally { st.free(); }
    return { results, meta: { changes: raw.getRowsModified() } };
  };
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), exec: () => run(sql, args), all: async () => run(sql, args), run: async () => run(sql, args), first: async () => run(sql, args).results[0] || null });
  return { prepare: (sql) => stmt(sql), batch: async (list) => { raw.run('BEGIN'); try { const r = list.map((s) => s.exec()); raw.run('COMMIT'); return r; } catch (e) { raw.run('ROLLBACK'); throw e; } } };
};

// AI asli hanya ada di Cloudflare. Di sini soalnya sekadar kalimat dari materi yang dibuang satu katanya, supaya alurnya bisa dicoba.
const kunci = new Map(), aiContoh = { run: async (model, o) => {
  await wait(1800); const user = o.messages[1].content;
  if (kunci.size && /\n1\. /.test(user.split('</MATERI>')[1])) return { response: { jawaban: [...user.split('</MATERI>')[1].matchAll(/(?:^|\n)(\d+)\. (.+)\nA\. (.+)\nB\. (.+)\nC\. (.+)\nD\. (.+)/g)].map((m) => ({ no: +m[1], huruf: 'ABCD'[m.slice(3).indexOf(kunci.get(m[2]))] || 'X' })).map((x, i, a) => (a.length > 3 && i === 3 ? { ...x, huruf: 'X' } : x)) } };
  const [text, old = ''] = user.replace('<MATERI>', '').split('</MATERI>'), lines = [...new Set(text.split('\n').map((x) => x.trim()).filter((x) => x.split(' ').length > 2))], words = [...new Set(text.match(/[A-Za-z]{5,}/g) || [])], soal = [];
  for (const l of lines) { const w = (l.match(/[A-Za-z]{5,}/g) || []).pop(); if (!w || soal.length >= 7) continue; const q = `[Contoh] Lengkapi: ${l.replace(w, '____')}`; if (old.includes(q.slice(0, 200)) || words.length < 4) continue; kunci.set(q, w); soal.push({ pertanyaan: q, jawaban_benar: w, jawaban_salah: words.filter((x) => x.toLowerCase() !== w.toLowerCase()).slice(soal.length, soal.length + 3), level: ['Dasar', 'Menengah', 'Lanjut'][soal.length % 3], topik: 'Contoh pratinjau', pembahasan: 'Soal contoh pratinjau. Di aplikasi asli dibuat oleh AI.', kutipan: l }); }
  return { response: { soal } };
} };
let env, role = 'master';
const tokens = {}, ORIGIN = 'https://pratinjau.lokal';
const call = async (path, method, body, token) => {
  const h = { cookie: token ? '__Host-eu=' + token : '', origin: ORIGIN };
  const r = await worker.fetch({ url: ORIGIN + path, method, headers: { get: (k) => h[k.toLowerCase()] || null }, json: async () => JSON.parse(body), text: async () => String(body) }, env);
  const set = r.headers['set-cookie']; return { r, cookie: set && (/=([0-9a-f]{64});/.exec(set) || [])[1] };
};

// ---- gambar contoh: wajah kartun, bukan foto orang
const FACE = ['#F5DCC3', '#D9A679', '#B97F56'], BG = ['#BFE1FF', '#FFE2C7', '#FFF0B8', '#D7E3F7'];
export const face = (n, blink) => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 480;
  const dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  x.fillStyle = BG[n % 4]; x.fillRect(0, 0, 480, 480); x.fillStyle = '#0076F9'; x.beginPath(); x.ellipse(240, 480, 170, 130, 0, 0, 7); x.fill();
  dot(240, 215, 122, '#2B211C'); dot(240, 240, 108, FACE[n % 3]); x.fillStyle = '#0059BA'; x.fillRect(128, 128, 224, 46); x.fillRect(110, 168, 260, 14);
  if (blink) { x.fillStyle = '#191919'; x.fillRect(188, 236, 28, 5); x.fillRect(264, 236, 28, 5); } else { dot(202, 238, 11, '#191919'); dot(278, 238, 11, '#191919'); }
  x.lineWidth = 8; x.lineCap = 'round'; x.strokeStyle = '#191919'; x.beginPath(); x.arc(240, 268, 40, 0.35, 2.8); x.stroke(); return c;
};
const jpg = (n) => face(n).toDataURL('image/jpeg', 0.6).split(',')[1];

// ---- data contoh (semua nama karangan)
const O = 'OUT-KRANGGAN', MASTER = { id: 'MT-01', name: 'Master Trainer', role: 'master_trainer', outletId: null };
const TEAM = { [O]: ['Raka Contoh', 'Sinta Contoh', 'Bagas Contoh', 'Dewi Contoh', 'Yoga Contoh'], 'OUT-MARGONDA': ['Tari Contoh', 'Ilham Contoh', 'Nadia Contoh', 'Fajar Contoh'], 'OUT-BUAH_BATU': ['Galih Contoh', 'Putri Contoh', 'Rizky Contoh', 'Laras Contoh'], 'OUT-PEKAYON': ['Wulan Contoh', 'Arif Contoh', 'Citra Contoh', 'Bayu Contoh'] };
export const PEOPLE = { store: { id: 'CTH-01', name: 'Raka Contoh', role: 'store_trainer', outletId: O }, crew: { id: 'CTH-02', name: 'Sinta Contoh', role: 'staff', outletId: O }, manager: { id: 'PGL-01', name: 'Manager Contoh' } };
const day = (n) => new Date(Date.parse(today()) + n * 864e5).toISOString().slice(0, 10);
const seed = async (db) => {
  tokens.master = (await call('/api/setup', 'POST', JSON.stringify({ code: env.SETUP_KEY, id: MASTER.id, name: MASTER.name, key: '0'.repeat(64) }))).cookie;
  const ops = [], put = (coll, d, restore) => ops.push({ coll, id: d.id, data: d, restore }), flush = async () => { await write(db, MASTER, ops.splice(0)); };
  const outlets = Object.fromEntries((await db.prepare(`SELECT id, data FROM docs WHERE coll = 'outlets'`).all()).results.map((r) => [r.id, JSON.parse(r.data)]));
  SABUK.forEach((j) => put('jobs', j));
  const lolos = (belt, skip) => { const l = SABUK.filter((j) => j.kind === 'belt').slice(0, ['Putih', 'Kuning', 'Merah', 'Hitam'].indexOf(belt) + 1).flatMap((j) => j.skills); return Object.fromEntries(l.slice(0, Math.max(0, l.length - skip)).map((x) => [x.id, day(-20)])); };
  const crew = {}; let n = 0; const sabuk = (o, i) => (o === O && (i === 0 || i === 3) ? 'Hitam' : ['Merah', 'Putih', 'Kuning', 'Putih', 'Kuning'][i]);
  for (const [o, names] of Object.entries(TEAM)) {
    crew[o] = names.map((name, i) => { const id = 'CTH-' + String(++n).padStart(2, '0'); put('staff', { id, name, outletId: o, workType: ['Barista', 'Barista', 'Kitchen', 'Waiters', 'Barista'][i], belt: sabuk(o, i), active: true, skills: lolos(sabuk(o, i), sabuk(o, i) === 'Hitam' ? (i ? 0 : 2) : (n * 7) % 5) }); return id; });
    put('outlets', { ...outlets[o], storeTrainerIds: [crew[o][0]] }, true); // sebagian trainer contoh belum memenuhi syarat
  }
  const slide = (title, ...bullets) => ({ title, bullets, notes: '', imageId: null });
  // contoh slide dengan tata letak asli, bentuknya sama dengan hasil baca PowerPoint
  const tl = (t, s, c, b = 1, a) => ({ p: [{ r: [{ s, c, f: 'Arial', b, t }], a, l: 1 }], m: [4, 4, 4, 4] }), kotak = (x, y, w, h, f, big, head, desc, c) => [{ x, y, w, h, f, q: 6 }, { x: x + 16, y: y + 14, w: w - 30, h: 60, t: tl(big, 50, c) }, { x: x + 16, y: y + h - 96, w: w - 30, h: 30, t: tl(head, 20, c) }, { x: x + 16, y: y + h - 64, w: w - 30, h: 54, t: tl(desc, 14, c, 0) }];
  const asli = (sl, label, ...e) => ({ ...sl, art: { h: 562.5, bg: '#FAF7F2', e: [{ x: 66, y: 48, w: 860, h: 26, t: tl(label, 14, '#0076F9') }, { x: 66, y: 80, w: 860, h: 60, t: tl(sl.title, 40, '#191919') }, ...e.flat()] } });
  put('materi', { id: 'MAT-1', title: 'Dasar Espresso', description: 'Takaran, gilingan, dan waktu ekstraksi.', category: 'Outlet Technical', type: 'slide', durationMin: 45, status: 'Published', version: 1, slides: [{ ...slide('Dasar Espresso', 'Materi contoh untuk pratinjau'), art: { h: 562.5, bg: '#FFFFFF', e: [{ x: 0, y: 0, w: 42, h: 562.5, f: '#0076F9' }, { x: 100, y: 190, w: 840, h: 80, t: tl('Dasar Espresso', 60, '#0076F9', 1, 'c') }, { x: 100, y: 280, w: 840, h: 44, t: tl('Materi contoh untuk pratinjau', 26, '#F47920', 1, 'c') }] } },
    asli(slide('Tiga hal yang dijaga', 'Takaran kopi: timbang setiap kali', 'Ukuran gilingan: halus dan rata', 'Waktu ekstraksi: catat hasilnya'), 'DASAR ESPRESSO', kotak(66, 165, 280, 340, '#0076F9', '1', 'Takaran kopi', 'Timbang setiap kali.', '#FFFFFF'), kotak(360, 165, 280, 340, '#F47920', '2', 'Ukuran gilingan', 'Halus dan rata.', '#191919'), kotak(654, 165, 280, 340, '#EFB918', '3', 'Waktu ekstraksi', 'Catat hasilnya.', '#191919')),
    slide('Kalau rasanya asam', 'Gilingan dibuat lebih halus', 'Ulangi dan catat hasilnya')] });
  put('materi', { id: 'MAT-2', title: 'Keamanan Pangan', description: 'Label, FIFO, dan suhu simpan.', category: 'Mandatory', type: 'slide', durationMin: 60, status: 'Published', version: 1, slides: [slide('Keamanan Pangan', 'Materi contoh untuk pratinjau'), slide('Aturan utama', 'Beri label tanggal', 'Bahan lama keluar lebih dulu')] });
  const sess = (id, o, title, category, date, status, x) => put('sessions', { id, title, category, outletId: o, batch: 'Batch 1', date, startTime: ['09:00', '13:30', '15:00'][id.charCodeAt(1) % 3], durationHours: 2, trainerId: crew[o][0], trainerName: TEAM[o][0], trainerLevel: 'Store', code: 'BK-' + id, status, proof: 'Selfie Crew', notes: '', materiId: null, expected: crew[o], ...x });
  const att = (sid, p, date, status, score, old) => put('att', { id: sid + '__' + p, sid, staffId: p, status, checkIn: status === 'Hadir' ? date + 'T09:0' + (p.charCodeAt(5) % 9) + ':00' : null, score, ...(old && { photoId: 'F-lama-' + sid + p }) }, !!old);
  const topics = [['Kebersihan Bar', 'Mandatory'], ['Latte Art Dasar', 'Outlet Technical'], ['Layanan Pelanggan', 'Generic & External'], ['Keamanan Pangan', 'Mandatory'], ['Manual Brew', 'Outlet Technical']];
  for (let i = 0; i < 20; i++) {
    const o = Object.keys(TEAM)[i % 4], id = 'P' + (i + 1), date = day(-12 - i * 15), [t, c] = topics[i % 5]; sess(id, o, t, c, date, 'Terverifikasi');
    crew[o].forEach((p, k) => { const absent = k && (i * 3 + k) % 9 === 0; att(id, p, date, absent ? 'Izin' : 'Hadir', !k || absent ? null : 55 + ((i * 17 + k * 23) % 10) * 5, date < day(-90) && k && !absent); });
  }
  SOAL.forEach((x) => put('quiz', x));
  const jam = nowLocal().slice(11, 13) + ':00'; // sesi hari ini selalu sedang berjalan
  sess('H1', O, 'Kalibrasi Espresso', 'Outlet Technical', today(), 'Terjadwal', { startTime: jam, materiId: 'MAT-1' });
  // soal materinya belum ada: untuk mencoba peringatan sebelum post-test
  sess('H3', O, 'Kebersihan & Suhu Simpan', 'Mandatory', today(), 'Terjadwal', { startTime: jam, materiId: 'MAT-2', expected: crew[O].slice(2) });
  crew[O].slice(2, 4).forEach((c) => att('H3', c, today(), 'Hadir', null));
  sess('H2', 'OUT-MARGONDA', 'Keamanan Pangan', 'Mandatory', today(), 'Terjadwal', { startTime: jam, materiId: 'MAT-2' });
  sess('L1', O, 'Kebersihan Bar Lanjutan', 'Mandatory', day(-4), 'Ditolak', { rejectReason: 'Foto trainer buram, tolong ambil ulang.' });
  sess('N1', O, 'Layanan Pelanggan', 'Generic & External', day(6), 'Terjadwal'); sess('N2', 'OUT-BUAH_BATU', 'Manual Brew', 'Outlet Technical', day(9), 'Terjadwal');
  put('tna', { id: 'TNA-1', topic: 'Latte art untuk crew baru', outletId: O, requesterId: 'CTH-01', requesterName: 'Raka Contoh', priority: 'High', status: 'Pending', date: day(-1) });
  put('tna', { id: 'TNA-2', topic: 'Menangani komplain ojol', outletId: 'OUT-MARGONDA', requesterId: 'CTH-06', requesterName: 'Tari Contoh', priority: 'Medium', status: 'Pending', date: day(-3) });
  [['CTH-02', 'Putih', 300], ['CTH-03', 'Kuning', 200], ['CTH-05', 'Kuning', 25], ['CTH-08', 'Kuning', -10]].forEach(([p, belt, left], i) => put('certs', { id: 'CRT-' + i, staffId: p, certType: 'Verified Staff Belt', belt, issued: day(left - 365), expires: day(left), by: 'Master Trainer Contoh', byRole: 'Master Trainer' }));
  // rapot contoh: semester lalu untuk outlet Kranggan, semester ini baru Sinta (selesai) dan Bagas (sebagian). Nilainya karangan
  const smt = today().slice(0, 4) + (today().slice(5, 7) > '06' ? '-2' : '-1'), lalu = smt.endsWith('2') ? smt.slice(0, 5) + '1' : +smt.slice(0, 4) - 1 + '-2';
  const bagian = (n, h) => ((SABUK.find((j) => j.name === n) || { sections: [] }).sections.find((x) => x.h === h) || { rows: [] }).rows, sikap = bagian('Barista', 'Perilaku kerja');
  const butir = (n) => [...bagian(n, 'Kompetensi').map((r) => ({ c: 'K-' + r.t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'), t: r.t, g: 'Kompetensi', n: +/level (\d)/i.exec(r.d)[1] })), ...sikap.map((r) => ({ c: r.t.split(' ')[0], t: r.t.slice(r.t.indexOf(' ') + 1), g: r.d.split(' • ')[0], n: +r.d.slice(-1) }))];
  const ajar = bagian('Store Trainer', 'Cara mengajar').map((r) => ({ c: 'T-' + r.t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'), t: r.t, g: 'Cara Mengajar', n: +/level (\d)/i.exec(r.d)[1] }));
  const jab = (p) => ops.find((x) => x.coll === 'staff' && x.id === p).data.workType, profil = (w) => (w === 'Waiters' && SABUK.some((j) => j.name === 'Waitress') ? 'Waitress' : SABUK.some((j) => j.name === w) ? w : 'Barista');
  const rapot = (p, period, seed, isi = 99, note = '') => put('rapot', { id: p + '__' + period, staffId: p, period, job: jab(p), note, items: [...butir(profil(jab(p))), ...(p === PEOPLE.store.id ? ajar : [])].map((x, i) => ({ ...x, v: i < isi ? Math.max(1, Math.min(4, x.n + [0, -1, 0, 1, 0, -1][(i * seed + seed) % 6])) : null })) });
  if (sikap.length) { crew[O].forEach((p, i) => rapot(p, lalu, i + 1)); rapot('CTH-02', smt, 5, 99, 'Contoh catatan: area bar sudah rapi. Berikutnya latih kecepatan saat ramai.'); rapot('CTH-03', smt, 3, 10); }
  put('inbox', { id: 'INB-1', to: 'role:master_trainer', subject: 'Usulan training: Latte art untuk crew baru', body: 'Raka Contoh (Kranggan) mengusulkan training ini.', ts: new Date().toISOString(), link: 'tna/TNA-1' }, true);
  put('inbox', { id: 'INB-2', to: 'outlet:' + O, subject: 'Sesi baru: Layanan Pelanggan', body: 'Training baru dari Master Trainer untuk outletmu.', ts: new Date().toISOString(), link: 'sessions/N1' }, true);
  if (sikap.length) put('inbox', { id: 'INB-4', to: 'staff:CTH-02', subject: 'Rapotmu sudah siap', body: 'Lihat perkembangan dan yang masih perlu dilatih di halaman Rapot Saya.', ts: new Date().toISOString(), link: 'rapot' }, true);
  put('inbox', { id: 'INB-3', to: 'staff:CTH-02', subject: 'Training untukmu: Layanan Pelanggan', body: 'Training baru dari Master Trainer.', ts: new Date().toISOString(), link: 'sessions/N1' }, true);
  await flush(); await tidy(db); // selfie yang lebih dari 3 bulan sudah dihapus otomatis
  await checkin(db, { ...PEOPLE.crew, id: 'CTH-03', name: 'Bagas Contoh' }, { sid: 'H1', photo: jpg(1) });
  await checkin(db, { ...PEOPLE.crew, id: 'CTH-04', name: 'Dewi Contoh' }, { sid: 'H1', photo: jpg(2) });
  await add(db, { id: 'CTH-06', name: 'Tari Contoh', role: 'store_trainer', outletId: 'OUT-MARGONDA' }, 'H2', jpg(5));
  // semua akun aktif kecuali Yoga, supaya tanda "akun belum aktif" terlihat
  for (const id of Object.values(crew).flat()) if (id !== 'CTH-05') await db.prepare(`INSERT INTO users (id, role, hash, salt) VALUES (?, 'crew', 'x', 'x')`).bind(id).run();
  await db.prepare(`INSERT INTO users (id, role, name, hash, salt) VALUES ('PGL-01', 'manager', 'Manager Contoh', 'x', 'x')`).run();
  for (const [k, me] of Object.entries(PEOPLE)) {
    tokens[k] = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await db.prepare('INSERT INTO logins (token, user_id, exp) VALUES (?, ?, ?)').bind(await sha(tokens[k]), me.id, Date.now() + 864e5).run();
  }
};

// ---- lawan main post-test: crew lain ikut menjawab; saat kamu jadi crew, trainernya juga otomatis
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), bots = new Set();
const play = async (sid) => {
  if (bots.has(sid)) return; bots.add(sid);
  const db = env.DB, s = JSON.parse((await db.prepare(`SELECT data FROM docs WHERE coll = 'sessions' AND id = ?`).bind(sid).first()).data);
  const boss = { id: s.trainerId, name: s.trainerName, role: 'store_trainer', outletId: s.outletId }, auto = role === 'crew', act = (r, a) => live.host(db, boss, sid, { act: a, round: r.round, qi: r.phase === 'lobby' ? -1 : r.qi });
  try {
    if (auto) { await wait(2500); await live.host(db, boss, sid, { act: 'open' }); }
    const here = (await db.prepare(`SELECT a.staff_id id, s.data FROM docs a JOIN docs s ON s.coll = 'staff' AND s.id = a.staff_id WHERE a.coll = 'att' AND a.ref = ? AND a.deleted = 0 AND json_extract(a.data, '$.status') = 'Hadir' AND json_extract(a.data, '$.score') IS NULL`).bind(sid).all()).results.map((r) => ({ id: r.id, name: JSON.parse(r.data).name, role: 'staff', outletId: s.outletId })).filter((p) => p.id !== boss.id && !(auto && p.id === PEOPLE.crew.id));
    for (const p of here) { await wait(900); await live.join(db, p, sid).catch(() => {}); }
    let seen = -1, open = 0;
    for (;;) {
      await wait(400); const r = await live.state(db, boss, sid); if (['none', 'done'].includes(r.phase)) break;
      if (r.phase === 'lobby') { if (r.names.includes(PEOPLE.crew.name)) open += 400; if (auto && open >= 3000) await act(r, 'start').catch(() => {}); continue; }
      if (r.phase === 'q' && r.qi !== seen) {
        seen = r.qi; const key = JSON.parse((await db.prepare('SELECT qs FROM live WHERE sid = ? AND round = ?').bind(sid, r.round).first()).qs)[r.qi].key.split(',');
        here.forEach((p) => setTimeout(() => live.answer(db, p, sid, { round: r.round, qi: r.qi, ans: Math.random() < 0.75 ? key : ['A'] }).catch(() => {}), r.wait + 2000 + Math.random() * 6000));
      }
      if (r.phase === 'reveal' && auto) { await wait(5000); await act(r, 'next').catch(() => {}); }
    }
  } catch (e) { console.warn(e.message); } finally { bots.delete(sid); }
};

// saat kamu jadi crew, trainernya membawakan materi otomatis lalu membuka post-test
const teach = async (sid) => {
  if (bots.has('t' + sid)) return; bots.add('t' + sid);
  const db = env.DB, get = async (c, id) => JSON.parse((await db.prepare('SELECT data FROM docs WHERE coll = ? AND id = ?').bind(c, id).first()).data), s = await get('sessions', sid), boss = { id: s.trainerId, name: s.trainerName, role: 'store_trainer', outletId: s.outletId };
  try { if (!s.materiId) return; const m = await get('materi', s.materiId); await wait(4000); for (let i = 0; i < m.slides.length; i++) { await cast(db, boss, { sid, mid: s.materiId, idx: i }); await wait(5000); } await cast(db, boss, { sid, off: true }); await wait(3000); if (role === 'crew') play(sid); } catch (e) { console.warn(e.message); }
};
export const start = async () => {
  const SQL = await window.initSqlJs(); env = { DB: d1(new SQL.Database()), SETUP_KEY: 'pratinjau-saja', AI: aiContoh };
  await call('/api/status', 'GET'); await seed(env.DB);
};
export const as = (r) => { role = r; };
export const api = async (path, opts) => {
  if (path.startsWith('/api/show?') && role === 'crew') teach(new URL(ORIGIN + path).searchParams.get('sid'));
  const { r, cookie } = await call(path, opts.method || 'GET', opts.body, tokens[role]); if (cookie) tokens[role] = cookie;
  if (r.status === 200) {
    const sid = path.startsWith('/api/live?') ? new URL(ORIGIN + path).searchParams.get('sid') : null, b = path === '/api/live-host' ? JSON.parse(opts.body) : null;
    if (role === 'crew' && sid && JSON.parse(r.body).phase === 'none') play(sid); if (b && b.act === 'open') play(b.sid);
  }
  return new window.Response(r.body, { status: r.status, headers: { 'content-type': r.headers['content-type'] || 'text/plain' } });
};
