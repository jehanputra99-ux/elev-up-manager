/* Elev-Up Manager — Slide asli: membaca tata letak PowerPoint (warna, kotak, huruf, gambar, tabel) dan menampilkannya seperti di Google Slides.
   Satuan: lebar slide = 1000. Bentuk data satu slide: { h, bg, e: [kotak] }
   kotak: { x, y, w, h, r putar, f warna|gradasi, l [warna, tebal], q sudut (-1 = lingkaran), d jalur bentuk, i gambar, c potongan, m cermin, t tulisan, b tabel } */
(function () {
  const EU = window.EU, { esc } = EU, W = 1000;
  const kids = (n, name) => (n ? [...n.children].filter((c) => !name || c.nodeName === name) : []);
  const kid = (n, ...path) => path.reduce((x, p) => x && kids(x, p)[0], n) || null;
  const at = (n, k) => (n ? n.getAttribute(k) : null), num = (v, d = 0) => (v == null || v === '' || isNaN(+v) ? d : +v), r1 = (v) => Math.round(v * 10) / 10;
  const drop = (o) => { Object.keys(o).forEach((k) => (o[k] == null || o[k] === false || o[k] === 0) && delete o[k]); return o; };

  // =================================================================== WARNA
  const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  const NAMED = { white: 'ffffff', black: '000000', red: 'ff0000', green: '008000', blue: '0000ff', yellow: 'ffff00', gray: '808080', orange: 'ffa500' };
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const a = Math.max(r, g, b), i = Math.min(r, g, b), l = (a + i) / 2, d = a - i; if (!d) return [0, 0, l]; const h = a === r ? (g - b) / d + (g < b ? 6 : 0) : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d / (1 - Math.abs(2 * l - 1)), l]; };
  const rgb = (h, s, l) => { const f = (n) => { const k = (n + h * 12) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const color = (box, C) => { // box: elemen yang berisi <a:srgbClr> dan sejenisnya
    const n = box && kids(box).find((c) => /Clr$/.test(c.nodeName)); if (!n) return null;
    let v = n.nodeName === 'a:srgbClr' ? at(n, 'val') : n.nodeName === 'a:sysClr' ? at(n, 'lastClr') || (at(n, 'val') === 'window' ? 'ffffff' : '000000') : n.nodeName === 'a:prstClr' ? NAMED[at(n, 'val')] || '000000'
      : n.nodeName === 'a:schemeClr' ? (at(n, 'val') === 'phClr' ? C.ph : C.theme[C.map[at(n, 'val')] || at(n, 'val')]) : null;
    if (!/^[0-9a-f]{6}/i.test(v || '')) return null;
    let c = [0, 2, 4].map((i) => parseInt(v.substr(i, 2), 16)), a = 1;
    kids(n).forEach((m) => { const x = num(at(m, 'val')) / 1e5; let q;
      if (m.nodeName === 'a:alpha') a = x; else if (m.nodeName === 'a:tint') c = c.map((y) => 255 - (255 - y) * x); else if (m.nodeName === 'a:shade') c = c.map((y) => y * x);
      else if (m.nodeName === 'a:lumMod' || m.nodeName === 'a:lumOff') { q = hsl(...c); q[2] = Math.max(0, Math.min(1, m.nodeName === 'a:lumMod' ? q[2] * x : q[2] + x)); c = rgb(...q); } });
    return '#' + c.map(hex2).join('') + (a < 0.995 ? hex2(a * 255) : '');
  };
  const isFill = (c) => ['a:noFill', 'a:solidFill', 'a:gradFill', 'a:blipFill', 'a:pattFill', 'a:grpFill'].includes(c.nodeName);
  const fill = (pr, C) => { // undefined = tidak diatur, null = tanpa warna
    const n = pr && kids(pr).find(isFill); if (!n) return undefined;
    if (n.nodeName === 'a:solidFill') return color(n, C); if (n.nodeName === 'a:pattFill') return color(kid(n, 'a:fgClr'), C); if (n.nodeName === 'a:grpFill') return C.grp || null;
    if (n.nodeName !== 'a:gradFill') return null;
    const st = kids(kid(n, 'a:gsLst'), 'a:gs').map((g) => [color(g, C), num(at(g, 'pos')) / 1000]).filter((g) => g[0]).sort((a, b) => a[1] - b[1]);
    return st.length < 2 ? (st[0] || [null])[0] : [kid(n, 'a:path') ? -1 : Math.round(num(at(kid(n, 'a:lin'), 'ang')) / 60000), ...st];
  };
  const line = (ln, C, def) => { if (!ln) return def || null; const f = fill(ln, C), w = at(ln, 'w'); if (f === null || (f === undefined && !def)) return null; const c = f === undefined ? def[0] : Array.isArray(f) ? f[1][0] : f; return [c, Math.max(0.6, r1(num(w, 9525) * C.k)), at(kid(ln, 'a:prstDash'), 'val') && at(kid(ln, 'a:prstDash'), 'val') !== 'solid' ? 1 : 0]; };

  // =================================================================== BENTUK (kotak 0..100, ditarik mengikuti ukuran)
  const poly = (...p) => 'M' + p.map((x) => x.map(r1).join(' ')).join('L') + 'Z';
  const PRESET = {
    triangle: () => poly([50, 0], [100, 100], [0, 100]), rtTriangle: () => poly([0, 0], [100, 100], [0, 100]), diamond: () => poly([50, 0], [100, 50], [50, 100], [0, 50]),
    parallelogram: (a) => poly([25 / a, 0], [100, 0], [100 - 25 / a, 100], [0, 100]), trapezoid: (a) => poly([25 / a, 0], [100 - 25 / a, 0], [100, 100], [0, 100]), hexagon: (a) => poly([25 / a, 0], [100 - 25 / a, 0], [100, 50], [100 - 25 / a, 100], [25 / a, 100], [0, 50]),
    pentagon: () => poly([50, 0], [100, 38], [81, 100], [19, 100], [0, 38]), homePlate: (a) => poly([0, 0], [100 - 50 / a, 0], [100, 50], [100 - 50 / a, 100], [0, 100]), chevron: (a) => poly([0, 0], [100 - 50 / a, 0], [100, 50], [100 - 50 / a, 100], [0, 100], [50 / a, 50]),
    rightArrow: (a) => poly([0, 25], [100 - 50 / a, 25], [100 - 50 / a, 0], [100, 50], [100 - 50 / a, 100], [100 - 50 / a, 75], [0, 75]), leftArrow: (a) => poly([100, 25], [50 / a, 25], [50 / a, 0], [0, 50], [50 / a, 100], [50 / a, 75], [100, 75]),
    downArrow: (a) => poly([25, 0], [75, 0], [75, 100 - 50 * a], [100, 100 - 50 * a], [50, 100], [0, 100 - 50 * a], [25, 100 - 50 * a]), upArrow: (a) => poly([25, 100], [75, 100], [75, 50 * a], [100, 50 * a], [50, 0], [0, 50 * a], [25, 50 * a]),
    star5: () => poly([50, 0], [62, 38], [100, 38], [69, 62], [81, 100], [50, 76], [19, 100], [31, 62], [0, 38], [38, 38]), mathPlus: () => poly([38, 12], [62, 12], [62, 38], [88, 38], [88, 62], [62, 62], [62, 88], [38, 88], [38, 62], [12, 62], [12, 38], [38, 38]),
  };
  const custom = (g) => { // <a:custGeom>
    let out = '';
    kids(kid(g, 'a:pathLst'), 'a:path').forEach((p) => {
      const w = num(at(p, 'w')) || 1, h = num(at(p, 'h')) || 1; let cx = 0, cy = 0; const P = (x, y) => r1((x / w) * 100) + ' ' + r1((y / h) * 100);
      kids(p).forEach((c) => {
        const pts = kids(c, 'a:pt').map((q) => [num(at(q, 'x')), num(at(q, 'y'))]), last = pts[pts.length - 1];
        if (c.nodeName === 'a:close') out += 'Z';
        else if (c.nodeName === 'a:arcTo') { const wr = num(at(c, 'wR')), hr = num(at(c, 'hR')), s = (num(at(c, 'stAng')) / 60000) * (Math.PI / 180), sw = (num(at(c, 'swAng')) / 60000) * (Math.PI / 180), ox = cx - wr * Math.cos(s), oy = cy - hr * Math.sin(s), n = Math.max(2, Math.ceil(Math.abs(sw) / 0.2)); for (let i = 1; i <= n; i++) { cx = ox + wr * Math.cos(s + (sw * i) / n); cy = oy + hr * Math.sin(s + (sw * i) / n); out += 'L' + P(cx, cy); } }
        else if (last) { out += { 'a:moveTo': 'M', 'a:lnTo': 'L', 'a:cubicBezTo': 'C', 'a:quadBezTo': 'Q' }[c.nodeName] + pts.map((q) => P(...q)).join(' '); [cx, cy] = last; }
      });
    });
    return out.length < 12000 && !/undefined/.test(out) ? out : '';
  };

  // =================================================================== TULISAN
  const FONT = (f, C) => (f === '+mj-lt' ? C.major : f === '+mn-lt' ? C.minor : f) || C.minor;
  const lvl = (lst, i) => kid(lst, `a:lvl${i + 1}pPr`) || (i === 0 && kid(lst, 'a:defPPr'));
  // chain: gaya dari yang paling umum (master) sampai yang paling khusus (kotak itu sendiri)
  const text = (body, C, chain, base) => {
    if (!body) return null; const bp = kid(body, 'a:bodyPr'), bps = [...(base.bodies || []), bp].filter(Boolean), battr = (k) => bps.map((b) => at(b, k)).filter((v) => v != null).pop();
    const fit = kid(bp, 'a:normAutofit') || (base.bodies || []).map((b) => kid(b, 'a:normAutofit')).filter(Boolean).pop(), scale = num(at(fit, 'fontScale'), 1e5) / 1e5, less = num(at(fit, 'lnSpcReduction')) / 1e5, auto = {};
    const all = [...chain, kid(body, 'a:lstStyle')].filter(Boolean); let any = false;
    const p = kids(body, 'a:p').map((n) => {
      const ppr = kid(n, 'a:pPr'), lv = Math.min(8, num(at(ppr, 'lvl'))), ps = [...all.map((l) => lvl(l, lv)), ppr].filter(Boolean), defs = ps.map((x) => kid(x, 'a:defRPr')).filter(Boolean);
      const pa = (k) => ps.map((x) => at(x, k)).filter((v) => v != null).pop(), pk = (...k) => ps.map((x) => kid(x, ...k)).filter(Boolean).pop();
      const run = (rp) => {
        const rs = [...defs, rp].filter(Boolean), ra = (k) => rs.map((x) => at(x, k)).filter((v) => v != null).pop(), f = rs.map((x) => fill(x, C)).filter((v) => v !== undefined).pop(), hl = color(kid(rp, 'a:highlight'), C), lt = rs.map((x) => at(kid(x, 'a:latin'), 'typeface')).filter(Boolean).pop();
        return drop({ s: r1(num(ra('sz'), 1800) * 127 * C.k * scale), c: (Array.isArray(f) ? f[1][0] : f) || base.color || color2(C, 'tx1'), f: FONT(lt || base.font, C), b: ra('b') === '1' || ra('b') === 'true' ? 1 : 0, i: ra('i') === '1' || ra('i') === 'true' ? 1 : 0, u: ra('u') && ra('u') !== 'none' ? 1 : 0, k: ra('strike') && ra('strike') !== 'noStrike' ? 1 : 0, g: r1(num(ra('spc')) * 127 * C.k), a: ra('cap') === 'all' ? 1 : 0, h: hl, v: Math.sign(num(ra('baseline'))) });
      };
      const r = []; kids(n).forEach((c) => { const t = c.nodeName === 'a:br' ? '\n' : c.nodeName === 'a:r' || c.nodeName === 'a:fld' ? kids(c, 'a:t').map((x) => x.textContent).join('') : ''; if (!t) return; if (t.trim()) any = true; r.push({ ...run(kid(c, 'a:rPr')), t: t.replace(/\v/g, '\n') }); });
      const end = run(kid(n, 'a:endParaRPr')), size = (r[0] || end).s, sp = (k) => { const s = pk(k), pt = at(kid(s, 'a:spcPts'), 'val'), pc = at(kid(s, 'a:spcPct'), 'val'); return pt != null ? r1(num(pt) * 127 * C.k * scale) : pc != null ? r1((num(pc) / 1e5) * size) : 0; };
      const ln = pk('a:lnSpc'), lnp = at(kid(ln, 'a:spcPct'), 'val'), lnt = at(kid(ln, 'a:spcPts'), 'val');
      const bu = ps.map((x) => kids(x).find((c) => /^a:bu(None|Char|AutoNum|Blip)$/.test(c.nodeName))).filter(Boolean).pop(); let b = null;
      if (bu && bu.nodeName !== 'a:buNone' && r.length) {
        const kind = bu.nodeName === 'a:buAutoNum' ? at(bu, 'type') || 'arabicPeriod' : ''; let ch = bu.nodeName === 'a:buChar' ? at(bu, 'char') : '•';
        if (kind) { const i = (auto[lv] = auto[lv] ? auto[lv] + 1 : num(at(bu, 'startAt'), 1)), v = /^alpha/.test(kind) ? String.fromCharCode((/Uc/.test(kind) ? 65 : 97) + ((i - 1) % 26)) : i; ch = /ParenBoth$/.test(kind) ? `(${v})` : v + (/ParenR$/.test(kind) ? ')' : /Plain$/.test(kind) ? '' : '.'); }
        else if (/wingding|symbol/i.test(at(pk('a:buFont'), 'typeface') || '')) ch = { 'ü': '✓', '§': '▪', 'Ø': '➢', q: '❑', v: '❖' }[ch] || '•';
        b = [ch, color(pk('a:buClr'), C) || (r[0] || end).c];
      }
      Object.keys(auto).forEach((k) => { if (+k > lv || (+k === lv && !(bu && bu.nodeName === 'a:buAutoNum'))) delete auto[k]; });
      return drop({ r, z: r.length ? 0 : size, a: { ctr: 'c', r: 'r', just: 'j' }[pa('algn')], n: r1(num(pa('marL')) * C.k), d: r1(num(pa('indent')) * C.k), l: lnt != null ? -r1(num(lnt) * 127 * C.k * scale) : Math.round((num(lnp, 1e5) / 1e5 - less) * 100) / 100, o: sp('a:spcBef'), e: sp('a:spcAft'), b });
    });
    if (!any) return null;
    const ins = ['tIns', 'rIns', 'bIns', 'lIns'].map((k, i) => r1(num(battr(k), i % 2 ? 91440 : 45720) * C.k));
    return drop({ p, m: ins, a: { ctr: 'c', b: 'b' }[battr('anchor')], x: battr('wrap') === 'none' ? 1 : 0, s: fit ? 1 : 0, v: { vert: 1, vert270: 2, eaVert: 1 }[battr('vert')] });
  };
  const color2 = (C, k) => '#' + (C.theme[C.map[k] || k] || '191919').toLowerCase();

  // =================================================================== BACA SATU FILE
  // zip dan pembantu XML datang dari pembaca materi. put(path) mengunggah gambar dan mengembalikan id-nya (null = tidak bisa).
  EU.artReader = async (zip, { xml, rels, put }) => {
    const cache = {}, load = async (p) => (cache[p] = cache[p] || (async () => { const f = zip.file(p); return f ? { path: p, doc: xml(await f.async('string')).documentElement, rels: await rels(zip, p) } : null; })());
    const pres = await load('ppt/presentation.xml'), sz = kid(pres.doc, 'p:sldSz'), cx = num(at(sz, 'cx'), 9144000), H = r1((num(at(sz, 'cy'), 5143500) / cx) * W), k = W / cx, base0 = kid(pres.doc, 'p:defaultTextStyle');
    const up = (part, type) => { const r = part && Object.values(part.rels).find((x) => x.type.endsWith('/' + type)); return r ? load(r.target) : null; };
    const theme = async (master) => {
      const t = await up(master, 'theme'), C = { theme: {}, map: {}, major: 'Arial', minor: 'Arial', k }; if (!t) return C;
      const el = kid(t.doc, 'a:themeElements'); kids(kid(el, 'a:clrScheme')).forEach((c) => { const x = kids(c)[0]; C.theme[c.nodeName.slice(2)] = at(x, 'lastClr') || at(x, 'val') || '000000'; });
      C.major = at(kid(el, 'a:fontScheme', 'a:majorFont', 'a:latin'), 'typeface') || 'Arial'; C.minor = at(kid(el, 'a:fontScheme', 'a:minorFont', 'a:latin'), 'typeface') || 'Arial';
      const m = kid(master.doc, 'p:clrMap'); if (m) [...m.attributes].forEach((a) => { C.map[a.name] = a.value; }); return C;
    };
    const phKey = (sp) => { const ph = kids(kids(sp)[0], 'p:nvPr').map((x) => kid(x, 'p:ph'))[0]; return ph ? { type: at(ph, 'type') || 'body', idx: at(ph, 'idx') } : null; };
    const same = (t) => ({ ctrTitle: 'title', subTitle: 'body', obj: 'body' }[t] || t);
    const findPh = (part, ph, byType) => part && [...part.doc.getElementsByTagName('p:sp')].find((s) => { const q = phKey(s); return q && (!byType && ph.idx != null ? q.idx === ph.idx : same(q.type) === same(ph.type)); });

    return async (path) => {
      const slide = await load(path); if (!slide) return null;
      const layout = await up(slide, 'slideLayout'), master = await up(layout, 'slideMaster'), C = await theme(master), out = { h: H, bg: '#ffffff', e: [] }, miss = { n: 0 };
      const img = async (part, blipFill) => { const id = at(kid(blipFill, 'a:blip'), 'r:embed'), r = id && part.rels[id]; return r ? put(r.target) : null; };
      const crop = (bf) => { const s = kid(bf, 'a:srcRect'), v = s && ['t', 'r', 'b', 'l'].map((q) => r1(num(at(s, q)) / 1000)); return v && v.some((x) => x) ? v : null; };
      for (const part of [slide, layout, master]) { const bg = part && kid(part.doc, 'p:cSld', 'p:bg'); if (!bg) continue; const pr = kid(bg, 'p:bgPr'), bf = kid(pr, 'a:blipFill'); if (bf) { const i = await img(part, bf); if (i) out.e.push({ x: 0, y: 0, w: W, h: H, i }); else miss.n++; } else { const c = pr ? fill(pr, C) : color(kid(bg, 'p:bgRef'), C); if (c) out.bg = c; } break; }

      const geom = (xf, T) => { // T: perubahan ukuran dari grup di luarnya
        const o = kid(xf, 'a:off'), e = kid(xf, 'a:ext'); if (!o || !e) return null;
        return { x: r1((T.x + (num(at(o, 'x')) - T.cx) * T.sx) * k), y: r1((T.y + (num(at(o, 'y')) - T.cy) * T.sy) * k), w: r1(num(at(e, 'cx')) * T.sx * k), h: r1(num(at(e, 'cy')) * T.sy * k), r: r1(num(at(xf, 'rot')) / 60000), fh: at(xf, 'flipH') === '1', fv: at(xf, 'flipV') === '1' };
      };
      const shape = async (n, part, T, own) => {
        const pr = kid(n, 'p:spPr'), ph = n.nodeName === 'p:sp' ? phKey(n) : null; if (ph && !own) return;
        if (ph && ['dt', 'ftr', 'sldNum', 'hdr'].includes(ph.type) && !kid(n, 'p:txBody')) return;
        const lp = ph && (findPh(layout, ph) || findPh(layout, ph, true)), mp = ph && findPh(master, ph, true), from = [mp, lp, n].filter(Boolean), g = from.map((s) => geom(kid(s, 'p:spPr', 'a:xfrm'), s === n ? T : ID)).filter(Boolean).pop(); if (!g) return;
        const st = kid(n, 'p:style'), ref = (q) => { const r = kid(st, q); return r && num(at(r, 'idx')) > 0 ? color(r, C) : null; }; let f = from.map((s) => fill(kid(s, 'p:spPr'), C)).filter((v) => v !== undefined).pop(); if (f === undefined) f = ref('a:fillRef');
        const lnRef = ref('a:lnRef'), ln = line(from.map((s) => kid(s, 'p:spPr', 'a:ln')).filter(Boolean).pop(), C, lnRef && [lnRef, Math.max(0.6, r1(9525 * k)), 0]);
        const pg = kid(pr, 'a:prstGeom') || from.map((s) => kid(s, 'p:spPr', 'a:prstGeom')).filter(Boolean).pop(), kind = at(pg, 'prst') || 'rect', cg = kid(pr, 'a:custGeom'), e = { x: g.x, y: g.y, w: g.w, h: g.h, r: g.r, f, l: ln };
        const adj = num((/val (-?\d+)/.exec(at(kids(kid(pg, 'a:avLst'), 'a:gd')[0], 'fmla') || '') || [])[1], 16667) / 1e5;
        if (cg) { e.d = custom(cg); if (g.fh || g.fv) e.m = (g.fh ? 1 : 0) + (g.fv ? 2 : 0); }
        else if (n.nodeName === 'p:cxnSp' || /^(line|straightConnector|bentConnector|curvedConnector)/.test(kind)) { e.d = g.fh !== g.fv ? 'M0 100L100 0' : 'M0 0L100 100'; e.f = null; e.w = Math.max(e.w, 0.1); e.h = Math.max(e.h, 0.1); }
        else if (/^(ellipse|flowChartConnector)$/.test(kind)) e.q = -1;
        else if (/round.*Rect|flowChartAlternateProcess|flowChartTerminator/i.test(kind)) e.q = r1(Math.min(0.5, kind === 'flowChartTerminator' ? 0.5 : /Callout/.test(kind) ? 0.16667 : adj) * Math.min(g.w, g.h));
        else if (PRESET[kind]) { e.d = PRESET[kind](Math.max(0.5, g.w / (g.h || 1))); if (g.fh || g.fv) e.m = (g.fh ? 1 : 0) + (g.fv ? 2 : 0); }
        const bf = kid(pr, 'a:blipFill') || (n.nodeName === 'p:pic' && kid(n, 'p:blipFill'));
        if (bf) { e.i = await img(part, bf); if (!e.i) { miss.n++; if (n.nodeName === 'p:pic') return; } e.c = crop(bf); if (g.fh || g.fv) e.m = (g.fh ? 1 : 0) + (g.fv ? 2 : 0); if (e.i && e.d) delete e.d; }
        if (n.nodeName === 'p:sp') {
          const tx = kid(master && master.doc, 'p:txStyles'), sty = ph ? kid(tx, same(ph.type) === 'title' ? 'p:titleStyle' : same(ph.type) === 'body' ? 'p:bodyStyle' : 'p:otherStyle') : null;
          const inh = [mp, lp].filter(Boolean).map((s) => kid(s, 'p:txBody')).filter(Boolean);
          e.t = text(kid(n, 'p:txBody'), C, [base0, sty, ...inh.map((b) => kid(b, 'a:lstStyle'))].filter(Boolean), { bodies: inh.map((b) => kid(b, 'a:bodyPr')).filter(Boolean), color: color(kid(st, 'a:fontRef'), C) });
        }
        if (Array.isArray(e.f) || e.f || e.l || e.i || e.t) out.e.push(drop(e));
      };
      const table = (n, T) => {
        const g = geom(kid(n, 'p:xfrm'), T), t = kid(n, 'a:graphic', 'a:graphicData', 'a:tbl'); if (!g) return; if (!t) { miss.n++; return; }
        const cols = kids(kid(t, 'a:tblGrid'), 'a:gridCol').map((c) => r1(num(at(c, 'w')) * k * T.sx));
        const b = kids(t, 'a:tr').map((tr) => [r1(num(at(tr, 'h')) * k * T.sy), kids(tr, 'a:tc').filter((c) => at(c, 'hMerge') !== '1' && at(c, 'vMerge') !== '1').map((c) => {
          const pr = kid(c, 'a:tcPr'), tb = text(kid(c, 'a:txBody'), C, [base0].filter(Boolean), {}); if (tb) { tb.m = ['marT', 'marR', 'marB', 'marL'].map((q, i) => r1(num(at(pr, q), i % 2 ? 91440 : 45720) * k)); const a = at(pr, 'anchor'); if (a === 'ctr') tb.a = 'c'; else if (a === 'b') tb.a = 'b'; delete tb.s; }
          return drop({ t: tb, f: fill(pr, C), l: ['a:lnT', 'a:lnR', 'a:lnB', 'a:lnL'].map((q) => line(kid(pr, q), C)), c: num(at(c, 'gridSpan')) > 1 ? num(at(c, 'gridSpan')) : 0, r: num(at(c, 'rowSpan')) > 1 ? num(at(c, 'rowSpan')) : 0 });
        })]);
        out.e.push({ x: g.x, y: g.y, w: g.w, h: g.h, b: { c: cols, r: b } });
      };
      const ID = { x: 0, y: 0, cx: 0, cy: 0, sx: 1, sy: 1 };
      const walk = async (tree, part, T, own) => {
        for (const n of kids(tree)) {
          if (at(kid(kids(n)[0], 'p:cNvPr'), 'hidden') === '1') continue;
          if (n.nodeName === 'p:grpSp') { const pr = kid(n, 'p:grpSpPr'), xf = kid(pr, 'a:xfrm'), o = kid(xf, 'a:off'), e = kid(xf, 'a:ext'), co = kid(xf, 'a:chOff'), ce = kid(xf, 'a:chExt'), sx = ce && num(at(ce, 'cx')) ? num(at(e, 'cx')) / num(at(ce, 'cx')) : 1, sy = ce && num(at(ce, 'cy')) ? num(at(e, 'cy')) / num(at(ce, 'cy')) : 1; const was = C.grp; C.grp = fill(pr, C) || was; await walk(n, part, o ? { x: T.x + (num(at(o, 'x')) - T.cx) * T.sx, y: T.y + (num(at(o, 'y')) - T.cy) * T.sy, cx: num(at(co, 'x')), cy: num(at(co, 'y')), sx: T.sx * sx, sy: T.sy * sy } : T, own); C.grp = was; }
          else if (n.nodeName === 'mc:AlternateContent') await walk(kid(n, 'mc:Fallback') || kid(n, 'mc:Choice'), part, T, own);
          else if (n.nodeName === 'p:graphicFrame') table(n, T);
          else if (['p:sp', 'p:pic', 'p:cxnSp'].includes(n.nodeName)) await shape(n, part, T, own);
        }
      };
      const shows = (p) => p && at(p.doc, 'showMasterSp') !== '0';
      if (shows(slide)) { if (shows(layout)) await walk(kid(master && master.doc, 'p:cSld', 'p:spTree'), master, ID, false); await walk(kid(layout && layout.doc, 'p:cSld', 'p:spTree'), layout, ID, false); }
      await walk(kid(slide.doc, 'p:cSld', 'p:spTree'), slide, ID, true);
      if (out.e.length > 400 || JSON.stringify(out).length > 120000) return { art: null, miss: 1 };
      return { art: out, miss: miss.n };
    };
  };

  // =================================================================== TAMPILKAN. Semua nilai diperiksa ulang di sini, karena isinya langsung jadi tampilan.
  const N = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(-9999, Math.min(9999, v)) : 0), px = (v) => N(v) + 'px';
  const K = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ? v : 'transparent');
  const paint = (f) => (Array.isArray(f) ? (N(f[0]) < 0 ? 'radial-gradient(circle,' : `linear-gradient(${N(f[0]) + 90}deg,`) + f.slice(1).map((s) => `${K(s && s[0])} ${N(s && s[1])}%`).join(',') + ')' : K(f));
  const SERIF = /georgia|times|lora|garamond|merriweather|playfair|cambria|serif|book|baskerville/i, MONO = /mono|courier|consolas/i;
  const family = (f) => { f = String(f || 'Arial').replace(/[^\w \-]/g, '').slice(0, 60); return `'${f}',${/^georgia$/i.test(f) ? "Gelasio,Georgia,serif" : MONO.test(f) ? 'monospace' : SERIF.test(f) ? 'Lora,Georgia,serif' : /^calibri$/i.test(f) ? 'Carlito,Arial,sans-serif' : 'Arial,Helvetica,sans-serif'}`; };
  const words = (t) => {
    const ps = (t.p || []).map((p) => {
      const r = (p.r || []).map((s) => `<span style="${s.i ? 'font-style:italic;' : ''}font-weight:${s.b ? 700 : 400};font-size:${px(s.v ? s.s * 0.65 : s.s)};font-family:${family(s.f)};color:${K(s.c)}${s.g ? `;letter-spacing:${px(s.g)}` : ''}${s.u || s.k ? `;text-decoration:${s.u ? 'underline ' : ''}${s.k ? 'line-through' : ''}` : ''}${s.a ? ';text-transform:uppercase' : ''}${s.h ? `;background:${K(s.h)}` : ''}${s.v ? `;vertical-align:${s.v > 0 ? 'super' : 'sub'}` : ''}">${esc(s.t)}</span>`).join('');
      const first = p.r && p.r[0], z = first ? Math.max(...p.r.map((s) => N(s.s))) : N(p.z), ind = N(p.d), b = p.b && first ? `<span style="display:inline-block;text-indent:0;min-width:${px(Math.max(0, -ind))};font-family:${family(first.f)};color:${K(p.b[1])}${first.b ? ';font-weight:700' : ''}">${esc(String(p.b[0]).slice(0, 6))}${ind < 0 ? '' : '&nbsp;'}</span>` : '';
      return `<p style="font-size:${px(z)};line-height:${N(p.l) < 0 ? px(-p.l) : Math.max(0.5, N(p.l || 1) * 1.17)};margin:${px(p.o)} 0 ${px(p.e)} ${px(p.n)};text-indent:${px(ind)}${p.a ? `;text-align:${{ c: 'center', r: 'right', j: 'justify' }[p.a] || 'left'}` : ''}">${b}${r || '&nbsp;'}</p>`;
    }).join('');
    return ps;
  };
  const box = (t) => `<div class="sl-t${t.s ? ' sl-fit' : ''}" style="padding:${(t.m || []).slice(0, 4).map(px).join(' ')};justify-content:${t.a === 'c' ? 'center' : t.a === 'b' ? 'flex-end' : 'flex-start'}${t.x ? `;white-space:pre;align-items:${{ c: 'center', r: 'flex-end' }[((t.p || [])[0] || {}).a] || 'flex-start'}` : ''}${t.v ? `;writing-mode:vertical-rl${t.v === 2 ? ';transform:rotate(180deg)' : ''}` : ''}"><div>${words(t)}</div></div>`;
  const border = (l) => (l ? `${px(l[1])} ${l[2] ? 'dashed' : 'solid'} ${K(l[0])}` : '0');
  const item = (e) => {
    const flip = e.m ? `transform:scale(${e.m & 1 ? -1 : 1},${e.m & 2 ? -1 : 1})` : '', round = e.q === -1 ? '50%' : px(e.q); let s = `left:${px(e.x)};top:${px(e.y)};width:${px(e.w)};height:${px(e.h)}${e.r ? `;transform:rotate(${N(e.r)}deg)` : ''}`, inn = '';
    if (e.b) return `<table class="sl-e sl-b" style="left:${px(e.x)};top:${px(e.y)};width:${px(e.w)}"><colgroup>${(e.b.c || []).map((c) => `<col style="width:${px(c)}">`).join('')}</colgroup>${(e.b.r || []).map(([h, cs]) => `<tr style="height:${px(h)}">${(cs || []).map((c) => `<td${c.c ? ` colspan="${N(c.c)}"` : ''}${c.r ? ` rowspan="${N(c.r)}"` : ''} style="background:${paint(c.f)};${['top', 'right', 'bottom', 'left'].map((d, i) => `border-${d}:${border((c.l || [])[i])}`).join(';')};vertical-align:${c.t && c.t.a === 'c' ? 'middle' : c.t && c.t.a === 'b' ? 'bottom' : 'top'};padding:${c.t ? (c.t.m || []).slice(0, 4).map(px).join(' ') : 0}">${c.t ? words(c.t) : ''}</td>`).join('')}</tr>`).join('')}</table>`;
    if (e.d) { const g = Array.isArray(e.f) ? (e.f[1] || [])[0] : e.f; inn = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="${flip}" aria-hidden="true"><path d="${String(e.d).replace(/[^MLCQZ\d. \-]/g, '')}" fill="${g ? K(g) : 'none'}"${e.l ? ` stroke="${K(e.l[0])}" stroke-width="${N(e.l[1])}"${e.l[2] ? ' stroke-dasharray="6 5"' : ''} vector-effect="non-scaling-stroke"` : ''}/></svg>`; }
    else s += `;border-radius:${round}${e.f ? `;background:${paint(e.f)}` : ''}${e.l ? `;border:${border(e.l)}` : ''}`;
    if (e.i) { const c = (e.c || [0, 0, 0, 0]).map(N), w = 100 / Math.max(0.01, 1 - (c[1] + c[3]) / 100), h = 100 / Math.max(0.01, 1 - (c[0] + c[2]) / 100); inn += `<div class="sl-i" style="border-radius:${round};${flip}"><img data-file="${esc(e.i)}" alt="" style="width:${w}%;height:${h}%;left:${(-c[3] * w) / 100}%;top:${(-c[0] * h) / 100}%"></div>`; }
    return `<div class="sl-e" style="${s}">${inn}${e.t ? box(e.t) : ''}</div>`;
  };
  EU.hasArt = (s) => !!(s && s.art && Array.isArray(s.art.e) && s.art.e.length);
  EU.artHtml = (a) => { const h = Math.max(300, Math.min(2500, N(a.h) || 562.5)); return `<div class="sl" data-h="${h}"><div class="sl-in" style="height:${h}px;background:${paint(a.bg)}">${a.e.slice(0, 400).map(item).join('')}</div></div>`; };
  // gambar yang dipakai satu slide
  EU.artFiles = (a) => (a && Array.isArray(a.e) ? a.e.map((e) => e.i).filter(Boolean) : []);
  // Pas-kan slide ke ruang yang ada, lalu kecilkan tulisan yang kepanjangan bila aslinya memang menyesuaikan kotak
  EU.fitArt = (root) => root.querySelectorAll('.sl').forEach((el) => {
    const stage = el.closest('.pz-stage'), inn = el.firstElementChild, h = +el.dataset.h, tall = stage && matchMedia('(orientation:portrait) and (max-width:700px)').matches; if (!stage || !stage.clientWidth) return;
    const k = Math.max(0.05, tall ? stage.clientWidth / W : Math.min(stage.clientWidth / W, stage.clientHeight / h)); el.style.width = W * k + 'px'; el.style.height = h * k + 'px'; inn.style.transform = `scale(${k})`;
    if (el.dataset.ok) return; el.dataset.ok = 1;
    el.querySelectorAll('.sl-fit').forEach((t) => { const c = t.firstElementChild, cs = getComputedStyle(t), room = t.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); const all = [...c.querySelectorAll('[style*="font-size"]')].map((x) => [x, parseFloat(x.style.fontSize)]);
      for (let z = 1; c.offsetHeight > room * 1.12 + 2 && z > 0.6;) { z -= 0.04; all.forEach(([x, s]) => { x.style.fontSize = s * z + 'px'; }); } });
  });
})();
