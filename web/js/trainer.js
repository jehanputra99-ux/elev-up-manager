/* Elev-Up Manager — Detail Trainer: grafik bulanan, profil, riwayat training, export PDF */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = EU.views;
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const LEVELS = { Master: 'Master Trainer', Store: 'Store Trainer (HS)', Buddy: 'AHS / Buddy' };
  const isMaster = () => EU.state.role === 'master_trainer';
  const st = (EU.ui.trainer = { level: null, key: null });

  EU.openTrainer = (level, key) => { st.level = level; st.key = key || null; EU.go('trainer_detail'); };
  EU.pickTrainer = (key) => { st.key = key; EU.render(); };

  // Semua orang yang pernah mengajar di tingkat ini, ditambah Store Trainer terdaftar yang belum punya sesi
  const people = (level) => {
    const keyOf = EU.trainerKeyer(), m = new Map();
    EU.sessions({ ignoreFilters: true }).forEach((s) => {
      if (s.trainerLevel !== level || !EU.isRecorded(s)) return;
      const k = keyOf(s), p = m.get(k) || { key: k, name: (EU.staffById(k) || {}).name || s.trainerName, hours: 0 }; if (EU.isCounted(s)) p.hours += s.durationHours; m.set(k, p);
    });
    if (level === 'Store') EU.scopedOutlets().forEach((o) => EU.trainerIds(o).forEach((id) => { const s = EU.staffById(id); if (s && s.active !== false && !m.has(id)) m.set(id, { key: id, name: s.name, hours: 0 }); }));
    return [...m.values()].sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  };
  const tenure = (d) => {
    if (!/^\d{4}-\d{2}-\d{2}/.test(d || '')) return '-';
    const a = String(d).slice(0, 10).split('-').map(Number), b = EU.today().split('-').map(Number), n = (b[0] - a[0]) * 12 + b[1] - a[1] - (b[2] < a[2] ? 1 : 0);
    if (n < 0) return '-'; if (n < 1) return 'Kurang dari 1 bulan';
    return [Math.floor(n / 12) ? Math.floor(n / 12) + ' tahun' : '', n % 12 ? (n % 12) + ' bulan' : ''].filter(Boolean).join(' ');
  };
  const current = () => {
    const lv = LEVELS[st.level] ? st.level : ['Store', 'Master', 'Buddy'].find((l) => people(l).length) || 'Store', list = people(lv);
    const mine = list.find((p) => p.key === EU.state.staffId), who = isMaster() ? list.find((p) => p.key === st.key) || list[0] : mine;
    if (!who) return { level: lv, list, who: null };
    const year = EU.state.filters.year, keyOf = EU.trainerKeyer(), staff = EU.staffById(who.key), prof = Store.get('profiles', who.key) || {};
    const all = EU.sessions({ ignoreFilters: true }).filter((s) => EU.isRecorded(s) && keyOf(s) === who.key), rows = all.filter((s) => s.date.slice(0, 4) === year);
    const months = Array(12).fill(0); rows.filter(EU.isCounted).forEach((s) => { months[+s.date.slice(5, 7) - 1] += s.durationHours; });
    const sum = (l) => EU.round(EU.sum(l.filter(EU.isCounted), (s) => s.durationHours), 2), src = staff || prof;
    return { level: lv, list, who, year, rows, months, staff, total: sum(all), inYear: sum(rows), photoId: src.photoId, joined: src.joined,
      name: who.name, dept: staff ? 'Bagi Kopi ' + EU.outletName(staff.outletId) : prof.department || '-', position: staff ? staff.workType || '-' : prof.position || LEVELS[lv], tenure: tenure(src.joined) };
  };
  const recap = (s) => { const k = EU.sessionStats(s), pass = EU.attOfSession(s.id).filter((a) => a.score != null && a.score >= EU.PASS_SCORE).length; return { hadir: `${k.attended}/${k.expected} hadir`, test: k.scored ? `Post-test ${k.scored} orang • rata-rata ${Math.round(k.avgScore)} • ${pass} lulus` : 'Belum ada post-test' }; };
  const avatar = (d, cls) => `<div class="${cls} rounded-full overflow-hidden bg-bkBlue text-white flex items-center justify-center text-3xl font-extrabold shrink-0">${d.photoId ? `<img data-file="${esc(d.photoId)}" alt="Foto ${esc(d.name)}" class="w-full h-full object-cover">` : esc(d.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</div>`;
  const docBtn = (s) => { const n = (s.photos || []).length; return n ? `<button type="button" onclick="EU.openPhotos('${esc(s.id)}')" class="px-3 py-1.5 rounded-full bg-bkOrange text-white text-[11px] font-semibold whitespace-nowrap">Lihat foto (${n})</button>` : '<span class="text-slate-400">Belum ada foto</span>'; };

  V.trainerDetail = () => {
    const d = current(), th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
    const bar = `<div class="flex flex-wrap items-center justify-between gap-3 mb-4"><button type="button" onclick="EU.go('${isMaster() ? 'hour_trainer' : 'home'}')" class="px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold">← Kembali</button>
      ${d.who ? '<button type="button" id="td-pdf" onclick="EU.trainerPDF()" class="px-4 py-2 rounded-full bg-bkBlue hover:bg-bkBlueDark text-white text-xs font-semibold disabled:opacity-60">Export To PDF</button>' : ''}</div>
      <div class="flex flex-wrap gap-2 mb-4">${!isMaster() ? '' : Object.entries(LEVELS).map(([k, l]) => `<button type="button" onclick="EU.openTrainer('${k}')" class="bk-chip ${d.level === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (!d.who) return bar + `<div class="${card} p-10 text-center text-sm text-slate-500">Belum ada ${esc(LEVELS[d.level])} yang tercatat membawakan training.</div>`;
    const y = new Date().getFullYear(), years = [...new Set([...Array.from({ length: Math.max(y, 2025) - 2025 + 2 }, (_, i) => String(2025 + i)), d.year])].sort().reverse();
    const canEdit = isMaster() || d.who.key === EU.state.staffId;
    return `${bar}
    <div class="flex flex-wrap gap-2 mb-5">${isMaster() ? `<select aria-label="Pilih trainer" onchange="EU.pickTrainer(this.value)" class="max-w-full">${EU.options(d.list.map((p) => [p.key, p.name]), d.who.key)}</select>` : ''}
      <select aria-label="Tahun" onchange="EU.setFilter('year',this.value)">${EU.options(years, d.year)}</select></div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
      <section class="${card} p-5 lg:col-span-2 lg:order-1 order-2 min-w-0"><div class="flex items-center justify-between gap-2 mb-3"><h2 class="text-sm font-bold">Tren Jam Training ${esc(d.year)}</h2>
        <button type="button" onclick="EU.downloadTrend()" class="px-3 py-1.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold whitespace-nowrap">Unduh Grafik</button></div>
        <div class="h-64 sm:h-72 relative"><canvas id="tdChart" role="img" aria-label="Grafik jam training per bulan"></canvas></div>
        <p class="text-[11px] text-slate-500 mt-2">${d.inYear} jam mengajar di ${esc(d.year)}. Hanya training yang sudah selesai yang dihitung.</p></section>
      <section class="${card} p-5 lg:order-2 order-1"><div class="flex flex-col items-center text-center">${avatar(d, 'w-28 h-28')}<div class="text-lg font-extrabold mt-3">${esc(d.name)}</div><div class="text-xs text-slate-500">${esc(LEVELS[d.level])}</div></div>
        <dl class="mt-4 text-xs divide-y divide-slate-100">${[['Departemen / Store', esc(d.dept)], ['Posisi', esc(d.position)], ['Lama Bekerja', esc(d.tenure)], ['Total Jam Training', `<span class="text-bkBlue text-sm">${d.total} jam</span>`]].map(([k, v]) => `<div class="flex justify-between gap-3 py-2.5"><dt class="text-slate-500">${k}</dt><dd class="font-bold text-right">${v}</dd></div>`).join('')}</dl>
        ${canEdit ? `<button type="button" onclick="EU.editTrainer()" class="w-full mt-3 px-4 py-2 rounded-lg bg-bkOrange text-white text-xs font-semibold hover:opacity-90">${isMaster() ? 'Edit Profil' : 'Ganti Foto'}</button>` : ''}</section></div>
    <section class="${card} p-5"><h2 class="text-sm font-bold mb-3">Training Recap ${esc(d.year)}</h2>
      <div class="hidden sm:block overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left border-collapse text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Judul Training')}${th('Tanggal')}${th('Rekap Kehadiran &amp; Post-Test')}${th('Dokumentasi Prosesi Training', 'text-center')}</tr></thead>
        <tbody class="divide-y divide-slate-200">${d.rows.length ? d.rows.map((s) => { const r = recap(s); return `<tr class="hover:bg-blue-50/40"><td class="px-4 py-3"><button type="button" onclick="EU.openSession('${esc(s.id)}')" class="font-semibold text-left hover:underline">${esc(s.title)}</button><div class="text-[10px] text-slate-500 mb-1">${esc(EU.cat(s.category))} • ${esc(EU.outletName(s.outletId))} • ${s.durationHours} jam</div>${EU.statusBadge(s.status)}</td>
          <td class="px-4 py-3 whitespace-nowrap">${EU.fmtDate(s.date)}</td><td class="px-4 py-3"><div class="font-bold text-bkBlue">${r.hadir}</div><div class="text-[11px] text-slate-500">${r.test}</div></td><td class="px-4 py-3 text-center">${docBtn(s)}</td></tr>`; }).join('') : EU.empty('Belum ada training yang dibawakan di tahun ini.', 4)}</tbody></table></div>
      <div class="sm:hidden space-y-3">${d.rows.length ? d.rows.map((s) => { const r = recap(s); return `<div class="p-3 rounded-xl border border-slate-200 text-xs"><div class="flex items-start justify-between gap-2"><button type="button" onclick="EU.openSession('${esc(s.id)}')" class="font-bold text-left text-[13px]">${esc(s.title)}</button>${EU.statusBadge(s.status)}</div>
        <div class="text-slate-500 mt-1">${EU.fmtDate(s.date)} • ${esc(EU.outletName(s.outletId))} • ${s.durationHours} jam</div><div class="font-bold text-bkBlue mt-2">${r.hadir}</div><div class="text-slate-500 mb-2">${r.test}</div>${docBtn(s)}</div>`; }).join('') : '<p class="text-xs text-slate-400 text-center py-6">Belum ada training yang dibawakan di tahun ini.</p>'}</div></section>`;
  };
  V.trainerDetailInit = () => {
    const d = current(); if (!d.who) return;
    EU.chart('td', 'tdChart', { type: 'line', data: { labels: EU.MONTHS, datasets: [{ label: 'Jam training', data: d.months, borderColor: '#0076F9', backgroundColor: 'rgba(0,118,249,0.14)', fill: true, cubicInterpolationMode: 'monotone', pointRadius: 4, pointBackgroundColor: '#0059BA' }] }, options: { ...EU.chartOpts({ yTitle: 'Jam' }), animation: false } }); // tanpa animasi: grafik yang diunduh / masuk PDF selalu utuh
  };
  const fileName = (d, x) => `${x} ${d.name.replace(/[^\w ]+/g, '')} ${d.year}`;
  EU.downloadTrend = () => { const d = current(), c = EU.$('tdChart'); if (c && d.who) EU.downloadCanvas(c, fileName(d, 'Tren Jam Training') + '.png', `Tren Jam Training ${d.year} — ${d.name}`); };

  // ---- edit profil. Crew: data crew. Selain crew (Master Trainer): data profil trainer.
  EU.editTrainer = () => {
    const d = current(); if (!d.who) return; const p = Store.get('profiles', d.who.key) || {};
    const pos = d.staff ? `<select id="tp-pos" class="${EU.inputCls}">${EU.options([...new Set([...EU.WORK_TYPES, d.staff.workType].filter(Boolean))], d.staff.workType)}</select>` : `<input id="tp-pos" maxlength="100" value="${esc(p.position || LEVELS[d.level])}" class="${EU.inputCls}">`;
    EU.openModal(isMaster() ? 'Edit Profil Trainer' : 'Ganti Foto', `<div class="space-y-3 text-xs"><div class="text-sm font-bold">${esc(d.name)}</div>
      ${EU.field('Foto', `<input id="tp-photo" type="file" accept="image/*" class="block w-full text-xs">`)}
      ${isMaster() ? `${d.staff ? `<p class="text-slate-500">Outlet: <strong>${esc(d.dept)}</strong>. Nama dan outlet diubah di Pengaturan → Crew.</p>` : EU.field('Departemen', `<input id="tp-dept" maxlength="100" value="${esc(p.department || '')}" class="${EU.inputCls}">`)}
      ${EU.field('Posisi', pos)}${EU.field('Mulai bekerja', `<input id="tp-join" type="date" max="${EU.today()}" value="${esc(String(d.joined || '').slice(0, 10))}" class="${EU.inputCls}">`)}` : ''}</div>`, EU.btnCancel + EU.btn('Simpan', 'EU.saveTrainer()'));
    EU.ui.trainerEdit = d.who.key;
  };
  let saving = false;
  EU.saveTrainer = async () => {
    const d = current(), file = EU.$('tp-photo').files[0]; if (saving || !d.who || d.who.key !== EU.ui.trainerEdit) return;
    const joined = EU.val('tp-join'); if (joined && joined > EU.today()) return EU.toast('Tanggal mulai bekerja tidak boleh di masa depan.', 'warning');
    saving = true;
    try {
      const data = file ? await EU.shrinkPhoto(file, 500) : null, id = d.who.key;
      if (isMaster()) {
        const coll = d.staff ? 'staff' : 'profiles', val = d.staff ? { ...d.staff, workType: EU.val('tp-pos'), joined } : { ...(Store.get('profiles', id) || {}), id, name: d.name, department: EU.val('tp-dept'), position: EU.val('tp-pos'), joined };
        Store.put(coll, val); EU.audit('Profil trainer diubah', id, d.name); await Store.idle();
        const now = Store.get(coll, id); if (!now || (now.joined || '') !== joined) return; // ditolak server: pesannya sudah tampil
      }
      if (data) { await EU.api('profile-photo', { id, data }); await Store.kick(); }
      EU.closeModal(); EU.toast('Profil trainer disimpan.'); EU.render();
    } catch (e) { EU.toast(e.message, 'error'); } finally { saving = false; }
  };

  // ---- Export PDF: file langsung terunduh, termasuk foto dokumentasi
  const image = async (id) => {
    const blob = await (await fetch(await EU.fileUrl(id))).blob(), url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
    const im = new Image(); im.src = url; await im.decode(); return { url, w: im.naturalWidth, h: im.naturalHeight };
  };
  const PDF_PHOTOS = 24;
  EU.trainerPDF = async () => {
    const d = current(), btn = EU.$('td-pdf'), chart = EU.$('tdChart'); if (!d.who || btn.disabled) return;
    btn.disabled = true; btn.textContent = 'Menyiapkan PDF…';
    try {
      const flat = document.createElement('canvas'); flat.width = chart.width; flat.height = chart.height; const fx = flat.getContext('2d'); fx.fillStyle = '#fff'; fx.fillRect(0, 0, flat.width, flat.height); fx.drawImage(chart, 0, 0);
      await EU.loadLib('jspdf'); await EU.loadLib('autotable');
      const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 14, clean = (t) => String(t).replace(/[–—]/g, '-').replace(/[^\x20-\xff•]/g, '');
      const text = (t, x, y, o) => doc.text(clean(t), x, y, o);
      doc.setFillColor(0, 118, 249); doc.rect(0, 0, W, 26, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); text('Detail Trainer', M, 12);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); text(`Elev-Up Manager - PT. Bagi Kopi Indonesia - dibuat ${EU.fmtDate(EU.today())}`, M, 19);
      let x = M; doc.setTextColor(25);
      if (d.photoId) { try { const p = await image(d.photoId), k = Math.min(34 / p.w, 34 / p.h); doc.addImage(p.url, 'JPEG', M, 33, p.w * k, p.h * k); x = M + 40; } catch (e) { /* tanpa foto profil */ } }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); text(d.name, x, 39);
      [['Tingkat', LEVELS[d.level]], ['Departemen / Store', d.dept], ['Posisi', d.position], ['Lama bekerja', d.tenure], ['Total jam training', `${d.total} jam (${d.year}: ${d.inYear} jam)`]].forEach(([k, v], i) => { const y = 46 + i * 5.2; doc.setFontSize(9.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(110); text(k, x, y); doc.setTextColor(25); doc.setFont('helvetica', 'bold'); text(v, x + 38, y); });
      doc.setFontSize(12); text(`Tren Jam Training ${d.year}`, M, 80);
      const k = Math.min((W - M * 2) / flat.width, 75 / flat.height); doc.addImage(flat.toDataURL('image/jpeg', 0.92), 'JPEG', M, 84, flat.width * k, flat.height * k);
      let y = 84 + flat.height * k + 10; text(`Training Recap ${d.year}`, M, y);
      doc.autoTable({ startY: y + 3, margin: { left: M, right: M }, styles: { fontSize: 8.5, cellPadding: 2 }, headStyles: { fillColor: [0, 89, 186] }, head: [['Judul Training', 'Tanggal', 'Kehadiran & Post-Test', 'Dokumentasi']],
        body: d.rows.length ? d.rows.map((s) => { const r = recap(s); return [`${s.title}\n${EU.cat(s.category)} - ${EU.outletName(s.outletId)} - ${s.durationHours} jam - ${s.status}`, EU.fmtDate(s.date), `${r.hadir}\n${r.test}`, `${(s.photos || []).length} foto`].map((t) => t.split('\n').map(clean).join('\n')); }) : [['Belum ada training di tahun ini.', '', '', '']], columnStyles: { 0: { cellWidth: 72 }, 3: { cellWidth: 26 } } });
      const all = d.rows.flatMap((s) => (s.photos || []).map((p) => ({ s, p }))), shown = all.slice(0, PDF_PHOTOS);
      if (shown.length) {
        doc.addPage(); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(25); text(`Dokumentasi Prosesi Training${all.length > shown.length ? ` (${shown.length} foto terbaru dari ${all.length})` : ''}`, M, 18);
        const cw = 88, ch = 66;
        for (let i = 0; i < shown.length; i++) {
          const n = i % 6; if (i && !n) doc.addPage();
          const px = M + (n % 2) * (cw + 6), py = 24 + Math.floor(n / 2) * (ch + 18), { s, p } = shown[i];
          try { const im = await image(p.id), q = Math.min(cw / im.w, ch / im.h); doc.addImage(im.url, 'JPEG', px, py, im.w * q, im.h * q); } catch (e) { doc.setFontSize(9); text('Foto gagal dimuat', px, py + 10); }
          doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(25); text(s.title.slice(0, 48), px, py + ch + 4); doc.setFont('helvetica', 'normal'); doc.setTextColor(110); text(`${EU.fmtDate(s.date)} - ${EU.outletName(s.outletId)} - ${p.by}`.slice(0, 60), px, py + ch + 8);
        }
      }
      doc.save(fileName(d, 'Detail Trainer') + '.pdf'); EU.toast('PDF diunduh.');
    } catch (e) { console.error(e); EU.toast('PDF gagal dibuat: ' + e.message, 'error'); } finally { btn.disabled = false; btn.textContent = 'Export To PDF'; }
  };
})();
