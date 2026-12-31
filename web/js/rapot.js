/* Elev-Up Manager — rapot crew per semester: skill, post-test, kehadiran, dan penilaian perilaku.
   Kalimat perilaku dan level wajibnya dari lembar Jabatan di Excel (bagian "Perilaku kerja"), bukan dari kode ini. */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = EU.views, isMaster = () => EU.state.role === 'master_trainer';
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const LEVEL = ['Masih didampingi', 'Mandiri', 'Mahir', 'Bisa mengajari'], dec = (n) => String(EU.round(n, 1)).replace('.', ',');

  // ---- semester: '2026-2' = Juli sampai Desember 2026
  const period = (d = EU.today()) => d.slice(0, 4) + (d.slice(5, 7) > '06' ? '-2' : '-1');
  const before = (p) => (p.endsWith('2') ? p.slice(0, 5) + '1' : +p.slice(0, 4) - 1 + '-2');
  const label = (p) => `Semester ${p.slice(5)} ${p.slice(0, 4)}`, months = (p) => (p.endsWith('1') ? 'Januari–Juni' : 'Juli–Desember');
  const canRate = (p) => p === period() || p === before(period()); // semester lalu masih bisa dilengkapi, yang lebih lama hanya dibaca
  const get = (id, p) => Store.get('rapot', id + '__' + p), done = (r) => !!r && r.items.every((x) => x.v != null), filled = (r) => (r ? r.items.filter((x) => x.v != null).length : 0);
  const periodsOf = (id) => [...new Set([period(), before(period()), ...Store.all('rapot').filter((r) => r.staffId === id).map((r) => r.period)])].sort().reverse();

  // ---- perilaku yang dinilai, dari profil jabatan orangnya. Crew baru memakai profil jabatan crew mana pun yang bukan senior.
  const rowsOf = (j) => ((j.sections.find((x) => /^perilaku kerja$/i.test(x.h.trim())) || {}).rows || []).map((r) => {
    const t = /^([A-Za-z]\d{1,2})\s+(.+)$/.exec(r.t.trim()), n = /level wajib\s*([1-4])/i.exec(r.d || ''); return t && n && { c: t[1].toUpperCase(), t: t[2], g: r.d.split('•')[0].trim().slice(0, 60) || 'Perilaku', n: +n[1] };
  }).filter(Boolean);
  const profileOf = (s) => {
    const all = Store.all('jobs').filter((j) => j.kind === 'role' && rowsOf(j).length), low = (v) => String(v || '').trim().toLowerCase(), job = low(s.workType) === 'waiters' ? 'waitress' : low(s.workType);
    return all.find((j) => low(j.name) === job) || (/^new hire/.test(job) ? all.filter((j) => !/^senior/i.test(j.name)).sort((a, b) => a.name.localeCompare(b.name))[0] : null);
  };
  const itemsFor = (s, r) => { const j = profileOf(s), old = Object.fromEntries(((r && r.items) || []).map((x) => [x.c, x.v])); return j ? rowsOf(j).map((x) => ({ ...x, v: old[x.c] || null })) : r ? r.items : []; };

  // ---- angka training selama semester itu, hanya dari training yang sudah selesai
  const training = (id, p) => {
    const y = p.slice(0, 4), a = y + (p.endsWith('1') ? '-01' : '-07'), b = y + (p.endsWith('1') ? '-06' : '-12'); let n = 0, here = 0; const sc = [];
    Store.all('att').forEach((x) => { if (x.staffId !== id) return; const s = Store.get('sessions', x.sid), m = s && s.date.slice(0, 7); if (!s || !EU.isCounted(s) || m < a || m > b) return; n++; if (x.status === 'Hadir') { here++; if (x.score != null) sc.push(x.score); } });
    return { n, here, test: sc.length ? Math.round(EU.avg(sc)) : null, tests: sc.length };
  };

  const small = (t, act, cls = 'border border-slate-300 bg-white hover:bg-slate-50') => `<button type="button" onclick="${act}" class="px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${cls}">${t}</button>`;
  const stat = (l, v, n) => `<div class="p-3 rounded-xl bg-slate-50"><div class="text-[11px] text-slate-500">${l}</div><div class="text-xl font-extrabold mt-0.5">${v}</div><div class="text-[11px] text-slate-500">${n}</div></div>`;
  const groups = (items) => [...new Set(items.map((x) => x.g))].map((g) => ({ g, l: items.filter((x) => x.g === g) }));
  // satu batang per kelompok: panjang = rata-rata level, garis tegak = level wajib
  const bar = ({ g, l }) => {
    const v = EU.avg(l.map((x) => x.v)), n = EU.avg(l.map((x) => x.n)), ok = l.filter((x) => x.v >= x.n).length;
    return `<details class="py-3 border-b border-slate-100 last:border-0" data-group="${esc(g)}"><summary class="cursor-pointer list-none"><div class="flex items-baseline justify-between gap-3 text-xs"><span class="font-bold">${esc(g)}</span><span class="text-slate-600"><strong>${dec(v)}</strong> dari 4 • ${ok} dari ${l.length} memenuhi</span></div>
      <div class="relative h-2 rounded bg-slate-100 mt-2" role="img" aria-label="${esc(g)}: rata-rata ${dec(v)}, level wajib ${dec(n)}"><div class="h-2 rounded bg-bkBlue" style="width:${(v / 4) * 100}%"></div><div class="absolute bg-bkBlack" style="left:calc(${(n / 4) * 100}% - 1px);top:-3px;width:2px;height:14px;box-shadow:0 0 0 2px #fff"></div></div><div class="text-[11px] font-semibold text-bkBlue mt-2">Lihat rinciannya</div></summary>
      <div class="mt-1">${l.map((x) => `<div class="flex items-start justify-between gap-3 py-2 text-xs"><span class="min-w-0">${esc(x.t)}</span><span class="text-right shrink-0"><strong>${x.v} ${LEVEL[x.v - 1]}</strong><span class="block text-[11px] ${x.v < x.n ? 'font-semibold text-bkRed' : 'text-slate-500'}">${x.v < x.n ? `Kurang, wajib ${x.n}` : `Memenuhi, wajib ${x.n}`}</span></span></div>`).join('')}</div></details>`;
  };

  const body = (s, p, redraw) => {
    const r = get(s.id, p), full = done(r), sk = EU.skillGap(s), tr = training(s.id, p), low = full ? r.items.filter((x) => x.v < x.n).sort((a, b) => (b.n - b.v) - (a.n - a.v)) : [], job = r ? r.job : s.workType;
    const past = Store.all('rapot').filter((x) => x.staffId === s.id && x.period < p && done(x)).sort((a, b) => (a.period < b.period ? 1 : -1)), okOf = (x) => x.items.filter((i) => i.v >= i.n).length;
    const wait = isMaster() ? (filled(r) ? `Baru ${filled(r)} dari ${r.items.length} perilaku dinilai. Crew belum bisa melihatnya.` : itemsFor(s).length ? 'Perilaku semester ini belum dinilai.' : noProfile(s)) : 'Perilakumu untuk semester ini belum selesai dinilai. Kamu dapat notifikasi kalau sudah siap.';
    return `<div class="flex flex-wrap items-center justify-between gap-3 mb-4"><div class="min-w-0"><div class="text-base font-extrabold">${esc(s.name)}</div><div class="text-xs text-slate-500 mb-2">${esc([job, 'Bagi Kopi ' + EU.outletName(s.outletId)].filter(Boolean).join(' • '))}</div>${EU.beltBadge(s.belt)}</div>
        <select aria-label="Pilih semester" onchange="${redraw}" class="px-3 py-2 border border-slate-300 rounded-full text-xs font-semibold bg-white">${EU.options(periodsOf(s.id).map((x) => [x, `${label(x)} (${months(x)})`]), p)}</select></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">${stat('Skill lolos', sk.of ? `${sk.ok}/${sk.of}` : '-', 'Sampai hari ini')}${stat('Post-test', tr.test == null ? '-' : tr.test, tr.tests ? `Rata-rata ${tr.tests} tes` : 'Belum ada nilai')}${stat('Hadir training', tr.n ? Math.round((tr.here / tr.n) * 100) + '%' : '-', tr.n ? `${tr.here} dari ${tr.n} training` : 'Belum ada training')}${stat('Perilaku', full ? `${okOf(r)}/${r.items.length}` : '-', full ? 'Memenuhi level wajib' : 'Belum selesai dinilai')}</div>
      <section class="mb-5"><h3 class="text-sm font-bold mb-1">Yang masih kurang</h3>
        ${low.length ? `<div class="text-xs font-semibold mt-2">Perilaku</div><ul class="text-xs divide-y divide-slate-100">${low.slice(0, 5).map((x) => `<li class="py-2 flex justify-between gap-3"><span class="min-w-0">${esc(x.t)}</span><span class="shrink-0 text-slate-500">Level ${x.v}, wajib ${x.n}</span></li>`).join('')}</ul>${low.length > 5 ? `<p class="text-[11px] text-slate-500">Dan ${low.length - 5} lagi, lihat rinciannya di bawah.</p>` : ''}` : ''}
        ${sk.left.length ? `<div class="text-xs font-semibold mt-2">Skill untuk ${sk.up ? 'naik ke sabuk ' + sk.up : 'melengkapi sabuk ' + esc(s.belt)}</div><ul class="text-xs divide-y divide-slate-100">${sk.left.slice(0, 5).map((x) => `<li class="py-2">${x.no}. ${esc(x.name)}</li>`).join('')}</ul>${small(sk.left.length > 5 ? `Lihat semua (${sk.left.length})` : 'Lihat daftar skill', `EU.openSkill('${esc(s.id)}')`)}` : ''}
        ${low.length || sk.left.length ? '' : `<p class="text-xs text-slate-500">${sk.of ? 'Semua skill sabuknya sudah lolos.' : 'Daftar skill sabuk belum tersedia.'}${full ? ' Semua perilaku memenuhi level wajib.' : ''}</p>`}</section>
      <section class="mb-5" data-perilaku><h3 class="text-sm font-bold">Perilaku kerja</h3>${full ? `<p class="text-[11px] text-slate-500">Batang biru = rata-rata level. Garis hitam = level wajib. Skala: ${LEVEL.map((x, i) => `${i + 1} ${x.toLowerCase()}`).join(', ')}.</p>${groups(r.items).map(bar).join('')}${r.note ? `<div class="mt-3 p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs"><strong>Catatan</strong><p class="mt-1 whitespace-pre-line">${esc(r.note)}</p></div>` : ''}<p class="text-[11px] text-slate-500 mt-2">Dinilai oleh ${esc(r.by || '-')}, ${EU.fmtDate(r.at)}</p>` : `<p class="text-xs text-slate-600 p-3 rounded-xl bg-slate-50 mt-2">${wait}</p>`}</section>
      ${past.length ? `<section><h3 class="text-sm font-bold mb-1">Semester sebelumnya</h3>${past.slice(0, 6).map((x) => `<div class="flex justify-between gap-3 py-2 border-b border-slate-100 last:border-0 text-xs"><span class="font-semibold">${label(x.period)}</span><span class="text-slate-600">${okOf(x)} dari ${x.items.length} perilaku memenuhi</span></div>`).join('')}</section>` : ''}`;
  };
  const noProfile = (s) => `Perilaku untuk jabatan ${esc(s.workType || 'ini')} belum ada. Tambahkan profil jabatannya lewat Sabuk Crew → Upload Excel.`;

  // ---- crew dan Store Trainer: rapotnya sendiri
  V.myRapot = () => { const s = EU.staffById(EU.state.staffId); return s ? `<div class="${card} p-5 max-w-3xl">${body(s, EU.ui.myPeriod || newest(s.id), 'EU.ui.myPeriod = this.value; EU.render()')}</div>` : V.gate(); };
  const newest = (id) => (get(id, period()) || !get(id, before(period())) ? period() : before(period()));

  // ---- Master Trainer: semua crew, yang belum dinilai di atas
  const STATE = ['Belum dinilai', 'Sebagian', 'Selesai'], stateOf = (r) => (done(r) ? 2 : filled(r) ? 1 : 0), now = () => EU.ui.rapotPeriod || period();
  const list = () => {
    const q = (EU.ui.rapotQ || '').toLowerCase(), o = EU.ui.rapotOutlet || 'ALL', st = EU.ui.rapotState || 'ALL';
    return EU.activeStaff().map((s) => ({ s, r: get(s.id, now()) })).map((x) => ({ ...x, st: stateOf(x.r) })).filter(({ s, st: k }) => (o === 'ALL' || s.outletId === o) && (st === 'ALL' || STATE[k] === st) && EU.inGroup(s, EU.ui.rapotGroup) && (!q || s.name.toLowerCase().includes(q)))
      .sort((a, b) => a.st - b.st || EU.outletName(a.s.outletId).localeCompare(EU.outletName(b.s.outletId)) || a.s.name.localeCompare(b.s.name));
  };
  const rowsHtml = (l) => l.slice(0, 150).map(({ s, r, st }) => `<div class="py-3 border-b border-slate-100 last:border-0 flex flex-wrap items-center gap-3" data-rapot="${esc(s.id)}"><button type="button" onclick="EU.openRapot('${esc(s.id)}')" class="min-w-0 flex-1 text-left"><span class="block text-xs font-bold">${esc(s.name)}</span><span class="block text-[11px] text-slate-500">${esc([s.workType, EU.outletName(s.outletId), EU.isTr(s) && 'Store Trainer'].filter(Boolean).join(' • '))}</span></button>
      <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${['bg-slate-100 text-slate-600', 'bg-amber-100 text-amber-800', 'bg-blue-100 text-bkBlue'][st]}">${STATE[st]}${st === 1 ? ` ${filled(r)}/${r.items.length}` : ''}</span><div class="flex gap-2 ml-auto">${small('Lihat', `EU.openRapot('${esc(s.id)}')`)}${small(st === 2 ? 'Ubah' : 'Nilai', `EU.rateRapot('${esc(s.id)}')`, 'bg-bkBlue text-white hover:bg-bkBlueDark')}</div></div>`).join('') + (l.length > 150 ? '<p class="text-[11px] text-slate-500 py-3">Menampilkan 150 pertama. Pakai pencarian atau pilih outlet.</p>' : '') || '<p class="py-8 text-center text-xs text-slate-500">Tidak ada crew yang cocok.</p>';
  V.rapotList = () => {
    const p = now(), all = EU.activeStaff(), n = all.filter((s) => done(get(s.id, p))).length, sel = 'px-3 py-2 border border-slate-300 rounded-full text-xs bg-white', set = (k) => `EU.ui.${k}=this.value; EU.refreshRapot()`;
    const outs = Store.all('outlets').filter((o) => all.some((s) => s.outletId === o.id)).sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="${card} p-5 max-w-4xl"><div class="flex flex-wrap items-center justify-between gap-3 mb-4"><div><div class="text-2xl font-extrabold">${n} <span class="text-sm font-semibold text-slate-500">dari ${all.length} crew selesai dinilai</span></div><div class="text-[11px] text-slate-500">${label(p)}, ${months(p)}. Crew hanya melihat rapotnya sendiri, setelah semua perilaku dinilai.</div></div>
        <select aria-label="Pilih semester" onchange="EU.ui.rapotPeriod=this.value; EU.render()" class="${sel} font-semibold">${EU.options([period(), before(period())].map((x) => [x, label(x)]), p)}</select></div>
      <div class="flex flex-wrap gap-2 mb-2"><input id="rapot-q" oninput="${set('rapotQ')}" value="${esc(EU.ui.rapotQ || '')}" placeholder="Cari nama…" aria-label="Cari nama" class="${sel} w-48"><select aria-label="Outlet" onchange="${set('rapotOutlet')}" class="${sel}"><option value="ALL">Semua Outlet</option>${EU.options(outs.map((o) => [o.id, o.name]), EU.ui.rapotOutlet)}</select>
        <select aria-label="Status penilaian" onchange="${set('rapotState')}" class="${sel}"><option value="ALL">Semua Status</option>${EU.options(STATE, EU.ui.rapotState)}</select>${EU.groupSelect('rapotGroup', 'EU.refreshRapot()')}</div>
      <div id="rapot-list">${rowsHtml(list())}</div></div>`;
  };
  EU.refreshRapot = () => { const e = EU.$('rapot-list'); if (e) e.innerHTML = rowsHtml(list()); };
  EU.openRapot = (id, p = now()) => {
    const s = EU.staffById(id); if (!s || !isMaster()) return;
    EU.openModal('Rapot Crew', body(s, p, `EU.openRapot('${esc(id)}', this.value)`), EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300') + (canRate(p) ? EU.btn(done(get(id, p)) ? 'Ubah nilai perilaku' : 'Nilai perilaku', `EU.rateRapot('${esc(id)}', '${esc(p)}')`) : ''), true);
    EU.$('modal-body').scrollTop = 0;
  };

  // ---- isi nilai. Boleh disimpan sebagian; crew baru melihatnya setelah lengkap.
  EU.rateRapot = (id, p = now()) => {
    const s = EU.staffById(id); if (!s || !isMaster() || !canRate(p)) return; const r = get(id, p), items = itemsFor(s, r); if (!items.length) return EU.toast(noProfile(s), 'warning');
    EU.openModal('Nilai Perilaku', `<div class="text-sm font-extrabold">${esc(s.name)}</div><div class="text-xs text-slate-500">${esc([s.workType, EU.outletName(s.outletId)].filter(Boolean).join(' • '))} • ${label(p)}</div>
      <div class="my-3 p-3 rounded-xl bg-slate-50 text-xs">${LEVEL.map((x, i) => `<span class="inline-block mr-4"><strong>${i + 1}</strong> ${x}</span>`).join('')}</div><p id="rp-n" class="text-xs font-semibold mb-2" aria-live="polite"></p>
      ${groups(items).map(({ g, l }) => `<section class="mb-4"><h3 class="text-xs font-bold text-bkBlue">${esc(g)}</h3>${l.map((x) => `<fieldset data-rate="${esc(x.c)}" class="py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><legend class="sr-only">${esc(x.t)}</legend><div class="min-w-0 flex-1" style="flex-basis:15rem"><div class="text-xs font-semibold">${esc(x.t)}</div><div class="text-[11px] text-slate-500">Level wajib ${x.n}</div></div>
        <div class="flex gap-2">${LEVEL.map((t, i) => `<label class="cursor-pointer"><input type="radio" name="rp-${esc(x.c)}" value="${i + 1}" ${x.v === i + 1 ? 'checked' : ''} onchange="EU.countRapot()" aria-label="${i + 1} ${t}" class="sr-only peer"><span class="w-11 h-11 rounded-lg border border-slate-300 flex items-center justify-center text-sm font-bold peer-checked:bg-bkBlue peer-checked:text-white peer-checked:border-bkBlue peer-focus-visible:ring-2 peer-focus-visible:ring-bkOrange">${i + 1}</span></label>`).join('')}</div></fieldset>`).join('')}</section>`).join('')}
      <label for="rp-note" class="text-xs font-semibold block mb-1">Catatan untuk crew (boleh kosong)</label><textarea id="rp-note" rows="3" maxlength="1000" class="${EU.inputCls} text-xs" placeholder="Contoh: Sudah rapi menjaga area bar. Berikutnya latih kecepatan saat ramai.">${esc((r && r.note) || '')}</textarea>`,
      EU.btnCancel + EU.btn('Simpan', `EU.saveRapot('${esc(id)}', '${esc(p)}')`), true); EU.countRapot(); EU.$('modal-body').scrollTop = 0;
  };
  const picked = () => Object.fromEntries([...EU.$('modal-body').querySelectorAll('[data-rate]')].map((f) => [f.dataset.rate, +(f.querySelector('input:checked') || {}).value || null]));
  EU.countRapot = () => { const v = Object.values(picked()), n = v.filter(Boolean).length; EU.$('rp-n').textContent = n === v.length ? `Semua ${n} perilaku sudah dinilai. Setelah disimpan, crew bisa melihat rapotnya.` : `${n} dari ${v.length} perilaku dinilai. Boleh disimpan dulu dan dilanjutkan nanti.`; };
  EU.saveRapot = (id, p) => {
    const s = EU.staffById(id), r = s && get(id, p); if (!s || !isMaster() || !canRate(p)) return;
    const v = picked(), items = itemsFor(s, r).filter((x) => x.c in v).map((x) => ({ ...x, v: v[x.c] })), note = EU.val('rp-note'), n = items.filter((x) => x.v).length; if (!n) return EU.toast('Pilih minimal satu nilai dulu.', 'warning');
    const d = { ...(r || {}), id: id + '__' + p, staffId: id, period: p, job: s.workType || '', items, note }, first = done(d) && !done(r);
    if (r && JSON.stringify([r.items, r.note || '']) === JSON.stringify([items, note])) return EU.toast('Belum ada yang berubah.', 'info');
    Store.put('rapot', { ...d, by: EU.state.user.name, at: EU.today() }); EU.audit('Rapot dinilai', id, `${label(p)}: ${n} dari ${items.length} perilaku`);
    if (first) EU.notify('staff:' + id, `Rapotmu sudah siap: ${label(p)}`, 'Lihat perkembangan dan yang masih perlu dilatih di halaman Rapot Saya.', 'rapot');
    EU.toast(done(d) ? `Rapot ${s.name} selesai. Crew sudah bisa melihatnya.` : `Tersimpan, ${n} dari ${items.length} perilaku.`); EU.render(); EU.openRapot(id, p);
  };
})();
