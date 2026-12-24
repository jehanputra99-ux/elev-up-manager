/* Elev-Up Manager — Pengaturan → Akun Login: kode aktivasi crew & daftar Master Trainer */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = EU.views;
  let users = null, owner = null, codes = [];
  const f = (EU.ui.acc = { q: '', outlet: 'ALL' });
  const status = (u) => (!u ? ['Belum diundang', 'bg-slate-100 text-slate-600'] : u.active ? ['Aktif', 'bg-emerald-100 text-emerald-700'] : u.codeExp > Date.now() ? ['Menunggu aktivasi', 'bg-amber-100 text-amber-700'] : ['Kode kedaluwarsa', 'bg-rose-100 text-rose-700']);
  const last = (u) => (u && u.lastLogin ? EU.fmtDate(new Date(u.lastLogin).toISOString()) : '-');
  const badge = (u) => { const [t, c] = status(u); return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${c}">${t}</span>`; };
  const shown = () => EU.activeStaff().filter((s) => (f.outlet === 'ALL' || s.outletId === f.outlet) && (!f.q || (s.name + ' ' + s.id).toLowerCase().includes(f.q.toLowerCase()))).sort((a, b) => EU.outletName(a.outletId).localeCompare(EU.outletName(b.outletId)) || a.name.localeCompare(b.name));
  const body = () => { const by = new Map(users.map((u) => [u.id, u])), list = shown();
    return list.length ? list.slice(0, 150).map((s) => { const u = by.get(s.id), st = EU.trainerIds(EU.outlet(s.outletId)).includes(s.id); return `<tr><td class="px-3 py-2 font-mono text-[11px]">${esc(s.id)}</td><td class="px-3 py-2 font-semibold">${esc(s.name)}</td><td class="px-3 py-2">${esc(EU.outletName(s.outletId))}</td><td class="px-3 py-2">${st ? 'Store Trainer' : 'Crew'}</td><td class="px-3 py-2">${badge(u)}</td><td class="px-3 py-2">${last(u)}</td>
      <td class="px-3 py-2 text-right whitespace-nowrap"><button onclick="EU.makeCodes(['${esc(s.id)}'], ${!!(u && u.active)})" class="${u && u.active ? 'text-bkOrange' : 'text-bkBlue'} font-semibold hover:underline">${u && u.active ? 'Reset' : 'Buat kode'}</button></td></tr>`; }).join('') : EU.empty('Tidak ada crew yang cocok.', 7); };
  V.me_access = () => {
    if (!users) return '<p class="text-xs text-slate-500 py-6">Memuat daftar akun…</p>';
    const masters = users.filter((u) => u.role === 'master'), views = users.filter((u) => u.role === 'manager'), outlets = Store.all('outlets'), mine = EU.isOwner();
    return `<h3 class="text-sm font-bold mb-1">Master Trainer</h3><p class="text-xs text-slate-500 mb-3">Hanya satu akun. Cuma akun ini yang bisa membuat akun pengelola.</p>
      <div class="overflow-x-auto mb-3"><table class="w-full text-left text-xs"><tbody class="divide-y divide-slate-100">${masters.map((u) => `<tr><td class="px-3 py-2 font-mono text-[11px]">${esc(u.id)}</td><td class="px-3 py-2 font-semibold">${esc(u.name)}</td><td class="px-3 py-2">${u.id === owner ? badge(u) : ''}</td><td class="px-3 py-2">${last(u)}</td><td class="px-3 py-2 text-right whitespace-nowrap">${u.id === EU.authId ? '<span class="text-slate-400">Kamu</span>' : u.id === owner || !mine ? '' : `<span class="text-slate-400">Tidak berlaku</span> · <button onclick="EU.removeMaster('${esc(u.id)}')" class="text-bkRed font-semibold hover:underline">Cabut</button>`}</td></tr>`).join('')}</tbody></table></div>
      <div class="flex flex-wrap items-center justify-between gap-2 mt-7 mb-1"><h3 class="text-sm font-bold">Pengelola</h3>${mine ? `<button type="button" onclick="EU.openAddManager()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">+ Tambah Pengelola</button>` : ''}</div><p class="text-xs text-slate-500 mb-3">Untuk manager atau atasan. Bisa melihat, mengubah, dan menyetujui semuanya, sama seperti Master Trainer. ${mine ? 'Hanya kamu yang bisa membuat dan mencabut akun ini.' : 'Akun ini hanya bisa dibuat dan dicabut Master Trainer.'}</p>
      <div class="overflow-x-auto mb-3"><table class="w-full text-left text-xs"><tbody class="divide-y divide-slate-100">${views.length ? views.map((u) => `<tr><td class="px-3 py-2 font-mono text-[11px]">${esc(u.id)}</td><td class="px-3 py-2 font-semibold">${esc(u.name)}</td><td class="px-3 py-2">${badge(u)}</td><td class="px-3 py-2">${last(u)}</td><td class="px-3 py-2 text-right whitespace-nowrap">${mine ? `<button type="button" onclick="EU.resetManager('${esc(u.id)}')" class="text-bkOrange font-semibold hover:underline">${u.active ? 'Reset' : 'Kode baru'}</button> · <button type="button" onclick="EU.removeManager('${esc(u.id)}')" class="text-bkRed font-semibold hover:underline">Cabut</button>` : ''}</td></tr>`).join('') : '<tr><td class="px-3 py-2 text-slate-500">Belum ada akun pengelola.</td></tr>'}</tbody></table></div>
      <h3 class="text-sm font-bold mt-7 mb-1">Crew &amp; Store Trainer</h3><p class="text-xs text-slate-500 mb-3">Beri tiap orang kode aktivasi sekali pakai (berlaku 14 hari). Mereka membuat password sendiri. Peran Store Trainer mengikuti pengaturan di tab Outlet.</p>
      <div class="flex flex-wrap gap-2 mb-3"><input value="${esc(f.q)}" oninput="EU.ui.acc.q=this.value; EU.refreshAcc()" placeholder="Cari nama / ID…" class="px-3 py-2 border border-slate-300 rounded-full text-xs w-52 bg-white">
        <select onchange="EU.ui.acc.outlet=this.value; EU.render()" class="border bg-white"><option value="ALL">Semua Outlet</option>${EU.options(outlets.map((o) => [o.id, o.name]), f.outlet)}</select>
        <button onclick="EU.makeCodesShown()" class="px-4 py-2 rounded-full bg-bkBlue text-white text-xs font-semibold">Buat kode untuk semua yang tampil &amp; belum aktif</button></div>
      <div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="bg-slate-100 font-bold">${['ID', 'Nama', 'Outlet', 'Peran', 'Status', 'Login terakhir', ''].map((t) => `<th class="px-3 py-2">${t}</th>`).join('')}</tr></thead><tbody id="acc-body" class="divide-y divide-slate-100">${body()}</tbody></table></div>`;
  };
  EU.refreshAcc = () => { const b = EU.$('acc-body'); if (b) b.innerHTML = body(); };
  let loading = false;
  const load = async () => { if (loading) return; loading = true; try { const r = await EU.api('accounts'); users = r.accounts; owner = r.owner; } catch (e) { EU.toast(e.message, 'error'); } finally { loading = false; } };
  V.me_accessInit = async () => { if (users && users.t > Date.now() - 20000) return; const first = !users; await load(); if (users) users.t = Date.now(); if (first ? !!users : EU.$('acc-body')) { if (first) EU.render(); else EU.refreshAcc(); } };
  const reload = async () => { await load(); if (users) users.t = Date.now(); EU.render(); };

  EU.makeCodesShown = () => { const act = new Set(users.filter((u) => u.active).map((u) => u.id)), ids = shown().map((s) => s.id).filter((i) => !act.has(i));
    if (!ids.length) return EU.toast('Semua yang tampil sudah aktif.', 'info'); if (ids.length > 400) return EU.toast('Terlalu banyak. Pilih satu outlet dulu.', 'warning');
    if (ids.length > 1 && !confirm(`Buat ${ids.length} kode aktivasi baru? Kode lama yang belum dipakai jadi tidak berlaku.`)) return; EU.makeCodes(ids, false); };
  EU.makeCodes = async (ids, reset) => {
    if (reset && !confirm('Reset akun ini? Password lamanya langsung mati dan semua perangkatnya keluar.')) return;
    try {
      await Store.idle(); showCodes(await EU.api('codes', { ids, reset }));
    } catch (e) { EU.toast(e.message, 'error'); }
  };
  const showCodes = (r) => {
      codes = r.codes.map((c) => { const s = EU.staffById(c.id), u = (users || []).find((x) => x.id === c.id); return { ...c, name: s ? s.name : c.name || (u ? u.name : ''), outlet: s ? EU.outletName(s.outletId) : 'Pengelola' }; });
      EU.openModal(codes.length === 1 ? 'Kode Aktivasi' : codes.length + ' Kode Aktivasi', `<p class="text-xs text-slate-600 mb-3">Simpan sekarang: kode <strong>tidak bisa dilihat lagi</strong> setelah jendela ini ditutup. Kirim langsung ke orangnya, jangan di grup. Aktifkan di HP orangnya: browser ini masih masuk sebagai <strong>${esc(EU.state.user.name)}</strong> (Master Trainer).</p>
        <div class="overflow-x-auto rounded-xl border border-slate-200"><table class="w-full text-left text-xs"><tbody class="divide-y divide-slate-100">${codes.map((c, i) => `<tr><td class="px-3 py-2 font-mono">${esc(c.id)}</td><td class="px-3 py-2">${esc(c.name)}<div class="text-[10px] text-slate-400">${esc(c.outlet)}</div></td><td class="px-3 py-2 font-mono font-bold text-bkBlue whitespace-nowrap" data-code>${esc(c.code)}</td><td class="px-3 py-2 text-right"><button onclick="EU.copyInvite(${i})" class="text-bkBlue font-semibold hover:underline whitespace-nowrap">Salin pesan</button></td></tr>`).join('')}</tbody></table></div>`,
        (codes.length > 1 ? EU.btn('Unduh CSV', 'EU.exportCodes()') : '') + EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300'));
      reload();
  };
  EU.openAddManager = () => EU.openModal('Tambah Pengelola', `<div class="space-y-3 text-xs">${EU.field('Nama', `<input id="vw-name" maxlength="100" placeholder="Nama lengkap" class="${EU.inputCls}">`)}<p class="text-slate-500">ID dibuat otomatis. Setelah disimpan, muncul kode untuk dikirim ke orangnya. Dia membuat password sendiri.</p></div>`, EU.btnCancel + EU.btn('Buat akun', 'EU.saveManager()'));
  let making = false;
  const manager = async (body) => { if (making) return; making = true; try { showCodes(await EU.api('manager', body)); } catch (e) { EU.toast(e.message, 'error'); } finally { making = false; } };
  EU.saveManager = () => { const name = EU.val('vw-name'); if (name.length < 2) return EU.toast('Nama wajib diisi.', 'warning'); manager({ name }); };
  EU.resetManager = (id) => { if (confirm(`Buat kode baru untuk ${id}? Password lamanya langsung mati dan semua perangkatnya keluar.`)) manager({ id }); };
  EU.removeManager = async (id) => { if (!confirm(`Cabut akun pengelola ${id}? Dia langsung keluar dan tidak bisa masuk lagi.`)) return; try { await EU.api('manager-remove', { id }); EU.toast('Akses dicabut.'); reload(); } catch (e) { EU.toast(e.message, 'error'); } };
  EU.copyInvite = (i) => { const c = codes[i]; EU.copyText(`Halo ${c.name}, ini akun Elev-Up kamu.\n1. Buka ${location.origin}\n2. Pilih "Aktifkan akun"\n3. ID: ${c.id}\n4. Kode: ${c.code}\nKode berlaku 14 hari dan hanya untuk kamu.`, 'Pesan undangan disalin.'); };
  EU.exportCodes = () => EU.exportCSV('kode_aktivasi.csv', [['ID', 'Nama', 'Outlet', 'Kode Aktivasi'], ...codes.map((c) => [c.id, c.name, c.outlet, c.code])]);
  EU.removeMaster = async (id) => { if (!confirm(`Hapus akun Master Trainer ${id}?`)) return; try { await EU.api('master-remove', { id }); EU.toast('Akses dicabut.'); reload(); } catch (e) { EU.toast(e.message, 'error'); } };
})();
