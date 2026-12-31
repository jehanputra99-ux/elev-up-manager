/* Elev-Up Manager — tampilan Store Trainer: beranda, jadwal, absensi crew, post-test. Hanya berisi outletnya sendiri. */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = EU.views;
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const box = (title, body, note) => `<section class="${card} p-5 mb-5"><h2 class="text-sm font-bold ${note ? 'mb-1' : 'mb-3'}">${title}</h2>${note ? `<p class="text-xs text-slate-500 mb-3">${note}</p>` : ''}${body}</section>`;
  const none = (t) => `<p class="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">${t}</p>`;
  const small = (t, act, cls = 'bg-slate-200 hover:bg-slate-300') => `<button type="button" onclick="${act}" class="px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${cls}">${t}</button>`;
  const sessions = () => EU.sessions({ ignoreFilters: true });
  const byDate = (dir) => (a, b) => dir * EU.byTime(a, b);
  const active = () => { const t = EU.today(); return sessions().filter(EU.isOverdue).sort((a, b) => (b.date === t) - (a.date === t) || (a.date === t ? byDate(1) : byDate(-1))(a, b)); }; // hari ini dulu, lalu yang terlewat
  const isTrainer = (s, id) => EU.trainerIds(EU.outlet(s.outletId)).includes(id);
  // satu baris per peserta. Trainer yang ikut terdaftar tidak mengerjakan post-test.
  const people = (s) => s.expected.map((id) => ({ id, p: EU.staffById(id), a: EU.attRow(s.id, id) || {}, trainer: isTrainer(s, id) })).filter((x) => x.p);
  const meta = (s) => `${EU.when(s)} • ${esc(EU.cat(s.category))} • ${s.durationHours} jam`;
  const year = () => EU.today().slice(0, 4);
  const pill = (t, tone) => `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${{ ok: 'bg-blue-100 text-bkBlue', bad: 'bg-rose-100 text-rose-700', wait: 'bg-amber-100 text-amber-800', off: 'bg-slate-100 text-slate-600' }[tone]}">${t}</span>`;

  // ---- langkah training: yang sudah beres dicentang, langkah berikutnya diberi warna
  const steps = (s) => {
    const ps = people(s), crew = ps.filter((x) => !x.trainer), here = crew.filter((x) => x.a.status === 'Hadir'), wait = crew.filter((x) => !x.a.status).length;
    const n = (s.photos || []).length, m = s.materiId && Store.get('materi', s.materiId), shown = (s.presentations || []).length, tested = here.filter((x) => x.a.score != null).length, sid = esc(s.id);
    return [
      { t: 'Absen crew', note: `${here.length} dari ${crew.length} crew hadir${wait ? `, ${wait} belum absen` : ''}`, ok: here.length > 0 && !wait, b: 'Lihat absensi', act: `EU.openSession('${sid}')` },
      { t: 'Foto trainer', note: n ? `${n} foto tersimpan` : 'Bukti training berjalan', ok: n > 0, photo: true },
      { t: 'Materi', note: m ? esc(m.title) : 'Belum ada materi terpasang', ok: shown > 0, skip: !m, b: m ? 'Mulai presentasi' : 'Pasang materi', act: m ? `EU.presentSession('${sid}')` : `EU.openSession('${sid}')` },
      { t: 'Post-test', note: tested ? `${tested} dari ${here.length} crew sudah punya nilai` : here.length ? 'Belum dimulai' : 'Menunggu crew absen', ok: here.length > 0 && tested === here.length, b: 'Mulai post-test', act: `EU.hostLive('${sid}')`, off: !here.length },
      { t: 'Selesaikan', note: 'Jam training langsung dihitung', b: 'Selesaikan training', act: `EU.finishSession('${sid}')` },
    ];
  };
  const stepCard = (s) => {
    const list = steps(s), next = list.findIndex((x) => !x.ok && !x.skip), today = EU.isNow(s);
    return `<div class="p-4 rounded-xl border border-slate-200"><div class="flex flex-wrap items-start justify-between gap-2 mb-2"><div class="min-w-0"><div class="text-sm font-bold">${esc(s.title)}</div><div class="text-xs text-slate-500">${meta(s)}</div></div>${today ? '' : pill('Terlewat', 'wait')}</div>
      ${s.status === 'Ditolak' ? `<p class="text-xs bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl mb-2"><strong>Dikembalikan Master Trainer:</strong> ${esc(s.rejectReason || '-')}</p>` : ''}
      <ol class="divide-y divide-slate-100">${list.map((x, i) => { const on = i === next, cls = on ? 'bg-bkOrange text-white hover:opacity-90' : 'bg-white border border-slate-300 hover:bg-slate-50';
        return `<li class="flex items-center gap-3 py-2.5"><span class="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold ${x.ok ? 'bg-bkBlue text-white' : on ? 'bg-bkOrange text-white' : 'bg-slate-100 text-slate-600'}" ${x.ok ? 'role="img" aria-label="Sudah beres"' : ''}>${x.ok ? '✓' : i + 1}</span>
          <div class="flex-1 min-w-0"><div class="text-xs font-bold">${x.t}</div><div class="text-[11px] text-slate-500">${x.note}</div></div>${x.photo ? (x.ok ? small('Lihat foto', `EU.openPhotos('${esc(s.id)}')`, cls) : EU.photoButton(s.id, 'Ambil foto', cls)) : x.off || (x.ok && x.t === 'Post-test') ? '' : small(x.b, x.act, cls)}</li>`; }).join('')}</ol></div>`;
  };

  // ---- Beranda
  V.outletHome = () => {
    const y = year(), all = sessions(), me = EU.state.staffId, keyOf = EU.trainerKeyer(), act = active(), t = EU.today(), today = act.filter(EU.isNow), late = act.filter((s) => !EU.isNow(s));
    const done = all.filter((s) => EU.isCounted(s) && s.date.slice(0, 4) === y), taught = done.filter((s) => s.trainerLevel !== 'Master' && keyOf(s) === me);
    const rows = done.flatMap((s) => people(s).filter((x) => !x.trainer)), hadir = rows.filter((x) => x.a.status === 'Hadir').length, sc = rows.filter((x) => x.a.score != null).map((x) => x.a.score);
    const next = all.filter((s) => s.status === 'Terjadwal' && s.date > t).sort(byDate(1))[0];
    const kpi = (l, v, u, n, go) => `<button type="button" onclick="${go}" class="${card} p-5 text-left w-full transition hover:opacity-90"><div class="text-xs font-semibold text-slate-500 uppercase">${l}</div><div class="flex items-baseline gap-2 mt-1"><span class="text-3xl font-extrabold">${v}</span><span class="text-xs font-bold">${u}</span></div><div class="text-[11px] text-slate-500 mt-2">${n}</div></button>`;
    return `${box('Training Hari Ini', today.length ? `<div class="space-y-3">${today.map(stepCard).join('')}</div>` : none(`Tidak ada training hari ini.${next ? ` Berikutnya: <strong>${esc(next.title)}</strong>, ${EU.when(next)}.` : ' Jadwal dari Master Trainer akan muncul di sini.'}`))}
      ${late.length ? box('Belum Diselesaikan', `<div class="space-y-3">${late.map(stepCard).join('')}</div>`, 'Jam training ini belum dihitung sampai diselesaikan.') : ''}
      <h2 class="text-sm font-bold mb-3">Ringkasan Outlet ${y}</h2>
      <div class="bk-kpis grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        ${kpi('Jam Kamu Mengajar', EU.round(EU.sum(taught, (s) => s.durationHours), 1), 'Jam', `${taught.length} training selesai`, `EU.state.filters.year = '${y}'; EU.openTrainer('Store', '${esc(me)}')`)}
        ${kpi('Crew Outlet', EU.staffOfOutlet(EU.state.outletId).length, 'Orang', 'Lihat perkembangan tiap crew', "EU.go('outlet_crew')")}
        ${kpi('Kehadiran Crew', rows.length ? Math.round((hadir / rows.length) * 100) + '%' : '-', rows.length ? `${hadir}/${rows.length}` : '', 'Dari training yang sudah selesai', "EU.go('outlet_crew')")}
        ${kpi('Rata-rata Post-Test', sc.length ? Math.round(EU.avg(sc)) : '-', '', `Lulus bila nilainya ${EU.PASS_SCORE} ke atas`, "EU.go('outlet_quiz')")}</div>${EU.staffById(me) ? EU.trainerStats(EU.staffById(me), all.filter((s) => EU.isCounted(s) && s.trainerLevel !== 'Master' && keyOf(s) === me)) : ''}${EU.myGate()}`;
  };

  // ---- Jadwal: sesi dari Master Trainer + usulan training
  V.outletSchedule = () => {
    const t = EU.today(), all = sessions(), coming = all.filter((s) => s.status !== 'Terverifikasi').sort(byDate(1)), done = all.filter((s) => s.status === 'Terverifikasi').sort(byDate(-1)), max = EU.ui.outletMore ? done.length : 10;
    const row = (s) => { const k = EU.sessionStats(s), late = s.date < t && !EU.isNow(s) && s.status !== 'Terverifikasi'; return `<button type="button" onclick="EU.openSession('${esc(s.id)}')" class="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-left"><span class="min-w-0"><span class="block text-sm font-bold">${esc(s.title)}</span><span class="block text-xs text-slate-500">${meta(s)}</span><span class="block text-xs text-slate-500">Trainer: ${esc(s.trainerName)}${EU.isCounted(s) ? ` • hadir ${k.attended}/${k.expected}` : ''}</span></span>${s.status === 'Terverifikasi' ? pill('Selesai', 'ok') : s.status === 'Ditolak' ? pill('Dikembalikan', 'bad') : s.date === t ? pill('Hari ini', 'ok') : late ? pill('Terlewat', 'wait') : pill('Akan datang', 'off')}</button>`; };
    const ask = Store.all('tna').filter((x) => x.outletId === EU.state.outletId).sort(byDate(-1)), L = { Pending: ['Menunggu', 'wait'], Approved: ['Disetujui', 'ok'], Rejected: ['Ditolak', 'bad'] };
    return `${box('Jadwal dari Master Trainer', coming.length ? `<div class="space-y-2">${coming.map(row).join('')}</div>` : none('Belum ada jadwal baru.'), 'Tekan training untuk melihat materi dan pesertanya.')}
      ${box('Usulan Training', `${small('Usulkan training', 'EU.openAddTNA()', 'bg-bkBlue text-white hover:bg-bkBlueDark mb-3')}${ask.length ? `<div class="space-y-2">${ask.slice(0, 10).map((x) => { const [l, c] = L[x.status] || L.Pending; return `<div data-row="${esc(x.id)}" class="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200"><div class="min-w-0"><div class="text-xs font-bold">${esc(x.topic)}</div><div class="text-[11px] text-slate-500">${EU.fmtDate(x.date)} • ${esc(x.requesterName || '-')}</div></div>${pill(l, c)}</div>`; }).join('')}</div>` : ''}`, 'Butuh topik tertentu untuk outletmu? Kirim ke Master Trainer supaya dijadwalkan.')}
      ${box('Sudah Selesai', done.length ? `<div class="space-y-2">${done.slice(0, max).map(row).join('')}</div>${done.length > max ? `<div class="mt-3">${small(`Tampilkan semua (${done.length})`, 'EU.ui.outletMore = true; EU.render()')}</div>` : ''}` : none('Belum ada training yang selesai.'))}`;
  };

  // ---- Absensi crew
  const attPill = (x) => (x.a.status === 'Hadir' ? pill(`Hadir${x.a.checkIn ? ' ' + EU.fmtTime(x.a.checkIn) : ''}`, 'ok') : x.a.status ? pill(esc(x.a.status), 'off') : pill('Belum absen', 'wait'));
  const line = (x, right, sub) => `<div class="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">${x.a.photoId ? `<button type="button" onclick="EU.zoomSelfie('${esc(x.a.id)}')" aria-label="Lihat selfie ${esc(x.p.name)}" class="w-10 h-10 shrink-0 rounded-full overflow-hidden bg-slate-100"><img data-file="${esc(x.a.photoId)}" alt="" class="w-full h-full object-cover"></button>` : `<span aria-hidden="true" class="w-10 h-10 shrink-0 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">${esc(x.p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</span>`}
    <div class="flex-1 min-w-0"><div class="text-xs font-bold truncate">${esc(x.p.name)}</div><div class="text-[11px] text-slate-500">${sub || esc(x.p.workType || '')}</div></div>${right}</div>`;
  const head = (s, right) => `<div class="flex flex-wrap items-center justify-between gap-2 mb-1"><div class="min-w-0"><div class="text-sm font-bold">${esc(s.title)}</div><div class="text-xs text-slate-500">${meta(s)}</div></div>${right}</div>`;
  V.outletCrew = () => {
    const act = active(), y = year(), crew = EU.staffOfOutlet(EU.state.outletId).map((p) => ({ p, h: EU.staffHours(p.id, y) })).sort((a, b) => a.p.name.localeCompare(b.p.name));
    return `${box('Kehadiran Training', act.length ? `<div class="space-y-4">${act.map((s) => { const ps = people(s); return `<div class="p-4 rounded-xl border border-slate-200">${head(s, small('Buka sesi', `EU.openSession('${esc(s.id)}')`))}<div class="text-xs font-bold my-2">${ps.filter((x) => x.a.status === 'Hadir').length} dari ${ps.length} hadir</div>${ps.sort((a, b) => !!a.a.status - !!b.a.status).map((x) => line(x, attPill(x), x.trainer ? 'Store Trainer' : '')).join('')}</div>`; }).join('')}</div>` : none('Tidak ada training yang sedang berjalan.'), 'Yang belum absen ada di urutan atas. Tekan foto untuk memperbesar selfie.')}
      ${box(`Perkembangan Crew ${y}`, crew.length ? crew.map(({ p, h }) => `<button type="button" onclick="EU.openCrew('${esc(p.id)}')" class="w-full flex items-center justify-between gap-3 py-3 border-b border-slate-100 last:border-0 text-left hover:bg-slate-50"><span class="min-w-0"><span class="block text-xs font-bold truncate">${esc(p.name)}</span><span class="block text-[11px] text-slate-500">${esc(p.workType || '')}${EU.isTr(p) ? ' • Store Trainer' : ''} • ${EU.round(h.total, 1)} jam • ${h.avgScore == null ? 'belum ada nilai' : 'nilai ' + Math.round(h.avgScore)}</span></span>${EU.beltBadge(p.belt)}</button>`).join('') : none('Belum ada crew di outlet ini.'), 'Tekan nama crew untuk melihat riwayatnya.')}`;
  };
  EU.openCrew = (id) => {
    const p = EU.staffById(id); if (!p) return; const y = year(), h = EU.staffHours(id, y), certs = Store.all('certs').filter((c) => c.staffId === id);
    const hist = Store.all('att').filter((a) => a.staffId === id).map((a) => ({ a, s: Store.get('sessions', a.sid) })).filter((x) => x.s).sort((x, z) => byDate(-1)(x.s, z.s));
    const stat = (l, v) => `<div class="p-3 rounded-xl bg-slate-50 text-center"><div class="text-[11px] text-slate-500">${l}</div><div class="text-lg font-extrabold">${v}</div></div>`;
    EU.openModal(p.name, `<div class="flex items-center justify-between gap-3 mb-3"><div class="text-xs text-slate-500">${esc(p.workType || '')} • ${esc(EU.outletName(p.outletId))}</div>${EU.beltBadge(p.belt)}</div>${EU.skillButton(p)}
      <div class="grid grid-cols-3 gap-2 mb-4">${stat(`Jam ${y}`, EU.round(h.total, 1))}${stat('Rata-rata nilai', h.avgScore == null ? '-' : Math.round(h.avgScore))}${stat('Sertifikat aktif', certs.filter((c) => EU.certStatus(c) !== 'Kedaluwarsa').length)}</div>
      <h3 class="text-sm font-bold mb-1">Riwayat Training</h3>${hist.length ? hist.slice(0, 30).map(({ a, s }) => `<div class="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0"><div class="min-w-0"><div class="text-xs font-bold">${esc(s.title)}</div><div class="text-[11px] text-slate-500">${meta(s)}${EU.isCounted(s) ? '' : ' • belum selesai'}</div></div><div class="text-right shrink-0">${pill(esc(a.status), a.status === 'Hadir' ? 'ok' : 'off')}${a.score != null ? `<div class="text-[11px] mt-1">Nilai <strong>${a.score}</strong></div>` : ''}</div></div>`).join('') : none('Belum pernah ikut training.')}`, EU.btn('Tutup', 'EU.closeModal()'));
  };

  // ---- Post-Test: siapa yang sudah dan belum mengerjakan
  V.outletQuiz = () => {
    const act = active(), old = sessions().filter((s) => s.status === 'Terverifikasi' && people(s).some((x) => x.a.score != null)).sort(byDate(-1));
    const res = (x) => (x.a.score != null ? pill(`${x.a.score} • ${x.a.score >= EU.PASS_SCORE ? 'Lulus' : 'Belum lulus'}`, x.a.score >= EU.PASS_SCORE ? 'ok' : 'bad') : x.a.status === 'Hadir' ? pill('Belum mengerjakan', 'wait') : pill(x.a.status ? esc(x.a.status) : 'Belum absen', 'off'));
    const rank = (x) => (x.a.score != null ? 2 : x.a.status === 'Hadir' ? 0 : 1);
    return `${box('Pantau Post-Test', act.length ? `<div class="space-y-4">${act.map((s) => { const ps = people(s).filter((x) => !x.trainer), here = ps.filter((x) => x.a.status === 'Hadir'), n = here.filter((x) => x.a.score != null).length;
      return `<div class="p-4 rounded-xl border border-slate-200">${head(s, `<div class="flex flex-wrap gap-2">${here.length ? EU.liveButtons(s, 'px-3.5 py-2 rounded-lg text-xs font-semibold') : ''}</div>`)}<div class="text-xs font-bold my-2">${here.length ? `${n} dari ${here.length} crew yang hadir sudah mengerjakan` : 'Belum ada crew yang absen'}</div>${ps.sort((a, b) => rank(a) - rank(b)).map((x) => line(x, res(x))).join('')}</div>`; }).join('')}</div>` : none('Tidak ada training yang sedang berjalan.'), 'Nilai muncul setelah post-test ditutup. Yang belum mengerjakan bisa ikut ronde susulan sebelum training diselesaikan.')}
      ${box('Hasil Sebelumnya', old.length ? `<div class="space-y-2">${old.slice(0, 20).map((s) => { const r = people(s).filter((x) => x.a.score != null); return `<button type="button" onclick="EU.openQuizResult('${esc(s.id)}')" class="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-left"><span class="min-w-0"><span class="block text-sm font-bold">${esc(s.title)}</span><span class="block text-xs text-slate-500">${EU.fmtDate(s.date)} • ${r.filter((x) => x.a.score >= EU.PASS_SCORE).length} dari ${r.length} lulus</span></span><span class="text-right shrink-0"><span class="block text-xl font-extrabold">${Math.round(EU.avg(r.map((x) => x.a.score)))}</span><span class="block text-[10px] text-slate-500">Rata-rata</span></span></button>`; }).join('')}</div>` : none('Belum ada hasil post-test.'))}`;
  };
})();
