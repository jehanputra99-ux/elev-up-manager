/* Elev-Up Manager — selfie crew dan foto absensi trainer (activity report) */
(function () {
  const EU = window.EU, { esc, Store } = EU;
  const isMaster = () => EU.state.role === 'master_trainer', MAX = 3;
  const canPhoto = (s) => s.date <= EU.today() && (isMaster() || (EU.state.role === 'store_trainer' && s.outletId === EU.state.outletId && s.status !== 'Terverifikasi'));

  // ---- unduh gambar dari canvas (grafik)
  EU.downloadCanvas = (src, name, title) => {
    const pad = 24, top = title ? 56 : pad, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = src.width + pad * 2; c.height = src.height + top + pad; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (title) { x.fillStyle = '#191919'; x.font = "700 20px 'DM Sans', sans-serif"; x.textAlign = 'center'; x.fillText(title, c.width / 2, 36, c.width - pad * 2); }
    x.drawImage(src, pad, top);
    c.toBlob((b) => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }, 'image/png');
  };

  // ---- tautan dari QR lama yang mungkin masih tercetak
  EU.useCode = (code) => {
    if (EU.state.role === 'staff') return EU.checkinCode(code);
    const s = Store.all('sessions').find((x) => x.code === code); if (s) EU.openSession(s.id); else EU.toast('Sesi dengan kode ini tidak ditemukan.', 'warning');
  };

  // ---- kamera di dalam aplikasi: selesai (true) hanya kalau server sudah menerima fotonya
  const camera = (o, send) => new Promise((done) => {
    EU.openModal(o.head, `<p class="text-xs text-slate-600 text-center mb-3"><strong>${esc(o.title)}</strong><br>${o.hint}</p>
      <div class="relative mx-auto w-full ${o.square ? 'max-w-[320px]' : 'max-w-[420px]'} aspect-square rounded-2xl overflow-hidden bg-bkBlack"><video id="sf-v" playsinline muted class="w-full h-full ${o.square ? 'object-cover' : 'object-contain'}"></video><img id="sf-img" alt="${o.alt}" class="hidden absolute inset-0 w-full h-full ${o.square ? 'object-cover' : 'object-contain bg-bkBlack'}"></div>
      <p id="sf-msg" role="status" class="text-xs text-slate-600 text-center mt-3">Menyiapkan kamera…</p><p class="text-[11px] text-slate-500 text-center mt-1">${o.foot}</p>
      ${o.file ? '<input id="sf-file" type="file" accept="image/*" capture="user" class="sr-only" tabindex="-1" aria-hidden="true">' : ''}`, '<div id="sf-act" class="w-full flex flex-wrap gap-2 justify-center"></div>');
    const v = EU.$('sf-v'), img = EU.$('sf-img'), file = EU.$('sf-file'), act = EU.$('sf-act'), msg = EU.$('sf-msg'); let stream, data, url, over = false, busy = false, facing = o.facing;
    const alive = () => v.isConnected && EU.modalOpen(), stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };
    const end = (ok) => { if (over) return; over = true; clearInterval(watch); stop(); if (url) URL.revokeObjectURL(url); if (ok && alive()) EU.closeModal(); done(ok); };
    const watch = setInterval(() => { if (!alive() && !busy) end(false); }, 300); // jendela ditutup: kamera langsung mati
    const btns = (list) => { act.replaceChildren(...list.map(([t, fn, main]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = `px-5 py-3 rounded-xl text-sm font-bold ${main ? 'bg-bkOrange text-white' : 'bg-slate-200'}`; b.onclick = fn; return b; })); };
    const show = async (blob) => {
      try { data = await EU.shrinkPhoto(blob, ...o.size); } catch (e) { return EU.toast(e.message, 'error'); }
      if (!alive()) return; stop(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); img.src = url; img.classList.remove('hidden'); msg.textContent = o.sure; btns([['Ulangi', start], [o.send, submit, true]]);
    };
    const snap = () => {
      const w = v.videoWidth, h = v.videoHeight, n = Math.min(w, h); if (!n) return; const c = document.createElement('canvas'), x = c.getContext('2d');
      if (o.square) { c.width = c.height = Math.min(n, 720); x.drawImage(v, (w - n) / 2, (h - n) / 2, n, n, 0, 0, c.width, c.height); } else { c.width = w; c.height = h; x.drawImage(v, 0, 0); }
      c.toBlob((b) => b && show(b), 'image/jpeg', 0.9);
    };
    const submit = async () => {
      if (busy) return; busy = true; msg.textContent = 'Mengirim…'; act.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      try { await send(data); busy = false; end(true); }
      catch (e) { busy = false; if (!alive()) { EU.toast(e.message, 'error'); return end(false); } msg.textContent = e.offline ? 'Belum terkirim karena internet putus. Tekan Kirim lagi.' : e.message; btns([['Ulangi', start], [o.send, submit, true]]); }
    };
    const start = async () => {
      stop(); img.classList.add('hidden'); msg.textContent = 'Menyiapkan kamera…'; btns([]);
      try {
        if (!navigator.mediaDevices) throw new Error('tidak ada kamera');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, ...(o.square ? {} : { width: { ideal: 1600 }, height: { ideal: 1200 } }) }, audio: false }); if (!alive()) return s.getTracks().forEach((t) => t.stop());
        stream = s; v.srcObject = s; v.style.transform = facing === 'user' ? 'scaleX(-1)' : ''; await v.play(); msg.textContent = o.ready;
        btns([...(o.flip ? [['Ganti kamera', () => { facing = facing === 'user' ? 'environment' : 'user'; start(); }]] : []), [o.snap, snap, true]]);
      } catch (e) { stop(); if (!alive()) return; msg.textContent = o.fail; btns([['Coba lagi', start, !file], ...(file ? [['Pakai Kamera HP', () => file.click(), true]] : [])]); }
    };
    if (file) file.onchange = () => { if (file.files[0]) show(file.files[0]); file.value = ''; };
    start();
  });
  EU.takeSelfie = (title, send) => camera({ head: 'Selfie Absen', title, hint: 'Pastikan wajahmu kelihatan jelas.', foot: 'Selfie hanya bisa dilihat Store Trainer outletmu dan Master Trainer, lalu dihapus otomatis setelah 3 bulan.', alt: 'Hasil selfie', square: true, facing: 'user', size: [560, 45000], file: true,
    ready: 'Lihat ke kamera, lalu ambil foto.', snap: 'Ambil Selfie', sure: 'Sudah pas? Kirim untuk mencatat kehadiranmu.', send: 'Kirim & Absen', fail: 'Kamera tidak bisa dibuka di sini. Izinkan akses kamera, atau pakai kamera HP.' }, send);
  // Selfie diperbesar di atas jendela sesi, supaya presensi yang sedang diisi tidak hilang
  EU.zoomSelfie = (attId) => {
    const a = Store.get('att', attId); if (!a || !a.photoId) return;
    const d = document.createElement('div'); d.className = 'fixed inset-0 z-[70] bg-black/80 flex flex-col items-center justify-center gap-3 p-4'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Selfie absen');
    d.innerHTML = `<img data-file="${esc(a.photoId)}" alt="Selfie absen" class="max-w-full max-h-[75vh] rounded-2xl bg-slate-100"><div class="text-white text-sm font-bold text-center">${esc((EU.staffById(a.staffId) || {}).name || a.staffId)}<div class="text-xs font-normal">${a.checkIn ? `Absen ${EU.fmtDate(a.checkIn)} ${EU.fmtTime(a.checkIn)}` : ''}</div></div><div class="flex gap-2"><button type="button" class="px-5 py-2.5 rounded-xl bg-white text-bkBlack text-xs font-bold">Tutup</button>${isMaster() ? '<button type="button" data-void class="px-5 py-2.5 rounded-xl bg-bkRed text-white text-xs font-bold">Batalkan absen ini</button>' : ''}</div>`;
    const off = () => { d.remove(); document.removeEventListener('keydown', key); }, key = (e) => { if (e.key === 'Escape') off(); };
    const bad = d.querySelector('[data-void]'); if (bad) bad.onclick = () => { if (confirm('Batalkan absen ini? Selfie-nya ikut terhapus dan crew dianggap belum absen.')) { Store.put('att', { id: attId, deleted: true }); EU.audit('Absen dibatalkan', a.sid, a.staffId); EU.openSession(a.sid); } };
    d.onclick = off; document.addEventListener('keydown', key); document.body.appendChild(d); EU.hydrateFiles(d); d.querySelector('button').focus();
  };

  // ---- foto absensi trainer
  // Hanya dari kamera, tidak bisa memilih dari galeri: foto lama atau tangkapan layar bukan bukti training berjalan.
  EU.photoButton = (id, label, cls) => `<button type="button" onclick="EU.takePhoto('${esc(id)}')" class="px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap ${cls}">${EU.icons.cam}${label}</button>`;
  const photoHtml = (s) => {
    const ph = s.photos || [], can = canPhoto(s);
    return `<div class="flex flex-wrap items-center justify-between gap-2"><div><div class="text-xs font-bold">Absensi Trainer (Foto)</div><div class="text-[11px] text-slate-500">Bukti sesi benar-benar berjalan. ${ph.length}/${MAX} foto.</div></div>
      ${can && ph.length < MAX ? EU.photoButton(s.id, 'Ambil Foto', 'bg-bkOrange text-white hover:opacity-90') : ''}</div>
      ${ph.length ? `<div class="flex flex-wrap gap-3 mt-3">${ph.map((p) => `<div class="w-28"><button type="button" onclick="EU.openPhotos('${esc(s.id)}')" class="block w-28 h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"><img data-file="${esc(p.id)}" alt="Foto absensi trainer" class="w-full h-full object-cover"></button>
        <div class="text-[10px] text-slate-500 mt-1">${esc(p.by)}<br>${EU.fmtDate(p.at)} ${EU.fmtTime(p.at)}</div>${can ? `<button type="button" onclick="EU.removePhoto('${esc(s.id)}','${esc(p.id)}')" class="text-[11px] font-semibold text-bkRed hover:underline">Hapus</button>` : ''}</div>`).join('')}</div>`
        : `<p class="text-[11px] text-slate-500 mt-2">${s.date > EU.today() ? 'Foto bisa diambil di hari sesi.' : 'Belum ada foto.'}</p>`}`;
  };
  // Blok alat di detail sesi: post-test + foto trainer
  EU.sessionTools = (s) => `${EU.liveButtons(s, 'w-full sm:w-auto mb-3 px-4 py-2.5 rounded-xl text-xs font-bold')}
    <div id="ph-box" data-sid="${esc(s.id)}" class="p-3 rounded-xl border border-slate-200 mb-3">${photoHtml(s)}</div>`;
  // Hanya kotak fotonya yang digambar ulang, supaya presensi yang sedang diisi di jendela yang sama tidak hilang
  const refresh = (sid) => { const b = EU.$('ph-box'), s = Store.get('sessions', sid); if (b && b.dataset.sid === sid && s) { b.innerHTML = photoHtml(s); EU.hydrateFiles(b); } };
  let busy = false;
  const run = async (sid, fn, done) => {
    if (busy) return EU.toast('Tunggu sebentar, foto sebelumnya masih dikirim.', 'info'); busy = true;
    try { await fn(); await Store.kick(); EU.toast(done); refresh(sid); if (!EU.modalOpen()) EU.render(); } catch (e) { EU.toast(e.message, 'error'); } finally { busy = false; }
  };
  EU.takePhoto = async (sid) => {
    const s = Store.get('sessions', sid); if (!s) return; if (busy) return EU.toast('Tunggu sebentar, foto sebelumnya masih dikirim.', 'info');
    const back = EU.modalOpen(); // dibuka dari detail sesi: kembali ke sana
    busy = true; let ok = false;
    try {
      ok = await camera({ head: 'Foto Trainer', title: s.title, hint: 'Foto suasana training: kamu dan crew yang ikut.', foot: 'Foto harus diambil langsung, tidak bisa dari galeri.', alt: 'Hasil foto trainer', facing: 'environment', flip: true, size: [],
        ready: 'Arahkan kamera, lalu ambil foto.', snap: 'Ambil Foto', sure: 'Sudah jelas? Kirim sebagai bukti training.', send: 'Kirim Foto', fail: 'Kamera tidak bisa dibuka. Izinkan akses kamera di pengaturan browser, atau buka aplikasi ini di HP lewat Chrome atau Safari.' },
      async (data) => { await Store.idle(); await EU.api('photo', { sid, data }); });
    } finally { busy = false; }
    if (ok) { await Store.kick(); EU.toast('Foto trainer tersimpan.'); }
    if (EU.modalOpen()) return; if (back) EU.openSession(sid); else EU.render();
  };
  EU.removePhoto = (sid, id) => confirm('Hapus foto ini?') && run(sid, async () => { await Store.idle(); await EU.api('photo-remove', { sid, id }); }, 'Foto dihapus.');
  EU.openPhotos = (sid) => {
    const s = Store.get('sessions', sid); if (!s) return;
    const back = EU.$('ph-box') && EU.modalOpen();
    EU.openModal('Dokumentasi — ' + s.title, `<div class="text-xs text-slate-500 mb-3">${EU.fmtDate(s.date)} • ${esc(EU.outletName(s.outletId))} • ${esc(s.trainerName)}</div>
      <div class="space-y-4">${(s.photos || []).map((p) => `<figure><img data-file="${esc(p.id)}" alt="Dokumentasi training" class="w-full max-h-[70vh] object-contain rounded-xl bg-slate-100"><figcaption class="text-[11px] text-slate-500 mt-1">Dikirim ${esc(p.by)} • ${EU.fmtDate(p.at)} ${EU.fmtTime(p.at)}</figcaption></figure>`).join('') || '<p class="text-xs text-slate-500">Belum ada foto.</p>'}</div>`,
      back ? EU.btn('Kembali ke sesi', `EU.openSession('${esc(sid)}')`) : EU.btn('Tutup', 'EU.closeModal()', 'bg-slate-200 hover:bg-slate-300'), true);
    EU.hydrateFiles(EU.$('modal-body'));
  };
})();
