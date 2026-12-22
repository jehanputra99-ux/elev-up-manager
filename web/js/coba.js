/* Elev-Up Manager — khusus percobaan di laptop (localhost): penanda dan data contoh. Di aplikasi asli file ini tidak melakukan apa-apa. */
(function () {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const EU = window.EU, { esc, Store } = EU, O = 'OUT-KRANGGAN';
  document.title = 'UJI COBA — ' + document.title;
  const tag = document.createElement('div');
  tag.className = 'no-print fixed bottom-3 left-3 z-[60] px-3 py-1.5 rounded-full bg-bkYellow text-bkBlack text-[11px] font-bold shadow-lg pointer-events-none'; tag.textContent = 'UJI COBA • bukan data asli';
  document.body.appendChild(tag);

  // Muncul di atas halaman Master Trainer (menumpang di tempat banner data contoh)
  const base = EU.sampleBanner;
  EU.sampleBanner = () => (EU.state.role === 'master_trainer' ? `<div class="no-print mb-4 px-4 py-3 rounded-xl bg-bkYellowTint border border-amber-300 text-xs flex flex-wrap items-center justify-between gap-3"><span><strong>Versi percobaan di laptop ini.</strong> Yang kamu lakukan di sini tidak mengubah aplikasi asli.</span><span class="flex flex-wrap gap-2">${EU.btn('Isi data contoh hari ini', 'EU.cobaIsi()')}${EU.btn('Kode login contoh', 'EU.cobaKode()', 'bg-slate-200 hover:bg-slate-300')}</span></div>` : '') + base();

  // Kode setup percobaan diisi otomatis (sama dengan scripts/coba.mjs)
  const login = EU.showLogin;
  EU.showLogin = async (mode) => { await login(mode); if (EU.$('lg-name')) { EU.$('lg-code').value = 'coba-di-laptop'; EU.$('lg-id').value = 'MT-01'; } };

  const CREW = [['COBA-01', 'Trainer Contoh'], ['COBA-02', 'Crew Satu'], ['COBA-03', 'Crew Dua'], ['COBA-04', 'Crew Tiga']];
  EU.cobaIsi = async () => {
    CREW.forEach(([id, name]) => { if (!EU.staffById(id)) Store.put('staff', { id, name, outletId: O, workType: 'Barista', belt: 'Putih', active: true }); });
    const o = EU.outlet(O); if (!EU.trainerIds(o).includes('COBA-01')) Store.put('outlets', { ...o, storeTrainerIds: [...EU.trainerIds(o), 'COBA-01'] });
    const id = EU.uid('SES'), t = EU.today();
    Store.put('sessions', { id, title: 'Training Contoh ' + EU.fmtDate(t), category: 'Mandatory', outletId: O, batch: 'Batch 1', date: t, durationHours: 2, trainerId: 'COBA-01', trainerName: 'Trainer Contoh', trainerLevel: 'Store',
      code: 'BK-' + id.replace(/\W/g, '').slice(-8).toUpperCase(), status: 'Terjadwal', proof: 'Foto Dokumentasi', notes: '', materiId: null, expected: CREW.map(([x]) => x), createdBy: EU.state.user.name });
    await Store.idle(); EU.render(); EU.toast('Data contoh siap di outlet Kranggan.'); EU.cobaKode();
  };
  EU.cobaKode = async () => {
    try {
      const codes = []; for (const [id] of CREW) codes.push(...(await EU.api('codes', { ids: [id], reset: true })).codes); // server hanya mereset satu akun sekali jalan
      EU.openModal('Kode Login Contoh', `<p class="text-xs text-slate-600 mb-3">Buka alamat ini di jendela Samaran (Incognito) atau browser lain supaya akunmu tidak keluar, pilih <strong>Baru pertama kali</strong>, lalu isi ID dan kodenya. Membuka jendela ini lagi membuat kode baru dan mengeluarkan akun contoh yang sedang masuk.</p>
        ${codes.map((c) => `<div class="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100"><div><div class="text-xs font-bold">${esc((CREW.find(([x]) => x === c.id) || [])[1])}</div><div class="text-[11px] text-slate-500">${c.id === 'COBA-01' ? 'Store Trainer' : 'Crew'} • ID ${esc(c.id)}</div></div><strong class="font-mono text-sm">${esc(c.code)}</strong></div>`).join('')}`, EU.btn('Tutup', 'EU.closeModal()'));
    } catch (e) { EU.toast(EU.staffById('COBA-01') ? e.message : 'Isi data contoh dulu.', 'warning'); }
  };
})();
