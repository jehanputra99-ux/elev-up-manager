/* Elev-Up Manager — views part 1: Home, Attendance + session workflow, Certification, TNA */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
  const isMaster = () => EU.state.role === 'master_trainer';
  const isStoreTr = () => EU.state.role === 'store_trainer';

  const needsMe = (s) => (isMaster() ? s.status === 'Pending' : s.status === 'Ditolak' || (s.status === 'Terjadwal' && s.date <= EU.today()));
  const byStatus = (s) => { const v = EU.ui.attStatus || 'ALL'; return v === 'ALL' || (v === 'OPEN' ? ['Pending', 'Ditolak'].includes(s.status) : v === 'TODO' ? needsMe(s) : s.status === v); };
  EU.openAtt = (status) => { EU.ui.attCat = 'ALL'; EU.ui.attStatus = status; EU.go('attendance', true); const el = status !== 'ALL' && EU.$('att-list'); if (el) el.scrollIntoView({ block: 'start' }); };

  // =================================================================== HOME
  V.home = () => {
    const k = EU.kpiHome();
    const sess = EU.sessions();
    const cur = new Date();
    const f = EU.state.filters;
    const monthIdx = f.month !== 'ALL' ? +f.month : (f.year === String(cur.getFullYear()) ? cur.getMonth() : 11);
    const batches = EU.batchStats(f.year, monthIdx);
    const todo = sess.filter(needsMe);
    const todoTitle = isMaster() ? 'Sesi Menunggu Verifikasi' : 'Sesi Perlu Tindakan';
    return `
    ${EU.filterBar(`Menampilkan ${sess.length} sesi (${f.year})`)}
    ${EU.todayCard()}
    <div class="bk-kpis grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <button type="button" onclick="${isMaster() ? "EU.ui.masterTab='outlets'; EU.go('master_editor')" : "EU.go('hour_staff')"}" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Total Outlet</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.outlets}</span><span class="text-xs font-bold text-bkBlue">Outlet Aktif</span></div>
        <div class="text-[11px] text-slate-500 mt-2">${EU.activeStaff().length} karyawan aktif (Barista, Kitchen, Waiters)</div></button>
      <button type="button" onclick="EU.go('hour_staff')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Total Jam Aktual</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.hours}</span><span class="text-xs font-bold text-emerald-600">Jam</span></div>
        <div class="text-[11px] text-slate-500 mt-2">Jumlah jam sesi × peserta Hadir, hanya sesi terverifikasi</div></button>
      <button type="button" onclick="EU.openAtt('ALL')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Tingkat Kehadiran</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.pct == null ? '-' : k.pct + '%'}</span><span class="text-xs font-bold text-bkBlue">${k.att}/${k.exp}</span></div>
        <div class="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden"><div class="h-full bg-bkBlue rounded-full" style="width:${k.pct || 0}%"></div></div></button>
      <button type="button" onclick="EU.openAtt('TODO')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">${isMaster() ? 'Menunggu Verifikasi' : 'Perlu Tindakan'}</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold text-bkOrange">${todo.length}</span><span class="text-xs font-bold text-slate-600">Sesi</span></div>
        <div class="text-[11px] text-slate-500 mt-2">${isMaster() ? `Perlu persetujuan Master Trainer${k.rejected ? ` • ${k.rejected} ditolak` : ''}` : 'Ditolak atau sudah waktunya diajukan'}</div></button>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
      <div class="${card} p-5"><h2 class="text-sm font-bold">Distribusi Peserta &amp; Kehadiran per Area</h2><p class="text-[11px] text-slate-500 mb-3">Hadir vs terjadwal, sesi yang sudah dicatat</p><div class="h-64 relative"><canvas id="homeDistChart"></canvas></div></div>
      <div class="${card} p-5"><h2 class="text-sm font-bold">Tren Jam Training Bulanan</h2><p class="text-[11px] text-slate-500 mb-3">Jam peserta hadir per bulan (${esc(f.year)})</p><div class="h-64 relative"><canvas id="homeTrendChart"></canvas></div></div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-8 ${card} p-5">
        <div class="flex items-center justify-between gap-2 mb-4"><h2 class="text-sm font-bold">${todoTitle}</h2><span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">${todo.length} sesi</span></div>
        <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
          <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Topik')}${th('Outlet / Batch')}${th('Tanggal')}${th('Status')}${th('Aksi', 'text-center')}</tr></thead>
          <tbody class="divide-y divide-slate-200">${todo.length ? todo.map((s) => `<tr class="hover:bg-blue-50/40">
            <td class="px-4 py-3 font-semibold">${esc(s.title)}</td>
            <td class="px-4 py-3 text-slate-600">${esc(s.areaId)} • ${esc(EU.outletName(s.outletId))} • ${esc(s.batch)}</td>
            <td class="px-4 py-3 whitespace-nowrap text-slate-600">${EU.fmtDate(s.date)}</td>
            <td class="px-4 py-3">${EU.statusBadge(s.status)}</td>
            <td class="px-4 py-3 text-center"><button onclick="EU.openSession('${s.id}')" class="px-3.5 py-1.5 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-[11px] font-semibold whitespace-nowrap">${isMaster() ? 'Review &amp; Verifikasi' : 'Buka Sesi'}</button></td></tr>`).join('') : EU.empty(isMaster() ? 'Semua sesi sudah terverifikasi.' : 'Tidak ada sesi yang perlu tindakan.', 5)}</tbody></table></div>
      </div>
      <div class="lg:col-span-4 ${card} p-5 flex flex-col justify-between">
        <div><h2 class="text-sm font-bold">Batch Asesmen — ${EU.MONTHS[monthIdx]} ${esc(f.year)}</h2>
          <p class="text-[11px] text-slate-500 mt-0.5 mb-4">Maks. 2 batch per bulan • skor asesmen = rata-rata post-test peserta Hadir (sesi terverifikasi).</p>
          <div class="space-y-3">${batches.map((b) => `<div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div><div class="text-sm font-bold">${b.batch}</div><div class="text-[11px] text-slate-500">${b.sessions} sesi • ${b.scored} peserta dinilai</div></div>
            <div class="text-right"><div class="text-2xl font-extrabold text-bkBlue">${b.avg == null ? '-' : Math.round(b.avg)}</div><div class="text-[10px] text-slate-500">Rata-rata</div></div></div>`).join('')}</div></div>
        <button onclick="EU.go('attendance')" class="mt-5 w-full py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-bkBlue text-xs font-bold">Buka Attendance Tracker</button>
      </div>
    </div>`;
  };

  V.homeInit = () => {
    const area = EU.byArea();
    EU.chart('homeDist', 'homeDistChart', {
      type: 'bar',
      data: { labels: area.map((a) => a.area), datasets: [
        { label: 'Hadir', data: area.map((a) => a.att), backgroundColor: '#0076F9', borderRadius: 6 },
        { label: 'Terjadwal', data: area.map((a) => a.exp), backgroundColor: '#F47920', borderRadius: 6 }] },
      options: EU.chartOpts({ legend: true }),
    });
    EU.chart('homeTrend', 'homeTrendChart', {
      type: 'line',
      data: { labels: EU.MONTHS, datasets: [{ label: 'Jam Training', data: EU.hoursByMonth(EU.state.filters.year), borderColor: '#0076F9', backgroundColor: 'rgba(0,118,249,0.14)', fill: true, tension: 0.4, pointRadius: 3.5, pointBackgroundColor: '#0288D1' }] },
      options: EU.chartOpts({}),
    });
  };

  // =================================================================== ATTENDANCE
  const attCat = () => (EU.ui.attCat === 'ALL' ? '' : EU.ui.attCat); // kosong = semua kategori
  V.attendance = () => {
    const category = attCat(), rows = EU.sessions({ category }).filter(byStatus), st = EU.ui.attStatus || 'ALL';
    const f = EU.state.filters;
    return `
    ${EU.filterBar(`Menampilkan ${rows.length} sesi (${esc(f.year)})`)}
    <div class="no-print flex flex-wrap items-center gap-2 mb-5" role="group" aria-label="Kategori training">
      ${[['ALL', 'Semua Kategori'], ...EU.catOpts()].map(([c, l]) => `<button onclick="EU.ui.attCat='${c}'; EU.render()" aria-pressed="${EU.ui.attCat === c}" class="bk-chip ${EU.ui.attCat === c ? 'on' : ''}">${esc(l)}</button>`).join('')}
    </div>
    <section class="print-card ${card} p-5 sm:p-6 mb-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4"><h2 class="text-sm font-bold tracking-wider uppercase">REKAP PESERTA — ${category ? esc(EU.cat(category)) : 'Semua Kategori'}</h2>
        <span class="text-xs text-slate-500">Area Aktif: <strong class="text-bkBlue">${f.area === 'ALL' ? 'Semua Area' : esc(f.area)}</strong></span></div>
      <div class="no-print flex flex-wrap gap-2 mb-4">
        ${['ALL', ...Store.seed.areas.map((a) => a.id)].map((a) => `<button ${isMaster() ? '' : 'disabled'} onclick="EU.setFilter('area','${a}')" class="bk-chip ${f.area === a ? 'on' : ''}">${a === 'ALL' ? 'Semua Area' : a}</button>`).join('')}
      </div>
      <div class="rounded-xl border border-slate-100 p-4 min-h-[300px] flex flex-col"><div class="relative flex-1 w-full min-h-[260px]"><canvas id="attChart"></canvas></div></div>
    </section>
    <section id="att-list" class="print-card ${card} p-5 sm:p-6 scroll-mt-20">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 class="text-sm font-bold tracking-wider uppercase">DETAIL ABSENSI</h2>
        <div class="no-print flex flex-wrap items-center gap-2">
          ${EU.state.role !== 'staff' ? `<button onclick="EU.openAddSession('${category}')" class="px-4 py-2 rounded-full bg-bkBlueLight hover:bg-bkBlue text-white text-xs font-semibold">+ Jadwalkan Sesi</button>` : ''}
          <button onclick="EU.exportSessions('${category}')" class="px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold">Export CSV</button>
        </div></div>
      <div class="no-print flex flex-wrap gap-2 mb-4" role="group" aria-label="Status sesi">
        ${[['ALL', 'Semua Status'], ['TODO', isMaster() ? 'Menunggu Verifikasi' : 'Perlu Tindakan'], ['Terjadwal', 'Terjadwal'], ...(isMaster() ? [] : [['Pending', 'Menunggu Verifikasi']]), ['Ditolak', 'Ditolak'], ['Terverifikasi', 'Terverifikasi'], ...(st === 'OPEN' ? [['OPEN', 'Menunggu / Ditolak']] : [])].map(([k, l]) => `<button type="button" onclick="EU.ui.attStatus='${k}'; EU.render()" aria-pressed="${st === k}" class="bk-chip ${st === k ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
        <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Judul Training')}${th('Trainer')}${th('Area / Outlet')}${th('Batch', 'text-center')}${th('Tanggal', 'text-center')}${th('Kehadiran', 'text-center')}${th('Status Verifikasi', 'text-center')}${th('Detail', 'text-center')}</tr></thead>
        <tbody class="divide-y divide-slate-200">${rows.length ? rows.map((r) => {
          const k = EU.sessionStats(r);
          return `<tr class="hover:bg-blue-50/40">
            <td class="px-4 py-3.5 font-semibold">${esc(r.title)}${category ? '' : `<div class="text-[10px] font-medium text-slate-500">${esc(EU.cat(r.category))}</div>`}</td><td class="px-4 py-3.5 text-slate-700">${esc(r.trainerName)}<div class="text-[10px] text-slate-400">${esc(r.trainerLevel)}</div></td>
            <td class="px-4 py-3.5"><div class="font-bold">${esc(r.areaId)}</div><div class="text-[11px] text-slate-500">Bagi Kopi ${esc(EU.outletName(r.outletId))}</div></td>
            <td class="px-4 py-3.5 text-center whitespace-nowrap">${esc(r.batch)}</td><td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.fmtDate(r.date)}</td>
            <td class="px-4 py-3.5 text-center font-bold text-bkBlue">${EU.isRecorded(r) ? `${k.attended}/${k.expected}` : `<span class="text-slate-400 font-medium">–/${k.expected}</span>`}</td>
            <td class="px-4 py-3.5 text-center">${EU.statusBadge(r.status)}</td>
            <td class="px-4 py-3.5 text-center"><button onclick="EU.openSession('${r.id}')" class="p-1.5 rounded-lg hover:bg-blue-100" title="Lihat detail">${EU.icons.report}</button></td></tr>`;
        }).join('') : EU.empty('Tidak ada sesi untuk filter ini.', 8)}</tbody></table></div>
    </section>`;
  };

  V.attendanceInit = () => {
    const category = attCat(), rows = EU.sessions({ category, status: ['Pending', 'Terverifikasi'] });
    const actual = EU.WORK_TYPES.map(() => 0), expected = EU.WORK_TYPES.map(() => 0);
    rows.forEach((s) => {
      const ar = EU.attOfSession(s.id);
      s.expected.forEach((sid) => {
        const st = EU.staffById(sid); if (!st) return;
        const i = EU.WORK_TYPES.indexOf(st.workType); if (i < 0) return;
        expected[i]++;
        const r = ar.find((x) => x.staffId === sid);
        if (r && r.status === 'Hadir') actual[i]++;
      });
    });
    const labels = { id: 'barValueLabels', afterDatasetsDraw(chart) {
      const c = chart.ctx; c.save(); c.font = "700 11px Satoshi, 'DM Sans', sans-serif"; c.fillStyle = '#191919'; c.textAlign = 'center'; c.textBaseline = 'bottom';
      chart.data.datasets.forEach((ds, i) => chart.getDatasetMeta(i).data.forEach((bar, idx) => c.fillText(ds.data[idx], bar.x, bar.y - 4)));
      c.restore(); } };
    EU.chart('att', 'attChart', {
      type: 'bar',
      data: { labels: EU.WORK_TYPES, datasets: [
        { label: 'Hadir', data: actual, backgroundColor: '#0076F9', borderRadius: 6, categoryPercentage: 0.6 },
        { label: 'Terjadwal', data: expected, backgroundColor: '#F47920', borderRadius: 6, categoryPercentage: 0.6 }] },
      options: EU.chartOpts({ legend: true, yTitle: 'Jumlah peserta', xTitle: 'Bagian' }),
      plugins: [labels],
    });
  };

  EU.exportSessions = (category) => {
    const rows = [['ID', 'Judul Training', 'Kategori', 'Trainer', 'Level Trainer', 'Area', 'Outlet', 'Batch', 'Tanggal', 'Durasi (jam)', 'Hadir', 'Terjadwal', 'Rata-rata Skor', 'Status']];
    EU.sessions({ category }).forEach((r) => {
      const k = EU.sessionStats(r);
      rows.push([r.id, r.title, r.category, r.trainerName, r.trainerLevel, r.areaId, EU.outletName(r.outletId), r.batch, r.date, r.durationHours, EU.isRecorded(r) ? k.attended : '', k.expected, k.avgScore == null ? '' : EU.round(k.avgScore, 1), r.status]);
    });
    EU.exportCSV(`attendance_${(category || 'semua').replace(/\W+/g, '_').toLowerCase()}.csv`, rows);
  };

  // ------------------------------------------------------------ session detail / attendance / verification
  const canEditAtt = (s) => isMaster() || (isStoreTr() && s.outletId === EU.state.outletId && ['Terjadwal', 'Ditolak'].includes(s.status));

  EU.openSession = (id) => {
    const s = Store.get('sessions', id); if (!s) return;
    const edit = canEditAtt(s);
    // Crew hanya melihat presensi dan skornya sendiri
    const rows = s.expected.map((sid) => EU.staffById(sid)).filter((p) => p && (EU.state.role !== 'staff' || p.id === EU.state.staffId));
    const att = (sid) => EU.attRow(s.id, sid);
    const showCode = EU.state.role !== 'staff';
    const body = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Area / Outlet</div><div class="font-bold mt-0.5">${esc(s.areaId)} • ${esc(EU.outletName(s.outletId))}</div></div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Trainer</div><div class="font-bold mt-0.5">${esc(s.trainerName)} <span class="font-normal text-slate-400">(${esc(s.trainerLevel)})</span></div></div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Tanggal / Batch / Durasi</div><div class="font-bold mt-0.5">${EU.fmtDate(s.date)} • ${esc(s.batch)} • ${s.durationHours} jam</div></div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Status</div><div class="mt-0.5">${EU.statusBadge(s.status)}</div></div>
      </div>
      <div class="text-xs text-slate-600 bg-blue-50/50 p-3 rounded-xl border border-blue-100 mb-3"><strong>${esc(EU.cat(s.category))}</strong> — ${esc(s.notes || '')}<br>Bukti: <strong>${esc(s.proof)}</strong>${showCode ? ` • Kode absen: <strong class="font-mono text-bkBlue">${esc(s.code)}</strong>` : ''}</div>
      ${showCode ? EU.sessionTools(s) : ''}
      ${s.status === 'Ditolak' ? `<div class="text-xs bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl mb-3"><strong>Ditolak oleh ${esc(s.reviewedBy || 'Master Trainer')}:</strong> ${esc(s.rejectReason || '-')}</div>` : ''}
      ${s.status === 'Terverifikasi' && s.reviewedBy ? `<div class="text-[11px] text-slate-500 mb-3">Diverifikasi oleh ${esc(s.reviewedBy)} pada ${EU.fmtDate(s.reviewedAt)}.</div>` : ''}
      ${EU.state.role === 'staff' ? '' : EU.sessionMateriBlock(s, (isMaster() || (isStoreTr() && s.outletId === EU.state.outletId)) && s.status !== 'Terverifikasi')}
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left text-xs">
        <thead><tr class="bg-slate-100 font-bold"><th class="px-3 py-2">Peserta</th><th class="px-3 py-2">Jabatan</th><th class="px-3 py-2">Presensi</th><th class="px-3 py-2">Check-in</th>${showCode ? '<th class="px-3 py-2">Selfie</th>' : ''}<th class="px-3 py-2">Skor</th></tr></thead>
        <tbody class="divide-y divide-slate-100">${rows.map((p) => { const r = att(p.id); const cur = r ? r.status : 'Belum Absen'; return `<tr>
          <td class="px-3 py-2 font-semibold">${esc(p.name)}</td><td class="px-3 py-2 text-slate-500">${esc(p.workType)}</td>
          <td class="px-3 py-2">${edit ? `<select id="att-st-${p.id}" data-o="${esc(cur)}" class="px-2 py-1 border rounded-lg">${EU.options(['Belum Absen', 'Hadir', 'Izin', 'Tidak Hadir'], cur)}</select>` : esc(cur)}</td>
          <td class="px-3 py-2 text-slate-500">${r && r.checkIn ? EU.fmtTime(r.checkIn) : '-'}</td>
          ${showCode ? `<td class="px-3 py-2">${r && r.photoId ? `<button type="button" onclick="EU.zoomSelfie('${esc(r.id)}')" aria-label="Lihat selfie ${esc(p.name)}" class="block w-11 h-11 rounded-lg overflow-hidden border border-slate-200 bg-slate-100"><img data-file="${esc(r.photoId)}" alt="" class="w-full h-full object-cover"></button>` : `<span class="text-slate-500">${cur === 'Hadir' ? 'Tidak ada' : '-'}</span>`}</td>` : ''}
          <td class="px-3 py-2">${edit ? `<input id="att-sc-${p.id}" type="number" min="0" max="100" value="${r && r.score != null ? r.score : ''}" data-o="${r && r.score != null ? r.score : ''}" class="w-16 px-2 py-1 border rounded-lg">` : (r && r.score != null ? r.score : '-')}</td></tr>`; }).join('')}</tbody></table></div>`;
    let foot = `<button onclick="EU.closeModal()" class="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300">Tutup</button>`;
    if (edit) foot += EU.btn('Simpan Presensi', `EU.saveAttendance('${s.id}')`, 'bg-slate-700 text-white hover:bg-slate-900');
    if ((isStoreTr() || isMaster()) && ['Terjadwal', 'Ditolak'].includes(s.status) && (isMaster() || s.outletId === EU.state.outletId))
      foot += EU.btn(s.status === 'Ditolak' ? 'Ajukan Ulang' : 'Ajukan Verifikasi', `EU.submitSession('${s.id}')`);
    if (isMaster()) foot = EU.btn('Edit Sesi', `EU.openRecord('sessions','${s.id}')`, 'bg-bkOrange text-white hover:opacity-90') + ' ' + foot;
    if (isMaster() && s.status === 'Pending') {
      foot += EU.btn('Tolak…', `EU.openReject('${s.id}')`, 'bg-bkRed text-white hover:opacity-90');
      foot += EU.btn('Setujui &amp; Verifikasi', `EU.verifySession('${s.id}')`);
    }
    EU.openModal(s.title, body, `<div class="flex flex-wrap gap-2 justify-end">${foot}</div>`, true); EU.hydrateFiles(EU.$('modal-body'));
  };

  EU.saveAttendance = (sid, silent) => {
    const s = Store.get('sessions', sid); if (!s || !canEditAtt(s)) return false;
    let n = 0;
    for (const pid of s.expected) {
      const sel = EU.$('att-st-' + pid); if (!sel) continue;
      const sc = EU.$('att-sc-' + pid), prev = EU.attRow(sid, pid);
      const stEdit = sel.value !== sel.dataset.o, scEdit = sc.value !== sc.dataset.o;
      if (!stEdit && !scEdit) continue; // baris yang tidak disentuh dibiarkan: bisa jadi crew baru saja check-in / post-test
      const status = stEdit || !prev ? sel.value : prev.status, scRaw = scEdit ? sc.value : prev && prev.score != null ? String(prev.score) : '';
      if (status === 'Belum Absen') { if (prev) { Store.put('att', { id: sid + '__' + pid, deleted: true }); n++; } continue; }
      let score = scRaw === '' ? null : Math.max(0, Math.min(100, +scRaw));
      if (status !== 'Hadir') score = null;
      const checkIn = status === 'Hadir' ? (prev && prev.checkIn) || (s.date + 'T09:00:00') : null;
      const row = { ...prev, id: sid + '__' + pid, sid, staffId: pid, status, checkIn, score };
      if (!prev || prev.status !== status || prev.score !== score) { Store.put('att', row); n++; }
    }
    if (n) EU.audit('Presensi diubah', sid, n + ' baris');
    if (!silent) { EU.toast('Presensi disimpan.'); EU.openSession(sid); }
    return true;
  };

  EU.submitSession = (sid) => {
    const s = Store.get('sessions', sid); if (!s) return;
    EU.saveAttendance(sid, true);
    if (s.date > EU.today()) return EU.toast('Sesi belum berlangsung — tidak bisa diajukan sebelum ' + EU.fmtDate(s.date) + '.', 'warning');
    const hadir = EU.attOfSession(sid).filter((r) => r.status === 'Hadir').length;
    if (!hadir) return EU.toast('Belum ada peserta Hadir. Isi presensi dulu.', 'warning');
    if (isStoreTr() && !(s.photos || []).length) return EU.toast('Ambil foto absensi trainer dulu sebagai bukti sesi berjalan.', 'warning');
    Store.put('sessions', { ...s, status: 'Pending', submittedBy: EU.state.user.name, submittedAt: EU.today(), rejectReason: null });
    EU.audit('Sesi diajukan', sid, s.title);
    EU.notify('role:master_trainer', 'Verifikasi: ' + s.title, `${EU.outletName(s.outletId)} (${s.batch}, ${EU.fmtDate(s.date)}) diajukan oleh ${EU.state.user.name}. Hadir ${hadir}/${s.expected.length}.`, 'sessions/' + sid);
    EU.closeModal(); EU.toast('Sesi diajukan ke Master Trainer.');
  };

  EU.verifySession = (sid) => {
    const s = Store.get('sessions', sid); if (!s || !isMaster()) return;
    EU.saveAttendance(sid, true); // koreksi yang sedang terbuka di modal ikut disimpan
    Store.put('sessions', { ...s, status: 'Terverifikasi', reviewedBy: EU.state.user.name, reviewedAt: EU.today(), rejectReason: null });
    EU.audit('Sesi diverifikasi', sid, s.title);
    EU.notify('outlet:' + s.outletId, 'Terverifikasi: ' + s.title, `Sesi ${EU.fmtDate(s.date)} disetujui. Jam & skor peserta sekarang dihitung.`, 'sessions/' + sid);
    EU.closeModal(); EU.toast('Sesi berhasil diverifikasi.');
  };
  EU.openReject = (sid) => {
    EU.openModal('Tolak Sesi', `<p class="text-xs text-slate-600 mb-2">Alasan penolakan wajib diisi supaya Store Trainer tahu apa yang diperbaiki.</p><textarea id="rej-reason" rows="4" class="${EU.inputCls} text-xs" placeholder="Contoh: Dua peserta tanpa jam check-in…"></textarea>`,
      EU.btnCancel + EU.btn('Tolak Sesi', `EU.rejectSession('${sid}')`, 'bg-bkRed text-white'));
  };
  EU.rejectSession = (sid) => {
    const s = Store.get('sessions', sid); if (!s || !isMaster()) return;
    const reason = EU.val('rej-reason');
    if (reason.length < 5) return EU.toast('Alasan penolakan wajib diisi.', 'warning');
    Store.put('sessions', { ...s, status: 'Ditolak', reviewedBy: EU.state.user.name, reviewedAt: EU.today(), rejectReason: reason });
    EU.audit('Sesi ditolak', sid, reason);
    EU.notify('outlet:' + s.outletId, 'Ditolak: ' + s.title, reason, 'sessions/' + sid);
    EU.closeModal(); EU.toast('Sesi ditolak, notifikasi terkirim ke outlet.', 'warning');
  };

  // ------------------------------------------------------------ add / schedule session
  EU.openAddSession = (defCat, pre) => {
    pre = pre || {};
    const outlets = EU.scopedOutlets();
    const titles = [...new Set(Store.all('sessions').map((s) => s.title))].sort();
    const defOutlet = pre.outletId || (isStoreTr() ? EU.state.outletId : outlets[0].id);
    // Trainer utama outlet (atau Store Trainer yang sedang masuk); tanpa itu, pengguna sendiri
    const trainerOf = (oid) => { const id = (isStoreTr() && EU.state.staffId) || EU.trainerIds(EU.outlet(oid))[0], s = id && EU.staffById(id); return s ? s.name : ''; };
    const defTrainer = trainerOf(defOutlet);
    const body = `<div class="space-y-3 text-xs">
      ${EU.field('Judul Training', `<input id="ns-title" list="ns-titles" value="${esc(pre.title || '')}" class="${EU.inputCls}" placeholder="Contoh: Kalibrasi Espresso"><datalist id="ns-titles">${titles.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Kategori', `<select id="ns-cat" class="${EU.inputCls}">${EU.options(EU.catOpts(), defCat || 'Generic & External')}</select>`)}
        ${EU.field('Batch', `<select id="ns-batch" class="${EU.inputCls}"><option>Batch 1</option><option>Batch 2</option></select>`)}</div>
      <div class="grid grid-cols-2 gap-3">${EU.field('Outlet', `<select id="ns-outlet" ${isStoreTr() ? 'disabled' : ''} class="${EU.inputCls}">${EU.options(outlets.map((o) => [o.id, `${o.areaId} — ${o.name}`]), defOutlet)}</select>`)}
        ${EU.field('Tanggal', `<input id="ns-date" type="date" value="${pre.date || EU.today()}" class="${EU.inputCls}">`)}</div>
      <div class="grid grid-cols-3 gap-3">${EU.field('Durasi (jam)', `<input id="ns-dur" type="number" min="1" max="12" value="2" class="${EU.inputCls}">`)}
        ${EU.field('Trainer', `<input id="ns-trainer" value="${esc(defTrainer || EU.state.user.name)}" class="${EU.inputCls}">`)}
        ${EU.field('Level Trainer', `<select id="ns-tlevel" class="${EU.inputCls}">${EU.options(['Master', 'Store', 'Buddy'], isMaster() && !defTrainer ? 'Master' : 'Store')}</select>`)}</div>
      ${EU.field('Bukti Kehadiran', `<select id="ns-proof" class="${EU.inputCls}"><option>Kode Sesi</option><option>Foto Dokumentasi</option></select>`)}
      ${EU.field('Materi training (opsional)', `<select id="ns-materi" class="${EU.inputCls}"><option value="">— Tanpa materi —</option>${EU.options(EU.materiPublished().map((m) => [m.id, `${m.title} (${m.category})`]))}</select>`)}
      ${EU.field('Catatan', `<input id="ns-notes" class="${EU.inputCls}">`)}
      <p class="text-[11px] text-slate-500">Peserta terjadwal = seluruh karyawan aktif outlet (${'<span id="ns-count"></span>'}). Sesi dibuat berstatus <strong>Terjadwal</strong>; check-in staf pakai kode sesi yang dibuat otomatis.</p></div>`;
    EU.openModal('Jadwalkan Sesi Training', body, EU.btnCancel + EU.btn('Simpan', 'EU.saveNewSession()'));
    const upd = () => { const o = EU.$('ns-outlet').value; EU.$('ns-count').textContent = EU.staffOfOutlet(o).length + ' orang'; };
    let autoName = EU.val('ns-trainer');
    EU.$('ns-outlet').onchange = () => {
      upd();
      if (EU.val('ns-trainer') !== autoName) return; // sudah diketik manual: jangan ditimpa
      const t = trainerOf(EU.$('ns-outlet').value);
      EU.$('ns-trainer').value = autoName = t || EU.state.user.name;
      EU.$('ns-tlevel').value = isMaster() && !t ? 'Master' : 'Store';
    };
    upd();
  };
  EU.saveNewSession = () => {
    const title = EU.val('ns-title'), date = EU.val('ns-date'), outletId = isStoreTr() ? EU.state.outletId : EU.val('ns-outlet');
    const dur = +EU.val('ns-dur');
    if (title.length < 3) return EU.toast('Judul training wajib diisi.', 'warning');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return EU.toast('Tanggal tidak valid.', 'warning');
    if (!(dur >= 1 && dur <= 12)) return EU.toast('Durasi 1–12 jam.', 'warning');
    const o = EU.outlet(outletId); if (!o) return;
    const expected = EU.staffOfOutlet(outletId).map((s) => s.id);
    if (!expected.length) return EU.toast('Outlet ini belum punya karyawan aktif.', 'warning');
    let code; const codes = new Set(Store.all('sessions').map((s) => s.code));
    do { code = `BK-${date.slice(0, 4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`; } while (codes.has(code));
    const ses = { id: EU.uid('SES'), title, category: EU.val('ns-cat'), outletId, areaId: o.areaId, batch: EU.val('ns-batch'), date, durationHours: dur,
      trainerId: null, trainerName: EU.val('ns-trainer') || EU.state.user.name, trainerLevel: EU.val('ns-tlevel'), code, status: 'Terjadwal',
      proof: EU.val('ns-proof'), notes: EU.val('ns-notes'), materiId: EU.val('ns-materi') || null, expected, createdBy: EU.state.user.name };
    const tk = EU.trainerKeyer()(ses); if (EU.staffById(tk)) ses.trainerId = tk; // supaya masuk portofolio orang yang tepat
    Store.put('sessions', ses);
    EU.audit('Sesi dijadwalkan', ses.id, `${title} • ${o.name} • ${date}`);
    EU.notify('outlet:' + outletId, 'Sesi baru: ' + title, `${EU.fmtDate(date)} • ${ses.batch} • kode check-in ${code}`, 'sessions/' + ses.id);
    EU.closeModal(); EU.toast('Sesi dijadwalkan. Kode check-in: ' + code);
  };

  // =================================================================== CERTIFICATION
  V.certification = () => {
    const certs = EU.certsScoped().map((c) => ({ ...c, status: EU.certStatus(c) })).sort((a, b) => (a.expires < b.expires ? -1 : 1));
    const q = EU.ui.certStatus;
    const shown = q === 'ALL' ? certs : certs.filter((c) => c.status === q);
    const bc = EU.beltCounts();
    return `
    ${EU.filterBar(`Menampilkan ${shown.length} dari ${certs.length} sertifikat`)}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      ${EU.BELTS.map((b) => `<div class="${card} p-5 flex items-center justify-between"><div>${EU.beltBadge(b)}<div class="text-[11px] text-slate-500 mt-2">Total Karyawan</div></div><div class="text-3xl font-extrabold">${bc[b]}</div></div>`).join('')}
    </div>
    <section class="print-card ${card} p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 class="text-sm sm:text-[15px] font-bold">Daftar Sertifikat &amp; Status Berlaku</h2>
        <div class="no-print flex flex-wrap gap-2 items-center">
          <select onchange="EU.ui.certStatus=this.value; EU.render()" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white">${EU.options([['ALL', 'Semua Status'], 'Aktif', 'Segera Habis', 'Kedaluwarsa'], q)}</select>
          ${isMaster() ? `<button onclick="EU.openAddCert()" class="px-4 py-2 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-xs font-semibold">+ Update Belt / Sertifikat</button>` : ''}
          <button onclick="EU.exportCerts()" class="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-semibold">Export CSV</button></div></div>
      <p class="text-[11px] text-slate-500 mb-3">Status dihitung otomatis dari tanggal berakhir: Kedaluwarsa bila lewat, Segera Habis bila sisa ≤ ${EU.EXPIRY_WARN_DAYS} hari.</p>
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
        <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Karyawan')}${th('Jenis Sertifikat')}${th('Level Belt', 'text-center')}${th('Terbit', 'text-center')}${th('Berakhir', 'text-center')}${th('Status', 'text-center')}${isMaster() ? th('', 'text-center') : ''}</tr></thead>
        <tbody class="divide-y divide-slate-200">${shown.length ? shown.slice(0, 200).map((c) => { const st = EU.staffById(c.staffId); return `<tr class="hover:bg-blue-50/40">
          <td class="px-4 py-3.5"><div class="font-bold">${esc(st.name)}</div><div class="text-[11px] text-slate-500">Bagi Kopi ${esc(EU.outletName(st.outletId))}</div></td>
          <td class="px-4 py-3.5">${esc(c.certType)}</td><td class="px-4 py-3.5 text-center">${EU.beltBadge(c.belt)}</td>
          <td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.fmtDate(c.issued)}</td><td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.fmtDate(c.expires)}</td>
          <td class="px-4 py-3.5 text-center">${EU.certBadge(c.status)}</td>${isMaster() ? `<td class="px-4 py-3.5 text-center">${EU.editBtn('certs', c.id)}</td>` : ''}</tr>`; }).join('') : EU.empty('Tidak ada sertifikat.', 7)}</tbody></table></div>
      ${shown.length > 200 ? `<p class="text-[11px] text-slate-500 mt-2">Menampilkan 200 pertama — gunakan filter area/status atau Export CSV.</p>` : ''}
    </section>`;
  };
  EU.exportCerts = () => {
    const rows = [['Karyawan', 'ID', 'Outlet', 'Jenis Sertifikat', 'Belt', 'Terbit', 'Berakhir', 'Status']];
    EU.certsScoped().forEach((c) => { const s = EU.staffById(c.staffId); rows.push([s.name, s.id, EU.outletName(s.outletId), c.certType, c.belt, c.issued, c.expires, EU.certStatus(c)]); });
    EU.exportCSV('sertifikat.csv', rows);
  };
  EU.openAddCert = () => {
    const list = EU.scopedStaff().sort((a, b) => a.name.localeCompare(b.name));
    EU.openModal('Update Belt / Sertifikat Karyawan', `<div class="space-y-3 text-xs">
      ${EU.field('Karyawan', `<select id="crt-staff" class="${EU.inputCls}">${EU.options(list.map((s) => [s.id, `${s.name} — ${EU.outletName(s.outletId)} (${s.workType})`]))}</select>`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Jenis Sertifikat', `<select id="crt-type" class="${EU.inputCls}"><option value="Verified Staff Belt">Sabuk Crew</option><option>Food Safety &amp; K3</option><option>Halal Awareness</option></select>`)}
        ${EU.field('Level Belt', `<select id="crt-belt" class="${EU.inputCls}">${EU.options(EU.BELTS)}</select>`)}</div>
      <div class="grid grid-cols-2 gap-3">${EU.field('Tanggal Terbit', `<input id="crt-issued" type="date" value="${EU.today()}" class="${EU.inputCls}">`)}
        ${EU.field('Berakhir (default +12 bulan)', `<input id="crt-exp" type="date" value="${EU.addMonths(EU.today(), 12)}" class="${EU.inputCls}">`)}</div>
      <p class="text-[11px] text-slate-500">Untuk <strong>Sabuk Crew</strong>, level sabuk crew ikut diperbarui.</p></div>`,
      EU.btnCancel + EU.btn('Simpan', 'EU.saveCert()'));
  };
  EU.saveCert = () => {
    const staffId = EU.val('crt-staff'), issued = EU.val('crt-issued'), exp = EU.val('crt-exp');
    const st = EU.staffById(staffId); if (!st) return;
    if (!issued || !exp || exp <= issued) return EU.toast('Tanggal berakhir harus setelah tanggal terbit.', 'warning');
    const certType = EU.$('crt-type').value, belt = EU.val('crt-belt');
    Store.put('certs', { id: EU.uid('CRT'), staffId, certType, belt, issued, expires: exp });
    if (certType === 'Verified Staff Belt' && st.belt !== belt) Store.put('staff', { ...st, belt });
    EU.audit('Sertifikat ditambahkan', staffId, `${certType} ${belt}`);
    EU.closeModal(); EU.toast('Sertifikat disimpan.');
  };

  // =================================================================== TNA
  V.tna = () => {
    const outletIds = new Set(EU.scopedOutlets().map((o) => o.id));
    const list = Store.all('tna').filter((t) => outletIds.has(t.outletId)).sort((a, b) => (a.date < b.date ? 1 : -1));
    const pc = { High: 'bg-red-100 text-bkRed', Medium: 'bg-amber-100 text-amber-700', Low: 'bg-slate-100 text-slate-600' };
    const sc = { Approved: 'bg-emerald-100 text-emerald-700', Pending: 'bg-amber-100 text-amber-700', Rejected: 'bg-rose-100 text-rose-700' };
    return `<div class="flex justify-end mb-4"><button onclick="EU.openAddTNA()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">+ Ajukan TNA</button></div>
    <div class="${card} overflow-x-auto"><table class="w-full text-left border-collapse text-xs">
      <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Topik')}${th('Outlet / Area')}${th('Pengaju')}${th('Tanggal')}${th('Prioritas', 'text-center')}${th('Status', 'text-center')}${th('Aksi', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-200">${list.length ? list.map((t) => { const rq = EU.staffById(t.requesterId); return `<tr data-row="${esc(t.id)}" class="hover:bg-blue-50/40">
        <td class="px-4 py-3 font-semibold">${esc(t.topic)}</td><td class="px-4 py-3">${esc(EU.outletName(t.outletId))} (${esc(EU.areaOf(t.outletId))})</td>
        <td class="px-4 py-3">${esc(rq ? rq.name : t.requesterName || '-')}</td><td class="px-4 py-3 whitespace-nowrap">${EU.fmtDate(t.date)}</td>
        <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${pc[t.priority] || pc.Low}">${esc(t.priority)}</span></td>
        <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${sc[t.status] || sc.Pending}">${esc(t.status)}</span></td>
        <td class="px-4 py-3 text-center whitespace-nowrap">${isMaster() && t.status === 'Pending' ? `<button onclick="EU.decideTNA('${t.id}','Approved')" class="px-2.5 py-1 rounded-full bg-bkBlue text-white text-[10px] font-semibold">Approve</button> <button onclick="EU.decideTNA('${t.id}','Rejected')" class="px-2.5 py-1 rounded-full bg-slate-200 text-[10px] font-semibold">Tolak</button>` : (isMaster() && t.status === 'Approved' ? `<button onclick="EU.scheduleFromTNA('${t.id}')" class="px-2.5 py-1 rounded-full bg-bkOrange text-white text-[10px] font-semibold">Jadwalkan</button>` : '-')}${isMaster() ? ' <span class="text-slate-300">|</span> ' + EU.editBtn('tna', t.id) : ''}</td></tr>`; }).join('') : EU.empty('Belum ada pengajuan TNA.', 7)}</tbody></table></div>`;
  };
  EU.openAddTNA = () => {
    const outlets = EU.scopedOutlets();
    EU.openModal('Ajukan Training Needs (TNA)', `<div class="space-y-3 text-xs">
      ${EU.field('Topik', `<input id="tna-topic" class="${EU.inputCls}" placeholder="Topik training…">`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Outlet', `<select id="tna-outlet" ${isStoreTr() ? 'disabled' : ''} class="${EU.inputCls}">${EU.options(outlets.map((o) => [o.id, `${o.areaId} — ${o.name}`]), isStoreTr() ? EU.state.outletId : null)}</select>`)}
        ${EU.field('Prioritas', `<select id="tna-prio" class="${EU.inputCls}">${EU.options(['High', 'Medium', 'Low'], 'Medium')}</select>`)}</div></div>`,
      EU.btnCancel + EU.btn('Kirim', 'EU.saveTNA()'));
  };
  EU.saveTNA = () => {
    const topic = EU.val('tna-topic'); if (topic.length < 3) return EU.toast('Topik wajib diisi.', 'warning');
    const outletId = isStoreTr() ? EU.state.outletId : EU.val('tna-outlet');
    const o = EU.outlet(outletId);
    const requesterId = isStoreTr() ? EU.state.staffId || (o && o.storeTrainerId) : null;
    const id = EU.uid('TNA'); Store.put('tna', { id, topic, outletId, requesterId, requesterName: EU.state.user.name, priority: EU.val('tna-prio'), status: 'Pending', date: EU.today() });
    EU.audit('TNA diajukan', outletId, topic);
    EU.notify('role:master_trainer', 'TNA baru: ' + topic, `Dari ${EU.outletName(outletId)} oleh ${EU.state.user.name}.`, 'tna/' + id);
    EU.closeModal(); EU.toast('TNA diajukan.');
  };
  EU.decideTNA = (id, status) => {
    const t = Store.get('tna', id); if (!t || !isMaster()) return;
    Store.put('tna', { ...t, status, decidedBy: EU.state.user.name });
    EU.audit('TNA ' + status, id, t.topic);
    EU.notify('outlet:' + t.outletId, `TNA ${status === 'Approved' ? 'disetujui' : 'ditolak'}: ${t.topic}`, status === 'Approved' ? 'Sesi akan dijadwalkan oleh Master Trainer.' : 'Silakan ajukan ulang dengan data pendukung.', 'tna/' + id);
    EU.toast(status === 'Approved' ? 'TNA disetujui.' : 'TNA ditolak.');
  };
  EU.scheduleFromTNA = (id) => { const t = Store.get('tna', id); if (t) EU.openAddSession('Outlet Technical', { title: t.topic, outletId: t.outletId }); };
})();
