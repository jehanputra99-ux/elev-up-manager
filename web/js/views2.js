/* Elev-Up Manager — views part 2: Plan, Hours, Trainer, Report, Master Editor, Staff portal */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
  const isMaster = () => EU.state.role === 'master_trainer';
  EU.ui = EU.ui || { certStatus: 'ALL', attCat: 'ALL', masterTab: 'outlets', hoursQ: '', hoursOutlet: 'ALL', staffQ: '', invite: null };

  // =================================================================== PLAN
  V.planAnnual = () => {
    const f = EU.state.filters;
    const all = EU.sessions({ ignoreFilters: true }).filter((s) => s.date.slice(0, 4) === f.year && (f.area === 'ALL' || s.areaId === f.area));
    const rows = EU.MONTHS.map((m, i) => {
      const ss = all.filter((s) => +s.date.slice(5, 7) - 1 === i);
      const cat = EU.CATEGORIES.map((c) => ss.filter((s) => s.category === c).length);
      const done = ss.filter((s) => s.status === 'Terverifikasi').length;
      const open = ss.filter(EU.isOverdue).length;
      const plan = ss.length - done - open;
      return { m, i, cat, total: ss.length, done, open, plan };
    });
    const tot = (k) => EU.sum(rows, (r) => r[k]);
    return `${EU.filterBar(`Rencana Tahunan ${esc(f.year)}`)}
    <div class="bk-kpis grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      ${[['Total Sesi', tot('total'), 'text-bkBlack', 'ALL'], ['Selesai', tot('done'), 'text-emerald-600', 'Terverifikasi'], ['Belum Selesai', tot('open'), 'text-bkOrange', 'TODO'], ['Terjadwal', tot('plan'), 'text-bkBlue', 'Terjadwal']].map(([l, v, c, k]) => `<button type="button" onclick="EU.state.filters.month='ALL'; EU.openAtt('${k}')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">${l}</div><div class="text-3xl font-extrabold mt-1 ${c}">${v}</div></button>`).join('')}
    </div>
    <div class="${card} overflow-x-auto"><table class="w-full text-left border-collapse text-xs">
      <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Bulan')}${EU.CATEGORIES.map((c) => th(esc(EU.cat(c)), 'text-center')).join('')}${th('Total', 'text-center')}${th('Selesai', 'text-center')}${th('Terjadwal', 'text-center')}${th('', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-200">${rows.map((r) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-3 font-semibold">${r.m}</td>
        ${r.cat.map((n) => `<td class="px-4 py-3 text-center ${n ? '' : 'text-slate-300'}">${n}</td>`).join('')}
        <td class="px-4 py-3 text-center font-bold text-bkBlue">${r.total}</td><td class="px-4 py-3 text-center">${r.done}</td><td class="px-4 py-3 text-center">${r.plan}</td>
        <td class="px-4 py-3 text-center"><button onclick="EU.state.filters.month='${r.i}'; EU.go('plan_monthly')" class="text-bkBlue font-semibold hover:underline">Lihat</button></td></tr>`).join('')}</tbody></table></div>`;
  };

  // ---- Training Calendar (dulu Monthly Schedule)
  const CAT_COLOR = { 'Mandatory': ['#CA3625', '#FAE2DE'], 'Generic & External': ['#0076F9', '#CCE7F5'], 'Outlet Technical': ['#AF5512', '#FDE4D2'], 'Certification': ['#8A6A00', '#FDF3D2'] };
  const STATUS_DOT = { Terverifikasi: '#10B981', Pending: '#F59E0B', Ditolak: '#E11D48', Terjadwal: '#0076F9' };
  const pad2 = (n) => String(n).padStart(2, '0');
  const calMonth = () => {
    const f = EU.state.filters, now = new Date();
    const year = f.year === 'ALL' ? now.getFullYear() : +f.year;
    const mi = f.month !== 'ALL' ? +f.month : (year === now.getFullYear() ? now.getMonth() : 0);
    return { year, mi };
  };
  EU.calShift = (d) => {
    const { year, mi } = calMonth(); const t = new Date(year, mi + d, 1);
    EU.state.filters.year = String(t.getFullYear()); EU.state.filters.month = String(t.getMonth()); EU.render();
  };
  EU.calToday = () => { const n = new Date(); EU.state.filters.year = String(n.getFullYear()); EU.state.filters.month = String(n.getMonth()); EU.render(); };
  EU.calAdd = (date) => EU.openAddSession(null, { date });
  V.planMonthly = () => {
    const f = EU.state.filters, { year, mi } = calMonth(), ym = `${year}-${pad2(mi + 1)}`;
    const list = EU.sessions({ ignoreFilters: true }).filter((s) => s.date.slice(0, 7) === ym && (f.area === 'ALL' || s.areaId === f.area)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.title < b.title ? -1 : 1));
    const canAdd = EU.state.role === 'master_trainer', today = EU.today();
    const byDay = {}; list.forEach((s) => { (byDay[s.date.slice(0, 10)] = byDay[s.date.slice(0, 10)] || []).push(s); });
    const first = new Date(year, mi, 1), days = new Date(year, mi + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<div class="bg-slate-50/60 min-h-[96px]"></div>');
    for (let d = 1; d <= days; d++) {
      const iso = `${ym}-${pad2(d)}`, ss = byDay[iso] || [], wk = (lead + d - 1) % 7 >= 5, isToday = iso === today;
      const chips = ss.slice(0, 3).map((s) => { const [c, bg] = CAT_COLOR[s.category] || ['#475569', '#F1F5F9'];
        return `<button onclick="event.stopPropagation(); EU.openSession('${s.id}')" title="${esc(s.title)} — ${esc(EU.outletName(s.outletId))} (${esc(EU.statusLabel(s.status))})" class="w-full text-left rounded-md px-1.5 py-1 text-[10px] leading-tight font-semibold truncate hover:brightness-95" style="background:${bg};color:${c};border-left:3px solid ${c}"><span class="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style="background:${STATUS_DOT[s.status] || '#94A3B8'}"></span>${esc(s.title)}<span class="block font-normal opacity-80 truncate">${s.startTime ? esc(s.startTime) + ' • ' : ''}${esc(EU.outletName(s.outletId))}</span></button>`; }).join('');
      const more = ss.length > 3 ? `<button onclick="event.stopPropagation(); EU.ui.calDay='${iso}'; EU.render()" class="text-[10px] font-semibold text-bkBlue hover:underline">+${ss.length - 3} lagi</button>` : '';
      cells.push(`<div ${canAdd ? `onclick="EU.calAdd('${iso}')" title="Klik untuk jadwalkan sesi di tanggal ini"` : ''} class="group bg-white min-h-[96px] p-1.5 flex flex-col gap-1 ${canAdd ? 'cursor-pointer hover:bg-blue-50/50' : ''} ${EU.ui.calDay === iso ? 'ring-2 ring-inset ring-bkBlue' : ''}">
        <div class="flex items-center justify-between"><span class="text-[11px] font-bold ${isToday ? 'bg-bkBlue text-white rounded-full w-6 h-6 flex items-center justify-center' : wk ? 'text-bkRed' : 'text-slate-600'}">${d}</span>${canAdd ? '<span class="text-bkBlue text-sm leading-none opacity-0 group-hover:opacity-100">+</span>' : ''}</div>${chips}${more}</div>`);
    }
    while (cells.length % 7) cells.push('<div class="bg-slate-50/60 min-h-[96px]"></div>');
    const dayList = EU.ui.calDay && EU.ui.calDay.slice(0, 7) === ym ? (byDay[EU.ui.calDay] || []) : null;
    const agenda = dayList || list;
    const nb = (b) => list.filter((s) => s.batch === b).length;
    return `${EU.filterBar(`${EU.MONTHS[mi]} ${year} — ${list.length} sesi`)}
    <div class="${card} p-4 mb-5">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div class="flex items-center gap-2">
          <button onclick="EU.calShift(-1)" class="w-8 h-8 rounded-full border border-slate-300 bg-white font-bold hover:bg-slate-50" title="Bulan sebelumnya">‹</button>
          <h3 class="text-base font-extrabold text-bkBlack min-w-[150px] text-center">${EU.MONTHS[mi]} ${year}</h3>
          <button onclick="EU.calShift(1)" class="w-8 h-8 rounded-full border border-slate-300 bg-white font-bold hover:bg-slate-50" title="Bulan berikutnya">›</button>
          <button onclick="EU.calToday()" class="ml-1 px-3 py-1.5 rounded-full border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50">Hari ini</button>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px]">
          <span class="px-2.5 py-1 rounded-full bg-bkBlueTint text-bkBlueLight font-bold">Batch 1: ${nb('Batch 1')}</span><span class="px-2.5 py-1 rounded-full bg-bkOrangeTint text-bkOrangeDark font-bold">Batch 2: ${nb('Batch 2')}</span>
          ${canAdd ? '<button onclick="EU.openAddSession()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">+ Jadwalkan Sesi</button>' : ''}
        </div>
      </div>
      <div class="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-[10.5px] text-slate-600">
        ${EU.CATEGORIES.map((c) => `<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-sm" style="background:${CAT_COLOR[c][1]};border-left:3px solid ${CAT_COLOR[c][0]}"></span>${esc(EU.cat(c))}</span>`).join('')}
        <span class="text-slate-300">|</span>
        ${Object.entries(STATUS_DOT).map(([k, v]) => `<span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background:${v}"></span>${EU.statusLabel(k)}</span>`).join('')}
      </div>
      <div class="overflow-x-auto"><div class="min-w-[640px]">
        <div class="grid grid-cols-7 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h, i) => `<div class="px-1.5 py-1 ${i >= 5 ? 'text-bkRed' : ''}">${h}</div>`).join('')}</div>
        <div class="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">${cells.join('')}</div>
      </div></div>
      ${canAdd ? '<p class="text-[11px] text-slate-500 mt-2">Klik tanggal untuk menjadwalkan sesi di hari itu. Klik sesi untuk lihat detail & presensi.</p>' : ''}
    </div>
    <div class="${card} overflow-x-auto">
      <div class="px-5 py-3 flex justify-between items-center bg-slate-50"><h3 class="text-sm font-bold">${dayList ? 'Agenda ' + EU.fmtDate(EU.ui.calDay) : 'Agenda ' + EU.MONTHS[mi] + ' ' + year}</h3>
        ${dayList ? `<button onclick="EU.ui.calDay=null; EU.render()" class="text-xs text-bkBlue font-semibold hover:underline">Tampilkan sebulan</button>` : `<span class="text-xs font-bold text-slate-500">${list.length} sesi</span>`}</div>
      <table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-white font-bold text-slate-600 border-b">${th('Tanggal')}${th('Judul Training')}${th('Kategori')}${th('Batch')}${th('Trainer')}${th('Outlet')}${th('Status', 'text-center')}${th('', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-200">${agenda.length ? agenda.map((s) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-3 whitespace-nowrap">${EU.when(s)}</td><td class="px-4 py-3 font-semibold">${esc(s.title)}</td><td class="px-4 py-3">${esc(EU.cat(s.category))}</td><td class="px-4 py-3">${esc(s.batch || '-')}</td>
        <td class="px-4 py-3">${esc(s.trainerName)}</td><td class="px-4 py-3">${esc(s.areaId)} • ${esc(EU.outletName(s.outletId))}</td><td class="px-4 py-3 text-center">${EU.statusBadge(s.status)}</td>
        <td class="px-4 py-3 text-center"><button onclick="EU.openSession('${s.id}')" class="text-bkBlue font-semibold hover:underline">Detail</button></td></tr>`).join('') : EU.empty(dayList ? 'Tidak ada sesi di tanggal ini.' : 'Belum ada sesi bulan ini.', 8)}</tbody></table></div>`;
  };

  // =================================================================== HOURS
  const hoursRows = (all) => { // all: abaikan pencarian & pilihan outlet di halaman Jam Training
    const f = EU.state.filters, q = all ? '' : EU.ui.hoursQ.toLowerCase();
    let list = EU.scopedStaff().filter((s) => f.area === 'ALL' || EU.areaOf(s.outletId) === f.area);
    if (!all && EU.ui.hoursOutlet !== 'ALL') list = list.filter((s) => s.outletId === EU.ui.hoursOutlet);
    if (!all) list = list.filter((s) => EU.inGroup(s, EU.ui.hoursGroup));
    if (q) list = list.filter((s) => s.name.toLowerCase().includes(q) || EU.outletName(s.outletId).toLowerCase().includes(q));
    return list.map((s) => ({ s, h: EU.staffHours(s.id, f.year) })).sort((a, b) => b.h.total - a.h.total);
  };
  const hoursBody = (rows) => rows.length ? rows.slice(0, 150).map(({ s, h }) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-2.5 font-semibold">${esc(s.name)}<div class="text-[10px] text-slate-400">${esc(s.workType)}</div>${EU.trTag(s)}</td><td class="px-4 py-2.5 text-slate-600">${esc(EU.outletName(s.outletId))}</td>
    ${EU.CATEGORIES.map((c) => `<td class="px-4 py-2.5 text-center">${h[c]}h</td>`).join('')}<td class="px-4 py-2.5 text-center font-bold text-bkBlue">${h.total}h</td>
    <td class="px-4 py-2.5 text-center">${h.avgScore == null ? '-' : Math.round(h.avgScore)}</td><td class="px-4 py-2.5 text-center">${EU.beltBadge(s.belt)}</td></tr>`).join('') : EU.empty('Tidak ada karyawan.', 9);
  V.staffHours = () => {
    const f = EU.state.filters;
    const outlets = EU.scopedOutlets().filter((o) => f.area === 'ALL' || o.areaId === f.area);
    if (!outlets.some((o) => o.id === EU.ui.hoursOutlet)) EU.ui.hoursOutlet = 'ALL'; // outlet di luar area yang dipilih
    const rows = hoursRows();
    return `${EU.filterBar(`${rows.length} karyawan • jam tahun ${esc(f.year)}`)}
    <div class="flex flex-wrap gap-2 mb-4 no-print">
      <input id="hq" oninput="EU.ui.hoursQ=this.value; EU.refreshHours()" value="${esc(EU.ui.hoursQ)}" placeholder="Cari nama / outlet…" class="px-3 py-2 border border-slate-300 rounded-full text-xs w-60 bg-white">
      <select onchange="EU.ui.hoursOutlet=this.value; EU.render()" class="px-3 py-2 border border-slate-300 rounded-full text-xs bg-white"><option value="ALL">Semua Outlet</option>${EU.options(outlets.map((o) => [o.id, o.name]), EU.ui.hoursOutlet)}</select>
      ${EU.groupSelect('hoursGroup', 'EU.render()')}
      <button onclick="EU.exportHours()" class="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-semibold">Unduh CSV</button></div>
    <p class="text-[11px] text-slate-500 mb-2">Jam = durasi sesi untuk peserta berstatus Hadir pada training yang sudah selesai. Skor = rata-rata post-test.</p>
    <div class="${card} overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Karyawan')}${th('Outlet')}${EU.CATEGORIES.map((c) => th(esc(EU.cat(c)), 'text-center')).join('')}${th('Total Jam', 'text-center')}${th('Skor', 'text-center')}${th('Belt', 'text-center')}</tr></thead><tbody id="hours-body" class="divide-y divide-slate-200">${hoursBody(rows)}</tbody></table></div>
    ${rows.length > 150 ? '<p class="text-[11px] text-slate-500 mt-2">Menampilkan 150 teratas — pakai pencarian atau Unduh CSV.</p>' : ''}`;
  };
  EU.refreshHours = () => { const b = EU.$('hours-body'); if (b) b.innerHTML = hoursBody(hoursRows()); };
  EU.exportHours = (all) => {
    const rows = [['ID', 'Nama', 'Outlet', 'Jabatan', ...EU.CATEGORIES.map(EU.cat), 'Total Jam', 'Skor Rata-rata', 'Sabuk']];
    hoursRows(all).forEach(({ s, h }) => rows.push([s.id, s.name, EU.outletName(s.outletId), s.workType, ...EU.CATEGORIES.map((c) => h[c]), h.total, h.avgScore == null ? '' : EU.round(h.avgScore, 1), s.belt]));
    EU.exportCSV('jam_training_staf.csv', rows);
  };

  // =================================================================== TRAINER ACHIEVEMENT
  V.trainer = () => {
    const ts = EU.trainerStats(), L = ts.levels, f = EU.state.filters;
    const names = { Master: 'Master Trainer', Store: 'Store Trainer (HS)', Buddy: 'AHS / Buddy' };
    return `${EU.filterBar(`Pencapaian trainer • ${esc(f.year)}`)}
    <div class="bk-kpis grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">${['Master', 'Store', 'Buddy'].map((l) => `<button type="button" onclick="EU.openTrainer('${l}')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">${names[l]}</div><div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${L[l].hours}</span><span class="text-xs font-bold text-bkBlue">jam mengajar</span></div><div class="text-[11px] text-slate-500 mt-2">${L[l].sessions} sesi • ${L[l].people.size} trainer</div><div class="text-[11px] font-bold mt-3">Lihat detail trainer →</div></button>`).join('')}</div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
      <div class="${card} p-5"><h2 class="text-sm font-bold mb-3">Jam Mengajar per Level Trainer</h2><div class="h-64 relative"><canvas id="tBar"></canvas></div></div>
      <div class="${card} p-5"><h2 class="text-sm font-bold mb-3">Distribusi Sesi</h2><div class="h-64 relative"><canvas id="tPie"></canvas></div></div></div>
    <div class="${card} overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Trainer')}${th('Tier')}${th('Sesi', 'text-center')}${th('Jam Mengajar', 'text-center')}${th('Peserta Hadir', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-200">${ts.rows.length ? ts.rows.slice(0, 40).map((r) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-2.5 font-semibold"><button type="button" onclick="EU.openTrainer('${r.level}','${esc(r.key)}')" class="text-left text-bkBlue font-semibold hover:underline">${esc(r.name)}</button></td><td class="px-4 py-2.5">${esc(names[r.level])}</td><td class="px-4 py-2.5 text-center">${r.sessions}</td><td class="px-4 py-2.5 text-center font-bold text-bkBlue">${r.hours}</td><td class="px-4 py-2.5 text-center">${r.attended}</td></tr>`).join('') : EU.empty('Belum ada sesi terverifikasi.', 5)}</tbody></table></div>`;
  };
  V.trainerInit = () => {
    const L = EU.trainerStats().levels, lab = ['Master Trainer', 'Store Trainer (HS)', 'AHS / Buddy'], col = ['#003A8D', '#0076F9', '#F47920'];
    EU.chart('tBar', 'tBar', { type: 'bar', data: { labels: lab, datasets: [{ data: [L.Master.hours, L.Store.hours, L.Buddy.hours], backgroundColor: col, borderRadius: 8 }] }, options: EU.chartOpts({}) });
    EU.chart('tPie', 'tPie', { type: 'doughnut', data: { labels: lab, datasets: [{ data: [L.Master.sessions, L.Store.sessions, L.Buddy.sessions], backgroundColor: col }] }, options: { responsive: true, maintainAspectRatio: false } });
  };

  // =================================================================== REPORT
  V.report = () => {
    const st = Store, audit = st.all('audit').sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 25);
    return `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
      ${[['Sesi &amp; Presensi', 'Semua sesi sesuai filter global.', 'EU.exportSessions()', 'Unduh CSV'],
        ['Jam Training Staf', 'Jam per kategori & skor per karyawan.', 'EU.exportHours(true)', 'Unduh CSV'],
        ['Sertifikat', 'Status dihitung dari tanggal berakhir.', 'EU.exportCerts()', 'Unduh CSV'],
        [`${st.all('outlets').length} Outlet`, 'Daftar area, outlet dan Store Trainer.', 'EU.exportOutlets()', 'Unduh CSV']].map(([t, d, fn, b]) => `<div class="${card} p-5"><div class="text-sm font-bold mb-1">${t}</div><p class="text-xs text-slate-500 mb-4">${d}</p><button onclick="${fn}" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">${b}</button></div>`).join('')}</div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div class="${card} p-5 lg:col-span-1"><h2 class="text-sm font-bold mb-2">Sumber Data</h2>
        <div class="text-xs text-slate-600 space-y-1.5"><p><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${st.offline ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}">${st.offline ? 'Offline (data terakhir)' : 'Online'}</span></p>
        <p>${st.all('outlets').length} outlet, ${st.beltList().length} crew aktif, ${st.all('sessions').length} sesi, ${st.all('att').length} baris presensi, ${st.all('certs').length} sertifikat yang bisa kamu lihat.</p>
        <p>Data tersimpan di server Bagi Kopi dan sama untuk semua perangkat.</p></div></div>
      <div class="${card} p-5 lg:col-span-2 overflow-x-auto"><h2 class="text-sm font-bold mb-3">Jejak Audit (25 terakhir)</h2>
        <table class="w-full text-left text-xs"><thead><tr class="bg-slate-100 font-bold"><th class="px-3 py-2">Waktu</th><th class="px-3 py-2">Oleh</th><th class="px-3 py-2">Aksi</th><th class="px-3 py-2">Target</th><th class="px-3 py-2">Detail</th></tr></thead>
        <tbody class="divide-y divide-slate-100">${audit.length ? audit.map((a) => `<tr><td class="px-3 py-2 whitespace-nowrap">${EU.fmtDate(a.ts)} ${EU.fmtTime(a.ts)}</td><td class="px-3 py-2">${esc(a.by)}</td><td class="px-3 py-2 font-semibold">${esc(a.action)}</td><td class="px-3 py-2">${esc(a.target)}</td><td class="px-3 py-2 text-slate-500">${esc(a.detail)}</td></tr>`).join('') : EU.empty('Belum ada aktivitas tercatat.', 5)}</tbody></table></div></div>`;
  };
  EU.exportOutlets = () => {
    const rows = [['Area', 'Outlet', 'Store Trainer', 'Jumlah Karyawan']];
    Store.all('outlets').forEach((o) => { rows.push([o.areaId, o.name, EU.trainerNames(o).join('; '), EU.staffOfOutlet(o.id).length]); });
    EU.exportCSV('bagi_kopi_outlet.csv', rows);
  };

  // =================================================================== MASTER EDITOR
  V.masterEditor = () => {
    const tab = EU.ui.masterTab;
    const tabs = [['outlets', `${Store.all('outlets').length} Outlet & Store Trainer`], ['staff', 'Crew'], ['dev', 'Data & Developer'], ['invite', 'Undang Crew (CSV/XLSX)'], ['access', 'Akun Login']];
    return `<div class="flex flex-wrap gap-2 mb-4">${tabs.map(([k, l]) => `<button onclick="EU.ui.masterTab='${k}'; EU.render()" class="px-4 py-2 rounded-full text-xs font-semibold ${tab === k ? 'bg-bkBlue text-white' : 'bg-white border border-slate-200'}">${l}</button>`).join('')}</div>
    <div class="${card} p-5">${V['me_' + tab]()}</div>`;
  };
  const lowTag = (s) => (EU.trainerGate(s).ok ? '' : `<div class="text-[10px] font-semibold text-amber-700">Belum memenuhi syarat: ${esc(EU.trainerGate(s).text)}</div>`);
  V.me_outlets = () => `<div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Area')}${th('Outlet')}${th('Store Trainer')}${th('Karyawan', 'text-center')}${th('Aksi', 'text-center')}</tr></thead>
    <tbody class="divide-y divide-slate-200">${Store.all('outlets').map((o) => { const tn = EU.trainerNames(o); return `<tr><td class="px-4 py-2.5 font-bold text-bkBlue">${esc(o.areaId)}</td><td class="px-4 py-2.5 font-medium">${esc(o.name)}</td><td class="px-4 py-2.5">${tn.length ? EU.trainerIds(o).map((id) => EU.staffById(id)).filter(Boolean).map((s) => esc(s.name) + lowTag(s)).join('<br>') : '<span class="text-bkOrange font-semibold">Belum ada</span>'}</td><td class="px-4 py-2.5 text-center">${EU.staffOfOutlet(o.id).length}</td><td class="px-4 py-2.5 text-center"><button onclick="EU.openReplaceTrainer('${o.id}')" class="px-3 py-1 rounded-full bg-bkOrange text-white text-[11px] font-semibold">Atur Trainer</button> ${EU.editBtn('outlets', o.id)}</td></tr>`; }).join('')}</tbody></table></div>`;
  // Outlet bernama sama tercatat dua kali: crew, trainer, dan jadwalnya jadi tidak saling melihat
  EU.sameName = (o) => String(o.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  EU.dupOutlets = () => { // tiap kelompok: yang dipertahankan di urutan pertama (punya Store Trainer, lalu crew terbanyak)
    const by = new Map(); Store.all('outlets').forEach((o) => { const k = EU.sameName(o); by.set(k, [...(by.get(k) || []), o]); });
    const w = (o) => (EU.trainerIds(o).length ? 1e6 : 0) + EU.staffOfOutlet(o.id).length;
    return [...by.values()].filter((l) => l.length > 1).map((l) => l.sort((a, b) => w(b) - w(a)));
  };
  EU.dupBanner = () => (EU.state.role !== 'master_trainer' ? '' : EU.dupOutlets().map((l) => `<div class="no-print mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><strong>Outlet ${esc(l[0].name)} tercatat ${l.length} kali.</strong><div class="mt-1">Crew dan Store Trainer-nya terpisah, jadi jadwal dan absennya tidak saling terlihat.</div>${l.map((o) => `<div class="mt-1">${esc(o.areaId)}: ${EU.staffOfOutlet(o.id).map((s) => esc(s.name)).slice(0, 6).join(', ') || 'tidak ada crew'}</div>`).join('')}</div><button type="button" onclick="EU.mergeOutlets('${esc(l[0].id)}')" class="px-4 py-2 rounded-full bg-bkBlue text-white font-semibold">Gabungkan</button></div>`).join(''));
  let merging = false;
  EU.mergeOutlets = async (id) => {
    const l = EU.dupOutlets().find((x) => x[0].id === id); if (!l || merging || EU.state.role !== 'master_trainer') return;
    const main = l[0], old = l.slice(1).map((o) => o.id), rows = () => ['staff', 'sessions', 'tna'].flatMap((c) => Store.all(c).filter((d) => old.includes(d.outletId)).map((d) => [c, d])), all = rows();
    const n = (c) => all.filter((x) => x[0] === c).length;
    if (!confirm(`Gabungkan ${l.length} data outlet ${main.name} menjadi satu di ${main.areaId}? ${n('staff')} orang, ${n('sessions')} jadwal, dan ${n('tna')} usulan dipindahkan. Absen dan nilai tetap tersimpan.`)) return;
    merging = true;
    try {
      const tr = [...new Set(l.flatMap(EU.trainerIds))];
      for (let i = 0; i < all.length; i += 40) { all.slice(i, i + 40).forEach(([c, d]) => Store.put(c, { ...d, outletId: main.id, ...(c === 'sessions' ? { areaId: main.areaId } : {}) })); await Store.idle(); if (rows().length > all.length - Math.min(i + 40, all.length)) return; } // ditolak server: pesannya sudah tampil
      if (rows().length) return EU.toast('Belum semua data pindah. Tekan Gabungkan sekali lagi.', 'warning');
      Store.put('outlets', { ...EU.outlet(main.id), storeTrainerIds: tr, storeTrainerId: tr[0] || null }); old.forEach((x) => Store.put('outlets', { id: x, deleted: true }));
      EU.audit('Outlet digabung', main.name, `${n('staff')} orang, ${n('sessions')} jadwal, ${n('tna')} usulan`); await Store.idle();
      if (!old.some((x) => EU.outlet(x))) EU.toast(`Outlet ${main.name} sudah digabung.`);
    } finally { merging = false; EU.render(); }
  };
  EU.openReplaceTrainer = (id) => {
    const o = EU.outlet(id), list = EU.staffOfOutlet(id), cur = EU.trainerIds(o);
    const can = (s) => cur.includes(s.id) || EU.trainerGate(s).ok;
    const rows = [...list].sort((a, b) => can(b) - can(a)).map((s) => `<label class="flex items-start gap-2 py-1.5 ${can(s) ? '' : 'text-slate-500'}"><input type="checkbox" class="rep-staff mt-0.5" value="${esc(s.id)}" ${cur.includes(s.id) ? 'checked' : ''} ${can(s) ? '' : 'disabled'}> <span>${esc(s.name)} (${esc(s.position || s.workType)})<span class="block text-[11px] ${EU.trainerGate(s).ok ? 'text-emerald-700' : 'text-slate-500'}">${EU.trainerGate(s).ok ? 'Memenuhi syarat' : esc(EU.trainerGate(s).text)}</span></span></label>`).join('');
    EU.openModal(`Atur Store Trainer — ${o.name}`, `<div class="space-y-3 text-xs"><p class="text-slate-500">Syaratnya ${EU.trainerRule()}. Yang belum memenuhi syarat tidak bisa dipilih. Boleh lebih dari satu; yang pertama dicentang jadi trainer utama.</p>
      <div class="max-h-72 overflow-y-auto border border-slate-200 rounded-lg px-3 py-2">${rows || 'Belum ada karyawan aktif di outlet ini.'}</div></div>`,
      EU.btnCancel + EU.btn('Simpan', `EU.applyReplaceTrainer('${id}')`, 'bg-bkOrange text-white'));
  };
  EU.applyReplaceTrainer = (id) => {
    const o = EU.outlet(id); if (!o) return;
    const ids = [...document.querySelectorAll('.rep-staff:checked')].map((x) => x.value).filter((x) => EU.staffById(x));
    const prev = EU.trainerNames(o);
    if (ids.join() === EU.trainerIds(o).join()) return EU.toast('Tidak ada perubahan.', 'info');
    Store.put('outlets', { ...o, storeTrainerIds: ids, storeTrainerId: ids[0] || null });
    EU.audit('Store Trainer diubah', o.name, `${prev.join(', ') || '-'} → ${EU.trainerNames({ storeTrainerIds: ids }).join(', ') || '-'}`);
    EU.closeModal(); EU.toast('Store Trainer ' + o.name + ' diperbarui.'); EU.render();
  };

  V.me_staff = () => {
    const q = EU.ui.staffQ.toLowerCase();
    const list = Store.all('staff').filter((s) => !q || s.name.toLowerCase().includes(q) || EU.outletName(s.outletId).toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q));
    return `<div class="flex flex-wrap items-center gap-2 mb-3"><input oninput="EU.ui.staffQ=this.value; EU.refreshStaff()" value="${esc(EU.ui.staffQ)}" placeholder="Cari nama / outlet / email…" class="px-3 py-2 border border-slate-300 rounded-full text-xs w-72 max-w-full">
      <button onclick="EU.openAddCrew()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">+ Daftarkan Crew</button></div>
    <div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('ID')}${th('Nama')}${th('Outlet')}${th('Jabatan')}${th('Belt', 'text-center')}${th('Status', 'text-center')}${th('', 'text-center')}</tr></thead><tbody id="staff-body" class="divide-y divide-slate-200">${staffBody(list)}</tbody></table></div>`;
  };
  const isTrainer = (s) => EU.trainerIds(EU.outlet(s.outletId)).includes(s.id);
  const staffBody = (list, dup = new Set(EU.dupOutlets().flat().map((o) => o.id))) => list.slice(0, 120).map((s) => `<tr><td class="px-4 py-2 font-mono text-[11px]">${esc(s.id)}</td><td class="px-4 py-2 font-semibold">${esc(s.name)}<div class="text-[10px] text-slate-400">${esc(s.email || '')}</div></td><td class="px-4 py-2">${esc(EU.outletName(s.outletId))}<div class="text-[10px] text-slate-500">${esc(EU.areaOf(s.outletId) || '')}${dup.has(s.outletId) ? ' • <strong class="text-bkOrange">data ganda</strong>' : ''}</div></td><td class="px-4 py-2">${esc(s.workType)}${isTrainer(s) ? '<div class="text-[10px] font-bold text-bkOrange whitespace-nowrap">Store Trainer</div>' + lowTag(s) : ''}</td><td class="px-4 py-2 text-center">${EU.beltBadge(s.belt)}</td>
    <td class="px-4 py-2 text-center">${s.active === false ? '<span class="text-rose-600 font-bold">Nonaktif</span>' : '<span class="text-emerald-600 font-bold">Aktif</span>'}</td>
    <td class="px-4 py-2 text-center">${s.active === false || !EU.outlet(s.outletId) ? '' : `<button onclick="EU.toggleTrainer('${esc(s.id)}')" class="text-bkBlue font-semibold hover:underline whitespace-nowrap">${isTrainer(s) ? 'Jadikan crew biasa' : 'Jadikan Store Trainer'}</button> · `}<button onclick="EU.toggleStaff('${s.id}')" class="text-bkBlue font-semibold hover:underline">${s.active === false ? 'Aktifkan' : 'Nonaktifkan'}</button> · ${EU.editBtn('staff', s.id)}</td></tr>`).join('');
  EU.refreshStaff = () => {
    const q = EU.ui.staffQ.toLowerCase();
    const b = EU.$('staff-body'); if (!b) return;
    b.innerHTML = staffBody(Store.all('staff').filter((s) => !q || s.name.toLowerCase().includes(q) || EU.outletName(s.outletId).toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q)));
  };
  EU.toggleStaff = (id) => {
    const s = EU.staffById(id); if (!s) return;
    const act = s.active === false;
    Store.put('staff', { ...s, active: act });
    EU.audit(act ? 'Karyawan diaktifkan' : 'Karyawan dinonaktifkan', id, s.name);
    EU.toast(`${s.name} ${act ? 'diaktifkan' : 'dinonaktifkan'}.`, 'info');
    EU.refreshStaff();
  };

  // Peran Store Trainer disimpan di data outlet; akun dan password orangnya tidak berubah.
  EU.toggleTrainer = (id) => {
    const s = EU.staffById(id), o = s && EU.outlet(s.outletId); if (!o || s.active === false) return;
    const was = isTrainer(s), prev = EU.trainerNames(o); if (!was && !EU.trainerGate(s).ok) return EU.explainGate(s);
    if (!confirm(was ? `Jadikan ${s.name} crew biasa? Aksesnya untuk mengelola training ${o.name} dicabut.` : `Jadikan ${s.name} Store Trainer ${o.name}? Orang ini bisa mengelola training dan melihat data crew outlet itu.`)) return;
    const ids = was ? EU.trainerIds(o).filter((x) => x !== id) : [...EU.trainerIds(o), id];
    Store.put('outlets', { ...o, storeTrainerIds: ids, storeTrainerId: ids[0] || null });
    EU.audit('Store Trainer diubah', o.name, `${prev.join(', ') || '-'} → ${EU.trainerNames({ storeTrainerIds: ids }).join(', ') || '-'}`);
    EU.toast(was ? `${s.name} sekarang crew biasa.` : `${s.name} sekarang Store Trainer ${o.name}.`);
    if (EU.$('staff-body')) EU.refreshStaff(); else EU.render();
  };

  // ---- daftarkan satu crew + kode aktivasinya
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  // Nomor terakhir dari semua ID yang pernah dipakai: crew aktif, crew terhapus, Store Trainer outlet, dan pemilik riwayat presensi
  const lastStaffNo = (extra = []) => [...extra, ...Store.all('staff').map((s) => s.id), ...Object.keys(Store.overlay.staff || {}), ...Store.all('outlets').flatMap(EU.trainerIds), ...Store.all('att').map((a) => a.staffId)]
    .reduce((m, id) => Math.max(m, +(/^BK-(\d+)$/.exec(id) || [])[1] || 0), 0);
  const masterIds = async () => (await EU.api('accounts')).accounts.filter((u) => u.role === 'master').map((u) => u.id); // ID mereka tidak boleh dipakai crew
  const staffNo = (n) => 'BK-' + String(n).padStart(4, '0');
  EU.openAddCrew = () => EU.openModal('Daftarkan Crew', `<div class="space-y-3 text-xs">
      ${EU.field('Nama lengkap', `<input id="nc-name" maxlength="120" autocomplete="off" class="${EU.inputCls}">`)}
      ${EU.field('Email (boleh dikosongkan)', `<input id="nc-email" type="email" maxlength="200" autocomplete="off" class="${EU.inputCls}">`)}
      ${EU.field('Outlet', `<select id="nc-outlet" class="${EU.inputCls}"><option value="">— Pilih outlet —</option>${EU.options(Store.all('outlets').map((o) => [o.id, `${o.areaId} — ${o.name}`]))}</select>`)}
      ${EU.field('Jabatan', `<select id="nc-job" class="${EU.inputCls}"><option value="">— Pilih jabatan —</option>${EU.options([...new Set(Object.values(JABATAN))])}</select>`)}
      <p class="text-slate-500">ID dan kode aktivasi dibuat otomatis setelah disimpan. Crew baru mulai dari Belt Putih.</p></div>`,
    EU.btnCancel + EU.btn('Daftarkan &amp; buat kode', 'EU.saveNewCrew()'));
  let savingCrew = false;
  EU.saveNewCrew = async () => {
    if (savingCrew) return;
    const name = EU.val('nc-name').trim().replace(/\s+/g, ' '), email = EU.val('nc-email').trim().toLowerCase(), outletId = EU.val('nc-outlet'), workType = EU.val('nc-job'), all = Store.all('staff');
    if (name.length < 3) return EU.toast('Isi nama lengkap, minimal 3 huruf.', 'warning');
    if (email && !EMAIL.test(email)) return EU.toast('Email tidak valid.', 'warning');
    if (email && all.some((s) => (s.email || '').toLowerCase() === email)) return EU.toast('Email ini sudah dipakai crew lain.', 'warning');
    if (!outletId) return EU.toast('Pilih outlet dulu.', 'warning');
    if (!workType) return EU.toast('Pilih jabatan dulu.', 'warning');
    const twin = all.find((s) => s.outletId === outletId && s.name.toLowerCase() === name.toLowerCase());
    if (twin && !confirm(`${twin.name} (${twin.id}) sudah terdaftar di outlet ini. Tetap daftarkan orang baru dengan nama yang sama?`)) return;
    savingCrew = true;
    try {
      const id = staffNo(lastStaffNo(await masterIds()) + 1);
      Store.put('staff', { id, name, email, outletId, workType, belt: 'Putih', joined: EU.today(), active: true });
      EU.audit('Crew didaftarkan', id, `${name} · ${EU.outletName(outletId)}`);
      await Store.idle();
      // Kalau ditolak server atau ID-nya keduluan orang lain, pesan errornya sudah tampil dan form tetap terbuka
      const s = Store.get('staff', id); if (!s || s.name !== name || s.outletId !== outletId || (s.email || '') !== email) return;
      EU.closeModal(); EU.toast(`${name} terdaftar dengan ID ${id}.`); EU.render();
      await EU.makeCodes([id], false);
    } catch (e) { EU.toast(e.message, 'error'); } finally { savingCrew = false; }
  };

  // ---- bulk invite
  const JABATAN = { hs: 'Head Store (HS)', 'head store': 'Head Store (HS)', 'head store (hs)': 'Head Store (HS)', ahs: 'AHS', barista: 'Barista', 'senior barista': 'Barista', kitchen: 'Kitchen', 'senior kitchen': 'Kitchen', waiters: 'Waiters', waiter: 'Waiters', waitress: 'Waiters', 'senior waitress': 'Waiters', trainee: 'New Hire / Trainee', 'new hire': 'New Hire / Trainee', 'new hire / trainee': 'New Hire / Trainee' };
  V.me_invite = () => {
    const inv = EU.ui.invite;
    return `<h3 class="text-sm font-bold mb-1">Undang Crew Sekaligus (CSV / XLSX)</h3>
    <p class="text-xs text-slate-500 mb-3">Kolom: <code>nama, email, outlet, jabatan</code>. Jabatan: Barista, Kitchen, Waiters (atau Waitress), HS, AHS, Trainee. Outlet harus sama dengan nama outlet master. Karyawan baru masuk dengan Belt Putih.</p>
    <div class="flex flex-wrap gap-2 items-center mb-4"><input type="file" accept=".csv,.xlsx,.xls" onchange="EU.parseInvite(this.files[0])" class="text-xs">
      <button onclick="EU.copyText('nama,email,outlet,jabatan\\nContoh Nama,contoh@email.com,Peta,Barista','Template CSV disalin.')" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold">Salin template</button></div>
    ${inv ? `<div class="text-xs mb-2"><strong>${inv.ok.length}</strong> baris valid, <strong class="${inv.bad.length ? 'text-bkRed' : ''}">${inv.bad.length}</strong> bermasalah.</div>
      <div class="overflow-x-auto rounded-xl border border-slate-200 mb-3 max-h-80"><table class="w-full text-left text-xs"><thead><tr class="bg-slate-100 font-bold"><th class="px-3 py-2">#</th><th class="px-3 py-2">Nama</th><th class="px-3 py-2">Email</th><th class="px-3 py-2">Outlet</th><th class="px-3 py-2">Jabatan</th><th class="px-3 py-2">Hasil</th></tr></thead><tbody class="divide-y divide-slate-100">
      ${[...inv.ok.map((r) => ({ ...r, err: '' })), ...inv.bad].sort((a, b) => a.n - b.n).map((r) => `<tr class="${r.err ? 'bg-rose-50' : ''}"><td class="px-3 py-1.5">${r.n}</td><td class="px-3 py-1.5">${esc(r.name)}</td><td class="px-3 py-1.5">${esc(r.email)}</td><td class="px-3 py-1.5">${esc(r.outletRaw)}</td><td class="px-3 py-1.5">${esc(r.jabRaw)}</td><td class="px-3 py-1.5 ${r.err ? 'text-bkRed font-semibold' : 'text-emerald-700'}">${r.err ? esc(r.err) : 'OK'}</td></tr>`).join('')}</tbody></table></div>
      <button ${inv.ok.length ? '' : 'disabled'} onclick="EU.importInvite()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold disabled:opacity-40">Import ${inv.ok.length} karyawan</button>` : ''}`;
  };
  EU.parseInvite = async (file) => {
    if (!file) return;
    try {
      let rows;
      if (/\.csv$/i.test(file.name)) {
        const text = await file.text();
        rows = Papa.parse(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase() }).data;
      } else {
        await EU.loadLib('xlsx'); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim().toLowerCase(), v])));
      }
      const outByName = new Map(Store.all('outlets').map((o) => [o.name.toLowerCase(), o]));
      const emails = new Set(Store.all('staff').map((s) => (s.email || '').toLowerCase()));
      const ok = [], bad = [];
      if (rows.length > 500) EU.toast(`File berisi ${rows.length} baris, hanya 500 pertama yang dibaca. Pecah filenya.`, 'warning');
      rows.slice(0, 500).forEach((r, i) => {
        const name = String(r.nama || r.name || '').trim(), email = String(r.email || '').trim().toLowerCase();
        const outletRaw = String(r.outlet || '').trim(), jabRaw = String(r.jabatan || r.position || '').trim();
        const o = outByName.get(outletRaw.toLowerCase()), jab = JABATAN[jabRaw.toLowerCase()];
        let err = '';
        if (name.length < 3) err = 'Nama kosong';
        else if (!EMAIL.test(email)) err = 'Email tidak valid';
        else if (emails.has(email)) err = 'Email sudah terdaftar / duplikat';
        else if (!o) err = 'Outlet tidak ditemukan';
        else if (!jab) err = 'Jabatan tidak dikenal';
        const rec = { n: i + 1, name, email, outletRaw, jabRaw, outletId: o && o.id, workType: jab };
        if (err) bad.push({ ...rec, err }); else { ok.push(rec); emails.add(email); }
      });
      EU.ui.invite = { ok, bad }; EU.render();
    } catch (e) { EU.toast('File tidak bisa dibaca: ' + (e.message || e), 'error'); }
  };
  EU.importInvite = async () => {
    const inv = EU.ui.invite; if (!inv || !inv.ok.length) return;
    let taken; try { taken = await masterIds(); } catch (e) { return EU.toast(e.message, 'error'); }
    if (EU.ui.invite !== inv) return; // tombol tertekan dua kali
    let max = lastStaffNo(taken);
    inv.ok.forEach((r) => {
      max++;
      Store.put('staff', { id: staffNo(max), name: r.name, email: r.email, outletId: r.outletId, workType: r.workType, belt: 'Putih', joined: EU.today(), active: true });
    });
    EU.audit('Pendaftaran banyak crew', 'staff', inv.ok.length + ' karyawan');
    EU.notify('role:master_trainer', 'Pendaftaran crew selesai', `${inv.ok.length} karyawan baru ditambahkan oleh ${EU.state.user.name}. Buatkan kode aktivasi di Pengaturan → Akun Login.`, 'accounts');
    EU.toast(inv.ok.length + ' karyawan diimport.'); EU.ui.invite = null; EU.render();
  };

  // Tab Akun ada di accounts.js

  // =================================================================== STAFF PORTAL
  const mine = () => EU.staffById(EU.state.staffId);
  V.staffDashboard = () => {
    const st = mine(); if (!st) return V.gate();
    const f = EU.state.filters, h = EU.staffHours(st.id, f.year);
    const upcoming = Store.all('sessions').filter((s) => s.expected.includes(st.id) && s.status === 'Terjadwal').sort(EU.byTime);
    const myAtt = Store.all('att').filter((a) => a.staffId === st.id).map((a) => ({ a, s: Store.get('sessions', a.sid) })).filter((x) => x.s).sort((x, y) => (x.s.date < y.s.date ? 1 : -1)).slice(0, 8);
    const certs = Store.all('certs').filter((c) => c.staffId === st.id);
    return `${EU.crewQuizCard()}<div class="bk-kpis grid grid-cols-1 sm:grid-cols-4 gap-4 mb-5">
      <button type="button" onclick="EU.go('staff_schedule')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs text-slate-500">Total Jam (${esc(f.year)})</div><div class="text-3xl font-extrabold text-bkBlue mt-1">${h.total} <span class="text-sm">jam</span></div></button>
      <button type="button" onclick="EU.go('staff_quiz')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs text-slate-500">Rata-rata Nilai</div><div class="text-3xl font-extrabold mt-1">${h.avgScore == null ? '-' : Math.round(h.avgScore)}</div></button>
      <button type="button" onclick="EU.ui.beltPick='${esc(st.belt || 'Putih')}'; EU.go('belts')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs text-slate-500 mb-2">Sabuk Crew</div>${EU.beltBadge(st.belt)}${EU.skillLine(st)}</button>
      <button type="button" onclick="EU.go('staff_certificate')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs text-slate-500">Sertifikat Aktif</div><div class="text-3xl font-extrabold mt-1">${certs.filter((c) => EU.certStatus(c) !== 'Kedaluwarsa').length}/${certs.length}</div></button></div>${EU.crewStats(st)}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="${card} p-5"><h2 class="text-sm font-bold mb-3">Training Berikutnya</h2>${upcoming.length ? upcoming.map((s) => `<div class="py-2 border-b border-slate-100 text-xs"><div class="font-semibold">${esc(s.title)}</div><div class="text-slate-500">${EU.when(s)} • ${s.durationHours} jam${s.date === EU.today() ? ' • <strong class="text-bkOrange">Hari ini</strong>' : ''}</div></div>`).join('') : '<p class="text-xs text-slate-400">Belum ada sesi terjadwal.</p>'}</div>
      <div class="${card} p-5"><h2 class="text-sm font-bold mb-3">Riwayat Kehadiran</h2>${myAtt.length ? myAtt.map(({ a, s }) => `<div class="py-2 border-b border-slate-100 text-xs flex justify-between gap-2"><div><div class="font-semibold">${esc(s.title)}</div><div class="text-slate-500">${EU.fmtDate(s.date)} • ${esc(EU.cat(s.category))}</div></div><div class="text-right"><div class="font-bold ${a.status === 'Hadir' ? 'text-emerald-600' : 'text-slate-500'}">${esc(a.status)}</div><div class="text-slate-500">${a.score != null ? 'Nilai ' + a.score : ''}</div></div></div>`).join('') : '<p class="text-xs text-slate-400">Belum ada riwayat.</p>'}</div></div>`;
  };

  V.staffCheckin = () => {
    const st = mine(); if (!st) return V.gate();
    const t = EU.today(), my = Store.all('sessions').filter((s) => s.expected.includes(st.id) && s.status === 'Terjadwal' && (s.date >= t || EU.isNow(s))).sort(EU.byTime);
    const today = my.filter(EU.isNow), next = my.find((s) => !EU.isNow(s));
    const row = (s) => {
      const a = EU.attRow(s.id, st.id) || {}, here = a.status === 'Hadir', early = EU.absenState(s) === 'early', ask = !early && (!a.status || (here && !a.photoId && !a.photoOld && a.score == null));
      const note = !a.status ? (early ? EU.absenNote(s) : 'Belum absen') : here ? `Sudah tercatat hadir${a.checkIn ? ' ' + EU.fmtTime(a.checkIn) : ''}${ask ? ', selfie belum ada' : ''}` : `Dicatat trainer: ${esc(a.status)}. Hubungi trainer kalau keliru.`;
      return `<div class="p-4 rounded-xl border border-slate-200"><div class="text-sm font-bold">${esc(s.title)}</div><div class="text-xs text-slate-500 mt-0.5">${s.startTime ? `<strong>Jam ${EU.hoursOf(s)}</strong> • ` : ''}${esc(s.trainerName)} • ${s.durationHours} jam</div><div class="text-xs font-semibold mt-1 ${here ? 'text-emerald-600' : 'text-slate-600'}">${note}</div>
        ${ask ? `<button type="button" onclick="EU.absenSelfie('${esc(s.id)}')" class="w-full mt-3 px-4 py-3 rounded-xl bg-bkOrange text-white text-sm font-bold flex items-center justify-center gap-2">${EU.icons.cam}<span>${here ? 'Kirim Selfie' : 'Absen Selfie'}</span></button>` : ''}</div>`;
    };
    return `<div class="${card} p-5 max-w-lg mb-5"><h2 class="text-sm font-bold mb-1">Absen Training</h2><p class="text-xs text-slate-500 mb-3">Tekan Absen Selfie saat kamu sudah di tempat training. Kamu tercatat hadir setelah selfie terkirim.</p>
      ${today.length ? `<div class="space-y-3">${today.map(row).join('')}</div>` : `<p class="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">Tidak ada training untukmu hari ini.${next ? ` Berikutnya: <strong>${esc(next.title)}</strong>, ${EU.when(next)}.` : ' Kalau harusnya ada, tanya Store Trainer outletmu.'}</p>`}</div>
      <div class="max-w-lg">${EU.crewQuizCard(true)}</div>`;
  };
  // Check-in dan penilaian dikerjakan server; kunci jawaban tidak pernah ada di HP.
  const once = (fn) => { let busy = false; return async (...a) => { if (busy) return; busy = true; try { await fn(...a); } catch (e) { EU.toast(e.message, 'error'); } finally { busy = false; } }; };
  const checkin = async (by) => {
    let r = await EU.api('checkin', { ...by, step: 'cek' });
    if (r.photo && !(await EU.takeSelfie(r.title, async (photo) => { r = await EU.api('checkin', { ...by, photo }); }))) return EU.toast('Selfie belum dikirim, jadi kamu belum tercatat hadir.', 'warning');
    Store.kick();
    if (r.score != null) return EU.toast(`Kamu sudah absen dan post-test di sesi ini (nilai ${r.score}).`, 'info');
    EU.toast(r.again ? 'Kamu sudah absen.' : 'Absen berhasil.'); await EU.followShow(r.sid);
  };
  EU.absenSelfie = once((sid) => checkin({ sid }));
  EU.checkinCode = once((code) => checkin({ code })); // tautan QR dari kamera HP

  V.staffCertificate = () => {
    const st = mine(); if (!st) return V.gate();
    const certs = Store.all('certs').filter((c) => c.staffId === st.id).map((c) => ({ ...c, status: EU.certStatus(c) }));
    const belt = certs.filter((c) => c.certType === 'Verified Staff Belt').sort((a, b) => (a.issued < b.issued ? 1 : -1))[0];
    return `${belt ? `<div class="max-w-3xl mx-auto mb-6"><button type="button" onclick="EU.openCert('${esc(belt.id)}')" aria-label="Perbesar sertifikat" class="block w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">${EU.certSvg(belt)}</button>
      <div class="flex flex-wrap items-center justify-center gap-3 mt-4">${EU.certBadge(belt.status)}<span class="text-xs text-slate-500">Butuh versi cetak? Minta ke Master Trainer.</span></div></div>`
      : `<div class="${card} p-8 max-w-3xl mx-auto text-center mb-6">${EU.beltBadge(st.belt)}<h2 class="text-base font-bold mt-3">Sertifikat sabukmu belum terbit</h2><p class="text-xs text-slate-500 mt-1">Sertifikat muncul di sini setelah Master Trainer menerbitkannya.</p></div>`}
    <div class="${card} overflow-x-auto max-w-3xl mx-auto"><table class="w-full text-xs text-left"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Sertifikat')}${th('Berakhir', 'text-center')}${th('Status', 'text-center')}${th('', 'text-center')}</tr></thead><tbody class="divide-y divide-slate-200">
      ${certs.length ? certs.map((c) => `<tr><td class="px-4 py-3 font-semibold">${esc(EU.certName(c))}</td><td class="px-4 py-3 text-center">${EU.fmtDate(c.expires)}</td><td class="px-4 py-3 text-center">${EU.certBadge(c.status)}</td><td class="px-4 py-3 text-center"><button type="button" onclick="EU.openCert('${esc(c.id)}')" class="font-semibold text-bkBlue hover:underline">Lihat</button></td></tr>`).join('') : EU.empty('Belum ada sertifikat.', 4)}</tbody></table></div>`;
  };

  // ---- Papan Sabuk: nama, outlet & sabuk boleh dilihat semua yang membuka halaman
  EU.beltPerson = (id) => EU.Store.beltList().find((s) => s.id === id);
  const beltRows = () => {
    const q = (EU.ui.beltQ || '').toLowerCase(), oid = EU.ui.beltOutlet || 'ALL', b = EU.ui.beltPick || 'ALL';
    return EU.Store.beltList().filter((s) => (oid === 'ALL' || s.outletId === oid) && (b === 'ALL' || s.belt === b) && EU.inGroup(s, EU.ui.beltGroup) && (!q || s.name.toLowerCase().includes(q)))
      .sort((a, c) => EU.BELTS.indexOf(c.belt) - EU.BELTS.indexOf(a.belt) || EU.outletName(a.outletId).localeCompare(EU.outletName(c.outletId)) || a.name.localeCompare(c.name));
  };
  const beltBody = (rows) => rows.length ? rows.slice(0, 300).map((s) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-2 font-semibold">${esc(s.name)}${EU.trTag(s)}</td><td class="px-4 py-2 text-slate-600">${esc(EU.outletName(s.outletId))}</td><td class="px-4 py-2 text-slate-500">${esc(s.workType || '')}</td><td class="px-4 py-2 text-center">${EU.beltBadge(s.belt)}</td></tr>`).join('') : EU.empty('Belum ada data sabuk.', 4);
  V.belts = (compact) => {
    const all = EU.Store.beltList(), rows = beltRows();
    const cnt = EU.BELTS.map((b) => [b, all.filter((s) => s.belt === b).length]);
    const outlets = Store.all('outlets').filter((o) => all.some((s) => s.outletId === o.id));
    return `<div class="${card} p-5 ${compact ? 'max-w-3xl mx-auto mt-6' : ''}">
      ${compact ? '<div class="text-lg font-bold mb-1">Papan Sabuk</div><p class="text-xs text-slate-500 mb-3">Level sabuk seluruh crew. Data lain (skor, presensi, sesi) hanya untuk Master Trainer dan Store Trainer outletnya.</p>' : ''}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">${cnt.map(([b, n]) => `<button onclick="EU.ui.beltPick=EU.ui.beltPick==='${b}'?'ALL':'${b}'; EU.render()" class="p-3 rounded-xl border text-left ${EU.ui.beltPick === b ? 'border-bkBlue ring-2 ring-bkBlue/30' : 'border-slate-200'} bg-white">${EU.beltBadge(b)}<div class="text-2xl font-extrabold mt-2">${n}</div><div class="text-[10px] text-slate-500">karyawan</div></button>`).join('')}</div>
      ${compact ? '' : EU.beltPanel(EU.ui.beltPick)}
      <div class="flex flex-wrap gap-2 mb-3">
        <input id="belt-q" oninput="EU.ui.beltQ=this.value; EU.refreshBelts()" value="${esc(EU.ui.beltQ || '')}" placeholder="Cari nama…" class="px-3 py-2 border border-slate-300 rounded-full text-xs w-56 bg-white">
        <select onchange="EU.ui.beltOutlet=this.value; EU.refreshBelts()" class="px-3 py-2 border border-slate-300 rounded-full text-xs bg-white"><option value="ALL">Semua Outlet</option>${EU.options(outlets.map((o) => [o.id, o.name]), EU.ui.beltOutlet || 'ALL')}</select>
        ${EU.groupSelect('beltGroup', 'EU.refreshBelts()')}
        <span class="text-[11px] text-slate-500 self-center" id="belt-count">${rows.length} karyawan</span></div>
      <div class="overflow-x-auto max-h-[560px] overflow-y-auto"><table class="w-full text-left text-xs"><thead class="sticky top-0"><tr class="bg-bkBlueLight text-white font-bold">${th('Nama')}${th('Outlet')}${th('Bagian')}${th('Sabuk', 'text-center')}</tr></thead><tbody id="belt-body" class="divide-y divide-slate-200">${beltBody(rows)}</tbody></table></div></div>`;
  };
  EU.refreshBelts = () => { const b = EU.$('belt-body'); if (!b) return; const r = beltRows(); b.innerHTML = beltBody(r); const c = EU.$('belt-count'); if (c) c.textContent = r.length + ' karyawan'; };

  V.gate = () => (EU.state.role === 'none' ? '' : `<div class="${card} p-8 max-w-lg mx-auto text-center"><div class="text-lg font-bold mb-2">Datamu belum termuat</div><p class="text-sm text-slate-600">Sambungkan internet lalu buka ulang aplikasinya. Kalau tetap begini, hubungi Master Trainer.</p></div>`);
})();
