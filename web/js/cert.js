/* Elev-Up Manager — Sertifikat: satu lembar A4 mendatar, digambar sebagai vektor supaya tajam di layar, di printer, dan di PDF */
(function () {
  const EU = window.EU, { esc, Store } = EU;
  const B = EU.BRAND, CO = 'PT Bagi Kopi Indonesia', SANS = "'DM Sans',Arial,sans-serif", SERIF = "Lora,Georgia,serif";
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

  // sabuk yang diikat melingkari panel biru
  const belt = (name, x, w, y) => {
    const [c, s, d] = CLOTH[name] || CLOTH.Putih, m = x + w / 2, h = 13, st = `fill="none" stroke="${s}" stroke-width=".3" stroke-dasharray="1.6 1"`, ln = `fill="${c}" stroke="${s}" stroke-width=".35" stroke-linejoin="round"`;
    const tail = (k) => `<path d="M${m - 5 * k} ${y + 9}L${m + 6 * k} ${y + 9}L${m + 21 * k} ${y + 42}L${m + 10 * k} ${y + 46}Z" ${ln}/><path d="M${m - 2 * k} ${y + 12}L${m + 11.8 * k} ${y + 43.6}M${m + 4.6 * k} ${y + 11}L${m + 18.8 * k} ${y + 41}" ${st}/>`;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><path d="M${x} ${y}H${x + w}M${x} ${y + h}H${x + w}" stroke="${s}" stroke-width=".35"/><path d="M${x} ${y + 2}H${x + w}M${x} ${y + 4.7}H${x + w}M${x} ${y + h - 4.7}H${x + w}M${x} ${y + h - 2}H${x + w}" ${st}/>
      ${tail(-1)}${tail(1)}<path d="M${m - 11} ${y - 1.5}L${m + 7.5} ${y - 3}Q${m + 11.5} ${y - 2.6} ${m + 11.5} ${y + 1}L${m + 9.5} ${y + h + 1.5}Q${m + 9} ${y + h + 4} ${m + 5.5} ${y + h + 4}L${m - 8} ${y + h + 2.5}Q${m - 11} ${y + h + 2} ${m - 11.5} ${y + h - 1.5}Z" ${ln}/><path d="M${m - 11.2} ${y + 6}Q${m} ${y + 1} ${m + 10.8} ${y + 4.5}L${m + 10} ${y + 10}Q${m} ${y + 6.5} ${m - 11.4} ${y + 10.5}Z" fill="${d}" stroke="${s}" stroke-width=".3"/>`;
  };

  // Semua ukuran dalam milimeter. Isi berjarak 9 mm dari tepi kertas, karena printer biasa tidak bisa mencetak sampai pinggir.
  const draw = (c, st, css = '') => {
    const px = 9, pw = 72, x = 97, W = 182, pat = 11, sab = isBelt(c), title = EU.certName(c), nameF = `700 $ Lora,Georgia,serif`, titleF = `800 $ 'DM Sans',Arial,sans-serif`, bodyF = `400 $ 'DM Sans',Arial,sans-serif`;
    const body = sab ? `telah memenuhi standar kompetensi ${title} dalam program pelatihan crew Bagi Kopi, serta berhak menyandang tingkat tersebut selama masa berlaku sertifikat ini.` : `telah memenuhi persyaratan sertifikasi ${c.certType} dalam program pelatihan crew Bagi Kopi, dan dinyatakan kompeten selama masa berlaku sertifikat ini.`;
    const name = String(st.name || ''), size = fit(name, 15, W, nameF), house = (hx, hy, k) => `<path transform="translate(${hx} ${hy}) scale(${k / 156}) translate(-337 -514)" d="${EU.HOUSE}"/>`;
    const cell = (cx, l, v) => T(cx, 141, 3, '#5B5E62', l) + T(cx, 147, fit(v, 4.4, 56, `700 $ 'DM Sans',Arial,sans-serif`), B.ink, v, { w: 700 });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210" class="cert" role="img" aria-label="${esc(`Sertifikat ${title} untuk ${name}`)}">${css}
      <defs><clipPath id="cp-${esc(c.id)}"><rect x="${px}" y="9" width="${pw}" height="192"/></clipPath></defs><rect width="297" height="210" fill="#FFFFFF"/>
      <g clip-path="url(#cp-${esc(c.id)})"><rect x="${px}" y="9" width="${pw}" height="192" fill="${B.blue}"/>
        <g fill="#FFFFFF" fill-opacity=".1">${Array.from({ length: 13 }, (_, r) => Array.from({ length: 5 }, (_, k) => house(px - 6 + k * 18 + (r % 2 ? 9 : 0), 5 + r * 15.5, pat)).join('')).join('')}</g>
        ${sab ? belt(c.belt, px, pw, 98) : ''}</g>
      ${put(EU.logo('v', '#FFFFFF', 38), px + pw / 2 - 22, 27)}
      ${sab ? '' : `<g fill="#FFFFFF">${house(px + pw / 2 - 19, 92, 38)}</g>`}
      ${T(px + pw / 2, 176, 3.4, '#FFFFFF', 'Program Elev-Up', { mid: 1 })}${T(px + pw / 2, 184, fit(title, 7.4, pw - 12, titleF), '#FFFFFF', title, { mid: 1, w: 800 })}
      <path d="M81 9H288V201H81" fill="none" stroke="${B.blue}" stroke-width=".5"/>
      ${T(x, 34, 4, B.blue, CO, { w: 700 })}
      ${T(x, 52, fit('Sertifikat ' + title, 13, W, titleF), B.ink, 'Sertifikat ' + title, { w: 800, sp: -0.25 })}
      ${T(x, 73, 4.2, '#5B5E62', 'Diberikan kepada')}${T(x, 89, size, B.blue, name, { serif: 1, w: 700 })}
      <path d="M${x} 95.5H${x + W}" stroke="${B.orange}" stroke-width=".7"/>
      ${T(x, 103, 4.2, B.ink, [st.workType, 'Bagi Kopi ' + EU.outletName(st.outletId)].filter(Boolean).join(', '), { w: 700 })}
      ${wrap(body, 4.2, W - 8, bodyF).map((l, i) => T(x, 113 + i * 6.4, 4.2, B.ink, l)).join('')}
      ${cell(x, 'Tanggal terbit', longDate(c.issued))}${cell(x + 61, 'Berlaku sampai', longDate(c.expires))}${cell(x + 122, 'Nomor sertifikat', c.id)}
      <path d="M${x} 180H${x + 66}" stroke="${B.ink}" stroke-width=".3"/>${c.by ? T(x, 185.5, fit(c.by, 4.2, 66, `700 $ 'DM Sans',Arial,sans-serif`), B.ink, c.by, { w: 700 }) : ''}${T(x, c.by ? 191 : 185.5, 3.6, '#5B5E62', c.byRole || 'Master Trainer')}
    </svg>`;
  };

  const whose = (c) => EU.staffById(c.staffId);
  EU.certSvg = (c) => { const st = whose(c); return st ? draw(c, st) : ''; };
  const fonts = () => (document.fonts ? Promise.all(["700 20px Lora", "400 20px 'DM Sans'", "800 20px 'DM Sans'"].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve());

  EU.certActions = (id) => `<div class="flex flex-wrap justify-center gap-2">${EU.btn('Unduh PDF', `EU.certPdf('${esc(id)}', this)`)}${EU.btn('Cetak', `EU.certPrint('${esc(id)}')`, 'bg-white border border-slate-300 hover:bg-slate-50')}</div>`;
  EU.openCert = async (id) => {
    const c = Store.get('certs', id); if (!c || !whose(c)) return; await fonts();
    EU.openModal('Sertifikat ' + EU.certName(c), `<div class="rounded-lg border border-slate-200 overflow-hidden">${EU.certSvg(c)}</div>${EU.certStatus(c) === 'Kedaluwarsa' ? '<p class="mt-3 text-xs font-semibold text-bkRed">Masa berlaku sertifikat ini sudah lewat.</p>' : ''}<p class="mt-3 text-[11px] text-slate-500">Cetak di kertas A4 mendatar (landscape), skala 100%.</p>`, EU.certActions(id), true);
  };

  EU.certPrint = async (id) => {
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
