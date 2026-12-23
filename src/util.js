export class Fail extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; } }
export const need = (ok, message, status = 400) => { if (!ok) throw new Fail(status, message); };

const te = new TextEncoder();
export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', te.encode(s)));
export const token = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const same = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length || !a) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// huruf yang mudah tertukar (0/O, 1/I/L) tidak dipakai
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const pick = (n) => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += ABC[b % 31]; return s; };
export const rint = (n) => { const lim = Math.floor(2 ** 32 / n) * n; let x; do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while (x >= lim); return x % n; };

// Semua outlet memakai "hari ini" WIB, bukan jam server (UTC) dan bukan jam HP crew.
const wib = (d = new Date()) => new Date(d.getTime() + 7 * 3600e3).toISOString();
export const today = () => wib().slice(0, 10);
export const nowLocal = () => wib().slice(0, 19);
// Absen dibuka 1 jam sebelum mulai sampai akhir hari itu; training yang lewat tengah malam sampai selesai. Jadwal lama tanpa jam: sepanjang harinya.
export const absenState = (s, now = Date.now()) => {
  const day = Date.parse(s.date + 'T00:00:00+07:00'), m = /^(\d\d):(\d\d)$/.exec(s.startTime || ''), start = day + (m ? (+m[1] * 60 + +m[2]) * 6e4 : 0);
  return now < (m ? start - 36e5 : day) ? 'early' : now >= Math.max(day + 864e5, m ? start + s.durationHours * 36e5 : 0) ? 'closed' : 'open';
};
