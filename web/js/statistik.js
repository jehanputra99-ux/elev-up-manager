/* Elev-Up Manager — "Statistik Saya" di beranda crew dan Store Trainer. Hanya memakai data milik orang itu sendiri (dan training yang ia bawakan). */
(function () {
  const EU = window.EU, { esc, Store } = EU, N = 6, dec = (n) => String(EU.round(n, 1)).replace('.', ',');
  const card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const box = (id, title, note, body) => `<section class="${card} p-5" data-stat="${id}"><h3 class="text-sm font-bold">${title}</h3><p class="text-[11px] text-slate-500 mb-3">${note}</p>${body}</section>`;
  const none = (t) => `<p class="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">${t}</p>`;
  const small = (t, act) => `<button type="button" onclick="${act}" class="mt-3 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50">${t}</button>`;
  // enam bulan terakhir, bulan ini paling kanan
  const months = () => { const [y, m] = EU.today().split('-').map(Number); return Array.from({ length: N }, (_, i) => { const d = new Date(Date.UTC(y, m - N + i, 1)); return d.toISOString().slice(0, 7); }); };
  const mon = (k) => EU.MONTHS[+k.slice(5, 7) - 1].slice(0, 3);

  // batang tegak. rows: { v, top, foot, tip, act }. line: garis batas (nilai lulus)
  const cols = (rows, max, line) => `<div class="flex items-end gap-2 relative" style="height:132px">${line ? `<div class="absolute left-0 right-0 border-t border-dashed border-slate-400" style="bottom:${(line / max) * 104}px" aria-hidden="true"></div>` : ''}${rows.map((r) => { const T = r.act ? 'button' : 'div'; return `<${T} ${r.act ? `type="button" onclick="${r.act}"` : 'role="img"'} title="${esc(r.tip)}" aria-label="${esc(r.tip)}" class="relative flex-1 min-w-0 h-full flex flex-col justify-end items-center ${r.act ? 'hover:opacity-80' : ''}"><span class="text-[11px] font-bold leading-none mb-1 px-1 rounded bg-white">${r.top}</span><span class="block bg-bkBlue" style="width:100%;max-width:32px;height:${Math.max(r.v ? 3 : 1, (r.v / max) * 104)}px;border-radius:4px 4px 0 0"></span></${T}>`; }).join('')}</div>
    <div class="flex gap-2 border-t border-slate-300 pt-1" aria-hidden="true">${rows.map((r) => `<span class="flex-1 min-w-0 text-center text-[11px] text-slate-500">${r.foot}</span>`).join('')}</div>`;
  const meter = (label, text, v, need) => `<div class="py-2"><div class="flex items-baseline justify-between gap-3 text-xs"><span class="font-semibold">${esc(label)}</span><span class="text-slate-600">${text}</span></div><div class="relative h-2 rounded bg-slate-100 mt-1.5" role="img" aria-label="${esc(label)}"><div class="h-2 rounded bg-bkBlue" style="width:${Math.min(100, v * 100)}%"></div>${need == null ? '' : `<div class="absolute bg-bkBlack" style="left:calc(${need * 100}% - 1px);top:-3px;width:2px;height:14px;box-shadow:0 0 0 2px #fff"></div>`}</div></div>`;

  const scores = (rows, avg) => rows.length ? cols(rows.map(({ s, v }) => ({ v, top: Math.round(v), foot: `${+s.date.slice(8)} ${mon(s.date)}`, tip: `${s.title}, ${EU.fmtDate(s.date)}: ${avg ? 'rata-rata ' : 'nilai '}${Math.round(v)}`, act: `EU.openSession('${esc(s.id)}')` })), 100, EU.PASS_SCORE) : null;
  const hours = (list) => { const m = months(), h = m.map((k) => EU.sum(list.filter((s) => s.date.slice(0, 7) === k), (s) => s.durationHours)); return { total: EU.sum(h), html: cols(m.map((k, i) => ({ v: h[i], top: dec(h[i]), foot: mon(k), tip: `${mon(k)} ${k.slice(0, 4)}: ${dec(h[i])} jam` })), Math.max(4, ...h)) }; };

  const skillBox = (s) => {
    const k = EU.skillGap(s);
    return box('skill', k.up ? `Menuju Sabuk ${k.up}` : 'Skill Sabuk Hitam', k.up ? 'Skill yang harus lolos sebelum naik sabuk.' : 'Semua skill dari sabuk Putih sampai Hitam.', k.of ? `${meter('Skill lolos', `<strong>${k.ok}</strong> dari ${k.of}`, k.ok / k.of)}${k.left.length ? `<div class="text-xs mt-2"><span class="text-slate-500">Berikutnya:</span> <strong>${esc(k.left[0].name)}</strong></div>` : '<p class="text-xs font-semibold mt-2">Semua skill sudah lolos.</p>'}${small('Lihat semua skill', `EU.openSkill('${esc(s.id)}')`)}` : none('Daftar skill sabuk belum tersedia.'));
  };
  const rapotBox = (s) => {
    const r = Store.all('rapot').filter((x) => x.staffId === s.id && x.items.every((i) => i.v != null)).sort((a, b) => (a.period < b.period ? 1 : -1))[0]; if (!r) return box('perilaku', 'Perilaku Kerja', 'Dari rapot yang dinilai tiap 6 bulan.', none('Belum ada penilaian. Hasilnya muncul di sini setelah Master Trainer selesai menilai.'));
    const g = [...new Set(r.items.map((x) => x.g))].map((n) => { const l = r.items.filter((x) => x.g === n); return meter(n, `<strong>${dec(EU.avg(l.map((x) => x.v)))}</strong> dari 4`, EU.avg(l.map((x) => x.v)) / 4, EU.avg(l.map((x) => x.n)) / 4); }).join('');
    return box('perilaku', 'Perilaku Kerja', `Rapot semester ${r.period.slice(5)} ${r.period.slice(0, 4)}. Garis hitam = level wajib.`, g + small('Lihat rapot lengkap', `EU.ui.myPeriod='${esc(r.period)}'; EU.go('my_rapot')`));
  };
  const wrap = (...x) => `<h2 class="text-sm font-bold mb-3">Statistik Saya</h2><div id="my-stats" class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">${x.join('')}</div>`;
  const byDate = (a, b) => EU.byTime(a.s || a, b.s || b);

  // ---- crew: training yang ia ikuti
  EU.crewStats = (s) => {
    const all = EU.trainingsOf(s.id), from = months()[0], near = all.filter((x) => x.s.date.slice(0, 7) >= from), came = near.filter((x) => x.a.status === 'Hadir');
    const test = all.filter((x) => x.a.status === 'Hadir' && x.a.score != null).sort(byDate).slice(-N).map((x) => ({ s: x.s, v: x.a.score })), h = hours(came.map((x) => x.s));
    return wrap(box('nilai', 'Nilai Post-Test', test.length ? `${test.length} tes terakhir. Garis putus-putus = nilai lulus ${EU.PASS_SCORE}.` : 'Nilai dari training yang sudah selesai.', scores(test) || none('Belum ada nilai post-test.')),
      box('jam', 'Jam Training', `6 bulan terakhir: ${dec(h.total)} jam.`, near.length ? h.html + meter('Kehadiran', `<strong>${Math.round((came.length / near.length) * 100)}%</strong> • ${came.length} dari ${near.length} training`, came.length / near.length) : none('Belum ada training yang selesai dalam 6 bulan ini.')), skillBox(s), rapotBox(s));
  };
  // ---- Store Trainer: training yang ia bawakan. Nilainya rata-rata crew, tanpa dirinya sendiri
  EU.trainerStats = (s, taught) => {
    const list = [...taught].sort(EU.byTime), test = list.map((x) => { const v = EU.attOfSession(x.id).filter((a) => a.staffId !== s.id && a.score != null).map((a) => a.score); return { s: x, v: EU.avg(v) }; }).filter((x) => x.v != null).slice(-N), h = hours(list), from = months()[0], n = list.filter((x) => x.date.slice(0, 7) >= from).length;
    return wrap(box('nilai', 'Nilai Crew di Training Saya', test.length ? `Rata-rata post-test, ${test.length} training terakhir. Garis putus-putus = nilai lulus ${EU.PASS_SCORE}.` : 'Rata-rata post-test crew di training yang kamu bawakan.', scores(test, true) || none('Belum ada nilai post-test dari training yang kamu bawakan.')),
      box('jam', 'Jam Mengajar', `6 bulan terakhir: ${dec(h.total)} jam dari ${n} training.`, h.total ? h.html : none('Belum ada training yang selesai dalam 6 bulan ini.')), skillBox(s), rapotBox(s));
  };
})();
