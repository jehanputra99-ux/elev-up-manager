/* Elev-Up Manager — profil & skill tiap sabuk, uji praktik, dan pemeran utama */
(function () {
  const EU = window.EU, Store = EU.Store, esc = EU.esc, isMaster = () => EU.state.role === 'master_trainer';
  const jobOf = (belt) => Store.get('jobs', 'BELT-' + belt), roles = () => Store.all('jobs').filter((j) => j.kind === 'role').sort((a, b) => a.name.localeCompare(b.name));
  const beltOf = (s) => (EU.BELTS.includes(s.belt) ? s.belt : 'Putih'), nextOf = (b) => EU.BELTS[EU.BELTS.indexOf(b) + 1];

  // Satu jalur: skill sabuk sebelumnya ikut dihitung. Nomor urut mengikuti urutan sabuk.
  const path = (belt) => { let n = 0; return EU.BELTS.slice(0, EU.BELTS.indexOf(belt) + 1).map((b) => ({ belt: b, skills: ((jobOf(b) || {}).skills || []).map((x) => ({ ...x, no: ++n })) })); };
  const need = (belt) => path(belt).flatMap((g) => g.skills);
  const progress = (s, all = need(beltOf(s))) => ({ ok: all.filter((x) => (s.skills || {})[x.id]).length, of: all.length });
  EU.skillGap = (s) => { const all = need(beltOf(s)); return { ...progress(s, all), left: all.filter((x) => !(s.skills || {})[x.id]), up: nextOf(beltOf(s)) }; };
  EU.skillLine = (s) => { const p = progress(s); return p.of ? `<div class="text-[11px] text-slate-500 mt-2">${p.ok} dari ${p.of} skill lolos</div>` : ''; };
  EU.skillButton = (s) => { const p = progress(s); return p.of ? `<button type="button" onclick="EU.openSkill('${esc(s.id)}')" class="w-full flex items-center justify-between gap-3 p-3 mb-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-left text-xs"><span><strong>Skill sabuk</strong><br><span class="text-slate-500">${p.ok} dari ${p.of} lolos</span></span><span class="font-semibold text-bkBlue">Lihat</span></button>` : ''; };

  // Syarat Store Trainer: sabuk Hitam dan lolos semua skill. Keputusannya di server (src/write.js); di sini untuk tampilan.
  EU.trainerGate = (s) => { const all = need('Hitam'), p = progress(s, all), b = beltOf(s), list = ((jobOf('Hitam') || {}).skills || []).length > 0; return { ...p, ok: list && b === 'Hitam' && p.ok === p.of, done: p.ok, list, text: !list ? 'Daftar skill sabuk belum di-upload' : `Sabuk ${b} • ${p.ok} dari ${p.of} skill lolos` }; };
  EU.trainerRule = () => { const n = need('Hitam').length; return `sabuk Hitam dan lolos semua skill${n > 1 ? ` 1–${n}` : ''}`; };
  EU.explainGate = (s) => { const g = EU.trainerGate(s); EU.openModal('Belum bisa jadi Store Trainer', `<p class="text-sm"><strong>${esc(s.name)}</strong> belum memenuhi syarat Store Trainer: ${EU.trainerRule()}.</p><div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">${esc(g.text)}</div><p class="mt-3 text-xs text-slate-500">${g.list ? 'Catat hasil ujinya lewat Uji skill. Setelah sabuk Hitam dan semua skill lolos, orang ini bisa langsung dijadikan Store Trainer.' : 'Upload daftar skill di halaman Sabuk Crew dulu.'}</p>`, EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300') + (g.list ? EU.btn('Uji skill', `EU.openSkill('${esc(s.id)}')`) : '')); };
  const isTr = (s) => EU.trainerIds(EU.outlet(s.outletId)).includes(s.id);
  const trainerView = () => {
    const box = (x) => `<div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><strong>Syarat Store Trainer:</strong> ${EU.trainerRule()}.${x}</div>`; if (!isMaster()) return box('');
    const all = Store.all('staff').filter((s) => s.active !== false && isTr(s)), low = all.filter((s) => !EU.trainerGate(s).ok).sort((a, b) => EU.outletName(a.outletId).localeCompare(EU.outletName(b.outletId)));
    return box(all.length ? `<div class="mt-1">${all.length - low.length} dari ${all.length} Store Trainer sudah memenuhi syarat.${low.length ? ' Yang belum tetap bertugas sampai kamu ganti:' : ''}</div>${low.length ? `<div class="mt-2 divide-y divide-amber-200 max-h-72 overflow-y-auto">${low.map((s) => `<div class="py-2 flex items-center justify-between gap-3"><div class="min-w-0"><div class="font-semibold">${esc(s.name)}</div><div class="text-[11px]">${esc(EU.outletName(s.outletId))} • ${esc(EU.trainerGate(s).text)}</div></div>${small('Uji skill', `EU.openSkill('${esc(s.id)}')`)}</div>`).join('')}</div>` : ''}` : '');
  };

  // Beranda Store Trainer: hanya muncul kalau dirinya belum memenuhi syarat
  EU.myGate = () => { const s = EU.staffById(EU.state.staffId), g = s && EU.trainerGate(s); return !g || !g.list || g.ok ? '' : `<div id="my-gate" class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3"><div class="min-w-0"><strong>Syarat Store Trainer:</strong> ${EU.trainerRule()}.<div class="mt-1 font-semibold">Kamu: ${esc(g.text)}</div></div>${small('Lihat skill saya', `EU.openSkill('${esc(s.id)}')`)}</div>`; };

  // Urutan calon: uji praktik dulu, lalu nilai post-test, lalu kehadiran
  const ranking = (belt) => {
    const sum = new Map(), all = need(belt);
    EU.trainingMap().forEach((l, id) => { const r = { n: l.length, here: 0, sc: [] }; l.forEach(({ a }) => { if (a.status === 'Hadir') { r.here++; if (a.score != null) r.sc.push(a.score); } }); sum.set(id, r); });
    return Store.all('staff').filter((s) => s.active !== false && beltOf(s) === belt).map((s) => { const r = sum.get(s.id) || { n: 0, here: 0, sc: [] }; return { s, ...progress(s, all), test: r.sc.length ? EU.avg(r.sc) : null, here: r.n ? (r.here / r.n) * 100 : null }; })
      .sort((a, b) => b.ok - a.ok || (b.test ?? -1) - (a.test ?? -1) || (b.here ?? -1) - (a.here ?? -1) || a.s.name.localeCompare(b.s.name));
  };
  const heroOf = (j) => { const p = j && j.heroId && EU.beltPerson(j.heroId); return p && beltOf(p) === j.name ? p : null; }; // naik sabuk atau nonaktif: tempatnya kosong lagi

  const small = (label, act, cls = 'border border-slate-300 bg-white hover:bg-slate-50') => `<button type="button" onclick="${act}" class="px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${cls}">${label}</button>`;
  const tools = () => {
    const list = Store.all('jobs'), live = list.length && list.every((j) => j.published);
    return `<div class="p-3 rounded-xl border border-slate-200 mb-3 flex flex-wrap items-center justify-between gap-3"><div class="text-xs min-w-0"><strong>Profil &amp; skill sabuk</strong> ${list.length ? `<span class="inline-block ml-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${live ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">${live ? 'Sudah terbit' : 'Draf'}</span>` : ''}<div class="text-[11px] text-slate-500 mt-0.5">${!list.length ? 'Belum ada isinya. Upload file Excel-nya dulu.' : live ? 'Semua crew dan Store Trainer bisa membacanya.' : 'Baru kamu yang bisa melihat.'}</div></div>
      <div class="flex flex-wrap gap-2"><label class="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer focus-within:ring-2 focus-within:ring-bkBlue">Upload Excel<input id="job-file" type="file" accept=".xlsx,.xls" class="sr-only" onchange="EU.importJobs(this.files[0]); this.value=''"></label>${small(list.length ? 'Unduh Excel' : 'Contoh Excel', 'EU.exportJobs()')}${list.length ? (live ? small('Tarik dari crew', 'EU.publishJobs(false)') : small('Terbitkan', 'EU.publishJobs(true)', 'bg-bkOrange text-white')) : ''}</div></div>`;
  };

  // Panel di halaman Sabuk Crew
  EU.beltPanel = (pick) => {
    if (!Store.all('jobs').length) return isMaster() ? tools() : '';
    const j = pick && pick !== 'ALL' && jobOf(pick), rs = roles();
    const jobs = rs.length ? `<div class="mb-4"><h3 class="text-xs font-bold mb-2">Profil Jabatan</h3><div class="flex flex-wrap gap-2">${rs.map((r) => small(esc(r.name), `EU.openRole('${esc(r.id)}')`)).join('')}</div></div>` : '';
    return (isMaster() ? tools() : '') + (j ? beltView(j) : '<p class="text-xs text-slate-500 mb-4">Tekan salah satu sabuk di atas untuk melihat skill dan pemeran utamanya.</p>') + jobs;
  };
  const beltView = (j) => {
    const g = path(j.name).filter((x) => x.skills.length), total = need(j.name).length, span = (l) => (l.length > 1 ? `${l[0].no}–${l[l.length - 1].no}` : l[0].no);
    const me = isMaster() ? null : EU.staffById(EU.state.staffId), has = (me && me.skills) || {}, hero = heroOf(j), up = nextOf(j.name);
    return `<section class="p-4 rounded-2xl border border-slate-200 mb-4"><div class="flex flex-wrap items-center gap-2">${EU.beltBadge(j.name)}<span class="text-xs text-slate-500">${esc(j.span || '')}</span></div>
      ${j.goal ? `<p class="text-sm font-semibold mt-2">${esc(j.goal)}</p>` : ''}
      <div class="mt-3 p-3 rounded-xl bg-blue-50 border border-blue-100"><div class="text-[11px] font-bold text-bkBlue">Pemeran Utama Sabuk ${esc(j.name)}</div>${hero ? `<div class="text-base font-extrabold">${esc(hero.name)}</div><div class="text-xs text-slate-600">${esc([hero.workType, EU.outletName(hero.outletId)].filter(Boolean).join(' • '))}</div>${isMaster() ? `<button type="button" onclick="EU.setHero('${j.name}', null)" class="text-[11px] font-semibold text-bkRed hover:underline mt-1">Kosongkan</button>` : ''}` : '<div class="text-xs text-slate-600">Belum ditetapkan.</div>'}</div>
      ${up ? '' : trainerView()}
      <h3 class="text-xs font-bold mt-4">Skill yang harus dikuasai${total ? `: ${total > 1 ? '1–' : ''}${total}` : ''}</h3><p class="text-[11px] text-slate-500">${up ? `Lolos semuanya = siap naik ke sabuk ${up}.` : 'Semua skill dari sabuk Putih sampai Hitam.'}</p>
      ${g.map((x) => `<div class="mt-3" data-group="${x.belt}">${g.length > 1 ? `<h4 class="text-[11px] font-bold text-bkBlue">${x.belt === j.name ? 'Tambahan di sabuk' : 'Dari sabuk'} ${x.belt} (${span(x.skills)})</h4>` : ''}<ol class="divide-y divide-slate-100">${x.skills.map((k) => `<li class="py-2.5 flex gap-3 text-xs"><span class="w-6 h-6 shrink-0 rounded-full bg-slate-100 font-bold flex items-center justify-center">${k.no}</span><div class="min-w-0 flex-1"><div class="font-semibold">${esc(k.name)}</div>${k.need ? `<div class="text-[11px] text-slate-500">Lulus kalau: ${esc(k.need)}</div>` : ''}</div>${has[k.id] ? '<span class="text-[11px] font-bold text-emerald-600 shrink-0">✓ Lolos</span>' : ''}</li>`).join('')}</ol></div>`).join('') || '<p class="py-2 text-xs text-slate-500">Belum ada skill.</p>'}
      ${isMaster() ? rankView(j, hero) : ''}</section>`;
  };
  const rankView = (j, hero) => {
    const all = ranking(j.name), rows = EU.ui.rankAll ? all : all.slice(0, 10), pct = (v) => (v == null ? '-' : Math.round(v) + '%');
    return `<h3 class="text-xs font-bold mt-4">Calon Pemeran Utama</h3><p class="text-[11px] text-slate-500 mb-1">Diurutkan dari skill yang lolos, lalu nilai post-test, lalu kehadiran. Hanya kamu yang melihat urutan ini.</p>
      <div id="rank" class="divide-y divide-slate-100">${rows.map((r, i) => `<div class="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs"><span class="w-6 font-extrabold text-center">${i + 1}</span><div class="min-w-0 flex-1"><div class="font-semibold">${esc(r.s.name)}</div><div class="text-[11px] text-slate-500">${esc(EU.outletName(r.s.outletId))} • ${r.ok}/${r.of} skill • Post-test ${r.test == null ? '-' : Math.round(r.test)} • Hadir ${pct(r.here)}</div></div><div class="flex gap-2 ml-auto">${small('Uji skill', `EU.openSkill('${esc(r.s.id)}')`)}${hero && hero.id === r.s.id ? '<span class="px-3 py-2 text-xs font-bold text-bkBlue">Terpilih</span>' : small('Pilih', `EU.setHero('${j.name}', '${esc(r.s.id)}')`, 'bg-bkBlue text-white')}</div></div>`).join('') || `<p class="py-2 text-xs text-slate-500">Belum ada crew sabuk ${esc(j.name)}.</p>`}</div>
      ${all.length > 10 ? small(EU.ui.rankAll ? 'Tampilkan 10 teratas' : `Lihat semua (${all.length})`, 'EU.ui.rankAll=!EU.ui.rankAll; EU.render()') : ''}`;
  };
  EU.setHero = (belt, id) => {
    const j = jobOf(belt), s = id && EU.staffById(id); if (!isMaster() || !j || (id && !s)) return;
    const p = s && progress(s); if (p && p.ok < p.of && !confirm(`${s.name} baru lolos ${p.ok} dari ${p.of} skill. Tetap jadikan pemeran utama sabuk ${belt}?`)) return;
    Store.put('jobs', { ...j, heroId: id || null, heroAt: id ? EU.today() : null }); EU.audit(id ? 'Pemeran utama dipilih' : 'Pemeran utama dikosongkan', id || j.heroId || '', 'Sabuk ' + belt);
    if (id && j.published) EU.notify('staff:' + id, `Kamu Pemeran Utama Sabuk ${belt}`, 'Selamat! Master Trainer memilihmu sebagai pemeran utama. Namamu tampil di halaman Sabuk Crew.', 'belts');
    EU.toast(id ? `${s.name} jadi pemeran utama sabuk ${belt}.` : 'Pemeran utama dikosongkan.'); EU.render();
  };

  // ---- uji praktik satu orang. Crew dan Store Trainer hanya melihat.
  EU.openSkill = (id) => {
    const s = EU.staffById(id); if (!s) return; const b = beltOf(s), g = path(b).filter((x) => x.skills.length), p = progress(s), up = nextOf(b), edit = isMaster(), done = s.skills || {};
    EU.openModal('Skill ' + s.name, `<div class="flex items-center justify-between gap-3 mb-3"><div class="text-xs text-slate-500">${esc([s.workType, EU.outletName(s.outletId)].filter(Boolean).join(' • '))}</div>${EU.beltBadge(b)}</div>
      <p class="text-xs mb-3"><strong id="sk-n">${p.ok} dari ${p.of} skill lolos.</strong> ${edit ? 'Centang yang sudah lolos uji praktik, lalu simpan.' : ''}</p>
      ${g.map((x) => `<fieldset class="mb-4"><div class="flex items-center justify-between gap-2 mb-1"><legend class="text-xs font-bold">Skill sabuk ${x.belt}</legend>${edit ? `<button type="button" onclick="EU.tickBelt('${x.belt}')" class="text-[11px] font-semibold text-bkBlue hover:underline py-1">Centang semua</button>` : ''}</div>
        ${x.skills.map((k) => `<label class="flex gap-3 py-2.5 border-b border-slate-100 text-xs ${edit ? 'cursor-pointer' : ''}"><input type="checkbox" data-skill="${esc(k.id)}" data-belt="${x.belt}" ${done[k.id] ? 'checked' : ''} ${edit ? 'onchange="EU.countSkill()"' : 'disabled'} class="w-5 h-5 shrink-0"><span class="min-w-0"><span class="font-semibold">${k.no}. ${esc(k.name)}</span><span class="block text-[11px] text-slate-500">${k.need ? 'Lulus kalau: ' + esc(k.need) : ''}${done[k.id] ? `${k.need ? ' • ' : ''}Lolos ${EU.fmtDate(done[k.id])}` : ''}</span></span></label>`).join('')}</fieldset>`).join('')}
      ${p.of && p.ok === p.of ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"><strong>Semua skill lolos.</strong> ${up ? `Siap naik ke sabuk ${up}.` : isTr(s) ? 'Memenuhi syarat Store Trainer.' : 'Sudah bisa dijadikan Store Trainer.'}</div>` : ''}`,
      edit ? EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300') + (up && p.of && p.ok === p.of ? EU.btn(`Naikkan ke ${up}`, `EU.raiseBelt('${esc(id)}')`, 'bg-bkOrange text-white') : '') + (EU.trainerGate(s).ok && !isTr(s) && s.active !== false && EU.outlet(s.outletId) ? EU.btn('Jadikan Store Trainer', `EU.closeModal(); EU.toggleTrainer('${esc(id)}')`, 'bg-bkOrange text-white') : '') + EU.btn('Simpan', `EU.saveSkill('${esc(id)}')`) : EU.btn('Tutup', 'EU.closeModal()'));
  };
  const boxes = () => [...EU.$('modal-body').querySelectorAll('[data-skill]')];
  EU.countSkill = () => { const l = boxes(); EU.$('sk-n').textContent = `${l.filter((x) => x.checked).length} dari ${l.length} skill lolos.`; };
  EU.tickBelt = (b) => { boxes().forEach((x) => { if (x.dataset.belt === b) x.checked = true; }); EU.countSkill(); };
  EU.saveSkill = (id) => {
    const s = EU.staffById(id); if (!s || !isMaster()) return; const old = s.skills || {}, skills = { ...old }, l = boxes();
    l.forEach((x) => { const k = x.dataset.skill; if (!x.checked) delete skills[k]; else if (!skills[k]) skills[k] = EU.today(); });
    if (JSON.stringify(skills) === JSON.stringify(old)) return EU.toast('Belum ada yang berubah.', 'info');
    const n = l.filter((x) => x.checked).length; Store.put('staff', { ...s, skills }); EU.audit('Uji skill sabuk', id, `${n} dari ${l.length} skill lolos`);
    EU.toast('Hasil uji tersimpan.'); if (n === l.length) EU.openSkill(id); else EU.closeModal(); EU.render();
  };
  EU.raiseBelt = (id) => {
    const s = EU.staffById(id), b = s && beltOf(s), up = b && nextOf(b), p = s && progress(s); if (!isMaster() || !up || p.ok < p.of) return;
    if (!confirm(`Naikkan ${s.name} dari sabuk ${b} ke ${up}? Sertifikat sabuknya ikut dibuat, berlaku 12 bulan.`)) return;
    Store.put('certs', { id: EU.uid('CRT'), staffId: id, certType: 'Verified Staff Belt', belt: up, issued: EU.today(), expires: EU.addMonths(EU.today(), 12) }); Store.put('staff', { ...s, belt: up });
    EU.audit('Naik sabuk', id, `${b} ke ${up}`); EU.notify('staff:' + id, `Kamu naik ke sabuk ${up}`, 'Selamat! Semua skill sabuk ' + b + ' sudah lolos. Lihat skill berikutnya di halaman Sabuk Crew.', 'belts');
    EU.closeModal(); EU.toast(`${s.name} naik ke sabuk ${up}.`); EU.render();
  };

  EU.openRole = (id) => {
    const r = Store.get('jobs', id); if (!r) return;
    EU.openModal('Profil Jabatan: ' + r.name, r.sections.map((x) => `<section class="mb-4"><h3 class="text-sm font-bold mb-1">${esc(x.h)}</h3>${x.rows.map((y) => `<div class="py-2 border-b border-slate-100 text-xs"><div class="${y.d ? 'font-semibold' : ''}">${esc(y.t)}</div>${y.d ? `<div class="text-slate-600">${esc(y.d)}</div>` : ''}</div>`).join('')}</section>`).join(''), EU.btn('Tutup', 'EU.closeModal()'), true);
  };

  // ---- isi: Excel tiga lembar (Sabuk, Skill, Jabatan)
  EU.publishJobs = (on) => {
    const l = Store.all('jobs'); if (!isMaster() || !l.length) return;
    if (!confirm(on ? 'Terbitkan profil & skill sabuk? Semua crew dan Store Trainer langsung bisa membacanya.' : 'Tarik profil & skill sabuk? Crew dan Store Trainer tidak bisa melihatnya lagi. Hasil uji tidak hilang.')) return;
    l.forEach((j) => Store.put('jobs', { ...j, published: on })); EU.audit(on ? 'Profil sabuk diterbitkan' : 'Profil sabuk ditarik', '', ''); EU.toast(on ? 'Sudah terbit untuk semua.' : 'Sudah ditarik.'); EU.render();
  };
  EU.exportJobs = async () => {
    try { await EU.loadLib('xlsx'); } catch (e) { return EU.toast(e.message, 'error'); }
    const js = EU.BELTS.map((b) => jobOf(b) || { name: b, skills: [] }), rs = roles(), wb = XLSX.utils.book_new(), add = (n, rows, w) => { const s = XLSX.utils.aoa_to_sheet(rows); s['!cols'] = w.map((wch) => ({ wch })); XLSX.utils.book_append_sheet(wb, s, n); };
    const sk = js.flatMap((j) => (j.skills || []).map((x) => [x.id, j.name, x.name, x.need || ''])), ro = rs.flatMap((r) => r.sections.flatMap((x) => x.rows.map((y) => [r.name, x.h, y.t, y.d || ''])));
    add('Sabuk', [['Sabuk', 'Masa Kerja', 'Fokus'], ...js.map((j) => [j.name, j.span || '', j.goal || ''])], [12, 34, 60]);
    add('Skill', [['Kode', 'Sabuk', 'Skill', 'Lulus Kalau'], ...(sk.length ? sk : [['', 'Putih', 'Contoh: menyapa tamu sesuai SOP', '10 dari 10 tamu']])], [8, 12, 60, 36]);
    add('Jabatan', [['Jabatan', 'Bagian', 'Judul', 'Isi'], ...(ro.length ? ro : [['Barista', 'Tujuan', 'Contoh: menyajikan minuman sesuai resep', '']])], [20, 24, 50, 70]);
    const org = (Store.get('jobs', 'ORG') || {}).nodes || []; add('Struktur', [['Bagan', 'Jabatan', 'Atasan', 'Keterangan'], ...(org.length ? org.map((x) => [x.b, x.t, x.up || '', x.s || '']) : [['Contoh toko', 'Head Store', '', 'Pimpinan toko'], ['Contoh toko', 'Barista', 'Head Store', '']])], [24, 32, 32, 60]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })])); a.download = 'Profil dan Skill Sabuk.xlsx'; a.click();
  };
  const T = (v, n = 300) => String(v == null ? '' : v).trim().slice(0, n);
  EU.importJobs = async (file) => {
    if (!file || !isMaster()) return; let wb;
    try { await EU.loadLib('xlsx'); wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }); } catch (e) { return EU.toast('File tidak bisa dibaca. Pakai file Excel (.xlsx).', 'error'); }
    const rows = (name) => { const k = wb.SheetNames.find((x) => x.trim().toLowerCase() === name); return k ? XLSX.utils.sheet_to_json(wb.Sheets[k], { defval: '' }).map((r) => Object.fromEntries(Object.entries(r).map(([h, v]) => [h.trim().toLowerCase(), v]))) : []; };
    const belt = (v) => EU.BELTS.find((b) => b.toLowerCase() === T(v).toLowerCase()), bad = [], old = EU.BELTS.flatMap((b) => ((jobOf(b) || {}).skills || []).map((x) => x.id)), raw = rows('skill');
    // kode menjaga hasil uji tetap menempel walau urutan atau kalimatnya diubah; baris baru boleh dikosongkan
    const used = new Set([...old, ...raw.map((r) => T(r.kode))]), seen = new Set(), fresh = () => { let n = 1; while (used.has('S' + String(n).padStart(2, '0'))) n++; const c = 'S' + String(n).padStart(2, '0'); used.add(c); return c; };
    const skills = Object.fromEntries(EU.BELTS.map((b) => [b, []]));
    raw.forEach((r, i) => {
      const b = belt(r.sabuk), name = T(r.skill), code = T(r.kode, 80), at = `Lembar Skill baris ${i + 2}: `; if (!b && !name) return;
      if (!b) return bad.push(at + 'sabuk harus Putih, Kuning, Merah, atau Hitam'); if (!name) return bad.push(at + 'nama skill kosong');
      if (code && !/^[\w.-]+$/.test(code)) return bad.push(at + 'kode hanya boleh huruf dan angka'); if (seen.has(code) && code) return bad.push(at + `kode ${code} dipakai dua kali`);
      const id = code || fresh(); seen.add(id); skills[b].push({ id, name, need: T(r['lulus kalau']) });
    });
    const org = EU.readOrg(rows('struktur'), T); bad.push(...org.bad);
    if (bad.length) return EU.toast(bad[0] + (bad.length > 1 ? ` (dan ${bad.length - 1} masalah lain)` : '') + '. Belum ada yang diubah.', 'error');
    if (!seen.size) return EU.toast('Lembar "Skill" kosong atau tidak ada. Pakai format dari tombol Unduh Excel.', 'error');
    const info = Object.fromEntries(rows('sabuk').map((r) => [belt(r.sabuk), r])), pub = Store.all('jobs').some((j) => j.published), docs = EU.BELTS.map((b) => { const o = jobOf(b) || {}, r = info[b]; return { published: pub, ...o, id: 'BELT-' + b, kind: 'belt', name: b, span: r ? T(r['masa kerja'], 200) : o.span || '', goal: r ? T(r.fokus, 500) : o.goal || '', skills: skills[b] }; });
    const jobs = new Map(); rows('jabatan').forEach((r) => { const n = T(r.jabatan, 100), h = T(r.bagian, 100) || 'Umum', t = T(r.judul); if (!n || !t) return; const j = jobs.get(n) || jobs.set(n, new Map()).get(n); (j.get(h) || j.set(h, []).get(h)).push({ t, d: T(r.isi, 1000) }); });
    jobs.forEach((m, n) => { const o = roles().find((r) => r.name.toLowerCase() === n.toLowerCase()); docs.push({ published: pub, ...(o || {}), id: o ? o.id : EU.uid('JOB'), kind: 'role', name: n, sections: [...m].map(([h, r]) => ({ h, rows: r })) }); });
    if (org.nodes.length) docs.push({ published: pub, ...(Store.get('jobs', 'ORG') || {}), id: 'ORG', kind: 'org', name: 'Struktur Organisasi', nodes: org.nodes });
    const gone = old.filter((c) => !seen.has(c)).length;
    if (!confirm(`Simpan ${seen.size} skill (${EU.BELTS.map((b) => `${b} ${skills[b].length}`).join(', ')}) dan ${jobs.size} profil jabatan${org.nodes.length ? `, plus struktur organisasi (${org.nodes.length} jabatan)` : ''}?${gone ? `\n${gone} skill lama tidak ada di file dan akan dihapus dari daftar.` : ''}${pub ? '\nIsinya sudah terbit, jadi crew langsung melihat perubahannya.' : '\nDisimpan sebagai draf, crew belum bisa melihat.'}`)) return;
    docs.forEach((d) => Store.put('jobs', d)); EU.audit('Profil sabuk diunggah', file.name, `${seen.size} skill, ${jobs.size} jabatan`); EU.toast(`${seen.size} skill dan ${jobs.size} profil jabatan${org.nodes.length ? ', plus struktur organisasi,' : ''} tersimpan.`); EU.render();
  };
})();
