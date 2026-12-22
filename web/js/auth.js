/* Elev-Up Manager — layar masuk, aktivasi akun, setup Master Trainer, ganti password */
(function () {
  const EU = window.EU, { esc } = EU;
  // Password diolah berat di HP ini; yang dikirim ke server hanya hasilnya. ID ikut dicampur supaya hasil tiap akun berbeda.
  const derive = async (id, pw) => {
    if (!(window.crypto && crypto.subtle)) throw new Error('Browser ini terlalu lama atau alamatnya bukan https.');
    const te = new TextEncoder(), k = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('elev-up:' + id.trim().toUpperCase()), iterations: 300000 }, k, 256);
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  };
  const checkNew = (id, a, b) => {
    if (a.length < 8) return 'Password minimal 8 karakter.';
    if (a.toLowerCase().includes(id.trim().toLowerCase()) || /^(.)\1+$/.test(a) || ['12345678', '123456789', 'password', 'bagikopi', 'bagikopi2026', 'qwerty123'].includes(a.toLowerCase())) return 'Password terlalu mudah ditebak.';
    return a === b ? '' : 'Ulangi password tidak sama.';
  };

  const inp = 'w-full h-11 px-3.5 border border-[#D3D5D7] rounded-[10px] bg-white text-base text-[#191919] placeholder-[#A5A8AB] focus:border-[#0076F9] focus:outline-none focus:ring-4 focus:ring-[#0076F9]/15 transition';
  const field = (id, label, attrs) => `<div><label for="${id}" class="text-[12px] font-bold block mb-1.5 text-[#191919]">${label}</label><input id="${id}" class="${inp}" ${attrs}></div>`;
  const NEW = field('lg-n1', 'Password baru (min. 8 karakter)', 'type="password" autocomplete="new-password"') + field('lg-n2', 'Ulangi password baru', 'type="password" autocomplete="new-password"');
  const idField = (ph) => field('lg-id', 'ID', `name="username" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="${ph}"`);
  const MODES = {
    login: { t: 'Masuk', s: 'Gunakan ID dan password kamu.', b: 'Masuk', f: () => idField('BK-0001') + field('lg-pw', 'Password', 'name="password" type="password" autocomplete="current-password"'),
      foot: () => `<button type="button" onclick="EU.showLogin('activate')" class="w-full h-11 rounded-[10px] border border-[#D3D5D7] text-[13.5px] font-bold text-[#0059BA] hover:bg-blue-50">Baru pertama kali? Aktifkan akun</button><p class="text-center text-[12px] text-[#5B5E62]">Lupa password? Minta kode aktivasi baru ke Master Trainer.</p>` },
    activate: { t: 'Aktifkan akun', s: 'Masukkan kode dari Master Trainer, lalu buat password sendiri.', b: 'Aktifkan & masuk', f: () => idField('BK-0001') + field('lg-code', 'Kode aktivasi', 'autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX"') + NEW,
      foot: () => `<button type="button" onclick="EU.showLogin()" class="w-full text-[12.5px] font-bold text-[#5B5E62]">Kembali ke halaman masuk</button>` },
    setup: { t: 'Siapkan Master Trainer', s: 'Isi kode SETUP_KEY yang kamu pasang di Cloudflare.', b: 'Buat akun Master Trainer', f: () => field('lg-code', 'Kode setup (SETUP_KEY)', 'type="password" autocomplete="off"') + idField('MT-01') + field('lg-name', 'Nama kamu', 'autocomplete="name"') + NEW, foot: () => '' },
  };
  EU.showLogin = async (mode) => {
    const el = EU.$('login'); EU.$('boot').classList.add('hidden');
    let warn = '';
    if (!mode) {
      mode = 'login';
      try { const s = await EU.api('status'); if (s.needSetup || location.search === '?setup') { mode = 'setup'; if (!s.setupReady) warn = 'SETUP_KEY belum dipasang di Cloudflare. Lihat langkah 3 di PANDUAN.md.'; } } catch (e) { warn = e.message; }
      if (EU.Store.me) return;
    }
    const m = MODES[mode], keep = EU.val('lg-id');
    const dots = `background-image:${EU.housePattern('#FFFFFF', 0.11, 24)};background-size:${EU.housePatternSize(24)};-webkit-mask-image:radial-gradient(ellipse 62% 58% at 50% 50%,transparent 38%,#000 100%);mask-image:radial-gradient(ellipse 62% 58% at 50% 50%,transparent 38%,#000 100%)`;
    el.classList.remove('hidden'); el.style.background = '#0076F9';
    el.innerHTML = `<div class="relative min-h-full flex items-center justify-center px-5 py-10">
      <div class="pointer-events-none absolute inset-0" style="${dots}"></div>
      <div class="relative w-full max-w-[400px]">
        <div class="text-center mb-7"><div class="flex justify-center">${EU.logo('h', '#FFFFFF', 40)}</div><div class="mt-2.5 text-[14px] text-white/90 font-serif">Elev-Up Manager</div></div>
        <form id="lg-form" class="bg-white rounded-2xl p-7 shadow-2xl">
          <h1 class="text-[22px] font-bold text-[#191919] leading-tight">${m.t}</h1><p class="mt-1 text-[13px] text-[#5B5E62]">${m.s}</p>
          <div class="mt-6 space-y-4">${m.f()}
            <label class="flex items-center gap-2 text-[12.5px] text-[#5B5E62]"><input id="lg-show" type="checkbox"> Tampilkan password</label>
            <div id="lg-err" class="empty:hidden rounded-lg bg-[#FAE2DE] px-3 py-2 text-[12.5px] font-semibold text-[#A82A1B]" role="alert">${esc(warn)}</div>
            <button id="lg-btn" type="submit" class="w-full h-11 rounded-[10px] bg-[#0076F9] text-white text-[14.5px] font-bold hover:bg-[#0059BA] disabled:opacity-60 transition">${m.b}</button>${m.foot()}</div></form>
        <div class="mt-5 text-center"><button type="button" data-install class="hidden text-[12.5px] font-bold text-white underline">Pasang aplikasi di HP ini</button></div>
        <div class="mt-6 text-center text-[11px] text-white/70">© ${new Date().getFullYear()} PT Bagi Kopi Indonesia</div></div></div>`;
    if (keep) EU.$('lg-id').value = keep;
    if (EU.installUI) EU.installUI();
    const pws = [...el.querySelectorAll('input[type=password]')];
    EU.$('lg-show').onchange = (e) => pws.forEach((p) => { p.type = e.target.checked ? 'text' : 'password'; });
    EU.$('lg-form').onsubmit = async (e) => {
      e.preventDefault();
      const btn = EU.$('lg-btn'), err = EU.$('lg-err'), v = (i) => (EU.$(i) ? EU.$(i).value : ''), id = v('lg-id').trim();
      err.textContent = '';
      const bad = !id ? 'ID wajib diisi.' : mode === 'login' ? '' : checkNew(id, v('lg-n1'), v('lg-n2')); if (bad) { err.textContent = bad; return; }
      btn.disabled = true; btn.textContent = 'Memeriksa…';
      try {
        const key = await derive(id, mode === 'login' ? v('lg-pw') : v('lg-n1'));
        const r = await EU.api(mode, { id, key, code: v('lg-code'), name: v('lg-name') });
        if (location.search) history.replaceState(null, '', '/');
        await EU.enter(r.me, r.areas, null);
      } catch (x) { err.textContent = x.message; if (mode === 'login') EU.$('lg-pw').value = ''; btn.disabled = false; btn.textContent = m.b; }
    };
  };
  EU.hideLogin = () => { EU.$('login').classList.add('hidden'); EU.$('login').innerHTML = ''; };

  EU.openChangePw = () => EU.openModal('Ganti Password', `<div class="space-y-3 text-xs">${[['cp-old', 'Password lama', 'current-password'], ['cp-new', 'Password baru (min. 8 karakter)', 'new-password'], ['cp-new2', 'Ulangi password baru', 'new-password']].map(([i, l, a]) => EU.field(l, `<input id="${i}" type="password" autocomplete="${a}" class="${EU.inputCls}">`)).join('')}
    <p class="text-slate-500">Perangkat lain yang sedang masuk dengan akun ini akan otomatis keluar.</p><div id="cp-err" class="text-bkRed font-semibold" role="alert"></div></div>`, EU.btnCancel + EU.btn('Simpan', 'EU.doChangePw()'));
  EU.doChangePw = async () => {
    const id = EU.authId, a = EU.$('cp-new').value, bad = checkNew(id, a, EU.$('cp-new2').value); if (bad) { EU.$('cp-err').textContent = bad; return; }
    try { await EU.api('password', { old: await derive(id, EU.$('cp-old').value), key: await derive(id, a) }); EU.closeModal(); EU.toast('Password diganti.'); }
    catch (e) { const x = EU.$('cp-err'); if (x) x.textContent = e.message; }
  };
})();
