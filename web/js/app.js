/* Elev-Up Manager — app: identity, router, navigation, charts, boot */
(function () {
  const EU = window.EU;
  const { esc, Store } = EU;
  const V = EU.views;
  let activeView = 'home';
  EU.viewing = () => activeView;
  const charts = {};

  // ------------------------------------------------------------------ charts
  EU.chart = (key, canvasId, cfg) => {
    const el = document.getElementById(canvasId);
    if (!el || !window.Chart) return;
    charts[key] = new Chart(el, cfg);
  };
  const destroyCharts = () => { Object.values(charts).forEach((c) => { try { c.destroy(); } catch (e) {} }); Object.keys(charts).forEach((k) => delete charts[k]); };
  EU.chartOpts = ({ legend, yTitle, xTitle }) => ({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: legend ? { position: 'top', labels: { boxWidth: 10, font: { size: 11, family: "Satoshi, 'DM Sans', system-ui, sans-serif" } } } : { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 }, title: yTitle ? { display: true, text: yTitle, font: { size: 11, weight: '600' } } : undefined },
      x: { grid: { display: false }, title: xTitle ? { display: true, text: xTitle, font: { size: 11, weight: '600' } } : undefined },
    },
  });

  // ------------------------------------------------------------------ views registry
  const VIEWS = {
    home: { t: 'BERANDA', s: () => (EU.state.role === 'master_trainer' ? 'Ringkasan Nasional • ' + (EU.isOwner() ? 'Master Trainer' : 'Pengelola') : 'Ringkasan Outlet • ' + (EU.state.user.subtitle || '')), r: () => (EU.state.role === 'master_trainer' ? V.home() : V.outletHome()), i: () => { if (EU.state.role === 'master_trainer') V.homeInit(); }, roles: ['master_trainer', 'store_trainer'] },
    tna: { t: 'USULAN TRAINING', s: () => 'Usulan training dari outlet', r: () => V.tna(), roles: ['master_trainer'] },
    plan_annual: { t: 'RENCANA TRAINING TAHUNAN', s: () => 'Rencana pelatihan tahunan dari data sesi', r: () => V.planAnnual(), roles: ['master_trainer'] },
    plan_monthly: { t: 'KALENDER TRAINING', s: () => 'Kalender training bulanan • maksimal 2 batch per bulan', r: () => V.planMonthly(), roles: ['master_trainer', 'staff'] },
    attendance: { t: 'ABSENSI TRAINING', s: () => 'Rekap peserta • detail absensi semua kategori', r: () => V.attendance(), i: () => V.attendanceInit(), roles: ['master_trainer'] },
    attendance_certification: { t: 'SERTIFIKASI & SABUK CREW', s: () => 'Putih → Kuning → Merah → Hitam & sertifikasi', r: () => V.certification(), roles: ['master_trainer'] },
    hour_staff: { t: 'JAM TRAINING CREW', s: () => 'Jam training & skor asesmen per crew', r: () => V.staffHours(), roles: ['master_trainer'] },
    hour_trainer: { t: 'PERFORMA TRAINER', s: () => 'Performa 3 level trainer Bagi Kopi', r: () => V.trainer(), i: () => V.trainerInit(), roles: ['master_trainer'] },
    trainer_detail: { t: 'DETAIL TRAINER', s: () => 'Portofolio & riwayat training yang pernah dibawakan', r: () => V.trainerDetail(), i: () => V.trainerDetailInit(), roles: ['master_trainer', 'store_trainer'] },
    materi: { t: 'MATERI TRAINING', s: () => (EU.state.role === 'master_trainer' ? 'Pustaka materi • upload, terbitkan, pantau pemakaian' : 'Presentasikan materi dari Master Trainer'), r: () => V.materi(), roles: ['master_trainer', 'store_trainer'] },
    materi_edit: { t: 'UPLOAD MATERI', s: () => 'Pilih file, lihat preview, terbitkan', r: () => V.materiEdit(), roles: ['master_trainer'] },
    report: { t: 'LAPORAN', s: () => 'Unduh data, sumber data & jejak audit', r: () => V.report(), roles: ['master_trainer'] },
    master_editor: { t: 'PENGATURAN', s: () => 'Outlet, crew, data & developer, undang massal & akun login', r: () => V.masterEditor(), i: () => { if (EU.ui.masterTab === 'access') V.me_accessInit(); }, roles: ['master_trainer'] },
    soal_materi: { t: 'SOAL POST-TEST MATERI', s: () => 'Dibuat otomatis dari isi materi, kamu yang menyetujui', r: () => V.soalMateri(), roles: ['master_trainer'] },
    quiz_bank: { t: 'BANK SOAL POST-TEST', s: () => 'Kerangka soal per kategori, topik & level', r: () => V.quizBank(), roles: ['master_trainer'] },
    quiz_results: { t: 'HASIL POST-TEST', s: () => 'Nilai & peringkat crew dari semua outlet', r: () => V.quizResults(), roles: ['master_trainer'] },
    belts: { t: 'SABUK CREW', s: () => 'Sabuk seluruh crew • terbuka untuk semua', r: () => V.belts(), roles: ['master_trainer', 'store_trainer', 'staff'] },
    rapot: { t: 'RAPOT CREW', s: () => 'Skill, post-test, kehadiran, kompetensi & perilaku tiap semester', r: () => V.rapotList(), roles: ['master_trainer'] },
    my_rapot: { t: 'RAPOT SAYA', s: () => 'Perkembanganmu tiap semester', r: () => V.myRapot(), roles: ['store_trainer', 'staff'] },
    struktur: { t: 'STRUKTUR ORGANISASI', s: () => 'Siapa melapor ke siapa di Bagi Kopi', r: () => V.struktur(), roles: ['master_trainer', 'store_trainer', 'staff'] },
    outlet_schedule: { t: 'JADWAL TRAINING', s: () => 'Training dari Master Trainer untuk outletmu', r: () => V.outletSchedule(), roles: ['store_trainer'] },
    outlet_crew: { t: 'ABSENSI CREW', s: () => 'Kehadiran dan perkembangan crew outletmu', r: () => V.outletCrew(), roles: ['store_trainer'] },
    outlet_quiz: { t: 'POST-TEST', s: () => 'Siapa yang sudah dan belum mengerjakan', r: () => V.outletQuiz(), roles: ['store_trainer'] },
    staff_dashboard: { t: 'BERANDA SAYA', s: () => 'Portal Crew • ' + (EU.state.user.subtitle || ''), r: () => V.staffDashboard(), roles: ['staff'] },
    staff_schedule: { t: 'JADWAL TRAINING', s: () => 'Jadwal training outlet', r: () => V.planMonthly(), roles: ['staff'] },
    staff_quiz: { t: 'POST-TEST', s: () => 'Main bareng, dipandu trainer', r: () => V.staffQuiz(), roles: ['staff'] },
    staff_checkin: { t: 'ABSEN TRAINING', s: () => 'Selfie untuk mencatat kehadiranmu', r: () => V.staffCheckin(), roles: ['staff'] },
    staff_certificate: { t: 'SERTIFIKAT SABUK SAYA', s: () => 'Sertifikat sabuk crew', r: () => V.staffCertificate(), roles: ['store_trainer', 'staff'] },
  };
  // Alamat halaman dari tautan; tautan lama per kategori dibuka di halaman absensi gabungan
  const OLD_CAT = { attendance_mandatory: 'Mandatory', attendance_generic: 'Generic & External', attendance_technical: 'Outlet Technical' };
  // Tautan dari QR absen: /#absen/KODE. Kodenya dipakai setelah pengguna masuk.
  let scanned = null;
  const useScan = () => { const c = scanned; scanned = null; if (c) EU.useCode(c); };
  const fromHash = () => { const m = /^#absen\/([\w-]{3,40})$/i.exec(location.hash || ''); if (m) { scanned = m[1].toUpperCase(); return EU.state.role === 'staff' ? 'staff_checkin' : 'home'; } const h = (location.hash || '').slice(1).replace(/-/g, '_'); if (!OLD_CAT[h]) return h; EU.ui.attCat = OLD_CAT[h]; return 'attendance'; };
  const homeFor = (role) => (role === 'staff' ? 'staff_dashboard' : 'home');

  // ------------------------------------------------------------------ navigation
  const navBtn = (v, label, icon) => `<button onclick="EU.go('${v}')" class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left font-bold tracking-wide transition ${activeView === v ? 'nav-active' : 'hover:bg-white/10'}">${icon}<span>${label}</span></button>`;
  const sub = (v, label) => `<button onclick="EU.go('${v}')" class="w-full text-left px-3 py-1.5 rounded-lg text-[12px] transition ${activeView === v || (v === 'hour_trainer' && activeView === 'trainer_detail') ? 'subnav-active' : 'text-white/80 hover:text-white hover:bg-white/10'}">${label}</button>`;
  // grup menu bisa dibuka-tutup (accordion); status disimpan di browser, grup halaman aktif selalu terbuka
  let navOpen = {};
  try { navOpen = JSON.parse(localStorage.getItem('eu_nav_open') || '{}') || {}; } catch (e) {}
  const chev = '<svg class="bk-chev w-4 h-4 ml-auto shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/></svg>';
  const grp = (label, icon, items) => {
    const key = label.replace(/\W+/g, '_'), hasActive = items.includes('subnav-active');
    const open = typeof navOpen[key] === 'boolean' ? navOpen[key] : hasActive;
    return `<div class="pt-1 bk-grp ${open ? 'open' : ''}" data-grp="${key}"><button onclick="EU.toggleNavGroup('${key}')" aria-expanded="${open}" class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left font-bold tracking-wide text-white/95 transition hover:bg-white/10 ${hasActive && !open ? 'nav-active' : ''}">${icon}<span>${label}</span>${chev}</button>
      <div class="bk-grp-body"><div><div class="pl-9 space-y-0.5 pt-0.5 pb-1">${items}</div></div></div></div>`;
  };
  EU.toggleNavGroup = (key) => {
    const el = document.querySelector(`.bk-grp[data-grp="${key}"]`); if (!el) return;
    const open = !el.classList.contains('open');
    el.classList.toggle('open', open); el.querySelector('button').setAttribute('aria-expanded', open);
    el.querySelector('button').classList.toggle('nav-active', !open && !!el.querySelector('.subnav-active'));
    navOpen[key] = open; try { localStorage.setItem('eu_nav_open', JSON.stringify(navOpen)); } catch (e) {}
  };
  function renderSidebar() {
    const I = EU.icons, nav = EU.$('sidebar-nav'), role = EU.state.role;
    if (role === 'staff') { nav.innerHTML = navBtn('staff_dashboard', 'BERANDA SAYA', I.home) + navBtn('staff_schedule', 'JADWAL TRAINING', I.cal) + navBtn('staff_checkin', 'ABSEN TRAINING', EU.icons.cam) + navBtn('staff_quiz', 'POST-TEST', I.tna) + navBtn('staff_certificate', 'SERTIFIKAT SABUK', I.report) + navBtn('belts', 'SABUK CREW', I.users) + navBtn('my_rapot', 'RAPOT SAYA', I.report) + navBtn('struktur', 'STRUKTUR ORGANISASI', I.org); return; }
    if (role === 'none') { nav.innerHTML = ''; return; }
    if (role === 'store_trainer') { nav.innerHTML = navBtn('home', 'BERANDA', I.home) + navBtn('outlet_schedule', 'JADWAL TRAINING', I.cal) + navBtn('materi', 'MATERI TRAINING', I.book) + navBtn('outlet_crew', 'ABSENSI CREW', I.users) + navBtn('outlet_quiz', 'POST-TEST', I.tna) + navBtn('staff_certificate', 'SERTIFIKAT SABUK', I.report) + navBtn('belts', 'SABUK CREW', I.users) + navBtn('my_rapot', 'RAPOT SAYA', I.report) + navBtn('struktur', 'STRUKTUR ORGANISASI', I.org); return; }
    nav.innerHTML = navBtn('home', 'BERANDA', I.home) + navBtn('tna', 'USULAN TRAINING', I.tna)
      + grp('JADWAL TRAINING', I.cal, sub('plan_annual', 'Rencana Tahunan') + sub('plan_monthly', 'Kalender Training'))
      + grp('ABSENSI TRAINING', I.users, sub('attendance', 'Daftar Absensi') + sub('attendance_certification', 'Sertifikasi Sabuk'))
      + navBtn('materi', 'MATERI TRAINING', I.book)
      + grp('POST-TEST', I.tna, sub('quiz_results', 'Hasil Post-Test') + sub('quiz_bank', 'Bank Soal'))
      + grp('JAM TRAINING', I.clock, sub('hour_staff', 'Jam Training Crew') + sub('hour_trainer', 'Performa Trainer'))
      + navBtn('belts', 'SABUK CREW', I.users) + navBtn('rapot', 'RAPOT CREW', I.report) + navBtn('struktur', 'STRUKTUR ORGANISASI', I.org)
      + `<div class="pt-1">${navBtn('report', 'LAPORAN', I.report)}</div>`
      + `<div class="pt-2 mt-2 border-t border-white/15">${navBtn('master_editor', 'PENGATURAN', I.gear)}</div>`;
  }
  EU.go = (v, keep) => {
    activeView = v; if (!keep) EU.ui.attStatus = 'ALL'; // saringan status hanya terbawa dari kartu beranda
    try { history.replaceState(null, '', '#' + v.replace(/_/g, '-')); } catch (e) {}
    EU.toggleSidebar(false); EU.render();
    window.scrollTo(0, 0); // halaman baru selalu mulai dari atas
  };
  EU.toggleSidebar = (open) => { EU.$('sidebar').classList.toggle('-translate-x-full', !open); EU.$('mobile-backdrop').classList.toggle('hidden', !open); };

  // ------------------------------------------------------------------ hero halaman (blok warna brand + logogram)
  const HERO = {
    home: ['Beranda', 'blue'], tna: ['Usulan Training', 'orange'], plan_annual: ['Jadwal Training', 'orange'], plan_monthly: ['Jadwal Training', 'orange'],
    attendance: ['Absensi', 'blue'], attendance_certification: ['Absensi', 'yellow'],
    hour_staff: ['Jam Training', 'navy'], hour_trainer: ['Jam Training', 'navy'], trainer_detail: ['Performa Trainer', 'navy'], materi: ['Materi Training', 'orange'], materi_edit: ['Materi Training', 'orange'],
    report: ['Laporan', 'ink'], belts: ['Sabuk Crew', 'yellow'], rapot: ['Rapot Crew', 'blue'], struktur: ['Bagi Kopi', 'navy'], my_rapot: ['Rapot', 'blue'], outlet_schedule: ['Store Trainer', 'orange'], outlet_crew: ['Store Trainer', 'blue'], outlet_quiz: ['Store Trainer', 'navy'], quiz_bank: ['Post-Test', 'orange'], soal_materi: ['Post-Test', 'orange'], quiz_results: ['Post-Test', 'blue'], staff_quiz: ['Portal Crew', 'orange'], master_editor: ['Pengaturan', 'navy'], staff_dashboard: ['Portal Crew', 'blue'], staff_schedule: ['Portal Crew', 'orange'], staff_checkin: ['Portal Crew', 'blue'], staff_certificate: ['Portal Crew', 'yellow'],
  };
  const TONE = {
    blue: { bg: '#0076F9', to: '#0059BA', fg: '#FFFFFF', shape: 'rgba(0,45,110,.28)', dot: '#FFFFFF' },
    orange: { bg: '#F47920', to: '#D9661A', fg: '#FFFFFF', shape: 'rgba(120,58,12,.26)', dot: '#FFFFFF' },
    yellow: { bg: '#EFB918', to: '#E0A912', fg: '#191919', shape: 'rgba(107,80,0,.16)', dot: '#FFFFFF' },
    navy: { bg: '#003A8D', to: '#002D6E', fg: '#FFFFFF', shape: 'rgba(0,118,249,.30)', dot: '#FFFFFF' },
    ink: { bg: '#2A2B2D', to: '#191919', fg: '#FFFFFF', shape: 'rgba(255,255,255,.07)', dot: '#FFFFFF' },
  };
  const ACR = { Tna: 'TNA', Hr: 'HR', Hs: 'HS', Ahs: 'AHS', Csv: 'CSV', Pdf: 'PDF' };
  const pretty = (t) => t.toLowerCase().replace(/(^|[\s(&-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Tna|Hr|Hs|Ahs|Csv|Pdf)\b/g, (m) => ACR[m]);
  EU.hero = (key, def) => {
    const h = HERO[key]; if (!h) return '';
    const t = TONE[h[1]];
    try { EU.$('main-content').style.setProperty('--accent', h[1] === 'ink' ? '#191919' : t.bg); } catch (e) {}
    return `<section class="bk-hero relative overflow-hidden rounded-3xl mb-6 px-6 py-6 sm:px-9 sm:py-8" style="background:linear-gradient(115deg, ${t.bg} 0%, ${t.bg} 45%, ${t.to} 100%);color:${t.fg}">
      <div class="absolute inset-0 pointer-events-none" style="background-image:${EU.housePattern(t.dot, 0.07, 22)};background-size:${EU.housePatternSize(22)};-webkit-mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.35) 70%);mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.35) 70%)"></div>
      ${EU.house(t.shape, 'absolute pointer-events-none hidden md:block w-[92px] right-[calc(5%+168px)] -bottom-[14px]')}
      ${EU.house(t.shape, 'absolute pointer-events-none w-[130px] sm:w-[170px] right-[5%] -bottom-[28px]')}
      <div class="relative max-w-2xl">
        <div class="text-[10.5px] font-bold tracking-[.22em] uppercase" style="opacity:.9">${esc(h[0])}</div>
        <h1 class="mt-1.5 text-[26px] sm:text-[34px] font-bold leading-[1.05]">${esc(pretty(def.t))}</h1>
        <p class="mt-2 text-[14px] leading-snug" style="font-family:'Lora',Georgia,serif;opacity:.95">${esc(def.s())}</p>
      </div></section>`;
  };

  // ------------------------------------------------------------------ render
  let pending = null;
  EU.render = () => {
    destroyCharts();
    const role = EU.state.role, st = EU.state;
    const def = VIEWS[activeView];
    if (role !== 'none' && (!def || !def.roles.includes(role))) activeView = homeFor(role);
    renderSidebar();
    const mc = EU.$('main-content');
    const u = st.user;
    EU.$('profile-name').textContent = u.name; EU.$('profile-role').textContent = u.subtitle; EU.$('profile-avatar').textContent = u.initials;
    const pill = EU.$('mode-pill');
    pill.textContent = Store.offline ? 'OFFLINE' : 'ONLINE';
    pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold ' + (Store.offline ? 'bg-amber-100 text-amber-700' : 'hidden sm:inline-block bg-emerald-100 text-emerald-700');
    pill.title = Store.offline ? 'Menampilkan data terakhir. Perubahan tidak bisa disimpan.' : 'Tersambung ke server';
    EU.$('logout-btn').classList.toggle('hidden', !EU.authId);
    EU.$('pw-btn').classList.toggle('hidden', !EU.authId);
    if (role === 'none') { mc.innerHTML = ''; return; }
    const d = VIEWS[activeView];
    EU.$('topbar-title').textContent = d.t; EU.$('topbar-subtitle').textContent = d.s();
    const heroHtml = EU.hero(activeView, d);
    EU.$('topbar-title').parentElement.classList.toggle('hidden', !!heroHtml);
    try { mc.innerHTML = heroHtml + (EU.sampleBanner ? EU.sampleBanner() : '') + (['home', 'tna', 'plan_monthly', 'master_editor'].includes(activeView) ? EU.dupBanner() : '') + d.r(); if (d.i) d.i(); EU.hydrateFiles(mc); } catch (e) { console.error(e); mc.innerHTML = `<div class="p-6 bg-white rounded-2xl text-sm text-bkRed">Terjadi kesalahan render: ${esc(e.message)}</div>`; }
    EU.updateInboxBadge();
  };
  // Tombol absen muncul sendiri saat waktunya tiba, tanpa memuat ulang
  let absenSig = '';
  setInterval(() => {
    if (!EU.booted || !['staff', 'store_trainer'].includes(EU.state.role) || document.hidden) return;
    const sig = Store.all('sessions').filter((s) => s.status === 'Terjadwal').map((s) => s.id + EU.absenState(s)).join(); if (sig === absenSig) return;
    const first = !absenSig; absenSig = sig; if (!first && !EU.modalOpen()) EU.onStoreChange();
  }, 20000);
  // Re-render saat data berubah, kecuali pengguna sedang mengetik di kolom input halaman
  EU.onStoreChange = () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      if (!EU.booted) return;
      applyAccount(); if (EU.nsSync) EU.nsSync();
      if (activeView === 'materi_edit' || EU.$('presenter').childElementCount) { EU.updateInboxBadge(); return; }
      const a = document.activeElement;
      const typing = a && a.tagName === 'INPUT' && ['text', 'search', 'number', 'date'].includes(a.type) && !EU.modalOpen() && EU.$('main-content').contains(a);
      if (typing) { EU.updateInboxBadge(); return; }
      EU.render();
    }, 60);
  };

  // ------------------------------------------------------------------ akun & peran (ditentukan server)
  const ini = (n) => String(n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  function applyAccount() {
    const me = Store.me, st = EU.state; if (!me) return;
    const o = me.outletId && EU.outlet(me.outletId), s = EU.staffById(me.id), was = st.role;
    st.role = me.role; st.outletId = me.outletId || null; st.staffId = me.role === 'master_trainer' ? null : me.id;
    st.user = { name: me.name, initials: ini(me.name), subtitle: me.manager ? 'Pengelola' : me.role === 'master_trainer' ? 'Master Trainer • Pengelola & Developer' : me.role === 'store_trainer' ? 'Store Trainer — ' + (o ? o.name : '') : `${(s && s.workType) || 'Crew'} — ${o ? o.name : ''}` };
    if (me.role !== 'master_trainer') st.filters.area = o ? o.areaId : 'ALL'; else if (was !== me.role) st.filters.area = 'ALL';
    EU.authId = me.id;
  }
  EU.authId = null;
  EU.enter = async (me, areas, snap) => { // dipanggil setelah login atau saat aplikasi dibuka
    EU.ui.attCat = 'ALL'; EU.ui.hoursOutlet = 'ALL'; EU.ui.hoursQ = ''; EU.ui.draft = null;
    await Store.start(me, areas, snap); if (!Store.me) return;
    applyAccount(); const h = fromHash();
    activeView = VIEWS[h] && VIEWS[h].roles.includes(me.role) ? h : homeFor(me.role);
    EU.booted = true; EU.$('boot').classList.add('hidden'); EU.hideLogin(); EU.go(activeView); useScan();
  };
  EU.leave = async (msg) => {
    Store.stop(); EU.booted = false; EU.authId = null; EU.state.role = 'none'; EU.closeLive(); EU.closeShow(); EU.closeModal(); EU.toggleInbox(false); if (EU.$('presenter').childElementCount) EU.closePresenter();
    EU.$('main-content').innerHTML = ''; EU.$('sidebar-nav').innerHTML = ''; await Store.forget(); // hapus salinan data dari HP
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    EU.showLogin(); if (msg) EU.toast(msg, 'warning');
  };
  EU.logout = async () => { await Store.idle(); try { await EU.api('logout', {}); } catch (e) { if (e.offline) return EU.toast('Butuh internet untuk keluar.', 'warning'); } EU.leave(); };

  // ------------------------------------------------------------------ boot
  EU.booted = false;
  async function boot() {
    if (window.Chart) Chart.defaults.font.family = "'DM Sans', system-ui, sans-serif";
    Store.onChange = EU.onStoreChange;
    Store.onAccount = () => { applyAccount(); if (EU.booted) EU.render(); };
    Store.onWriteError = (e) => EU.toast(e.message, 'error');
    Store.onExpired = () => { if (Store.me) EU.leave('Sesi login berakhir. Silakan masuk lagi.'); };
    const snap = await Store.snapshot();
    try {
      const r = await EU.api('me'); await EU.enter(r.me, r.areas, snap);
    } catch (e) {
      if (e.status === 401) { await Store.forget(); EU.$('boot').classList.add('hidden'); return EU.showLogin(); }
      if (snap && snap.me) { Store.offline = true; return EU.enter(snap.me, snap.areas, snap); }
      EU.$('boot').innerHTML = `<div class="text-sm p-6 text-center">${esc(e.offline ? 'Tidak bisa terhubung ke server. Cek internet kamu.' : e.message)}<br><button onclick="location.reload()" class="mt-4 px-5 py-2 rounded-full bg-white text-bkBlue font-bold text-xs">Coba lagi</button></div>`;
    }
  }
  window.addEventListener('hashchange', () => { const h = fromHash(); if (EU.booted && scanned) { EU.go(h); useScan(); return; } if (EU.booted && VIEWS[h] && h !== activeView) { activeView = h; EU.render(); } });
  window.addEventListener('DOMContentLoaded', boot);
})();
