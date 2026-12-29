// Pratinjau di samping chat: pemilih peran dan pengganti hal yang tidak bisa jalan di panel (kamera, konfirmasi, unduhan).
import * as server from './server.js';
const EU = window.EU, ready = server.start(), real = window.fetch.bind(window);
window.fetch = async (u, o) => { if (typeof u !== 'string' || !u.startsWith('/api/')) return real(u, o); await ready; return server.api(u, o || {}); };
EU.Store.snapshot = async () => null; // data contoh selalu mulai baru

window.confirm = (m) => { EU.toast('Pratinjau: otomatis disetujui. "' + String(m).split('\n')[0] + '"', 'info'); return true; };
const click = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () { if (this.download) return EU.toast('Unduhan tidak jalan di pratinjau.', 'info'); click.call(this); };
const camera = async () => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 480; let i = 0;
  const draw = () => { i++; x.drawImage(server.face(1, i % 20 === 0), Math.sin(i / 8) * 6, 0); }; draw();
  const s = c.captureStream(12), t = setInterval(() => { if (s.getTracks().every((k) => k.readyState === 'ended')) clearInterval(t); else draw(); }, 90); return s;
};
try { Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: camera } }); } catch (e) {}

document.addEventListener('DOMContentLoaded', () => {
  ['pw-btn', 'logout-btn'].forEach((i) => { EU.$(i).style.display = 'none'; });
  const s = document.createElement('select'); s.id = 'pv-role'; s.setAttribute('aria-label', 'Lihat sebagai');
  s.className = 'text-xs font-bold text-bkBlue bg-blue-50 border border-blue-100 px-3 py-2 rounded-lg min-w-0';
  s.innerHTML = '<option value="master">Lihat: Master Trainer</option><option value="manager">Lihat: Pengelola</option><option value="store">Lihat: Store Trainer</option><option value="crew">Lihat: Crew</option>';
  EU.$('pw-btn').before(s);
  let last = 'master';
  s.onchange = async () => {
    const to = s.value; s.disabled = true;
    try { await EU.Store.idle(); EU.closeLive(); EU.closeShow(); if (EU.$('presenter').childElementCount) EU.closePresenter(); EU.closeModal(); EU.Store.stop(); while (EU.Store._busy) await EU.Store._busy; server.as(to); history.replaceState(null, '', '#home'); const r = await EU.api('me'); await EU.enter(r.me, r.areas, null); last = to; scrollTo(0, 0); }
    catch (e) { s.value = last; server.as(last); EU.toast(e.message, 'error'); } finally { s.disabled = false; }
  };
});
EU.certPdf = EU.certPrint = () => EU.toast('Cetak dan unduh PDF tidak jalan di pratinjau. Di aplikasi asli keduanya jalan.', 'info');
