// =============================================================================
// IMAT ARENA — Bio 4.4: NƠ-RON VẬN ĐỘNG, ĐIỆN THẾ HOẠT ĐỘNG & SYNAPSE (giải phẫu thật)
// Ba khung nhìn: nơ-ron vận động có myelin · màng sợi trục · synapse thần kinh–cơ.
// Một đồng hồ duy nhất T (ms) điều khiển cả ba khung nhìn và đồ thị điện thế màng.
// Thay module id 'neuron'; giữ khóa trạng thái stimMv.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) { if (window.console) console.warn('[ANATOMY_DATA] Thiếu anatomy-live.js — giữ module Thần kinh cũ.'); return; }
  const { clamp, n1, mix, smooth, track, num, part, blend } = A;
  const NA = '#EF4444', K = '#3B82F6', CA = '#22C55E', ACH = '#F472B6', NERVE = '#FACC15', API = 'IMAT_NEURON';

  // ---------------------------------------------------------------------------
  // 1. MÔ HÌNH: điện thế màng V(T), T tính bằng ms; a = thời gian kể từ lúc chạm ngưỡng
  // ---------------------------------------------------------------------------
  const TMAX = 5.4, T0 = 0.6, REST = -70, THR = -55, NODES = 6, HOP = 0.3;
  const st = { t: 0, w: 0, stim: -48, myelin: true, full: false, step: -1, view: 'neuron', shown: '', sel: '', el: null };
  const fired = () => st.stim >= THR;
  const thrAt = () => T0 + 0.45 * (15 / Math.max(15, st.stim - REST));
  const KEY = [[0, -55], [0.2, 0], [0.4, 30], [0.52, 25], [0.9, -20], [1.3, -70], [1.75, -80], [2.5, -77], [3.8, -70], [99, -70]];
  const SLOPE = KEY.map((p, i) => { if (!i) return 160; if (i >= KEY.length - 2) return 0; const l = (p[1] - KEY[i - 1][1]) / (p[0] - KEY[i - 1][0]), r = (KEY[i + 1][1] - p[1]) / (KEY[i + 1][0] - p[0]); return l * r <= 0 ? 0 : (2 * l * r) / (l + r); });
  function spike(a) { // nội suy bậc ba đơn điệu
    let i = 0; while (i < KEY.length - 2 && a > KEY[i + 1][0]) i++;
    const h = KEY[i + 1][0] - KEY[i][0], u = clamp((a - KEY[i][0]) / h, 0, 1), v = u * u, w = v * u;
    return (2 * w - 3 * v + 1) * KEY[i][1] + (w - 2 * v + u) * h * SLOPE[i] + (3 * v - 2 * w) * KEY[i + 1][1] + (w - v) * h * SLOPE[i + 1];
  }
  function volt(t) {
    if (t <= T0) return REST;
    if (fired()) return t < thrAt() ? REST + (15 * (t - T0)) / (thrAt() - T0) : spike(t - thrAt());
    const x = (t - T0) / 0.4; return REST + (st.stim - REST) * x * Math.exp(1 - x);
  }
  const ramp = (x, a, b) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const win = (x, a, b, c, d) => ramp(x, a, b) * (1 - ramp(x, c, d));
  const since = (t) => (fired() ? t - thrAt() : -9);
  const gNa = (a) => win(a, -0.04, 0.12, 0.36, 0.5), gK = (a) => win(a, 0.3, 0.7, 1.35, 3.2), shut = (a) => win(a, 0.32, 0.45, 1.3, 2.4), gCa = (a) => win(a, 0.25, 0.4, 0.95, 1.25);
  const phaseOf = (t) => {
    const a = since(t);
    if (!fired()) return t <= T0 || volt(t) < -69.5 ? 0 : 6;
    return t <= T0 ? 0 : a < 0 ? 5 : a < 0.33 ? 1 : a < 0.52 ? 2 : a < 1.3 ? 3 : a < 3.4 ? 4 : 0;
  };
  const PHASE = [['Resting', 'Nghỉ'], ['Depolarisation', 'Khử cực'], ['Overshoot', 'Đảo cực (đỉnh)'], ['Repolarisation', 'Tái cực'], ['Hyperpolarisation', 'Quá phân cực'], ['Stimulus', 'Kích thích, chưa tới ngưỡng'], ['Subthreshold', 'Dưới ngưỡng: không phát xung']];
  const RANGES = () => { const h = thrAt(); return [[0, TMAX, 0.55], [T0 - 0.15, h + 0.4, 0.13], [h + 0.26, h + 0.6, 0.07], [h + 0.4, h + 1.32, 0.2], [h + 1.2, h + 3.9, 0.5], [0.3, h + NODES * HOP + 1.6, 0.42], [h, h + 3.8, 0.42]]; };
  const range = () => (st.full || !fired() ? [0, TMAX, 0.55] : RANGES()[Math.max(0, st.step)]);

  // ---------------------------------------------------------------------------
  // 2. NƠ-RON VẬN ĐỘNG
  // ---------------------------------------------------------------------------
  const AX = track([[208, 186], [262, 196], [330, 184], [412, 190], [486, 236], [506, 314], [458, 384], [370, 412], [284, 424], [222, 462], [200, 520]]);
  const EDGE = Array.from({ length: NODES + 1 }, (_, i) => 0.115 + (i * 0.885) / NODES);
  const sub = (u0, u1, d, n) => Array.from({ length: (n || 9) + 1 }, (_, i) => { const p = AX.at(u0 + ((u1 - u0) * i) / (n || 9)), a = (p[2] * Math.PI) / 180; return [p[0] + Math.sin(a) * d, p[1] - Math.cos(a) * d]; });
  const SEGS = Array.from({ length: NODES }, (_, i) => [EDGE[i] + 0.009, EDGE[i + 1] - 0.009]);
  const ENDS = [[104, 594], [172, 602], [246, 602], [326, 592]], TWIGS = ENDS.map((e) => track([[200, 518], [(200 * 2 + e[0]) / 3, 545], [(200 + e[0] * 3) / 4, 566], e]));
  // Sợi nhánh mọc theo quy tắc chia đôi, hạt giống cố định
  const DEND = (() => {
    const r = A.rng(29), out = [], grow = (x, y, ang, len, w, depth, root) => {
      const bend = (r() - 0.5) * 0.7, m = [x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5], e = [m[0] + Math.cos(ang + bend) * len * 0.5, m[1] + Math.sin(ang + bend) * len * 0.5], path = [...root, m, e];
      out.push({ d: smooth([[x, y], m, e]), w, tip: depth === 0 ? track([...path].reverse()) : null });
      if (depth) [-1, 1].forEach((s) => grow(e[0], e[1], ang + bend + s * (0.34 + r() * 0.3), len * (0.66 + r() * 0.16), w * 0.6, depth - 1, path));
    };
    [[-2.75, 62], [-2.0, 56], [-1.2, 52], [2.75, 62], [2.0, 60], [1.2, 54]].forEach(([a, l]) => grow(152 + Math.cos(a) * 30, 180 + Math.sin(a) * 30, a, l, 13, 2, [[152, 180]]));
    return out;
  })();
  const TIPS = DEND.filter((d) => d.tip);
  const SOMA = 'M206 174C196 160 194 146 180 138C166 130 150 134 136 138C120 142 112 154 108 166C104 180 104 196 114 208C124 222 142 226 158 226C176 226 188 218 196 206C200 200 206 198 212 197L240 201C246 196 246 192 242 188Z';
  const spiral = (r0, r1, turns) => { const n = turns * 20; return smooth(Array.from({ length: n + 1 }, (_, i) => { const a = (i / 20) * 6.283, r = r0 + ((r1 - r0) * i) / n; return [Math.cos(a) * r, Math.sin(a) * r]; })); };
  const ring = (x, y, r, dx, dy, view, name) => `<g class="nu-zoom" role="button" tabindex="0" aria-label="${name}" onclick="${API}.setView('${view}')" onkeydown="if(event.key==='Enter')${API}.setView('${view}')"><circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x + dx * r * 0.72} ${y + dy * r * 0.72}l${dx * 20} ${dy * 20}"/></g>`;
  function neuronSvg(quiz) {
    const axD = smooth(AX.pts.filter((_, i) => i % 3 === 0 || i === AX.pts.length - 1)), end = [500, 640];
    return `${part('muscle', `<path class="nu-mus hl" d="M20 606C120 596 330 596 ${end[0]} 606C520 612 520 672 ${end[0]} 680C330 690 120 690 20 680C2 672 2 612 20 606Z"/>${Array.from({ length: 30 }, (_, i) => `<path class="nu-stri" d="M${30 + i * 16} 604q5 40 0 78"/>`).join('')}${[70, 300, 430].map((x) => `<ellipse cx="${x}" cy="668" rx="17" ry="5" class="nu-nuc"/>`).join('')}`)}
      ${part('dendrites', DEND.map((d) => `<path class="nu-dl hl" stroke-width="${n1(d.w + 3.4)}" d="${d.d}"/>`).join('') + DEND.map((d) => `<path class="nu-df" stroke-width="${n1(d.w)}" d="${d.d}"/>`).join(''))}
      ${part('axon', `<path class="nu-axl hl" d="${axD}"/><path class="nu-axf" d="${axD}"/>${TWIGS.map((t) => `<path class="nu-axl hl" d="${smooth(t.pts.filter((_, i) => i % 4 === 0 || i === t.pts.length - 1))}"/>`).join('')}${TWIGS.map((t) => `<path class="nu-axf" d="${smooth(t.pts.filter((_, i) => i % 4 === 0 || i === t.pts.length - 1))}"/>`).join('')}`)}
      ${part('soma', `<path class="nu-soma hl" d="${SOMA}"/>${[[124, 168], [132, 202], [174, 208], [182, 160], [150, 146], [120, 188], [166, 150], [188, 186]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.6" class="nu-nissl"/>`).join('')}`)}
      ${part('nucleus', '<circle cx="152" cy="180" r="21" class="nu-nuc hl"/><circle cx="156" cy="177" r="6.5" class="nu-nucl"/>')}
      ${part('hillock', '<path class="nu-hil hl" d="M198 176C208 184 224 188 243 188L241 201C226 198 212 197 200 203C204 194 204 184 198 176Z"/><circle cx="222" cy="193" r="15" class="al-hitf"/>')}
      ${part('myelin', `<g data-myelin>${SEGS.map(([a, b]) => { const c = smooth(sub(a, b, 0)); return `<path class="nu-myl hl" d="${c}"/><path class="nu-my" d="${c}"/><path class="nu-lam" d="${smooth(sub(a, b, 11))}${smooth(sub(a, b, -11))}${smooth(sub(a, b, 7.6))}${smooth(sub(a, b, -7.6))}"/><path class="nu-core" d="${c}"/>`; }).join('')}</g>`)}
      ${part('schwann', `<g data-schwann>${SEGS.map(([a, b]) => { const p = AX.at((a + b) / 2), s = sub(a, b, 17)[4], q = sub(a, b, 17)[5]; return `<g transform="translate(${n1((s[0] + q[0]) / 2)} ${n1((s[1] + q[1]) / 2)}) rotate(${n1(p[2])})"><ellipse rx="17" ry="8" class="nu-schw hl"/><ellipse rx="9" ry="4" class="nu-nuc"/><rect x="-20" y="-13" width="40" height="22" class="al-hitf"/></g>`; }).join('')}</g>`)}
      ${part('node', EDGE.slice(0, NODES).map((u) => { const p = AX.at(u); return `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(p[2])})"><ellipse rx="5.5" ry="9" class="nu-node hl"/><circle r="13" class="al-hitf"/></g>`; }).join(''))}
      ${part('terminal', ENDS.map(([x, y]) => `<path class="nu-bulb hl" d="M${x - 5} ${y - 14}C${x - 20} ${y - 8} ${x - 22} ${y + 9} ${x - 12} ${y + 10}H${x + 12}C${x + 22} ${y + 9} ${x + 20} ${y - 8} ${x + 5} ${y - 14}Z"/>`).join(''))}
      <g transform="translate(84 408)">${part('myelin', `<circle r="55" class="nu-schw hl"/><path class="nu-wrap" d="${spiral(20, 45, 7)}"/><circle r="18" class="nu-axc"/><ellipse cx="38" cy="-32" rx="13" ry="7" transform="rotate(42 38 -32)" class="nu-nuc"/>`, true)}<text y="76" text-anchor="middle" class="nu-cap">Cắt ngang sợi có myelin</text></g>
      <g data-epsp pointer-events="none">${'<circle r="4.6" class="nu-epsp"/>'.repeat(TIPS.length)}</g>
      <g data-flash pointer-events="none">${'<circle r="17" class="nu-flash"/>'.repeat(NODES)}</g>
      <path data-cur class="nu-cur" d="M0 0" pointer-events="none"/><circle data-imp r="8" class="nu-imp" pointer-events="none"/>
      <g data-imps pointer-events="none">${'<circle r="6" class="nu-imp"/>'.repeat(ENDS.length)}</g>
      ${quiz ? '' : ring(AX.at(EDGE[2])[0], AX.at(EDGE[2])[1], 25, 0.8, -0.6, 'membrane', 'Phóng to màng sợi trục') + ring(326, 594, 29, 0.85, -0.5, 'synapse', 'Phóng to synapse')}`;
  }

  // ---------------------------------------------------------------------------
  // 3. MÀNG SỢI TRỤC (tại một eo Ranvier)
  // ---------------------------------------------------------------------------
  const my = (x) => 300 + 7 * Math.sin(x / 92), wave = (d) => smooth(Array.from({ length: 25 }, (_, i) => [-10 + i * 26, my(-10 + i * 26) + d]));
  const CH = { na1: 92, na2: 196, k: 312, leak: 412, pump: 520 };
  const half = (cls) => `<path class="${cls} hl" d="M-4 -46C-14 -56 -30 -52 -30 -36C-30 -18 -26 -8 -27 4C-28 20 -32 38 -22 46C-14 52 -4 46 -4 34C-4 16 -9 8 -9 -4C-9 -18 -3 -30 -4 -46Z"/>`;
  const channel = (key, cls, extra) => `<g transform="translate(${CH[key]} ${n1(my(CH[key]))})"><rect x="-42" y="-60" width="84" height="122" class="al-hitf"/><g data-half="${key}-">${half(cls)}</g><g data-half="${key}+"><g transform="scale(-1 1)">${half(cls)}</g></g>${extra || ''}</g>`;
  const BG = (() => { const r = A.rng(41), out = [], put = (kind, n, top) => { for (let i = 0; i < n; i++) { let p, k = 0; do { p = [24 + r() * 552, top ? 34 + r() * 176 : 448 + r() * 108]; k++; } while (k < 60 && out.some((o) => Math.hypot(o.x - p[0], o.y - p[1]) < 30)); out.push({ kind, x: p[0], y: p[1], f: r() * 6.28 }); } }; put('Na', 20, true); put('K', 3, true); put('K', 19, false); put('Na', 3, false); return out; })();
  const ion = (kind) => `<g class="nu-ion"><circle r="10.5" fill="${kind === 'Na' ? NA : kind === 'K' ? K : CA}"/><text y="3.6">${kind}${kind === 'Ca' ? '²⁺' : '⁺'}</text></g>`;
  const SIGN = Array.from({ length: 12 }, (_, i) => 30 + i * 49).filter((x) => Object.values(CH).every((c) => Math.abs(c - x) > 34));
  function membraneSvg() {
    return `<g clip-path="url(#nu-lens)"><rect width="600" height="600" class="nu-out"/><path class="nu-in" d="${wave(0)}L620 620L-20 620Z"/><path data-tint class="nu-tint" d="${wave(0)}L620 620L-20 620Z"/>
      ${part('bilayer', `<path class="al-hit" stroke-width="66" d="${wave(0)}"/><path class="nu-oil" d="${wave(0)}"/><path class="nu-tail" d="${wave(-13)}"/><path class="nu-tail" d="${wave(13)}"/><path class="nu-head" d="${wave(-29)}"/><path class="nu-head" d="${wave(29)}"/>`)}
      ${part('na_channel', ['na1', 'na2'].map((k) => channel(k, 'nu-na', `<g data-ball="${k}"><path data-chain="${k}" class="nu-chain"/><circle r="9.5" class="nu-ball hl"/></g>`)).join(''))}
      ${part('k_channel', channel('k', 'nu-k'))}
      ${part('leak', channel('leak', 'nu-leak'))}
      ${part('pump', `<g transform="translate(${CH.pump} ${n1(my(CH.pump))})"><path data-pump class="nu-pump hl"/><rect x="-46" y="-60" width="92" height="132" class="al-hitf"/><g data-atp><path class="nu-atp" d="M0 -14L4 -5L14 -8L8 0L14 8L4 5L0 14L-4 5L-14 8L-8 0L-14 -8L-4 -5Z"/><text y="4" class="nu-atpt">ATP</text></g></g>`)}
      <g class="nu-sign" pointer-events="none">${SIGN.map((x) => `<text data-sg="o" x="${x}" y="${n1(my(x) - 46)}">+</text><text data-sg="i" x="${x}" y="${n1(my(x) + 62)}">−</text>`).join('')}</g>
      <g data-bg pointer-events="none">${BG.map((b) => ion(b.kind)).join('')}</g>
      <g data-fna pointer-events="none">${ion('Na').repeat(10)}</g><g data-fk pointer-events="none">${ion('K').repeat(5)}</g><g data-fl pointer-events="none">${ion('K').repeat(2)}</g><g data-fp pointer-events="none">${ion('Na').repeat(3)}${ion('K').repeat(2)}</g>
      <g class="nu-side" pointer-events="none"><text x="16" y="24">OUTSIDE · Ngoài tế bào (Na⁺ cao)</text><text x="16" y="586">INSIDE · Trong sợi trục (K⁺ cao)</text></g>
      <g class="nu-lab" pointer-events="none">${[['na', 144, 'Kênh Na⁺'], ['k', CH.k, 'Kênh K⁺'], ['leak', CH.leak, 'Kênh rò K⁺'], ['pump', CH.pump, 'Bơm Na⁺/K⁺']].map(([k, x, t]) => `<g transform="translate(${x} 404)"><text>${t}</text><text y="16" data-lab="${k}" class="nu-state"></text></g>`).join('')}</g></g>
      <rect x="1.5" y="1.5" width="597" height="597" rx="26" class="nu-frame"/>`;
  }

  // ---------------------------------------------------------------------------
  // 4. SYNAPSE THẦN KINH–CƠ
  // ---------------------------------------------------------------------------
  const BULB = 'M264 -20C264 56 236 96 172 122C96 154 62 220 72 286C78 324 112 334 168 335H432C488 334 522 324 528 286C538 220 504 154 428 122C364 96 336 56 336 -20Z';
  const FOLDX = [30, 102, 174, 246, 318, 390, 462, 534], CREST = 382, FOLD = (() => { let d = `M-20 ${CREST}H${FOLDX[0]}`; FOLDX.forEach((x, i) => { d += `C${x + 8} ${CREST} ${x + 6} ${CREST + 14} ${x + 5} ${CREST + 34}C${x + 3} ${CREST + 58} ${x + 21} ${CREST + 58} ${x + 19} ${CREST + 34}C${x + 18} ${CREST + 14} ${x + 16} ${CREST} ${x + 24} ${CREST}H${i < 7 ? FOLDX[i + 1] : 620}`; }); return d; })();
  const MITOS = [[176, 200, -24], [424, 200, 20]];
  const ZONES = [150, 260, 340, 450], RECX = [70, 142, 214, 286, 358, 430, 502], CAX = [104, 205, 300, 395, 496];
  const VES = (() => { const r = A.rng(7), out = []; let k = 0; while (out.length < 20 && k++ < 3000) { const p = [100 + r() * 400, 160 + r() * 118]; if (Math.hypot((p[0] - 300) / 218, (p[1] - 232) / 96) < 0.94 && out.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 34) && MITOS.every((m) => Math.abs(p[0] - m[0]) > 50 || Math.abs(p[1] - m[1]) > 32)) out.push(p); } return out; })();
  const vesicle = `<circle r="14.5" class="nu-ves hl"/>${[[-5, -4], [4, -6], [6, 3], [-1, 5], [-7, 3], [1, -1]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${ACH}"/>`).join('')}`;
  const mito = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-34" y="-15" width="68" height="30" rx="15" class="nu-mito hl"/><path class="nu-cris" d="M-24 -9q3 9 0 17M-14 -13v17M-4 -4v17M6 -13v17M16 -4v17M24 -10v12"/></g>`;
  const NACH = 32;
  function synapseSvg() {
    return `<g clip-path="url(#nu-lens)"><rect width="600" height="600" class="nu-out"/>
      ${part('cleft', '<rect x="0" y="326" width="600" height="112" class="nu-cleft hlf"/>')}
      ${part('post_membrane', `<path class="nu-post" d="${FOLD}V620H-20Z"/><path class="nu-postl hl" d="${FOLD}"/>`)}
      <g pointer-events="none">${[492, 530, 568].map((y) => `<path class="nu-myo" d="M0 ${y}H600"/><path class="nu-myoz" d="M0 ${y}H600"/>`).join('')}<ellipse cx="482" cy="466" rx="42" ry="11" class="nu-nuc"/></g>
      ${part('bouton', `<path class="nu-bul hl" d="${BULB}"/><path data-tint class="nu-btint" d="${BULB}"/><path class="nu-neurof" d="M290 -10C290 60 280 96 250 124M300 -10V118M310 -10C310 60 320 96 350 124"/>`)}
      ${part('myelin', '<path class="nu-cuff hl" d="M250 -20C250 10 249 34 244 46C250 54 260 50 263 42C265 24 265 4 265 -20ZM350 -20C350 10 351 34 356 46C350 54 340 50 337 42C335 24 335 4 335 -20Z"/>', true)}
      ${part('mitochondria', MITOS.map((m) => mito(...m)).join(''))}
      ${part('vesicle', VES.map((p) => `<g transform="translate(${n1(p[0])} ${n1(p[1])})">${vesicle}</g>`).join('') + ZONES.map((x) => `<g data-dock>${vesicle}</g><path class="nu-snare" d="M${x - 12} 326l5 -9M${x + 12} 326l-5 -9"/>`).join(''))}
      ${part('ca_channel', CAX.map((x) => `<g transform="translate(${x} 333)"><g data-ca="-"><rect x="-13" y="-13" width="10" height="27" rx="5" class="nu-cach hl"/></g><g data-ca="+"><rect x="3" y="-13" width="10" height="27" rx="5" class="nu-cach hl"/></g><rect x="-19" y="-20" width="38" height="40" class="al-hitf"/></g>`).join(''))}
      ${part('achr', RECX.map((x) => `<g transform="translate(${x} ${CREST})"><g data-rec="-"><path class="nu-rec hl" d="M-3 -14C-12 -18 -17 -10 -14 0C-12 8 -14 16 -8 18C-3 18 -3 8 -4 0Z"/></g><g data-rec="+"><path class="nu-rec hl" d="M3 -14C12 -18 17 -10 14 0C12 8 14 16 8 18C3 18 3 8 4 0Z"/></g><rect x="-19" y="-20" width="38" height="42" class="al-hitf"/></g>`).join(''))}
      ${part('ache', FOLDX.slice(1, 7).map((x) => `<g transform="translate(${x + 12} ${CREST + 24})"><path class="nu-ache hl" d="M-6 8C-13 2 -10 -9 -2 -9L1 -2L5 -8C12 -4 11 6 5 9C1 11 -3 11 -6 8Z"/><rect x="-14" y="-16" width="28" height="36" class="al-hitf"/></g>`).join(''))}
      <g data-can pointer-events="none">${ion('Ca').repeat(10)}</g><g data-nan pointer-events="none">${ion('Na').repeat(7)}</g>
      <g data-ach pointer-events="none">${`<g><circle r="5.2" class="nu-ach"/><circle r="3.4" class="nu-cho"/><rect x="-3" y="-3" width="6" height="6" class="nu-ace"/></g>`.repeat(NACH)}</g>
      ${part('ach', '<ellipse cx="300" cy="358" rx="30" ry="12" class="al-hitf"/>', true)}
      <g class="nu-side" pointer-events="none"><text x="16" y="24">PRESYNAPTIC · Trước synapse</text><text x="16" y="586">MUSCLE FIBRE · Sợi cơ (sau synapse)</text></g></g>
      <rect x="1.5" y="1.5" width="597" height="597" rx="26" class="nu-frame"/>`;
  }

  // ---------------------------------------------------------------------------
  // 5. SÂN KHẤU
  // ---------------------------------------------------------------------------
  const VIEWS = [['neuron', 'Motor neuron', 'Nơ-ron vận động'], ['membrane', 'Axon membrane', 'Màng sợi trục & kênh ion'], ['synapse', 'Synapse', 'Synapse thần kinh–cơ']];
  const nodeAt = (i) => AX.at(EDGE[i]).slice(0, 2).map(n1);
  const LABELS = {
    neuron: [
      ['s', 60, 'Dendrites', 'Sợi nhánh', [n1(DEND[0].tip ? 100 : 100), 150]], ['s', 200, 'Cell body (soma)', 'Thân nơ-ron', [116, 196]], ['s', 270, 'Nucleus', 'Nhân', [146, 190]], ['s', 350, 'Myelin (cross-section)', 'Bao myelin cắt ngang', [54, 396]], ['s', 560, 'Axon terminal', 'Cúc tận cùng', [98, 594]], ['s', 650, 'Muscle fibre', 'Sợi cơ vân', [44, 646]],
      ['e', 60, 'Axon hillock', 'Đồi sợi trục', [222, 192]], ['e', 150, 'Schwann cell', 'Tế bào Schwann', sub(...SEGS[1], 17)[5].map(n1)], ['e', 330, 'Myelin sheath', 'Bao myelin', sub(...SEGS[2], 9)[7].map(n1)], ['e', 440, 'Node of Ranvier', 'Eo Ranvier', nodeAt(4)], ['e', 540, 'Axon', 'Sợi trục', TWIGS[3].at(0.45).slice(0, 2).map(n1)], ['e', 650, 'Neuromuscular junction', 'Synapse thần kinh–cơ', [330, 606]]
    ],
    membrane: [
      ['s', 200, 'Voltage-gated Na⁺ channel', 'Kênh Na⁺ cổng điện thế', [CH.na1 - 20, 268]], ['s', 400, 'Inactivation gate', 'Cổng bất hoạt', [CH.na1 - 26, 362]], ['s', 300, 'Phospholipid bilayer', 'Lớp phospholipid kép', [22, 302]],
      ['e', 150, 'Voltage-gated K⁺ channel', 'Kênh K⁺ cổng điện thế', [CH.k + 16, 254]], ['e', 220, 'K⁺ leak channel', 'Kênh rò K⁺', [CH.leak + 18, 262]], ['e', 330, 'Na⁺/K⁺-ATPase', 'Bơm Na⁺/K⁺', [CH.pump + 26, 316]]
    ],
    synapse: [
      ['s', 60, 'Myelin ends', 'Hết bao myelin', [252, 34]], ['s', 200, 'Synaptic vesicle', 'Túi synapse', VES.reduce((a, b) => (b[0] < a[0] ? b : a)).map(n1)], ['s', 290, 'Ca²⁺ channel', 'Kênh Ca²⁺ cổng điện thế', [CAX[0] - 8, 332]], ['s', 370, 'Synaptic cleft', 'Khe synapse', [30, 358]], ['s', 470, 'Junctional fold', 'Nếp gấp màng sau', [FOLDX[0] + 12, CREST + 50]],
      ['e', 140, 'Mitochondrion', 'Ty thể', [418, 190]], ['e', 230, 'Axon terminal', 'Cúc tận cùng', [526, 262]], ['e', 330, 'ACh receptor', 'Thụ thể ACh', [RECX[6] + 10, CREST - 8]], ['e', 420, 'Acetylcholinesterase', 'Enzyme AChE', [FOLDX[6] + 14, CREST + 24]], ['e', 530, 'Myofibrils', 'Vi sợi cơ', [540, 530]]
    ]
  };
  const run = A.loop({ id: 'neuron', api: API, selector: '.nu-stage', bind, frame });

  function stage(ctx) {
    const sel = KIT.state.selectedPart, sp = ctx.module.parts[sel];
    if (typeof KIT.state.stimMv === 'number') st.stim = KIT.state.stimMv;
    if (ctx.stepIdx !== st.step) { st.step = ctx.stepIdx; st.view = ['neuron', 'membrane', 'membrane', 'membrane', 'membrane', 'neuron', 'synapse'][st.step]; st.full = false; const r = range(); st.t = run.calm() ? r[0] + (r[1] - r[0]) * [0.02, 0.75, 0.76, 0.5, 0.25, 0.3, 0.33][st.step] : r[0]; }
    if (sel !== st.sel) { if (st.sel && sp && sp.view !== st.view) st.view = sp.view; st.sel = sel; }
    const quiz = ctx.isQuiz, view = quiz ? A.quizView(ctx.module) : st.view, tight = A.tight(), big = view !== 'neuron', h = big ? 600 : 696; st.shown = view;
    Promise.resolve().then(run.attach);
    const L = LABELS[view].map(([s, y, en, vi, to]) => [s === 's' ? -196 : 796, y, s === 's' ? 'start' : 'end', en, vi, to]);
    return `${quiz ? '' : A.viewTabs(API, VIEWS, view)}
    <svg viewBox="${tight ? (big ? '-4 0 608 600' : `-34 0 638 ${h}`) : `-204 0 1008 ${h}`}" class="anat-svg-canvas al-stage nu-stage w-full h-auto select-none" role="group" aria-label="${{ neuron: 'Nơ-ron vận động: sợi nhánh, thân, đồi sợi trục, sợi trục có myelin, eo Ranvier và cúc tận cùng trên sợi cơ', membrane: 'Màng sợi trục với kênh Na⁺, kênh K⁺, kênh rò và bơm Na⁺/K⁺', synapse: 'Synapse thần kinh–cơ: cúc tận cùng, túi ACh, khe synapse và màng sợi cơ' }[view]}">
      <defs><clipPath id="nu-lens"><rect x="1.5" y="1.5" width="597" height="597" rx="26"/></clipPath></defs>
      ${{ neuron: neuronSvg, membrane: membraneSvg, synapse: synapseSvg }[view](quiz)}
      ${tight ? '' : A.labels(L)}
    ${A.quizPins(ctx.module, view)}</svg>
    ${quiz ? '' : `<div class="al-hud">${[['vm', 'Membrane potential · Điện thế màng'], ['phase', 'Phase · Giai đoạn'], ['gates', 'Na⁺ / K⁺ channels · Kênh'], ['extra', 'Conduction · Dẫn truyền']].map(([k, n]) => `<div><small>${n}</small><b data-al-out="${k}"></b></div>`).join('')}</div>
    ${graph()}
    <div class="al-panel"><div class="al-row">${run.button()}<button type="button" class="al-btn" data-nu-full aria-pressed="${st.full}" onclick="${API}.fullCycle()">Cả chu kỳ</button><button type="button" class="al-btn" data-nu-my aria-pressed="${st.myelin}" onclick="${API}.toggleMyelin()"><span data-al-out="mybtn"></span><small>Nhảy cóc / liên tục</small></button></div>
    <div class="al-sliders">${A.slider({ id: 'anat-slider-stim', out: 'stim', label: 'Stimulus · Kích thích', min: -70, max: -35, value: st.stim, on: `${API}.setStim(this.value)`, lo: 'Yếu', hi: 'Mạnh' })}${A.slider({ id: 'nu-time', out: 'time', label: 'Time · Thời gian', min: 0, max: TMAX * 100, value: Math.round(st.t * 100), on: `${API}.scrub(this.value)`, lo: 'Nghỉ', hi: 'Trở về nghỉ' })}</div></div>`}`;
  }
  // Đồ thị nằm ngay dưới hình để nhìn cùng lúc với kênh ion
  const gx = (t) => 46 + (t / TMAX) * 502, gy = (v) => 22 + ((40 - v) / 130) * 150;
  const curve = () => Array.from({ length: 241 }, (_, i) => { const t = (i / 240) * TMAX; return `${i ? 'L' : 'M'}${n1(gx(t))} ${n1(gy(volt(t)))}`; }).join('');
  const graph = () => `<svg viewBox="0 0 560 206" class="nu-graph w-full h-auto" role="img" aria-label="Điện thế màng theo thời gian: nghỉ −70, ngưỡng −55, đỉnh +30, quá phân cực −80 mV"><rect data-band y="14" height="166" fill="var(--accent-soft)"/>
    ${[[30, '+30'], [0, '0'], [-55, '−55'], [-70, '−70']].map(([v, t]) => `<line x1="46" x2="548" y1="${n1(gy(v))}" y2="${n1(gy(v))}" class="al-grid${v === -55 ? ' nu-thr' : ''}"/><text x="40" y="${n1(gy(v) + (v === -70 ? 8 : v === -55 ? 0 : 4))}" text-anchor="end" class="al-axis">${t}</text>`).join('')}<text x="546" y="${n1(gy(-55) - 5)}" text-anchor="end" class="al-axis">Threshold · Ngưỡng −55 mV</text><text x="546" y="${n1(gy(30) - 5)}" text-anchor="end" class="al-axis">mV</text>
    <path data-curve class="al-curve" stroke="var(--accent)"/><line y1="14" y2="180" class="al-cursor"/><circle r="6.5" class="al-dot" fill="#FACC15"/>${[0, 1, 2, 3, 4, 5].map((t) => `<text x="${n1(gx(t))}" y="198" text-anchor="middle" class="al-axis">${t}${t === 5 ? ' ms' : ''}</text>`).join('')}</svg>`;

  function bind(root, host, set) {
    const q = (s) => root.querySelector(s), kids = (s) => { const g = q(s); return g ? Array.from(g.children) : []; }, all = (s) => Array.from(root.querySelectorAll(s));
    st.el = {
      view: st.shown, set, scrub: host.querySelector('#nu-time'), graph: host.querySelector('.nu-graph'), epsp: kids('[data-epsp]'), flash: kids('[data-flash]'), cur: q('[data-cur]'), imp: q('[data-imp]'), imps: kids('[data-imps]'), sheath: all('[data-myelin],[data-schwann]'),
      half: all('[data-half]'), ball: all('[data-ball]'), pump: q('[data-pump]'), atp: q('[data-atp]'), sg: all('[data-sg]'), bg: kids('[data-bg]'), fna: kids('[data-fna]'), fk: kids('[data-fk]'), fl: kids('[data-fl]'), fp: kids('[data-fp]'), lab: all('[data-lab]'), tint: q('[data-tint]'),
      dock: all('[data-dock]'), ca: all('[data-ca]'), rec: all('[data-rec]'), can: kids('[data-can]'), nan: kids('[data-nan]'), ach: kids('[data-ach]').map((g) => ({ g, c: Array.from(g.children) }))
    };
    redrawCurve();
  }
  const redrawCurve = () => { const g = st.el && st.el.graph; if (!g) return; g.querySelector('[data-curve]').setAttribute('d', curve()); const r = range(), b = g.querySelector('[data-band]'); b.setAttribute('x', n1(gx(r[0]))); b.setAttribute('width', n1(gx(Math.min(TMAX, r[1])) - gx(r[0]))); };
  const move = (el, x, y, o, r) => { el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${r ? ` rotate(${Math.round(r)})` : ''}`); el.style.opacity = o.toFixed(2); };
  const slot = (x) => ((x % 1) + 1) % 1, fade = (u) => clamp(Math.min(u / 0.12, (1 - u) / 0.12), 0, 1);

  function frame(dt) {
    const e = st.el; if (!e || e.view !== st.shown) return false;
    const r = range(); st.w += dt; st.t += dt * r[2]; if (dt && (st.t >= r[1] || st.t < r[0] - 0.01)) st.t = r[0];
    const a = since(st.t), v = volt(st.t);
    ({ neuron: drawNeuron, membrane: drawMembrane, synapse: drawSynapse })[st.shown](e, a, v);
    readouts(e, a, v);
    return false;
  }
  function drawNeuron(e, a, v) {
    e.epsp.forEach((el, i) => { const u = clamp((st.t - (i % 5) * 0.05) / (T0 - 0.12), 0, 1), p = TIPS[i].tip.at(u); move(el, p[0], p[1], st.stim > -69 && u > 0 && u < 1 && i / TIPS.length < (st.stim + 72) / 30 ? 1 : 0); });
    e.sheath.forEach((g) => { g.style.opacity = st.myelin ? 1 : 0.1; });
    const on = a >= 0, x = Math.max(0, a / HOP), total = NODES;
    e.flash.forEach((el, i) => { const p = AX.at(EDGE[i]), d = a - i * HOP; move(el, p[0], p[1], st.myelin && on ? 0.85 * win(d, -0.04, 0.05, 0.12, 0.5) : 0); });
    // Có myelin: xung "nhảy" từ eo này sang eo kế; không myelin: lan liên tục, chậm hơn
    const slow = a / 2.9, hop = Math.floor(x), k = x - hop, jump = ramp(k, 0.42, 0.95), u = st.myelin ? (hop < total ? EDGE[hop] + ((hop + 1 < total ? EDGE[hop + 1] : 1) - EDGE[hop]) * jump : 1) : EDGE[0] + slow * (1 - EDGE[0]);
    const live = on && (st.myelin ? x < total : slow < 1), p = AX.at(clamp(u, 0, 1)); move(e.imp, p[0], p[1], live ? 1 : 0);
    if (live && st.myelin && hop < total) { const u0 = EDGE[hop], u1 = hop + 1 < total ? EDGE[hop + 1] : 1; e.cur.setAttribute('d', `${smooth(sub(u0, u1, 25))}${smooth(sub(u0, u1, -25))}`); e.cur.style.opacity = win(k, 0.02, 0.2, 0.7, 0.98).toFixed(2); } else if (live && !st.myelin) { e.cur.setAttribute('d', smooth(sub(Math.max(EDGE[0], u - 0.05), Math.min(1, u + 0.02), 0, 5))); e.cur.style.opacity = 1; } else e.cur.style.opacity = 0;
    const b = (a - (st.myelin ? total * HOP : 2.9)) / 0.35; e.imps.forEach((el, i) => { const q = TWIGS[i].at(b); move(el, q[0], q[1], on && b > 0 && b < 1.6 ? clamp((1.6 - b) / 0.5, 0, 1) : 0); });
  }
  const openTo = (els, w) => els.forEach((g) => { const [key, sg] = [(g.dataset.half || g.dataset.ca || g.dataset.rec).slice(0, -1), (g.dataset.half || g.dataset.ca || g.dataset.rec).slice(-1)]; g.setAttribute('transform', `translate(${n1((sg === '-' ? -1 : 1) * w(key))} 0)`); });
  const PUMPS = [ // E1 mở vào trong, E2 mở ra ngoài
    [[-34, -36], [-14, -48], [0, -34], [14, -48], [34, -36], [38, 0], [34, 34], [40, 58], [20, 60], [13, 30], [0, 16], [-13, 30], [-20, 60], [-40, 58], [-34, 34], [-38, 0]],
    [[-40, -54], [-20, -56], [-12, -26], [0, -12], [12, -26], [20, -56], [40, -54], [38, 0], [36, 34], [32, 56], [14, 62], [0, 58], [-14, 62], [-32, 56], [-36, 34], [-38, 0]]];
  function drawMembrane(e, a, v) {
    const na = gNa(a), k = gK(a), off = shut(a);
    openTo(e.half, (key) => (key === 'leak' ? 5 : key === 'k' ? k * 8 : Math.max(na, off) * 8));
    e.ball.forEach((g) => { const q = mix([-26, 64], [0, 44], off), ch = g.querySelector('path'); ch.setAttribute('d', `M-20 44Q-32 ${n1(58 + off * 6)} ${n1(q[0])} ${n1(q[1])}`); g.querySelector('circle').setAttribute('transform', `translate(${n1(q[0])} ${n1(q[1])})`); });
    const pos = clamp((v + 12) / 24, 0, 1); e.sg.forEach((t) => { const plus = (t.dataset.sg === 'i') === pos > 0.5; const s = plus ? '+' : '−'; if (t.textContent !== s) t.textContent = s; t.style.fill = plus ? '#EF4444' : '#3B82F6'; });
    e.tint.style.opacity = (clamp((v + 70) / 100, 0, 1) * 0.42).toFixed(2);
    e.bg.forEach((el, i) => { const b = BG[i]; move(el, b.x + Math.sin(st.w * 0.7 + b.f) * 5, b.y + Math.cos(st.w * 0.6 + b.f * 2) * 5, 1); });
    e.fna.forEach((el, i) => { const u = slot(a * 3.2 + (i >> 1) / 5), x = CH[i % 2 ? 'na2' : 'na1'], y = my(x) - 86 + u * 190, w = 1 - Math.abs(clamp((y - my(x)) / 80, -1, 1)); move(el, x + (1 - w) * 16 * (i % 4 < 2 ? 1 : -1), y, na > 0.35 ? fade(u) * ramp(na, 0.35, 0.7) : 0); });
    e.fk.forEach((el, i) => { const u = slot(a * 1.7 + i / 5), y = my(CH.k) + 96 - u * 186, w = 1 - Math.abs(clamp((y - my(CH.k)) / 80, -1, 1)); move(el, CH.k + (1 - w) * 15 * (i % 2 ? 1 : -1), y, k > 0.25 ? fade(u) * ramp(k, 0.25, 0.6) : 0); });
    e.fl.forEach((el, i) => { const u = slot(st.w * 0.16 + i / 2 + 0.1), y = my(CH.leak) + 90 - u * 176; move(el, CH.leak + Math.sin(u * 6.28) * 5, y, fade(u) * 0.95); });
    // Bơm: 0–0,45 nhận 3 Na⁺ rồi đẩy ra; 0,5–0,95 nhận 2 K⁺ rồi đưa vào
    const c = slot(st.w * 0.17 + 0.2), out = win(c, 0.3, 0.4, 0.8, 0.9), py = my(CH.pump);
    e.pump.setAttribute('d', smooth(PUMPS[0].map((p, i) => mix(p, PUMPS[1][i], out)), true)); move(e.atp, 0, 86 - 22 * ramp(c, 0.1, 0.28), win(c, 0.03, 0.1, 0.34, 0.44));
    e.fp.forEach((el, i) => {
      const nas = i < 3, j = nas ? i - 1 : i - 3.5; let y, o;
      if (nas) { y = c < 0.3 ? 118 - 74 * ramp(c, 0.02, 0.24) - (j ? 0 : 8) : 44 - (j ? 0 : 8) - 82 * ramp(c, 0.3, 0.42) - 62 * ramp(c, 0.44, 0.58); o = win(c, 0.02, 0.07, 0.52, 0.6); }
      else { y = c < 0.8 ? -110 + 66 * ramp(c, 0.54, 0.74) : -44 + 82 * ramp(c, 0.8, 0.9) + 60 * ramp(c, 0.9, 0.99); o = win(c, 0.52, 0.58, 0.95, 1); }
      move(el, CH.pump + j * (nas ? 19 : 20) * (Math.abs(y) < 50 ? 0.62 : 1), py + y, o);
    });
    const naS = na > 0.35 ? 'MỞ' : off > 0.4 ? 'BẤT HOẠT' : 'ĐÓNG', kS = k > 0.25 ? 'MỞ' : 'ĐÓNG';
    e.lab.forEach((t) => { const s = { na: naS, k: kS, leak: 'LUÔN MỞ', pump: '3 Na⁺ ra : 2 K⁺ vào' }[t.dataset.lab]; if (t.textContent !== s) { t.textContent = s; t.setAttribute('class', `nu-state ${s === 'MỞ' || s === 'LUÔN MỞ' ? 'is-open' : s === 'BẤT HOẠT' ? 'is-off' : ''}`); } });
  }
  const SPREAD = (() => { const r = A.rng(53); return Array.from({ length: NACH }, (_, i) => { const z = ZONES[i % 4], bind = i < RECX.length * 2, near = FOLDX.slice(1, 7).map((x) => x + 12), rx = bind ? RECX[i % 7] + (i < 7 ? -10 : 10) : null, z2 = bind ? ZONES.reduce((p, q) => (Math.abs(q - rx) < Math.abs(p - rx) ? q : p)) : z, mid = bind ? [rx, CREST - 19] : [z + (r() - 0.5) * 100, 348 + r() * 18], ex = near.reduce((p, q) => (Math.abs(q - mid[0]) < Math.abs(p - mid[0]) ? q : p)); return { z: z2, bind, mid, ex, h: r(), back: [CAX, ZONES].flat().reduce((p, q) => (Math.abs(q + 30 - ex) < Math.abs(p + 30 - ex) ? q : p)) + 30 }; }); })();
  function drawSynapse(e, a, v) {
    const ca = gCa(a); openTo(e.ca, () => ca * 5); e.tint.style.opacity = (clamp((v + 70) / 100, 0, 1) * 0.5).toFixed(2);
    e.can.forEach((el, i) => { const x = CAX[i % 5], u = slot(a * 1.9 + (i >> 2) / 3 + i * 0.13), to = [x + (ZONES.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p)) - x) * 0.55, 296], p = u < 0.55 ? [x, 372 - u * 90] : mix([x, 322.5], to, (u - 0.55) / 0.45); move(el, p[0], p[1], ca > 0.2 ? fade(u) * ca : 0); });
    e.dock.forEach((g, i) => { const d = a - i * 0.05, f = ramp(d, 0.55, 0.78), back = ramp(d, 2.7, 3.5), y = back > 0 ? 270 + 40 * back : 310 + 18 * f; move(g, ZONES[i], y, back > 0 ? back : 1 - ramp(d, 0.7, 0.9)); });
    const bound = win(a, 1.05, 1.25, 1.75, 2.05); openTo(e.rec, () => bound * 4);
    e.nan.forEach((el, i) => { const u = slot(a * 1.5 + i * 0.31); move(el, RECX[i], 352 + u * 96, bound > 0.3 ? fade(u) * bound : 0); });
    e.ach.forEach(({ g, c }, i) => {
      const s = SPREAD[i], t0 = 0.72 + (i % 4) * 0.05 + s.h * 0.12, d1 = ramp(a, t0, t0 + 0.42), leave = 1.8 + s.h * 0.3, d2 = ramp(a, s.bind ? leave : leave - 0.5, s.bind ? leave + 0.5 : leave), cut = (s.bind ? leave + 0.5 : leave), d3 = ramp(a, cut, cut + 0.9);
      const e0 = [s.ex, CREST + 10], p = d2 > 0 ? mix(s.mid, e0, d2) : mix([s.z + (s.h - 0.5) * 16, 330], s.mid, d1), w = d3 > 0 ? mix(e0, [s.back, 340], d3) : p;
      move(g, w[0], w[1], a > t0 - 0.02 ? 1 - ramp(a, cut + 0.75, cut + 1) : 0); const split = d3 > 0;
      c[0].style.display = split ? 'none' : ''; c[1].style.display = c[2].style.display = split ? '' : 'none'; if (split) c[2].setAttribute('transform', `translate(${n1(9 + d3 * 26)} ${n1(d3 * 14)})`);
    });
  }
  const mv = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(Math.round(v)))} mV`;
  function readouts(e, a, v) {
    const set = e.set, p = phaseOf(st.t), na = gNa(a), k = gK(a), naS = na > 0.35 ? 'Mở' : shut(a) > 0.4 ? 'Bất hoạt' : 'Đóng', kS = k > 0.25 ? 'Mở' : 'Đóng';
    set('vm', mv(v)); set('phase', `${PHASE[p][0]} · ${PHASE[p][1]}`); set('gates', `Na⁺: ${naS} · K⁺: ${kS}`);
    set('extra', !fired() ? 'Không phát xung' : st.shown === 'synapse' ? (a < 0.25 ? 'Xung tới cúc tận cùng' : a < 0.55 ? 'Ca²⁺ đi vào' : a < 1.05 ? 'Xuất bào, ACh khuếch tán' : a < 1.9 ? 'ACh gắn thụ thể, Na⁺ vào cơ' : a < 3.5 ? 'AChE phân hủy ACh' : 'Tái tạo túi ACh') : st.myelin ? 'Nhảy cóc · ~60–120 m/s' : 'Liên tục · ~0,5–2 m/s');
    set('mybtn', st.myelin ? 'Myelin: CÓ' : 'Myelin: MẤT'); set('stim', `${mv(st.stim)} · ${fired() ? 'vượt ngưỡng' : 'dưới ngưỡng'}`); set('time', `${num(st.t, 2)} ms`);
    set('na', naS); set('k', kS); set('ca', gCa(a) > 0.2 ? 'Mở' : 'Đóng'); set('refr', !fired() || a < 0 || a >= 3.4 ? 'Không trơ' : a < 1.3 ? 'Trơ tuyệt đối' : 'Trơ tương đối'); set('peak', fired() ? '+30 mV' : `${mv(st.stim)} (không lan)`); set('epp', win(a, 1.05, 1.25, 1.75, 2.05) > 0.3 ? 'Na⁺ vào → khử cực màng cơ' : 'Nghỉ');
    if (e.scrub && document.activeElement !== e.scrub) e.scrub.value = String(Math.round(st.t * 100));
    if (e.graph) { const x = n1(gx(st.t)), c = e.graph.querySelector('.al-cursor'), o = e.graph.querySelector('.al-dot'); c.setAttribute('x1', x); c.setAttribute('x2', x); o.setAttribute('cx', x); o.setAttribute('cy', n1(gy(v))); }
  }
  const controls = () => `<div class="anat-parts-card">${A.reads([['na', 'Voltage-gated Na⁺ channel', 'Kênh Na⁺ cổng điện thế'], ['k', 'Voltage-gated K⁺ channel', 'Kênh K⁺ cổng điện thế'], ['ca', 'Terminal Ca²⁺ channel', 'Kênh Ca²⁺ ở cúc tận cùng'], ['refr', 'Refractory period', 'Giai đoạn trơ'], ['peak', 'Peak', 'Đỉnh điện thế'], ['epp', 'End-plate potential', 'Điện thế tấm vận động']])}
    <p class="al-note"><b>Tất cả hoặc không:</b> kéo thanh kích thích qua −55 mV thì đỉnh luôn là +30 mV; kích thích mạnh hơn chỉ làm chạm ngưỡng sớm hơn và tăng <b>tần số</b> xung.</p><p class="al-note">Đồ thị là điện thế tại đồi sợi trục (hình nơ-ron), tại đoạn màng đang xem, hoặc tại cúc tận cùng (hình synapse). Thời gian xung đi giữa các eo được kéo dài để dễ quan sát; thật ra mỗi bước chỉ ~0,02 ms. Hình không vẽ theo tỉ lệ.</p></div>`;

  const redraw = () => { if (window.IMAT_ANATOMY_SIM) window.IMAT_ANATOMY_SIM.refresh(); };
  const press = (attr, on) => document.querySelectorAll(`[${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
  window[API] = {
    toggle: run.toggle,
    setView(v) { st.view = v; const p = DATA.get('neuron').parts[KIT.state.selectedPart]; if (!p || p.view !== v) st.sel = KIT.state.selectedPart = { neuron: 'node', membrane: 'na_channel', synapse: 'vesicle' }[v]; redraw(); },
    setStim(v) { st.stim = KIT.state.stimMv = Number(v); redrawCurve(); frame(0); run.kick(); },
    toggleMyelin() { st.myelin = !st.myelin; press('data-nu-my', st.myelin); if (st.view !== 'neuron') { this.setView('neuron'); return; } st.t = Math.min(st.t, T0); if (run.still()) st.t = thrAt() + 1; frame(0); run.kick(); },
    fullCycle() { st.full = !st.full; press('data-nu-full', st.full); if (st.full) st.t = 0; if (st.full && run.still()) run.toggle(); redrawCurve(); frame(0); run.kick(); },
    scrub(v) { st.t = Number(v) / 100; st.full = true; run.pause(); press('data-nu-full', true); redrawCurve(); frame(0); },
    model: { volt, thrAt, phaseOf, fired, gNa, gK }
  };

  const STYLES = A.CSS + `
  .nu-stage { --nu-cell:#F7D79A; --nu-my:#FFF3D1; --nu-out:#E6F3FA; --nu-in:#FBE9C6; --nu-mus:#D9727A; --nu-schw:#BFE3D0; }
  html.dark .nu-stage { --nu-cell:#C99B4E; --nu-my:#E9DDB8; --nu-out:#1C3140; --nu-in:#4A3C22; --nu-mus:#9C454E; --nu-schw:#6FA68C; }
  .nu-stage path { stroke-linecap:round; stroke-linejoin:round; } .nu-dl { fill:none; stroke:var(--al-line); } .nu-df { fill:none; stroke:var(--nu-cell); pointer-events:none; } .nu-soma,.nu-bulb,.nu-bul { fill:var(--nu-cell); stroke:var(--al-line); stroke-width:2; } .nu-hil { fill:#F59E0B; stroke:var(--al-line); stroke-width:1.6; }
  .nu-nuc { fill:#7C5AA6; stroke:var(--al-line); stroke-width:1.4; } .nu-nucl { fill:#3B2358; pointer-events:none; } .nu-nissl { fill:#B7791F; opacity:.55; pointer-events:none; } .nu-axl { fill:none; stroke:var(--al-line); stroke-width:13; } .nu-axf { fill:none; stroke:var(--nu-cell); stroke-width:9.6; pointer-events:none; }
  .nu-stage .nu-myl { fill:none; stroke:var(--al-line); stroke-width:31; stroke-linecap:butt; } .nu-stage .nu-my { fill:none; stroke:var(--nu-my); stroke-width:27.6; stroke-linecap:butt; pointer-events:none; } .nu-lam { fill:none; stroke:#B08A3C; stroke-width:1.2; pointer-events:none; } .nu-core { fill:none; stroke:var(--nu-cell); stroke-width:9; pointer-events:none; } .nu-schw { fill:var(--nu-schw); stroke:var(--al-line); stroke-width:1.6; } .nu-wrap { fill:none; stroke:var(--nu-my); stroke-width:2.6; } .nu-axc { fill:var(--nu-cell); stroke:var(--al-line); stroke-width:1.6; }
  .nu-node { fill:#F59E0B; stroke:var(--al-line); stroke-width:1.6; } .nu-cap { font-size:13px; font-weight:600; fill:var(--text-secondary); } .nu-mus { fill:var(--nu-mus); stroke:var(--al-line); stroke-width:2; } .nu-stri { fill:none; stroke:#5B1A24; stroke-width:2.4; opacity:.4; pointer-events:none; }
  .nu-epsp { fill:#38BDF8; stroke:#0C4A6E; stroke-width:1.4; } .nu-flash { fill:#FACC15; stroke:#854D0E; stroke-width:1.6; } .nu-imp { fill:#FEF08A; stroke:#854D0E; stroke-width:2.2; } .nu-cur { fill:none; stroke:#EAB308; stroke-width:3.4; stroke-dasharray:7 6; } .nu-zoom { cursor:pointer; } .nu-zoom circle { fill:#fff; fill-opacity:.08; stroke:#0EA5E9; stroke-width:4; } .nu-zoom path { stroke:#0EA5E9; stroke-width:7; }
  .nu-out { fill:var(--nu-out); } .nu-in { fill:var(--nu-in); } .nu-tint { fill:#EF4444; opacity:0; pointer-events:none; } .nu-btint { fill:#FACC15; opacity:0; pointer-events:none; } .nu-frame { fill:none; stroke:var(--text-primary); stroke-width:2.4; pointer-events:none; } .nu-oil { fill:none; stroke:#FDE9B8; stroke-width:54; pointer-events:none; } .nu-stage .nu-tail { fill:none; stroke:#C08A3E; stroke-width:21; stroke-dasharray:1.6 4.8; stroke-linecap:butt; pointer-events:none; } .nu-head { fill:none; stroke:#D97745; stroke-width:12; stroke-dasharray:0 12.8; }
  .nu-na { fill:#F87171; stroke:#7F1D1D; stroke-width:2; } .nu-k { fill:#60A5FA; stroke:#1E3A8A; stroke-width:2; } .nu-leak { fill:#A5C8F0; stroke:#1E3A8A; stroke-width:2; } .nu-pump { fill:#34B27B; stroke:#064E3B; stroke-width:2; } .nu-ball { fill:#7F1D1D; stroke:#FECACA; stroke-width:1.6; } .nu-chain { fill:none; stroke:#7F1D1D; stroke-width:3; } .nu-atp { fill:#FACC15; stroke:#854D0E; stroke-width:1.4; transform:scale(1.5); } .nu-atpt { font:800 10px 'JetBrains Mono',monospace; text-anchor:middle; fill:#1B2430; }
  .nu-ion circle { stroke:#111827; stroke-width:1.3; } .nu-ion text { font:800 9px 'JetBrains Mono',monospace; text-anchor:middle; fill:#fff; } .nu-sign text { font:800 22px 'JetBrains Mono',monospace; text-anchor:middle; paint-order:stroke; stroke:var(--nu-out); stroke-width:4px; }
  .nu-side text { font-size:13.5px; font-weight:700; fill:var(--text-primary); } .nu-lab text { text-anchor:middle; font-size:13.5px; font-weight:700; fill:var(--text-primary); paint-order:stroke; stroke:var(--nu-in); stroke-width:4px; } .nu-lab .nu-state { font:800 12.5px 'JetBrains Mono',monospace; } html:not(.dark) .nu-state.is-open { fill:#15803D; } html.dark .nu-state.is-open { fill:#4ADE80; } html:not(.dark) .nu-state.is-off { fill:#B91C1C; } html.dark .nu-state.is-off { fill:#FCA5A5; }
  .nu-cleft { fill:#38BDF8; fill-opacity:.12; } .nu-post { fill:var(--nu-mus); } .nu-postl { fill:none; stroke:var(--al-line); stroke-width:4; } .nu-stage .nu-myo { stroke:#7B2733; stroke-width:24; opacity:.45; } .nu-stage .nu-myoz { stroke:#F8D3D0; stroke-width:24; stroke-dasharray:3 27; stroke-linecap:butt; opacity:.55; } .nu-neurof { fill:none; stroke:#92652A; stroke-width:1.6; opacity:.6; pointer-events:none; } .nu-cuff { fill:var(--nu-my); stroke:var(--al-line); stroke-width:1.8; }
  .nu-ves { fill:#FFF8E7; stroke:#92400E; stroke-width:2.2; } .nu-snare { fill:none; stroke:#7C2D12; stroke-width:3; } .nu-mito { fill:#FB923C; stroke:#7C2D12; stroke-width:2; } .nu-cris { fill:none; stroke:#7C2D12; stroke-width:2; pointer-events:none; } .nu-cach { fill:#4ADE80; stroke:#14532D; stroke-width:1.8; } .nu-rec { fill:#E11D48; stroke:#4C0519; stroke-width:1.8; } .nu-ache { fill:#0D9488; stroke:#042F2E; stroke-width:1.6; } .nu-ach { fill:${ACH}; stroke:#831843; stroke-width:1.3; } .nu-cho { fill:#A3E635; stroke:#365314; stroke-width:1.1; } .nu-ace { fill:#CBD5E1; stroke:#334155; stroke-width:1.1; }
  .nu-graph { display:block; padding:2px 6px 0; } .nu-thr { stroke:#F59E0B; stroke-dasharray:6 5; } .al-hud:has([data-al-out="gates"]) { grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); } .al-hud:has([data-al-out="gates"]) > div:not(:first-child) b { display:block; min-height:2.7em; font-family:'Be Vietnam Pro',sans-serif; font-size:13.5px; line-height:1.35; }
  `;

  // ---------------------------------------------------------------------------
  // 6. NỘI DUNG
  // ---------------------------------------------------------------------------
  const old = DATA.get('neuron') || { parts: {}, steps: [] };
  const P = (view, x, y, dot, base, own, trap) => { const b = { ...(old.parts[base] || {}), ...(own || {}) }; return { vi: b.vi, en: b.en, metrics: b.metrics || '', role: `${b.role}${trap ? ` ⚠️ Bẫy IMAT: ${trap}` : ''}`, view, dot, pin: { x: n1(x), y: n1(y) } }; };
  const D0 = track([[116, 164], [95, 156]]).at(0.5), sch = sub(...SEGS[1], 17)[5], mye = sub(...SEGS[0], 0)[5], nod = nodeAt(4);
  const parts = {
    dendrites: P('neuron', D0[0], D0[1], '#F7D79A', '', { vi: 'Sợi nhánh', en: 'dendrites', role: 'Nhánh ngắn nhận tín hiệu từ nơ-ron khác và đưa điện thế sau synapse về thân.', metrics: 'Mang tín hiệu VÀO thân nơ-ron' }),
    soma: P('neuron', 124, 208, '#F7D79A', '', { vi: 'Thân nơ-ron', en: 'cell body (soma)', role: 'Chứa nhân, lưới nội chất hạt (thể Nissl) và ty thể; tổng hợp protein và cộng gộp các tín hiệu tới.', metrics: 'Nơ-ron vận động: thân ở sừng trước tủy sống' }),
    nucleus: P('neuron', 152, 180, '#7C5AA6', '', { vi: 'Nhân', en: 'nucleus', role: 'Chứa DNA; nhân con lớn vì tế bào tổng hợp nhiều protein.', metrics: 'Hầu hết nơ-ron trưởng thành không phân chia' }),
    hillock: P('neuron', 224, 194, '#F59E0B', '', { vi: 'Đồi sợi trục', en: 'axon hillock', role: 'Nơi cộng gộp các điện thế sau synapse. Đoạn đầu sợi trục có rất nhiều kênh Na⁺ nên điện thế hoạt động khởi phát ở đây khi chạm ngưỡng.', metrics: 'Ngưỡng ~−55 mV' }, 'điện thế hoạt động bắt đầu ở đồi sợi trục, không phải ở sợi nhánh.'),
    axon: P('neuron', TWIGS[0].at(0.5)[0], TWIGS[0].at(0.5)[1], NERVE, 'axon'),
    myelin: P('neuron', mye[0], mye[1], '#FFF3D1', '', { vi: 'Bao myelin', en: 'myelin sheath', role: 'Nhiều lớp màng giàu lipid quấn quanh sợi trục, cách điện để dòng ion không rò qua màng.', metrics: 'Tăng tốc dẫn truyền tới ~120 m/s' }, 'bệnh đa xơ cứng (multiple sclerosis) mất myelin ở hệ thần kinh TRUNG ƯƠNG; Guillain–Barré ở NGOẠI BIÊN.'),
    schwann: P('neuron', sch[0], sch[1], '#6FA68C', '', { vi: 'Tế bào Schwann', en: 'Schwann cell', role: 'Tế bào thần kinh đệm ngoại biên; mỗi tế bào quấn một đoạn myelin của một sợi trục.', metrics: 'Một đoạn dài ~0,2–2 mm' }, 'ngoại biên là tế bào Schwann, trung ương là tế bào ít nhánh (oligodendrocyte).'),
    node: P('neuron', nod[0], nod[1], '#F59E0B', '', { vi: 'Eo Ranvier', en: 'node of Ranvier', role: 'Khoảng hở giữa hai đoạn myelin, tập trung kênh Na⁺ cổng điện thế. Điện thế hoạt động chỉ được tạo lại tại đây.', metrics: 'Rộng ~1 µm · ~2.000–12.000 kênh Na⁺/µm²' }, 'nhảy cóc nhanh hơn VÀ tốn ít ATP hơn, vì ít ion phải bơm lại.'),
    terminal: P('neuron', ENDS[0][0], ENDS[0][1], '#F7D79A', '', { vi: 'Cúc tận cùng', en: 'axon terminals', role: 'Đầu nhánh sợi trục, tạo synapse với sợi cơ và giải phóng acetylcholine.', metrics: 'Một nơ-ron + các sợi cơ nó chi phối = đơn vị vận động' }),
    muscle: P('neuron', 470, 640, '#D9727A', '', { vi: 'Sợi cơ vân', en: 'skeletal muscle fibre', role: 'Tế bào đích của nơ-ron vận động; điện thế ở màng cơ dẫn tới giải phóng Ca²⁺ từ lưới cơ tương và co cơ.', metrics: 'Nhiều nhân, có vân' }),
    bilayer: P('membrane', 144, my(144), '#D97745', '', { vi: 'Lớp phospholipid kép', en: 'phospholipid bilayer', role: 'Lõi kỵ nước không cho ion đi qua, nên ion phải qua kênh hoặc bơm.', metrics: 'Dày ~7–8 nm' }, 'ion nhỏ vẫn KHÔNG khuếch tán qua lớp lipid vì mang điện.'),
    na_channel: P('membrane', CH.na2 - 18, my(CH.na2) - 20, NA, 'na_channel', null, 'ở đỉnh, kênh BẤT HOẠT chứ không chỉ đóng lại.'), k_channel: P('membrane', CH.k + 18, my(CH.k) - 20, K, 'k_channel'),
    leak: P('membrane', CH.leak + 18, my(CH.leak) - 20, '#A5C8F0', '', { vi: 'Kênh rò K⁺', en: 'K⁺ leak channel', role: 'Luôn mở; K⁺ rò ra ngoài làm mặt trong màng âm, là nguyên nhân chính của điện thế nghỉ.', metrics: 'E_K ≈ −90 mV' }, 'điện thế nghỉ chủ yếu do K⁺ rò ra, bơm chỉ góp trực tiếp vài mV.'),
    pump: P('membrane', CH.pump, my(CH.pump), '#34B27B', 'pump', null, 'bơm KHÔNG gây ra tái cực; tái cực do K⁺ đi ra qua kênh.'),
    bouton: P('synapse', 505, 230, '#F7D79A', 'knob'), vesicle: P('synapse', VES[0][0], VES[0][1], '#FFF8E7', 'vesicle'), mitochondria: P('synapse', MITOS[0][0], MITOS[0][1], '#FB923C', 'mitochondria'),
    ca_channel: P('synapse', CAX[1], 333, CA, 'ca_channel', null, 'Ca²⁺ kích hoạt xuất bào, không phải Na⁺.'), ach: P('synapse', 300, 358, ACH, 'ach'), cleft: P('synapse', 16, 352, '#38BDF8', 'cleft'),
    achr: P('synapse', RECX[1] - 10, CREST, '#E11D48', 'achr', null, 'thụ thể này là kênh cổng LIGAND, không phải kênh cổng điện thế.'), ache: P('synapse', FOLDX[4] + 12, CREST + 24, '#0D9488', 'ache', { vi: 'Enzyme AChE' }),
    post_membrane: P('synapse', 120, 462, '#D9727A', '', { vi: 'Màng sau synapse (tấm vận động)', en: 'postsynaptic membrane (motor end plate)', role: 'Màng sợi cơ gấp nếp làm tăng diện tích; thụ thể ACh nằm ở đỉnh nếp, kênh Na⁺ ở đáy nếp.', metrics: 'Điện thế tấm vận động thường luôn vượt ngưỡng' })
  };
  const S = (i, own) => ({ ...(old.steps[i] || {}), ...own });
  const steps = [
    S(0, { short: 'Nghỉ (−70 mV)', mechanism: 'Nơ-ron vận động nhận tín hiệu ở <b>sợi nhánh (dendrites)</b>, cộng gộp tại <b>đồi sợi trục (axon hillock)</b> và dẫn xung theo <b>sợi trục (axon)</b> tới sợi cơ. Khi nghỉ, mặt trong màng âm hơn bên ngoài <b>70 mV</b>, chủ yếu vì K⁺ rò ra qua <b>kênh rò K⁺ (K⁺ leak channels)</b>. <b>Bơm Na⁺/K⁺-ATPase</b> giữ Na⁺ cao bên ngoài và K⁺ cao bên trong. Các kênh cổng điện thế đều đóng.' }),
    S(1, { title: 'Bước 2: Khử cực (Depolarisation – Na⁺ vào)', tag: 'Ngưỡng −55 mV · Kênh Na⁺ MỞ · Na⁺ vào', mechanism: 'Kích thích đưa màng tới <b>ngưỡng (threshold) −55 mV</b>. <b>Kênh Na⁺ cổng điện thế</b> mở hàng loạt, Na⁺ tràn vào theo cả chênh lệch nồng độ và điện thế. Màng bớt âm lại mở thêm kênh Na⁺: đây là <b>phản hồi dương (positive feedback)</b>. Kéo thanh kích thích xuống dưới −55 mV: màng chỉ nhích lên rồi về nghỉ, không có xung.', physiology: [['Điện thế màng', '−70 → −55 → +30 mV'], ['Kênh Na⁺ cổng điện thế', 'MỞ', 'open'], ['Kênh K⁺ cổng điện thế', 'ĐÓNG (mở chậm)', 'closed'], ['[Na⁺] ngoài / trong', '~145 / 15 mM'], ['Quy luật', 'tất cả hoặc không']], clinical: '<b>Thuốc tê (lidocaine)</b> và <b>tetrodotoxin</b> của cá nóc chẹn kênh Na⁺ cổng điện thế, nên không có xung thần kinh.', trap: 'Bẫy: định luật <b>"tất cả hoặc không" (all-or-none)</b>: kích thích mạnh hơn không làm đỉnh cao hơn mà làm <b>tăng tần số</b> xung.' }),
    S(2, { title: 'Bước 3: Đảo cực (Overshoot, +30 mV)', tag: 'Đỉnh +30 mV · Kênh Na⁺ BẤT HOẠT', mechanism: 'Mặt trong màng trở nên dương, đỉnh khoảng <b>+30 mV</b>. Ngay tại đỉnh, <b>cổng bất hoạt (inactivation gate)</b> bịt lỗ kênh Na⁺ từ phía trong tế bào, nên Na⁺ ngừng vào. <b>Kênh K⁺ cổng điện thế</b> bắt đầu mở. Kênh Na⁺ đang bất hoạt không thể mở lại dù kích thích mạnh: <b>giai đoạn trơ tuyệt đối (absolute refractory period)</b>.', physiology: [['Điện thế màng', '+30 mV (đỉnh)'], ['Kênh Na⁺ cổng điện thế', 'BẤT HOẠT', 'closed'], ['Kênh K⁺ cổng điện thế', 'bắt đầu MỞ', 'open'], ['E_Na', '≈ +60 mV'], ['Giai đoạn', 'trơ tuyệt đối']], clinical: 'Bệnh động kinh: <b>phenytoin</b> và <b>carbamazepine</b> giữ kênh Na⁺ ở trạng thái bất hoạt lâu hơn, giảm phát xung liên tục.', trap: 'Bẫy: đỉnh +30 mV KHÔNG đạt tới điện thế cân bằng của Na⁺ (E_Na ≈ +60 mV), vì kênh Na⁺ bất hoạt và kênh K⁺ bắt đầu mở.' }),
    S(3, { title: 'Bước 4: Tái cực (Repolarisation – K⁺ ra)', tag: 'Kênh K⁺ MỞ · K⁺ ra', mechanism: '<b>Kênh K⁺ cổng điện thế</b> mở, K⁺ đi <b>ra ngoài</b> theo chênh lệch nồng độ và điện thế, đưa màng từ +30 mV về −70 mV. Kênh Na⁺ vẫn bất hoạt nên không có Na⁺ vào thêm. Đoạn màng phía sau còn trơ, vì vậy xung chỉ lan về <b>một chiều</b>, tới cúc tận cùng.', physiology: [['Điện thế màng', '+30 → −70 mV'], ['Kênh K⁺ cổng điện thế', 'MỞ', 'open'], ['Kênh Na⁺ cổng điện thế', 'BẤT HOẠT', 'closed'], ['[K⁺] ngoài / trong', '~5 / 140 mM'], ['Giai đoạn', 'trơ tuyệt đối']], clinical: '<b>Tăng kali máu (hyperkalaemia)</b> làm giảm chênh lệch K⁺, màng nghỉ bớt âm, dễ gây rối loạn nhịp tim.' }),
    S(4, { title: 'Bước 5: Quá phân cực (Hyperpolarisation)', short: 'Quá phân cực' }),
    { short: 'Nhảy cóc', title: 'Bước 6: Dẫn truyền nhảy cóc (Saltatory conduction)', tag: 'Eo Ranvier → eo Ranvier · tới ~120 m/s',
      mechanism: '<b>Bao myelin (myelin sheath)</b> do <b>tế bào Schwann</b> tạo ra cách điện sợi trục, nên ion chỉ qua màng ở <b>eo Ranvier (nodes of Ranvier)</b>. Na⁺ vào ở một eo tạo dòng điện chạy trong sợi trục tới eo kế tiếp và đưa eo đó tới ngưỡng. Điện thế hoạt động vì thế "nhảy" từ eo này sang eo khác. Bấm nút <b>Myelin</b> để so với dẫn truyền liên tục ở sợi không có myelin.',
      physiology: [['Có myelin, đường kính lớn', '~60–120 m/s'], ['Không myelin', '~0,5–2 m/s'], ['Kênh Na⁺ tập trung ở', 'eo Ranvier'], ['Đỉnh xung dọc sợi trục', 'không giảm (+30 mV)'], ['ATP cho bơm Na⁺/K⁺', 'ít hơn sợi không myelin']],
      clinical: '<b>Đa xơ cứng (multiple sclerosis)</b>: miễn dịch phá myelin ở hệ thần kinh trung ương, xung chậm hoặc tắc. <b>Guillain–Barré</b>: mất myelin ở dây thần kinh ngoại biên.', trap: 'Bẫy: xung nhanh hơn khi có <b>myelin</b> và khi sợi trục <b>to hơn</b>, KHÔNG phải khi kích thích mạnh hơn. Xung không yếu dần dọc sợi trục vì được tạo lại ở mỗi eo.' },
    { short: 'Synapse', title: 'Bước 7: Synapse hóa học (Chemical synapse)', tag: 'Ca²⁺ vào · ACh ra · Na⁺ vào sợi cơ',
      mechanism: '(1) Xung tới <b>cúc tận cùng</b> làm mở <b>kênh Ca²⁺ cổng điện thế</b>, Ca²⁺ đi vào. (2) Ca²⁺ làm <b>túi synapse (synaptic vesicles)</b> hòa màng nhờ protein SNARE và giải phóng <b>acetylcholine (ACh)</b> bằng <b>xuất bào (exocytosis)</b>. (3) ACh khuếch tán qua <b>khe synapse</b>, gắn <b>thụ thể nicotinic</b>; kênh mở, Na⁺ vào làm khử cực màng sợi cơ. (4) <b>Acetylcholinesterase (AChE)</b> cắt ACh thành choline và acetate; choline được đưa trở lại cúc tận cùng.',
      physiology: [['Kênh Ca²⁺ cổng điện thế', 'MỞ', 'open'], ['Ca²⁺ ngoài / trong', '~2 mM / ~0,0001 mM'], ['Chậm synapse', '~0,5 ms'], ['Thụ thể ACh nicotinic', 'MỞ khi gắn 2 ACh', 'open'], ['Kết thúc tín hiệu', 'AChE phân hủy ACh']],
      clinical: '<b>Botulinum toxin</b> cắt SNARE, chặn giải phóng ACh gây liệt mềm. <b>Nhược cơ (myasthenia gravis)</b>: kháng thể chống thụ thể ACh. <b>Phospho hữu cơ</b> ức chế AChE gây co cứng.', trap: 'Bẫy: synapse hóa học dẫn <b>một chiều</b> vì túi chỉ có ở màng trước, thụ thể chỉ có ở màng sau. ACh ra khe bằng <b>xuất bào</b>, qua khe bằng <b>khuếch tán</b>, không qua kênh hay bơm.' }
  ];
  DATA.register({
    id: 'neuron', subject: 'bio', code: 'Bio 4.4', shortTitle: 'Hệ Thần kinh', title: 'Nơ-ron, Điện thế hoạt động & Synapse (Neuron, Action Potential & Synapse)',
    subtitle: 'Nơ-ron vận động có myelin, kênh ion trên màng sợi trục và synapse thần kinh–cơ, chạy cùng đồ thị điện thế màng', accentColor: '#CA8A04', defaultPart: 'hillock',
    legend: [{ color: NA, label: 'Na⁺' }, { color: K, label: 'K⁺' }, { color: CA, label: 'Ca²⁺' }, { color: ACH, label: 'Acetylcholine (ACh)' }, { color: NERVE, label: 'Xung thần kinh' }],
    parts, quizPins: Object.keys(parts), steps, stage, controls, styles: STYLES
  });
})();
