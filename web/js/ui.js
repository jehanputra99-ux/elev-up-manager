/* Elev-Up Manager — UI helpers: toast, modal, inbox, filter bar, badges, export */
(function () {
  const EU = window.EU;
  const { esc } = EU;
  const $ = (id) => document.getElementById(id);
  EU.$ = $;

  EU.toast = (msg, type = 'success') => {
    if (type === 'success' && EU.Store.refused) return; // aksinya baru saja ditolak
    const c = $('toast-container');
    const colors = { success: 'bg-bkBlue text-white', warning: 'bg-bkOrange text-white', error: 'bg-bkRed text-white', info: 'bg-bkBlack text-white' };
    const el = document.createElement('div');
    el.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-lg text-xs font-semibold transition-all duration-300 max-w-xs`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3500);
  };

  EU.openModal = (title, bodyHtml, footerHtml, wide) => {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    $('modal-footer').innerHTML = footerHtml || `<button onclick="EU.closeModal()" class="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300">Tutup</button>`;
    $('modal-box').classList.toggle('max-w-2xl', !wide);
    $('modal-box').classList.toggle('max-w-4xl', !!wide);
    const ov = $('modal-overlay');
    ov.classList.remove('hidden'); ov.classList.add('flex');
  };
  EU.closeModal = () => { const ov = $('modal-overlay'); ov.classList.add('hidden'); ov.classList.remove('flex'); };
  EU.modalOpen = () => !$('modal-overlay').classList.contains('hidden');
  EU.val = (id) => { const e = $(id); return e ? e.value.trim() : ''; };
  EU.btnCancel = `<button onclick="EU.closeModal()" class="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300">Batal</button>`;
  EU.btn = (label, onclick, cls = 'bg-bkBlue text-white hover:bg-bkBlueDark') => `<button onclick="${onclick}" class="px-4 py-2 rounded-lg text-xs font-semibold ${cls}">${label}</button>`;
  EU.inputCls = 'w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-bkBlue focus:outline-none bg-white';
  EU.field = (label, inner) => `<div><label class="font-semibold block mb-1">${label}</label>${inner}</div>`;
  EU.options = (arr, sel) => arr.map((o) => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');

  // ---- badges
  EU.beltBadge = (belt) => {
    belt = belt || 'Putih';
    const st = { Putih: 'bg-white text-slate-800 border border-slate-300', Kuning: 'bg-bkYellow text-bkBlack', Merah: 'bg-bkRed text-white', Hitam: 'bg-bkBlack text-white' };
    return `<span class="inline-block px-3 py-1 rounded-full text-[11px] font-bold ${st[belt] || st.Putih}">Belt ${esc(belt)}</span>`;
  };
  EU.certBadge = (s) => {
    const m = { Aktif: 'bg-emerald-100 text-emerald-700', 'Segera Habis': 'bg-amber-100 text-amber-700', Kedaluwarsa: 'bg-rose-100 text-rose-700' };
    return `<span class="px-3 py-1 rounded-full ${m[s]} text-[11px] font-bold whitespace-nowrap">${s}</span>`;
  };
  // Nama status yang tersimpan tidak diubah supaya data lama tetap terbaca; yang berubah hanya tulisannya.
  const ST = { Terverifikasi: 'Selesai', Pending: 'Belum Selesai', Ditolak: 'Dikembalikan' };
  EU.statusLabel = (s) => ST[s] || s;
  EU.statusBadge = (s) => {
    const m = { Terverifikasi: 'bg-emerald-100 text-emerald-700', Pending: 'bg-amber-100 text-amber-700', Ditolak: 'bg-rose-100 text-rose-700', Terjadwal: 'bg-blue-100 text-bkBlue' };
    return `<span class="px-3 py-1 rounded-full ${m[s] || 'bg-slate-100 text-slate-600'} text-[10.5px] font-bold whitespace-nowrap">${esc(EU.statusLabel(s))}</span>`;
  };
  EU.empty = (msg, cols = 6) => `<tr><td colspan="${cols}" class="px-4 py-10 text-center text-slate-400">${esc(msg)}</td></tr>`;

  // ---- inbox
  const readSet = () => { try { return new Set(JSON.parse(localStorage.getItem('eu_read') || '[]')); } catch (e) { return new Set(); } };
  const saveRead = (s) => { try { localStorage.setItem('eu_read', JSON.stringify([...s])); } catch (e) {} };
  EU.inboxFor = () => {
    const st = EU.state;
    return EU.Store.all('inbox').filter((m) =>
      m.to === 'role:' + st.role ||
      (st.outletId && m.to === 'outlet:' + st.outletId && st.role === 'store_trainer') ||
      (st.staffId && m.to === 'staff:' + st.staffId)
    ).sort((a, b) => (a.ts < b.ts ? 1 : -1));
  };
  EU.updateInboxBadge = () => {
    const rs = readSet();
    const n = EU.inboxFor().filter((m) => !rs.has(m.id)).length;
    const b = $('inbox-unread-badge');
    b.textContent = n; b.classList.toggle('hidden', n === 0);
  };
  // Tujuan notifikasi: [jenis, id]. Notifikasi lama belum menyimpan tautan, jadi dicari dari judul dan tanggalnya.
  const LINK = { sessions: 'Lihat training', tna: 'Lihat usulan', materi: 'Buka materi', accounts: 'Buka akun login', rapot: 'Lihat rapot', belts: 'Lihat sabuk' };
  const target = (m) => {
    if (m.link) { const [k, id] = m.link.split('/'); return LINK[k] ? [k, id] : null; }
    const x = /^(Verifikasi|Terverifikasi|Ditolak|Sesi baru|TNA baru|TNA disetujui|TNA ditolak|Materi baru|Materi diperbarui): (.+)$/.exec(m.subject || ''), S = EU.Store;
    if (!x) return m.subject === 'Bulk invite selesai' ? ['accounts'] : null;
    if (x[1].startsWith('Materi')) return ['materi'];
    const oid = m.to.startsWith('outlet:') ? m.to.slice(7) : null, body = m.body || '', fit = (o) => (oid ? o === oid : body.includes(EU.outletName(o)));
    if (x[1].startsWith('TNA')) { const t = S.all('tna').filter((d) => d.topic === x[2] && fit(d.outletId)); return ['tna', t.length === 1 ? t[0].id : undefined]; }
    const same = S.all('sessions').filter((s) => s.title === x[2] && fit(s.outletId)), dated = same.filter((s) => body.includes(EU.fmtDate(s.date))), hit = dated.length ? dated : same;
    return ['sessions', hit.length === 1 ? hit[0].id : undefined]; // kalau ada beberapa yang mirip, cukup buka daftarnya
  };
  EU.openNotif = (id) => {
    const m = EU.Store.get('inbox', id); if (!m) return; const t = target(m); EU.markRead(id); if (!t) return; EU.toggleInbox(false);
    const [k, tid] = t, f = EU.state.filters, master = EU.state.role === 'master_trainer', plan = 'outlet_schedule', d = tid && EU.Store.get(k, tid);
    if (tid && !d) EU.toast('Data ini sudah dihapus.', 'warning');
    if (k === 'accounts' && master) { EU.ui.masterTab = 'access'; EU.go('master_editor'); }
    else if (k === 'materi') EU.go('materi');
    else if (k === 'belts') EU.go('belts');
    else if (k === 'rapot') { EU.ui.myPeriod = null; EU.go(master ? 'rapot' : 'my_rapot'); }
    else if (k === 'tna') { EU.go(master ? 'tna' : plan); const r = d && document.querySelector(`[data-row="${CSS.escape(tid)}"]`); if (r) { r.classList.add('bg-amber-50'); r.scrollIntoView({ block: 'center' }); } }
    else if (k === 'sessions') {
      // saringan yang menyembunyikan sesi ini dilonggarkan, supaya barisnya ada di halaman di belakang jendelanya
      if (d) { if (f.year !== 'ALL') f.year = d.date.slice(0, 4); if (f.month !== 'ALL' && +f.month !== +d.date.slice(5, 7) - 1) f.month = 'ALL'; if (master && f.area !== 'ALL' && f.area !== d.areaId) f.area = 'ALL'; }
      if (EU.state.role === 'staff') { const now = d && EU.isNow(d) && d.status === 'Terjadwal'; EU.go(now ? 'staff_checkin' : 'staff_dashboard'); if (d && !now) EU.openSession(tid); return; }
      if (master) EU.openAtt('ALL'); else EU.go(plan); if (d) EU.openSession(tid);
    }
  };
  EU.renderInbox = () => {
    const rs = readSet();
    const list = EU.inboxFor();
    $('inbox-list').innerHTML = list.length ? list.map((m) => { const t = target(m); return `
      <div class="rounded-xl bg-white border ${rs.has(m.id) ? 'border-slate-200' : 'border-bkOrange ring-1 ring-bkOrange/30'} shadow-sm">
        <button type="button" onclick="EU.openNotif('${esc(m.id)}')" class="block w-full text-left p-3.5 rounded-xl hover:bg-blue-50/60">
          <span class="flex items-start justify-between gap-2"><span class="text-[11px] font-bold text-bkBlue">${esc(m.by)}</span><span class="text-[10px] text-slate-500">${EU.fmtDate(m.ts)} ${EU.fmtTime(m.ts)}</span></span>
          <span class="block text-xs font-bold text-bkBlack mt-1">${esc(m.subject)}</span>
          <span class="block text-[11px] text-slate-600 mt-1">${esc(m.body)}</span>
          ${t ? `<span class="block text-[11px] font-semibold text-bkBlue mt-2">${LINK[t[0]]} →</span>` : ''}</button>
        ${rs.has(m.id) ? '' : `<button type="button" onclick="EU.markRead('${esc(m.id)}')" class="px-3.5 pb-3 text-[10px] font-semibold text-bkOrange hover:underline">Tandai dibaca</button>`}
      </div>`; }).join('') : `<div class="text-center text-xs text-slate-400 py-10">Belum ada notifikasi.</div>`;
  };
  EU.toggleInbox = (open) => {
    if (open) EU.renderInbox();
    $('inbox-drawer').classList.toggle('translate-x-full', !open);
    $('inbox-backdrop').classList.toggle('hidden', !open);
  };
  EU.markRead = (id) => { const s = readSet(); s.add(id); saveRead(s); EU.renderInbox(); EU.updateInboxBadge(); };
  EU.markAllRead = () => { const s = readSet(); EU.inboxFor().forEach((m) => s.add(m.id)); saveRead(s); EU.renderInbox(); EU.updateInboxBadge(); EU.toast('Semua pesan ditandai dibaca.'); };

  // ---- export (downloads capability, fallback: copy)
  EU.copyText = (text, okMsg) => {
    const fb = () => {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); EU.toast(okMsg); } catch (e) { EU.toast('Gagal menyalin.', 'error'); }
      t.remove();
    };
    try { navigator.clipboard.writeText(text).then(() => EU.toast(okMsg), fb); } catch (e) { fb(); }
  };
  EU.exportCSV = async (filename, rows) => {
    const csv = EU.toCSV(rows);
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    EU.toast('File ' + filename + ' diunduh.');
  };

  // ---- filter bar (tahun, bulan, area)
  EU.filterBar = (shownText) => {
    const f = EU.state.filters, st = EU.state;
    const cy = new Date().getFullYear(), years = [...new Set([...Array.from({ length: Math.max(cy, 2025) - 2025 + 2 }, (_, i) => 2025 + i), +f.year].filter(Boolean))].sort((a, b) => b - a).map(String);
    return `
    <div class="no-print bg-white rounded-2xl border border-slate-200/80 shadow-sm px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="text-[11px] font-bold tracking-wider uppercase text-slate-500">FILTER GLOBAL:</span>
        <select onchange="EU.setFilter('year',this.value)" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white">${EU.options(years, f.year)}</select>
        <select onchange="EU.setFilter('month',this.value)" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white"><option value="ALL">Semua Bulan</option>${EU.options(EU.MONTHS.map((m, i) => [String(i), m]), f.month)}</select>
        <select ${st.role !== 'master_trainer' ? 'disabled' : ''} onchange="EU.setFilter('area',this.value)" class="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-semibold bg-white disabled:opacity-60"><option value="ALL">Semua Area</option>${EU.options(EU.Store.seed.areas.map((a) => a.id), f.area)}</select>
      </div>
      <div class="text-xs font-medium text-slate-500">${shownText}</div>
    </div>`;
  };
  EU.setFilter = (k, v) => { EU.state.filters[k] = v; EU.render(); };

  // ---- icons
  const ic = (d) => `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${d}</svg>`;
  EU.icons = {
    home: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"/>'),
    tna: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>'),
    cal: ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path stroke-linecap="round" d="M16 2v4M8 2v4M3 10h18"/>'),
    users: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 7v5l3 3"/>'),
    report: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>'),
    book: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.5C10.5 5.4 8.4 5 6 5H4v13h2c2.4 0 4.5.4 6 1.5M12 6.5C13.5 5.4 15.6 5 18 5h2v13h-2c-2.4 0-4.5.4-6 1.5M12 6.5v13"/>'),
    cam: ic('<path stroke-linecap="round" stroke-linejoin="round" d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13.5" r="3.5"/>'),
    org: ic('<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path stroke-linecap="round" d="M12 8v4M6 16v-4h12v4"/>'),
    gear: ic('<circle cx="12" cy="12" r="3"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M5 19l2-2m10-10l2-2"/>'),
  };
})();
