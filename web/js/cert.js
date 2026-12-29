/* Elev-Up Manager — Sertifikat: satu lembar A4 mendatar, digambar sebagai vektor supaya tajam di layar, di printer, dan di PDF */
(function () {
  const EU = window.EU, { esc, Store } = EU;
  const B = EU.BRAND, SANS = "'DM Sans',Arial,sans-serif", SERIF = "Lora,Georgia,serif";
  // warna kain, garis jahitan, bayangan simpul
  const CLOTH = { Putih: ['#FFFFFF', '#C9CED4', '#E3E7EB'], Kuning: [B.yellow, '#B98A00', '#D9A30B'], Merah: [B.red, '#8E2014', '#AB2A1B'], Hitam: ['#1E1E1E', '#6B6B6B', '#000000'] };
  const isBelt = (c) => c.certType === 'Verified Staff Belt';
  EU.certName = (c) => (isBelt(c) ? 'Sabuk ' + (c.belt || 'Putih') : c.certType);
  const longDate = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m ? `${+m[3]} ${['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][m[2] - 1]} ${m[1]}` : '-'; };

  // lebar tulisan diukur supaya nama dan judul yang panjang mengecil, bukan terpotong
  let pen; const width = (t, size, font) => { pen = pen || document.createElement('canvas').getContext('2d'); pen.font = font.replace('$', '100px'); return (pen.measureText(t).width / 100) * size; };
  const fit = (t, size, max, font) => { const w = width(t, size, font); return Math.round((w > max ? (size * max) / w : size) * 100) / 100; };
  const wrap = (t, size, max, font) => t.split(' ').reduce((l, w) => { const n = l[l.length - 1]; if (n && width(n + ' ' + w, size, font) > max) l.push(w); else l[l.length - 1] = n ? n + ' ' + w : w; return l; }, ['']);
  const T = (x, y, size, fill, t, o = {}) => `<text x="${x}" y="${y}" font-family="${o.serif ? SERIF : SANS}" font-size="${size}" font-weight="${o.w || 400}" fill="${fill}"${o.mid ? ' text-anchor="middle"' : ''}${o.sp ? ` letter-spacing="${o.sp}"` : ''}>${esc(t)}</text>`;
  const put = (svg, x, y) => svg.replace('<svg ', `<svg x="${x}" y="${y}" `);

  // sabuk yang melintang selebar kertas; titik 0,0 ada di tengah simpul
  const belt = (name, l, r) => {
    const [c, s, d] = CLOTH[name] || CLOTH.Putih, h = 13, st = `fill="none" stroke="${s}" stroke-width=".3" stroke-dasharray="1.6 1"`, ln = `fill="${c}" stroke="${s}" stroke-width=".35" stroke-linejoin="round"`;
    const tail = (k) => `<path d="M${-5 * k} 9L${6 * k} 9L${21 * k} 42L${10 * k} 46Z" ${ln}/><path d="M${-2 * k} 12L${11.8 * k} 43.6M${4.6 * k} 11L${18.8 * k} 41" ${st}/>`;
    return `<path d="M${l} 0H${r}V${h}H${l}Z" fill="${c}"/><path d="M${l} 0H${r}M${l} ${h}H${r}" stroke="${s}" stroke-width=".35"/><path d="M${l} 2H${r}M${l} 4.7H${r}M${l} 8.3H${r}M${l} 11H${r}" ${st}/>
      ${tail(-1)}${tail(1)}<path d="M-11 -1.5L7.5 -3Q11.5 -2.6 11.5 1L9.5 14.5Q9 17 5.5 17L-8 15.5Q-11 15 -11.5 11.5Z" ${ln}/><path d="M-11.2 6Q0 1 10.8 4.5L10 10Q0 6.5 -11.4 10.5Z" fill="${d}" stroke="${s}" stroke-width=".3"/>`;
  };

  // Semua ukuran dalam milimeter. Warnanya penuh sampai tepi kertas; isinya berjarak 18 mm dari tepi supaya aman di printer yang menyisakan pinggiran.
  // Susunannya mengikuti slide materi Bagi Kopi: latar biru, kotak oranye, kuning, merah, dan krem.
  const CREAM = '#FAF7F2', bodyF = `500 $ ${SANS}`, boldF = `800 $ ${SANS}`, nameF = `700 $ ${SERIF}`;
  const draw = (c, st, css = '') => {
    const x = 18, W = 261, kx = 239, by = 64, k = 1.55, sab = isBelt(c), title = EU.certName(c), name = String(st.name || ''), white = '#FFFFFF';
    const body = sab ? `telah memenuhi standar kompetensi ${title} dalam program pelatihan crew Bagi Kopi, serta berhak menyandang tingkat tersebut selama masa berlaku sertifikat ini.` : `telah memenuhi persyaratan sertifikasi ${c.certType} dalam program pelatihan crew Bagi Kopi, dan dinyatakan kompeten selama masa berlaku sertifikat ini.`;
    const house = (hx, hy, w) => `<path transform="translate(${hx} ${hy}) scale(${w / 156}) translate(-337 -514)" d="${EU.HOUSE}"/>`;
    const cy = 152, ch = 41, cw = 52, box = (i, fill, w = cw) => `<rect x="${x + i * (cw + 4)}" y="${cy}" width="${w}" height="${ch}" rx="2" fill="${fill}"/>`;
    const day = (i, fill, ink, label, iso) => { const [d, ...rest] = longDate(iso).split(' '), cx = x + i * (cw + 4) + 5; return box(i, fill) + T(cx, cy + 17, 15, ink, d, { w: 800, sp: -0.4 }) + T(cx, cy + 25.5, fit(rest.join(' '), 5, cw - 10, boldF), ink, rest.join(' '), { w: 800 }) + T(cx, cy + 35.5, 3.6, ink, label, { w: 500 }); };
    const nx = x + 2 * (cw + 4) + 5, sx = x + 3 * (cw + 4) + 7, sw = 79;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210" class="cert" role="img" aria-label="${esc(`Sertifikat ${title} untuk ${name}`)}">${css}
      <rect width="297" height="210" fill="${B.blue}"/>
      <g fill="${white}" fill-opacity=".055">${Array.from({ length: 11 }, (_, r) => Array.from({ length: 13 }, (_, i) => house(-8 + i * 25 + (r % 2 ? 12.5 : 0), -6 + r * 20.5, 14)).join('')).join('')}</g>
      ${put(EU.logo('h', white, 13), x, 15)}${T(x + W, 23.6, 4.2, white, 'Program Elev-Up, PT Bagi Kopi Indonesia', { w: 700 }).replace('<text ', '<text text-anchor="end" ')}
      ${T(x, 52, fit('Sertifikat ' + title, 20, W, boldF), white, 'Sertifikat ' + title, { w: 800, sp: -0.5 })}
      ${sab ? `<g transform="translate(${kx} ${by}) scale(${k})">${belt(c.belt, -kx / k - 1, (297 - kx) / k + 1)}</g>` : `<rect y="${by}" width="297" height="20.2" fill="${B.blueDark}"/><g fill="${white}">${house(kx - 24, by - 4, 48)}</g>`}
      ${T(x, 99, 4.4, white, 'Diberikan kepada', { w: 500 })}${T(x, 115.5, fit(name, 17, 184, nameF), white, name, { serif: 1, w: 700 })}
      ${T(x, 126, 4.6, white, [st.workType, 'Bagi Kopi ' + EU.outletName(st.outletId)].filter(Boolean).join(', '), { w: 800 })}
      ${wrap(body, 4.4, 180, bodyF).map((l, i) => T(x, 134 + i * 6.4, 4.4, white, l, { w: 500 })).join('')}
      ${day(0, B.orange, B.ink, 'Tanggal terbit', c.issued)}${day(1, B.yellow, B.ink, 'Berlaku sampai', c.expires)}
      ${box(2, B.red)}${T(nx, cy + 25.5, fit(c.id, 7, cw - 10, boldF), white, c.id, { w: 800 })}${T(nx, cy + 35.5, 3.6, white, 'Nomor sertifikat', { w: 500 })}
      ${box(3, CREAM, 93)}<path d="M${sx} ${cy + 25}H${sx + sw}" stroke="${B.ink}" stroke-width=".3"/>${c.by ? T(sx, cy + 31, fit(c.by, 4.6, sw, boldF), B.ink, c.by, { w: 800 }) : ''}${T(sx, cy + (c.by ? 36.5 : 31), 3.6, B.ink, c.byRole || 'Master Trainer', { w: 500 })}
    </svg>`;
  };

  const whose = (c) => EU.staffById(c.staffId);
  EU.certSvg = (c) => { const st = whose(c); return st ? draw(c, st) : ''; };
  const fonts = () => (document.fonts ? Promise.all(["700 20px Lora", "400 20px 'DM Sans'", "500 20px 'DM Sans'", "800 20px 'DM Sans'"].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve());

  // Unduh dan cetak hanya untuk Master Trainer dan pengelola; yang lain cukup melihat
  const canPrint = () => EU.state.role === 'master_trainer';
  EU.certActions = (id) => !canPrint() ? '' : `<div class="flex flex-wrap justify-center gap-2">${EU.btn('Unduh PDF', `EU.certPdf('${esc(id)}', this)`)}${EU.btn('Cetak', `EU.certPrint('${esc(id)}')`, 'bg-white border border-slate-300 hover:bg-slate-50')}</div>`;
  EU.openCert = async (id) => {
    const c = Store.get('certs', id); if (!c || !whose(c)) return; await fonts();
    EU.openModal('Sertifikat ' + EU.certName(c), `<div class="rounded-lg border border-slate-200 overflow-hidden">${EU.certSvg(c)}</div>${EU.certStatus(c) === 'Kedaluwarsa' ? '<p class="mt-3 text-xs font-semibold text-bkRed">Masa berlaku sertifikat ini sudah lewat.</p>' : ''}<p class="mt-3 text-[11px] text-slate-500">${canPrint() ? 'Cetak berwarna di kertas A4 mendatar (landscape), skala 100%.' : 'Butuh versi cetak? Minta ke Master Trainer.'}</p>`, EU.certActions(id) || EU.btn('Tutup', 'EU.closeModal()'), true);
  };

  EU.certPrint = async (id) => {
    if (!canPrint()) return;
    const c = Store.get('certs', id), old = EU.$('cert-print'); if (!c || !whose(c)) return; if (old) dispatchEvent(new Event('afterprint')); await fonts();
    const el = document.createElement('div'), css = document.createElement('style'), root = document.documentElement; el.id = 'cert-print'; el.innerHTML = EU.certSvg(c); css.textContent = '@page { size: A4 landscape; margin: 0 }';
    document.head.appendChild(css); document.body.appendChild(el); root.classList.add('print-cert'); const was = document.title; document.title = `Sertifikat ${EU.certName(c)} - ${whose(c).name}`;
    const done = () => { removeEventListener('afterprint', done); el.remove(); css.remove(); root.classList.remove('print-cert'); document.title = was; };
    addEventListener('afterprint', done); try { window.print(); } catch (e) { done(); EU.toast('Perangkat ini tidak bisa mencetak langsung. Pakai Unduh PDF.', 'warning'); }
  };

  // PDF: gambar 300 dpi, jadi hurufnya sama persis di perangkat mana pun
  const b64 = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error('Huruf gagal dimuat, cek koneksi internet.'); return r.blob(); }).then((b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.replace(/^data:[^;]*/, 'data:font/woff2')); r.onerror = no; r.readAsDataURL(b); }));
  let face = null;
  EU.certPdf = async (id, btn) => {
    if (!canPrint()) return;
    const c = Store.get('certs', id); if (!c || !whose(c)) return; const label = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Menyiapkan…'; }
    let url;
    try {
      await fonts(); await EU.loadLib('jspdf');
      face = face || `<style>${(await Promise.all([['DM Sans', 'dm-sans', '100 1000'], ['Lora', 'lora', '400 700']].map(async ([f, k, w]) => `@font-face{font-family:'${f}';font-weight:${w};src:url(${await b64(`fonts/${k}-latin-wght-normal.woff2`)}) format('woff2')}`))).join('')}</style>`;
      const svg = draw(c, whose(c), face).replace('<svg ', '<svg width="3508" height="2480" ');
      url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); const img = new Image(); img.src = url; await img.decode(); await new Promise((r) => setTimeout(r, 150)); // Safari butuh jeda untuk hurufnya
      const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 3508; cv.height = 2480; x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 3508, 2480); x.drawImage(img, 0, 0, 3508, 2480);
      const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); doc.addImage(cv.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 297, 210);
      doc.setProperties({ title: `Sertifikat ${EU.certName(c)} - ${whose(c).name}` }); doc.save(`Sertifikat ${EU.certName(c)} - ${whose(c).name}.pdf`.replace(/[\\/:*?"<>|]/g, ''));
    } catch (e) { EU.toast('PDF gagal dibuat: ' + ((e && e.message) || e), 'error'); }
    if (url) URL.revokeObjectURL(url); if (btn) { btn.disabled = false; btn.textContent = label; }
  };
})();
