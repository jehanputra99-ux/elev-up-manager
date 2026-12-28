/* Elev-Up Manager — Ikuti Materi: layar crew mengikuti slide yang sedang dibawakan trainer */
(function () {
  const EU = window.EU, { esc, Store } = EU;
  let F = null; // layar yang sedang terbuka
  const LIMIT = 3 * 36e5; // dibiarkan terbuka terlalu lama: berhenti bertanya ke server

  EU.followShow = async (sid) => {
    EU.closeShow(); EU.closeModal();
    const el = document.createElement('div'); el.className = 'fixed inset-0 z-[80]'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Materi training'); document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const my = (F = { sid, el, n: -1, key: '', m: null, r: null, doc: null, gen: 0, t0: Date.now() });
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (F === my) my.lock = w; else w.release(); }, () => {}); } catch (e) {}
    draw(); loop(my);
  };
  EU.following = () => !!F;
  EU.closeShow = () => {
    if (!F) return; const f = F; F = null; f.gen++; if (f.lock) f.lock.release().catch(() => {});
    f.el.remove(); document.body.style.overflow = ''; if (EU.booted) { Store.kick(); EU.render(); }
  };
  const loop = async (f) => {
    const gen = ++f.gen, on = () => F === f && f.gen === gen;
    while (on() && !document.hidden) {
      if (Date.now() - f.t0 > LIMIT) { f.idle = true; return draw(); }
      try {
        const r = await EU.api(`show?sid=${encodeURIComponent(f.sid)}&n=${f.n}&have=${encodeURIComponent(f.key)}`); if (!on()) return;
        // ruang tunggu post-test sudah dibuka: langsung pindah ke sana
        if (r.quiz) { const sid = f.sid; EU.closeShow(); return EU.openLive(sid); }
        const same = f.r && !f.off && r.n === f.n && r.live === f.r.live; f.off = false; f.n = r.n; f.r = r;
        if (r.materi) { f.m = r.materi; f.key = r.key; f.doc = null; f.bad = false; if (f.m.type === 'pdf') openPdf(f); }
        if (!same) draw();
      } catch (e) {
        if (!on()) return;
        if (e.status === 401) { EU.closeShow(); return Store.kick(); }
        if (!e.offline && e.status < 500) { EU.closeShow(); return EU.toast(e.message, 'warning'); }
        f.off = true; draw(); await new Promise((r) => setTimeout(r, 4000));
      }
    }
  };
  // HP yang baru dibuka lagi dari kunci layar: sambungan lama sering sudah mati, jadi mulai yang baru
  document.addEventListener('visibilitychange', () => { if (F && !document.hidden && !F.idle) loop(F); });
  EU.showAgain = () => { if (F) { F.idle = false; F.t0 = Date.now(); draw(); loop(F); } };

  const openPdf = async (f) => {
    const m = f.m;
    try { const lib = await EU.loadPdfJs(), doc = await lib.getDocument({ url: await EU.fileUrl(m.pdfId, f.sid), isEvalSupported: false }).promise; if (F === f && f.m === m) { f.doc = doc; draw(); } }
    catch (e) { if (F === f && f.m === m) { f.bad = true; draw(); } }
  };
  const page = async (f) => {
    const c = f.el.querySelector('canvas'), box = f.el.querySelector('.pz-stage'), doc = f.doc; if (!c || !doc) return;
    try {
      const p = await doc.getPage(Math.min(doc.numPages, f.r.idx + 1)); if (!c.isConnected) return;
      const v = p.getViewport({ scale: 1 }), d = window.devicePixelRatio || 1, vp = p.getViewport({ scale: Math.max(0.3, Math.min((box.clientWidth - 24) / v.width, (box.clientHeight - 24) / v.height) * d) });
      c.width = vp.width; c.height = vp.height; c.style.width = vp.width / d + 'px'; await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    } catch (e) { if (c.isConnected) { f.bad = true; draw(); } }
  };
  const center = (h, p, btn = '') => `<div class="pz-center"><h2>${h}</h2><p style="opacity:.9;margin:0 0 18px">${p}</p>${btn}</div>`;
  const quiz = '<button type="button" class="pz-btn big go" onclick="EU.showToQuiz()">Masuk Post-Test</button>';
  EU.showToQuiz = () => { const sid = F && F.sid; EU.closeShow(); if (sid) EU.openLive(sid); };
  const body = (f) => {
    const r = f.r, m = f.m;
    if (f.idle) return center('Layar berhenti mengikuti', 'Layar ini sudah terbuka terlalu lama.', '<button type="button" class="pz-btn big go" onclick="EU.showAgain()">Ikuti lagi</button>');
    if (!r) return center('Menyambungkan…', 'Tunggu sebentar.');
    if (!r.live) return r.shown ? center('Materi selesai', r.test ? 'Berikutnya post-test. Kamu masuk otomatis saat trainer membukanya.' : 'Terima kasih sudah mengikuti.', r.test ? quiz : '')
      : center('Kamu sudah tercatat hadir!', 'Materi muncul di sini otomatis saat trainer memulainya. Biarkan layar ini terbuka.');
    if (m.type === 'slide') { const s = m.slides[Math.min(m.slides.length - 1, r.idx)]; return s ? EU.slideBody(m, s) : center(esc(m.title), 'Slide ini kosong.'); }
    if (m.type === 'pdf') return f.bad ? center('PDF tidak bisa ditampilkan', 'Lihat layar trainer dulu, ya.') : f.doc ? '<div style="display:flex;justify-content:center"><canvas></canvas></div>' : center('Memuat materi…', 'PDF besar butuh waktu sebentar.');
    const u = /^https:\/\//.test(m.linkUrl) ? m.linkUrl : '';
    return center(esc(m.title), 'Materi ini dari luar aplikasi, jadi halamannya tidak ikut berpindah. Lihat layar trainer, atau buka sendiri.', u ? `<a href="${esc(u)}" target="_blank" rel="noopener">Buka materi</a>` : '');
  };
  function draw() {
    const f = F; if (!f) return; const r = f.r, on = r && r.live && !f.idle, total = on && f.m.type === 'slide' ? f.m.slides.length : on && f.doc ? f.doc.numPages : 0;
    f.el.innerHTML = `<div class="pz pz-crew"><div class="pz-bar"><div class="t">${esc(on ? f.m.title : (r && r.title) || 'Materi Training')}</div><div class="r">${total ? `<span>${Math.min(total, r.idx + 1)} / ${total}</span>` : ''}<button type="button" class="pz-btn" onclick="EU.closeShow()">Tutup</button></div></div>
      ${f.off ? '<div class="pz-off" role="alert">Koneksi terputus, mencoba lagi…</div>' : ''}<div class="pz-stage${on && f.m.type === 'slide' && EU.hasArt(f.m.slides[Math.min(total - 1, r.idx)]) ? ' art' : ''}"><div class="pz-inner" aria-live="polite">${body(f)}</div></div>${on ? '<div class="pz-foot"><span style="margin:auto;font-size:12px;opacity:.85">Mengikuti layar trainer</span></div>' : ''}</div>`;
    EU.hydrateFiles(f.el, f.sid); EU.fitArt(f.el); if (on && f.m.type === 'pdf') page(f);
  }
  window.addEventListener('resize', () => { if (F) EU.fitArt(F.el); if (F && F.doc && F.r && F.r.live) page(F); });
})();
