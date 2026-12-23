// =============================================================================
// IMAT ARENA — Bio 4.2: HỆ HÔ HẤP & TRAO ĐỔI KHÍ (giải phẫu thật)
// Ba khung nhìn: phổi trong lồng ngực · phế nang + mao mạch · mao mạch ở mô (Bohr).
// Thay module id 'respiratory'; nội dung chữ còn đúng của module cũ được dùng lại.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) { if (window.console) console.warn('[ANATOMY_DATA] Thiếu anatomy-live.js — giữ module Hô hấp cũ.'); return; }
  const { clamp, n1, mix, smooth, offset, track, num, part, blend } = A;
  const OXY = '#EF4444', DEOXY = '#3B82F6', CO2C = '#64748B', API = 'IMAT_LUNGS';

  // ---------------------------------------------------------------------------
  // 1. MÔ HÌNH — mmHg, mL. Pha thở c ∈ [0,1): hít vào 40%, thở ra 60%.
  // ---------------------------------------------------------------------------
  const IN = 0.4, FRC = 2400, TV = 500, DEAD = 150, PB = 760;
  const fill = (c) => (c < IN ? 0.5 - 0.5 * Math.cos((Math.PI * c) / IN) : 0.5 + 0.5 * Math.cos(Math.PI * ((c - IN) / (1 - IN)) ** 0.75));
  const slope = (c) => { const e = 0.002, a = clamp(c - e, 0, 1), b = clamp(c + e, 0, 1); return (fill(b) - fill(a)) / (b - a); };
  const PEAK = Math.PI / 2 / IN;
  function breath(c, rr) {
    const f = fill(c), flow = slope(c) / PEAK, palv = PB - flow * (rr / 15);
    return { f, flow, v: FRC + TV * f, palv, ppl: palv - 4 - 2 * f, inhale: c < IN };
  }
  // Phân ly HbO₂ (Hill, n = 2,7; P50 = 26,6 mmHg ở pH 7,4)
  const P50 = 26.6, sat = (po2, p50) => 1 / (1 + ((p50 || P50) / po2) ** 2.7), poOf = (s) => P50 * (s / (1 - s)) ** (1 / 2.7);
  const p50At = (ph) => P50 * 10 ** (0.48 * (7.4 - ph));
  // Khí phế nang ở trạng thái ổn định: PACO₂ tỉ lệ nghịch với thông khí phế nang
  function gas(rr) {
    const va = rr * (TV - DEAD), co2 = (40 * 5250) / va, o2 = 104 + (40 - co2) / 0.8, art = o2 - 4, sa = sat(art), sv = sa - 0.223;
    return { va, co2, o2, art, sa, sv, ven: poOf(sv), vco2: co2 + 5 };
  }
  const tissue = (bohr) => { const ph = bohr ? 7.2 : 7.4, p50 = p50At(ph); return { ph, p50, s: sat(40, p50) }; };

  // ---------------------------------------------------------------------------
  // 2. HÌNH PHỔI (mặt cắt trán, nhìn từ trước: phổi phải ở bên trái hình)
  // ---------------------------------------------------------------------------
  const mir = (p) => [600 - p[0], p[1]];
  const WALL = [[232, 112], [196, 116], [160, 142], [132, 186], [113, 240], [101, 300], [94, 360], [92, 420], [97, 476]];
  const DOME = { r: [[112, 446], [138, 408], [176, 384], [216, 382], [250, 398]], l: [[112, 456], [138, 420], [172, 400], [204, 398], [226, 406]] };
  const MED = { r: [[262, 372], [264, 320], [258, 270], [250, 225], [252, 180], [250, 140]], l: [[222, 372], [218, 335], [234, 296], [248, 262], [252, 222], [252, 180], [250, 140]] };
  const PEEL = [0.25, 0.75, 1, 1, 1];
  // Lồng ngực: xương sườn nâng lên và ra ngoài. Phổi: đáy hạ theo cơ hoành.
  const wide = (x, f) => -13 * f * clamp((258 - x) / 165, 0, 1.3);
  const wallWarp = (p, f) => [p[0] + wide(p[0], f), p[1] - 7 * f * clamp((p[1] - 100) / 200, 0, 1)];
  const lungWarp = (p, f, k) => [p[0] + wide(p[0], f), p[1] + 34 * f * (k == null ? 1 : k) * clamp((p[1] - 120) / 270, 0, 1.08) ** 1.3];
  function sac(side, f) { return [...WALL.map((p) => wallWarp(p, f)), ...DOME[side].map((p, i) => lungWarp(p, f, PEEL[i])), ...MED[side].map((p) => lungWarp(p, f, 0.9))]; }
  const INSET = {}; ['r', 'l'].forEach((s) => {
    const rest = sac(s, 0), inn = offset(rest, 1, true), out = Math.sign((inn[4][0] - rest[4][0])) > 0 ? 5 : -5;
    INSET[s] = offset(rest, out, true); INSET[s][8] = [106, 426]; INSET[s][9] = [116, 430];
  });
  const lungPts = (s, f) => INSET[s].map((p, i) => (i < 8 ? [p[0] + wide(p[0], f), p[1] + 10 * f * clamp((p[1] - 120) / 300, 0, 1)] : lungWarp(p, f, i === 8 ? 0.6 : i === 9 ? 0.5 : i < 14 ? PEEL[i - 9] : 0.9)));
  // Cây phế quản
  const LOBES = {
    r: [{ via: [[300, 204], [280, 222], [262, 240]], end: [216, 200], to: [[208, 146], [170, 178], [150, 224]] }, { via: [[262, 240], [256, 264]], end: [226, 286], to: [[166, 284], [198, 314]] }, { via: [[256, 264], [248, 296]], end: [234, 322], to: [[128, 340], [142, 376], [180, 356], [214, 362]] }],
    l: [{ via: [[300, 204], [272, 228], [244, 246]], end: [220, 216], to: [[208, 146], [168, 178], [150, 222], [186, 270]] }, { via: [[244, 246], [236, 274]], end: [226, 306], to: [[126, 294], [122, 344], [146, 382], [182, 370]] }]
  };
  const TREE = { main: [], lobar: [], seg: [], twig: [], ends: [], routes: [] };
  ['r', 'l'].forEach((side, si) => {
    const R = A.rng(11 + si * 7);
    LOBES[side].forEach((lobe, li) => {
      TREE.main.push([side, lobe.via]);
      const last = lobe.via[lobe.via.length - 1]; TREE.lobar.push([side, [last, mix(last, lobe.end, 0.5), lobe.end]]);
      lobe.to.forEach((to) => {
        const dir = Math.atan2(to[1] - lobe.end[1], to[0] - lobe.end[0]), bow = (R() - 0.5) * 16, c = mix(lobe.end, to, 0.5), mid = [c[0] - Math.sin(dir) * bow, c[1] + Math.cos(dir) * bow];
        const seg = [lobe.end, mid, to]; TREE.seg.push([side, seg]);
        TREE.routes.push([side, [[300, 60], [300, 130], [300, 196], ...LOBES[side].slice(0, li + 1).flatMap((l) => l.via.slice(1)), lobe.end, mid, to]]);
        [[0.5, 0.95], [0.5, -0.95], [0.78, 0.8], [0.78, -0.8], [1, 0.45], [1, -0.45]].forEach(([u, turn]) => {
          const from = u < 1 ? (u < 0.6 ? mid : mix(mid, to, 0.6)) : to, a = dir + turn + (R() - 0.5) * 0.3, len = 13 + R() * 8, e = [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len];
          TREE.twig.push([side, [from, mix(from, e, 0.55), e]]); TREE.ends.push([side, e, a]);
        });
      });
    });
  });
  const place = (side, p, f) => { const q = lungWarp(p, f); return side === 'l' ? mir(q) : q; };
  const branch = (list, f) => list.map(([s, pts]) => smooth(pts.map((p) => (p[1] < 206 ? (s === 'l' && p[0] !== 300 ? mir(p) : p) : place(s, p, f))))).join('');
  const ringAt = (p, r) => `M${n1(p[0] - r)} ${n1(p[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const FISSURE = { r: [[[103, 262], [170, 270], [255, 256]], [[98, 312], [168, 334], [240, 376]]], l: [[[108, 246], [160, 306], [214, 384]]] };

  function chest(f) {
    const d = {};
    ['r', 'l'].forEach((s) => {
      const m = s === 'l' ? (pts) => pts.map(mir) : (pts) => pts;
      d[`sac${s}`] = smooth(m(sac(s, f)), true); d[`lung${s}`] = smooth(m(lungPts(s, f)), true);
      d[`fis${s}`] = FISSURE[s].map((l) => smooth(m(l.map((p) => lungWarp(p, f))))).join('');
      const w = [...WALL.map((p) => wallWarp(p, f)), [97, 540], [102, 660]], out = offset(w, 1)[4][0] < w[4][0] ? 1 : -1;
      d[`int${s}`] = smooth(m(offset(w, 9 * out))); d[`ext${s}`] = smooth(m(offset(w, 21 * out)));
      const line = track(offset(WALL.map((p) => wallWarp(p, f)), 15 * out), 60);
      d[`rib${s}`] = Array.from({ length: 9 }, (_, i) => { const q = line.at(0.1 + i * 0.105), c = s === 'l' ? mir(q) : q; return [c[0], c[1], s === 'l' ? 180 - q[2] : q[2]]; });
    });
    const half = (s) => DOME[s].map((p, i) => { const q = lungWarp(p, f, PEEL[i]); return [q[0], q[1] + 8]; });
    const dia = [wallWarp([93, 482], f), ...half('r'), [300, 414 + 26 * f], ...half('l').map(mir).reverse(), mir(wallWarp([93, 482], f))];
    d.dia = smooth(dia); d.tendon = smooth(dia.slice(3, 10));
    d.liver = smooth([...dia.slice(1, 7).map((p) => [p[0] + 3, p[1] + 9]), [352, 432 + 26 * f], [330, 470 + 20 * f], [270, 520 + 14 * f], [190, 566 + 10 * f], [122, 566 + 6 * f], [104, 510 + 6 * f]], true);
    d.stomach = smooth([...dia.slice(8, 12).map((p) => [p[0], p[1] + 10]), [482, 500 + 12 * f], [462, 556 + 10 * f], [404, 600 + 8 * f], [340, 592 + 8 * f], [330, 566 + 10 * f], [376, 540 + 12 * f], [384, 480 + 20 * f]], true);
    d.main = branch(TREE.main, f); d.lobar = branch(TREE.lobar, f); d.seg = branch(TREE.seg, f); d.twig = branch(TREE.twig, f);
    d.alv = TREE.ends.map(([s, e, a]) => { const q = place(s, e, f), t = s === 'l' ? Math.PI - a : a, r = n1(3.3 + 0.7 * f); return [0, 1.25, -1.25].map((k) => ringAt([q[0] + Math.cos(t + k) * r * 1.35, q[1] + Math.sin(t + k) * r * 1.35], r)).join(''); }).join('');
    const vs = (dx, dy) => [...TREE.lobar, ...TREE.seg].map(([s, pts]) => smooth(pts.map((p) => place(s, [p[0] + dx, p[1] + dy], f)))).join('');
    d.pa = vs(5, -6); d.pv = vs(-4, 7);
    const e = 9 * f;
    d.skin = `M258 -10C258 40 256 62 232 74C190 92 120 96 84 124C58 146 ${50 - e} 220 ${48 - e} 300C${46 - e} 420 ${56 - e * 0.5} 540 ${60 - e * 0.4} 660H${540 + e * 0.4}C${544 + e * 0.5} 540 ${554 + e} 420 ${552 + e} 300C${550 + e} 220 542 146 516 124C480 96 410 92 368 74C344 62 342 40 342 -10Z`;
    d.heart = smooth([[286, 268], [318, 262], [352, 292], [378, 332], [384, 372 + 14 * f], [362, 400 + 24 * f], [312, 402 + 25 * f], [274, 388 + 22 * f], [264, 340 + 8 * f], [268, 296]], true);
    return d;
  }

  // ---------------------------------------------------------------------------
  // 3. HÌNH PHẾ NANG / MÔ: dùng chung một mao mạch
  // ---------------------------------------------------------------------------
  const CAP = track([[-40, 130], [30, 176], [66, 256], [116, 344], [204, 402], [300, 418], [396, 402], [484, 344], [534, 256], [570, 176], [640, 130]], 120);
  const shift = (d) => offset(CAP.pts, d), cut = (pts, a, b) => pts.filter((_, i) => i >= a * 120 && i <= b * 120), every = (pts, k) => { const n = Math.max(1, Math.round((pts.length - 1) / k)); return Array.from({ length: n + 1 }, (_, i) => pts[Math.round((i * (pts.length - 1)) / n)]); };
  const LINE = {}; [30, 34, 39, 45, 52, -34, 72, 100].forEach((d) => { LINE[d] = shift(d); });
  const GAP = [0.19, 0.81];
  const LUMEN = [[258, 66], [208, 78], [160, 108], [130, 152], ...every(cut(LINE[45], GAP[0], GAP[1]), 6), [470, 152], [440, 108], [392, 78], [342, 66]];
  const FILM = offset(LUMEN, 7)[4][1] < LUMEN[4][1] || offset(LUMEN, 7)[2][0] > LUMEN[2][0] ? offset(LUMEN, 7) : offset(LUMEN, -7);
  const DUCT = [[262, -30], [258, 20], [252, 48], ...LUMEN, [348, 48], [342, 20], [338, -30]];
  const o2 = '<g class="al-mol"><circle cx="-3.4" r="4.6" fill="#EF4444" stroke="#7F1D1D" stroke-width="1"/><circle cx="3.4" r="4.6" fill="#EF4444" stroke="#7F1D1D" stroke-width="1"/></g>';
  const co2 = '<g class="al-mol"><circle cx="-5.6" r="3.6" fill="#EF4444" stroke="#334155" stroke-width="1"/><circle cx="5.6" r="3.6" fill="#EF4444" stroke="#334155" stroke-width="1"/><circle r="5" fill="#64748B" stroke="#F1F5F9" stroke-width="1"/></g>';
  const RBCS = 10, NO2 = 34, NCO2 = 24;
  const R0 = A.rng(29), seeds = (n) => Array.from({ length: n }, () => ({ s: 0.2 + 0.6 * R0(), x: R0(), y: R0(), t: R0() }));
  const SO = seeds(NO2), SC = seeds(NCO2), FREE = seeds(18);
  const rbc = `<g class="rs-rbc"><ellipse rx="27" ry="16"/><ellipse rx="13" ry="6.5" class="rs-dimple"/>${[-15, -5, 5, 15].map((x) => `<circle cx="${x}" cy="0" r="3.6" class="rs-hb"/>`).join('')}</g>`;
  const cellAt = (u, d, w, h, cls) => { const p = CAP.at(u), a = (p[2] * Math.PI) / 180; return `<ellipse transform="translate(${n1(p[0] + Math.sin(a) * d)} ${n1(p[1] - Math.cos(a) * d)}) rotate(${n1(p[2])})" rx="${w}" ry="${h}" class="${cls}"/>`; };
  // Tế bào type II: hình khối, có thể lá (lamellar bodies)
  const type2 = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path class="hl rs-t2" d="M-24 14C-27 -4 -20 -19 -4 -21C12 -23 25 -12 25 4C25 12 24 15 22 17Z"/><circle cx="-7" cy="1" r="8" class="rs-nuc"/><g class="rs-lam"><circle cx="9" cy="-8" r="4"/><circle cx="15" cy="3" r="3.6"/><circle cx="6" cy="6" r="3.2"/><circle cx="1" cy="-14" r="3"/></g></g>`;

  function alveolusSvg() {
    const neighbour = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="rs-air2"/>`;
    return `<g data-breathe>
      <rect x="-40" y="-40" width="680" height="720" class="rs-inter"/>
      <g pointer-events="none">${neighbour(56, 20, 128, 92)}${neighbour(544, 20, 128, 92)}${neighbour(120, 572, 172, 82)}${neighbour(482, 572, 172, 82)}
      <path class="rs-elastic" d="M20 470C120 492 210 470 300 476C400 482 500 494 590 466M206 40C190 60 170 70 150 80M396 40C410 60 430 70 452 80"/></g>
      ${part('alv_sac', `<path class="rs-air hlf" d="${smooth(DUCT)}Z"/>`)}
      ${part('alv_duct', `<path class="rs-air hlf" d="M260 -30H340L343 62H257Z"/><path class="rs-duct hl" d="M262 -30C262 -4 258 30 256 62M338 -30C338 -4 342 30 344 62"/><path class="rs-muscle" d="M250 -4l14 0M249 14l14 0M247 32l14 0M336 -4l14 0M338 14l14 0M340 32l14 0"/>`)}
      ${part('type1', `<path class="al-hit" stroke-width="20" d="${smooth(LUMEN)}"/><path class="rs-t1 hl" d="${smooth(LUMEN)}"/>${[0.3, 0.47, 0.66].map((u) => cellAt(u, 48, 15, 5, 'rs-nuc')).join('')}`)}
      ${part('surfactant', `<path class="al-hit" stroke-width="12" d="${smooth(FILM)}"/><path class="rs-film hl" d="${smooth(FILM)}"/>`)}
      ${part('capillary', `<path class="rs-endo hl" d="${smooth(every(CAP.pts, 5))}"/><path class="rs-plasma" stroke="url(#rs-flow)" d="${smooth(every(CAP.pts, 5))}"/>${[0.2, 0.42, 0.61, 0.82].map((u) => cellAt(u, -33, 16, 5, 'rs-nuc')).join('')}`)}
      ${part('membrane', `<path class="al-hit" stroke-width="16" d="${smooth(every(cut(LINE[39], 0.3, 0.7), 5))}"/><path class="rs-bm hl" d="${smooth(every(cut(LINE[39], 0.2, 0.8), 5))}"/>`)}
      ${part('type2', type2(158, 132, -52) + type2(452, 158, 62))}
      ${part('macrophage', '<path class="hl rs-mac" d="M352 236C340 222 352 206 368 208C378 196 398 202 400 216C414 220 414 240 402 246C396 260 376 260 368 250C358 252 350 246 352 236Z"/><circle cx="378" cy="228" r="8" class="rs-nuc"/><circle cx="392" cy="236" r="2.6" class="rs-dust"/><circle cx="366" cy="240" r="2.2" class="rs-dust"/><circle cx="386" cy="214" r="2" class="rs-dust"/>')}
      ${part('rbc', `<g data-rbc>${rbc.repeat(RBCS)}</g>`)}
      <g data-free pointer-events="none">${(o2 + o2 + co2).repeat(6)}</g><g data-o2 pointer-events="none">${o2.repeat(NO2)}</g><g data-co2 pointer-events="none">${co2.repeat(NCO2)}</g></g>`;
  }
  const mito = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="21" ry="9.5" class="rs-mito hl"/><path d="M-15 -3q4 8 8 0t8 0t8 0t7 0" class="rs-crista"/></g>`;
  function tissueSvg() {
    const fibre = (pts, i) => `<path class="rs-fibre" d="${smooth(pts, true)}"/>${Array.from({ length: 24 }, (_, j) => { const u = (j + 0.5) / 24, a = mix(pts[0], pts[3], u), b = mix(pts[7], pts[4], u); return `<path class="rs-stria" d="M${n1(a[0])} ${n1(a[1] + 12)}Q${n1((a[0] + b[0]) / 2 + 5)} ${n1((a[1] + b[1]) / 2)} ${n1(b[0])} ${n1(b[1] - 12)}"/>`; }).join('')}`;
    return `<g><rect x="-40" y="-40" width="680" height="720" class="rs-fluid"/>
      ${part('muscle', `<g class="hlg">${fibre([[70, -16], [220, -26], [380, -26], [530, -16], [540, 88], [390, 102], [210, 102], [60, 88]])}${fibre([[92, 128], [220, 122], [380, 122], [508, 128], [482, 262], [380, 300], [220, 300], [118, 262]])}</g><ellipse cx="146" cy="92" rx="26" ry="7" class="rs-nuc"/><ellipse cx="452" cy="138" rx="26" ry="7" class="rs-nuc"/>`)}
      ${part('mitochondria', mito(230, 60, 8) + mito(392, 40, -10) + mito(214, 196, -12) + mito(330, 238, 6) + mito(404, 180, 18) + mito(300, 150, -4))}
      <path class="rs-fibre" d="${smooth([[-40, 520], [140, 500], [300, 512], [460, 500], [640, 520], [640, 680], [-40, 680]], true)}" pointer-events="none"/>
      ${part('capillary', `<path class="rs-endo hl" d="${smooth(every(CAP.pts, 5))}"/><path class="rs-plasma" stroke="url(#rs-flow-t)" d="${smooth(every(CAP.pts, 5))}"/>${[0.3, 0.52, 0.72].map((u) => cellAt(u, 33, 16, 5, 'rs-nuc')).join('')}`, true)}
      ${part('rbc', `<g data-rbc>${rbc.repeat(RBCS)}</g>`, true)}
      <g data-o2 pointer-events="none">${o2.repeat(NO2)}</g><g data-co2 pointer-events="none">${co2.repeat(NCO2)}</g>
      <g data-h class="al-mol" pointer-events="none">${[[176, 320], [250, 344], [352, 344], [424, 320], [300, 322], [214, 330], [390, 336]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="9" fill="#FACC15" stroke="#713F12"/><text y="3">H⁺</text></g>`).join('')}</g></g>`;
  }
  const kp = (key, cls, extra) => `<path data-k="${key}" class="${cls}" ${extra || ''}/>`;
  const PARTICLES = 5;
  const RINGS = Array.from({ length: 13 }, (_, i) => `M286.5 ${68 + i * 10}C289 ${73 + i * 10} 311 ${73 + i * 10} 313.5 ${68 + i * 10}`).join('');
  function lungsSvg(quiz) {
    return `${kp('skin', 'rs-skin')}
      <path class="rs-abd" d="M92 400H508L500 660H100Z"/>
      ${part('stomach', kp('stomach', 'rs-stomach hl'))}${part('liver', kp('liver', 'rs-liver hl'))}
      ${part('ext_ic', kp('extr', 'rs-ext hl') + kp('extl', 'rs-ext hl') + kp('extr', 'rs-hatch') + kp('extl', 'rs-hatch'))}
      ${part('int_ic', kp('intr', 'rs-int hl') + kp('intl', 'rs-int hl'))}
      <path class="rs-med" d="M236 104C250 96 350 96 364 104L386 200L400 380L330 420H260L240 380L236 200Z"/>
      ${part('pleura', kp('sacr', 'rs-sac hl') + kp('sacl', 'rs-sac hl'))}
      ${part('lung', `${kp('lungr', 'rs-lung hl')}${kp('lungl', 'rs-lung hl')}`)}
      <g pointer-events="none">${kp('pa', 'rs-pa')}${kp('pv', 'rs-pv')}</g>
      ${part('alveoli', kp('alv', 'rs-alv hl'))}
      ${part('bronchioles', `${kp('twig', 'al-hit', 'stroke-width="9"')}${kp('seg', 'rs-tw rs-seg hl')}${kp('twig', 'rs-tw rs-twig hl')}${kp('seg', 'rs-tl rs-segl')}`)}
      <g pointer-events="none">${kp('fisr', 'rs-fis')}${kp('fisl', 'rs-fis')}</g>
      ${part('heart', kp('heart', 'rs-heart hl') + '<path class="rs-heart-v" d="M300 268C296 250 300 236 312 232M330 270C330 254 340 244 352 246"/>')}
      ${part('bronchi', `${kp('main', 'rs-tw rs-main hl')}${kp('lobar', 'rs-tw rs-lob hl')}${kp('main', 'rs-tl rs-mainl')}${kp('lobar', 'rs-tl rs-lobl')}`)}
      ${part('trachea', `<path class="rs-tw rs-tra hl" d="M300 58V206"/><path class="rs-tl rs-tral" d="M300 58V212"/><path class="rs-ring" d="${RINGS}"/>`)}
      ${part('larynx', '<path class="rs-lar hl" d="M282 60C278 44 276 26 282 12C288 6 312 6 318 12C324 26 322 44 318 60C312 66 288 66 282 60Z"/><path class="rs-tl" stroke-width="9" d="M300 -10V62"/><path class="rs-cord" d="M292 38L300 34L308 38"/><path class="rs-lar hl" d="M284 52C292 58 308 58 316 52L317 60C308 66 292 66 283 60Z"/>')}
      <path class="rs-clav" d="M284 96C262 82 232 98 206 92C190 88 176 84 164 90M316 96C338 82 368 98 394 92C410 88 424 84 436 90" pointer-events="none"/><path class="rs-clav2" d="M284 96C262 82 232 98 206 92C190 88 176 84 164 90M316 96C338 82 368 98 394 92C410 88 424 84 436 90" pointer-events="none"/>
      ${part('ribs', ['r', 'l'].map((s) => `<g data-ribs="${s}">${'<g><ellipse rx="14" ry="8.5" class="rs-rib hl"/><ellipse rx="9.5" ry="4.8" class="rs-marrow"/></g>'.repeat(9)}</g>`).join(''))}
      ${part('diaphragm', `${kp('dia', 'rs-dia hl')}${kp('tendon', 'rs-tendon')}`)}
      <g data-air pointer-events="none">${'<circle r="3.4" class="rs-airdot"/>'.repeat(TREE.routes.length * PARTICLES)}</g>
      ${quiz ? '' : `<g class="rs-zoom" role="button" tabindex="0" aria-label="Phóng to phế nang" onclick="${API}.setView('alveolus')" onkeydown="if(event.key==='Enter')${API}.setView('alveolus')"><circle cx="452" cy="346" r="27"/><path d="M471 365L490 384"/></g>`}`;
  }

  const VIEWS = [['lungs', 'Lungs & thorax', 'Phổi & lồng ngực'], ['alveolus', 'Alveolus + capillary', 'Phế nang + mao mạch'], ['tissue', 'Tissue & Bohr effect', 'Mô & hiệu ứng Bohr']];
  const LABELS = {
    lungs: [
      [-122, 52, 'start', 'Trachea', 'Khí quản (sụn chữ C)', [290, 112]], [-122, 124, 'start', 'Right lung', 'Phổi phải (3 thùy)', [164, 160]], [-122, 196, 'start', 'Rib', 'Xương sườn', [103, 208]],
      [-122, 268, 'start', 'External intercostals', 'Cơ liên sườn ngoài', [80, 270]], [-122, 340, 'start', 'Internal intercostals', 'Cơ liên sườn trong', [87, 330]], [-122, 412, 'start', 'Pleural cavity', 'Khoang màng phổi', [96, 440]], [-122, 484, 'start', 'Diaphragm', 'Cơ hoành', [130, 432]], [-122, 572, 'start', 'Liver', 'Gan', [150, 530]],
      [722, 40, 'end', 'Larynx', 'Thanh quản', [318, 34]], [722, 112, 'end', 'Left lung', 'Phổi trái (2 thùy)', [440, 156]], [722, 184, 'end', 'Main bronchus', 'Phế quản chính', [330, 226]], [722, 256, 'end', 'Bronchioles', 'Tiểu phế quản', [440, 212]], [722, 328, 'end', 'Alveoli (tap to zoom)', 'Phế nang (chạm để phóng)', [474, 338]], [722, 412, 'end', 'Heart', 'Tim (khuyết tim)', [372, 352]], [722, 572, 'end', 'Stomach', 'Dạ dày', [440, 540]]
    ],
    alveolus: [
      [-122, 40, 'start', 'Alveolar duct', 'Ống phế nang', [256, 24]], [-122, 112, 'start', 'Type II pneumocyte', 'Tế bào type II', [148, 134]], [-122, 184, 'start', 'Pulmonary arteriole', 'Máu đến: nghèo O₂', [24, 172]], [-122, 268, 'start', 'Type I pneumocyte', 'Tế bào type I', [124, 262]], [-122, 352, 'start', 'Respiratory membrane', 'Màng hô hấp', [172, 336]], [-122, 470, 'start', 'Capillary endothelium', 'Nội mô mao mạch', [150, 402]],
      [722, 40, 'end', 'Alveolar macrophage', 'Đại thực bào phế nang', [396, 214]], [722, 112, 'end', 'Surfactant film', 'Lớp chất hoạt diện', [436, 122]], [722, 184, 'end', 'Pulmonary venule', 'Máu đi: giàu O₂', [576, 172]], [722, 352, 'end', 'Red blood cell', 'Hồng cầu (4 chỗ gắn O₂)', [500, 330]], [722, 470, 'end', 'Neighbouring alveolus', 'Phế nang kế bên', [520, 520]]
    ],
    tissue: [
      [-122, 60, 'start', 'Muscle fibre', 'Sợi cơ vân', [92, 50]], [-122, 184, 'start', 'Arterial end', 'Đầu động mạch: giàu O₂', [24, 172]], [-122, 352, 'start', 'Interstitial fluid', 'Dịch kẽ', [112, 300]], [-122, 470, 'start', 'Capillary endothelium', 'Nội mô mao mạch', [150, 402]],
      [722, 60, 'end', 'Mitochondrion', 'Ty thể (dùng O₂)', [410, 42]], [722, 184, 'end', 'Venous end', 'Đầu tĩnh mạch: nghèo O₂', [576, 172]], [722, 352, 'end', 'Red blood cell', 'Hồng cầu nhả O₂', [500, 330]]
    ]
  };

  // ---------------------------------------------------------------------------
  // 4. TRẠNG THÁI, SÂN KHẤU, CHUYỂN ĐỘNG
  // ---------------------------------------------------------------------------
  const st = { c: 0.02, rr: 15, bohr: false, step: -1, view: 'lungs', shown: '', air: 0, blood: 0, dif: 0, el: null };
  const STEP_VIEW = ['lungs', 'lungs', 'alveolus', 'alveolus', 'tissue'];
  const run = A.loop({ id: 'lungs', api: API, selector: '.rs-stage', bind, frame });
  const slot = (x) => ((x % 1) + 1) % 1;

  function stage(ctx) {
    if (ctx.stepIdx !== st.step) {
      st.step = ctx.stepIdx; st.view = STEP_VIEW[st.step]; if (st.step === 4) st.bohr = true;
      if (st.step < 2) st.c = run.calm() ? [0.2, 0.62][st.step] : [0.001, IN][st.step];
    }
    const sel = KIT.state.selectedPart, sp = ctx.module.parts[sel];
    if (sel !== st.sel) { if (st.sel && sp && sp.view !== st.view && !(sp.also || []).includes(st.view)) st.view = sp.view; st.sel = sel; }
    const quiz = ctx.isQuiz, view = quiz ? A.quizView(ctx.module) : st.view, tight = A.tight(); st.shown = view;
    Promise.resolve().then(run.attach);
    const zoomed = view !== 'lungs', g = gas(st.rr);
    return `${quiz ? '' : A.viewTabs(API, VIEWS, view)}
    <svg viewBox="${tight ? (zoomed ? '16 0 568 560' : '34 0 532 640') : zoomed ? '-166 0 932 566' : '-132 0 864 640'}" class="anat-svg-canvas al-stage rs-stage w-full h-auto select-none" role="group" aria-label="${view === 'lungs' ? 'Mặt cắt trán lồng ngực: khí quản, cây phế quản, hai phổi, màng phổi, xương sườn, cơ liên sườn và cơ hoành' : view === 'alveolus' ? 'Phế nang cắt ngang và mao mạch phổi: O₂ vào hồng cầu, CO₂ ra phế nang' : 'Mao mạch ở mô cơ: hồng cầu nhả O₂, nhận CO₂'}">
      <defs>
        <linearGradient id="rs-flow" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="400" y2="0"><stop offset="0" stop-color="var(--rs-pde)"/><stop offset="1" stop-color="var(--rs-pox)"/></linearGradient>
        <linearGradient id="rs-flow-t" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="520" y2="0"><stop offset="0" stop-color="var(--rs-pox)"/><stop offset="1" stop-color="var(--rs-pde)"/></linearGradient>
        <radialGradient id="rs-lungg" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="var(--rs-l1)"/><stop offset="1" stop-color="var(--rs-l2)"/></radialGradient>
        <clipPath id="rs-lens"><rect x="20" y="4" width="560" height="552" rx="30"/></clipPath>
      </defs>
      ${zoomed ? `<g clip-path="url(#rs-lens)">${view === 'alveolus' ? alveolusSvg() : tissueSvg()}</g><rect x="20" y="4" width="560" height="552" rx="30" class="rs-frame"/>` : lungsSvg(quiz)}
      ${quiz ? '' : view === 'alveolus' ? A.tag(300, 126, 'Alveolar air', 'Khí phế nang') + `<g class="al-tag" pointer-events="none"><text x="300" y="164" data-al-out="tagA"></text><text x="112" y="446" class="al-tag-vi" data-al-out="tagV"></text><text x="488" y="446" class="al-tag-vi" data-al-out="tagP"></text></g>` : view === 'tissue' ? '<g class="al-tag" pointer-events="none"><text x="300" y="18" class="al-tag-vi" data-al-out="tagT"></text><text x="112" y="446" class="al-tag-vi" data-al-out="tagP"></text><text x="488" y="446" class="al-tag-vi" data-al-out="tagW"></text></g>' : A.tag(176, 236, 'Right', 'Phổi phải') + A.tag(424, 262, 'Left', 'Phổi trái')}
      ${tight ? '' : A.labels(zoomed ? LABELS[view].map(([x, ...rest]) => [x < 0 ? -156 : 756, ...rest]) : LABELS[view])}
      ${A.quizPins(ctx.module, view)}
    </svg>
    ${quiz ? '' : `<div class="al-hud">${(view === 'lungs' ? [['phase', 'Phase · Pha'], ['palv', 'Alveolar P · P phế nang'], ['ppl', 'Intrapleural P · P màng phổi'], ['vol', 'Lung volume · Thể tích phổi']] : view === 'alveolus' ? [['po2', 'Alveolar pO₂ · phế nang'], ['pco2', 'Alveolar pCO₂ · phế nang'], ['satv', 'SvO₂ · Hb máu đến'], ['sata', 'SaO₂ · Hb máu đi']] : [['ph', 'Tissue pH · pH mô'], ['p50', 'P50 (ái lực Hb)'], ['satt', 'Hb sat. · còn lại ở mô'], ['unload', 'O₂ released · O₂ nhả']]).map(([key, name]) => `<div><small>${name}</small><b data-al-out="${key}"></b></div>`).join('')}</div>
    <div class="al-panel"><div class="al-row">${run.button()}<button type="button" class="al-btn" data-rs-bohr aria-pressed="${st.bohr}" onclick="${API}.toggleBohr()"><span>Bohr effect: <span data-al-out="bohr"></span></span><small>CO₂ ↑, pH ↓ ở mô</small></button></div>
    <div class="al-sliders">${A.slider({ id: 'rs-rate', out: 'rr', label: 'Respiratory rate · Nhịp thở', min: 8, max: 30, value: st.rr, on: `${API}.setRate(this.value)`, lo: 'Giảm thông khí', hi: 'Tăng thông khí' })}${view === 'lungs' ? A.slider({ id: 'rs-scrub', out: 'phaseShort', label: 'Breath cycle · Chu kỳ thở', min: 0, max: 999, value: Math.round(st.c * 1000), on: `${API}.scrub(this.value)`, lo: 'Bắt đầu hít vào', hi: 'Hết thở ra' }) : ''}</div></div>`}`;
  }

  function bind(root, host, set) {
    const kids = (q) => { const g = root.querySelector(q); return g ? Array.from(g.children) : []; };
    st.el = { view: st.shown, root, set, host, k: Array.from(root.querySelectorAll('[data-k]')), ribs: { r: kids('[data-ribs="r"]'), l: kids('[data-ribs="l"]') }, air: kids('[data-air]'), rbc: kids('[data-rbc]').map((g) => ({ g, body: g.firstChild, hb: Array.from(g.querySelectorAll('.rs-hb')) })), o2: kids('[data-o2]'), co2: kids('[data-co2]'), free: kids('[data-free]'), h: root.querySelector('[data-h]'), breathe: root.querySelector('[data-breathe]'), scrub: host.querySelector('#rs-scrub'), chart: host.querySelector('.rs-chart') };
  }
  const move = (el, x, y, o, r) => { el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${r ? ` rotate(${Math.round(r)})` : ''}`); el.style.opacity = o.toFixed(2); };

  function frame(dt) {
    const e = st.el; if (!e || e.view !== st.shown) return false;
    st.c = slot(st.c + (dt * st.rr) / 60);
    const b = breath(st.c, st.rr), g = gas(st.rr), t = tissue(st.bohr);
    st.air += dt * b.flow * (st.rr / 15) * 0.42; st.blood += dt / 11; st.dif += dt / 2.6;
    if (st.shown === 'lungs') {
      const d = chest(b.f);
      e.k.forEach((el) => el.setAttribute('d', d[el.dataset.k]));
      ['r', 'l'].forEach((s) => e.ribs[s].forEach((el, i) => el.setAttribute('transform', `translate(${n1(d[`rib${s}`][i][0])} ${n1(d[`rib${s}`][i][1])}) rotate(${n1(d[`rib${s}`][i][2])})`)));
      const act = b.inhale ? Math.sin((Math.PI * st.c) / IN) ** 0.5 : 0;
      e.root.style.setProperty('--rs-act', act.toFixed(2)); e.root.style.setProperty('--rs-diaw', (10 + 4.5 * b.f).toFixed(1));
      const on = clamp(Math.abs(b.flow) * 3, 0, 1);
      TREE.routes.forEach(([s, pts], i) => {
        const line = track(pts.map((p) => (p[0] === 300 ? p : place(s, p, b.f))), 30);
        for (let j = 0; j < PARTICLES; j++) { const u = slot(j / PARTICLES + i * 0.13 + st.air), p = line.at(u); move(e.air[i * PARTICLES + j], p[0] + (i % 3 - 1) * 2.4 * (1 - u), p[1], on * Math.min(1, u / 0.05, (1 - u) / 0.1)); }
      });
    } else {
      const lung = st.shown === 'alveolus', k = lung ? 0.965 + 0.045 * b.f : 1;
      if (e.breathe) e.breathe.setAttribute('transform', `translate(300 60) scale(${k.toFixed(4)}) translate(-300 -60)`);
      // Hb: lấy O₂ ở 1/3 đầu mao mạch phổi; nhả O₂ dọc mao mạch mô
      const hb = (u) => { const x = clamp((u - 0.2) / 0.6, 0, 1); return lung ? sat(g.art - (g.art - g.ven) * Math.exp(-x / 0.13)) : g.sa + (t.s - g.sa) * (1 - Math.exp(-x / 0.17)); };
      e.rbc.forEach((c, i) => {
        const u = slot(i / RBCS + st.blood), p = CAP.at(u), s = hb(u), full = Math.round(s * 4);
        move(c.g, p[0], p[1], 1, p[2]); c.body.style.fill = blend('#3F63C9', '#E5383B', (s - 0.6) / 0.36);
        c.hb.forEach((h, j) => { h.style.fillOpacity = j < full ? 1 : 0; });
      });
      const s = st.step, dimO = lung && s === 3 ? 0.14 : 1, dimC = lung && s === 2 ? 0.14 : 1;
      const cross = (list, seeds, out, dim, amount) => list.forEach((el, i) => {
        const q = seeds[i], n = q.t + st.dif, u = slot(n), drift = (u * 0.055), sp = q.s;
        const x = lung && !out ? 0.22 + 0.34 * sp ** 1.6 : 0.2 + 0.6 * sp, from = CAP.at(clamp(x + drift, 0, 1)), a = (from[2] * Math.PI) / 180, far = lung ? 104 + 46 * q.y : 82 + 70 * q.y;
        const d = (out ? u : 1 - u) * far, vis = i / list.length < amount ? 1 : 0;
        move(el, from[0] + Math.sin(a) * d + Math.sin((u + q.x) * 9) * 4, from[1] - Math.cos(a) * d, vis * dim * Math.min(1, u / 0.12, (1 - u) / 0.14));
      });
      // Phổi: O₂ vào máu, CO₂ ra. Mô: O₂ ra khỏi máu, CO₂ vào.
      cross(e.o2, SO, !lung, dimO, lung ? clamp(g.o2 / 130, 0.3, 1) : st.bohr ? 1 : 0.62);
      cross(e.co2, SC, lung, dimC, lung ? 1 : st.bohr ? 1 : 0.5);
      e.free.forEach((el, i) => { const q = FREE[i], w = st.dif * 0.7 + q.t * 9; move(el, 180 + q.x * 240 + Math.sin(w + i) * 12, 112 + q.y * 150 + Math.cos(w * 0.8 + i * 2) * 12, i % 3 === 2 ? 0.55 * dimC : 0.75 * dimO, w * 30); });
      if (e.h) e.h.style.opacity = st.bohr ? 1 : 0;
    }
    readouts(e, b, g, t);
    return false;
  }
  function readouts(e, b, g, t) {
    const set = e.set, mm = (x, d) => `${num(x, d)} mmHg`, pc = (x) => `${num(x * 100)}%`;
    set('phase', b.inhale ? 'Inhalation · Hít vào' : 'Exhalation · Thở ra'); set('phaseShort', b.inhale ? 'Hít vào' : 'Thở ra');
    set('palv', mm(b.palv, 1)); set('ppl', mm(b.ppl, 1)); set('vol', `${num(b.v / 1000, 2)} L`); set('rr', `${st.rr} /phút`); set('bohr', st.bohr ? 'BẬT' : 'TẮT');
    set('po2', mm(g.o2)); set('pco2', mm(g.co2)); set('satv', pc(g.sv)); set('sata', pc(g.sa)); set('ph', num(t.ph, 1)); set('p50', mm(t.p50, 1)); set('satt', pc(t.s)); set('unload', `${pc(g.sa - t.s)} của Hb`);
    set('tagA', `pO₂ ${num(g.o2)} · pCO₂ ${num(g.co2)}`); set('tagV', `pO₂ ${num(g.ven)} · pCO₂ ${num(g.vco2)}`); set('tagP', `pO₂ ${num(g.art)} · pCO₂ ${num(g.co2)}`); set('tagT', st.bohr ? 'Cơ đang hoạt động: CO₂ ↑, H⁺ ↑' : 'Mô lúc nghỉ'); set('tagW', `Hb còn ${pc(t.s)} O₂`);
    set('art', `${num(g.art)} / ${num(g.co2)} mmHg`); set('ven', `${num(g.ven)} / ${num(g.vco2)} mmHg`); set('va', `${num(g.va / 1000, 2)} L/phút`); set('air', '159 / 0,3 mmHg'); set('muscle', b.inhale ? 'CO · hạ xuống' : 'GIÃN · vòm lên'); set('unload2', `${num(1.34 * 150 * (g.sa - t.s))} mL O₂/L máu`);
    set('state', st.rr <= 10 ? 'Hypoventilation · ứ CO₂ → toan hô hấp' : st.rr >= 20 ? 'Hyperventilation · mất CO₂ → kiềm hô hấp' : 'Bình thường');
    if (e.scrub && document.activeElement !== e.scrub) e.scrub.value = String(Math.round(st.c * 1000));
    if (e.chart) drawChart(e.chart, b, g, t);
  }

  // ---------------------------------------------------------------------------
  // 5. BIỂU ĐỒ & BẢNG SỐ
  // ---------------------------------------------------------------------------
  const cx = (c) => 46 + c * 498, py = (p) => 116 - ((p - 752) / 11) * 92, vy = (v) => 196 - ((v - 2300) / 700) * 56;
  const ox = (p) => 46 + (p / 120) * 498, sy = (s) => 186 - s * 160;
  const line = (f, n, a, b, X, Y) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return `${i ? 'L' : 'M'}${n1(X(x))} ${n1(Y(f(x)))}`; }).join('');
  const drawn = { rr: 0 };
  function drawChart(svg, b, g, t) {
    const q = (s) => svg.querySelector(s);
    if (st.shown === 'lungs') {
      if (svg.dataset.rr !== String(st.rr)) { svg.dataset.rr = st.rr; q('.c-pa').setAttribute('d', line((c) => breath(c, st.rr).palv, 120, 0, 0.999, cx, py)); q('.c-pl').setAttribute('d', line((c) => breath(c, st.rr).ppl, 120, 0, 0.999, cx, py)); }
      const x = n1(cx(st.c)); q('.al-cursor').setAttribute('x1', x); q('.al-cursor').setAttribute('x2', x);
    } else {
      const dot = (s, p, v) => { q(s).setAttribute('cx', n1(ox(p))); q(s).setAttribute('cy', n1(sy(v))); };
      q('.c-bohr').style.opacity = st.bohr ? 1 : 0.18; dot('.d-lung', Math.min(119, g.art), g.sa); dot('.d-tis', 40, t.s);
    }
  }
  function chart() {
    if (KIT.isQuiz()) return '';
    const grid = (y, t) => `<line x1="46" x2="544" y1="${n1(y)}" y2="${n1(y)}" class="al-grid"/><text x="40" y="${n1(y + 4)}" text-anchor="end" class="al-axis">${t}</text>`;
    if (st.shown === 'lungs') return `<div class="al-chart-head"><b>Pressure & volume · Áp suất và thể tích trong một nhịp thở</b><span class="al-key"><span><i style="background:${OXY}"></i>P phế nang</span><span><i style="background:#0EA5E9"></i>P màng phổi</span><span><i style="background:#F59E0B"></i>Thể tích phổi</span></span></div>
      <svg viewBox="0 0 560 226" class="rs-chart w-full h-auto" role="img" aria-label="Áp suất phế nang, áp suất màng phổi và thể tích phổi theo thời gian"><rect x="46" y="14" width="${498 * IN}" height="188" fill="var(--accent-soft)"/><text x="${cx(IN / 2)}" y="220" text-anchor="middle" class="al-axis">Hít vào</text><text x="${cx((1 + IN) / 2)}" y="220" text-anchor="middle" class="al-axis">Thở ra</text>
      ${[754, 756, 758, 760, 762].map((p) => grid(py(p), p)).join('')}${grid(vy(2400), '2,4 L')}${grid(vy(2900), '2,9 L')}<path class="al-curve c-pa" stroke="${OXY}"/><path class="al-curve c-pl" stroke="#0EA5E9"/><path class="al-curve" stroke="#F59E0B" d="${line((c) => breath(c, 15).v, 120, 0, 0.999, cx, vy)}"/><line y1="14" y2="202" class="al-cursor"/></svg>`;
    return `<div class="al-chart-head"><b>O₂–haemoglobin dissociation curve · Đường cong phân ly HbO₂</b><span class="al-key"><span><i style="background:${OXY}"></i>pH 7,4</span><span><i style="background:#F59E0B"></i>pH 7,2 (Bohr: dịch PHẢI)</span></span></div>
      <svg viewBox="0 0 560 226" class="rs-chart w-full h-auto" role="img" aria-label="Đường cong phân ly oxyhemoglobin, bình thường và dịch phải do hiệu ứng Bohr">${[0, 0.25, 0.5, 0.75, 1].map((s) => grid(sy(s), `${s * 100}%`)).join('')}${[0, 20, 40, 60, 80, 100].map((p) => `<text x="${n1(ox(p))}" y="204" text-anchor="middle" class="al-axis">${p}</text>`).join('')}<text x="544" y="220" text-anchor="end" class="al-axis">pO₂ (mmHg)</text>
      <line x1="${ox(40)}" x2="${ox(40)}" y1="26" y2="186" class="al-grid"/><path class="al-curve c-bohr" stroke="#F59E0B" d="${line((p) => sat(p, p50At(7.2)), 100, 0.5, 119, ox, sy)}"/><path class="al-curve" stroke="${OXY}" d="${line((p) => sat(p), 100, 0.5, 119, ox, sy)}"/><circle r="7" class="al-dot d-lung" fill="${OXY}"/><circle r="7" class="al-dot d-tis" fill="${DEOXY}"/><text x="${ox(82)}" y="${sy(0.84)}" class="al-axis">● Phổi</text><text x="${ox(43)}" y="${sy(0.48)}" class="al-axis">● Mô (pO₂ 40)</text></svg>`;
  }
  const controls = () => `<div class="anat-parts-card">${A.reads([['air', 'Dry inspired air pO₂ / pCO₂', 'Khí trời khô'], ['po2', 'Alveolar pO₂', 'pO₂ phế nang'], ['pco2', 'Alveolar pCO₂', 'pCO₂ phế nang'], ['ven', 'Mixed venous pO₂ / pCO₂', 'Máu tới phổi'], ['art', 'Arterial pO₂ / pCO₂', 'Máu động mạch'], ['sata', 'Arterial Hb saturation', 'SaO₂'], ['va', 'Alveolar ventilation', 'Thông khí phế nang'], ['unload2', 'O₂ delivered to tissue', 'O₂ nhả cho mô'], ['muscle', 'Diaphragm', 'Cơ hoành'], ['state', 'Ventilation state', 'Tình trạng thông khí']])}
    <p class="al-note">Mỗi nhịp thở lấy 500 mL, trừ 150 mL khoảng chết. Các số khí máu là trạng thái <b>ổn định</b> ở nhịp thở đã chọn, với mức chuyển hóa không đổi. Hình phế nang không vẽ theo tỉ lệ: màng hô hấp thật chỉ dày ~0,5 µm.</p></div>`;

  const redraw = () => { if (window.IMAT_ANATOMY_SIM) window.IMAT_ANATOMY_SIM.refresh(); };
  window[API] = {
    toggle: run.toggle,
    setView(v) { st.view = v; const m = DATA.get('respiratory'), p = m.parts[KIT.state.selectedPart]; if (!p || (p.view !== v && !(p.also || []).includes(v))) KIT.state.selectedPart = { lungs: 'diaphragm', alveolus: 'membrane', tissue: 'muscle' }[v]; redraw(); },
    toggleBohr() { st.bohr = !st.bohr; document.querySelectorAll('[data-rs-bohr]').forEach((b) => b.setAttribute('aria-pressed', String(st.bohr))); frame(0); run.kick(); },
    setRate(v) { st.rr = Number(v); frame(0); run.kick(); },
    scrub(v) { st.c = Number(v) / 1000; run.pause(); frame(0); },
    model: { breath, gas, tissue, sat }
  };

  const STYLES = A.CSS + `
  .rs-stage { --rs-skin:#F6D5BF; --rs-l1:#F9C3C4; --rs-l2:#E48A92; --rs-mus:#C8444F; --rs-mus2:#E07B80; --rs-bone:#F7EBD3; --rs-tube:#F4E3D7; --rs-lumen:#7A3B46; --rs-air:#EAF6FD; --rs-inter:#F2B8B5; --rs-pde:#C7D7FA; --rs-pox:#FBC9C6; --rs-cell:#F3A5B4; }
  html.dark .rs-stage { --rs-skin:#8C6552; --rs-l1:#D99096; --rs-l2:#A9525D; --rs-mus:#A83641; --rs-mus2:#BD6167; --rs-bone:#E5D6BA; --rs-tube:#E2CFC2; --rs-lumen:#4A1F28; --rs-air:#1E3442; --rs-inter:#7E4247; --rs-pde:#33508F; --rs-pox:#8E3B40; --rs-cell:#CC7F90; }
  .rs-skin { fill:var(--rs-skin); stroke:var(--al-line); stroke-width:1.6; } .rs-abd { fill:var(--rs-mus2); opacity:.55; } .rs-med { fill:var(--rs-mus2); }
  .rs-ext,.rs-int,.rs-hatch { fill:none; stroke-linecap:butt; } .rs-ext { stroke:color-mix(in srgb,var(--rs-mus2),#DC2626 calc(var(--rs-act,0) * 80%)); stroke-width:13; } .rs-int { stroke:var(--rs-mus); stroke-width:11; } .rs-hatch { stroke:var(--al-line); stroke-width:13; stroke-dasharray:1 5; opacity:.28; pointer-events:none; }
  .rs-rib { fill:var(--rs-bone); stroke:var(--al-line); stroke-width:1.6; } .rs-marrow { fill:#D98B76; opacity:.75; }
  .rs-clav,.rs-clav2 { fill:none; stroke-linecap:round; stroke:var(--al-line); stroke-width:14; } .rs-clav2 { stroke:var(--rs-bone); stroke-width:11; }
  .rs-sac { fill:#BAE6FD; stroke:#0EA5E9; stroke-width:1.8; } html.dark .rs-sac { fill:#2C6E8F; } .rs-lung { fill:url(#rs-lungg); stroke:var(--al-line); stroke-width:1.8; stroke-linejoin:round; } .rs-fis { fill:none; stroke:var(--al-line); stroke-width:1.8; opacity:.65; }
  .rs-pa,.rs-pv { fill:none; stroke-width:3; stroke-linecap:round; opacity:.75; } .rs-pa { stroke:#2563EB; } .rs-pv { stroke:#DC2626; }
  .rs-tw,.rs-tl { fill:none; stroke-linecap:round; stroke-linejoin:round; } .rs-tw { stroke:var(--rs-tube); } .rs-tl { stroke:var(--rs-lumen); pointer-events:none; }
  .rs-tra { stroke-width:32; stroke-linecap:butt; } .rs-tral { stroke-width:21; stroke-linecap:butt; } .rs-main { stroke-width:20; } .rs-mainl { stroke-width:12; } .rs-lob { stroke-width:13; } .rs-lobl { stroke-width:7; } .rs-seg { stroke-width:6.4; } .rs-segl { stroke-width:2.8; } .rs-twig { stroke-width:2.6; }
  .rs-ring { fill:none; stroke:var(--rs-bone); stroke-width:4.2; opacity:.62; stroke-linecap:round; pointer-events:none; } .rs-lar { fill:var(--rs-bone); stroke:var(--al-line); stroke-width:1.6; } .rs-cord { fill:none; stroke:#FDE68A; stroke-width:2.4; pointer-events:none; }
  .rs-alv { fill:#FFE4E6; fill-opacity:.75; stroke:#BE4A5C; stroke-width:1; } .rs-heart { fill:#B23A45; stroke:var(--al-line); stroke-width:1.8; } .rs-heart-v { fill:none; stroke:#DC2626; stroke-width:9; stroke-linecap:round; pointer-events:none; opacity:.7; }
  .rs-dia { fill:none; stroke:color-mix(in srgb,var(--rs-mus),#EF4444 calc(var(--rs-act,0) * 70%)); stroke-width:var(--rs-diaw,10); stroke-linecap:round; } .rs-tendon { fill:none; stroke:#F8E7DC; stroke-width:4; stroke-linecap:round; opacity:.8; pointer-events:none; }
  .rs-liver { fill:#8C3B2E; stroke:var(--al-line); stroke-width:1.6; } .rs-stomach { fill:#E9A08C; stroke:var(--al-line); stroke-width:1.6; }
  .rs-airdot { fill:#E0F2FE; stroke:#0369A1; stroke-width:1; } .rs-zoom { cursor:pointer; } .rs-zoom circle { fill:#fff; fill-opacity:.12; stroke:#FACC15; stroke-width:4; } .rs-zoom path { stroke:#FACC15; stroke-width:7; stroke-linecap:round; }
  .rs-frame { fill:none; stroke:var(--text-primary); stroke-width:2.4; } .rs-inter { fill:var(--rs-inter); } .rs-air,.rs-air2 { fill:var(--rs-air); } .rs-air2 { stroke:var(--rs-cell); stroke-width:6; } .rs-elastic { fill:none; stroke:#FDE68A; stroke-width:2; opacity:.7; }
  .rs-duct { fill:none; stroke:var(--rs-cell); stroke-width:9; } .rs-muscle { stroke:var(--rs-mus); stroke-width:7; stroke-linecap:round; pointer-events:none; } .rs-t1 { fill:none; stroke:var(--rs-cell); stroke-width:7; stroke-linejoin:round; stroke-linecap:round; } .rs-film { fill:none; stroke:#38BDF8; stroke-width:2.8; stroke-dasharray:7 3; stroke-linecap:round; }
  .rs-nuc { fill:#7C3F6B; opacity:.85; pointer-events:none; } .rs-t2 { fill:#F6C1A6; stroke:var(--al-line); stroke-width:1.8; } .rs-lam { fill:#FDE68A; stroke:#92400E; stroke-width:1.2; pointer-events:none; } .rs-mac { fill:#D9CBE8; stroke:#4C3A66; stroke-width:1.8; } .rs-dust { fill:#3F3F46; }
  .rs-endo { fill:none; stroke:#E58A7B; stroke-width:69; } .rs-plasma { fill:none; stroke-width:59; pointer-events:none; } .rs-bm { fill:none; stroke:#F59E0B; stroke-width:3.4; }
  .rs-rbc ellipse { stroke:#5B1220; stroke-width:1.4; } .rs-rbc .rs-dimple { fill:#0F172A; opacity:.2; stroke:none; } .rs-hb { fill:#fff; stroke:#fff; stroke-width:1.2; }
  .rs-fluid { fill:#F7DCC4; } html.dark .rs-fluid { fill:#5A3B33; } .rs-fibre { fill:#D9606A; stroke:var(--al-line); stroke-width:2; } html.dark .rs-fibre { fill:#97404A; } .rs-stria { fill:none; stroke:var(--al-line); stroke-width:3; opacity:.2; pointer-events:none; } .al-part.is-picked .hlg .rs-fibre { stroke:#FACC15; stroke-width:4; }
  .rs-mito { fill:#F59E0B; stroke:#78350F; stroke-width:1.8; } .rs-crista { fill:none; stroke:#78350F; stroke-width:1.6; pointer-events:none; } [data-h] { transition:opacity .4s; }
  `;

  // ---------------------------------------------------------------------------
  // 6. NỘI DUNG
  // ---------------------------------------------------------------------------
  const old = DATA.get('respiratory') || { parts: {}, steps: [] }, op = old.parts;
  const P = (view, x, y, dot, base, own, trap, also) => { const b = { ...(op[base] || {}), ...(own || {}) }; return { vi: b.vi, en: b.en, metrics: b.metrics || '', role: `${b.role}${trap ? ` ⚠️ Bẫy IMAT: ${trap}` : ''}`, view, also, dot, pin: { x, y } }; };
  const parts = {
    larynx: P('lungs', 300, 24, '#F7EBD3', '', { vi: 'Thanh quản', en: 'larynx', role: 'Chứa dây thanh âm; nắp thanh môn (epiglottis) đậy lại khi nuốt để thức ăn không vào đường thở.', metrics: 'Trên khí quản' }),
    trachea: P('lungs', 300, 120, '#F4E3D7', '', { vi: 'Khí quản', en: 'trachea', role: 'Ống dẫn khí có 16–20 vòng sụn trong hình chữ C giữ lòng ống luôn mở; biểu mô có lông chuyển và tế bào tiết nhầy đẩy bụi ra ngoài.', metrics: 'Dài ~10–12 cm · chia đôi ở carina' }, 'vòng sụn hở ở PHÍA SAU, chỗ áp vào thực quản.'),
    bronchi: P('lungs', 262, 242, '#F4E3D7', '', { vi: 'Phế quản chính & phế quản thùy', en: 'main & lobar bronchi', role: 'Khí quản chia thành hai phế quản chính, rồi thành phế quản thùy: 3 ở phổi phải, 2 ở phổi trái. Thành vẫn còn sụn.', metrics: 'Phải: rộng, ngắn, dốc hơn trái' }, 'dị vật thường rơi vào phế quản PHẢI.'),
    bronchioles: P('lungs', 183, 186, '#F4E3D7', '', { vi: 'Tiểu phế quản', en: 'bronchioles', role: 'Nhánh nhỏ dưới 1 mm, KHÔNG có sụn, thành có cơ trơn. Cơ trơn co làm hẹp đường thở (hen), giãn khi có adrenaline.', metrics: 'Đường kính < 1 mm' }, 'tiểu phế quản tận chỉ dẫn khí, chưa trao đổi khí.'),
    alveoli: P('lungs', 476, 298, '#F9A8B4', 'alv_sac', { vi: 'Phế nang (chùm)', en: 'alveoli', role: 'Khoảng 300–500 triệu túi khí ở tận cùng cây phế quản, là nơi trao đổi khí. Bấm vòng vàng trên hình để phóng to.' }),
    lung: P('lungs', 404, 330, '#E48A92', '', { vi: 'Phổi (phải 3 thùy, trái 2 thùy)', en: 'lungs', role: 'Mô xốp đàn hồi, không có cơ để tự co giãn. Phổi trái nhỏ hơn và có khuyết tim (cardiac notch).', metrics: 'Dung tích toàn phổi ~6 L' }, 'phổi nở vì lồng ngực nở và kéo theo qua màng phổi, phổi không tự hút khí.'),
    pleura: P('lungs', 98, 448, '#0EA5E9', '', { vi: 'Màng phổi & khoang màng phổi', en: 'pleura & pleural cavity', role: 'Lá thành dính lồng ngực, lá tạng dính phổi; giữa hai lá là lớp dịch mỏng. Áp suất ở đây luôn thấp hơn phế nang nên giữ phổi không xẹp.', metrics: '~756 mmHg khi nghỉ → ~754 cuối thì hít vào' }, 'áp suất màng phổi vẫn âm (dưới khí quyển) cả khi thở ra bình thường. Thủng màng phổi gây tràn khí và xẹp phổi.'),
    ribs: P('lungs', 78, 305, '#F7EBD3', '', { vi: 'Xương sườn', en: 'ribs', role: 'Khi hít vào, xương sườn được nâng lên và ra ngoài, tăng đường kính ngang và trước–sau của lồng ngực.', metrics: '12 đôi · hình vẽ là mặt cắt ngang xương' }),
    ext_ic: P('lungs', 74, 262, '#DC2626', '', { vi: 'Cơ liên sườn ngoài', en: 'external intercostal muscles', role: 'Co khi HÍT VÀO: nâng xương sườn. Trên hình cơ đỏ lên khi đang co.', metrics: 'Thần kinh liên sườn' }, 'ngoài = hít vào; trong = thở ra gắng sức.'),
    int_ic: P('lungs', 511, 281, '#C8444F', '', { vi: 'Cơ liên sườn trong', en: 'internal intercostal muscles', role: 'Co khi THỞ RA GẮNG SỨC: kéo xương sườn xuống. Lúc thở nhẹ cơ này gần như không cần làm việc.', metrics: 'Cùng cơ thành bụng khi ho, thổi' }),
    diaphragm: P('lungs', 191, 407, '#C8444F', 'diaphragm', null, 'cơ hoành CO thì vòm HẠ xuống và dẹt đi, thể tích lồng ngực tăng.'),
    heart: P('lungs', 322, 340, '#B23A45', '', { vi: 'Tim', en: 'heart', role: 'Nằm trong trung thất, lệch trái, tạo khuyết tim ở phổi trái. Tâm thất phải bơm máu nghèo O₂ lên phổi.', metrics: 'Vòm hoành phải cao hơn trái vì có gan' }),
    liver: P('lungs', 180, 500, '#8C3B2E', '', { vi: 'Gan', en: 'liver', role: 'Nằm ngay dưới vòm hoành phải, bị đẩy xuống mỗi khi cơ hoành co.', metrics: 'Mốc giải phẫu dưới cơ hoành' }),
    stomach: P('lungs', 430, 540, '#E9A08C', '', { vi: 'Dạ dày', en: 'stomach', role: 'Nằm dưới vòm hoành trái.', metrics: 'Mốc giải phẫu dưới cơ hoành' }),
    alv_duct: P('alveolus', 300, 28, '#F472B6', 'alv_duct'), alv_sac: P('alveolus', 236, 208, '#0EA5E9', 'alv_sac', { vi: 'Lòng phế nang', en: 'alveolar lumen' }),
    type1: P('alveolus', 123, 178, '#F3A5B4', 'type1'), type2: P('alveolus', 452, 156, '#F6C1A6', 'type2', null, 'type I để trao đổi khí, type II để tiết surfactant.'), surfactant: P('alveolus', 420, 104, '#38BDF8', 'surfactant'),
    macrophage: P('alveolus', 378, 228, '#D9CBE8', '', { vi: 'Đại thực bào phế nang', en: 'alveolar macrophage', role: 'Tế bào miễn dịch đi lại trên mặt phế nang, thực bào bụi và vi khuẩn.', metrics: 'Còn gọi là “dust cell”' }),
    membrane: P('alveolus', 300, 379, '#F59E0B', 'membrane', null, 'màng dày lên (phù phổi, xơ phổi) thì O₂ bị ảnh hưởng trước CO₂, vì CO₂ tan tốt hơn ~20 lần.'),
    capillary: P('alveolus', 170, 386, '#E58A7B', 'capillary', null, null, ['tissue']), rbc: P('alveolus', 470, 356, '#E5383B', 'rbc', { role: 'Đĩa lõm hai mặt, không nhân, chứa hemoglobin. Bốn chấm trên mỗi tế bào là 4 chỗ gắn O₂ của một phân tử Hb: chấm trắng đặc là đang có O₂.' }, null, ['tissue']),
    muscle: P('tissue', 160, 200, '#D9606A', '', { vi: 'Sợi cơ (mô dùng O₂)', en: 'muscle fibre (respiring tissue)', role: 'Hô hấp tế bào dùng O₂ và thải CO₂. Cơ hoạt động mạnh làm CO₂ và H⁺ tăng, pH giảm, nên Hb nhả thêm O₂ đúng nơi cần.', metrics: 'pO₂ mô ~40 mmHg lúc nghỉ, thấp hơn khi vận động' }, 'hiệu ứng Bohr làm đường cong dịch sang PHẢI, tức GIẢM ái lực.'),
    mitochondria: P('tissue', 330, 238, '#F59E0B', '', { vi: 'Ty thể', en: 'mitochondria', role: 'Nơi O₂ là chất nhận electron cuối cùng của chuỗi truyền điện tử, tạo nước và ATP.', metrics: 'CO₂ sinh ra từ chu trình Krebs' })
  };
  const os = old.steps, pick = (i) => os[i] || {};
  const steps = [
    { short: 'Hít vào', title: 'Bước 1: Hít vào (Inhalation / inspiration)', tag: 'Cơ hoành CO · P phế nang < P khí quyển',
      mechanism: '<b>Cơ hoành (diaphragm)</b> co, vòm hạ xuống và dẹt lại. <b>Cơ liên sườn ngoài (external intercostals)</b> co, nâng xương sườn lên và ra ngoài. Lồng ngực rộng ra, <b>áp suất màng phổi (intrapleural pressure)</b> giảm từ ~756 xuống ~754 mmHg và kéo phổi nở theo. Theo <b>định luật Boyle</b>, thể tích tăng thì áp suất phế nang giảm xuống ~759 mmHg, thấp hơn khí quyển 760 mmHg, nên không khí đi vào.',
      physiology: [['P phế nang (alveolar)', '760 → 759 → 760 mmHg'], ['P màng phổi (intrapleural)', '756 → 754 mmHg'], ['Cơ hoành', 'CO, hạ xuống', 'open'], ['Khí lưu thông (tidal volume)', '500 mL'], ['Tới được phế nang', '350 mL (trừ khoảng chết 150 mL)'], ['Năng lượng', 'chủ động, tốn ATP']], clinical: pick(0).clinical, trap: pick(0).trap },
    { short: 'Thở ra', title: 'Bước 2: Thở ra (Exhalation / passive expiration)', tag: 'Cơ hoành GIÃN · P phế nang > P khí quyển',
      mechanism: 'Cơ hoành và cơ liên sườn ngoài giãn; vòm hoành nhô lên, xương sườn hạ xuống. <b>Lực đàn hồi (elastic recoil)</b> của mô phổi và sức căng bề mặt kéo phổi nhỏ lại. Thể tích giảm làm áp suất phế nang tăng lên gần 761 mmHg, cao hơn khí quyển, nên khí đi ra. Thở ra lúc nghỉ là <b>thụ động</b>; khi gắng sức mới cần <b>cơ liên sườn trong (internal intercostals)</b> và cơ bụng.',
      physiology: [['P phế nang (alveolar)', '760 → ~761 → 760 mmHg'], ['P màng phổi (intrapleural)', '754 → 756 mmHg (vẫn âm)'], ['Cơ hoành', 'GIÃN, nhô lên', 'closed'], ['Dung tích cặn chức năng (FRC)', '~2,4 L'], ['Thể tích khí cặn (RV)', '~1,2 L'], ['Năng lượng', 'thụ động lúc nghỉ']], clinical: pick(3).clinical, trap: pick(3).trap },
    { ...pick(1), short: 'O₂ vào máu', title: 'Bước 3: O₂ khuếch tán vào hồng cầu (O₂ loading)', tag: 'pO₂ 104 → 40 mmHg · khuếch tán đơn thuần', mechanism: (pick(1).mechanism || '').replace('(~100 mmHg)', '(~104 mmHg)'), physiology: (pick(1).physiology || []).map((r) => (r[0] === 'pO₂ phế nang' ? ['pO₂ phế nang', '~104 mmHg'] : r)) },
    { ...pick(2), short: 'CO₂ ra khí', title: 'Bước 4: CO₂ khuếch tán ra phế nang (CO₂ unloading)' },
    { short: 'Mô & Bohr', title: 'Bước 5: Nhả O₂ ở mô và hiệu ứng Bohr (Bohr effect)', tag: 'CO₂ ↑, pH ↓ → Hb giảm ái lực → nhả thêm O₂',
      mechanism: 'Ở mô, pO₂ thấp (~40 mmHg) nên <b>oxyhemoglobin</b> nhả O₂. Cơ hoạt động thải nhiều <b>CO₂</b>; <b>carbonic anhydrase</b> trong hồng cầu đổi CO₂ thành HCO₃⁻ và <b>H⁺</b>. H⁺ gắn vào Hb làm giảm ái lực với O₂: đó là <b>hiệu ứng Bohr (Bohr effect)</b>. Ở cùng pO₂ 40 mmHg, Hb còn ~75% O₂ khi pH 7,4 nhưng chỉ còn ~62% khi pH 7,2. Bật/tắt nút Bohr để so sánh số chấm O₂ trên hồng cầu.',
      physiology: [['pO₂ mô', '~40 mmHg'], ['P50 ở pH 7,4', '26,6 mmHg'], ['P50 ở pH 7,2', '~33 mmHg'], ['Hb bão hòa, không Bohr', '~75%'], ['Hb bão hòa, có Bohr', '~62%', 'open'], ['Đường cong', 'dịch sang PHẢI']],
      clinical: 'Vận động, sốt và 2,3-BPG tăng (sống ở vùng cao) đều đẩy đường cong sang phải, giúp mô nhận thêm O₂. <b>Ngộ độc CO</b> đẩy đường cong sang trái, nên phần O₂ còn lại càng khó nhả ra.',
      trap: 'Bẫy: dịch <b>PHẢI</b> là <b>GIẢM</b> ái lực, P50 <b>TĂNG</b>, nhả O₂ dễ hơn. <b>Bohr</b> là CO₂/H⁺ tác động lên gắn O₂; <b>Haldane</b> là O₂ tác động lên gắn CO₂. Hemoglobin thai (HbF) dịch TRÁI.' }
  ];
  DATA.register({
    id: 'respiratory', subject: 'bio', code: 'Bio 4.2', shortTitle: 'Hệ Hô hấp', title: 'Hệ Hô hấp & Trao đổi khí (Respiratory System & Gas Exchange)',
    subtitle: 'Lồng ngực cắt đứng dọc, phế nang phóng to và mao mạch ở mô; bên phải người bệnh nằm bên trái hình', accentColor: DEOXY, defaultPart: 'diaphragm',
    legend: [{ color: OXY, label: 'Giàu O₂ / phân tử O₂' }, { color: DEOXY, label: 'Máu nghèo O₂' }, { color: CO2C, label: 'Phân tử CO₂' }, { color: '#38BDF8', label: 'Khí · màng phổi · surfactant' }],
    parts, quizPins: ['larynx', 'trachea', 'bronchi', 'bronchioles', 'lung', 'pleura', 'ext_ic', 'int_ic', 'diaphragm', 'alv_duct', 'type1', 'type2', 'surfactant', 'macrophage', 'membrane', 'rbc', 'mitochondria'],
    steps, stage, chart, controls, styles: STYLES
  });
})();
