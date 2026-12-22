/* Elev-Up Manager — QR absen peserta, pemindai kamera, dan foto absensi trainer (activity report) */
(function () {
  const EU = window.EU, { esc, Store } = EU;
  const isMaster = () => EU.state.role === 'master_trainer', MAX = 3;
  const canPhoto = (s) => s.date <= EU.today() && (isMaster() || (EU.state.role === 'store_trainer' && s.outletId === EU.state.outletId && ['Terjadwal', 'Ditolak'].includes(s.status)));
  const link = (code) => `${location.origin}/#absen/${code}`;

  // ---- unduh gambar dari canvas (QR & grafik)
  EU.downloadCanvas = (src, name, title) => {
    const pad = 24, top = title ? 56 : pad, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = src.width + pad * 2; c.height = src.height + top + pad; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (title) { x.fillStyle = '#191919'; x.font = "700 20px 'DM Sans', sans-serif"; x.textAlign = 'center'; x.fillText(title, c.width / 2, 36, c.width - pad * 2); }
    x.drawImage(src, pad, top);
    c.toBlob((b) => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }, 'image/png');
  };

  // ---- QR untuk peserta
  const drawQR = (cv, text) => {
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), m = 4, k = Math.floor(720 / (n + m * 2)), x = cv.getContext('2d'); cv.width = cv.height = (n + m * 2) * k;
    x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#191919';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * k, (r + m) * k, k, k);
  };
  EU.drawQR = (cv, code) => drawQR(cv, link(code));
  const live = (s) => { const k = EU.sessionStats(s); return `<span class="text-2xl font-extrabold text-bkBlue">${k.attended}/${k.expected}</span><span class="text-xs text-slate-500">hadir • ${k.scored} sudah post-test</span>`; };
  EU.downloadQR = (id) => { const s = Store.get('sessions', id); if (s) EU.downloadCanvas(EU.$('qr-cv'), `QR ${s.code}.png`, `${s.title} — ${s.code}`); };
  EU.openQR = async (id) => {
    const s = Store.get('sessions', id); if (!s) return;
    try { await EU.loadLib('qrcode'); } catch (e) { return EU.toast(e.message, 'error'); }
    const t = EU.today();
    EU.openModal('QR Absen — ' + s.title, `<div class="text-center">
      ${s.date === t ? '' : `<div class="text-xs bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-xl mb-3">QR ini hanya bisa dipakai di hari sesi: <strong>${EU.fmtDate(s.date)}</strong>.</div>`}
      <canvas id="qr-cv" role="img" aria-label="QR absen" class="mx-auto w-full max-w-[300px] h-auto rounded-xl border border-slate-200"></canvas>
      <div class="text-[11px] text-slate-500 mt-3">Kode unik</div><div class="text-2xl sm:text-3xl font-extrabold font-mono tracking-wider">${esc(s.code)}</div>
      <div id="qr-live" class="mt-3 flex items-baseline justify-center gap-2">${live(s)}</div>
      <p class="text-xs text-slate-500 mt-3">Crew: buka <strong>Absen Training</strong>, lalu scan QR atau ketik kodenya, kemudian selfie. Crew tercatat hadir setelah selfie terkirim.</p></div>`,
      EU.btn('Unduh QR', `EU.downloadQR('${esc(s.id)}')`, 'bg-slate-200 hover:bg-slate-300') + EU.btn('Tutup', 'EU.closeModal()'));
    const cv = EU.$('qr-cv'); EU.drawQR(cv, s.code);
    // jumlah hadir ikut bergerak selama QR ditampilkan
    const tick = setInterval(() => { if (!cv.isConnected || !EU.modalOpen()) return clearInterval(tick); if (document.hidden) return; Store.kick().then(() => { const el = EU.$('qr-live'), n = Store.get('sessions', id); if (el && cv.isConnected && n) el.innerHTML = live(n); }); }, 8000);
  };

  // ---- pemindai kamera
  EU.useCode = (code) => {
    if (EU.state.role === 'staff') return EU.checkinCode(code);
    const s = Store.all('sessions').find((x) => x.code === code); if (s) EU.openSession(s.id); else EU.toast('Sesi dengan kode ini tidak ditemukan.', 'warning');
  };
  const codeOf = (text) => { const m = /#absen\/([\w-]{3,40})/i.exec(text) || /^\s*(BK-[\w-]{3,37})\s*$/i.exec(text); return m && m[1].toUpperCase(); };
  EU.openScanner = async () => {
    EU.openModal('Scan QR Absen', `<div class="relative mx-auto w-full max-w-[360px] aspect-square rounded-2xl overflow-hidden bg-bkBlack"><video id="sc-v" playsinline muted class="w-full h-full object-cover"></video><div class="absolute inset-10 border-4 border-white/80 rounded-2xl pointer-events-none"></div></div>
      <p id="sc-msg" role="status" class="text-xs text-slate-600 text-center mt-3">Menyiapkan kamera…</p>`, EU.btnCancel);
    const v = EU.$('sc-v'), say = (m) => { if (v.isConnected) EU.$('sc-msg').textContent = m; }, open = () => v.isConnected && EU.modalOpen();
    let stream;
    const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); };
    try {
      if (!navigator.mediaDevices) throw new Error('tidak ada kamera');
      [stream] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then((x) => (stream = x)), EU.loadLib('jsqr')]);
      if (!open()) return stop();
      v.srcObject = stream; await v.play();
    } catch (e) { stop(); return say('Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau tutup jendela ini lalu ketik kode uniknya.'); }
    say('Arahkan kamera ke QR yang ditampilkan trainer.');
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const look = () => {
      if (!open()) return stop();
      if (v.videoWidth) {
        const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); x.drawImage(v, 0, 0, c.width, c.height);
        const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
        if (r && r.data) { const code = codeOf(r.data); if (code) { stop(); EU.closeModal(); return EU.useCode(code); } say('QR ini bukan QR absen Elev-Up.'); }
      }
      setTimeout(look, 180);
    };
    look();
  };

  // ---- selfie crew: selesai (true) hanya kalau server sudah menerima fotonya
  EU.takeSelfie = (title, send) => new Promise((done) => {
    EU.openModal('Selfie Absen', `<p class="text-xs text-slate-600 text-center mb-3"><strong>${esc(title)}</strong><br>Pastikan wajahmu kelihatan jelas.</p>
      <div class="relative mx-auto w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden bg-bkBlack"><video id="sf-v" playsinline muted class="w-full h-full object-cover" style="transform:scaleX(-1)"></video><img id="sf-img" alt="Hasil selfie" class="absolute inset-0 w-full h-full object-cover hidden"></div>
      <p id="sf-msg" role="status" class="text-xs text-slate-600 text-center mt-3">Menyiapkan kamera…</p><p class="text-[11px] text-slate-500 text-center mt-1">Selfie hanya bisa dilihat Store Trainer outletmu dan Master Trainer.</p>
      <input id="sf-file" type="file" accept="image/*" capture="user" class="sr-only" tabindex="-1" aria-hidden="true">`, '<div id="sf-act" class="w-full flex gap-2 justify-center"></div>');
    const v = EU.$('sf-v'), img = EU.$('sf-img'), file = EU.$('sf-file'), act = EU.$('sf-act'), msg = EU.$('sf-msg'); let stream, data, url, over = false, busy = false;
    const alive = () => v.isConnected && EU.modalOpen(), stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
    const end = (ok) => { if (over) return; over = true; clearInterval(watch); stop(); if (url) URL.revokeObjectURL(url); if (ok && alive()) EU.closeModal(); done(ok); };
    const watch = setInterval(() => { if (!alive() && !busy) end(false); }, 300); // jendela ditutup: kamera langsung mati
    const btns = (list) => { act.replaceChildren(...list.map(([t, fn, main]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = `px-5 py-3 rounded-xl text-sm font-bold ${main ? 'bg-bkOrange text-white' : 'bg-slate-200'}`; b.onclick = fn; return b; })); };
    const show = async (blob) => {
      try { data = await EU.shrinkPhoto(blob, 560, 45000); } catch (e) { return EU.toast(e.message, 'error'); }
      if (!alive()) return; stop(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); img.src = url; img.classList.remove('hidden'); msg.textContent = 'Sudah pas? Kirim untuk mencatat kehadiranmu.'; btns([['Ulangi', start], ['Kirim & Absen', submit, true]]);
    };
    const snap = () => { const n = Math.min(v.videoWidth, v.videoHeight); if (!n) return; const c = document.createElement('canvas'); c.width = c.height = Math.min(n, 720); c.getContext('2d').drawImage(v, (v.videoWidth - n) / 2, (v.videoHeight - n) / 2, n, n, 0, 0, c.width, c.height); c.toBlob((b) => b && show(b), 'image/jpeg', 0.9); };
    const submit = async () => {
      if (busy) return; busy = true; msg.textContent = 'Mengirim…'; act.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { await send(data); busy = false; end(true); }
      catch (e) { busy = false; if (!alive()) { EU.toast(e.message, 'error'); return end(false); } msg.textContent = e.offline ? 'Belum terkirim karena internet putus. Tekan Kirim lagi.' : e.message; btns([['Ulangi', start], ['Kirim & Absen', submit, true]]); }
    };
    const start = async () => {
      stop(); img.classList.add('hidden'); msg.textContent = 'Menyiapkan kamera…'; btns([]);
      try {
        if (!navigator.mediaDevices) throw new Error('tidak ada kamera');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); if (!alive()) return s.getTracks().forEach((t) => t.stop());
        stream = s; v.srcObject = s; await v.play(); msg.textContent = 'Lihat ke kamera, lalu ambil foto.'; btns([['Ambil Selfie', snap, true]]);
      } catch (e) { stop(); if (!alive()) return; msg.textContent = 'Kamera tidak bisa dibuka di sini. Izinkan akses kamera, atau pakai kamera HP.'; btns([['Coba lagi', start], ['Pakai Kamera HP', () => file.click(), true]]); }
    };
    file.onchange = () => { if (file.files[0]) show(file.files[0]); file.value = ''; }; start();
  });
  // Selfie diperbesar di atas jendela sesi, supaya presensi yang sedang diisi tidak hilang
  EU.zoomSelfie = (attId) => {
    const a = Store.get('att', attId); if (!a || !a.photoId) return;
    const d = document.createElement('div'); d.className = 'fixed inset-0 z-[70] bg-black/80 flex flex-col items-center justify-center gap-3 p-4'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Selfie absen');
    d.innerHTML = `<img data-file="${esc(a.photoId)}" alt="Selfie absen" class="max-w-full max-h-[75vh] rounded-2xl bg-slate-100"><div class="text-white text-sm font-bold text-center">${esc((EU.staffById(a.staffId) || {}).name || a.staffId)}<div class="text-xs font-normal">${a.checkIn ? `Absen ${EU.fmtDate(a.checkIn)} ${EU.fmtTime(a.checkIn)}` : ''}</div></div><button type="button" class="px-5 py-2.5 rounded-xl bg-white text-bkBlack text-xs font-bold">Tutup</button>`;
    const off = () => { d.remove(); document.removeEventListener('keydown', key); }, key = (e) => { if (e.key === 'Escape') off(); };
    d.onclick = off; document.addEventListener('keydown', key); document.body.appendChild(d); EU.hydrateFiles(d); d.querySelector('button').focus();
  };

  // ---- foto absensi trainer
  const pick = (id, camera, label, cls) => `<label class="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-2 focus-within:ring-2 focus-within:ring-bkBlue ${cls}">${camera ? EU.icons.cam : ''}${label}<input type="file" accept="image/*" ${camera ? 'capture="environment"' : ''} class="sr-only" onchange="EU.addPhoto('${esc(id)}', this.files[0]); this.value=''"></label>`;
  const photoHtml = (s) => {
    const ph = s.photos || [], can = canPhoto(s);
    return `<div class="flex flex-wrap items-center justify-between gap-2"><div><div class="text-xs font-bold">Absensi Trainer (Foto)</div><div class="text-[11px] text-slate-500">Bukti sesi benar-benar berjalan. ${ph.length}/${MAX} foto.</div></div>
      ${can && ph.length < MAX ? `<div class="flex flex-wrap gap-2">${pick(s.id, true, 'Ambil Foto', 'bg-bkOrange text-white hover:opacity-90')}${pick(s.id, false, 'Upload', 'bg-white border border-slate-300 hover:bg-slate-50')}</div>` : ''}</div>
      ${ph.length ? `<div class="flex flex-wrap gap-3 mt-3">${ph.map((p) => `<div class="w-28"><button type="button" onclick="EU.openPhotos('${esc(s.id)}')" class="block w-28 h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"><img data-file="${esc(p.id)}" alt="Foto absensi trainer" class="w-full h-full object-cover"></button>
        <div class="text-[10px] text-slate-500 mt-1">${esc(p.by)}<br>${EU.fmtDate(p.at)} ${EU.fmtTime(p.at)}</div>${can ? `<button type="button" onclick="EU.removePhoto('${esc(s.id)}','${esc(p.id)}')" class="text-[11px] font-semibold text-bkRed hover:underline">Hapus</button>` : ''}</div>`).join('')}</div>`
        : `<p class="text-[11px] text-slate-500 mt-2">${s.date > EU.today() ? 'Foto bisa diambil di hari sesi.' : 'Belum ada foto.'}</p>`}`;
  };
  // Blok alat di detail sesi: QR peserta + foto trainer
  EU.sessionTools = (s) => `${s.status === 'Terjadwal' ? `<button type="button" onclick="EU.openQR('${esc(s.id)}')" class="w-full sm:w-auto mb-3 px-4 py-2.5 rounded-xl bg-bkBlue hover:bg-bkBlueDark text-white text-xs font-bold inline-flex items-center justify-center gap-2">${EU.icons.qr}Tampilkan QR Absen</button>` : ''} ${EU.liveButtons(s, 'w-full sm:w-auto mb-3 px-4 py-2.5 rounded-xl text-xs font-bold')}
    <div id="ph-box" data-sid="${esc(s.id)}" class="p-3 rounded-xl border border-slate-200 mb-3">${photoHtml(s)}</div>`;
  // Hanya kotak fotonya yang digambar ulang, supaya presensi yang sedang diisi di jendela yang sama tidak hilang
  const refresh = (sid) => { const b = EU.$('ph-box'), s = Store.get('sessions', sid); if (b && b.dataset.sid === sid && s) { b.innerHTML = photoHtml(s); EU.hydrateFiles(b); } };
  let busy = false;
  const run = async (sid, fn, done) => {
    if (busy) return EU.toast('Tunggu sebentar, foto sebelumnya masih dikirim.', 'info'); busy = true;
    try { await fn(); await Store.kick(); EU.toast(done); refresh(sid); if (!EU.modalOpen()) EU.render(); } catch (e) { EU.toast(e.message, 'error'); } finally { busy = false; }
  };
  EU.addPhoto = (sid, file) => file && run(sid, async () => { EU.toast('Mengirim foto…', 'info'); const data = await EU.shrinkPhoto(file); await Store.idle(); await EU.api('photo', { sid, data }); }, 'Foto absensi trainer tersimpan.');
  EU.removePhoto = (sid, id) => confirm('Hapus foto ini?') && run(sid, async () => { await Store.idle(); await EU.api('photo-remove', { sid, id }); }, 'Foto dihapus.');
  EU.openPhotos = (sid) => {
    const s = Store.get('sessions', sid); if (!s) return;
    const back = EU.$('ph-box') && EU.modalOpen();
    EU.openModal('Dokumentasi — ' + s.title, `<div class="text-xs text-slate-500 mb-3">${EU.fmtDate(s.date)} • ${esc(EU.outletName(s.outletId))} • ${esc(s.trainerName)}</div>
      <div class="space-y-4">${(s.photos || []).map((p) => `<figure><img data-file="${esc(p.id)}" alt="Dokumentasi training" class="w-full max-h-[70vh] object-contain rounded-xl bg-slate-100"><figcaption class="text-[11px] text-slate-500 mt-1">Dikirim ${esc(p.by)} • ${EU.fmtDate(p.at)} ${EU.fmtTime(p.at)}</figcaption></figure>`).join('') || '<p class="text-xs text-slate-500">Belum ada foto.</p>'}</div>`,
      back ? EU.btn('Kembali ke sesi', `EU.openSession('${esc(sid)}')`) : EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300'), true);
    EU.hydrateFiles(EU.$('modal-body'));
  };

  // ---- kartu "Training Hari Ini" di beranda Store Trainer
  EU.todayCard = () => {
    if (EU.state.role !== 'store_trainer') return '';
    const list = EU.sessions({ ignoreFilters: true }).filter((s) => s.date === EU.today() && s.status === 'Terjadwal'); if (!list.length) return '';
    return `<section class="bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 mb-5"><h2 class="text-sm font-bold mb-3">Training Hari Ini</h2><div class="space-y-3">${list.map((s) => { const k = EU.sessionStats(s), n = (s.photos || []).length; return `<div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200">
      <div class="min-w-0"><div class="text-sm font-bold">${esc(s.title)}</div><div class="text-[11px] text-slate-500">${esc(s.batch)} • ${s.durationHours} jam • hadir ${k.attended}/${k.expected} • ${n ? n + ' foto trainer' : 'belum ada foto trainer'}</div></div>
      <div class="flex flex-wrap gap-2"><button type="button" onclick="EU.openQR('${esc(s.id)}')" class="px-4 py-2 rounded-lg bg-bkBlue text-white text-xs font-semibold inline-flex items-center gap-2">${EU.icons.qr}QR Absen</button>${EU.liveButtons(s, 'px-4 py-2 rounded-lg text-xs font-semibold')}${n < MAX ? pick(s.id, true, 'Foto Trainer', 'bg-bkOrange text-white hover:opacity-90') : ''}
        <button type="button" onclick="EU.openSession('${esc(s.id)}')" class="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-xs font-semibold">Detail</button></div></div>`; }).join('')}</div></section>`;
  };
})();
