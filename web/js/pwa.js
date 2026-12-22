/* Elev-Up Manager — PWA: pasang di HP & pemberitahuan versi baru */
(function () {
  const EU = window.EU; let ask = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  EU.installUI = () => document.querySelectorAll('[data-install]').forEach((b) => { b.classList.toggle('hidden', standalone || !(ask || ios)); b.onclick = async () => {
    if (ask) { ask.prompt(); await ask.userChoice; ask = null; EU.installUI(); }
    else EU.toast('Di Safari: ketuk tombol Bagikan, lalu "Tambah ke Layar Utama".', 'info'); }; });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; EU.installUI(); });
  window.addEventListener('appinstalled', () => { ask = null; EU.installUI(); });
  EU.installUI();

  if (!('serviceWorker' in navigator)) return;
  // Versi baru tidak dipasang diam-diam, supaya isian yang sedang diketik tidak hilang.
  const offer = (w) => { const bar = EU.$('update-bar'); bar.classList.remove('hidden'); EU.$('update-btn').onclick = async () => { await EU.Store.idle(); navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('pasang'); }; };
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    const check = () => { if (!document.hidden) reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', check); setInterval(check, 30 * 60e3);
  }).catch(() => {});
})();
