/* Elev-Up Manager — core: helpers, derived metrics. Penyimpanan data ada di store.js */
(function () {
  const EU = window.EU, Store = EU.Store;

  EU.MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  EU.CATEGORIES = ['Mandatory', 'Generic & External', 'Outlet Technical', 'Certification'];
  // label tampilan (bahasa outlet); nilai yang tersimpan di data tetap seperti di atas
  EU.CAT_LABEL = { Mandatory: 'Wajib', 'Generic & External': 'Umum & Eksternal', 'Outlet Technical': 'Teknis Outlet', Certification: 'Sertifikasi Sabuk' };
  EU.cat = (c) => EU.CAT_LABEL[c] || c;
  EU.catOpts = () => EU.CATEGORIES.map((c) => [c, EU.cat(c)]);
  EU.WORK_TYPES = ['Barista', 'Kitchen', 'Waiters', 'Head Store (HS)', 'AHS', 'New Hire / Trainee'];
  EU.BELTS = ['Putih', 'Kuning', 'Merah', 'Hitam'];
  EU.EXPIRY_WARN_DAYS = 90; // "Segera Habis" jika sisa masa berlaku <= 90 hari
  EU.PASS_SCORE = 70;

  EU.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  EU.pad = (n) => String(n).padStart(2, '0');
  EU.isoDate = (d) => `${d.getFullYear()}-${EU.pad(d.getMonth() + 1)}-${EU.pad(d.getDate())}`;
  EU.today = () => EU.isoDate(new Date());
  // Cap waktu UTC (berakhiran Z) diubah ke jam lokal; nilai lain memang sudah lokal.
  const toLocal = (iso) => {
    if (!/T.*Z$/.test(String(iso))) return iso;
    const d = new Date(iso);
    return isNaN(d) ? iso : `${EU.isoDate(d)}T${EU.pad(d.getHours())}:${EU.pad(d.getMinutes())}`;
  };
  EU.fmtDate = (iso) => {
    if (!iso) return '-';
    iso = toLocal(iso);
    const p = String(iso).slice(0, 10).split('-');
    if (p.length < 3) return iso;
    return `${+p[2]} ${EU.MONTHS[+p[1] - 1]} ${p[0]}`;
  };
  // Jam sesi, misalnya "09:00–11:00". Sesi lama belum punya jam mulai.
  EU.hoursOf = (s) => { const m = /^(\d\d):(\d\d)$/.exec(s.startTime || ''); if (!m) return ''; const e = +m[1] * 60 + +m[2] + Math.round(s.durationHours * 60), p = (n) => String(n).padStart(2, '0'); return `${m[0]}–${p(Math.floor(e / 60) % 24)}:${p(e % 60)}`; };
  EU.when = (s) => EU.fmtDate(s.date) + (s.startTime ? ' • ' + EU.hoursOf(s) : '');
  // Sama dengan aturan server (src/util.js): dibuka 1 jam sebelum mulai, dihitung dalam WIB
  EU.absenAt = (s) => Date.parse(`${s.date}T${s.startTime || '00:00'}:00+07:00`) - (s.startTime ? 36e5 : 0);
  EU.absenState = (s) => { const now = Date.now(), day = Date.parse(s.date + 'T00:00:00+07:00'); return now < EU.absenAt(s) ? 'early' : now >= Math.max(day + 864e5, s.startTime ? EU.absenAt(s) + 36e5 + s.durationHours * 36e5 : 0) ? 'closed' : 'open'; };
  EU.absenNote = (s) => 'Absen dibuka jam ' + new Date(EU.absenAt(s) + 7 * 36e5).toISOString().slice(11, 16);
  EU.isNow = (s) => s.date === EU.today() || EU.absenState(s) === 'open';
  // Hadir selain trainernya sendiri. Training oleh Master Trainer boleh diikuti Store Trainer saja.
  EU.crewHere = (s) => { const tr = s.trainerLevel === 'Master' ? [] : [s.trainerId, ...EU.trainerIds(EU.outlet(s.outletId))]; return EU.attOfSession(s.id).filter((a) => a.status === 'Hadir' && !tr.includes(a.staffId)); };
  EU.byTime = (a, b) => { const k = (s) => s.date + (s.startTime || ''); return k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0; };
  EU.fmtTime = (iso) => { iso = toLocal(iso); return iso && iso.length >= 16 ? iso.slice(11, 16) : '-'; };
  EU.addMonths = (iso, n) => {
    const d = new Date(iso + 'T00:00:00');
    d.setMonth(d.getMonth() + n);
    return EU.isoDate(d);
  };
  EU.daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  EU.uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  EU.sum = (a, f) => a.reduce((x, y) => x + (f ? f(y) : y), 0);
  EU.num = (n) => Number(n || 0).toLocaleString('id-ID');
  EU.avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  EU.round = (n, d = 0) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);
  EU.csvCell = (v) => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection di Excel
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  EU.toCSV = (rows) => rows.map((r) => r.map(EU.csvCell).join(',')).join('\n');

  // ------------------------------------------------------------------ AUDIT & INBOX
  // Pelaku & waktu diisi ulang oleh server; aktivitas crew dicatat server sendiri
  EU.audit = (action, target, detail) => {
    if (EU.state.role === 'staff') return;
    const u = EU.state.user, by = u ? (u.account ? `${u.name} (${u.account})` : u.name) : 'sistem';
    Store.put('audit', { id: EU.uid('AUD'), ts: new Date().toISOString(), by, role: EU.state.role, action, target, detail: detail || '' });
  };
  // link: tujuan saat notifikasi ditekan, misalnya 'sessions/ID' atau 'tna/ID'
  EU.notify = (to, subject, body, link) => {
    Store.put('inbox', { id: EU.uid('MSG'), to, subject, body, link: link || null, ts: new Date().toISOString(), by: EU.state.user ? EU.state.user.name : 'sistem' });
  };

  // ------------------------------------------------------------------ STATE / SCOPE
  EU.state = {
    role: 'master_trainer', // master_trainer | store_trainer | staff | none
    user: { name: 'Master Trainer', subtitle: 'Human Resource Development (HR)', initials: 'MT' },
    outletId: null, staffId: null,
    filters: { year: String(new Date().getFullYear()), month: 'ALL', area: 'ALL' },
  };
  EU.outlet = (id) => Store.get('outlets', id);
  EU.staffById = (id) => Store.get('staff', id);
  EU.outletName = (id) => (EU.outlet(id) || {}).name || id;
  EU.areaOf = (outletId) => (EU.outlet(outletId) || {}).areaId;
  EU.activeStaff = () => Store.all('staff').filter((s) => s.active !== false);
  EU.trainerIds = (o) => (o ? (Array.isArray(o.storeTrainerIds) ? o.storeTrainerIds : (o.storeTrainerId ? [o.storeTrainerId] : [])) : []);
  EU.trainerNames = (o) => EU.trainerIds(o).map((id) => EU.staffById(id)).filter(Boolean).map((s) => s.name);
  EU.staffOfOutlet = (oid) => EU.activeStaff().filter((s) => s.outletId === oid);
  // Store Trainer adalah crew yang dikelola langsung oleh Master Trainer: selalu ikut dihitung sebagai crew, diberi tanda, dan bisa disaring
  EU.isTr = (s) => !!s && EU.trainerIds(EU.outlet(s.outletId)).includes(s.id);
  EU.trTag = (s) => (EU.isTr(s) ? '<div class="text-[11px] font-semibold text-bkBlue">Store Trainer</div>' : '');
  EU.inGroup = (s, g) => !g || g === 'ALL' || EU.isTr(s) === (g === 'TR');
  EU.groupSelect = (key, redraw) => `<select aria-label="Kelompok crew" onchange="EU.ui.${key}=this.value; ${redraw}" class="px-3 py-2 border border-slate-300 rounded-full text-xs bg-white">${EU.options([['ALL', 'Semua Crew'], ['TR', 'Store Trainer'], ['CREW', 'Selain Store Trainer']], EU.ui[key] || 'ALL')}</select>`;

  // akun pengelola: hak sama dengan Master Trainer, kecuali mengatur akun pengelola dan memulihkan backup
  EU.isOwner = () => EU.state.role === 'master_trainer' && !(Store.me || {}).manager;

  EU.canSeeSession = (s) => {
    const st = EU.state;
    if (st.role === 'master_trainer') return true;
    if (st.role === 'store_trainer') return s.outletId === st.outletId;
    if (st.role === 'staff') return s.expected.includes(st.staffId);
    return false;
  };
  EU.scopedOutlets = () => {
    const st = EU.state;
    const all = Store.all('outlets').filter((o) => o.active !== false);
    return st.role === 'master_trainer' ? all : all.filter((o) => o.id === st.outletId);
  };
  EU.scopedStaff = () => {
    const st = EU.state;
    if (st.role === 'master_trainer') return EU.activeStaff();
    if (st.role === 'store_trainer') return EU.staffOfOutlet(st.outletId);
    return EU.activeStaff().filter((s) => s.id === st.staffId);
  };

  // sessions yang lolos scope + filter global (tahun, bulan, area)
  EU.sessions = (opts = {}) => {
    const f = EU.state.filters;
    return Store.all('sessions').filter((s) => {
      if (!EU.canSeeSession(s)) return false;
      if (!opts.ignoreFilters) {
        if (f.year !== 'ALL' && s.date.slice(0, 4) !== f.year) return false;
        if (f.month !== 'ALL' && +s.date.slice(5, 7) - 1 !== +f.month) return false;
        if (f.area !== 'ALL' && s.areaId !== f.area) return false;
      }
      if (opts.category && s.category !== opts.category) return false;
      if (opts.status && !opts.status.includes(s.status)) return false;
      return true;
    }).sort((a, b) => (a.date < b.date ? 1 : -1));
  };

  // ------------------------------------------------------------------ ATTENDANCE
  EU.attOfSession = (sid) => Store.all('att').filter((a) => a.sid === sid);
  EU.attRow = (sid, staffId) => Store.get('att', sid + '__' + staffId);
  EU.sessionStats = (s) => {
    const rows = EU.attOfSession(s.id);
    const attended = rows.filter((r) => r.status === 'Hadir').length;
    const scores = rows.filter((r) => r.score != null).map((r) => r.score);
    return { attended, expected: s.expected.length, recorded: rows.length, avgScore: EU.avg(scores), scored: scores.length };
  };
  EU.isRecorded = (s) => ['Pending', 'Terverifikasi', 'Ditolak'].includes(s.status);
  EU.isCounted = (s) => s.status === 'Terverifikasi'; // jam & skor resmi hanya dari training yang sudah selesai
  EU.isOverdue = (s) => s.status !== 'Terverifikasi' && s.date <= EU.today(); // sudah waktunya, tapi belum diselesaikan

  // ------------------------------------------------------------------ KPI
  EU.kpiHome = () => {
    const sess = EU.sessions();
    const rec = sess.filter((s) => s.status === 'Pending' || s.status === 'Terverifikasi');
    let att = 0, exp = 0;
    rec.forEach((s) => { const k = EU.sessionStats(s); att += k.attended; exp += k.expected; });
    let hours = 0;
    sess.filter(EU.isCounted).forEach((s) => { hours += EU.sessionStats(s).attended * s.durationHours; });
    const outletIds = new Set(EU.scopedOutlets().filter((o) => EU.state.filters.area === 'ALL' || o.areaId === EU.state.filters.area).map((o) => o.id));
    return { outlets: outletIds.size, hours, att, exp, pct: exp ? Math.round((att / exp) * 100) : null, pending: sess.filter((s) => s.status === 'Pending').length, rejected: sess.filter((s) => s.status === 'Ditolak').length };
  };
  EU.byArea = () => {
    const sess = EU.sessions().filter((s) => s.status === 'Pending' || s.status === 'Terverifikasi');
    return Store.seed.areas.map((a) => {
      let att = 0, exp = 0;
      sess.filter((s) => s.areaId === a.id).forEach((s) => { const k = EU.sessionStats(s); att += k.attended; exp += k.expected; });
      return { area: a.id, att, exp };
    });
  };
  EU.hoursByMonth = (year) => {
    const out = Array(12).fill(0);
    const f = EU.state.filters;
    EU.sessions({ ignoreFilters: true }).filter((s) => EU.isCounted(s) && s.date.slice(0, 4) === year && (f.area === 'ALL' || s.areaId === f.area))
      .forEach((s) => { out[+s.date.slice(5, 7) - 1] += EU.sessionStats(s).attended * s.durationHours; });
    return out;
  };
  EU.batchStats = (year, monthIdx) => {
    const area = EU.state.filters.area;
    const sess = EU.sessions({ ignoreFilters: true }).filter((s) => EU.isCounted(s) && (area === 'ALL' || s.areaId === area) && s.date.slice(0, 4) === year && +s.date.slice(5, 7) - 1 === monthIdx);
    return ['Batch 1', 'Batch 2'].map((b) => {
      const ss = sess.filter((s) => s.batch === b);
      const scores = [];
      ss.forEach((s) => EU.attOfSession(s.id).forEach((r) => { if (r.score != null) scores.push(r.score); }));
      return { batch: b, sessions: ss.length, scored: scores.length, avg: EU.avg(scores) };
    });
  };

  // jam & skor per karyawan (hanya training yang sudah selesai)
  EU.staffHours = (staffId, year) => {
    const res = { Mandatory: 0, 'Generic & External': 0, 'Outlet Technical': 0, Certification: 0, total: 0, scores: [] };
    EU.attAll().forEach((a) => {
      if (a.staffId !== staffId) return;
      const s = Store.get('sessions', a.sid);
      if (!s || !EU.isCounted(s) || (year && year !== 'ALL' && s.date.slice(0, 4) !== year)) return;
      if (a.status === 'Hadir') { res[s.category] += s.durationHours; res.total += s.durationHours; if (a.score != null) res.scores.push(a.score); }
    });
    res.avgScore = EU.avg(res.scores);
    return res;
  };
  // Training selesai yang seharusnya diikuti tiap orang: Map id -> [{ s, a }]. Yang terdaftar tapi tidak absen tetap ikut (a = {}), kalau tidak persentase hadirnya terlalu bagus.
  // Trainer yang membawakan, atau trainer outlet yang tidak absen, tidak dianggap bolos.
  EU.trainingMap = (only) => {
    const out = new Map(), att = new Map(); Store.all('att').forEach((a) => { if (!only || a.staffId === only) att.set(a.sid + '__' + a.staffId, a); });
    const byS = new Map(); att.forEach((a) => { const l = byS.get(a.sid); if (l) l.push(a.staffId); else byS.set(a.sid, [a.staffId]); });
    Store.all('sessions').filter(EU.isCounted).forEach((s) => new Set([...s.expected, ...(byS.get(s.id) || [])]).forEach((id) => {
      if ((only && id !== only) || s.trainerId === id) return; const a = att.get(s.id + '__' + id); if (!a && EU.trainerIds(EU.outlet(s.outletId)).includes(id)) return;
      const l = out.get(id), x = { s, a: a || {} }; if (l) l.push(x); else out.set(id, [x]);
    }));
    return out;
  };
  EU.trainingsOf = (id) => EU.trainingMap(id).get(id) || [];
  EU.attAll = () => Store.all('att');

  // ------------------------------------------------------------------ CERTS / BELT
  EU.certStatus = (c) => {
    const t = EU.today();
    if (c.expires < t) return 'Kedaluwarsa';
    if (EU.daysBetween(t, c.expires) <= EU.EXPIRY_WARN_DAYS) return 'Segera Habis';
    return 'Aktif';
  };
  EU.certsScoped = () => {
    const ids = new Set(EU.scopedStaff().map((s) => s.id));
    const f = EU.state.filters;
    return Store.all('certs').filter((c) => {
      if (!ids.has(c.staffId)) return false;
      const st = EU.staffById(c.staffId);
      if (!st) return false;
      if (f.area !== 'ALL' && EU.areaOf(st.outletId) !== f.area) return false;
      return true;
    });
  };
  EU.beltCounts = () => {
    const f = EU.state.filters;
    const list = EU.scopedStaff().filter((s) => f.area === 'ALL' || EU.areaOf(s.outletId) === f.area);
    const out = { Putih: 0, Kuning: 0, Merah: 0, Hitam: 0 };
    list.forEach((s) => { const b = s.belt || 'Putih'; out[b] = (out[b] || 0) + 1; });
    return out;
  };

  // ------------------------------------------------------------------ TRAINER ACHIEVEMENT
  // Satu orang = satu kunci. Crew memakai ID crew (juga untuk sesi lama yang hanya menyimpan nama); Master Trainer & nama luar memakai namanya.
  EU.trainerKeyer = () => {
    const by = new Map(); Store.all('staff').forEach((s) => { const n = s.name.trim().toLowerCase(); by.set(n, [...(by.get(n) || []), s]); });
    return (s) => {
      const name = String(s.trainerName || '-').trim(), other = 'N-' + (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'x');
      if (s.trainerLevel === 'Master') return other;
      if (s.trainerId && EU.staffById(s.trainerId)) return s.trainerId;
      const same = by.get(name.toLowerCase()) || [], here = same.filter((x) => x.outletId === s.outletId), hit = here.length === 1 ? here : same;
      return hit.length === 1 ? hit[0].id : other;
    };
  };
  EU.trainerStats = () => {
    const keyOf = EU.trainerKeyer();
    const levels = { Master: { sessions: 0, hours: 0, people: new Set() }, Store: { sessions: 0, hours: 0, people: new Set() }, Buddy: { sessions: 0, hours: 0, people: new Set() } };
    const per = {};
    EU.sessions().filter(EU.isCounted).forEach((s) => {
      const L = levels[s.trainerLevel]; if (!L) return;
      L.sessions++; L.hours += s.durationHours; const key = keyOf(s); L.people.add(key);
      const k = key + '|' + s.trainerLevel;
      per[k] = per[k] || { key, name: (EU.staffById(key) || {}).name || s.trainerName, level: s.trainerLevel, sessions: 0, hours: 0, attended: 0 };
      per[k].sessions++; per[k].hours += s.durationHours; per[k].attended += EU.sessionStats(s).attended;
    });
    return { levels, rows: Object.values(per).sort((a, b) => b.hours - a.hours) };
  };

})();
