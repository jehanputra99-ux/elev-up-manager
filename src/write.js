// Pemeriksaan tulis: setiap perubahan dicek ulang di server, apa pun yang dikirim HP.
import { need, Fail, today } from './util.js';
import { getDocs, queryDocs, save } from './db.js';
import { drop } from './photo.js';

const CATS = ['Mandatory', 'Generic & External', 'Outlet Technical', 'Certification'], BELTS = ['Putih', 'Kuning', 'Merah', 'Hitam'];
const COLLS = ['sessions', 'staff', 'certs', 'tna', 'att', 'outlets', 'inbox', 'audit', 'materi', 'quiz', 'profiles', 'jobs', 'rapot'];
const LEVEL = [1, 2, 3, 4], semester = () => today().slice(0, 4) + (today().slice(5, 7) > '06' ? '-2' : '-1');
const S_STATUS = ['Terjadwal', 'Pending', 'Terverifikasi', 'Ditolak'], A_STATUS = ['Hadir', 'Izin', 'Tidak Hadir'];
export const isId = (v) => typeof v === 'string' && /^[\w.-]{1,80}$/.test(v);
const str = (v, max = 300) => typeof v === 'string' && v.length <= max;
const opt = (v, max) => v == null || str(v, max);
const date = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const ids = (v) => Array.isArray(v) && v.length <= 1000 && v.every(isId);

const photos = (v) => v == null || (Array.isArray(v) && v.length <= 10 && v.every((p) => p && isId(p.id) && str(p.at, 40) && opt(p.by) && opt(p.byId, 80)));

// skill sabuk yang sudah lolos uji praktik: { kode skill: tanggal lolos }
const passed = (v) => v == null || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 200 && Object.entries(v).every(([k, x]) => isId(k) && date(x)));
const list = (v, max, ok) => Array.isArray(v) && v.length <= max && v.every((x) => x && typeof x === 'object' && ok(x));

// tata letak asli satu slide PowerPoint; warna dan ukurannya diperiksa lagi saat ditampilkan (web/js/slide.js)
const art = (v) => v == null || (typeof v === 'object' && !Array.isArray(v) && num(v.h, 100, 5000) && list(v.e, 400, (x) => x.i == null || isId(x.i)));

const SHAPE = {
  sessions: (d) => str(d.title) && d.title.trim().length >= 3 && CATS.includes(d.category) && isId(d.outletId) && date(d.date) && num(d.durationHours, 0.25, 24) && S_STATUS.includes(d.status) && ids(d.expected)
    && opt(d.batch, 40) && (d.startTime == null || (typeof d.startTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(d.startTime))) && opt(d.trainerName) && opt(d.trainerLevel, 20) && opt(d.code, 40) && opt(d.proof, 100) && opt(d.notes, 2000) && opt(d.materiId, 80) && (d.presentations == null || Array.isArray(d.presentations)) && opt(d.trainerId, 80) && photos(d.photos),
  att: (d) => isId(d.sid) && isId(d.staffId) && d.id === d.sid + '__' + d.staffId && A_STATUS.includes(d.status) && (d.score == null || (num(d.score, 0, 100) && d.status === 'Hadir')) && opt(d.checkIn, 40) && opt(d.photoId, 80) && (d.quiz == null || (typeof d.quiz === 'object' && ['round', 'rank', 'of', 'pts', 'ok', 'total'].every((k) => num(d.quiz[k], 0, 1e6)))),
  staff: (d) => str(d.name) && d.name.trim() && isId(d.outletId) && (d.belt == null || BELTS.includes(d.belt)) && opt(d.workType, 60) && opt(d.email) && opt(d.photoId, 80) && (d.active == null || typeof d.active === 'boolean') && passed(d.skills),
  certs: (d) => isId(d.staffId) && str(d.certType, 100) && date(d.issued) && date(d.expires) && opt(d.belt, 20) && opt(d.by) && opt(d.byRole, 60),
  tna: (d) => str(d.topic) && d.topic.trim().length >= 3 && isId(d.outletId) && ['Low', 'Medium', 'High'].includes(d.priority) && ['Pending', 'Approved', 'Rejected'].includes(d.status) && date(d.date),
  outlets: (d) => str(d.name) && d.name.trim() && str(d.areaId, 40) && d.areaId && (d.storeTrainerIds == null || ids(d.storeTrainerIds)),
  inbox: (d) => str(d.to, 100) && str(d.subject) && opt(d.body, 2000) && str(d.ts, 40) && (d.link == null || /^[a-z]{1,20}(\/[\w.-]{1,80})?$/.test(d.link)),
  audit: (d) => str(d.action) && opt(d.target) && opt(d.detail, 2000),
  materi: (d) => str(d.title) && CATS.includes(d.category) && ['slide', 'pdf', 'link'].includes(d.type) && ['Published', 'Draft', 'Archived'].includes(d.status) && (d.slides == null || (list(d.slides, 1000, (x) => art(x.art)))) && (!d.linkUrl || /^https:\/\//.test(d.linkUrl)),
  profiles: (d) => str(d.name) && d.name.trim() && opt(d.department, 100) && opt(d.position, 100) && opt(d.joined, 40) && opt(d.photoId, 80),
  // jobs: profil & skill tiap sabuk (kind belt), profil jabatan (kind role), dan struktur organisasi (kind org)
  jobs: (d) => str(d.name, 100) && d.name.trim() && typeof d.published === 'boolean' && (d.kind === 'belt'
    ? BELTS.includes(d.name) && d.id === 'BELT-' + d.name && opt(d.span, 200) && opt(d.goal, 500) && list(d.skills, 60, (x) => isId(x.id) && str(x.name) && x.name.trim() && opt(x.need)) && (d.heroId == null || isId(d.heroId)) && opt(d.heroAt, 40)
    : d.kind === 'org' ? d.id === 'ORG' && list(d.nodes, 200, (x) => str(x.b, 100) && str(x.t, 100) && x.t.trim() && opt(x.up, 100) && opt(x.s, 200))
    : d.kind === 'role' && list(d.sections, 20, (x) => str(x.h, 100) && list(x.rows, 60, (r) => str(r.t) && opt(r.d, 1000)))),
  // rapot: penilaian perilaku satu orang untuk satu semester. Tiap butir membawa kalimat dan level wajibnya, jadi rapot lama tidak berubah saat profil jabatan diganti
  rapot: (d) => isId(d.staffId) && typeof d.period === 'string' && /^20\d{2}-[12]$/.test(d.period) && d.id === d.staffId + '__' + d.period && opt(d.job, 100) && opt(d.note, 1000)
    && list(d.items, 60, (x) => isId(x.c) && str(x.t) && x.t && str(x.g, 60) && x.g && LEVEL.includes(x.n) && (x.v == null || LEVEL.includes(x.v))) && d.items.length > 0 && new Set(d.items.map((x) => x.c)).size === d.items.length,
  quiz: (d) => CATS.includes(d.kategori) && str(d.pertanyaan, 3000) && str(d.jawaban, 20) && opt(d.materiId, 80) && opt(d.sumber, 600) && (d.draf == null || typeof d.draf === 'boolean') && (d.ragu == null || typeof d.ragu === 'boolean') && opt(d.alasan, 200),
};
const LABEL = { sessions: 'Sesi', att: 'Presensi', staff: 'Crew', certs: 'Sertifikat', tna: 'TNA', outlets: 'Outlet', inbox: 'Pesan', audit: 'Audit', materi: 'Materi', quiz: 'Soal', profiles: 'Profil trainer', jobs: 'Profil sabuk', rapot: 'Rapot' };
const trainers = (o) => (Array.isArray(o.storeTrainerIds) ? o.storeTrainerIds : o.storeTrainerId ? [o.storeTrainerId] : []);
export const isTrainerOf = (o, id) => !!o && trainers(o).includes(id);

export const write = async (db, me, ops) => {
  need(me.role !== 'staff', 'Akunmu tidak bisa mengubah data ini.', 403);
  need(Array.isArray(ops) && ops.length > 0 && ops.length <= 400, 'Permintaan tidak valid.');
  const master = me.role === 'master_trainer', keys = [], seen = new Set();
  const want = (c, id) => { const k = c + '/' + id; if (isId(id) && !seen.has(k)) { seen.add(k); keys.push([c, id]); } };
  if (!master && isId(me.outletId) && ops.some((o) => o && o.coll === 'sessions')) want('outlets', me.outletId); // untuk membedakan crew dari trainernya
  ops.forEach((o) => {
    need(o && COLLS.includes(o.coll) && isId(o.id) && o.data && typeof o.data === 'object' && !Array.isArray(o.data), 'Permintaan tidak valid.');
    want(o.coll, o.id);
    if (o.coll === 'att') want('sessions', o.id.split('__')[0]);
    if (o.coll === 'certs' || o.coll === 'rapot') want('staff', o.data.staffId);
    if (o.data.outletId) want('outlets', o.data.outletId);
  });
  const cur = await getDocs(db, keys);
  // ID Master Trainer dan pengelola tidak boleh dipakai crew: kode aktivasi crew itu akan membuka akun mereka
  const fresh = ops.filter((o) => o.coll === 'staff' && !o.data.deleted && (cur.get('staff/' + o.id) || { deleted: true }).deleted).map((o) => o.id);
  if (fresh.length) { const m = await db.prepare(`SELECT id FROM users WHERE role <> 'crew' AND id IN (SELECT upper(value) FROM json_each(?)) LIMIT 1`).bind(JSON.stringify(fresh)).first(); need(!m, `ID ${m && m.id} sudah dipakai akun pengelola. Pakai ID lain untuk crew.`); }
  // Store Trainer baru: orangnya, daftar skill sabuk, dan trainer outlet lain ikut dibaca untuk mengecek syaratnya
  const add = master ? ops.filter((o) => o.coll === 'outlets' && !o.data.deleted && o.restore !== true).flatMap((o) => { const was = cur.get('outlets/' + o.id), l = trainers(o.data); return Array.isArray(l) ? l.filter((id) => isId(id) && !(was && !was.deleted && trainers(was.d).includes(id))) : []; }) : [];
  const serving = new Set();
  if (add.length) {
    const n = keys.length; add.forEach((id) => want('staff', id)); BELTS.forEach((b) => want('jobs', 'BELT-' + b));
    (await getDocs(db, keys.slice(n))).forEach((v, k) => cur.set(k, v)); (await queryDocs(db, `coll = 'outlets'`)).forEach((r) => trainers(r.d).forEach((id) => serving.add(id)));
  }
  // salinan kerja: operasi berikutnya dalam satu kiriman melihat hasil operasi sebelumnya
  const now = new Map(); cur.forEach((v, k) => now.set(k, v.deleted ? null : v.d));
  const at = (c, id) => now.get(c + '/' + id) || null;
  const out = new Map();
  const put = (coll, id, d, idx) => { d = { ...d, id, _ts: Date.now() }; now.set(coll + '/' + id, d.deleted ? null : d); out.set(coll + '/' + id, { coll, id, d, ...idx }); };

  for (const op of ops) {
    const { coll, id } = op, prev = at(coll, id), stored = cur.get(coll + '/' + id), restore = master && !me.manager && op.restore === true; // pemulihan bisa menulis ulang jejak audit
    if (coll === 'audit' && stored) { if (restore) continue; throw new Fail(403, 'Jejak audit tidak bisa diubah atau dihapus.'); }
    if (op.base != null && !out.has(coll + '/' + id) && op.base !== (stored ? stored.seq : 0)) throw new Fail(409, `${LABEL[coll]} ini baru saja diubah orang lain. Data terbaru sudah dimuat, silakan ulangi.`);
    let d = { ...op.data, id };
    if (!master && stored && stored.deleted && coll !== 'att') throw new Fail(403, 'Data ini sudah dihapus Master Trainer.');

    if (d.deleted) {
      if (!stored) continue;
      if (!master) {
        const s = coll === 'att' && at('sessions', id.split('__')[0]);
        need(s && s.outletId === me.outletId && s.status !== 'Terverifikasi', 'Hanya Master Trainer yang bisa menghapus data ini.', 403);
        need(!stored.d.photoId, 'Crew ini sudah absen selfie. Hanya Master Trainer yang bisa membatalkannya.', 403);
      }
      const o = stored.d; put(coll, id, { deleted: true }, { outlet: coll === 'att' ? (at('sessions', o.sid) || {}).outletId : o.outletId, staff: o.staffId, ref: coll === 'att' ? o.sid : null });
      continue;
    }

    if (!master) d = await asTrainer(coll, d, prev);
    need(SHAPE[coll](d), `${LABEL[coll]} ${id} tidak lengkap atau isinya tidak valid.`);

    if (coll === 'sessions') {
      const o = at('outlets', d.outletId); need(o, 'Outlet tidak ditemukan.'); d.areaId = o.areaId;
      d.code = String(d.code || '').toUpperCase();
      if (master && !restore && (!prev || prev.status !== d.status) && ['Terverifikasi', 'Ditolak'].includes(d.status)) { d.reviewedBy = me.name; d.reviewedAt = today(); }
      put(coll, id, d, { outlet: d.outletId, ref: d.code });
      // sesi pindah outlet: hak baca presensinya ikut pindah
      if (prev && prev.outletId !== d.outletId) (await queryDocs(db, `coll = 'att' AND ref = ?`, id)).forEach((r) => { if (!out.has('att/' + r.id)) { cur.set('att/' + r.id, r); put('att', r.id, r.d, { outlet: d.outletId, staff: r.d.staffId, ref: id }); } });
    } else if (coll === 'att') {
      const s = at('sessions', d.sid); need(s, 'Sesi tidak ditemukan.');
      // poin & peringkat post-test hanya ditulis server (live.js); mengosongkan skor ikut menghapusnya
      if (!restore) { delete d.photoId; if (prev && prev.photoId) d.photoId = prev.photoId; delete d.photoOld; if (prev && prev.photoOld && d.status === 'Hadir') d.photoOld = true; } // selfie hanya dari crew sendiri (quiz.js)
      if (!restore) { delete d.quiz; if (prev && prev.quiz && d.score != null) d.quiz = prev.quiz; }
      put(coll, id, d, { outlet: s.outletId, staff: d.staffId, ref: d.sid });
    } else if (coll === 'staff') {
      need(at('outlets', d.outletId), 'Outlet tidak ditemukan.'); put(coll, id, d, { outlet: d.outletId });
      if (prev && prev.outletId !== d.outletId) (await queryDocs(db, `coll = 'certs' AND staff_id = ?`, id)).forEach((r) => { if (!out.has('certs/' + r.id)) { cur.set('certs/' + r.id, r); put('certs', r.id, r.d, { outlet: d.outletId, staff: id }); } });
    } else if (coll === 'certs') {
      const s = at('staff', d.staffId); need(s, 'Crew tidak ditemukan.');
      // nama penerbit di sertifikat dari akun yang membuatnya, tidak bisa diisi dari HP
      if (!restore) { delete d.by; delete d.byRole; const w = prev || { by: me.name, byRole: me.manager ? 'Pengelola Training' : 'Master Trainer' }; if (w.by) { d.by = w.by; d.byRole = w.byRole; } }
      put(coll, id, d, { outlet: s.outletId, staff: d.staffId });
    } else if (coll === 'rapot') {
      need(at('staff', d.staffId), 'Crew tidak ditemukan.'); need(restore || d.period <= semester(), 'Semester ini belum berjalan.');
      if (!restore) { d.by = me.name; d.at = today(); }
      // crew baru menerima rapotnya setelah semua butir dinilai (sync.js hanya mengirim yang Published)
      put(coll, id, d, { staff: d.staffId, ref: d.items.every((x) => x.v != null) ? 'Published' : 'Draft' });
    } else if (coll === 'tna') { need(at('outlets', d.outletId), 'Outlet tidak ditemukan.'); put(coll, id, d, { outlet: d.outletId }); }
    else if (coll === 'outlets') {
      // yang sudah bertugas (termasuk pindah atau penggabungan outlet) tidak dicek ulang; penunjukan baru wajib memenuhi syarat
      if (!restore) trainers(d).filter((x) => !(prev && trainers(prev).includes(x)) && !serving.has(x)).forEach((x) => {
        const s = at('staff', x); need(s, 'Crew tidak ditemukan.');
        const l = BELTS.map((b) => (at('jobs', 'BELT-' + b) || {}).skills || []), all = l.flat(), ok = all.filter((k) => (s.skills || {})[k.id]).length;
        need(l[3].length, 'Daftar skill sabuk belum di-upload, jadi syarat Store Trainer belum bisa dicek.');
        need(s.belt === 'Hitam' && ok === all.length, `${s.name} belum bisa jadi Store Trainer. Syaratnya sabuk Hitam dan lolos semua ${all.length} skill. Sekarang sabuk ${s.belt || 'Putih'}, ${ok} dari ${all.length} skill lolos.`);
      });
      put(coll, id, d);
    }
    else if (coll === 'materi') put(coll, id, d, { ref: d.status });
    else if (coll === 'jobs') put(coll, id, d, { ref: d.published ? 'Published' : 'Draft' });
    else if (coll === 'inbox') put(coll, id, restore ? d : { ...d, by: me.name, ts: new Date().toISOString() }, { ref: d.to });
    else if (coll === 'audit') put(coll, id, restore ? { ...d, restored: true } : { ...d, by: me.name, byId: me.id, role: me.role, ts: new Date().toISOString() }, { staff: restore ? d.byId : me.id });
    else put(coll, id, d);
  }

  // Store Trainer hanya mengirim kolom yang memang boleh ia ubah; sisanya diambil dari data resmi.
  async function asTrainer(coll, d, prev) {
    const oid = me.outletId, no = (m) => { throw new Fail(403, m || 'Hanya Master Trainer yang bisa mengubah data ini.'); };
    if (coll === 'audit') return d;
    if (coll === 'inbox') { if (prev || !['role:master_trainer', 'outlet:' + oid].includes(d.to)) no(); return d; }
    if (coll === 'tna') { if (prev) no(); return { id: d.id, topic: d.topic, outletId: oid, requesterId: me.id, requesterName: me.name, priority: d.priority, status: 'Pending', date: today() }; }
    if (coll === 'att') {
      const s = at('sessions', d.sid);
      if (!s || s.outletId !== oid) no('Sesi ini bukan milik outletmu.');
      if (s.status === 'Terverifikasi') no('Training sudah selesai, presensinya terkunci.');
      if (!s.expected.includes(d.staffId)) no('Orang ini tidak terdaftar di sesi.');
      if (prev && (prev.photoId || prev.photoOld) && d.status !== 'Hadir') no('Crew ini sudah absen selfie. Hanya Master Trainer yang bisa membatalkannya.');
      // nilai datang dari post-test: trainer hanya bisa mengosongkannya (untuk mengulang), bukan mengisinya
      return { id: d.id, sid: d.sid, staffId: d.staffId, status: d.status, checkIn: d.checkIn || null, score: d.status !== 'Hadir' || d.score == null || !prev || prev.score == null ? null : prev.score };
    }
    if (coll !== 'sessions') no();
    if (!prev) no('Hanya Master Trainer yang bisa menjadwalkan training.');
    if (prev.outletId !== oid) no('Sesi ini bukan milik outletmu.');
    if (prev.status === 'Terverifikasi') no('Training sudah selesai dan tidak bisa diubah.');
    const next = { ...prev, materiId: isId(d.materiId) ? d.materiId : null };
    if (Array.isArray(d.presentations)) next.presentations = d.presentations.slice(-10).map((p) => ({ at: String(p.at || '').slice(0, 40), by: me.name, materiId: String(p.materiId || '').slice(0, 80), title: String(p.title || '').slice(0, 300), version: +p.version || 0, viewed: +p.viewed || 0, total: +p.total || 0, seconds: +p.seconds || 0 }));
    if (d.status !== prev.status) {
      // trainer menyelesaikan sendiri, tanpa verifikasi. Aplikasi versi lama masih mengirim 'Pending' saat mengajukan.
      if (!['Terverifikasi', 'Pending'].includes(d.status)) no('Status ini hanya bisa diubah Master Trainer.');
      need(prev.date <= today(), 'Sesi belum berlangsung.');
      const rows = new Map((await queryDocs(db, `coll = 'att' AND ref = ?`, d.id)).map((r) => [r.id, r.d]));
      out.forEach((w) => { if (w.coll === 'att') rows.set(w.id, w.d); });
      // training oleh Master Trainer boleh diikuti Store Trainer saja; selain itu harus ada crew-nya
      const o = at('outlets', oid) || {}, tr = prev.trainerLevel === 'Master' ? [] : [prev.trainerId, o.storeTrainerId, ...(o.storeTrainerIds || [])];
      need([...rows.values()].some((r) => !r.deleted && r.sid === d.id && r.status === 'Hadir' && !tr.includes(r.staffId)), 'Belum ada crew yang hadir. Minta crew Absen Selfie dulu.');
      need((prev.photos || []).length, 'Ambil foto absensi trainer dulu sebagai bukti sesi berjalan.');
      Object.assign(next, { status: 'Terverifikasi', submittedBy: me.name, submittedAt: today(), reviewedBy: null, reviewedAt: null, rejectReason: null });
    }
    return next;
  }

  const codes = [...out.values()].filter((w) => w.coll === 'sessions' && !w.d.deleted && w.ref && !(cur.get('sessions/' + w.id) || { d: {} }).d.code);
  if (codes.length) {
    const dup = await db.prepare(`SELECT 1 FROM json_each(?1) j CROSS JOIN docs d ON d.coll = 'sessions' AND d.ref = json_extract(j.value, '$[0]') AND d.id <> json_extract(j.value, '$[1]') WHERE d.deleted = 0 LIMIT 1`).bind(JSON.stringify(codes.map((w) => [w.ref, w.id]))).first();
    need(!dup, 'Kode sesi bentrok, coba simpan lagi.', 409);
  }
  const checks = [...new Map([...keys.map(([c, id]) => [c + '/' + id, [c, id]]), ...[...out.values()].map((w) => [w.coll + '/' + w.id, [w.coll, w.id]])]).entries()].map(([k, [c, id]]) => [c, id, (cur.get(k) || { seq: 0 }).seq]);
  const saved = await save(db, [...out.values()], checks);
  // presensi dihapus: selfie-nya ikut dihapus
  for (const w of out.values()) { const old = w.coll === 'att' && w.d.deleted && cur.get('att/' + w.id); if (old && old.d.photoId) await drop(db, old.d.photoId); }
  return saved;
};
