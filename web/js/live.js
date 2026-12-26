/* Elev-Up Manager — post-test serempak: layar Store Trainer (pemandu), layar crew (pemain), dan dashboard hasil */
(function () {
  const EU = window.EU, { esc, Store } = EU, V = (EU.views = EU.views || {});
  const L = ['A', 'B', 'C', 'D', 'E'], IDLE = 10 * 60e3, card = 'bk-card bg-white rounded-2xl border border-slate-200/80 shadow-sm';
  const isMaster = () => EU.state.role === 'master_trainer', isHost = () => EU.state.role === 'store_trainer';
  let G = null; // permainan yang sedang terbuka di layar ini

  // ---- buka, tutup, dan pembaruan berkala
  const openLive = async (sid, first) => {
    EU.closeLive(); EU.closeModal();
    const el = document.createElement('div'); el.className = 'lv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Post-test'); document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const my = (G = { sid, el, host: isHost(), r: null, sig: '', pick: [], since: Date.now(), n: 0 });
    el.innerHTML = '<div class="lv-main"><div class="lv-in"><p>Membuka post-test…</p></div></div>';
    my.tick = setInterval(clock, 200);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (G === my) my.lock = w; else w.release(); }, () => {}); } catch (e) {}
    if (first) apply(first); else await poll(my);
  };
  EU.closeLive = () => {
    if (!G) return; const g = G; G = null; EU.musikStop(); clearTimeout(g.timer); clearInterval(g.tick); if (g.lock) g.lock.release().catch(() => {});
    g.el.remove(); document.body.style.overflow = ''; if (EU.booted) { Store.kick(); EU.render(); }
  };
  const delay = (g) => {
    const r = g.r; if (!r || r.phase === 'done') return r ? 0 : 3000;
    if (r.phase === 'thin') return 0;
    if (r.phase === 'none' || r.phase === 'late') return g.host || Date.now() - g.since > IDLE ? 0 : 10000; // lama tidak dimulai: berhenti bertanya supaya hemat kuota server
    if (g.host && r.phase === 'reveal') return 0;
    if (g.host) return 2000;
    // Crew: tiap pertanyaan ke server memakan kuota harian. Aba-aba 4 detik, jadi 3 detik masih sempat menangkap soal baru.
    if (r.phase === 'q' && r.wait > 0 && waiting()) return Math.max(1500, left() - r.limit + 1000);
    return r.phase === 'q' && r.ans ? 2500 : 3000;
  };
  const again = (g, ms) => { clearTimeout(g.timer); ms = ms || delay(g); if (ms) g.timer = setTimeout(() => poll(g), ms); };
  const poll = async (g) => {
    if (G !== g) return; if (document.hidden) return again(g, 1500);
    const n = ++g.n; // jawaban server yang datang terlambat tidak boleh menimpa keadaan yang lebih baru
    try {
      let r = await EU.api('live?sid=' + encodeURIComponent(g.sid) + (!g.host && g.r && g.r.phase === 'reveal' ? `&known=${g.r.round}:${g.r.qi}` : ''));
      if (r.same) r = g.r;
      if (!g.host && r.phase === 'lobby' && !r.joined) r = await EU.api('live-join', { sid: g.sid });
      if (G === g && n === g.n) { g.off = false; apply(r); }
    } catch (e) {
      if (G !== g || n !== g.n) return;
      if (e.status === 401) { EU.closeLive(); return Store.kick(); }
      if (!e.offline && e.status < 500) { EU.closeLive(); return EU.toast(e.message, 'warning'); }
      g.off = true; draw(); again(g, 2500);
    }
  };
  document.addEventListener('visibilitychange', () => { if (G && !document.hidden) poll(G); });
  const apply = (r) => {
    const g = G, t = performance.now(), key = r.round + ':' + r.qi;
    if (g.key !== key) { g.key = key; g.pick = []; g.end = Infinity; }
    if (r.phase === 'q') g.end = Math.min(g.end, t + r.left); // sinyal lambat hanya membuat sisa waktu terlihat lebih lama, jadi ambil yang terkecil
    if (r.phase !== 'none' && r.phase !== 'late') g.since = Date.now();
    const ended = r.phase === 'done' && (!g.r || g.r.phase !== 'done'); g.r = r; g.asked = false;
    if (r.phase !== 'done') g.synced = false; draw(); again(g); if (ended) Store.kick().then(() => { if (G === g) { g.synced = true; draw(); } });
  };
  const left = () => Math.max(0, G.end - performance.now()), waiting = () => G.r.phase === 'q' && left() > G.r.limit;
  function clock() {
    const g = G; if (!g || !g.r || g.r.phase !== 'q') return;
    const w = waiting(), ms = left(); if (g.w !== w) return draw();
    if (!w && ms < 8000) tune(g);
    const s = String(Math.ceil((w ? ms - g.r.limit : ms) / 1000)), n = g.el.querySelector('[data-sec]'), b = g.el.querySelector('.lv-time');
    if (n && n.textContent !== s) n.textContent = s;
    if (b) { b.firstChild.style.transform = `scaleX(${w ? 1 : ms / g.r.limit})`; b.classList.toggle('low', !w && ms < 6000); }
    if (!ms && !g.asked) { g.asked = true; again(g, 1300); }
  }

  // ---- gambar layar
  const opts = (r, f) => `<div class="lv-opts">${r.q.opts.map((o, i) => { const x = f(L[i], i); return `<button type="button" class="lv-o c${i} ${x.cls || ''}" ${x.on ? `onclick="${x.on}" aria-pressed="${!!x.sel}"` : 'disabled'}><i>${L[i]}</i><span>${esc(o)}</span>${x.tag ? `<span class="lv-tag">${x.tag}</span>` : ''}</button>`; }).join('')}</div>`;
  const question = (r) => `<div class="lv-q"><small>Soal ${r.qi + 1} dari ${r.total}${r.q.tipe === 'MULTI' ? ' • pilih semua yang benar' : ''}</small>${esc(r.q.pertanyaan)}</div>`;
  const why = (r) => (r.why ? `<div class="lv-why"><strong>Pembahasan:</strong> ${esc(r.why)}</div>` : '');
  const ranks = (rows) => `<ol class="lv-rank">${rows.map((x, i) => `<li><b>${i + 1}</b><span>${esc(x.name)}</span><b>${EU.num(x.pts)}</b></li>`).join('')}</ol>`;
  const podium = (rows) => (rows.length ? `<div class="lv-pod">${[1, 0, 2].filter((i) => rows[i]).map((i) => `<div class="p${i + 1}"><strong>${esc(rows[i].name)}</strong><em>${EU.num(rows[i].pts)} poin</em><u>${i + 1}</u></div>`).join('')}</div>` : '');
  const ready = (r) => `<div class="lv-in">${question(r)}<p>Siap-siap…</p><div class="lv-num" data-sec></div></div>`;
  const btn = (label, act, cls = '') => `<button type="button" class="lv-go ${cls}" onclick="${act}">${label}</button>`;

  const hostView = (g, r) => {
    const s = Store.get('sessions', g.sid) || {};
    if (r.phase === 'none') return ['<div class="lv-in s"><h2>Post-test belum dibuka</h2><p>Buka ruang tunggu supaya crew bisa masuk.</p></div>', btn('Buka ruang tunggu', "EU.liveAct('open')")];
    if (r.phase === 'thin') return [`<div class="lv-in s"><h2>Soal untuk materi ini belum siap</h2><p>${r.own ? `Baru ada ${r.own} soal dari materi ini. Sisanya soal` : 'Kalau dilanjutkan, crew mengerjakan soal'} <strong>umum</strong> kategori ${esc(EU.cat(s.category))}, bukan dari materi yang baru dibahas.</p><p>Hubungi Master Trainer supaya soalnya disiapkan dulu, lalu tekan <strong>Cek lagi</strong>. Kalau tetap dilanjutkan, nilainya memakai soal umum itu.</p></div>`,
      btn('Cek lagi', "EU.liveAct('open')") + btn('Lanjut pakai soal umum', "EU.liveAct('open', true)", 'alt')];
    if (r.phase === 'lobby') {
      const today = EU.isNow(s) && s.status === 'Terjadwal';
      return [`<div class="lv-in"><div class="lv-lobby">
        <div><h2>${r.names.length} crew sudah masuk</h2><p>${today ? 'Belum absen? Buka <strong>Absen Training</strong> lalu selfie. Yang sudah absen: ' : 'Crew yang hadir: '}buka menu <strong>Post-Test</strong>. ${r.total} soal, 30 detik per soal.</p><div class="lv-names">${r.names.map((n) => `<span>${esc(n)}</span>`).join('')}</div></div></div></div>`,
        `<button type="button" class="lv-go" ${r.names.length ? '' : 'disabled'} onclick="EU.liveAct('start')">Mulai</button>`];
    }
    if (r.phase === 'q') return waiting() ? [ready(r), '']
      : [`<div class="lv-in">${question(r)}<p><strong data-sec></strong> detik • <strong>${r.answered}/${r.players}</strong> sudah menjawab</p>${opts(r, () => ({}))}</div>`, btn('Tutup soal sekarang', "EU.liveAct('close')")];
    if (r.phase === 'reveal') return [`<div class="lv-in">${question(r)}${opts(r, (k, i) => ({ cls: r.key.includes(k) ? '' : 'dim', tag: `${r.key.includes(k) ? '✓ ' : ''}${r.picks[i]} orang` }))}${why(r)}<h2 style="margin-top:.9em;font-size:1.3rem">Peringkat sementara</h2>${ranks(r.top)}</div>`,
      btn(r.qi + 1 < r.total ? 'Soal berikutnya' : 'Lihat juara', "EU.liveAct('next')")];
    const miss = g.synced ? EU.needsTest(s).length : 0; // dihitung setelah nilai ronde ini sampai di HP
    return [`<div class="lv-in"><h2>${r.of ? 'Juara post-test!' : 'Tidak ada yang menjawab'}</h2><p>${esc(r.title)} • ${r.of} crew</p>${podium(r.top)}</div>`, (miss ? btn(`Ronde susulan (${miss} crew)`, "EU.liveAct('open')", 'alt') : '') + (r.of ? btn('Lihat semua nilai', `EU.openQuizResult('${esc(g.sid)}')`) : '') + btn('Selesai', 'EU.closeLive()', 'alt')];
  };
  const crewView = (g, r) => {
    if (r.phase === 'none') return [`<div class="lv-in s"><h2>${r.missed ? 'Ronde ini sudah selesai' : 'Kamu sudah tercatat hadir!'}</h2><p>${r.missed ? 'Kamu belum punya nilai. Minta trainer membuka ronde susulan.' : 'Simak dulu materi dari trainer. Setelah materinya selesai, buka menu Post-Test. Kalau layar ini dibiarkan terbuka, kamu masuk otomatis saat trainer memulai.'}</p></div>`, (!r.missed && EU.isNow(Store.get('sessions', g.sid) || {}) ? btn('Ikuti materi di HP', `EU.closeLive(); EU.followShow('${esc(g.sid)}')`) : '') + btn('Cek lagi', 'EU.liveCheck()', 'alt')];
    if (r.phase === 'late') return ['<div class="lv-in s"><h2>Permainan sudah berjalan</h2><p>Kamu belum bisa ikut di tengah jalan. Minta trainer membuka ronde susulan setelah ini selesai.</p></div>', btn('Cek lagi', 'EU.liveCheck()')];
    if (r.phase === 'lobby') return [`<div class="lv-in s"><h2>Kamu sudah masuk!</h2><p>${r.players} crew siap main. Trainer akan memulai sebentar lagi.</p><p>Jawab yang benar secepat mungkin supaya poinnya besar. Untuk lulus, cukup jawabannya yang benar.</p></div>`, ''];
    if (r.phase === 'q') {
      if (waiting()) return [ready(r), ''];
      if (r.ans) return [`<div class="lv-in">${question(r)}${opts(r, (k) => ({ cls: r.ans.includes(k) ? 'on' : 'dim' }))}<p style="margin-top:1em"><strong>Jawaban terkirim.</strong> Tunggu yang lain…</p></div>`, ''];
      const multi = r.q.tipe === 'MULTI';
      return [`<div class="lv-in">${question(r)}<p><strong data-sec></strong> detik</p>${opts(r, (k) => ({ on: `EU.livePick('${k}')`, sel: g.pick.includes(k), cls: g.pick.includes(k) ? 'on' : g.sending ? 'dim' : '' }))}</div>`, multi ? `<button type="button" class="lv-go" ${g.pick.length && !g.sending ? '' : 'disabled'} onclick="EU.liveSend()">Kirim jawaban</button>` : ''];
    }
    if (r.phase === 'reveal') return [`<div class="lv-in"><div class="lv-res ${r.ok ? 'y' : 'n'}" role="status"><b>${r.ok ? 'Benar!' : r.ans ? 'Belum tepat' : 'Tidak menjawab'}</b>+${r.got} poin • total ${EU.num(r.pts)} • posisi ${r.rank} dari ${r.of}</div>${question(r)}${opts(r, (k) => ({ cls: r.key.includes(k) ? '' : 'dim', tag: r.key.includes(k) ? '✓ Benar' : r.ans && r.ans.includes(k) ? 'Jawabanmu' : '' }))}${why(r)}${ranks(r.top)}</div>`, ''];
    const z = r.quiz, ok = r.score >= EU.PASS_SCORE;
    return [`<div class="lv-in"><h2>${z && z.rank <= 3 ? `Selamat, kamu juara ${z.rank}!` : 'Post-test selesai'}</h2><div class="lv-res y"><b>Nilai ${r.score} — ${ok ? 'Lulus' : 'Belum lulus'}</b>${z ? `${z.ok} dari ${z.total} benar • ${EU.num(z.pts)} poin • posisi ${z.rank} dari ${z.of}` : ''}</div>${podium(r.top)}</div>`, btn('Selesai', 'EU.closeLive()')];
  };
  const tune = (g) => { const p = g.r.phase, k = g.r.round + ':' + g.r.qi; EU.musik(p === 'lobby' ? 'lobby' : p === 'q' ? (!waiting() && left() < 8000 ? 'cepat' : 'main') : p === 'reveal' ? 'bahas' : null, g.host, p === 'reveal' ? 'bahas:' + k : p === 'done' ? (g.r.of || g.r.quiz ? 'juara:' : 'diam:') + g.r.round : ''); };
  EU.liveDraw = () => draw();
  function draw() {
    const g = G; if (!g) return; const r = g.r; if (r && r.phase === 'q') g.w = waiting(); if (r) tune(g);
    if (!r) { if (g.off) g.el.innerHTML = '<div class="lv-main"><div class="lv-in s"><h2>Koneksi terputus</h2><p>Mencoba menyambung lagi…</p></div></div><div class="lv-act"><button type="button" class="lv-go alt" onclick="EU.closeLive()">Tutup</button></div>'; return; }
    const [body, act] = (g.host ? hostView : crewView)(g, r), html = `<div class="lv-bar"><b>${esc(r.title || 'Post-test')}</b>${g.host && ['lobby', 'q', 'reveal'].includes(r.phase) ? `<button type="button" class="lv-x" onclick="EU.liveAct('cancel')">Batalkan</button>` : ''}${['lobby', 'q', 'reveal'].includes(r.phase) ? EU.musikBtn(g.host) : ''}<button type="button" class="lv-x" onclick="EU.exitLive()">Tutup</button></div>${g.off ? '<div class="lv-off" role="alert">Koneksi terputus, mencoba lagi…</div>' : ''}${r.phase === 'q' ? '<div class="lv-time"><i></i></div>' : ''}<div class="lv-main">${body}</div>${act ? `<div class="lv-act">${act}</div>` : ''}`;
    if (g.sig === html) return; // tidak ada yang berubah: jangan ganggu jari yang sedang menekan
    const k = g.key + r.phase + g.w, m = g.el.querySelector('.lv-main'), y = g.scr === k && m ? m.scrollTop : 0; g.scr = k; g.sig = html; g.el.innerHTML = html; g.el.querySelector('.lv-main').scrollTop = y;
    if (r.phase === 'q') clock();
  }
  EU.exitLive = () => {
    const p = G && G.r && G.r.phase, on = p === 'q' || p === 'reveal';
    if (on && !confirm(G.host ? 'Tutup layar ini? Permainannya tidak dibatalkan. Kamu bisa melanjutkan dari kartu sesi.' : 'Keluar dari post-test? Soal yang terlewat dihitung salah. Kamu bisa masuk lagi lewat menu Post-Test.')) return;
    EU.closeLive();
  };
  EU.liveCheck = () => { if (G) { G.since = Date.now(); poll(G); } };

  // ---- tindakan
  EU.liveAct = async (act, sure) => {
    const g = G; if (!g || g.busy || Date.now() - (g.acted || 0) < 600) return; if (act === 'cancel' && g.r.phase !== 'lobby' && !confirm('Batalkan ronde ini? Semua jawaban di ronde ini tidak dinilai.')) return;
    g.busy = true; g.n++; clearTimeout(g.timer);
    try { const r = await EU.api('live-host', { sid: g.sid, act, check: act === 'open' && !sure, round: g.r.round, qi: g.r.phase === 'lobby' ? -1 : g.r.qi }); if (G === g) { g.n++; if (act === 'cancel') { EU.closeLive(); EU.toast('Post-test dibatalkan.', 'info'); } else apply(r); } }
    catch (e) { EU.toast(e.message, 'warning'); if (G === g) poll(g); } finally { g.busy = false; g.acted = Date.now(); }
  };
  EU.livePick = (k) => {
    const g = G; if (!g || g.sending) return;
    if (g.r.q.tipe === 'MULTI') { g.pick = g.pick.includes(k) ? g.pick.filter((x) => x !== k) : [...g.pick, k]; return draw(); }
    g.pick = [k]; EU.liveSend();
  };
  EU.liveSend = async () => {
    const g = G, r = g && g.r; if (!g || g.sending || !g.pick.length) return; g.sending = true; draw();
    try { const { ans } = await EU.api('live-answer', { sid: g.sid, round: r.round, qi: r.qi, ans: g.pick }); if (G === g && g.r.phase === 'q' && g.r.qi === r.qi) g.r.ans = ans; }
    catch (e) { if (G === g && g.r.qi === r.qi) g.pick = []; EU.toast(e.offline ? 'Jawaban belum terkirim. Coba tekan lagi.' : e.message, 'warning'); }
    finally { g.sending = false; if (G === g) { draw(); poll(g); } }
  };

  // ---- pintu masuk
  let opening = false;
  const once = (fn) => async (sid) => { if (opening) return; opening = true; try { await fn(sid); } catch (e) { EU.toast(e.message, 'error'); } finally { opening = false; } };
  EU.openLive = once((sid) => openLive(sid));
  EU.hostLive = once(async (sid) => { await Store.idle(); let r = await EU.api('live?sid=' + encodeURIComponent(sid)); if (r.phase === 'none') r = await EU.api('live-host', { sid, act: 'open', check: true }); await openLive(sid, r); });
  EU.canHost = (s) => isHost() && s.outletId === EU.state.outletId && s.status !== 'Terverifikasi' && s.date <= EU.today();
  // Hadir tapi belum punya nilai. Store Trainer yang ikut terdaftar tidak mengerjakan post-test.
  EU.needsTest = (s) => EU.attOfSession(s.id).filter((a) => a.status === 'Hadir' && a.score == null && !EU.trainerIds(EU.outlet(s.outletId)).includes(a.staffId));
  const played = (sid) => EU.attOfSession(sid).some((a) => a.score != null);
  EU.liveButtons = (s, cls) => {
    const done = played(s.id) && !EU.needsTest(s).length;
    return `${EU.canHost(s) && !done ? `<button type="button" onclick="EU.hostLive('${esc(s.id)}')" class="${cls} bg-bkYellow text-bkBlack hover:opacity-90">Mulai Post-Test</button>` : ''}${EU.state.role !== 'staff' && played(s.id) ? `<button type="button" onclick="EU.openQuizResult('${esc(s.id)}')" class="${cls} bg-white border border-slate-300 hover:bg-slate-50">Hasil Post-Test</button>` : ''}`;
  };

  // ---- halaman Post-Test crew
  const myRows = () => Store.all('att').filter((a) => a.staffId === EU.state.staffId && a.status === 'Hadir').map((a) => ({ a, s: Store.get('sessions', a.sid) })).filter((x) => x.s).sort((x, y) => (x.s.date < y.s.date ? 1 : -1));
  EU.crewQuizCard = (onAbsenPage) => {
    const wait = myRows().filter((x) => x.a.score == null && x.s.status !== 'Terverifikasi'), me = EU.state.staffId;
    const todo = Store.all('sessions').filter((s) => EU.isNow(s) && s.status === 'Terjadwal' && s.expected.includes(me) && !(EU.attRow(s.id, me) || {}).status);
    const row = (s, note, b) => `<div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200"><div class="min-w-0"><div class="text-sm font-bold">${esc(s.title)}</div><div class="text-[11px] text-slate-500">${EU.when(s)} • ${note}</div></div>${b}</div>`;
    const items = wait.map(({ s }) => row(s, 'sudah absen, siap ikut', `<div class="flex flex-wrap gap-2 w-full sm:w-auto">${EU.isNow(s) ? `<button type="button" onclick="EU.followShow('${esc(s.id)}')" class="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-bkBlue text-white text-sm font-bold whitespace-nowrap">Ikuti Materi</button>` : ''}<button type="button" onclick="EU.openLive('${esc(s.id)}')" class="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-bkOrange text-white text-sm font-bold whitespace-nowrap">Masuk Post-Test</button></div>`))
      .concat((onAbsenPage ? [] : todo).map((s) => EU.absenState(s) === 'early' ? row(s, EU.absenNote(s), '') : row(s, 'absen dulu supaya bisa ikut', `<button type="button" onclick="EU.absenSelfie('${esc(s.id)}')" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-bkBlue text-white text-sm font-bold inline-flex items-center justify-center gap-2">${EU.icons.cam}Absen Selfie</button>`)));
    return `<section class="${card} p-5 mb-5"><h2 class="text-sm font-bold mb-1">Post-Test</h2><p class="text-xs text-slate-500 mb-3">Dikerjakan bareng-bareng, dipandu trainer. Setelah absen, tekan <strong>Ikuti Materi</strong> supaya slide trainer tampil di HP-mu. Selesai materi, kamu masuk post-test otomatis.</p>
      ${items.length ? `<div class="space-y-3">${items.join('')}</div>` : `<p class="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">${todo.length ? 'Absen dulu di atas. Tombol post-test muncul setelah kamu tercatat hadir.' : 'Belum ada post-test untukmu. Nanti muncul di sini di hari training.'}</p>`}</section>`;
  };
  V.staffQuiz = () => {
    const done = myRows().filter((x) => x.a.score != null);
    return `<div class="max-w-2xl">${EU.crewQuizCard()}<section class="${card} p-5"><h2 class="text-sm font-bold mb-2">Nilai Saya</h2>${done.length ? done.map(({ a, s }) => `<div class="flex items-center justify-between gap-3 py-3 border-b border-slate-100 text-xs"><div class="min-w-0"><div class="font-semibold">${esc(s.title)}</div><div class="text-slate-500">${EU.fmtDate(s.date)}${a.quiz ? ` • posisi ${a.quiz.rank} dari ${a.quiz.of} • ${EU.num(a.quiz.pts)} poin` : ''}</div>${a.quiz ? `<button type="button" onclick="EU.openLive('${esc(s.id)}')" class="text-bkBlue font-semibold hover:underline mt-0.5">Lihat juara</button>` : ''}</div>
      <div class="text-right shrink-0"><div class="text-xl font-extrabold">${a.score}</div><div class="font-semibold ${a.score >= EU.PASS_SCORE ? 'text-bkBlue' : 'text-bkRed'}">${a.score >= EU.PASS_SCORE ? 'Lulus' : 'Belum lulus'}</div></div></div>`).join('') : '<p class="text-xs text-slate-500">Belum ada nilai.</p>'}</section></div>`;
  };

  // ---- hasil satu sesi (Master Trainer & Store Trainer)
  const scored = (s) => EU.attOfSession(s.id).filter((a) => a.score != null).sort((a, b) => ((b.quiz || {}).pts || 0) - ((a.quiz || {}).pts || 0) || b.score - a.score);
  const name = (id) => (EU.staffById(id) || {}).name || id;
  EU.openQuizResult = async (sid) => {
    EU.closeLive(); const s = Store.get('sessions', sid); if (!s) return; await Store.kick();
    const rows = scored(s), miss = EU.needsTest(s);
    EU.openModal('Hasil Post-Test — ' + s.title, `<div class="text-xs text-slate-500 mb-3">${EU.fmtDate(s.date)} • ${esc(EU.outletName(s.outletId))} • ${esc(s.trainerName)}</div>
      <div class="overflow-x-auto rounded-xl border border-slate-200 mb-4"><table class="w-full text-left text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${['No', 'Crew', 'Poin', 'Benar', 'Nilai'].map((h) => `<th class="px-3 py-2">${h}</th>`).join('')}</tr></thead><tbody class="divide-y divide-slate-100">
      ${rows.map((a, i) => `<tr><td class="px-3 py-2 font-bold">${i + 1}</td><td class="px-3 py-2 font-semibold">${esc(name(a.staffId))}${a.quiz && a.quiz.round > 1 ? ' <span class="font-normal text-slate-500">(susulan)</span>' : ''}</td><td class="px-3 py-2">${a.quiz ? EU.num(a.quiz.pts) : '-'}</td><td class="px-3 py-2">${a.quiz ? `${a.quiz.ok}/${a.quiz.total}` : '-'}</td><td class="px-3 py-2 whitespace-nowrap"><strong>${a.score}</strong> <span class="${a.score >= EU.PASS_SCORE ? 'text-bkBlue' : 'text-bkRed'} font-semibold">${a.score >= EU.PASS_SCORE ? 'Lulus' : 'Belum lulus'}</span></td></tr>`).join('') || EU.empty('Belum ada nilai.', 5)}</tbody></table></div>
      ${miss.length ? `<p class="text-xs bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-xl mb-4"><strong>Hadir tapi belum post-test:</strong> ${miss.map((a) => esc(name(a.staffId))).join(', ')}</p>` : ''}
      <div id="qr-soal" class="text-xs text-slate-500">Memuat hasil per soal…</div>`, EU.btn('Detail sesi', `EU.openSession('${esc(sid)}')`, 'bg-slate-200 hover:bg-slate-300') + EU.btn('Tutup', 'EU.closeModal()'), true);
    const el = EU.$('qr-soal');
    try {
      const { rounds } = await EU.api('live-report?sid=' + encodeURIComponent(sid)); if (!el.isConnected) return;
      el.innerHTML = rounds.map((r) => `<h4 class="text-sm font-bold text-bkBlack mb-2">Hasil per soal${rounds.length > 1 ? ` — ronde ${r.round}` : ''}</h4><div class="space-y-2 mb-4">${r.questions.map((q, i) => { const p = q.n ? Math.round((q.ok / q.n) * 100) : null; return `<div class="p-3 rounded-xl border border-slate-200"><div class="flex justify-between gap-3"><span class="font-semibold text-bkBlack">${i + 1}. ${esc(q.pertanyaan)}</span><strong class="shrink-0 ${p != null && p < 50 ? 'text-bkRed' : 'text-bkBlue'}">${p == null ? '-' : p + '% benar'}</strong></div><div class="mt-0.5">Jawaban: ${q.jawaban.map(esc).join(', ')} • ${q.ok} dari ${q.n} crew benar${q.blank ? `, ${q.blank} tidak menjawab` : ''}</div></div>`; }).join('')}</div>`).join('') || 'Rincian per soal hanya ada untuk post-test yang dimainkan bersama.';
    } catch (e) { if (el.isConnected) el.textContent = e.message; }
  };

  // ---- dashboard hasil semua outlet (Master Trainer)
  const data = () => {
    const all = EU.sessions(), list = all.map((s) => ({ s, rows: scored(s), miss: s.status === 'Terverifikasi' ? 0 : EU.needsTest(s).length }));
    const sess = list.filter((x) => x.rows.length), outlets = new Map(), crew = new Map(), add = (m, k, v) => m.set(k, [...(m.get(k) || []), v]);
    sess.forEach((x) => x.rows.forEach((a) => { add(outlets, x.s.outletId, a); add(crew, a.staffId, a); }));
    const pct = (r) => Math.round((r.filter((a) => a.score >= EU.PASS_SCORE).length / r.length) * 100), sum = ([id, r]) => ({ id, n: r.length, avg: EU.avg(r.map((a) => a.score)), pass: pct(r), win: r.filter((a) => a.quiz && a.quiz.round === 1 && a.quiz.rank === 1).length });
    const by = (m) => [...m].map(sum).sort((a, b) => b.avg - a.avg || b.win - a.win || b.n - a.n), rows = sess.flatMap((x) => x.rows);
    return { sess, rows, avg: EU.avg(rows.map((a) => a.score)), pass: rows.length ? pct(rows) : null, outlets: by(outlets), crew: by(crew), pend: list.filter((x) => x.miss) };
  };
  const th = (t, c = '') => `<th class="px-4 py-3 ${c}">${t}</th>`;
  V.quizResults = () => {
    const d = data(), kpi = (l, v, n) => `<div class="${card} p-5"><div class="text-xs font-semibold text-slate-500 uppercase">${l}</div><div class="text-3xl font-extrabold mt-1">${v}</div><div class="text-[11px] text-slate-500 mt-1">${n}</div></div>`;
    const bar = (v) => `<div class="flex items-center gap-2"><div class="flex-1 min-w-[70px] h-2 rounded-full bg-slate-100"><div class="h-2 rounded-full ${v >= EU.PASS_SCORE ? 'bg-bkBlue' : 'bg-bkRed'}" style="width:${v}%"></div></div><strong class="w-7 text-right">${Math.round(v)}</strong></div>`;
    return `${EU.filterBar(`${d.sess.length} sesi sudah post-test`)}
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">${kpi('Sesi', d.sess.length, 'sudah post-test')}${kpi('Nilai Masuk', d.rows.length, `dari ${d.crew.length} crew`)}${kpi('Rata-rata', d.avg == null ? '-' : Math.round(d.avg), `lulus bila ≥ ${EU.PASS_SCORE}`)}${kpi('Lulus', d.pass == null ? '-' : d.pass + '%', 'dari semua nilai')}</div>
    ${d.pend.length ? `<div class="${card} p-5 mb-5"><h3 class="text-sm font-bold mb-2">Hadir tapi belum post-test</h3><div class="flex flex-wrap gap-2">${d.pend.slice(0, 20).map((x) => `<button type="button" onclick="EU.openSession('${esc(x.s.id)}')" class="px-3 py-2 rounded-xl border border-slate-200 text-left text-xs hover:bg-slate-50"><strong>${esc(x.s.title)}</strong><span class="block text-slate-500">${esc(EU.outletName(x.s.outletId))} • ${EU.fmtDate(x.s.date)} • ${x.miss} crew</span></button>`).join('')}</div>${d.pend.length > 20 ? `<p class="text-[11px] text-slate-500 mt-2">dan ${d.pend.length - 20} sesi lain.</p>` : ''}</div>` : ''}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
      <div class="${card} p-5"><h3 class="text-sm font-bold mb-3">Rata-rata per Outlet</h3>${d.outlets.map((o) => `<div class="grid grid-cols-[1fr_1fr] gap-3 items-center py-2 border-b border-slate-100 text-xs"><div class="min-w-0"><div class="font-semibold truncate">${esc(EU.outletName(o.id))}</div><div class="text-slate-500">${o.n} nilai • ${o.pass}% lulus</div></div>${bar(o.avg)}</div>`).join('') || '<p class="text-xs text-slate-500">Belum ada nilai di filter ini.</p>'}</div>
      <div class="${card} p-5"><h3 class="text-sm font-bold mb-3">10 Crew Teratas</h3>${d.crew.slice(0, 10).map((c, i) => `<div class="flex items-center gap-3 py-2 border-b border-slate-100 text-xs"><strong class="w-5 text-slate-500">${i + 1}</strong><div class="flex-1 min-w-0"><div class="font-semibold truncate">${esc(name(c.id))}</div><div class="text-slate-500">${esc(EU.outletName((EU.staffById(c.id) || {}).outletId))} • ${c.n} post-test${c.win ? ` • ${c.win}x juara 1` : ''}</div></div><strong class="text-base">${Math.round(c.avg)}</strong></div>`).join('') || '<p class="text-xs text-slate-500">Belum ada nilai di filter ini.</p>'}</div></div>
    <div class="${card} overflow-x-auto"><div class="px-5 py-3 flex flex-wrap gap-2 justify-between items-center bg-slate-50"><h3 class="text-sm font-bold">Hasil per Sesi</h3><button type="button" onclick="EU.exportQuizResults()" class="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50">Unduh CSV</button></div>
      <table class="w-full text-left text-xs"><thead><tr class="bg-bkBlueLight text-white font-bold">${th('Training')}${th('Outlet')}${th('Juara 1')}${th('Crew', 'text-center')}${th('Rata-rata', 'text-center')}${th('Lulus', 'text-center')}${th('Status', 'text-center')}${th('')}</tr></thead><tbody class="divide-y divide-slate-200">
      ${d.sess.map(({ s, rows }) => `<tr class="hover:bg-blue-50/40"><td class="px-4 py-3"><div class="font-semibold">${esc(s.title)}</div><div class="text-slate-500 whitespace-nowrap">${EU.fmtDate(s.date)}</div></td><td class="px-4 py-3">${esc(EU.outletName(s.outletId))}</td><td class="px-4 py-3 font-semibold">${rows[0].quiz ? esc(name(rows[0].staffId)) : '-'}</td><td class="px-4 py-3 text-center">${rows.length}</td><td class="px-4 py-3 text-center font-bold">${Math.round(EU.avg(rows.map((a) => a.score)))}</td><td class="px-4 py-3 text-center">${rows.filter((a) => a.score >= EU.PASS_SCORE).length}/${rows.length}</td><td class="px-4 py-3 text-center">${EU.statusBadge(s.status)}</td>
        <td class="px-4 py-3 text-center"><button type="button" onclick="EU.openQuizResult('${esc(s.id)}')" class="text-bkBlue font-semibold hover:underline whitespace-nowrap">Lihat nilai</button></td></tr>`).join('') || EU.empty('Belum ada hasil post-test di filter ini.', 8)}</tbody></table></div>`;
  };
  EU.exportQuizResults = () => { if (isMaster()) EU.exportCSV('Hasil Post-Test.csv', [['Tanggal', 'Training', 'Outlet', 'Trainer', 'Status Sesi', 'Peringkat', 'ID', 'Crew', 'Poin', 'Benar', 'Jumlah Soal', 'Nilai', 'Hasil'], ...data().sess.flatMap(({ s, rows }) => rows.map((a) => { const z = a.quiz || {}; return [s.date, s.title, EU.outletName(s.outletId), s.trainerName, EU.statusLabel(s.status), z.rank || '', a.staffId, name(a.staffId), z.pts == null ? '' : z.pts, z.ok == null ? '' : z.ok, z.total || '', a.score, a.score >= EU.PASS_SCORE ? 'Lulus' : 'Belum lulus']; }))]); };
})();
