/* Elev-Up Manager — musik latar post-test. Diracik langsung di HP (Web Audio): tanpa file lagu, tanpa kuota internet, bebas hak cipta. */
(function () {
  const EU = window.EU, KEY = 'eu_musik_';
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const CHORD = [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71]]; // C, Am, F, G
  const TUNE = [76, 0, 79, 0, 81, 79, 76, 0, 72, 0, 76, 0, 74, 72, 69, 0, 77, 0, 76, 0, 72, 0, 69, 72, 74, 0, 71, 0, 74, 79, 78, 79];
  const SCENE = { lobby: { bpm: 92, vol: 1.6 }, main: { bpm: 116, vol: 1.6, drum: 1, tune: 1 }, cepat: { bpm: 144, vol: 1.8, drum: 2, tune: 1 }, bahas: { bpm: 92, vol: 0.9 } };

  // Satu pemutar. ctx dari luar supaya bisa diuji tanpa pengeras suara.
  EU.Musik = function (ctx) {
    const out = ctx.createGain(), comp = ctx.createDynamicsCompressor(), noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    out.gain.value = 0; out.connect(comp); comp.connect(ctx.destination);
    let step = 0, next = 0, scene = null;
    const env = (t, len, v) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(out); return g; };
    const note = (t, n, len, v, type) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = 2200; o.connect(f); f.connect(env(t, len, v)); o.start(t); o.stop(t + len + 0.02); };
    const kick = (t) => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); o.connect(env(t, 0.16, 0.32)); o.start(t); o.stop(t + 0.2); };
    const hat = (t, v) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 6500; s.connect(f); f.connect(env(t, 0.05, v)); s.start(t); };
    const play = (t, x, s) => { // satu langkah = seperdelapan ketukan 4/4
      const c = CHORD[Math.floor(x / 8) % 4], b = x % 8, len = 30 / s.bpm;
      if (b % 4 === 0 || (s.drum && b === 3)) note(t, c[0], len * 1.8, 0.34, 'triangle');
      note(t, c[1 + (b % 3)], len * 1.4, 0.1, 'triangle');
      const m = s.tune && TUNE[x % 32]; if (m) note(t, m, len * 1.3, 0.085, 'square');
      if (s.drum) { if (b % 4 === 0) kick(t); hat(t, b % 2 ? 0.1 : 0.05); if (s.drum > 1) hat(t + len / 2, 0.07); }
    };
    this.fill = (until) => { if (!scene) return; const s = SCENE[scene]; if (next < ctx.currentTime) next = ctx.currentTime + 0.05; while (next < until) { play(next, step++, s); next += 30 / s.bpm; } };
    this.set = (name) => { if (name === scene) return; const was = scene; scene = name; if (!was) { step = 0; next = 0; } const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(name ? SCENE[name].vol : 0, t, 0.15); };
    this.sting = (kind) => { const t = ctx.currentTime + 0.03, seq = kind === 'juara' ? [60, 64, 67, 72, 67, 72, 76, 79] : [72, 76, 79]; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(1.8, t, 0.02);
      seq.forEach((n, i) => { const at = t + i * (kind === 'juara' ? 0.16 : 0.09), last = i === seq.length - 1; note(at, n, last ? 1.4 : 0.3, 0.2, 'triangle'); note(at, n - 12, last ? 1.4 : 0.3, 0.12, 'square'); }); if (scene) out.gain.setTargetAtTime(SCENE[scene].vol, t + 0.5, 0.2); };
  };

  let ctx = null, pl = null, timer = 0, now = null, last = '', host = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  // Trainer: nyala. Crew: mati, supaya satu ruangan tidak berisik oleh banyak HP yang tidak serempak.
  const on = () => { try { const v = localStorage.getItem(KEY + (host ? 'trainer' : 'crew')); return v ? v === '1' : host; } catch (e) { return host; } };
  const session = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} }; // iPhone: tetap terdengar walau tombol senyap aktif
  const boot = () => { if (!AC) return; try { if (!ctx) { ctx = new AC(); pl = new EU.Musik(ctx); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) { ctx = null; } };
  const tick = () => { if (pl && ctx.state === 'running') pl.fill(ctx.currentTime + (document.hidden ? 0 : 0.35)); };
  const sync = () => {
    const name = now && on() && !document.hidden ? now : null; if (name && !ctx) boot(); if (!pl) return;
    pl.set(name); if (name && !timer) { session('playback'); boot(); timer = setInterval(tick, 100); } else if (!name && timer) { clearInterval(timer); timer = 0; }
  };
  // Dipanggil live.js setiap layar berubah. scene null = berhenti.
  EU.musik = (scene, isHost, moment) => {
    host = isHost; now = scene; sync();
    if (moment && moment !== last) { last = moment; const k = moment.split(':')[0]; if (on() && pl && !document.hidden && k !== 'diam') pl.sting(k); }
  };
  EU.musikStop = () => { now = null; last = ''; sync(); if (ctx) { const c = ctx; setTimeout(() => { if (!now && c === ctx) { c.suspend().catch(() => {}); session('auto'); } }, 900); } };
  EU.musikBtn = (isHost) => { host = isHost; return AC ? `<button type="button" class="lv-x" onclick="EU.musikToggle()" aria-pressed="${on()}" aria-label="Musik ${on() ? 'nyala' : 'mati'}">♪ ${on() ? 'Nyala' : 'Mati'}</button>` : ''; };
  EU.musikToggle = () => { const v = !on(); try { localStorage.setItem(KEY + (host ? 'trainer' : 'crew'), v ? '1' : '0'); } catch (e) {} if (v) boot(); sync(); EU.liveDraw(); };
  EU.musikInfo = () => ({ scene: timer ? now : null, state: ctx ? ctx.state : 'belum' });
  // Browser hanya mengizinkan suara setelah layar disentuh
  document.addEventListener('click', (e) => { const t = e.target; if (now || (t.closest && t.closest('[onclick*="hostLive"]'))) { if (on() || now === null) boot(); } }, true);
  document.addEventListener('visibilitychange', () => { sync(); if (!document.hidden && now && on()) boot(); });
})();
