/* Elev-Up Manager — Master Trainer sebagai pengelola & developer: editor data universal, tab Data & Developer, backup */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const isMaster = () => EU.state.role === 'master_trainer';
  EU.ui = EU.ui || {};

  // Koleksi yang bisa dikelola langsung, dengan label & awalan ID record baru
  const DEV_COLLS = [
    ['sessions', 'Sesi training', 'SES'], ['att', 'Presensi & skor', 'ATT'], ['staff', 'Karyawan', 'BK'], ['certs', 'Sertifikat & belt', 'CRT'],
    ['tna', 'Usulan training', 'TNA'], ['outlets', 'Outlet', 'OUT'], ['materi', 'Materi', 'MAT'], ['quiz', 'Bank soal', 'Q'], ['profiles', 'Profil trainer', 'TRN'], ['jobs', 'Profil sabuk & jabatan', 'JOB'], ['rapot', 'Rapot crew', 'RPT'],
    ['inbox', 'Inbox', 'MSG'], ['audit', 'Jejak audit', 'AUD'],
  ];
  const label = (c) => (DEV_COLLS.find((x) => x[0] === c) || [c, c])[1];
  const summary = (c, r) => {
    if (c === 'att') { const s = EU.staffById(r.staffId); return `${s ? s.name : r.staffId} • ${r.status || '-'}${r.score != null ? ' • skor ' + r.score : ''}`; }
    if (c === 'certs') { const s = EU.staffById(r.staffId); return `${s ? s.name : r.staffId} • ${r.certType || ''} • ${r.belt || ''}`; }
    if (c === 'rapot') { const s = EU.staffById(r.staffId); return `${s ? s.name : r.staffId} • Semester ${String(r.period).slice(5)} ${String(r.period).slice(0, 4)}`; }
    if (c === 'quiz') return `${r.kategori || ''} • ${r.topik || ''} • ${(r.pertanyaan || '').slice(0, 70)}`;
    return [r.name, r.title, r.topic, r.subject, r.action, r.date, r.status, r.outletId && EU.outletName(r.outletId)].filter(Boolean).slice(0, 3).join(' • ');
  };

  // Pilihan tetap per kolom → jadi dropdown di editor
  const enumFor = (coll, key, cur) => {
    const outlets = () => Store.all('outlets').map((o) => [o.id, `${o.areaId} — ${o.name}`]);
    const m = {
      category: EU.catOpts(), kategori: EU.catOpts(), belt: EU.BELTS, workType: EU.WORK_TYPES, batch: ['Batch 1', 'Batch 2'],
      trainerLevel: ['Master', 'Store', 'Buddy'], proof: ['Selfie Crew', 'Kode Sesi', 'Foto Dokumentasi'], priority: [['Low', 'Rendah'], ['Medium', 'Sedang'], ['High', 'Tinggi']],
      certType: [['Verified Staff Belt', 'Sabuk Crew'], 'Halal Awareness', 'Food Safety & K3'], areaId: Store.all('outlets').map((o) => o.areaId).filter((v, i, a) => a.indexOf(v) === i),
      level: ['Dasar', 'Menengah', 'Lanjut'], tipe: [['PG', 'Pilihan ganda (1 jawaban)'], ['MULTI', 'Pilihan ganda (lebih dari 1 jawaban)'], ['BS', 'Benar / Salah']],
    };
    if (key === 'status') {
      const by = { sessions: ['Terjadwal', 'Pending', 'Terverifikasi', 'Ditolak'].map((x) => [x, EU.statusLabel(x)]), att: ['Hadir', 'Izin', 'Tidak Hadir'], tna: ['Pending', 'Approved', 'Rejected'], akses: ['Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan'] };
      const list = by[coll]; if (!list) return null;
      return cur && !list.flat().includes(cur) ? [...list, cur] : list;
    }
    if (key === 'outletId') return outlets();
    if (key === 'role' && coll === 'roles') return [['store_trainer', 'Store Trainer']];
    if (key === 'materiId') return Store.all('materi').filter((x) => x.status !== 'Archived' || x.id === cur).map((x) => [x.id, x.title]);
    const list = m[key]; if (!list) return null;
    const flat = list.map((x) => (Array.isArray(x) ? x[0] : x));
    return cur != null && cur !== '' && !flat.includes(cur) ? [...list, cur] : list;
  };
  const NUMERIC = ['score', 'durationHours', 'bobot'];
  const HIDDEN = ['_ts', 'photos', 'photoId', 'photoOld', 'quiz', 'draf', 'ragu', 'alasan', 'by', 'byRole']; // foto diatur dari halamannya sendiri

  const fieldHtml = (coll, k, v) => {
    const id = 'rec-f-' + k, en = enumFor(coll, k, v);
    if (typeof v === 'boolean' || k === 'active' || k === 'aktif') return `<label class="flex items-center gap-2"><input id="${id}" data-kind="bool" type="checkbox" ${v !== false ? 'checked' : ''}> <span class="font-semibold">${esc(k)}</span></label>`;
    let inner;
    if (en) inner = `<select id="${id}" data-kind="str" class="${EU.inputCls}"><option value="">—</option>${EU.options(en, v == null ? '' : v)}</select>`;
    else if (v !== null && typeof v === 'object') inner = `<textarea id="${id}" data-kind="json" rows="${Array.isArray(v) && v.length > 8 ? 6 : 3}" class="${EU.inputCls} font-mono text-[11px]">${esc(JSON.stringify(v, null, 1))}</textarea>`;
    else if (typeof v === 'number' || NUMERIC.includes(k)) inner = `<input id="${id}" data-kind="num" type="number" value="${v == null ? '' : esc(v)}" class="${EU.inputCls}">`;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) || ['date', 'issued', 'expires', 'joined'].includes(k)) inner = `<input id="${id}" data-kind="str" type="date" value="${esc(v || '')}" class="${EU.inputCls}">`;
    else if (String(v || '').length > 80 || ['notes', 'body', 'pertanyaan', 'pembahasan', 'detail'].includes(k)) inner = `<textarea id="${id}" data-kind="str" rows="3" class="${EU.inputCls}">${esc(v == null ? '' : v)}</textarea>`;
    else inner = `<input id="${id}" data-kind="str" value="${esc(v == null ? '' : v)}" class="${EU.inputCls}">`;
    return EU.field(esc(k), inner);
  };

  // Bentuk record baru dan kolom wajib per koleksi. Record tanpa kolom wajib membuat halaman lain gagal tampil.
  const BLANK = {
    sessions: () => ({ title: '', category: EU.CATEGORIES[0], outletId: '', batch: 'Batch 1', date: EU.today(), durationHours: 2, trainerName: EU.state.user.name, trainerLevel: 'Master', code: '', status: 'Terjadwal', proof: 'Selfie Crew', notes: '', materiId: null, expected: [] }),
    att: () => ({ sid: '', staffId: '', status: 'Hadir', checkIn: null, score: null }),
    staff: () => ({ name: '', email: '', outletId: '', workType: 'Barista', belt: 'Putih', joined: EU.today(), active: true }),
    certs: () => ({ staffId: '', certType: 'Verified Staff Belt', belt: 'Putih', issued: EU.today(), expires: EU.addMonths(EU.today(), 12) }),
    tna: () => ({ topic: '', outletId: '', requesterName: EU.state.user.name, priority: 'Medium', status: 'Pending', date: EU.today() }),
    outlets: () => ({ name: '', areaId: '', active: true, storeTrainerIds: [] }),
    materi: () => ({ title: '', category: EU.CATEGORIES[0], description: '', type: 'link', linkUrl: '', durationMin: 60, status: 'Draft', version: 0, slides: [], notes: '' }),
    quiz: () => EU.quizTemplate(),
    inbox: () => ({ to: 'role:store_trainer', subject: '', body: '', ts: new Date().toISOString(), by: EU.state.user.name }),
    audit: () => ({ ts: new Date().toISOString(), by: EU.state.user.name, role: EU.state.role, action: '', target: '', detail: '' }),
  };
  const REQUIRED = {
    sessions: ['title', 'category', 'outletId', 'date', 'durationHours', 'trainerName', 'status'], att: ['sid', 'staffId', 'status'], staff: ['name', 'outletId'],
    certs: ['staffId', 'issued', 'expires'], tna: ['topic', 'outletId', 'date', 'status'], outlets: ['name', 'areaId'], materi: ['title', 'category', 'type', 'status'],
    inbox: ['to', 'subject', 'ts'], audit: ['ts', 'action'],
  };
  // Lengkapi & periksa sebelum disimpan. Mengembalikan pesan kesalahan, atau '' bila aman.
  const prepare = (coll, o, isNew) => {
    const miss = (REQUIRED[coll] || []).filter((k) => o[k] == null || o[k] === ''); if (miss.length) return 'Kolom wajib belum diisi: ' + miss.join(', ');
    if (coll === 'sessions') {
      const out = EU.outlet(o.outletId); if (!out) return 'Outlet tidak ditemukan.';
      o.areaId = out.areaId; // area selalu mengikuti outlet
      if (o.expected == null) o.expected = [];
      if (!Array.isArray(o.expected)) return 'Kolom expected harus berupa daftar ID karyawan.';
      if (isNew && !o.expected.length) o.expected = EU.staffOfOutlet(o.outletId).map((s) => s.id);
      if (!o.code) o.code = `BK-${o.date.slice(0, 4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    }
    if (coll === 'att') {
      if (!Store.get('sessions', o.sid)) return 'Sesi (sid) tidak ditemukan.';
      if (!EU.staffById(o.staffId)) return 'Karyawan (staffId) tidak ditemukan.';
      if (isNew) { o.id = o.sid + '__' + o.staffId; if (Store.get('att', o.id)) return 'Presensi karyawan ini di sesi itu sudah ada.'; }
    }
    if (coll === 'outlets') { const same = Store.all('outlets').find((x) => x.id !== o.id && EU.sameName(x) === EU.sameName(o)); if (same) return `Outlet "${same.name}" sudah ada di ${same.areaId}. Pakai outlet itu supaya crew dan jadwalnya tidak terpisah.`; }
    if (coll === 'outlets' && Array.isArray(o.storeTrainerIds)) o.storeTrainerId = o.storeTrainerIds[0] || null;
    return '';
  };

  // ---- editor record universal (Master Trainer)
  EU.openRecord = (coll, id, tmpl) => {
    if (!isMaster()) return EU.toast('Hanya Master Trainer.', 'warning');
    const cur = id ? Store.get(coll, id) : null;
    if (id && !cur) return EU.toast('Record tidak ditemukan.', 'error');
    const base = cur || tmpl || (BLANK[coll] ? BLANK[coll]() : {});
    const keys = Object.keys(base).filter((k) => k !== 'id' && !HIDDEN.includes(k));
    const pref = (DEV_COLLS.find((x) => x[0] === coll) || [0, 0, 'REC'])[2];
    EU.ui.rec = { coll, id: cur ? cur.id : null, keys, base };
    const body = `<div class="space-y-3 text-xs">
      <div class="p-2.5 rounded-lg bg-bkBlueTint/50 text-[11px] text-slate-600">Mode pengelola: perubahan langsung tersimpan ke data resmi dan tercatat di jejak audit. Kolom berformat JSON harus valid.</div>
      ${EU.field('ID', `<input id="rec-id" value="${esc(cur ? cur.id : EU.uid(pref))}" ${cur ? 'disabled' : ''} class="${EU.inputCls} font-mono ${cur ? 'bg-slate-100' : ''}">`)}
      <div class="grid sm:grid-cols-2 gap-3">${keys.map((k) => fieldHtml(coll, k, base[k])).join('')}</div>
      <details class="text-[11px]"><summary class="cursor-pointer font-semibold text-slate-500">+ Tambah kolom baru</summary>
        <div class="flex gap-2 mt-2"><input id="rec-newk" placeholder="nama kolom" class="${EU.inputCls}"><input id="rec-newv" placeholder="nilai" class="${EU.inputCls}"></div></details></div>`;
    let foot = '';
    if (cur) foot += EU.btn('Hapus', `EU.deleteRecord('${coll}','${esc(cur.id)}')`, 'bg-bkRed text-white hover:opacity-90 mr-auto');
    foot += EU.btnCancel + EU.btn('Simpan', 'EU.saveRecord()');
    EU.openModal(`${cur ? 'Edit' : 'Tambah'} ${label(coll)}`, body, `<div class="flex flex-wrap gap-2 w-full justify-end">${foot}</div>`, true);
  };
  EU.saveRecord = () => {
    const r = EU.ui.rec; if (!r || !isMaster()) return;
    const id = (r.id || EU.val('rec-id')).trim();
    if (!id || /[\/\s]/.test(id)) return EU.toast('ID tidak boleh kosong atau berisi spasi / garis miring.', 'warning');
    if (!r.id && Store.get(r.coll, id)) return EU.toast('ID sudah dipakai.', 'warning');
    const obj = { ...(r.id ? Store.get(r.coll, r.id) : {}), id };
    for (const k of r.keys) {
      const el = EU.$('rec-f-' + k); if (!el) continue;
      const kind = el.dataset.kind;
      if (kind === 'bool') obj[k] = el.checked;
      else if (kind === 'num') obj[k] = el.value === '' ? null : +el.value;
      else if (kind === 'json') { try { obj[k] = JSON.parse(el.value || 'null'); } catch (e) { return EU.toast(`Kolom "${k}" bukan JSON yang valid.`, 'warning'); } }
      else obj[k] = el.value === '' && r.base[k] === null ? null : el.value;
    }
    const nk = EU.val('rec-newk').trim();
    if (nk) { const nv = EU.val('rec-newv'); obj[nk] = nv === '' ? '' : isNaN(+nv) ? nv : +nv; }
    delete obj._ts;
    if (r.coll === 'quiz' && EU.quizValidate) { const err = EU.quizValidate(obj); if (err) return EU.toast('Soal belum valid: ' + err, 'warning'); }
    const bad = prepare(r.coll, obj, !r.id); if (bad) return EU.toast(bad, 'warning');
    const from = r.coll === 'staff' && r.id ? (Store.get('staff', r.id) || {}).outletId : null;
    Store.put(r.coll, obj);
    EU.audit(r.id ? 'Data diedit (pengelola)' : 'Data ditambah (pengelola)', `${r.coll}/${obj.id}`, summary(r.coll, obj));
    EU.closeModal(); EU.toast('Tersimpan.'); EU.render(); if (from && from !== obj.outletId) EU.staffMoved(obj.id, from);
  };
  EU.deleteRecord = (coll, id) => {
    if (!isMaster()) return;
    const extra = coll === 'sessions' ? EU.attOfSession(id).length : 0;
    if (!confirm(`Hapus ${label(coll)} "${id}"${extra ? ` beserta ${extra} baris presensi` : ''}? Tindakan ini tidak bisa dibatalkan dari halaman.`)) return;
    if (coll === 'sessions') EU.attOfSession(id).forEach((a) => Store.put('att', { id: a.id, deleted: true }));
    Store.put(coll, { id, deleted: true });
    EU.audit('Data dihapus (pengelola)', `${coll}/${id}`, extra ? extra + ' presensi ikut dihapus' : '');
    EU.closeModal(); EU.toast('Dihapus.', 'warning'); EU.render();
  };
  EU.editBtn = (coll, id, text) => (isMaster() && coll !== 'audit' ? `<button onclick="event.stopPropagation(); EU.openRecord('${coll}','${esc(id)}')" title="Edit sebagai pengelola" class="text-bkOrange font-semibold hover:underline">${text || 'Edit'}</button>` : '');

  // ---- tab Data & Developer di Master Editor
  const devRows = () => {
    const c = EU.ui.devColl || 'sessions', q = (EU.ui.devQ || '').toLowerCase();
    return Store.all(c).filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q)).sort((a, b) => ((b._ts || 0) - (a._ts || 0)) || (a.id < b.id ? -1 : 1));
  };
  const devBody = (rows) => {
    const c = EU.ui.devColl || 'sessions';
    return rows.length ? rows.slice(0, 150).map((r) => `<tr class="hover:bg-blue-50/40"><td class="px-3 py-2 font-mono text-[11px] whitespace-nowrap">${esc(r.id)}</td><td class="px-3 py-2">${esc(summary(c, r))}</td><td class="px-3 py-2 text-[10px] text-slate-400 whitespace-nowrap">${r._ts ? new Date(r._ts).toLocaleString('id-ID') : 'data awal'}</td><td class="px-3 py-2 text-center">${EU.editBtn(c, r.id)}</td></tr>`).join('') : EU.empty('Belum ada record.', 4);
  };
  // data contoh (contoh: true) untuk belajar; bisa dihapus sekali klik
  const SAMPLE_COLLS = ['att', 'sessions', 'certs', 'tna', 'quiz', 'inbox']; // jejak audit tidak bisa dihapus
  EU.sampleCount = () => SAMPLE_COLLS.reduce((n, k) => n + Store.all(k).filter((r) => r && r.contoh).length, 0);
  EU.deleteSamples = async () => {
    const n = EU.sampleCount(); if (!n) return EU.toast('Tidak ada data contoh.');
    if (!confirm(`Hapus ${n} data contoh (sesi, absensi, nilai, sertifikat, usulan, bank soal)? Data crew & outlet tidak ikut terhapus.`)) return;
    let i = 0;
    for (const k of SAMPLE_COLLS) for (const r of Store.all(k).filter((x) => x && x.contoh)) { Store.put(k, { id: r.id, deleted: true }); if (++i % 40 === 0) await new Promise((res) => setTimeout(res, 300)); }
    EU.audit('Data contoh dihapus', '-', i + ' record'); EU.toast(i + ' data contoh dihapus.'); EU.render();
  };
  EU.sampleBanner = () => { const n = EU.state.role === 'master_trainer' ? EU.sampleCount() : 0; return n ? `<div class="no-print mb-4 px-4 py-2.5 rounded-xl bg-bkYellowTint border border-amber-300 text-xs flex flex-wrap items-center gap-2"><strong>Mode belajar:</strong> ada ${n} data contoh (sesi, absensi, skor, sertifikat, TNA, bank soal) bertanda CONTOH. Crew & outlet asli tidak diubah.<span class="flex-1"></span><button onclick="EU.deleteSamples()" class="px-3 py-1 rounded-full bg-bkRed text-white font-semibold">Hapus semua data contoh</button></div>` : ''; };
  V.me_dev = () => {
    const c = EU.ui.devColl || 'sessions', rows = devRows();
    const counts = DEV_COLLS.map(([k, l]) => [k, l, Store.all(k).length]);
    return `<div class="text-xs space-y-4">
      <div class="p-3 rounded-xl bg-bkBlack text-white flex flex-wrap gap-x-6 gap-y-1"><span><strong>Peran:</strong> Master Trainer • Pengelola &amp; Developer</span><span><strong>Mode data:</strong> ${Store.offline ? 'OFFLINE (data terakhir)' : 'ONLINE'}</span></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">${counts.map(([k, l, n]) => `<button onclick="EU.ui.devColl='${k}'; EU.ui.devQ=''; EU.render()" class="p-2.5 rounded-xl border text-left ${c === k ? 'border-bkBlue bg-bkBlueTint/40' : 'border-slate-200 bg-white'}"><div class="text-[10px] text-slate-500">${esc(l)}</div><div class="text-lg font-extrabold">${n}</div></button>`).join('')}</div>
      <div class="flex flex-wrap gap-2 items-center">
        <input oninput="EU.ui.devQ=this.value; EU.refreshDev()" value="${esc(EU.ui.devQ || '')}" placeholder="Cari di ${esc(label(c))}…" class="px-3 py-2 border border-slate-300 rounded-full w-64">
        ${c === 'audit' ? '' : `<button onclick="EU.openRecord('${c}')" class="px-4 py-2 rounded-full bg-bkBlue text-white font-semibold">+ Tambah ${esc(label(c))}</button>`}
        <span class="flex-1"></span>
        ${EU.sampleCount() ? `<button onclick="EU.deleteSamples()" class="px-4 py-2 rounded-full bg-bkRed text-white font-semibold">Hapus data contoh (${EU.sampleCount()})</button>` : ''}
        <button onclick="EU.exportBackup()" class="px-4 py-2 rounded-full border border-slate-300 bg-white font-semibold">Unduh backup (JSON)</button>
        ${EU.isOwner() ? `<label class="px-4 py-2 rounded-full border border-slate-300 bg-white font-semibold cursor-pointer">Pulihkan dari backup<input type="file" accept=".json,application/json" class="hidden" onchange="EU.importBackup(this.files[0]); this.value=''"></label>` : ''}</div>
      <div class="overflow-x-auto rounded-xl border border-slate-200 max-h-[520px] overflow-y-auto"><table class="w-full text-left"><thead class="sticky top-0"><tr class="bg-slate-100 font-bold"><th class="px-3 py-2">ID</th><th class="px-3 py-2">Ringkasan</th><th class="px-3 py-2">Terakhir diubah</th><th class="px-3 py-2"></th></tr></thead><tbody id="dev-body" class="divide-y divide-slate-100">${devBody(rows)}</tbody></table></div>
      ${rows.length > 150 ? '<p class="text-[11px] text-slate-500">Menampilkan 150 terbaru — pakai pencarian.</p>' : ''}
      <p class="text-[11px] text-slate-500">Semua perubahan dari tab ini dan tombol <span class="text-bkOrange font-semibold">Edit</span> di halaman lain langsung mengubah data resmi dan tercatat di jejak audit (Laporan). Backup berisi semua data yang kamu lihat — simpan di tempat aman karena memuat nama karyawan dan skor.</p></div>`;
  };
  EU.refreshDev = () => { const b = EU.$('dev-body'); if (b) b.innerHTML = devBody(devRows()); };

  EU.exportBackup = async () => {
    if (!isMaster()) return;
    const data = { app: 'Elev-Up Manager', exportedAt: new Date().toISOString(), by: EU.state.user.name, collections: {} };
    DEV_COLLS.forEach(([k]) => (data.collections[k] = Store.all(k)));
    const filename = `${EU.today().slice(2).replace(/-/g, '-')} Elev-Up Backup.json`, text = JSON.stringify(data, null, 1);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click();
    EU.audit('Backup diunduh', 'semua data', '');
  };
  EU.importBackup = async (file) => {
    if (!file || !EU.isOwner()) return;
    let data; try { data = JSON.parse(await file.text()); } catch (e) { return EU.toast('File bukan JSON backup yang valid.', 'error'); }
    const cols = data && data.collections; if (!cols) return EU.toast('Format backup tidak dikenali.', 'error');
    // urutan penting: outlet & crew dulu, baru sesi, presensi, sertifikat
    const order = ['outlets', 'staff', 'sessions'], rank = (k) => (order.includes(k) ? order.indexOf(k) : 9);
    const plan = DEV_COLLS.slice().sort((a, b) => rank(a[0]) - rank(b[0])).map(([k]) => [k, Array.isArray(cols[k]) ? cols[k].filter((r) => r && r.id) : []]).filter(([, l]) => l.length);
    const total = plan.reduce((n, [, l]) => n + l.length, 0);
    if (!total) return EU.toast('Backup kosong.', 'warning');
    if (!confirm(`Pulihkan ${total} record dari backup ${data.exportedAt ? EU.fmtDate(data.exportedAt) : ''}?\n\n${plan.map(([k, l]) => `${label(k)}: ${l.length}`).join('\n')}\n\nRecord dengan ID sama akan ditimpa. Record lain tidak dihapus.`)) return;
    let i = 0, fail = ''; const old = Store.onWriteError; Store.onWriteError = (e) => { fail = fail || e.message; };
    const tick = async () => { await new Promise((r) => setTimeout(r)); if (Store.groups.length > 3) await Store.idle(); };
    try {
    for (const [k, list] of plan) if (!fail) for (const r of list) { const o = { ...r }; delete o._ts; Store.put(k, o, { restore: true }); if (++i % 100 === 0) await tick(); }
    await tick(); await Store.idle();
    if (fail) return EU.toast(`Pemulihan berhenti: ${fail}`, 'error');
    EU.audit('Backup dipulihkan', file.name, total + ' record');
    EU.toast(total + ' record dipulihkan.'); EU.render();
    } finally { Store.onWriteError = old; }
  };
})();
