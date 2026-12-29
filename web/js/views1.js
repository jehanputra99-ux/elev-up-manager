/* Elev-Up Manager — views part 1: Home, Attendance + session workflow, Certification, TNA */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = (EU.views = EU.views || {});
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
  const isMaster = () => EU.state.role === 'master_trainer';
  const isStoreTr = () => EU.state.role === 'store_trainer';

  const byStatus = (s) => { const v = EU.ui.attStatus || 'ALL'; return v === 'ALL' || (v === 'TODO' ? EU.isOverdue(s) : v === 'Terjadwal' ? s.status === v && !EU.isOverdue(s) : s.status === v); };
  EU.openAtt = (status) => { EU.ui.attCat = 'ALL'; EU.ui.attStatus = status; EU.go('attendance', true); const el = status !== 'ALL' && EU.$('att-list'); if (el) el.scrollIntoView({ block: 'start' }); };

  // =================================================================== HOME
  V.home = () => {
    const k = EU.kpiHome();
    const sess = EU.sessions();
    const cur = new Date();
    const f = EU.state.filters;
    const monthIdx = f.month !== 'ALL' ? +f.month : (f.year === String(cur.getFullYear()) ? cur.getMonth() : 11);
    const batches = EU.batchStats(f.year, monthIdx);
    const todo = sess.filter(EU.isOverdue);
    return `
    ${EU.filterBar(`Menampilkan ${sess.length} sesi (${f.year})`)}
    <div class="bk-kpis grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <button type="button" onclick="EU.ui.masterTab='outlets'; EU.go('master_editor')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Total Outlet</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.outlets}</span><span class="text-xs font-bold text-bkBlue">Outlet Aktif</span></div>
        <div class="text-[11px] text-slate-500 mt-2">${EU.activeStaff().length} karyawan aktif (Barista, Kitchen, Waiters)</div></button>
      <button type="button" onclick="EU.go('hour_staff')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Total Jam Aktual</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.hours}</span><span class="text-xs font-bold text-emerald-600">Jam</span></div>
        <div class="text-[11px] text-slate-500 mt-2">Jumlah jam sesi × peserta Hadir, hanya training yang sudah selesai</div></button>
      <button type="button" onclick="EU.openAtt('ALL')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Tingkat Kehadiran</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${k.pct == null ? '-' : k.pct + '%'}</span><span class="text-xs font-bold text-bkBlue">${k.att}/${k.exp}</span></div>
        <div class="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden"><div class="h-full bg-bkBlue rounded-full" style="width:${k.pct || 0}%"></div></div></button>
      <button type="button" onclick="EU.openAtt('TODO')" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">Belum Selesai</div>
        <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold text-bkOrange">${todo.length}</span><span class="text-xs font-bold text-slate-600">Sesi</span></div>
        <div class="text-[11px] text-slate-500 mt-2">Sudah waktunya, belum diselesaikan Store Trainer</div></button>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
      <div class="${card} p-5"><h2 class="text-sm font-bold">Distribusi Peserta &amp; Kehadiran per Area</h2><p class="text-[11px] text-slate-500 mb-3">Hadir vs terjadwal, sesi yang sudah dicatat</p><div class="h-64 relative"><canvas id="homeDistChart"></canvas></div></div>
      <div class="${card} p-5"><h2 class="text-sm font-bold">Tren Jam Training Bulanan</h2><p class="text-[11px] text-slate-500 mb-3">Jam peserta hadir per bulan (${esc(f.year)})</p><div class="h-64 relative"><canvas id="homeTrendChart"></canvas></div></div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-8 ${card} p-5">
        <div class="flex items-center justify-between gap-2 mb-4"><h2 class="text-sm font-bold">Training Belum Selesai</h2><span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">${todo.length} sesi</span></div>
        <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
          <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Topik')}${th('Outlet / Batch')}${th('Tanggal')}${th('Status')}${th('Aksi', 'text-center')}</tr></thead>
          <tbody class="divide-y divide-slate-200">${todo.length ? todo.map((s) => `<tr class="hover:bg-blue-50/40">
            <td class="px-4 py-3 font-semibold">${esc(s.title)}</td>
            <td class="px-4 py-3 text-slate-600">${esc(s.areaId)} • ${esc(EU.outletName(s.outletId))} • ${esc(s.batch)}</td>
            <td class="px-4 py-3 whitespace-nowrap text-slate-600">${EU.when(s)}</td>
            <td class="px-4 py-3">${EU.statusBadge(s.status)}</td>
            <td class="px-4 py-3 text-center"><button onclick="EU.openSession('${s.id}')" class="px-3.5 py-1.5 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-[11px] font-semibold whitespace-nowrap">Buka Sesi</button></td></tr>`).join('') : EU.empty('Semua training sudah diselesaikan.', 5)}</tbody></table></div>
      </div>
      <div class="lg:col-span-4 ${card} p-5 flex flex-col justify-between">
        <div><h2 class="text-sm font-bold">Batch Asesmen — ${EU.MONTHS[monthIdx]} ${esc(f.year)}</h2>
          <p class="text-[11px] text-slate-500 mt-0.5 mb-4">Maks. 2 batch per bulan • skor asesmen = rata-rata post-test peserta Hadir (training yang sudah selesai).</p>
          <div class="space-y-3">${batches.map((b) => `<div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div><div class="text-sm font-bold">${b.batch}</div><div class="text-[11px] text-slate-500">${b.sessions} sesi • ${b.scored} peserta dinilai</div></div>
            <div class="text-right"><div class="text-2xl font-extrabold text-bkBlue">${b.avg == null ? '-' : Math.round(b.avg)}</div><div class="text-[10px] text-slate-500">Rata-rata</div></div></div>`).join('')}</div></div>
        <button onclick="EU.go('attendance')" class="mt-5 w-full py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-bkBlue text-xs font-bold">Buka Daftar Absensi</button>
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
          ${isMaster() ? `<button onclick="EU.openAddSession('${category}')" class="px-4 py-2 rounded-full bg-bkBlueLight hover:bg-bkBlue text-white text-xs font-semibold">+ Jadwalkan Sesi</button>` : ''}
          <button onclick="EU.exportSessions('${category}')" class="px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold">Unduh CSV</button>
        </div></div>
      <div class="no-print flex flex-wrap gap-2 mb-4" role="group" aria-label="Status sesi">
        ${[['ALL', 'Semua Status'], ['TODO', 'Belum Selesai'], ['Terjadwal', 'Terjadwal'], ['Ditolak', 'Dikembalikan'], ['Terverifikasi', 'Selesai']].map(([k, l]) => `<button type="button" onclick="EU.ui.attStatus='${k}'; EU.render()" aria-pressed="${st === k}" class="bk-chip ${st === k ? 'on' : ''}">${l}</button>`).join('')}
      </div>
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
        <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Judul Training')}${th('Trainer')}${th('Area / Outlet')}${th('Batch', 'text-center')}${th('Tanggal', 'text-center')}${th('Kehadiran', 'text-center')}${th('Status', 'text-center')}${th('Detail', 'text-center')}</tr></thead>
        <tbody class="divide-y divide-slate-200">${rows.length ? rows.map((r) => {
          const k = EU.sessionStats(r);
          return `<tr class="hover:bg-blue-50/40">
            <td class="px-4 py-3.5 font-semibold">${esc(r.title)}${category ? '' : `<div class="text-[10px] font-medium text-slate-500">${esc(EU.cat(r.category))}</div>`}</td><td class="px-4 py-3.5 text-slate-700">${esc(r.trainerName)}<div class="text-[10px] text-slate-400">${esc(r.trainerLevel)}</div></td>
            <td class="px-4 py-3.5"><div class="font-bold">${esc(r.areaId)}</div><div class="text-[11px] text-slate-500">Bagi Kopi ${esc(EU.outletName(r.outletId))}</div></td>
            <td class="px-4 py-3.5 text-center whitespace-nowrap">${esc(r.batch)}</td><td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.when(r)}</td>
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
    const rows = [['ID', 'Judul Training', 'Kategori', 'Trainer', 'Level Trainer', 'Area', 'Outlet', 'Batch', 'Tanggal', 'Jam Mulai', 'Durasi (jam)', 'Hadir', 'Terjadwal', 'Rata-rata Skor', 'Status']];
    EU.sessions({ category }).forEach((r) => {
      const k = EU.sessionStats(r);
      rows.push([r.id, r.title, r.category, r.trainerName, r.trainerLevel, r.areaId, EU.outletName(r.outletId), r.batch, r.date, r.startTime || '', r.durationHours, EU.isRecorded(r) ? k.attended : '', k.expected, k.avgScore == null ? '' : EU.round(k.avgScore, 1), EU.statusLabel(r.status)]);
    });
    EU.exportCSV(`attendance_${(category || 'semua').replace(/\W+/g, '_').toLowerCase()}.csv`, rows);
  };

  // ------------------------------------------------------------ session detail / attendance / verification
  const canEditAtt = (s) => isMaster() || (isStoreTr() && s.outletId === EU.state.outletId && s.status !== 'Terverifikasi');

  EU.openSession = (id) => {
    const s = Store.get('sessions', id); if (!s) return;
    const edit = canEditAtt(s);
    // Crew hanya melihat presensi dan skornya sendiri
    const rows = s.expected.map((sid) => EU.staffById(sid)).filter((p) => p && (EU.state.role !== 'staff' || p.id === EU.state.staffId));
    const att = (sid) => EU.attRow(s.id, sid);
    const notStaff = EU.state.role !== 'staff';
    const body = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Area / Outlet</div><div class="font-bold mt-0.5">${esc(s.areaId)} • ${esc(EU.outletName(s.outletId))}</div></div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Trainer</div><div class="font-bold mt-0.5">${esc(s.trainerName)} <span class="font-normal text-slate-400">(${esc(s.trainerLevel)})</span></div></div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Waktu</div><div class="font-bold mt-0.5">${EU.when(s)} • ${s.durationHours} jam</div>${isMaster() ? `<div class="text-slate-500">${esc(s.batch)}</div>` : ''}</div>
        <div class="p-3 bg-slate-50 rounded-xl border"><div class="text-slate-500">Status</div><div class="mt-0.5">${EU.statusBadge(s.status)}</div></div>
      </div>
      <div class="text-xs text-slate-600 bg-blue-50/50 p-3 rounded-xl border border-blue-100 mb-3"><strong>${esc(EU.cat(s.category))}</strong>${s.notes ? ` — ${esc(s.notes)}` : ''}</div>
      ${notStaff ? EU.sessionTools(s) : ''}
      ${s.status === 'Ditolak' ? `<div class="text-xs bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl mb-3"><strong>Dikembalikan oleh ${esc(s.reviewedBy || 'Master Trainer')}:</strong> ${esc(s.rejectReason || '-')}</div>` : ''}
      ${s.status === 'Terverifikasi' && (s.reviewedBy || s.submittedBy) ? `<div class="text-[11px] text-slate-500 mb-3">Diselesaikan oleh ${esc(s.reviewedBy || s.submittedBy)} pada ${EU.fmtDate(s.reviewedBy ? s.reviewedAt : s.submittedAt)}.</div>` : ''}
      ${EU.state.role === 'staff' ? '' : EU.sessionMateriBlock(s, (isMaster() || (isStoreTr() && s.outletId === EU.state.outletId)) && s.status !== 'Terverifikasi')}
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left text-xs">
        <thead><tr class="bg-slate-100 font-bold"><th class="px-3 py-2">Peserta</th><th class="px-3 py-2">Jabatan</th><th class="px-3 py-2">Kehadiran</th><th class="px-3 py-2">Jam Absen</th>${notStaff ? '<th class="px-3 py-2">Selfie</th>' : ''}<th class="px-3 py-2">Nilai Post-Test</th></tr></thead>
        <tbody class="divide-y divide-slate-100">${rows.map((p) => { const r = att(p.id); const cur = r ? r.status : 'Belum Absen';
          // Sudah absen dengan foto (selfie crew, atau foto trainer kalau ia juga peserta): langsung Hadir, tidak ada yang perlu dipilih
          const own = (s.photos || []).filter((x) => x.byId === p.id).pop(), pic = r && r.photoId ? r.photoId : own && cur === 'Hadir' ? own.id : null, manual = edit && !pic && !(r && r.photoOld);
          return `<tr>
          <td class="px-3 py-2 font-semibold">${esc(p.name)}</td><td class="px-3 py-2 text-slate-500">${esc(p.workType)}${EU.trTag(p)}</td>
          <td class="px-3 py-2"><span class="font-semibold ${cur === 'Hadir' ? 'text-emerald-600' : 'text-slate-600'}">${esc(cur)}</span>${manual ? ` <button type="button" onclick="this.hidden = true; const e = this.nextElementSibling; e.hidden = false; e.focus()" aria-label="Ubah presensi ${esc(p.name)}" class="ml-1.5 text-[11px] font-semibold text-bkBlue underline">Ubah</button><select hidden aria-label="Presensi ${esc(p.name)}" onchange="EU.setAttendance('${esc(s.id)}', '${esc(p.id)}', this.value)" class="mt-1 px-2 py-1 border rounded-lg">${EU.options(['Belum Absen', 'Hadir', 'Izin', 'Tidak Hadir'], cur)}</select>` : ''}</td>
          <td class="px-3 py-2 text-slate-500">${r && r.checkIn ? EU.fmtTime(r.checkIn) : '-'}</td>
          ${notStaff ? `<td class="px-3 py-2">${pic ? `<button type="button" onclick="${r.photoId ? `EU.zoomSelfie('${esc(r.id)}')` : `EU.openPhotos('${esc(s.id)}')`}" aria-label="Lihat ${r.photoId ? 'selfie' : 'foto'} ${esc(p.name)}" class="block w-11 h-11 rounded-lg overflow-hidden border border-slate-200 bg-slate-100"><img data-file="${esc(pic)}" alt="" class="w-full h-full object-cover"></button>` : `<span class="text-slate-500">${r && r.photoOld ? 'Dihapus (lebih dari 3 bulan)' : cur === 'Hadir' ? 'Tidak ada' : '-'}</span>`}</td>` : ''}
          <td class="px-3 py-2">${r && r.score != null ? `<strong>${r.score}</strong>${edit && s.status !== 'Terverifikasi' ? ` <button type="button" onclick="EU.resetScore('${esc(r.id)}')" class="ml-1.5 text-[11px] font-semibold text-bkBlue underline">Ulangi</button>` : ''}` : '<span class="text-slate-500">Belum</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
    let foot = `<button onclick="EU.closeModal()" class="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300">Tutup</button>`;
    if (edit && s.status !== 'Terverifikasi') foot += EU.btn('Selesaikan Training', `EU.finishSession('${s.id}')`);
    if (isMaster()) foot = EU.btn(s.status === 'Terverifikasi' ? 'Edit Data' : 'Ubah Jadwal', `EU.openEditSession('${s.id}')`, 'bg-bkOrange text-white hover:opacity-90') + ' ' + foot;
    if (isMaster() && s.status === 'Terverifikasi') foot += EU.btn('Kembalikan ke Trainer…', `EU.openReject('${s.id}')`, 'bg-bkRed text-white hover:opacity-90');
    EU.openModal(s.title, body, `<div class="flex flex-wrap gap-2 justify-end">${foot}</div>`, true); EU.hydrateFiles(EU.$('modal-body'));
  };

  const reopen = (sid) => { const y = EU.$('modal-body').scrollTop; EU.openSession(sid); EU.$('modal-body').scrollTop = y; };
  // Catatan manual, untuk crew yang tidak bisa absen sendiri (HP rusak, izin). Nilai selalu dari post-test.
  EU.setAttendance = (sid, pid, status) => {
    const s = Store.get('sessions', sid), id = sid + '__' + pid, prev = EU.attRow(sid, pid); if (!s || !canEditAtt(s) || status === (prev ? prev.status : 'Belum Absen')) return;
    if (prev && prev.score != null && status !== 'Hadir' && !confirm('Nilai post-test orang ini ikut terhapus. Lanjutkan?')) return reopen(sid);
    if (status === 'Belum Absen') Store.put('att', { id, deleted: true });
    else Store.put('att', { ...prev, id, sid, staffId: pid, status, checkIn: null, score: null });
    EU.audit('Presensi diubah', sid, `${pid}: ${status}`); EU.toast('Presensi disimpan.'); reopen(sid);
  };
  EU.resetScore = (id) => {
    const a = Store.get('att', id); if (!a || !confirm('Kosongkan nilai ini supaya bisa ikut post-test susulan?')) return;
    Store.put('att', { ...a, score: null }); EU.audit('Nilai dikosongkan', a.sid, a.staffId); EU.toast('Nilai dikosongkan. Buka Post-Test lagi untuk ronde susulan.'); reopen(a.sid);
  };

  // Training selesai = jam & nilai langsung dihitung, tanpa verifikasi Master Trainer
  EU.finishSession = (sid) => {
    const s = Store.get('sessions', sid); if (!s || !canEditAtt(s)) return;
    if (s.date > EU.today()) return EU.toast('Training belum berlangsung. Baru bisa diselesaikan ' + EU.fmtDate(s.date) + '.', 'warning');
    const here = EU.attOfSession(sid).filter((r) => r.status === 'Hadir'), miss = EU.needsTest(s).length;
    if (!EU.crewHere(s).length) return EU.toast('Belum ada crew yang hadir. Minta crew Absen Selfie dulu.', 'warning');
    if (isStoreTr() && !(s.photos || []).length) return EU.toast('Ambil Foto Trainer dulu sebagai bukti training berjalan.', 'warning');
    if (!confirm(`Selesaikan training ini? Hadir ${here.length}/${s.expected.length}.${miss ? ` ${miss} orang belum punya nilai post-test.` : ''}\n\nSetelah selesai, absen dan post-test ditutup.`)) return;
    const by = EU.state.user.name, at = EU.today(), m = isMaster();
    Store.put('sessions', { ...s, status: 'Terverifikasi', rejectReason: null, ...(m ? { reviewedBy: by, reviewedAt: at } : { submittedBy: by, submittedAt: at, reviewedBy: null, reviewedAt: null }) });
    EU.audit('Training selesai', sid, s.title);
    EU.notify(m ? 'outlet:' + s.outletId : 'role:master_trainer', 'Training selesai: ' + s.title, `${EU.outletName(s.outletId)} (${s.batch}, ${EU.fmtDate(s.date)}) diselesaikan oleh ${by}. Hadir ${here.length}/${s.expected.length}.`, 'sessions/' + sid);
    EU.closeModal(); EU.toast('Training selesai. Jamnya sudah dihitung.');
  };
  EU.openReject = (sid) => {
    EU.openModal('Kembalikan ke Trainer', `<p class="text-xs text-slate-600 mb-2">Jam training ini berhenti dihitung sampai Store Trainer memperbaiki dan menyelesaikannya lagi. Tulis apa yang perlu diperbaiki.</p><textarea id="rej-reason" rows="4" class="${EU.inputCls} text-xs" placeholder="Contoh: Foto trainer buram, tolong foto ulang…"></textarea>`,
      EU.btnCancel + EU.btn('Kembalikan', `EU.rejectSession('${sid}')`, 'bg-bkRed text-white'));
  };
  EU.rejectSession = (sid) => {
    const s = Store.get('sessions', sid); if (!s || !isMaster()) return;
    const reason = EU.val('rej-reason');
    if (reason.length < 5) return EU.toast('Tulis dulu apa yang perlu diperbaiki.', 'warning');
    Store.put('sessions', { ...s, status: 'Ditolak', reviewedBy: EU.state.user.name, reviewedAt: EU.today(), rejectReason: reason });
    EU.audit('Sesi dikembalikan', sid, reason);
    EU.notify('outlet:' + s.outletId, 'Dikembalikan: ' + s.title, reason, 'sessions/' + sid);
    EU.closeModal(); EU.toast('Sesi dikembalikan, notifikasi terkirim ke outlet.', 'warning');
  };

  // ------------------------------------------------------------ add / schedule session
  // Satu formulir untuk membuat dan mengubah jadwal. Hanya Master Trainer; server juga menolak yang lain.
  const trainerOf = (oid) => { const id = EU.trainerIds(EU.outlet(oid))[0], s = id && EU.staffById(id); return s ? s.name : ''; }; // trainer utama outlet
  const attended = (sid) => new Set(EU.attOfSession(sid).filter((a) => a.status).map((a) => a.staffId));
  let accts = null; // akun yang sudah aktif, diambil tiap formulir dibuka
  const idle = (id) => !!accts && !accts.has(id);
  const loadAccts = async () => { try { accts = new Set((await EU.api('accounts')).accounts.filter((u) => u.active).map((u) => u.id)); if (EU.nsSync) EU.nsSync(); } catch (e) { /* tanpa tanda akun, formulir tetap bisa dipakai */ } };
  const twinOf = (title, oid, date, id) => { const k = (t) => String(t).trim().toLowerCase().replace(/\s+/g, ' '); return title && Store.all('sessions').find((s) => s.id !== id && s.outletId === oid && s.date === date && k(s.title) === k(title)); };
  const pickList = (people, on, lock) => people.map((p) => `<label class="flex items-center gap-3 px-3 py-2.5 border-b border-slate-100 last:border-0 cursor-pointer"><input type="checkbox" value="${esc(p.id)}" ${on(p) ? 'checked' : ''} ${lock.has(p.id) ? 'disabled' : ''} class="w-4 h-4"><span class="flex-1 min-w-0"><span class="block font-semibold">${esc(p.name)}</span><span class="block text-[11px] text-slate-500">${esc(p.workType || '')}${EU.isTr(p) ? ' • Store Trainer' : ''}${lock.has(p.id) ? ' • sudah tercatat di absensi' : ''}${idle(p.id) ? ' • <strong class="text-bkOrange">akun belum aktif</strong>' : ''}</span></span></label>`).join('') || '<p class="p-3 text-slate-500">Outlet ini belum punya crew aktif.</p>';
  const picked = () => [...document.querySelectorAll('#ns-people input:checked')].map((x) => x.value);
  let notes = () => {};
  const count = () => { notes(); EU.$('ns-count').textContent = `${picked().length} dari ${document.querySelectorAll('#ns-people input').length} orang`; };
  const sessionForm = (d, ses) => {
    const outlets = EU.scopedOutlets(), titles = [...new Set(Store.all('sessions').map((s) => s.title))].sort(), lock = ses ? attended(ses.id) : new Set();
    const crewOf = (oid) => { const l = EU.staffOfOutlet(oid).slice(); if (ses) ses.expected.forEach((id) => { const p = EU.staffById(id); if (p && !l.some((x) => x.id === id)) l.push(p); }); return l.sort((a, b) => a.name.localeCompare(b.name)); };
    const mats = EU.materiPublished().map((m) => [m.id, `${m.title} (${EU.cat(m.category)})`]), old = d.materiId && !mats.some(([id]) => id === d.materiId) && Store.get('materi', d.materiId); if (old) mats.push([old.id, old.title]);
    const body = `<div class="space-y-3 text-xs">
      ${EU.field('Judul Training', `<input id="ns-title" list="ns-titles" value="${esc(d.title || '')}" class="${EU.inputCls}" placeholder="Contoh: Kalibrasi Espresso"><datalist id="ns-titles">${titles.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Outlet', `<select id="ns-outlet" ${ses ? 'disabled' : ''} class="${EU.inputCls}">${EU.options(outlets.map((o) => [o.id, `${o.areaId} — ${o.name}`]), d.outletId)}</select>`)}
        ${EU.field('Kategori', `<select id="ns-cat" class="${EU.inputCls}">${EU.options(EU.catOpts(), d.category)}</select>`)}</div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">${EU.field('Tanggal', `<input id="ns-date" type="date" value="${esc(d.date)}" ${lock.size ? 'disabled' : ''} class="${EU.inputCls}">`)}
        ${EU.field('Jam mulai (WIB)', `<input id="ns-start" type="time" value="${esc(d.startTime || '')}" class="${EU.inputCls}">`)}
        ${EU.field('Durasi (jam)', `<input id="ns-dur" type="number" min="0.5" max="12" step="0.5" value="${esc(d.durationHours)}" class="${EU.inputCls}">`)}</div>
      ${lock.size ? '<p class="text-[11px] text-slate-500">Tanggal tidak bisa diubah karena sudah ada yang tercatat di absensi.</p>' : ''}
      <div class="grid grid-cols-2 gap-3">${EU.field('Nama trainer', `<input id="ns-trainer" value="${esc(d.trainerName)}" class="${EU.inputCls}">`)}
        ${EU.field('Jenis trainer', `<select id="ns-tlevel" class="${EU.inputCls}">${EU.options([['Master', 'Master Trainer'], ['Store', 'Store Trainer'], ['Buddy', 'Buddy']], d.trainerLevel)}</select>`)}</div>
      ${EU.field('Materi (boleh dikosongkan)', `<select id="ns-materi" class="${EU.inputCls}"><option value="">Tanpa materi</option>${EU.options(mats, d.materiId)}</select>`)}
      <div id="ns-note"></div>
      <details class="rounded-xl border border-slate-200" open><summary class="px-3 py-2.5 cursor-pointer font-semibold">Peserta: <span id="ns-count"></span></summary><div id="ns-people" onchange="EU.nsCount()" class="max-h-56 overflow-y-auto border-t border-slate-200"></div></details>
      <div class="grid grid-cols-2 gap-3">${EU.field('Batch asesmen', `<select id="ns-batch" class="${EU.inputCls}">${EU.options(['Batch 1', 'Batch 2'], d.batch)}</select>`)}
        ${EU.field('Catatan', `<input id="ns-notes" value="${esc(d.notes || '')}" class="${EU.inputCls}">`)}</div>
      <p class="text-[11px] text-slate-500">Setelah disimpan, Store Trainer dan peserta mendapat pemberitahuan di aplikasi.</p></div>`;
    EU.openModal(ses ? 'Ubah Jadwal' : 'Jadwalkan Training', body, `<div class="flex flex-wrap gap-2 w-full justify-end">${ses ? EU.btn('Batalkan training', `EU.cancelSession('${esc(ses.id)}')`, 'bg-bkRed text-white hover:opacity-90 mr-auto') : ''}${EU.btnCancel}${EU.btn('Simpan', ses ? `EU.saveSessionEdit('${esc(ses.id)}')` : 'EU.saveNewSession()')}</div>`);
    // Daftar ikut diperbarui kalau data crew berubah saat formulir terbuka; centang yang sudah diatur tidak hilang.
    let shown = '';
    // Hal yang bisa membuat training macet, ditampilkan sebelum disimpan
    notes = () => {
      const oid = EU.val('ns-outlet'), cat = EU.val('ns-cat'), tr = EU.trainerIds(EU.outlet(oid)), list = crewOf(oid), off = picked().filter(idle).length, twin = twinOf(EU.val('ns-title'), oid, EU.val('ns-date'), ses && ses.id);
      const go = (t, tab, view) => `<button type="button" onclick="EU.closeModal(); ${tab ? `EU.ui.masterTab='${tab}'; ` : ''}EU.go('${view || 'master_editor'}')" class="font-bold text-bkBlue underline">${t}</button>`, l = [];
      if (!list.some((p) => !tr.includes(p.id))) l.push((list.length ? 'Outlet ini belum punya crew aktif selain Store Trainer, jadi tidak ada crew yang mendapat jadwal.' : 'Outlet ini belum punya crew aktif.') + ' ' + go('Buka daftar crew', 'staff'));
      if (!tr.length) l.push('Outlet ini belum punya Store Trainer, jadi post-test tidak bisa dimulai. ' + go('Atur Store Trainer', 'outlets'));
      if (off) l.push(`${off} peserta belum punya akun aktif, jadi belum bisa absen. ` + go('Buka akun login', 'access'));
      const mat = EU.val('ns-materi'), plan = EU.quizPlan(mat, cat);
      if (!plan.n) l.push(`Belum ada soal untuk ${mat ? 'materi ini maupun ' : ''}kategori ${esc(EU.cat(cat))}, jadi post-test tidak bisa dimulai. ` + go('Buka bank soal', '', 'quiz_bank'));
      if (mat && EU.soalDraf(mat)) l.push(`${EU.soalDraf(mat)} soal untuk materi ini belum kamu setujui, jadi belum dipakai. <button type="button" onclick="EU.closeModal(); EU.openSoal('${esc(mat)}')" class="font-bold text-bkBlue underline">Cek soalnya</button>`);
      if (twin) l.push(`Sudah ada jadwal dengan judul, outlet, dan tanggal yang sama (${EU.when(twin)}).`);
      const info = plan.n ? `<p id="ns-quiz" class="text-[11px] text-slate-500">Post-test: ${plan.n} soal ${plan.enough ? 'dari materi ini' : mat ? `dari kategori ${esc(EU.cat(cat))}, karena soal untuk materi ini ${plan.own ? `baru ${plan.own}` : 'belum ada'}` : `dari kategori ${esc(EU.cat(cat))}`}.</p>` : '';
      EU.$('ns-note').innerHTML = info + (l.length ? `<div id="ns-warn" role="status" class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900"><strong>Perlu dicek:</strong><ul class="list-disc pl-4 mt-1 space-y-1">${l.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '');
    };
    const fill = (keep) => {
      const oid = EU.$('ns-outlet').value, list = crewOf(oid), sig = JSON.stringify([oid, EU.trainerIds(EU.outlet(oid)), list.map((p) => [p.id, p.name, p.workType, idle(p.id)])]); if (keep && sig === shown) return; shown = sig;
      const known = new Set(keep ? [...document.querySelectorAll('#ns-people input')].map((x) => x.value) : []), on = new Set(picked());
      EU.$('ns-people').innerHTML = pickList(list, (p) => (known.has(p.id) ? on.has(p.id) : !ses || ses.expected.includes(p.id)), lock); count();
    };
    EU.nsSync = () => { if (EU.modalOpen() && EU.$('ns-people')) fill(true); };
    let autoName = EU.val('ns-trainer');
    EU.$('ns-outlet').onchange = () => {
      fill(); if (EU.val('ns-trainer') !== autoName) return; // sudah diketik manual: jangan ditimpa
      const t = trainerOf(EU.$('ns-outlet').value); EU.$('ns-trainer').value = autoName = t || EU.state.user.name; EU.$('ns-tlevel').value = t ? 'Store' : 'Master';
    };
    ['ns-title', 'ns-cat', 'ns-date', 'ns-materi'].forEach((id) => { EU.$(id).addEventListener('change', () => notes()); });
    fill(); loadAccts();
  };
  EU.nsCount = count;
  // Isi formulir yang sudah diperiksa, atau null (alasannya sudah ditampilkan)
  const readForm = (sid) => {
    const bad = (m) => { EU.toast(m, 'warning'); return null; }, f = { title: EU.val('ns-title'), category: EU.val('ns-cat'), date: EU.val('ns-date'), startTime: EU.val('ns-start').slice(0, 5), durationHours: +EU.val('ns-dur'), batch: EU.val('ns-batch'),
      trainerName: EU.val('ns-trainer') || EU.state.user.name, trainerLevel: EU.val('ns-tlevel'), notes: EU.val('ns-notes'), materiId: EU.val('ns-materi') || null, expected: picked() };
    if (f.title.length < 3) return bad('Judul training wajib diisi.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return bad('Tanggal wajib diisi.');
    if (!/^\d{2}:\d{2}$/.test(f.startTime)) return bad('Jam mulai wajib diisi, supaya crew tahu harus datang jam berapa.');
    if (!(f.durationHours >= 0.5 && f.durationHours <= 12)) return bad('Durasi 0,5 sampai 12 jam.');
    if (!f.expected.length) return bad('Pilih minimal satu peserta.');
    const oid = EU.val('ns-outlet'), tr = EU.trainerIds(EU.outlet(oid)), twin = twinOf(f.title, oid, f.date, sid);
    if (f.trainerLevel !== 'Master' && f.expected.every((id) => tr.includes(id))) return bad('Pilih minimal satu crew selain Store Trainer.');
    if (twin && !confirm(`Training "${twin.title}" di ${EU.outletName(oid)} sudah dijadwalkan ${EU.when(twin)}. Tetap simpan jadwal ini juga?`)) return null;
    if (!sid && !tr.length && !confirm(`${EU.outletName(oid)} belum punya Store Trainer, jadi post-test tidak bisa dimulai. Tetap jadwalkan?`)) return null;
    return f;
  };
  const withTrainer = (ses) => { ses = { ...ses, trainerId: null }; const tk = EU.trainerKeyer()(ses); return EU.staffById(tk) ? { ...ses, trainerId: tk } : ses; }; // supaya masuk portofolio orang yang tepat
  // Store Trainer sudah mendapat pesan outlet, jadi tidak dikirimi dua kali
  const tellCrew = (s, ids, subject, body, link) => { const tr = EU.trainerIds(EU.outlet(s.outletId)); ids.filter((id) => !tr.includes(id)).forEach((id) => EU.notify('staff:' + id, subject, body, link)); };
  const brief = (s) => `${EU.when(s)} • ${EU.outletName(s.outletId)} • Trainer: ${s.trainerName}`;

  EU.openAddSession = (defCat, pre) => {
    if (!isMaster()) return; pre = pre || {};
    const outletId = pre.outletId || EU.scopedOutlets()[0].id, t = trainerOf(outletId);
    sessionForm({ title: pre.title, category: defCat || 'Generic & External', outletId, date: pre.date || EU.today(), durationHours: 2, trainerName: t || EU.state.user.name, trainerLevel: t ? 'Store' : 'Master', batch: 'Batch 1' });
  };
  EU.saveNewSession = () => {
    const f = readForm(), outletId = EU.val('ns-outlet'), o = EU.outlet(outletId); if (!f || !o) return;
    let code; const codes = new Set(Store.all('sessions').map((s) => s.code));
    do { code = `BK-${f.date.slice(0, 4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`; } while (codes.has(code));
    const ses = withTrainer({ id: EU.uid('SES'), ...f, outletId, areaId: o.areaId, code, status: 'Terjadwal', proof: 'Selfie Crew', createdBy: EU.state.user.name });
    Store.put('sessions', ses);
    EU.audit('Sesi dijadwalkan', ses.id, `${f.title} • ${o.name} • ${EU.when(ses)}`);
    EU.notify('outlet:' + outletId, 'Sesi baru: ' + f.title, brief(ses), 'sessions/' + ses.id);
    if (f.date >= EU.today()) tellCrew(ses, f.expected, 'Training untukmu: ' + f.title, brief(ses), 'sessions/' + ses.id);
    EU.closeModal(); EU.toast('Training dijadwalkan. Store Trainer dan peserta sudah diberi tahu.');
  };
  EU.openEditSession = (id) => {
    const s = Store.get('sessions', id); if (!s || !isMaster()) return;
    if (s.status === 'Terverifikasi') return EU.openRecord('sessions', id); // koreksi data training yang sudah selesai
    sessionForm(s, s);
  };
  EU.saveSessionEdit = (id) => {
    const s = Store.get('sessions', id), f = isMaster() && s && readForm(id); if (!f) return;
    const n = withTrainer({ ...s, ...f }), link = 'sessions/' + id, moved = EU.when(s) !== EU.when(n), named = s.title !== n.title || s.trainerName !== n.trainerName;
    const plus = n.expected.filter((x) => !s.expected.includes(x)), minus = s.expected.filter((x) => !n.expected.includes(x)), stay = n.expected.filter((x) => s.expected.includes(x));
    Store.put('sessions', n); EU.audit('Jadwal diubah', id, `${n.title} • ${EU.when(n)}${plus.length ? ` • +${plus.length} peserta` : ''}${minus.length ? ` • -${minus.length} peserta` : ''}`);
    const tell = moved || named || plus.length || minus.length, soon = n.date >= EU.today();
    if (tell) EU.notify('outlet:' + s.outletId, 'Jadwal berubah: ' + n.title, `Sekarang ${brief(n)} • ${n.expected.length} peserta`, link);
    if (soon && (moved || named)) tellCrew(n, stay, 'Jadwal berubah: ' + n.title, `Sekarang ${brief(n)}`, link);
    if (soon) { tellCrew(n, plus, 'Training untukmu: ' + n.title, brief(n), link); tellCrew(n, minus, 'Kamu tidak jadi ikut: ' + n.title, `Training ${EU.when(n)} tidak lagi ada di jadwalmu.`); }
    EU.closeModal(); EU.toast(tell ? 'Jadwal diubah. Yang terkait sudah diberi tahu.' : 'Perubahan disimpan.');
  };
  // Crew pindah outlet: jadwal lamanya tidak lagi terlihat di HP-nya, dan ia belum masuk jadwal outlet baru
  EU.staffMoved = (id, from) => {
    const p = EU.staffById(id); if (!p || !isMaster()) return; const t = EU.today(), next = Store.all('sessions').filter((s) => s.status === 'Terjadwal' && s.date >= t).sort(EU.byTime);
    const out = next.filter((s) => s.outletId === from && s.expected.includes(id) && !(EU.attRow(s.id, id) || {}).status), into = next.filter((s) => s.outletId === p.outletId && !s.expected.includes(id)); if (!out.length && !into.length) return;
    const list = (title, l, kind) => (l.length ? `<div><div class="font-bold mb-1">${title}</div><div class="rounded-xl border border-slate-200">${l.map((s) => `<label class="flex items-center gap-3 px-3 py-2.5 border-b border-slate-100 last:border-0 cursor-pointer"><input type="checkbox" class="w-4 h-4 mv-${kind}" value="${esc(s.id)}" checked><span class="min-w-0"><span class="block font-semibold">${esc(s.title)}</span><span class="block text-[11px] text-slate-500">${EU.when(s)}</span></span></label>`).join('')}</div></div>` : '');
    EU.openModal('Jadwal ' + p.name, `<div class="space-y-4 text-xs"><p class="text-slate-600">${esc(p.name)} pindah ke ${esc(EU.outletName(p.outletId))}. Jadwalnya mau disesuaikan juga?</p>${list(`Keluarkan dari jadwal ${esc(EU.outletName(from))}`, out, 'out')}${list(`Masukkan ke jadwal ${esc(EU.outletName(p.outletId))}`, into, 'in')}</div>`,
      EU.btn('Lewati', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300') + EU.btn('Sesuaikan jadwal', `EU.applyMove('${esc(id)}')`));
  };
  EU.applyMove = (id) => {
    const p = EU.staffById(id), ids = (k) => [...document.querySelectorAll('.mv-' + k + ':checked')].map((x) => x.value); if (!p || !isMaster()) return; let n = 0;
    const each = (l, fn) => l.forEach((sid) => { const s = Store.get('sessions', sid); if (s) { fn(s); n++; } });
    each(ids('out'), (s) => { Store.put('sessions', { ...s, expected: s.expected.filter((x) => x !== id) }); EU.notify('outlet:' + s.outletId, 'Jadwal berubah: ' + s.title, `${p.name} pindah outlet dan tidak jadi ikut.`, 'sessions/' + s.id); EU.notify('staff:' + id, 'Kamu tidak jadi ikut: ' + s.title, `Training ${EU.when(s)} tidak lagi ada di jadwalmu.`); });
    each(ids('in'), (s) => { const x = { ...s, expected: [...s.expected, id] }; Store.put('sessions', x); EU.notify('outlet:' + s.outletId, 'Jadwal berubah: ' + s.title, `${p.name} ditambahkan sebagai peserta.`, 'sessions/' + s.id); tellCrew(x, [id], 'Training untukmu: ' + s.title, brief(x), 'sessions/' + s.id); });
    if (n) EU.audit('Jadwal disesuaikan', id, `${p.name} pindah ke ${EU.outletName(p.outletId)}: ${n} jadwal`);
    EU.closeModal(); if (n) EU.toast(`${n} jadwal disesuaikan. Yang terkait sudah diberi tahu.`); EU.render();
  };
  EU.cancelSession = (id) => {
    const s = Store.get('sessions', id); if (!s || !isMaster()) return; const rows = EU.attOfSession(id);
    if (!confirm(`Batalkan training "${s.title}"?${rows.length ? ` ${rows.length} catatan absen ikut terhapus.` : ''} Jadwalnya dihapus dan tidak bisa dikembalikan.`)) return;
    rows.forEach((a) => Store.put('att', { id: a.id, deleted: true })); Store.put('sessions', { id, deleted: true });
    EU.audit('Training dibatalkan', id, `${s.title} • ${EU.when(s)}`);
    const body = `Training ${EU.when(s)} di ${EU.outletName(s.outletId)} tidak jadi dilaksanakan.`; EU.notify('outlet:' + s.outletId, 'Training dibatalkan: ' + s.title, body);
    if (s.date >= EU.today()) tellCrew(s, s.expected, 'Training dibatalkan: ' + s.title, body);
    EU.closeModal(); EU.toast('Training dibatalkan. Yang terkait sudah diberi tahu.');
  };

  // =================================================================== CERTIFICATION
  V.certification = () => {
    const certs = EU.certsScoped().map((c) => ({ ...c, status: EU.certStatus(c) })).sort((a, b) => (a.expires < b.expires ? -1 : 1));
    const q = EU.ui.certStatus;
    const g = EU.ui.certGroup || 'ALL', shown = certs.filter((c) => (q === 'ALL' || c.status === q) && EU.inGroup(EU.staffById(c.staffId), g));
    const bc = EU.beltCounts(), area = EU.state.filters.area;
    // Store Trainer juga crew: ikut dihitung dan ikut di daftar, hanya diberi tanda karena dikelola langsung oleh Master Trainer
    const isTr = EU.isTr, trTag = EU.trTag;
    const trOf = (b) => EU.scopedStaff().filter((s) => (area === 'ALL' || EU.areaOf(s.outletId) === area) && (s.belt || 'Putih') === b && isTr(s)).length;
    // crew yang sabuknya tercatat di datanya tetapi belum punya sertifikat untuk sabuk itu; sabuk tertinggi di atas
    const held = new Set(certs.filter((c) => c.certType === 'Verified Staff Belt').map((c) => c.staffId + '|' + c.belt));
    const noCert = EU.scopedStaff().filter((s) => (area === 'ALL' || EU.areaOf(s.outletId) === area) && !held.has(s.id + '|' + (s.belt || 'Putih')))
      .sort((a, b) => EU.BELTS.indexOf(b.belt || 'Putih') - EU.BELTS.indexOf(a.belt || 'Putih') || a.name.localeCompare(b.name));
    const bare = q === 'ALL' || q === 'Tanpa Sertifikat' ? noCert.filter((s) => EU.inGroup(s, g)) : [];
    const bareRows = bare.slice(0, 200).map((s) => `<tr class="hover:bg-blue-50/40">
          <td class="px-4 py-3.5"><div class="font-bold">${esc(s.name)}</div>${trTag(s)}<div class="text-[11px] text-slate-500">Bagi Kopi ${esc(EU.outletName(s.outletId))}</div></td>
          <td class="px-4 py-3.5 text-slate-500">Belum ada sertifikat sabuk ini</td><td class="px-4 py-3.5 text-center">${EU.beltBadge(s.belt)}</td>
          <td class="px-4 py-3.5 text-center">-</td><td class="px-4 py-3.5 text-center">-</td>
          <td class="px-4 py-3.5 text-center"><span class="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold whitespace-nowrap">Tanpa Sertifikat</span></td>${isMaster() ? `<td class="px-4 py-3.5 text-center whitespace-nowrap"><button type="button" onclick="EU.openAddCert('${esc(s.id)}')" class="font-semibold text-bkBlue hover:underline">Buat sertifikat</button></td>` : ''}</tr>`).join('');
    return `
    ${EU.filterBar(`Menampilkan ${shown.length} dari ${certs.length} sertifikat${bare.length ? ` • ${bare.length} crew tanpa sertifikat` : ''}`)}
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      ${EU.BELTS.map((b) => `<div class="${card} p-5 flex items-center justify-between"><div>${EU.beltBadge(b)}<div class="text-[11px] text-slate-500 mt-2">Total Karyawan${trOf(b) ? `<br>Termasuk ${trOf(b)} Store Trainer` : ''}</div></div><div class="text-3xl font-extrabold">${bc[b]}</div></div>`).join('')}
    </div>
    <section class="print-card ${card} p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 class="text-sm sm:text-[15px] font-bold">Daftar Sertifikat &amp; Status Berlaku</h2>
        <div class="no-print flex flex-wrap gap-2 items-center">
          ${EU.groupSelect('certGroup', 'EU.render()')}
          <select onchange="EU.ui.certStatus=this.value; EU.render()" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white">${EU.options([['ALL', 'Semua Status'], 'Aktif', 'Segera Habis', 'Kedaluwarsa', 'Tanpa Sertifikat'], q)}</select>
          ${isMaster() ? `<button onclick="EU.openAddCert()" class="px-4 py-2 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-xs font-semibold">+ Update Belt / Sertifikat</button>` : ''}
          <button onclick="EU.exportCerts()" class="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-semibold">Unduh CSV</button></div></div>
      <p class="text-[11px] text-slate-500 mb-3">Status dihitung otomatis dari tanggal berakhir: Kedaluwarsa bila lewat, Segera Habis bila sisa ≤ ${EU.EXPIRY_WARN_DAYS} hari. Tanpa Sertifikat berarti sabuknya tercatat di data crew, tetapi sertifikatnya belum dibuat. Store Trainer juga termasuk crew, tetapi dikelola langsung oleh Master Trainer.</p>
      <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs">
        <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Karyawan')}${th('Jenis Sertifikat')}${th('Level Belt', 'text-center')}${th('Terbit', 'text-center')}${th('Berakhir', 'text-center')}${th('Status', 'text-center')}${isMaster() ? th('', 'text-center') : ''}</tr></thead>
        <tbody class="divide-y divide-slate-200">${shown.length || bare.length ? shown.slice(0, 200).map((c) => { const st = EU.staffById(c.staffId); return `<tr class="hover:bg-blue-50/40">
          <td class="px-4 py-3.5"><div class="font-bold">${esc(st.name)}</div>${trTag(st)}<div class="text-[11px] text-slate-500">Bagi Kopi ${esc(EU.outletName(st.outletId))}</div></td>
          <td class="px-4 py-3.5">${esc(c.certType)}</td><td class="px-4 py-3.5 text-center">${EU.beltBadge(c.belt)}</td>
          <td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.fmtDate(c.issued)}</td><td class="px-4 py-3.5 text-center whitespace-nowrap">${EU.fmtDate(c.expires)}</td>
          <td class="px-4 py-3.5 text-center">${EU.certBadge(c.status)}</td>${isMaster() ? `<td class="px-4 py-3.5 text-center whitespace-nowrap"><button type="button" onclick="EU.openCert('${esc(c.id)}')" class="mr-2 font-semibold text-bkBlue hover:underline">Lihat &amp; cetak</button>${EU.editBtn('certs', c.id)}</td>` : ''}</tr>`; }).join('') + bareRows : EU.empty('Tidak ada sertifikat.', 7)}</tbody></table></div>
      ${shown.length > 200 || bare.length > 200 ? `<p class="text-[11px] text-slate-500 mt-2">Menampilkan 200 pertama — gunakan filter area/status atau Unduh CSV.</p>` : ''}
    </section>`;
  };
  EU.exportCerts = () => {
    const rows = [['Karyawan', 'ID', 'Outlet', 'Jenis Sertifikat', 'Belt', 'Terbit', 'Berakhir', 'Status']];
    EU.certsScoped().forEach((c) => { const s = EU.staffById(c.staffId); rows.push([s.name, s.id, EU.outletName(s.outletId), c.certType, c.belt, c.issued, c.expires, EU.certStatus(c)]); });
    EU.exportCSV('sertifikat.csv', rows);
  };
  EU.openAddCert = (staffId) => {
    const who = staffId && EU.staffById(staffId);
    const list = EU.scopedStaff().sort((a, b) => a.name.localeCompare(b.name));
    EU.openModal('Update Belt / Sertifikat Karyawan', `<div class="space-y-3 text-xs">
      ${EU.field('Karyawan', `<select id="crt-staff" class="${EU.inputCls}">${EU.options(list.map((s) => [s.id, `${s.name} — ${EU.outletName(s.outletId)} (${s.workType}${EU.isTr(s) ? ', Store Trainer' : ''})`]), staffId)}</select>`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Jenis Sertifikat', `<select id="crt-type" class="${EU.inputCls}"><option value="Verified Staff Belt">Sabuk Crew</option><option>Food Safety &amp; K3</option><option>Halal Awareness</option></select>`)}
        ${EU.field('Level Belt', `<select id="crt-belt" class="${EU.inputCls}">${EU.options(EU.BELTS, who ? who.belt || 'Putih' : null)}</select>`)}</div>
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
    return `<div class="flex justify-end mb-4"><button onclick="EU.openAddTNA()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">+ Catat Usulan</button></div>
    <div class="${card} overflow-x-auto"><table class="w-full text-left border-collapse text-xs">
      <thead><tr class="bg-bkBlueLight text-white font-bold">${th('Topik')}${th('Outlet / Area')}${th('Pengaju')}${th('Tanggal')}${th('Prioritas', 'text-center')}${th('Status', 'text-center')}${th('Aksi', 'text-center')}</tr></thead>
      <tbody class="divide-y divide-slate-200">${list.length ? list.map((t) => { const rq = EU.staffById(t.requesterId); return `<tr data-row="${esc(t.id)}" class="hover:bg-blue-50/40">
        <td class="px-4 py-3 font-semibold">${esc(t.topic)}</td><td class="px-4 py-3">${esc(EU.outletName(t.outletId))} (${esc(EU.areaOf(t.outletId))})</td>
        <td class="px-4 py-3">${esc(rq ? rq.name : t.requesterName || '-')}</td><td class="px-4 py-3 whitespace-nowrap">${EU.fmtDate(t.date)}</td>
        <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${pc[t.priority] || pc.Low}">${esc({ High: 'Tinggi', Medium: 'Sedang', Low: 'Rendah' }[t.priority] || t.priority)}</span></td>
        <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${sc[t.status] || sc.Pending}">${esc({ Pending: 'Menunggu', Approved: 'Disetujui', Rejected: 'Ditolak' }[t.status] || t.status)}</span></td>
        <td class="px-4 py-3 text-center whitespace-nowrap">${isMaster() && t.status === 'Pending' ? `<button onclick="EU.decideTNA('${t.id}','Approved')" class="px-2.5 py-1 rounded-full bg-bkBlue text-white text-[10px] font-semibold">Setujui &amp; Jadwalkan</button> <button onclick="EU.decideTNA('${t.id}','Rejected')" class="px-2.5 py-1 rounded-full bg-slate-200 text-[10px] font-semibold">Tolak</button>` : (isMaster() && t.status === 'Approved' ? `<button onclick="EU.scheduleFromTNA('${t.id}')" class="px-2.5 py-1 rounded-full bg-bkOrange text-white text-[10px] font-semibold">Jadwalkan</button>` : '-')}${isMaster() ? ' <span class="text-slate-300">|</span> ' + EU.editBtn('tna', t.id) : ''}</td></tr>`; }).join('') : EU.empty('Belum ada usulan training.', 7)}</tbody></table></div>`;
  };
  EU.openAddTNA = () => {
    const outlets = EU.scopedOutlets();
    EU.openModal(isStoreTr() ? 'Usulkan Training' : 'Catat Usulan Training', `<div class="space-y-3 text-xs">
      ${EU.field('Topik', `<input id="tna-topic" class="${EU.inputCls}" placeholder="Topik training…">`)}
      <div class="grid grid-cols-2 gap-3">${EU.field('Outlet', `<select id="tna-outlet" ${isStoreTr() ? 'disabled' : ''} class="${EU.inputCls}">${EU.options(outlets.map((o) => [o.id, `${o.areaId} — ${o.name}`]), isStoreTr() ? EU.state.outletId : null)}</select>`)}
        ${EU.field('Prioritas', `<select id="tna-prio" class="${EU.inputCls}">${EU.options([['High', 'Tinggi'], ['Medium', 'Sedang'], ['Low', 'Rendah']], 'Medium')}</select>`)}</div></div>`,
      EU.btnCancel + EU.btn('Kirim', 'EU.saveTNA()'));
  };
  EU.saveTNA = () => {
    const topic = EU.val('tna-topic'); if (topic.length < 3) return EU.toast('Topik wajib diisi.', 'warning');
    const outletId = isStoreTr() ? EU.state.outletId : EU.val('tna-outlet');
    const o = EU.outlet(outletId);
    const requesterId = isStoreTr() ? EU.state.staffId || (o && o.storeTrainerId) : null;
    const id = EU.uid('TNA'); Store.put('tna', { id, topic, outletId, requesterId, requesterName: EU.state.user.name, priority: EU.val('tna-prio'), status: 'Pending', date: EU.today() });
    EU.audit('Usulan training dikirim', outletId, topic);
    EU.notify('role:master_trainer', 'Usulan training: ' + topic, `Dari ${EU.outletName(outletId)} oleh ${EU.state.user.name}.`, 'tna/' + id);
    EU.closeModal(); EU.toast(isStoreTr() ? 'Usulan terkirim ke Master Trainer.' : 'Usulan dicatat.');
  };
  EU.decideTNA = (id, status) => {
    const t = Store.get('tna', id); if (!t || !isMaster()) return;
    Store.put('tna', { ...t, status, decidedBy: EU.state.user.name });
    EU.audit(status === 'Approved' ? 'Usulan disetujui' : 'Usulan ditolak', id, t.topic);
    EU.notify('outlet:' + t.outletId, `Usulan ${status === 'Approved' ? 'disetujui' : 'ditolak'}: ${t.topic}`, status === 'Approved' ? 'Jadwalnya menyusul dari Master Trainer.' : 'Hubungi Master Trainer kalau training ini masih dibutuhkan.', 'tna/' + id);
    EU.toast(status === 'Approved' ? 'Usulan disetujui. Lanjut isi jadwalnya.' : 'Usulan ditolak.'); if (status === 'Approved') EU.scheduleFromTNA(id);
  };
  EU.scheduleFromTNA = (id) => { const t = Store.get('tna', id); if (t) EU.openAddSession('Outlet Technical', { title: t.topic, outletId: t.outletId }); };
})();
