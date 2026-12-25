// =============================================================================
// IMAT ARENA — Bio 4.5: THẬN, NEPHRON & ĐIỀU HÒA ADH (giải phẫu thật)
// Ba khung nhìn: thận cắt dọc · nephron cận tủy · tế bào chính của ống góp.
// Thay module id 'nephron'; giữ id thanh trượt (anat-slider-adh, anat-slider-aldo)
// và khóa trạng thái adhLevel / aldoLevel (0–2) của bản cũ.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) { if (window.console) console.warn('[ANATOMY_DATA] Thiếu anatomy-live.js — giữ module Nephron cũ.'); return; }
  const { clamp, n1, mix, smooth, offset, track, num, part, blend } = A;
  const OXY = '#EF4444', WATER = '#38BDF8', NA = '#F97316', GLU = '#22C55E', K = '#A855F7', API = 'IMAT_NEPHRON';

  // ---------------------------------------------------------------------------
  // 1. MÔ HÌNH. a, d ∈ [0,1] là mức ADH, aldosterone. Tính tức thời, chưa bù trừ.
  // ---------------------------------------------------------------------------
  function kidney(gfr, a, d) {
    const g = gfr / 125, day = gfr * 1.44; // L/ngày
    const na = 0.006 * 10 ** (0.3 - 0.6 * d) * day * 140; // mmol Na⁺ thải/ngày
    const load = 564 * g + 2 * na; // mOsm chất tan thải/ngày
    const osm = 60 + 1140 * a ** 1.078, vol = load / osm;
    const cortical = Math.min(osm, 100 + 200 * Math.min(1, a * 1.6));
    return { gfr, day, osm, vol, ml: (vol * 1000) / 1440, na, water: 100 * (1 - vol / day), pgc: 45 + gfr / 12.5, net: gfr / 12.5, cortical, flows: [gfr, gfr * 0.33, gfr * 0.2] };
  }
  const urineColor = (osm) => blend('#FBF3C0', '#C77D0A', (osm - 60) / 1140);

  // ---------------------------------------------------------------------------
  // 2. NEPHRON CẬN TỦY
  // ---------------------------------------------------------------------------
  const G = [240, 130];
  const PCT = track([[188, 132], [164, 122], [146, 92], [112, 70], [80, 88], [82, 122], [114, 134], [146, 150], [142, 184], [106, 186], [72, 178], [56, 202], [74, 230], [108, 236], [124, 262], [126, 296]]);
  const DESC = track([[126, 292], [126, 400], [126, 510], [132, 566], [154, 590], [176, 568], [182, 520]]);
  const ASC = track([[182, 524], [182, 440], [184, 330], [192, 252], [226, 212], [274, 200], [300, 172], [304, 130], [300, 94]]);
  const DCT = track([[300, 96], [308, 62], [338, 46], [368, 62], [374, 96], [350, 118], [352, 150], [386, 160], [410, 138], [410, 102], [430, 72], [462, 80], [484, 104], [490, 132]]);
  const CD = track([[490, 122], [492, 200], [490, 340], [492, 500], [490, 660]]);
  const TUBE = [PCT, DESC, ASC, DCT, CD];
  // Hạt dịch lọc đi qua cả nephron; số hạt còn lại giảm theo nước đã tái hấp thu
  const SPEED = [1, 1.25, 1.1, 1, 1.3], LEN = TUBE.map((t, i) => t.total / SPEED[i]), SUM = LEN.reduce((x, y) => x + y, 0);
  const alongAll = (u) => { let s = u * SUM, i = 0; while (i < 4 && s > LEN[i]) s -= LEN[i++]; return [i, clamp(s / LEN[i], 0, 1)]; };
  const d = (t, step) => smooth(t.pts.filter((_, i) => i % (step || 3) === 0 || i === t.pts.length - 1));
  const side = (t, w) => smooth(offset(t.pts.filter((_, i) => i % 3 === 0 || i === t.pts.length - 1), w));
  // Ống cắt dọc: viền, biểu mô có vách tế bào và nhân, lòng ống
  function tubule(t, o) {
    const D = d(t);
    return `<path class="np-edge hl" d="${D}" stroke-width="${o.w + 3.4}"/><path d="${D}" class="np-epi" stroke="${o.epi}" stroke-width="${o.w}"/><path d="${D}" class="np-walls" stroke-width="${o.w}" stroke-dasharray="1.1 ${o.cell}"/>${o.nuc ? [-1, 1].map((k) => `<path d="${side(t, (k * (o.w + o.lumen)) / 4)}" class="np-nuc" stroke-width="${o.nuc}" stroke-dasharray="0 ${o.cell + 1.1}" stroke-dashoffset="${-(o.cell / 2)}"/>`).join('') : ''}${o.brush ? `<path d="${D}" class="np-brush" stroke-width="${o.lumen + 5}"/>` : ''}<path d="${D}" class="np-lumen" ${o.id || ''} stroke="${o.fill}" stroke-width="${o.lumen}"/>`;
  }
  const dot = (c, t, r) => `<g class="al-mol"><circle r="${r || 7.5}" fill="${c}" stroke="#1B2430" stroke-width="1"/>${t ? `<text y="3">${t}</text>` : ''}</g>`;
  const MOL = {
    w: `<g class="al-mol"><path d="M0 -6.5C4 -1.5 5.4 0.6 5.4 2.6A5.4 5.4 0 0 1 -5.4 2.6C-5.4 0.6 -4 -1.5 0 -6.5Z" fill="${WATER}" stroke="#075985" stroke-width="1"/></g>`,
    na: dot(NA, 'Na⁺', 8.6), cl: dot('#FDE68A', 'Cl⁻', 8.6), k: dot('#C084FC', 'K⁺', 8.2), g: `<g class="al-mol"><polygon points="0,-7 6,-3.5 6,3.5 0,7 -6,3.5 -6,-3.5" fill="${GLU}" stroke="#14532D" stroke-width="1"/></g>`, s: '<circle r="2.7" class="np-drop"/>'
  };
  // Vận chuyển qua thành ống: [bước, loại, đoạn, vị trí u, phía, từ, tới, mức]
  const always = () => 1, byAdh = () => st.a, byAldo = () => st.d;
  const FLUX = [];
  const put = (step, kind, seg, us, sgn, from, to, rate) => us.forEach((u) => [0, 0.5].forEach((ph) => { const p = TUBE[seg].at(u), n = (p[2] * Math.PI) / 180, v = [Math.sin(n) * sgn, -Math.cos(n) * sgn]; FLUX.push({ step, kind, rate, ph: ph + u * 1.7, a: [p[0] + v[0] * from, p[1] + v[1] * from], b: [p[0] + v[0] * to, p[1] + v[1] * to] }); }));
  put(1, 'g', 0, [0.1, 0.3, 0.5], 1, 2, 30, always); put(1, 'na', 0, [0.2, 0.44, 0.66], -1, 2, 30, always); put(1, 'w', 0, [0.15, 0.36, 0.58, 0.8], 1, 2, 28, always);
  put(2, 'w', 1, [0.12, 0.28, 0.44, 0.6], 1, 0, 32, always); put(2, 'w', 1, [0.2, 0.36, 0.52], -1, 0, 26, always);
  put(2, 'na', 2, [0.14, 0.3, 0.46], 1, 2, 32, always); put(2, 'cl', 2, [0.22, 0.38, 0.52], 1, 2, 32, always); put(2, 'na', 2, [0.26], -1, 2, 24, always);
  put(3, 'na', 3, [0.2, 0.46, 0.7], 1, 2, 30, byAldo); put(3, 'k', 3, [0.3, 0.58, 0.82], -1, 28, 2, byAldo);
  put(3, 'w', 4, [0.3, 0.42, 0.54, 0.66, 0.78, 0.9], 1, 4, 44, byAdh); put(3, 'w', 4, [0.36, 0.48, 0.6, 0.72, 0.84], -1, 4, 44, byAdh);
  const AQP = Array.from({ length: 10 }, (_, i) => { const u = 0.27 + i * 0.068, k = i % 2 ? 1 : -1, p = CD.at(u); return [p[0] + k * 14, p[1]]; });
  const R0 = A.rng(5), SEED = Array.from({ length: 96 }, () => R0()), FILT = Array.from({ length: 26 }, () => ({ a: R0() * Math.PI * 2, t: R0(), h: R0(), k: R0() }));

  // Búi mao mạch cầu thận: các quai cuộn quanh cực mạch bên phải
  const TUFT = [[[282, 112], [262, 92], [236, 92], [222, 108], [236, 122], [262, 120], [280, 126]], [[282, 116], [250, 104], [212, 112], [204, 130], [222, 142], [250, 132], [280, 134]], [[280, 130], [252, 140], [218, 148], [214, 160], [236, 166], [260, 154], [282, 142]], [[282, 124], [268, 106], [250, 112], [238, 134], [252, 150], [270, 146], [284, 146]]];
  const PERI = ['M322 158C300 206 250 224 202 214C168 206 158 206 128 208C92 210 78 156 58 146C40 128 50 66 96 48C140 34 176 60 184 96', 'M202 214C186 188 176 176 160 168C140 160 100 158 92 150C76 144 100 104 118 100C134 100 160 116 166 146', 'M322 158C334 134 326 96 334 82C346 30 396 28 420 54C448 40 480 52 510 92C520 130 470 170 430 176C396 188 350 180 326 176', 'M334 82C352 86 356 92 360 100M392 60C394 90 386 120 372 138C390 134 430 120 440 98'];
  const VASA = 'M322 160C334 190 300 224 262 244C240 262 236 300 236 360V530C236 584 272 584 272 530V360C272 310 288 276 322 254C340 244 352 240 366 238';
  const RUNGS = [320, 380, 440, 500].map((y) => `M236 ${y}C246 ${y + 9} 262 ${y - 7} 272 ${y + 3}`).join('');

  function nephronSvg(quiz) {
    return `<g clip-path="url(#np-lens)">
      <rect x="30" y="0" width="540" height="640" class="np-cortex"/>
      ${part('interstitium', '<path class="hlf" d="M30 238C120 226 200 246 300 238C400 230 500 246 570 236V640H30Z" fill="url(#np-med)"/>')}
      <g pointer-events="none"><path class="np-stri" d="M60 262V640M90 262V640M330 262V640M362 262V640M396 262V640M430 262V640M548 262V640"/><path class="np-border" d="M30 238C120 226 200 246 300 238C400 230 500 246 570 236"/></g>
      ${part('vessels', '<path class="np-vein hl" stroke-width="13" d="M570 256C500 262 430 264 392 257C360 250 351 226 351 190C350 120 353 60 350 -10"/><path class="np-art hl" stroke-width="12" d="M570 238C500 244 430 246 380 239C344 232 333 212 333 176C332 120 336 60 332 -10"/>')}
      ${part('peritubular', PERI.map((p) => `<path class="al-hit" stroke-width="14" d="${p}"/><path class="np-peri hl" d="${p}"/>`).join(''))}
      ${part('vasa_recta', `<path class="al-hit" stroke-width="18" d="${VASA}"/><path class="np-vasa hl" stroke="url(#np-vr)" d="${VASA}"/><path class="np-vasa" stroke="#A855F7" style="stroke-width:3" d="${RUNGS}"/>`)}
      ${part('pct', tubule(PCT, { w: 25, lumen: 8, cell: 9, nuc: 4.6, brush: 1, epi: 'var(--np-pct)', fill: 'var(--np-f0)' }))}
      ${part('desc_limb', `<path class="al-hit" stroke-width="26" d="${d(DESC)}"/>${tubule(DESC, { w: 12, lumen: 7.4, cell: 17, epi: 'var(--np-thin)', fill: 'url(#np-loop)' })}`)}
      ${part('asc_limb', tubule(ASC, { w: 21, lumen: 9, cell: 10, nuc: 4.2, epi: 'var(--np-tal)', fill: 'url(#np-loop2)' }))}
      ${part('collecting', `<path class="np-edge hl" stroke-width="22" d="M584 108C556 110 520 128 494 156"/><path class="np-epi" stroke="var(--np-cd)" stroke-width="18" d="M584 108C556 110 520 128 494 156"/><path class="np-lumen" stroke="var(--np-f0)" stroke-width="8" d="M584 108C556 110 520 128 494 156"/>${tubule(CD, { w: 38, lumen: 18, cell: 13, nuc: 5.4, epi: 'var(--np-cd)', fill: 'url(#np-cdg)' })}`)}
      ${part('dct', tubule(DCT, { w: 23, lumen: 11, cell: 10, nuc: 4.4, epi: 'var(--np-dct)', fill: 'var(--np-f1)' }))}
      ${part('bowman', `<circle cx="${G[0]}" cy="${G[1]}" r="53" class="np-bow hl"/><circle cx="${G[0]}" cy="${G[1]}" r="47" class="np-space hlf"/><path d="M196 122L178 126V138L196 142Z" class="np-space"/><circle cx="${G[0]}" cy="${G[1]}" r="50" class="np-bnuc"/>`)}
      ${part('glomerulus', `<ellipse cx="243" cy="129" rx="39" ry="38" class="al-hitf"/>${TUFT.map((p) => `<path class="np-podo" d="${smooth(p)}"/>`).join('')}${TUFT.map((p) => `<path class="np-tuftw hl" d="${smooth(p)}"/><path class="np-tuft" d="${smooth(p)}"/>`).join('')}`)}
      ${part('efferent', '<path class="np-artw hl" data-eff d="M280 142C296 148 312 146 322 160"/><path class="np-arti np-eff" d="M276 141C296 148 312 146 324 163"/>')}
      ${part('afferent', '<path class="np-artw hl" data-affw d="M334 100C316 100 298 104 282 116"/><path class="np-arti" data-aff d="M335 99C316 100 298 104 278 118"/>')}
      ${part('jga', '<circle cx="300" cy="128" r="9" class="al-hitf"/><path class="np-mac hl" d="M296 118C302 120 304 140 298 144" /><circle cx="292" cy="126" r="3.4" class="np-jg"/><circle cx="300" cy="112" r="3.4" class="np-jg"/><circle cx="310" cy="109" r="3.4" class="np-jg"/>')}
      ${part('aquaporin', `<g data-aqp>${AQP.map(([x, y]) => `<g transform="translate(${n1(x)} ${n1(y)})"><rect x="-13" y="-14" width="26" height="28" class="al-hitf"/><path d="M-6 -8C-2 -4 -2 4 -6 8M6 -8C2 -4 2 4 6 8" class="np-aqp hl"/></g>`).join('')}</g>`)}
      <g data-fluid pointer-events="none">${MOL.s.repeat(SEED.length)}</g><g data-filt pointer-events="none">${FILT.map((f, i) => (i % 4 === 0 ? MOL.g : i % 4 === 1 ? MOL.na : MOL.w)).map((m) => `<g>${m}</g>`).join('')}</g>
      <g data-flux pointer-events="none">${FLUX.map((f) => `<g>${MOL[f.kind]}</g>`).join('')}</g>
      <g data-blood pointer-events="none">${'<ellipse rx="4.4" ry="3" class="np-rbc"/>'.repeat(26)}</g>
      ${quiz ? '' : `<g class="np-osm" pointer-events="none">${[[268, 300], [376, 600], [484, 900], [584, 1200]].map(([y, v]) => `<path d="M34 ${y + 5}H50"/><text x="36" y="${y}">${v}</text>`).join('')}</g>`}
      </g><rect x="30" y="2" width="540" height="636" rx="26" class="np-frame"/>
      ${quiz ? '' : `<g class="np-zoom" role="button" tabindex="0" aria-label="Phóng to tế bào ống góp" onclick="${API}.setView('cell')" onkeydown="if(event.key==='Enter')${API}.setView('cell')"><circle cx="478" cy="430" r="25"/><path d="M460 448L442 466"/></g><g class="al-tag" pointer-events="none"><text x="440" y="614" data-al-out="tagU"></text></g>${A.tag(404, 24, 'Cortex · Vỏ thận')}${A.tag(372, 300, 'Medulla · Tủy thận')}`}`;
  }

  // ---------------------------------------------------------------------------
  // 3. THẬN CẮT DỌC (coronal) & TẾ BÀO CHÍNH ỐNG GÓP
  // ---------------------------------------------------------------------------
  const OUT = [[330, 34], [250, 36], [168, 78], [116, 160], [96, 270], [98, 370], [124, 470], [184, 552], [262, 592], [338, 588], [394, 544], [404, 478], [372, 420], [346, 366], [340, 310], [346, 254], [374, 198], [402, 142], [388, 80]];
  const HILUM = [322, 312];
  const PYR = [[296, 92], [208, 122], [156, 206], [138, 306], [154, 406], [206, 496], [294, 532]].map((b, i) => {
    const apex = mix(b, HILUM, 0.6), dx = apex[0] - b[0], dy = apex[1] - b[1], l = Math.hypot(dx, dy), n = [-dy / l, dx / l], w = 41, B = [-1, 1].map((k) => [b[0] + n[0] * w * k, b[1] + n[1] * w * k]), back = [b[0] - (dx / l) * 17, b[1] - (dy / l) * 17], tip = [-1, 1].map((k) => [apex[0] + n[0] * 8 * k, apex[1] + n[1] * 8 * k]);
    return { b, apex, n, u: [dx / l, dy / l], d: smooth([B[0], back, B[1], mix(B[1], tip[1], 0.55), tip[1], [apex[0] + (dx / l) * 7, apex[1] + (dy / l) * 7], tip[0], mix(B[0], tip[0], 0.55)], true), rays: [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((k) => `M${A.pt([b[0] + n[0] * w * k * 0.95, b[1] + n[1] * w * k * 0.95])}L${A.pt([apex[0] + n[0] * 7 * k, apex[1] + n[1] * 7 * k])}`).join(''), arc: smooth([B[0], [b[0] - (dx / l) * 21, b[1] - (dy / l) * 21], B[1]]) };
  });
  
  const CALYX = PYR.map((p) => `M${A.pt([p.apex[0] + p.u[0] * 4, p.apex[1] + p.u[1] * 4])}Q${A.pt([p.apex[0] + p.u[0] * 34, p.apex[1] + p.u[1] * 34])} ${A.pt(mix(p.apex, [350, 314], 0.92))}`);
  const COLS = PYR.slice(0, 6).map((p, i) => { const m = mix(p.b, PYR[i + 1].b, 0.5), dx = HILUM[0] - m[0], dy = HILUM[1] - m[1]; return { m: [m[0] - dx * 0.05, m[1] - dy * 0.05], in: [m[0] + dx * 0.62, m[1] + dy * 0.62] }; });
  const RA = 'M610 262C540 258 470 262 424 280C398 290 372 296 352 300', RV = 'M610 306C540 302 470 306 428 312C400 316 376 326 354 330';
  function kidneySvg(quiz) {
    const tree = (dx, dy) => COLS.map((c) => `M${A.pt([360 + dx, 312 + dy])}Q${A.pt(mix([350, 312], c.in, 0.6))} ${A.pt([c.in[0] + dx * 0.5, c.in[1] + dy * 0.5])}L${A.pt([c.m[0] + dx * 0.5, c.m[1] + dy * 0.5])}`).join('');
    const q = PYR[3];
    return `${part('capsule', `<path class="np-caps hl" d="${smooth(OUT, true)}"/>`)}
      ${part('cortex', `<path class="np-kcortex hlf" d="${smooth(offset(OUT, 1, true)[3][0] > OUT[3][0] ? offset(OUT, 5, true) : offset(OUT, -5, true), true)}"/><path class="np-gran" d="${smooth(offset(OUT, offset(OUT, 1, true)[3][0] > OUT[3][0] ? 18 : -18, true), true)}"/>`)}
      <path class="np-fat" d="M306 172C340 176 366 214 356 256C352 300 352 330 358 368C372 410 352 446 312 452C276 430 252 380 250 314C250 250 270 196 306 172Z" pointer-events="none"/>
      ${part('pyramid', PYR.map((p) => `<path class="np-pyr hl" d="${p.d}"/><path class="np-ray" d="${p.rays}"/>`).join(''))}
      ${part('calyx', CALYX.map((c) => `<path class="np-calw hl" d="${c}"/>`).join('') + CALYX.map((c) => `<path class="np-cal" d="${c}"/>`).join('') + PYR.map((p) => { const w = (k, f) => [p.apex[0] + p.n[0] * k + p.u[0] * f, p.apex[1] + p.n[1] * k + p.u[1] * f]; return `<path class="np-cup hl" d="M${A.pt(w(-17, -9))}Q${A.pt(w(-14, 12))} ${A.pt(w(0, 13))}Q${A.pt(w(14, 12))} ${A.pt(w(17, -9))}"/>`; }).join(''))}
      ${part('renal_vein', `<path class="np-kv hl" d="${tree(4, 8)}"/><path class="np-kvw hl" d="${RV}"/><path class="np-kvl" d="${RV}"/>`)}
      ${part('pelvis', '<path class="np-pel hl" d="M322 262C344 268 356 286 372 296C400 304 428 322 440 352C446 372 436 384 422 378C408 366 392 354 372 350C352 352 340 366 320 368C332 344 338 330 336 314C336 296 332 280 322 262Z"/>')}
      ${part('ureter', `<path class="np-urw hl" d="M426 352C436 390 432 440 426 500C422 560 428 610 430 670"/><path class="np-url" d="M424 350C436 390 432 440 426 500C422 560 428 610 430 670"/>`)}
      ${part('renal_artery', `<path class="np-ka hl" d="${tree(-4, -8)}${PYR.map((p) => p.arc).join('')}"/><path class="np-kaw hl" d="${RA}"/><path class="np-kal" d="${RA}"/>`)}
      <g data-kblood pointer-events="none">${'<ellipse rx="5" ry="3.4" class="np-rbc"/>'.repeat(16)}</g><g data-urine pointer-events="none">${'<circle r="4.6" class="np-udrop"/>'.repeat(18)}</g>
      ${quiz ? '' : `<g class="np-zoom" role="button" tabindex="0" aria-label="Phóng to một nephron" onclick="${API}.setView('nephron')" onkeydown="if(event.key==='Enter')${API}.setView('nephron')"><path class="np-mini" d="M112 292c-6 0 -6 9 0 9s8 5 14 3L192 306c9 1 9 8 0 8L128 314"/><circle cx="146" cy="304" r="46"/><path d="M114 338L88 366"/></g>`}`;
  }
  const CELLS = [[170, 20], [170, 222], [170, 424]], SLOTS = Array.from({ length: 12 }, (_, i) => ({ y: 52 + Math.floor(i / 4) * 202 + (i % 4) * 44, x0: 206 + ((i * 37) % 52), y0: 66 + Math.floor(i / 4) * 202 + ((i * 61) % 122) }));
  function cellSvg() {
    const cell = ([x, y]) => `<path class="np-pcell" d="${smooth([[x, y + 6], [x + 4, y + 50], [x - 2, y + 100], [x + 4, y + 150], [x, y + 190], [x + 60, y + 196], [x + 180, y + 192], [x + 224, y + 188], [x + 220, y + 140], [x + 226, y + 96], [x + 220, y + 50], [x + 224, y + 6], [x + 160, y + 1], [x + 60, y - 1]], true)}"/>`;
    return `<g clip-path="url(#np-lens)"><rect x="30" y="0" width="540" height="640" class="np-inter"/>
      ${part('cd_lumen', '<path class="np-cdl hlf" data-lumen d="M30 0H172V640H30Z"/>')}
      ${part('principal', CELLS.map(cell).join('') + CELLS.map(([x, y]) => `<circle cx="${x + 128}" cy="${y + 112}" r="31" class="np-nucl"/><circle cx="${x + 136}" cy="${y + 104}" r="8" class="np-nucleo"/>`).join('') + CELLS.map(([x, y]) => `<path class="np-tight" d="M${x + 2} ${y + 194}h34"/>`).join(''))}
      <path class="np-bm" d="M400 0C396 200 404 420 400 640"/>
      ${part('vasa_recta', '<path class="np-capw hl" d="M516 -10C508 200 524 420 514 650"/><path class="np-capl" d="M516 -10C508 200 524 420 514 650"/>', true)}
      ${part('enac', CELLS.map(([x, y]) => `<g transform="translate(${x + 2} ${y + 176})"><rect x="-20" y="-16" width="40" height="32" class="al-hitf"/><path class="np-enac hl" d="M-13 -9H13M-13 9H13"/></g>`).join(''))}
      ${part('na_k_pump', CELLS.map(([x, y]) => `<g transform="translate(${x + 222} ${y + 152})"><circle r="17" class="np-pump hl"/><text y="4" class="np-atp">ATP</text></g>`).join(''))}
      ${part('v2', CELLS.map(([x, y]) => `<g transform="translate(${x + 222} ${y + 48})"><rect x="-20" y="-20" width="44" height="40" class="al-hitf"/><path class="np-v2 hl" d="M-12 -10C0 -14 2 -4 -4 0C2 4 0 14 -12 10M14 -12C6 -8 6 8 14 12"/></g>`).join(''))}
      <g data-adh pointer-events="none">${CELLS.map(([x, y]) => `<g transform="translate(${x + 238} ${y + 48})"><path d="M-7 0L-1 -7L7 -4L7 4L-1 7Z" class="np-adh"/></g>`).join('')}${CELLS.map(([x, y]) => `<path class="np-camp" d="M${x + 206} ${y + 48}C${x + 160} ${y + 40} ${x + 110} ${y + 46} ${x + 70} ${y + 60}"/><text x="${x + 140}" y="${y + 36}" class="np-ctext">cAMP</text>`).join('')}</g>
      ${part('aqp3', CELLS.flatMap(([x, y]) => [84, 118].map((k) => `<g transform="translate(${x + 224} ${y + k})"><rect x="-16" y="-15" width="32" height="30" class="al-hitf"/><path d="M-9 -8C-3 -4 -3 4 -9 8M9 -8C3 -4 3 4 9 8" class="np-aqp np-aqp3 hl"/></g>`)).join(''))}
      ${part('aquaporin', `<g data-ves>${SLOTS.map(() => '<g><circle r="13" class="np-ves"/><rect x="-14" y="-14" width="28" height="28" class="al-hitf"/><path d="M-9 -8C-3 -4 -3 4 -9 8M9 -8C3 -4 3 4 9 8" transform="rotate(90)" class="np-aqp hl"/></g>').join('')}</g>`)}
      <g data-cw pointer-events="none">${`<g>${MOL.w}</g>`.repeat(36)}</g><g data-cna pointer-events="none">${`<g>${MOL.na}</g>`.repeat(9)}</g><g data-ck pointer-events="none">${`<g>${MOL.k}</g>`.repeat(6)}</g>
      <g data-cb pointer-events="none">${'<ellipse rx="12" ry="19" class="np-rbc"/>'.repeat(6)}</g></g><rect x="30" y="2" width="540" height="636" rx="26" class="np-frame"/>`;
  }

  const VIEWS = [['kidney', 'Kidney', 'Thận cắt dọc'], ['nephron', 'Nephron', 'Đơn vị thận'], ['cell', 'Collecting duct cell', 'Tế bào ống góp & AQP2']];
  const LABELS = {
    kidney: [
      ['s', 60, 'Renal capsule', 'Bao thận', [168, 76]], ['s', 140, 'Renal cortex', 'Vỏ thận', [140, 160]], ['s', 230, 'Medullary pyramid', 'Tháp tủy thận', [178, 222]], ['s', 420, 'Nephron (tap to zoom)', 'Nephron (chạm để phóng)', [116, 334]], ['s', 510, 'Renal papilla', 'Nhú thận', [248, 354]],
      ['e', 60, 'Interlobar artery', 'Động mạch gian thùy', [264, 148]], ['e', 150, 'Calyx', 'Đài thận', [312, 230]], ['e', 236, 'Renal artery', 'Động mạch thận', [540, 260]], ['e', 344, 'Renal vein', 'Tĩnh mạch thận', [540, 306]], ['e', 424, 'Renal pelvis', 'Bể thận', [404, 340]], ['e', 540, 'Ureter', 'Niệu quản', [428, 530]]
    ],
    nephron: [
      ['s', 40, 'Proximal tubule (PCT)', 'Ống lượn gần', [90, 82]], ['s', 120, 'Peritubular capillary', 'Mao mạch quanh ống', [50, 132]], ['s', 350, 'Descending limb', 'Nhánh xuống: thấm nước', [124, 356]], ['s', 440, 'Ascending limb', 'Nhánh lên: bơm muối', [182, 430]], ['s', 530, 'Vasa recta', 'Mạch thẳng', [236, 500]], ['s', 612, 'Loop of Henle', 'Quai Henle', [154, 592]],
      ['e', 40, 'Distal tubule (DCT)', 'Ống lượn xa', [430, 72]], ['e', 104, 'Afferent arteriole', 'Tiểu ĐM đến (rộng)', [320, 99]], ['e', 168, 'Efferent arteriole', 'Tiểu ĐM đi (hẹp)', [314, 150]], ['e', 224, 'Glomerulus', 'Cầu thận', [256, 132]], ['e', 288, "Bowman's capsule", 'Bao Bowman', [262, 176]], ['e', 420, 'Collecting duct', 'Ống góp', [500, 390]], ['e', 500, 'Aquaporin-2', 'Kênh nước (theo ADH)', [506, 480]]
    ],
    cell: [
      ['s', 60, 'Tubular lumen', 'Lòng ống góp (nước tiểu)', [80, 60]], ['s', 200, 'Aquaporin-2', 'Gắn lên màng đỉnh', [168, 184]], ['s', 400, 'ENaC', 'Kênh Na⁺ (aldosterone)', [164, 398]], ['s', 540, 'Principal cell', 'Tế bào chính', [226, 530]],
      ['e', 76, 'V2 receptor + ADH', 'Thụ thể V2', [404, 68]], ['e', 156, 'Aquaporin-3/4', 'Luôn mở ở màng đáy', [402, 122]], ['e', 236, 'Na⁺/K⁺-ATPase', 'Bơm Na⁺/K⁺', [406, 174]], ['e', 400, 'Medullary interstitium', 'Dịch kẽ tủy ưu trương', [452, 380]], ['e', 540, 'Vasa recta', 'Mạch thẳng', [530, 520]]
    ]
  };

  // ---------------------------------------------------------------------------
  // 4. TRẠNG THÁI, SÂN KHẤU, CHUYỂN ĐỘNG
  // ---------------------------------------------------------------------------
  const lv = (x) => (x == null ? 1 : x) / 2;
  const st = { gfr: 125, a: lv(KIT.state.adhLevel), d: lv(KIT.state.aldoLevel), show: lv(KIT.state.adhLevel), step: -1, view: 'nephron', shown: '', t: 0, el: null };
  const run = A.loop({ id: 'nephron', api: API, selector: '.np-stage', bind, frame });
  const slot = (x) => ((x % 1) + 1) % 1, fade = (u) => Math.min(1, u / 0.12, (1 - u) / 0.15);
  const HUD = [['gfr', 'GFR · Mức lọc'], ['osm', 'Urine osmolarity · Nước tiểu'], ['vol', 'Urine volume · Thể tích'], ['reab', 'Water reabsorbed · Nước giữ lại']];

  function stage(ctx) {
    if (ctx.stepIdx !== st.step) { if (st.step >= 0 || st.view === '') st.view = 'nephron'; st.step = ctx.stepIdx; }
    const sel = KIT.state.selectedPart, sp = ctx.module.parts[sel];
    if (sel !== st.sel) { if (st.sel && sp && sp.view !== st.view && !(sp.also || []).includes(st.view)) st.view = sp.view; st.sel = sel; }
    const quiz = ctx.isQuiz, view = quiz ? A.quizView(ctx.module) : st.view, tight = A.tight(); st.shown = view;
    Promise.resolve().then(run.attach);
    const L = LABELS[view].map(([s, y, en, vi, to]) => [s === 's' ? -146 : 746, y, s === 's' ? 'start' : 'end', en, vi, to]);
    return `${quiz ? '' : A.viewTabs(API, VIEWS, view)}
    <svg viewBox="${tight ? '26 0 548 640' : '-156 0 912 640'}" class="anat-svg-canvas al-stage np-stage w-full h-auto select-none" role="group" aria-label="${{ kidney: 'Thận cắt dọc: vỏ, tháp tủy, đài thận, bể thận, niệu quản và mạch máu', nephron: 'Một nephron: cầu thận, bao Bowman, ống lượn gần, quai Henle, ống lượn xa, ống góp và mao mạch', cell: 'Tế bào chính của ống góp: ADH đưa kênh aquaporin-2 lên màng đỉnh' }[view]}">
      <defs>
        <clipPath id="np-lens"><rect x="30" y="2" width="540" height="636" rx="26"/></clipPath>
        <linearGradient id="np-med" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--np-m0)"/><stop offset="1" stop-color="var(--np-m1)"/></linearGradient>
        <linearGradient id="np-loop" gradientUnits="userSpaceOnUse" x1="0" y1="290" x2="0" y2="590"><stop offset="0" stop-color="#FBF3C0"/><stop offset="1" stop-color="#C77D0A"/></linearGradient>
        <linearGradient id="np-loop2" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="560"><stop offset="0" stop-color="#FDF9DE"/><stop offset=".3" stop-color="#FBF3C0"/><stop offset="1" stop-color="#C77D0A"/></linearGradient>
        <linearGradient id="np-cdg" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="620"><stop offset="0" stop-color="#FDF9DE"/><stop offset="1" data-cdend stop-color="#E9C95B"/></linearGradient>
        <linearGradient id="np-vr" gradientUnits="userSpaceOnUse" x1="236" y1="0" x2="272" y2="0"><stop offset="0" stop-color="#DC2626"/><stop offset="1" stop-color="#2563EB"/></linearGradient>
      </defs>
      ${view === 'kidney' ? kidneySvg(quiz) : view === 'nephron' ? nephronSvg(quiz) : cellSvg()}
      ${quiz ? '' : view === 'cell' ? A.tag(100, 330, 'Lumen', 'Lòng ống') + '<g class="al-tag" pointer-events="none"><text x="100" y="604" data-al-out="tagL"></text><text x="456" y="604" data-al-out="tagI"></text></g>' : ''}
      ${tight ? '' : A.labels(L)}
      ${A.quizPins(ctx.module, view)}
    </svg>
    ${quiz ? '' : `<div class="al-hud">${HUD.map(([key, name]) => `<div><small>${name}</small><b data-al-out="${key}"></b></div>`).join('')}</div>
    <div class="al-panel"><div class="al-row">${run.button()}${[['Mất nước', 125, 95, 70], ['Bình thường', 125, 50, 50], ['Uống nhiều nước', 125, 5, 30]].map(([t, ...v]) => `<button type="button" class="al-btn" onclick="${API}.preset(${v.join(',')})">${t}</button>`).join('')}</div>
    <div class="al-sliders">
      ${A.slider({ id: 'anat-slider-gfr', out: 'gfrS', label: 'GFR · Mức lọc cầu thận', min: 30, max: 150, step: 5, value: st.gfr, on: `${API}.set('gfr',this.value)`, lo: 'Suy giảm', hi: 'Tăng lọc' })}
      ${A.slider({ id: 'anat-slider-adh', out: 'adhS', label: 'ADH · Vasopressin', min: 0, max: 100, step: 5, value: Math.round(st.a * 100), on: `${API}.set('a',this.value/100)`, lo: 'Thấp: loãng', hi: 'Cao: cô đặc' })}
      ${A.slider({ id: 'anat-slider-aldo', out: 'aldoS', label: 'Aldosterone', min: 0, max: 100, step: 5, value: Math.round(st.d * 100), on: `${API}.set('d',this.value/100)`, lo: 'Thải Na⁺', hi: 'Giữ Na⁺, thải K⁺' })}
    </div></div>`}`;
  }
  const blood = [track([[334, 230], [333, 160], [334, 102], [306, 102], [280, 118], [250, 104], [212, 112], [204, 130], [222, 142], [250, 132], [280, 140], [304, 147], [324, 164]]), track([[324, 164], [330, 190], [300, 224], [262, 244], [240, 270], [236, 360], [236, 530], [254, 570], [272, 530], [272, 360], [290, 276], [322, 254], [366, 246], [470, 260], [570, 256]])];
  const kArt = track([[610, 262], [540, 259], [470, 263], [424, 280], [356, 300]]), kVein = track([[354, 330], [400, 318], [470, 306], [540, 303], [610, 306]]), URINE = track([[352, 314], [392, 330], [424, 352], [434, 400], [428, 480], [424, 560], [430, 670]]);

  function bind(root, host, set) {
    const kids = (q) => { const g = root.querySelector(q); return g ? Array.from(g.children) : []; };
    st.el = { view: st.shown, root, set, fluid: kids('[data-fluid]'), filt: kids('[data-filt]'), flux: kids('[data-flux]'), blood: kids('[data-blood]'), aqp: kids('[data-aqp]'), aff: root.querySelector('[data-aff]'), affw: root.querySelector('[data-affw]'), cd: root.querySelector('[data-cdend]'), kb: kids('[data-kblood]'), ur: kids('[data-urine]'), ves: kids('[data-ves]'), cw: kids('[data-cw]'), cna: kids('[data-cna]'), ck: kids('[data-ck]'), cb: kids('[data-cb]'), adh: root.querySelector('[data-adh]'), lumen: root.querySelector('[data-lumen]'), chart: host.querySelector('.np-chart') };
  }
  const move = (el, x, y, o, r) => { el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${r ? ` rotate(${Math.round(r)})` : ''}`); el.style.opacity = o.toFixed(2); };

  function frame(dt, real) {
    const e = st.el; if (!e || e.view !== st.shown) return false;
    st.t += dt; const k = kidney(st.gfr, st.a, st.d), g = st.gfr / 125, t = st.t;
    // Kênh nước di chuyển dần tới mức ADH mới; khi giảm chuyển động thì nhảy thẳng
    st.show = run.still() ? st.a : st.show + (st.a - st.show) * (1 - Math.exp(-(real || 0) / 0.5));
    if (st.shown === 'nephron') {
      const urine = 0.045 + 0.2 * clamp(k.vol / 14.4, 0, 1.1), left = [(u) => 1 - 0.67 * u, (u) => 0.33 - 0.13 * u, () => 0.2, (u) => 0.2 + (urine - 0.2) * 0.25 * u, (u) => 0.2 + (urine - 0.2) * (0.25 + 0.75 * clamp((u - 0.2) / 0.6, 0, 1))];
      e.fluid.forEach((el, i) => { const u = slot(i / e.fluid.length + t * 0.028 * (0.4 + 0.6 * g)), [seg, v] = alongAll(u), p = TUBE[seg].at(v), j = seg === 4 ? ((i % 5) - 2) * 3 : ((i % 3) - 1) * 1.6; move(el, p[0] + j, p[1], SEED[i] < left[seg](v) * (0.35 + 0.65 * Math.min(1, g)) ? 1 : 0); });
      e.filt.forEach((el, i) => { const f = FILT[i], u = slot(f.t + t * 0.32), a = f.a + (Math.PI - f.a) * Math.max(0, (u - 0.55) / 0.45), r = 24 + 20 * Math.min(1, u / 0.45); move(el, G[0] + Math.cos(a) * r, G[1] + Math.sin(a) * r, f.h < g * 0.85 ? fade(u) * (st.step === 0 ? 1 : 0.3) : 0); el.firstChild.setAttribute('transform', 'scale(.72)'); });
      e.flux.forEach((el, i) => { const f = FLUX[i], u = slot(f.ph + t * 0.36), p = mix(f.a, f.b, u), r = f.rate(), order = ((i * 0.618) % 1); move(el, p[0], p[1], order < r + (r >= 0.99 ? 1 : 0) ? fade(u) * (f.step === st.step ? 1 : 0.22) : 0); });
      e.aqp.forEach((el, i) => { el.style.opacity = clamp(st.show * 10 - i, 0.12, 1).toFixed(2); });
      e.blood.forEach((el, i) => { const seg = i < 13 ? 0 : 1, u = slot((i % 13) / 13 + t * (seg ? 0.045 : 0.1) * (0.6 + 0.4 * g)), p = blood[seg].at(u); move(el, p[0], p[1], Math.min(1, u / 0.04, (1 - u) / 0.04), p[2]); });
      // Tiểu động mạch đến giãn → áp suất cầu thận tăng → GFR tăng
      const w = 6 + 6.5 * g; e.aff.style.strokeWidth = w; e.affw.style.strokeWidth = w + 6;
      e.cd.setAttribute('stop-color', urineColor(k.osm));
    } else if (st.shown === 'kidney') {
      e.kb.forEach((el, i) => { const vein = i >= 8, u = slot((i % 8) / 8 + t * 0.16), p = (vein ? kVein : kArt).at(u); move(el, p[0], p[1], fade(u), p[2]); });
      const amount = clamp(0.22 + 0.78 * (k.vol / 8), 0.12, 1);
      e.ur.forEach((el, i) => { const u = slot(i / e.ur.length + t * 0.07), p = URINE.at(u); move(el, p[0] + ((i % 3) - 1) * 2, p[1], ((i * 0.618) % 1) < amount ? fade(u) : 0); el.style.fill = urineColor(k.osm); });
    } else {
      const ins = SLOTS.map((s, i) => clamp(st.show * 12 - ((i * 5) % 12), 0, 1));
      e.ves.forEach((el, i) => { const s = SLOTS[i], v = ins[i], p = mix([s.x0, s.y0], [172, s.y], v); el.setAttribute('transform', `translate(${n1(p[0])} ${n1(p[1])})`); el.firstChild.style.opacity = (1 - v).toFixed(2); });
      e.cw.forEach((el, i) => { const s = i % 12, u = slot(Math.floor(i / 12) / 3 + s * 0.27 + t * 0.2), y = SLOTS[s].y, out = CELLS[Math.floor(s / 4)][1] + (s % 2 ? 84 : 118), x = 60 + u * 420, yy = x < 180 ? y : y + (out - y) * clamp((x - 180) / 190, 0, 1); move(el, x, yy, ins[s] > 0.9 ? fade(u) : 0); });
      e.cna.forEach((el, i) => { const c = CELLS[i % 3], u = slot(i / 9 + t * 0.15), x = 70 + u * 400, y = c[1] + 176 - 24 * clamp((x - 190) / 190, 0, 1); move(el, x, y, (i % 3 === 0 || i / 9 < st.d + 0.2) && ((i * 0.37) % 1) < st.d + 0.08 ? fade(u) : 0); });
      e.ck.forEach((el, i) => { const c = CELLS[i % 3], u = slot(i / 6 + 0.2 + t * 0.13), x = 450 - u * 360, y = c[1] + 152 + 12 * u; move(el, x, y, ((i * 0.37) % 1) < st.d + 0.02 ? fade(u) : 0); });
      e.cb.forEach((el, i) => move(el, 514 + Math.sin(i) * 3, slot(i / 6 + t * 0.06) * 720 - 40, 1));
      e.adh.style.opacity = clamp(st.show * 1.6, 0, 1).toFixed(2); e.lumen.style.fill = urineColor(k.osm);
    }
    // Bản cũ lưu mức 0–2: giữ đồng bộ để nơi khác vẫn đọc được
    KIT.state.adhLevel = Math.round(st.a * 2); KIT.state.aldoLevel = Math.round(st.d * 2);
    readouts(e, k);
    return Math.abs(st.a - st.show) > 0.004;
  }
  function readouts(e, k) {
    const set = e.set, lvl = (x) => `${Math.round(x * 100)}%`;
    set('gfr', `${num(k.gfr)} mL/phút`); set('gfrS', `${num(k.gfr)} mL/phút`); set('adhS', lvl(st.a)); set('aldoS', lvl(st.d));
    set('osm', `${num(k.osm)} mOsm/L`); set('vol', `${num(k.vol, 1)} L/ngày`); set('reab', `${num(k.water, 1)}%`);
    set('day', `${num(k.day)} L/ngày`); set('pgc', `${num(k.pgc)} mmHg`); set('net', `${num(k.pgc)} − 30 − 15 = ${num(k.net)} mmHg`); set('pctf', `${num(k.flows[1])} mL/phút`); set('loopf', `${num(k.flows[2])} mL/phút`); set('uf', `${num(k.ml, 1)} mL/phút`);
    set('na', `${num(k.na)} mmol/ngày`); set('aq', `${Math.round(st.a * 100)}% trên màng đỉnh`); set('cort', `~${num(k.cortical)} mOsm/L`);
    set('state', k.osm > 330 ? 'Hypertonic · Ưu trương, cô đặc' : k.osm < 270 ? 'Hypotonic · Nhược trương, loãng' : 'Isotonic · Đẳng trương');
    set('tagU', `${num(k.osm)} mOsm/L`); set('tagL', `${num(k.osm)} mOsm/L`); set('tagI', '1200 mOsm/L');
    if (e.chart) { const v = [300, 300, 1200, 100, k.cortical, k.osm]; e.chart.querySelector('.c-osm').setAttribute('d', v.map((x, i) => `${i ? 'L' : 'M'}${n1(ox(i))} ${n1(oy(x))}`).join('')); e.chart.querySelectorAll('.al-dot').forEach((c, i) => c.setAttribute('cy', n1(oy(v[i])))); const tx = e.chart.querySelector('.c-tag'); tx.setAttribute('y', n1(oy(k.osm) + (k.osm > 1050 ? 22 : -13))); tx.textContent = num(k.osm); }
  }

  // ---------------------------------------------------------------------------
  // 5. BIỂU ĐỒ & BẢNG SỐ
  // ---------------------------------------------------------------------------
  const ox = (i) => 62 + i * 94, oy = (v) => 176 - (v / 1250) * 154;
  const BAND = [[0, 0.35], [0, 1], [1, 3], [3, 5]];
  function chart(ctx) {
    if (KIT.isQuiz()) return '';
    const b = BAND[ctx.stepIdx] || [0, 0];
    return `<div class="al-chart-head"><b>Tubular fluid osmolarity · Độ thẩm thấu dịch ống</b><span class="al-key"><span><i style="background:#D97706"></i>Dịch trong ống</span><span><i style="background:var(--text-secondary)"></i>Huyết tương ~300</span></span></div>
      <svg viewBox="0 0 560 214" class="np-chart w-full h-auto" role="img" aria-label="Độ thẩm thấu dịch ống từ bao Bowman đến cuối ống góp, thay đổi theo ADH"><rect x="${ox(b[0]) - 10}" y="14" width="${(b[1] - b[0]) * 94 + 20}" height="162" fill="var(--accent-soft)"/>
      ${[0, 300, 600, 900, 1200].map((v) => `<line x1="52" x2="542" y1="${n1(oy(v))}" y2="${n1(oy(v))}" class="al-grid"/><text x="46" y="${n1(oy(v) + 4)}" text-anchor="end" class="al-axis">${v}</text>`).join('')}<line x1="52" x2="542" y1="${n1(oy(300))}" y2="${n1(oy(300))}" stroke="var(--text-secondary)" stroke-dasharray="6 4"/>
      <path class="al-curve c-osm" stroke="#D97706"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${ox(i)}" r="5.5" class="al-dot" fill="#D97706"/>`).join('')}<text x="${ox(5)}" text-anchor="middle" class="al-axis c-tag" style="font-weight:700"></text>
      ${['Bowman', 'PCT', 'Đáy quai', 'Nhánh lên', 'ƠG vỏ', 'Nước tiểu'].map((t, i) => `<text x="${ox(i)}" y="198" text-anchor="middle" class="al-axis">${t}</text>`).join('')}</svg>`;
  }
  const controls = () => `<div class="anat-parts-card">${A.reads([['day', 'Filtered per day', 'Dịch lọc mỗi ngày'], ['pgc', 'Glomerular capillary P', 'Áp suất mao mạch cầu thận'], ['net', 'Net filtration pressure', 'Áp suất lọc thực'], ['pctf', 'Flow leaving PCT', 'Dịch rời ống lượn gần'], ['loopf', 'Flow leaving loop', 'Dịch rời quai Henle'], ['uf', 'Urine flow', 'Nước tiểu'], ['cort', 'Cortical collecting duct', 'Dịch ở ống góp vùng vỏ'], ['aq', 'Aquaporin-2', 'Kênh nước ở ống góp'], ['na', 'Na⁺ excreted', 'Na⁺ thải ra'], ['state', 'Final urine', 'Nước tiểu cuối']])}
    <p class="al-note">Mô hình tính <b>tức thời</b>, chưa có cơ chế bù của cơ thể, và giữ tủy sâu ở 1200 mOsm/L như sách giáo khoa. Thực tế khi ADH thấp kéo dài, tủy sâu chỉ còn khoảng 500–600 mOsm/L. Số hạt trên hình chỉ để so sánh nhiều hay ít.</p></div>`;

  const redraw = () => { if (window.IMAT_ANATOMY_SIM) window.IMAT_ANATOMY_SIM.refresh(); };
  window[API] = {
    toggle: run.toggle,
    setView(v) { st.view = v; const p = DATA.get('nephron').parts[KIT.state.selectedPart]; if (!p || (p.view !== v && !(p.also || []).includes(v))) KIT.state.selectedPart = { kidney: 'cortex', nephron: 'glomerulus', cell: 'principal' }[v]; redraw(); },
    set(key, v) { st[key] = Number(v); frame(0, 0); run.kick(); },
    preset(g, a, d) { st.gfr = g; st.a = a / 100; st.d = d / 100; [['gfr', g], ['adh', a], ['aldo', d]].forEach(([id, v]) => { const el = document.getElementById(`anat-slider-${id}`); if (el) el.value = v; }); frame(0, 0); run.kick(); },
    model: kidney
  };

  const STYLES = A.CSS + `
  .np-stage { --np-cx:#F3C4AE; --np-m0:#EFB09A; --np-m1:#B9553F; --np-pct:#F2A07E; --np-thin:#F8D7B8; --np-tal:#E48C5E; --np-dct:#F0B27A; --np-cd:#E9A35A; --np-f0:#FBF3C0; --np-f1:#FDF9DE; --np-cell:#F6C9A8; }
  html.dark .np-stage { --np-cx:#7D4B40; --np-m0:#74402F; --np-m1:#4A1C14; --np-pct:#D68362; --np-thin:#DDB997; --np-tal:#C4703F; --np-dct:#D3955A; --np-cd:#CB8638; --np-cell:#A87358; }
  .np-stage path { stroke-linecap:round; stroke-linejoin:round; } .np-cortex { fill:var(--np-cx); } .np-stri { stroke:var(--al-line); stroke-width:1; opacity:.12; fill:none; } .np-border { fill:none; stroke:var(--al-line); stroke-width:1.6; stroke-dasharray:7 6; opacity:.55; } .np-frame { fill:none; stroke:var(--text-primary); stroke-width:2.4; pointer-events:none; }
  .np-edge { fill:none; stroke:var(--al-line); } .np-epi,.np-lumen,.np-brush,.np-walls,.np-nuc { fill:none; } .np-stage .np-walls { stroke:var(--al-line); opacity:.38; stroke-linecap:butt; } .np-nuc { stroke:#7C3F6B; opacity:.85; } .np-stage .np-brush { stroke:#8C3B2E; stroke-dasharray:1.1 1.9; stroke-linecap:butt; }
  .np-drop { fill:#fff; stroke:#92600A; stroke-width:1; } .np-vein,.np-art { fill:none; } .np-vein { stroke:#2563EB; } .np-art { stroke:#DC2626; } .np-peri { fill:none; stroke:#D946A0; stroke-width:5; } .np-vasa { fill:none; stroke-width:6.5; }
  .np-bow { fill:var(--np-pct); stroke:var(--al-line); stroke-width:2; } .np-space { fill:var(--np-f0); } .np-bnuc { fill:none; stroke:#7C3F6B; stroke-width:4; stroke-dasharray:0 16; opacity:.8; pointer-events:none; } .np-podo { fill:none; stroke:#C9A3D6; stroke-width:17; stroke-dasharray:3 4; opacity:.85; } .np-tuftw { fill:none; stroke:#7F1D1D; stroke-width:12.5; } .np-tuft { fill:none; stroke:#EF4444; stroke-width:9; pointer-events:none; }
  .np-artw { fill:none; stroke:#7F1D1D; stroke-width:18; } .np-arti { fill:none; stroke:#EF4444; stroke-width:12.5; pointer-events:none; } .np-artw[data-eff] { stroke-width:12; } .np-eff { stroke-width:6.5; } .np-mac { fill:none; stroke:#7C3F6B; stroke-width:6; } .np-jg { fill:#FDE68A; stroke:#92400E; stroke-width:1; }
  .np-aqp { fill:none; stroke:#0369A1; stroke-width:4.4; } html.dark .np-aqp { stroke:#7DD3FC; } .np-aqp3 { stroke:#0D9488; } .np-rbc { fill:#EF4444; stroke:#7F1D1D; stroke-width:1; }
  .np-osm text { font:700 12.5px 'JetBrains Mono',monospace; fill:var(--text-primary); paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:3px; } .np-osm path { stroke:var(--text-primary); stroke-width:1.6; }
  .np-zoom { cursor:pointer; } .np-zoom circle { fill:#fff; fill-opacity:.1; stroke:#FACC15; stroke-width:4; } .np-zoom path { stroke:#FACC15; stroke-width:7; fill:none; } .np-zoom .np-mini { stroke:#FEF3C7; stroke-width:2.6; }
  .np-caps { fill:#C98A73; stroke:var(--al-line); stroke-width:2.4; } .np-kcortex { fill:#C4614C; } html.dark .np-kcortex { fill:#A34B39; } .np-gran { fill:none; stroke:#7F1D1D; stroke-width:4; stroke-dasharray:0 11; opacity:.55; pointer-events:none; } .np-fat { fill:#F6D98B; } html.dark .np-fat { fill:#CDAE62; } .np-pyr { fill:#8E3229; stroke:var(--al-line); stroke-width:1.8; } .np-ray { fill:none; stroke:#F3B7A0; stroke-width:1.5; opacity:.5; pointer-events:none; }
  .np-calw,.np-cup { fill:none; stroke:#8A6A2C; stroke-width:17; } .np-cal { fill:none; stroke:#F9E7B0; stroke-width:13; pointer-events:none; } .np-cup { stroke:#F9E7B0; stroke-width:6; } .np-pel { fill:#F9E7B0; stroke:#8A6A2C; stroke-width:2; } .np-urw { fill:none; stroke:#8A6A2C; stroke-width:23; } .np-url { fill:none; stroke:#F9E7B0; stroke-width:19; pointer-events:none; } .np-udrop { stroke:#7A5206; stroke-width:1; }
  .np-ka,.np-kv { fill:none; stroke-width:4.4; } .np-ka { stroke:#EF4444; } .np-kv { stroke:#3B82F6; } .np-kaw,.np-kvw { fill:none; stroke-width:27; stroke:#7F1D1D; } .np-kvw { stroke:#1E3A8A; stroke-width:31; } .np-kal { fill:none; stroke:#DC2626; stroke-width:21; pointer-events:none; } .np-kvl { fill:none; stroke:#2563EB; stroke-width:26; pointer-events:none; }
  .np-inter { fill:url(#np-med); } .np-pcell { fill:var(--np-cell); stroke:var(--al-line); stroke-width:2.2; } .al-part.is-picked .np-pcell { stroke:#FACC15; stroke-width:4; } .np-nucl { fill:#A06A94; stroke:#4C2A45; stroke-width:1.8; } .np-nucleo { fill:#5B2D52; } .np-tight { stroke:#1B2430; stroke-width:5; fill:none; } .np-bm { fill:none; stroke:#F59E0B; stroke-width:3; }
  .np-capw { fill:none; stroke:#E58A7B; stroke-width:62; } .np-capl { fill:none; stroke:#FBC9C6; stroke-width:52; pointer-events:none; } html.dark .np-capl { stroke:#8E3B40; } .np-enac { stroke:#C2410C; stroke-width:7; fill:none; } .np-pump { fill:#FDBA74; stroke:#7C2D12; stroke-width:2; } .np-atp { font:700 10.5px 'JetBrains Mono',monospace; text-anchor:middle; fill:#1B2430; pointer-events:none; } .np-v2 { fill:none; stroke:#15803D; stroke-width:5; } html.dark .np-v2 { stroke:#4ADE80; } .np-adh { fill:#4ADE80; stroke:#14532D; stroke-width:1.4; } .np-camp { fill:none; stroke:#15803D; stroke-width:2.4; stroke-dasharray:5 5; } html.dark .np-camp { stroke:#86EFAC; } .np-ctext { font:700 12px 'JetBrains Mono',monospace; fill:var(--al-line); } html.dark .np-ctext { fill:#fff; } .np-ves { fill:#E0F2FE; fill-opacity:.7; stroke:#0369A1; stroke-width:1.6; }
  `;

  // ---------------------------------------------------------------------------
  // 6. NỘI DUNG
  // ---------------------------------------------------------------------------
  const old = DATA.get('nephron') || { parts: {}, steps: [] };
  const P = (view, x, y, c, base, own, trap, also) => { const b = { ...(old.parts[base] || {}), ...(own || {}) }; return { vi: b.vi, en: b.en, metrics: b.metrics || '', role: `${b.role}${trap ? ` ⚠️ Bẫy IMAT: ${trap}` : ''}`, view, also, dot: c, pin: { x, y } }; };
  const parts = {
    afferent: P('nephron', 320, 98, OXY, 'afferent', { role: 'Đưa máu vào cầu thận. Rộng hơn tiểu động mạch đi nên áp suất mao mạch cầu thận cao. Giãn ra thì GFR tăng, co lại thì GFR giảm: kéo thanh GFR để thấy.' }),
    efferent: P('nephron', 300, 149, '#BE123C', 'efferent', null, 'cầu thận nằm giữa HAI tiểu động mạch, không phải giữa động mạch và tĩnh mạch.'),
    glomerulus: P('nephron', 240, 126, OXY, 'glomerulus'), bowman: P('nephron', 222, 176, '#F2A07E', 'bowman'),
    pct: P('nephron', 98, 78, '#F2A07E', 'pct', { metrics: 'Tái hấp thu ~65–67% Na⁺ & nước, 100% glucose' }, 'dịch rời PCT vẫn đẳng trương (~300 mOsm/L).'),
    desc_limb: P('nephron', 126, 400, WATER, 'desc_limb'), asc_limb: P('nephron', 184, 350, NA, 'asc_limb', null, 'thuốc lợi tiểu quai (furosemide) chặn đồng vận chuyển Na⁺-K⁺-2Cl⁻ ở đây.'),
    dct: P('nephron', 378, 96, '#F0B27A', 'dct'), collecting: P('nephron', 490, 200, '#E9A35A', 'collecting'),
    aquaporin: P('cell', 172, 52, '#0369A1', 'aquaporin', null, 'ADH chỉ đưa AQP2 lên màng ĐỈNH; nước vẫn đi thụ động bằng thẩm thấu.', ['nephron']),
    vasa_recta: P('nephron', 236, 420, '#3B82F6', 'vasa_recta', null, null, ['cell']), peritubular: P('nephron', 184, 212, '#D946A0', 'peritubular'), interstitium: P('nephron', 400, 440, '#B9553F', 'interstitium'),
    jga: P('nephron', 300, 128, '#FDE68A', '', { vi: 'Bộ máy cạnh cầu thận', en: 'juxtaglomerular apparatus', role: 'Vết đặc (macula densa) của ống xa đo NaCl; tế bào cạnh cầu thận ở tiểu động mạch đến tiết renin khi huyết áp hoặc Na⁺ giảm.', metrics: 'Renin → angiotensin II → aldosterone' }),
    vessels: P('nephron', 332, 24, '#DC2626', '', { vi: 'Động & tĩnh mạch gian tiểu thùy', en: 'interlobular artery & vein', role: 'Động mạch gian tiểu thùy cho ra các tiểu động mạch đến; tĩnh mạch đi kèm thu máu đã lọc.', metrics: 'Thận nhận ~20–25% cung lượng tim' }),
    cortex: P('kidney', 118, 232, '#C4614C', '', { vi: 'Vỏ thận', en: 'renal cortex', role: 'Lớp ngoài, chứa toàn bộ tiểu cầu thận, ống lượn gần và ống lượn xa nên trông lấm tấm hạt.', metrics: '~300 mOsm/L' }, 'cầu thận luôn ở VỎ; quai Henle và ống góp đi vào TỦY.'),
    pyramid: P('kidney', 208, 402, '#8E3229', '', { vi: 'Tháp tủy thận', en: 'medullary (renal) pyramid', role: 'Khối hình nón có vân dọc do quai Henle, mạch thẳng và ống góp chạy song song. Đỉnh tháp là nhú thận, nơi nước tiểu nhỏ vào đài thận.', metrics: '~7–18 tháp mỗi thận' }),
    calyx: P('kidney', 282, 238, '#F9E7B0', '', { vi: 'Đài thận', en: 'renal calyx', role: 'Các chén nhỏ hứng nước tiểu từ nhú thận rồi dồn về bể thận.', metrics: 'Đài nhỏ → đài lớn → bể thận' }),
    pelvis: P('kidney', 376, 326, '#F9E7B0', '', { vi: 'Bể thận', en: 'renal pelvis', role: 'Phễu gom nước tiểu từ các đài thận xuống niệu quản. Sỏi thận hay kẹt ở đoạn nối bể thận – niệu quản.', metrics: 'Từ đây nước tiểu không đổi thành phần nữa' }),
    ureter: P('kidney', 428, 480, '#F9E7B0', '', { vi: 'Niệu quản', en: 'ureter', role: 'Ống cơ trơn đẩy nước tiểu xuống bàng quang bằng nhu động.', metrics: 'Dài ~25–30 cm' }, 'niệu quản (ureter) nối thận với bàng quang; niệu đạo (urethra) dẫn từ bàng quang ra ngoài.'),
    capsule: P('kidney', 206, 54, '#C98A73', '', { vi: 'Bao thận', en: 'renal capsule', role: 'Bao xơ mỏng bọc và bảo vệ thận.', metrics: 'Thận nằm sau phúc mạc' }),
    renal_artery: P('kidney', 500, 260, OXY, '', { vi: 'Động mạch thận', en: 'renal artery', role: 'Nhánh của động mạch chủ bụng, đưa máu giàu O₂ và nhiều urea tới thận.', metrics: '~1,1–1,2 L máu/phút (cả hai thận)' }),
    renal_vein: P('kidney', 500, 306, '#3B82F6', '', { vi: 'Tĩnh mạch thận', en: 'renal vein', role: 'Đưa máu đã lọc về tĩnh mạch chủ dưới.', metrics: 'Ít urea nhất trong các mạch lớn' }, 'máu ở tĩnh mạch thận có ÍT urea hơn động mạch thận.'),
    cd_lumen: P('cell', 80, 250, '#E9C95B', '', { vi: 'Lòng ống góp', en: 'collecting duct lumen', role: 'Chứa dịch sắp thành nước tiểu. Màu càng sẫm là càng cô đặc.', metrics: '60–1200 mOsm/L tùy ADH' }),
    principal: P('cell', 298, 336, '#F6C9A8', '', { vi: 'Tế bào chính', en: 'principal cell', role: 'Tế bào ống góp đáp ứng ADH (thêm kênh nước) và aldosterone (thêm ENaC và bơm Na⁺/K⁺).', metrics: 'ADH tác dụng trong vài phút' }),
    v2: P('cell', 392, 270, '#4ADE80', '', { vi: 'Thụ thể V2 của ADH', en: 'V2 receptor', role: 'ADH từ máu gắn vào thụ thể ở màng đáy bên, làm tăng cAMP; túi chứa AQP2 hòa vào màng đỉnh.', metrics: 'Đường truyền tin Gs – cAMP – PKA' }, 'thụ thể V2 hỏng gây đái tháo nhạt do thận: ADH cao mà nước tiểu vẫn loãng.'),
    aqp3: P('cell', 394, 306, '#0D9488', '', { vi: 'Aquaporin-3 và -4', en: 'aquaporin-3/4', role: 'Kênh nước luôn có sẵn ở màng đáy bên, cho nước đi từ tế bào ra dịch kẽ.', metrics: 'Không cần ADH để gắn vào màng' }),
    enac: P('cell', 172, 398, '#C2410C', '', { vi: 'Kênh Na⁺ biểu mô (ENaC)', en: 'epithelial sodium channel', role: 'Cho Na⁺ từ lòng ống vào tế bào theo gradient. Aldosterone làm tăng số kênh.', metrics: 'Khuếch tán thụ động qua kênh' }),
    na_k_pump: P('cell', 392, 374, '#FDBA74', '', { vi: 'Bơm Na⁺/K⁺-ATPase', en: 'Na⁺/K⁺-ATPase', role: 'Vận chuyển chủ động: mỗi ATP đẩy 3 Na⁺ ra dịch kẽ và đưa 2 K⁺ vào tế bào; K⁺ sau đó thoát ra lòng ống.', metrics: '3 Na⁺ ra : 2 K⁺ vào' }, 'aldosterone giữ Na⁺ nhưng làm MẤT K⁺.')
  };
  const S4 = old.steps, tidy = (s, o) => ({ ...s, ...o });
  const steps = S4.length < 4 ? S4 : [
    tidy(S4[0], { mechanism: `${S4[0].mechanism} Kéo thanh <b>GFR</b>: tiểu động mạch đến giãn hoặc co, áp suất lọc và lượng dịch lọc đổi theo.` }), S4[1], S4[2],
    tidy(S4[3], { mechanism: S4[3].mechanism.replace(/ Hãy kéo thanh trượt[^.]*\./, ' Kéo thanh <b>ADH</b> rồi mở khung <b>Tế bào ống góp</b> để thấy từng kênh aquaporin-2 gắn lên màng.') })
  ];
  DATA.register({
    id: 'nephron', subject: 'bio', code: 'Bio 4.5', shortTitle: 'Hệ Bài tiết', title: 'Thận, Nephron & Điều hòa ADH (Kidney, Nephron & ADH Regulation)',
    subtitle: 'Thận cắt dọc, một nephron cận tủy với mao mạch, và tế bào ống góp dưới tác dụng của ADH, aldosterone', accentColor: '#D97706', defaultPart: 'glomerulus', hasNephronSliders: true,
    legend: [{ color: WATER, label: 'H₂O' }, { color: NA, label: 'Na⁺ / Cl⁻' }, { color: GLU, label: 'Glucose, amino acid' }, { color: K, label: 'K⁺' }, { color: '#EAB308', label: 'Dịch lọc, nước tiểu' }],
    parts, quizPins: ['cortex', 'pyramid', 'calyx', 'pelvis', 'ureter', 'renal_artery', 'renal_vein', 'afferent', 'efferent', 'glomerulus', 'bowman', 'pct', 'desc_limb', 'asc_limb', 'dct', 'collecting', 'vasa_recta', 'aquaporin', 'v2', 'na_k_pump'],
    steps, stage, chart, controls, styles: STYLES
  });
})();
