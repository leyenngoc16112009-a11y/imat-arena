// =============================================================================
// IMAT ARENA — Lý · Phòng Lab (Physics Lab)
//   Lab 1  Nhiệt động lực học: xi-lanh, pít-tông và đồ thị P–V sống
//   Lab 2  Mạch điện một chiều + Định luật Lenz (thả nam châm qua cuộn dây)
//   Lab 3  Cơ học: mặt phẳng nghiêng + ném xiên, kèm biểu đồ năng lượng
// Mọi con số và chuyển động đều lấy từ cùng một mô hình (window.IMAT_PHYSLAB.model).
// Nạp sau anatomy-live.js và khối "bộ lọc môn" trong index.html.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) return;
  const { clamp, n1, num, part, blend } = A;
  const sg = (x, d) => { const r = Number(x.toFixed(d || 0)); return `${r > 0 ? '+' : r < 0 ? '−' : ''}${num(Math.abs(x), d)}`; };
  const HOT = '#F97316', COLD = '#38BDF8', POS = '#14B8A6', NEG = '#F43F5E', NPOLE = '#DC2626', SPOLE = '#2563EB', GREEN = '#22C55E', VIO = '#A855F7', AMB = '#F59E0B';

  // ---------------------------------------------------------------------------
  // Dùng chung
  // ---------------------------------------------------------------------------
  const plainTex = (s) => s.replace(/\\(?:d?frac)\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)').replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1').replace(/\\Delta\s*/g, 'Δ').replace(/\\int/g, '∫').replace(/\\theta/g, 'θ').replace(/\\mu/g, 'μ').replace(/\\gamma/g, 'γ').replace(/\\Phi/g, 'Φ').replace(/\\varepsilon/g, 'ε').replace(/\\cdot/g, '·').replace(/\\le/g, '≤').replace(/\\(sin|cos|tan|ln)/g, '$1').replace(/\\[,;! ]/g, ' ').replace(/\\parallel/g, '∥').replace(/\\Rightarrow/g, '⇒').replace(/[{}\\]/g, '');
  const tex = (s) => { try { if (window.katex) return window.katex.renderToString(s, { throwOnError: false, strict: 'ignore' }); } catch (_) {} return `<span class="font-mono">${plainTex(s)}</span>`; };
  const formulas = (rows, note) => `<div class="anat-parts-card"><div class="text-xs font-semibold text-[var(--text-secondary)]">Formulas · Công thức</div><div class="pl-fx">${rows.map(([f, en, vi]) => `<div><div class="pl-f">${tex(f)}</div><small><b>${en}</b> · ${vi}</small></div>`).join('')}</div>${note ? `<p class="al-note">${note}</p>` : ''}</div>`;
  const hud = (rows) => `<div class="al-hud">${rows.map(([k, n]) => `<div><small>${n}</small><b data-al-out="${k}"></b></div>`).join('')}</div>`;
  const btn = (label, on, pressed, extra) => `<button type="button" class="al-btn" ${pressed == null ? '' : `aria-pressed="${!!pressed}"`} onclick="${on}" ${extra || ''}>${label}</button>`;
  const two = (en, vi) => `<span>${en}</span><small>${vi}</small>`;
  const en = (s) => `<br><em class="pl-en">EN: ${s}</em>`;
  const sub = (a, b) => `${a}<tspan dy="5" font-size="12">${b}</tspan>`;
  const text2 = (x, y, a, b, anchor) => `<g class="pl-lbl" pointer-events="none" text-anchor="${anchor || 'start'}"><text x="${x}" y="${y}">${a}</text><text x="${x}" y="${y + 16}" class="pl-vi">${b}</text></g>`;
  const arrow = (x, y, dx, dy, h) => { const l = Math.hypot(dx, dy); if (l < 4) return 'M0 0'; const k = Math.min(h || 11, l * 0.6), ux = dx / l, uy = dy / l, X = x + dx, Y = y + dy, b = (s) => `${n1(X - ux * k - uy * k * 0.55 * s)} ${n1(Y - uy * k + ux * k * 0.55 * s)}`; return `M${n1(x)} ${n1(y)}L${n1(X)} ${n1(Y)}M${b(1)}L${n1(X)} ${n1(Y)}L${b(-1)}`; };
  const put = (el, d) => el.setAttribute('d', d), at = (el, x, y) => el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
  const say = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const redraw = () => window.IMAT_ANATOMY_SIM && window.IMAT_ANATOMY_SIM.refresh();
  const go = (i) => window.IMAT_ANATOMY_SIM && window.IMAT_ANATOMY_SIM.goStep(i);
  const wake = (run) => { if (run.still()) run.toggle(); else run.kick(); };
  const sync = (id, v) => { const i = document.getElementById(id); if (i && document.activeElement !== i) i.value = v; else if (i && Math.abs(i.value - v) > i.step * 1.01) i.value = v; };

  // Khối đẳng trục (tỉ lệ dẹt K): hộp và trụ ba tông, dùng cho giá đỡ
  const K = 0.36, Q2 = Math.SQRT1_2;
  const iso = (cx, cy, x, y, z) => `${n1(cx + (x - y) * Q2)} ${n1(cy + (x + y) * Q2 * K - z)}`;
  const box = (cx, cy, w, d, h) => { const a = w / 2, b = d / 2, p = (x, y, z) => iso(cx, cy, x, y, z); return `<path class="pl-l" d="M${p(-a, b, 0)}L${p(a, b, 0)}L${p(a, b, h)}L${p(-a, b, h)}Z"/><path class="pl-r" d="M${p(a, b, 0)}L${p(a, -b, 0)}L${p(a, -b, h)}L${p(a, b, h)}Z"/><path class="pl-t" d="M${p(-a, -b, h)}L${p(a, -b, h)}L${p(a, b, h)}L${p(-a, b, h)}Z"/>`; };
  const screws = (cx, cy, w, d, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [x, y] = iso(cx, cy, (i * w) / 2, (j * d) / 2, z).split(' '); return `<ellipse class="pl-screw" cx="${x}" cy="${y}" rx="4.5" ry="2.2"/>`; }).join('');
  const feet = (cx, cy, w, d) => [[-1, 1], [1, 1], [1, -1]].map(([i, j]) => { const [x, y] = iso(cx, cy, (i * w) / 2, (j * d) / 2, 0).split(' ').map(Number); return cyl(x, y - 2, y + 8, 10, 'pl-dark', 'pl-dark'); }).join('');
  const side = (cx, y0, y1, r) => `M${n1(cx - r)} ${n1(y0)}V${n1(y1)}A${r} ${n1(r * K)} 0 0 0 ${n1(cx + r)} ${n1(y1)}V${n1(y0)}A${r} ${n1(r * K)} 0 0 1 ${n1(cx - r)} ${n1(y0)}Z`;
  const cyl = (cx, y0, y1, r, s, t) => `<path class="${s || 'pl-metal'}" d="${side(cx, y0, y1, r)}"/><ellipse class="${t || 'pl-t'}" cx="${n1(cx)}" cy="${n1(y0)}" rx="${r}" ry="${n1(r * K)}"/>`;
  const DEFS = `<defs><linearGradient id="pl-metal"><stop offset="0" style="stop-color:var(--pl-r)"/><stop offset=".28" style="stop-color:var(--pl-t)"/><stop offset=".62" style="stop-color:var(--pl-l)"/><stop offset="1" style="stop-color:var(--pl-r)"/></linearGradient><pattern id="pl-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#FDE46B"/><path d="M0 0V8" stroke="#1B2430" stroke-width="3"/></pattern></defs>`;

  // Kéo trực tiếp trên hình (chuột, cảm ứng, bút). Chặn lan để lớp phủ phóng to không kéo theo.
  function grab(svg, el, move, done) {
    let id = null, off = 0, moved = false;
    const loc = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(el.parentNode.getScreenCTM().inverse());
    el.addEventListener('pointerdown', (e) => { if (id !== null || (e.pointerType === 'mouse' && e.button)) return; id = e.pointerId; e.stopPropagation(); moved = false; off = move(null, loc(e)) || 0; try { el.setPointerCapture(id); } catch (_) {} });
    el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; e.stopPropagation(); moved = true; move(off, loc(e)); });
    ['pointerup', 'pointercancel'].forEach((t) => el.addEventListener(t, (e) => { if (e.pointerId !== id) return; id = null; if (done) done(moved); }));
    el.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  // Bấm bộ phận của khung nhìn kia thì chuyển sang khung đó; đổi bước thì chọn lại bộ phận cho khớp khung
  function follow(ctx, view, stepped, home) {
    const p = ctx.module.parts[KIT.state.selectedPart]; if (ctx.isQuiz || !p || p.view === view) return;
    Promise.resolve().then(() => { if (stepped) { KIT.state.selectedPart = home[view][1]; redraw(); } else go(home[p.view][0]); });
  }

  const CSS = A.CSS + `
  .pl-stage { --pl-ink:#1B2430; --pl-t:#EEF2F6; --pl-l:#C3CDD8; --pl-r:#9AA8B7; --pl-d:#4B5A6B; } html.dark .pl-stage { --pl-ink:#07090C; --pl-t:#A3B0BF; --pl-l:#74838F; --pl-r:#536170; --pl-d:#333E4B; }
  .pl-stage path,.pl-stage line { stroke-linejoin:round; } .pl-t,.pl-l,.pl-r,.pl-metal,.pl-dark { stroke:var(--pl-ink); stroke-width:1.6; } .pl-t { fill:var(--pl-t); } .pl-l { fill:var(--pl-l); } .pl-r { fill:var(--pl-r); } .pl-metal { fill:url(#pl-metal); } .pl-dark { fill:var(--pl-d); }
  .pl-screw { fill:var(--pl-d); stroke:var(--pl-ink); stroke-width:.8; } .pl-lbl text { font-size:14.5px; font-weight:700; fill:var(--text-primary); paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:4px; stroke-linejoin:round; } .pl-lbl .pl-vi { font-size:13px; font-weight:500; fill:var(--text-secondary); }
  .pl-lead { stroke:var(--text-primary); stroke-width:1.1; opacity:.7; } .pl-grab { cursor:grab; touch-action:none; } .pl-grab:active { cursor:grabbing; }
  .pl-ax { stroke:var(--text-primary); stroke-width:2; fill:none; stroke-linecap:round; } .pl-tick { font:600 12.5px 'JetBrains Mono',monospace; fill:var(--text-secondary); paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:3px; stroke-linejoin:round; } .pl-wide .pl-tick { font-size:15px !important; } .pl-wide .pl-name { font-size:17px; } .pl-wide .pl-num { font-size:18px; } .pl-wide .pl-lbl text { font-size:17px; } .pl-wide .pl-lbl .pl-vi { font-size:15.5px; } .pl-name { font:700 14px 'Be Vietnam Pro',sans-serif; fill:var(--text-primary); }
  .pl-num { font:800 15px 'JetBrains Mono',monospace; fill:var(--text-primary); paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:4px; stroke-linejoin:round; }
  .pl-face { fill:var(--bg-card); stroke:var(--text-primary); stroke-width:2.6; } .pl-needle { stroke:#DC2626; stroke-width:3; stroke-linecap:round; fill:none; } .pl-hub { fill:var(--text-primary); } .pl-scale { stroke:var(--text-primary); stroke-width:1.6; fill:none; }
  .pl-glass { fill:#BAE6FD; fill-opacity:.10; stroke:var(--text-primary); stroke-width:2.2; pointer-events:none; } .pl-shine { fill:none; stroke:#fff; stroke-opacity:.45; stroke-width:5; stroke-linecap:round; pointer-events:none; }
  .pl-vec { fill:none; stroke-width:4.6; stroke-linecap:round; } .pl-vec.is-comp { stroke-width:3.4; stroke-dasharray:7 5; } .al-part.is-picked .pl-vec { stroke-width:7; }
  .pl-wire { fill:none; stroke:var(--text-primary); stroke-width:4; stroke-linecap:round; } .pl-thin { fill:none; stroke:#0EA5E9; stroke-width:2.4; } .pl-dots { fill:none; stroke:#FACC15; stroke-width:9; stroke-linecap:round; stroke-dasharray:0 26; pointer-events:none; } html:not(.dark) .pl-dots { stroke:#F59E0B; }
  .pl-fx { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:10px 18px; margin-top:8px; } .pl-fx > div { min-width:0; overflow-x:auto; } .pl-f { font-size:16px; color:var(--text-primary); padding:2px 0; } .pl-fx small { font-size:12px; color:var(--text-secondary); } .pl-en { font-size:.93em; opacity:.85; }
  .al-btn[disabled] { opacity:.45; cursor:not-allowed; } .pl-gap { margin-top:8px; } .pl-verdict { padding:8px; font-size:13.5px; font-weight:700; color:var(--text-primary); min-height:38px; }
  `;
  const low = (t) => t.replace(/([Pv])_y/g, '$1<sub>y</sub>'), flat = (t) => t.replace(/([Pv])_y/g, '$1y').replace(/C_([PV])/g, 'C$1');
  const S = (short, title, tag, mechanism, physiology, clinical, trap) => ({ short, title, tag: flat(tag), mechanism: low(mechanism).replace(/C_([PV])/g, 'C<sub>$1</sub>'), physiology, clinical, trap: low(trap) });
  const P = (view, x, y, dot, vi, enName, role, metrics) => ({ view, vi: flat(vi), en: enName, role: flat(role), metrics: flat(metrics), dot, pin: { x, y } });
  A.lab = { tex, formulas, hud, btn, two, en, text2, arrow, put, say, redraw, go, wake, sync, grab, follow, S, P, CSS }; // dùng lại trong math-lab.js

  // ===========================================================================
  // LAB 1 — NHIỆT ĐỘNG LỰC HỌC. 1 mol khí lí tưởng đơn nguyên tử; kPa·L = J
  // ===========================================================================
  (function thermo() {
    const R = 8.314, V1 = 12, T1 = 300, TH = 450, API = 'IMAT_PHYSLAB.gas';
    const MODES = [['Isothermal', 'Đẳng nhiệt'], ['Isobaric', 'Đẳng áp'], ['Isochoric', 'Đẳng tích'], ['Adiabatic', 'Đoạn nhiệt'], ['Carnot cycle', 'Chu trình Carnot']];
    const RANGE = [[6, 24, 0.1], [6, 24, 0.1], [150, 600, 1], [6, 24, 0.1], [0, 1, 0.002]], SPEED = [2.6, 2.6, 70, 2.6, 0.075];
    const r15 = Math.pow(TH / T1, 1.5), CV = [7, 12, 12 * r15, 7 * r15, 7];
    const Wh = R * TH * Math.log(CV[1] / CV[0]), Wc = R * T1 * Math.log(CV[1] / CV[0]), dUa = 1.5 * R * (TH - T1);
    function solve(mode, x) {
      let V = x, T = T1, W = 0, seg = -1;
      if (mode === 0) W = R * T1 * Math.log(V / V1);
      else if (mode === 1) { T = (T1 * V) / V1; W = ((R * T1) / V1) * (V - V1); }
      else if (mode === 2) { V = V1; T = x; }
      else if (mode === 3) { T = T1 * Math.pow(V1 / V, 2 / 3); W = -1.5 * R * (T - T1); }
      else {
        seg = Math.min(3, Math.floor(x * 4)); V = CV[seg] + (CV[seg + 1] - CV[seg]) * (x * 4 - seg);
        if (seg === 0) { T = TH; W = R * TH * Math.log(V / CV[0]); }
        else if (seg === 1) { T = TH * Math.pow(CV[1] / V, 2 / 3); W = Wh + 1.5 * R * (TH - T); }
        else if (seg === 2) { T = T1; W = Wh + dUa + R * T1 * Math.log(V / CV[2]); }
        else { T = T1 * Math.pow(CV[3] / V, 2 / 3); W = Wh + dUa - Wc - 1.5 * R * (T - T1); }
      }
      const dU = 1.5 * R * (T - (mode === 4 ? TH : T1));
      return { V, T, P: (R * T) / V, W, dU, Q: dU + W, seg };
    }
    const x0 = (m) => (m === 2 ? T1 : m === 4 ? 0 : V1);
    const st = { mode: 0, x: V1, heat: 0, step: -1, by: true, lq: 0, flow: 0, ft: 0, quiz: false, el: null };
    const CX = 165, YB = 325, RR = 66, PX = 8.5, yOf = (V) => YB - V * PX;
    const gx = (V) => 54 + (V / 26) * 312, gy = (p) => 372 - (p / 700) * 340;
    const rnd = A.rng(23), DOTS = Array.from({ length: 24 }, () => { const a = rnd() * 6.28; return { x: (rnd() - 0.5) * 100, y: rnd() * 90 + 6, vx: Math.cos(a), vy: Math.sin(a) }; });
    const run = A.loop({ id: 'plgas', api: API, selector: '.pl-gas', bind, frame });
    const narrow = () => window.innerWidth < 600;

    function preset(m) { st.mode = m; st.x = x0(m); st.lq = 0; st.ft = 0; st.flow = 0; st.heat = m === 3 ? 1 : m === 4 ? 0 : 1; if (run.calm()) { st.heat = 0; st.x = [20, 20, 480, 20, 1][m]; } }
    const wave = (x) => `<path d="M${x} 418q-7 -7 0 -14t0 -14t0 -12M${x - 6} 386L${x} 377L${x + 6} 386"/>`;

    function rig(m) {
      const plate = m === 3 ? 'url(#pl-hatch)' : 'var(--pl-l)';
      return `${part('base', `${feet(CX, 392, 190, 190)}${box(CX, 392, 190, 190, 20)}${screws(CX, 392, 168, 168, 20)}<path class="al-hitf hl" d="M${iso(CX, 392, -95, 95, 0)}L${iso(CX, 392, 95, 95, 0)}L${iso(CX, 392, 95, 95, 20)}L${iso(CX, 392, -95, 95, 20)}Z"/>`)}
      ${cyl(CX - 84, 98, 362, 5)}${cyl(CX + 84, 98, 362, 5)}
      ${part('thermostat', `<path data-plate class="pl-plate hl" style="fill:${plate}" d="${side(CX, 338, 362, 82)}"/><ellipse data-plate2 class="pl-plate" style="fill:${plate}" cx="${CX}" cy="338" rx="82" ry="${n1(82 * K)}"/>${[345, 351, 357].map((y) => `<path class="pl-rib" d="M${CX - 82} ${y}A82 ${n1(82 * K)} 0 0 0 ${CX + 82} ${y}"/>`).join('')}`)}
      ${part('thermometer', `${cyl(56, 366, 378, 13)}<rect x="50" y="170" width="12" height="196" rx="6" class="pl-face hl"/><rect data-merc x="53" width="6" fill="#DC2626"/><circle cx="56" cy="358" r="10" fill="#DC2626" class="pl-bulb"/>${[150, 300, 450, 600].map((t) => `<path class="pl-scale" d="M44 ${n1(350 - t * 0.27)}h6"/><text x="40" y="${n1(354 - t * 0.27)}" text-anchor="end" class="pl-tick">${t}</text>`).join('')}`)}
      <path class="pl-pipe" d="M${CX + RR - 2} 312H270"/><path class="pl-pipe2" d="M${CX + RR - 2} 312H270"/>
      <path class="pl-back" d="M${CX - RR} 98A${RR} ${n1(RR * K)} 0 0 1 ${CX + RR} 98"/>
      ${part('gas', `<path data-gas class="hlf"/><ellipse class="pl-floor" cx="${CX}" cy="${YB}" rx="${RR}" ry="${n1(RR * K)}"/>`)}<g data-mol pointer-events="none">${'<circle r="4" class="pl-mol"/>'.repeat(DOTS.length)}</g>
      <g data-pist class="pl-grab">${part('piston', `<path class="pl-metal hl" d="${side(CX, -14, 0, RR - 2)}"/><path class="pl-seal" d="M${CX - RR + 2} -6A${RR - 2} ${n1((RR - 2) * K)} 0 0 0 ${CX + RR - 2} -6"/><ellipse class="pl-t" cx="${CX}" cy="-14" rx="${RR - 2}" ry="${n1((RR - 2) * K)}"/>`)}
        ${part('weights', `<g data-wt>${Array.from({ length: 10 }, (_, i) => `<g>${cyl(CX, -22 - i * 8, -15 - i * 8, 40, 'pl-brass hl', 'pl-brass2')}</g>`).join('')}</g>`)}<rect x="${CX - RR}" y="-60" width="${RR * 2}" height="84" class="al-hitf"/></g>
      <path class="pl-glass" d="${side(CX, 98, YB, RR + 2)}"/><path class="pl-shine" d="M${CX - 52} 128V318"/>
      ${m === 3 ? `<path class="pl-jacket" d="M${CX - 82} 104h14v232h-14zM${CX + 68} 104h14v232h-14z"/>` : ''}
      ${m === 2 ? [-1, 1].map((s) => { const y = yOf(V1) - 7; return `<path class="pl-lock" d="M${CX + s * 90} ${y - 9}H${CX + s * 58}V${y + 9}H${CX + s * 90}Z"/><circle class="pl-screw" cx="${CX + s * 78}" cy="${y}" r="3.4"/>`; }).join('') : ''}
      <g pointer-events="none">${[6, 12, 18, 24].map((v) => `<path class="pl-scale" d="M${CX + RR + 2} ${yOf(v)}h9"/><text x="${CX + RR + 27}" y="${yOf(v) + 4}" class="pl-tick">${v}${v === 24 ? ' L' : ''}</text>`).join('')}</g>
      ${part('gauge', `<circle cx="293" cy="306" r="29" class="pl-face hl"/>${Array.from({ length: 8 }, (_, i) => { const a = ((-210 + i * (240 / 7)) * Math.PI) / 180; return `<path class="pl-scale" d="M${n1(293 + 20 * Math.cos(a))} ${n1(306 + 20 * Math.sin(a))}L${n1(293 + 26 * Math.cos(a))} ${n1(306 + 26 * Math.sin(a))}"/>`; }).join('')}<path data-pn class="pl-needle" d="M293 306V286"/><circle cx="293" cy="306" r="4" class="pl-hub"/><text x="293" y="324" text-anchor="middle" class="pl-tick" style="font-size:10px">kPa</text>`)}
      <g data-heat class="pl-heat" pointer-events="none"><g data-up>${[125, 165, 205].map(wave).join('')}</g><g data-dn transform="translate(0 795) scale(1 -1)">${[125, 165, 205].map(wave).join('')}</g><text data-qt x="${CX}" y="448" text-anchor="middle" class="pl-num"></text></g>`;
    }
    function tags() {
      return `<path data-ld class="pl-lead"/>${text2(4, 40, 'Weights set P', 'Quả cân tạo áp suất')}${text2(222, 60, 'Drag the piston', 'Kéo pít-tông')}${text2(4, 140, 'T (K)', 'Nhiệt kế')}<g transform="translate(293 254)">${text2(0, -2, 'Gauge', 'Áp kế', 'middle')}</g>`;
    }
    function plot(m) {
      const [a, b] = RANGE[m], path = []; for (let i = 0; i <= 80; i++) { const s = solve(m, a + ((b - a) * i) / 80); path.push(`${n1(gx(s.V))} ${n1(gy(s.P))}`); }
      const isoT = (T) => { const p = []; for (let v = 3; v <= 25.5; v += 0.5) { const y = (R * T) / v; if (y < 690) p.push(`${n1(gx(v))} ${n1(gy(y))}`); } return `<path class="pl-isoT" d="M${p.join('L')}"/><text x="${n1(gx(25.5) + 2)}" y="${n1(gy((R * T) / 25.5) - 5)}" text-anchor="end" class="pl-tick" style="font-size:11px">${T} K</text>`; };
      return `<g>${[100, 200, 300, 400, 500, 600].map((p) => `<path class="al-grid" d="M54 ${n1(gy(p))}H366"/><text x="47" y="${n1(gy(p) + 4)}" text-anchor="end" class="pl-tick">${p}</text>`).join('')}${[6, 12, 18, 24].map((v) => `<path class="al-grid" d="M${n1(gx(v))} 32V372"/><text x="${n1(gx(v))}" y="391" text-anchor="middle" class="pl-tick">${v}</text>`).join('')}
        ${[300, m === 4 ? 450 : 600].map(isoT).join('')}<path data-area/><path class="pl-all" d="M${path.join('L')}"/><path class="pl-ax" d="M54 26V372H370"/>
        ${part('curve', '<path data-hit class="al-hit" stroke-width="26"/><path data-path class="pl-path hl"/>')}<circle data-a r="6" class="al-dot" fill="#94A3B8"/><circle data-b r="9" class="al-dot" fill="${HOT}"/>
        ${m === 4 && !st.quiz ? ['A', 'B', 'C', 'D'].map((c, i) => { const s = solve(4, i / 4); return `<text x="${n1(gx(s.V) + [-14, 12, 10, -14][i])}" y="${n1(gy(s.P) + [-6, -6, -8, 20][i])}" class="pl-num" text-anchor="middle">${c}</text>`; }).join('') : ''}
        <text data-w class="pl-num" text-anchor="middle"></text><text x="54" y="16" class="pl-name">P (kPa)</text><text x="366" y="412" text-anchor="end" class="pl-name">V (L)</text>${st.quiz ? '' : '<text x="366" y="16" text-anchor="end" class="pl-tick">Area · Diện tích = W</text>'}</g>`;
    }
    function stage(ctx) {
      st.quiz = ctx.isQuiz;
      if (st.quiz) { st.mode = 0; st.x = 18; st.heat = 0; st.step = -1; } else if (ctx.stepIdx !== st.step) { st.step = ctx.stepIdx; preset(st.step); }
      const m = st.mode, nw = narrow(), [lo, hi, stp] = RANGE[m]; Promise.resolve().then(run.attach);
      const mod = ctx.module, parts = {}; Object.keys(mod.parts).forEach((k) => { const p = mod.parts[k]; parts[k] = p.view === 'plot' ? { ...p, pin: { x: p.pin.x + (nw ? 5 : 325), y: p.pin.y + (nw ? 470 : 24) } } : { ...p, pin: { x: p.pin.x + (nw ? 25 : 0), y: p.pin.y } }; });
      const heat = m === 3 ? [[1, 'Expand', 'Bớt cân: giãn'], [0, 'Hold', 'Giữ yên'], [-1, 'Compress', 'Thêm cân: nén']] : [[1, 'Heat source', 'Nguồn nóng'], [0, 'Off', 'Tắt'], [-1, 'Heat sink', 'Nguồn lạnh']];
      return `<svg viewBox="${nw ? '0 0 380 895' : '0 0 700 462'}" class="anat-svg-canvas al-stage pl-stage pl-gas ${nw ? '' : 'pl-wide'} w-full h-auto select-none" role="group" aria-label="Xi-lanh khí có pít-tông trên bếp nhiệt và đồ thị P–V">${DEFS}
        <g transform="translate(${nw ? 25 : 0} 0)">${rig(m)}${st.quiz ? '' : tags()}</g><g data-plot transform="translate(${nw ? 5 : 325} ${nw ? 470 : 24})">${plot(m)}</g>${KIT.quizPins({ ...mod, parts })}</svg>
      ${st.quiz ? '' : `<div class="pl-verdict" data-al-out="say" aria-live="off"></div>${hud([['P', 'Pressure · Áp suất P'], ['V', 'Volume · Thể tích V'], ['T', 'Temperature · Nhiệt độ T'], ['U', 'Internal energy · ΔU'], ['Q', 'Heat · Nhiệt Q'], ['W', st.by ? 'Work BY gas · Khí sinh công W' : 'Work ON gas · Khí nhận công W']])}
      <div class="al-panel"><div class="al-row" role="group" aria-label="Quá trình">${MODES.map(([e, v], i) => btn(two(e, v), `IMAT_ANATOMY_SIM.goStep(${i})`, i === m)).join('')}</div>
        ${m === 4 ? '' : `<div class="al-row pl-gap" role="group" aria-label="Nguồn nhiệt">${heat.map(([h, e, v]) => btn(two(e, v), `${API}.heat(${h})`, st.heat === h, `data-plh="${h}"`)).join('')}</div>`}
        <div class="al-row pl-gap">${run.button()}${btn('Về điểm đầu', `${API}.reset()`)}${btn(two(st.by ? 'ΔU = Q − W' : 'ΔU = Q + W', 'Đổi quy ước dấu'), `${API}.sign()`)}</div>
        <div class="al-sliders">${A.slider({ id: 'pl-x', out: 'sx', label: m === 2 ? 'Temperature · Nhiệt độ' : m === 4 ? 'Cycle progress · Vị trí trên chu trình' : 'Volume · Thể tích', min: lo, max: hi, step: stp, value: st.x, on: `${API}.set(this.value)`, lo: m === 2 ? '150 K' : m === 4 ? 'A' : '6 L', hi: m === 2 ? '600 K' : m === 4 ? 'A (khép kín)' : '24 L' })}</div></div>`}`;
    }
    function bind(root, host, set) {
      const q = (s) => root.querySelector(s);
      st.el = { root, host, set, gas: q('[data-gas]'), mol: [...q('[data-mol]').children], pist: q('[data-pist]'), wt: [...q('[data-wt]').children], merc: q('[data-merc]'), pn: q('[data-pn]'), plate: [q('[data-plate]'), q('[data-plate2]')], heat: q('[data-heat]'), up: q('[data-up]'), dn: q('[data-dn]'), qt: q('[data-qt]'), ld: q('[data-ld]'), area: q('[data-area]'), path: q('[data-path]'), hit: q('[data-hit]'), a: q('[data-a]'), b: q('[data-b]'), w: q('[data-w]') };
      if (!st.quiz) grab(root, st.el.pist, (off, p) => { const y = yOf(solve(st.mode, st.x).V); if (off === null) return p.y - y; if (st.mode !== 2 && st.mode !== 4) set1((YB - (p.y - off)) / PX); return 0; });
    }
    function set1(x) { const [a, b] = RANGE[st.mode]; st.x = clamp(Number(x), a, b); setHeat(0); frame(0, 0); run.kick(); }
    function setHeat(h) { if (st.heat === h) return; st.heat = h; document.querySelectorAll('[data-plh]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.plh) === h))); }
    function frame(dt, real) {
      const e = st.el; if (!e) return false; const m = st.mode, [lo, hi] = RANGE[m];
      if (dt && !st.quiz) {
        if (m === 4) { st.x += dt * SPEED[4]; if (st.x >= 1) { st.x -= 1; st.lq = 0; } }
        else if (st.heat) { st.x = clamp(st.x + st.heat * SPEED[m] * dt, lo, hi); if (st.x === lo || st.x === hi) setHeat(0); }
      }
      const s = solve(m, st.x), y = yOf(s.V), dq = s.Q - st.lq; st.lq = s.Q;
      if (Math.abs(dq) > 0.4 && !st.quiz) { st.flow = Math.sign(dq); st.ft = 0.4; } else st.ft = Math.max(0, st.ft - (real || 0));
      const f = st.ft > 0 && !st.quiz ? st.flow : 0, hot = clamp((s.T - 150) / 450, 0, 1), col = hot < 0.34 ? blend('#38BDF8', '#A3B8C9', hot / 0.34) : blend('#A3B8C9', '#F9622E', (hot - 0.34) / 0.66);
      put(e.gas, side(CX, y, YB, RR)); e.gas.style.fill = col; e.gas.style.fillOpacity = n1(0.35 + (6 / s.V) * 0.45 + 0.04);
      const v = 78 * Math.sqrt(s.T / 300), h = YB - y; DOTS.forEach((d, i) => { if (!st.quiz) { d.x += d.vx * v * dt; d.y += d.vy * v * dt; } if (Math.abs(d.x) > RR - 7) { d.x = Math.sign(d.x) * (RR - 7); d.vx = -Math.sign(d.x) * Math.abs(d.vx); } if (d.y < 0) { d.y = 0; d.vy = Math.abs(d.vy); } if (d.y > h - 24) { d.y = Math.max(0, h - 24); d.vy = -Math.abs(d.vy); } at(e.mol[i], CX + d.x, YB + 14 * Math.sqrt(1 - (d.x / RR) ** 2) - d.y); });
      at(e.pist, 0, y); const n = Math.round((m === 2 ? (R * T1) / V1 : s.P) / 66); e.wt.forEach((g, i) => { g.style.display = i < clamp(n, 1, 10) ? '' : 'none'; });
      const mh = s.T * 0.27; e.merc.setAttribute('y', n1(350 - mh)); e.merc.setAttribute('height', n1(mh + 4)); e.pn.setAttribute('transform', `rotate(${n1(-120 + (s.P / 700) * 240)} 293 306)`);
      if (m !== 3) e.plate.forEach((p) => { p.style.fill = f > 0 ? HOT : f < 0 ? COLD : 'var(--pl-l)'; });
      e.up.style.display = f > 0 ? '' : 'none'; e.dn.style.display = f < 0 ? '' : 'none'; e.heat.style.color = f > 0 ? HOT : COLD; say(e.qt, st.quiz ? '' : f > 0 ? 'Q > 0' : f < 0 ? 'Q < 0' : m === 3 ? 'Q = 0' : '');
      if (e.ld) put(e.ld, `M62 62L${CX - 38} ${n1(y - 18)}`);
      // Đồ thị: phần tô có diện tích đại số đúng bằng W, kể cả khi đi hết chu trình
      const a = x0(m), pts = [], N = m === 4 ? 96 : 40; for (let i = 0; i <= N; i++) { const p = solve(m, a + ((st.x - a) * i) / N); pts.push(`${n1(gx(p.V))} ${n1(gy(p.P))}`); }
      const d = `M${pts.join('L')}`, s0 = solve(m, a), bx = gx(s.V), by = gy(s.P); put(e.path, d); put(e.hit, d); put(e.area, m === 2 ? 'M0 0' : `${d}L${n1(bx)} 372L${n1(gx(s0.V))} 372Z`); e.area.style.fill = s.W >= 0 ? POS : NEG; e.area.style.fillOpacity = 0.34;
      e.a.setAttribute('cx', n1(gx(s0.V))); e.a.setAttribute('cy', n1(gy(s0.P))); e.b.setAttribute('cx', n1(bx)); e.b.setAttribute('cy', n1(by));
      const W = st.by ? s.W : -s.W, wide = Math.abs(gx(s0.V) - bx) > 60 || m === 4; e.w.setAttribute('x', n1(m === 4 ? 205 : m === 2 ? bx + 62 : (gx(s0.V) + bx) / 2)); e.w.setAttribute('y', m === 4 ? 356 : m === 2 ? 330 : n1(Math.max(by, gy(s0.P)) / 2 + 192)); say(e.w, st.quiz || (!wide && m !== 2) ? '' : m === 2 ? 'W = 0' : `W = ${sg(W)} J`);
      if (st.quiz) return false;
      const o = e.set; o('P', `${num(s.P)} kPa`); o('V', `${num(s.V, 1)} L`); o('T', `${num(s.T)} K`); o('U', `${sg(s.dU)} J`); o('Q', `${sg(s.Q)} J`); o('W', `${sg(W)} J`);
      o('sx', m === 2 ? `${num(s.T)} K` : m === 4 ? ['A → B', 'B → C', 'C → D', 'D → A'][s.seg] : `${num(s.V, 1)} L`);
      const grow = s.V > V1 + 0.05, shrink = s.V < V1 - 0.05;
      o('say', m === 4 ? ['A→B: đẳng nhiệt 450 K, nhận nhiệt từ nguồn nóng', 'B→C: đoạn nhiệt, giãn và nguội đi', 'C→D: đẳng nhiệt 300 K, thải nhiệt cho nguồn lạnh', 'D→A: đoạn nhiệt, bị nén và nóng lên'][s.seg] : m === 2 ? (s.T > 301 ? 'V không đổi nên W = 0: toàn bộ nhiệt làm tăng nội năng.' : s.T < 299 ? 'V không đổi nên W = 0: nhiệt tỏa ra lấy từ nội năng.' : 'Chốt đã khóa pít-tông: V không đổi.') : !grow && !shrink ? 'Bật nguồn nhiệt hoặc kéo pít-tông để bắt đầu.' : grow ? ['Giãn: khí sinh công, nhiệt vào bù đúng bằng công (ΔU = 0).', 'Giãn đẳng áp: nhiệt vào vừa sinh công vừa tăng nội năng.', '', 'Giãn đoạn nhiệt: khí lấy nội năng để sinh công nên nguội đi.'][m] : ['Nén: khí nhận công và thải đúng bấy nhiêu nhiệt (ΔU = 0).', 'Nén đẳng áp: khí thải nhiệt nhiều hơn công nhận vào, T giảm.', '', 'Nén đoạn nhiệt: công nhận vào thành nội năng nên khí nóng lên.'][m]);
      sync('pl-x', st.x); return st.ft > 0;
    }
    const FX = [
      [['P_1V_1 = P_2V_2', 'Boyle', 'T không đổi'], ['W = nRT\\ln\\dfrac{V_2}{V_1}', 'Work by gas', 'công khí sinh ra'], ['\\Delta U = 0 \\Rightarrow Q = W', 'First law', 'nguyên lí I']],
      [['\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}', 'Charles', 'P không đổi'], ['W = P\\,\\Delta V', 'Work by gas', 'diện tích hình chữ nhật'], ['Q = nC_P\\,\\Delta T,\\; C_P = \\tfrac{5}{2}R', 'Heat', 'nhiệt, khí đơn nguyên tử']],
      [['\\dfrac{P_1}{T_1} = \\dfrac{P_2}{T_2}', 'Gay-Lussac', 'V không đổi'], ['W = \\int P\\,dV = 0', 'No work', 'không sinh công'], ['Q = \\Delta U = nC_V\\,\\Delta T,\\; C_V = \\tfrac{3}{2}R', 'Heat', 'nhiệt, khí đơn nguyên tử']],
      [['PV^{\\gamma} = \\text{const},\\; \\gamma = \\tfrac{5}{3}', 'Adiabat', 'đường đoạn nhiệt'], ['Q = 0 \\Rightarrow \\Delta U = -W', 'First law', 'nguyên lí I'], ['TV^{\\gamma-1} = \\text{const}', 'Temperature', 'nhiệt độ đổi theo V']],
      [['W_{net} = Q_H - Q_C', 'Net work', 'diện tích vòng kín'], ['\\eta = \\dfrac{W_{net}}{Q_H} = 1 - \\dfrac{T_C}{T_H}', 'Carnot efficiency', 'hiệu suất (T tính bằng K)'], ['\\Delta U_{cycle} = 0', 'Full cycle', 'hết một vòng']]
    ];
    const controls = () => (KIT.isQuiz() ? '' : formulas([['W = \\int_{V_1}^{V_2} P\\,dV', 'Work', 'diện tích dưới đường P–V'], ...FX[st.mode]], 'Mô hình: 1 mol khí lí tưởng đơn nguyên tử, quá trình thuận nghịch. 1 kPa·L = 1 J.'));
    window.IMAT_PHYSLAB = { gas: { toggle: run.toggle, set: set1, reset() { st.x = x0(st.mode); st.lq = 0; setHeat(0); frame(0, 0); run.kick(); }, heat(h) { const [a, b] = RANGE[st.mode]; if ((h > 0 && st.x >= b) || (h < 0 && st.x <= a)) { st.x = x0(st.mode); st.lq = solve(st.mode, st.x).Q; } setHeat(h); if (h) wake(run); }, sign() { st.by = !st.by; redraw(); } }, model: { gas: solve } };

    DATA.register({
      id: 'physlab_gas', subject: 'physlab', code: 'Lab 1', shortTitle: 'Nhiệt động lực học', title: 'Nhiệt động lực học: Pít-tông & Đồ thị P–V (Thermodynamics)', subtitle: 'Kéo pít-tông hoặc bật nguồn nhiệt, xem công hiện ra thành diện tích dưới đường P–V', accentColor: '#0EA5E9', defaultPart: 'piston',
      legend: [{ color: HOT, label: 'Q vào (heat in)' }, { color: COLD, label: 'Q ra (heat out)' }, { color: POS, label: 'W > 0' }, { color: NEG, label: 'W < 0' }],
      parts: {
        piston: P('rig', 165, 168, '#94A3B8', 'Pít-tông', 'piston', 'Di chuyển không ma sát. Khí đẩy pít-tông lên là khí sinh công; pít-tông ép khí xuống là khí nhận công.', 'W = ∫ P dV'),
        weights: P('rig', 165, 128, '#D9A441', 'Quả cân', 'weights', 'Trọng lượng quả cân cân bằng với áp suất khí. Nhiều quả cân hơn nghĩa là P lớn hơn.', 'P = F/A'),
        gas: P('rig', 140, 270, '#F9622E', 'Khí lí tưởng', 'ideal gas', 'Phân tử chạy nhanh hơn khi T tăng. Nội năng khí lí tưởng chỉ phụ thuộc T, không phụ thuộc P hay V riêng lẻ.', 'PV = nRT · n = 1 mol'),
        thermostat: P('rig', 165, 372, HOT, 'Nguồn nhiệt / nguồn lạnh', 'heat source / sink', 'Cam: truyền nhiệt vào khí (Q > 0). Xanh: nhận nhiệt từ khí (Q < 0). Sọc vàng: lớp cách nhiệt (Q = 0).', 'Q = ΔU + W'),
        thermometer: P('rig', 56, 250, '#DC2626', 'Nhiệt kế', 'thermometer', 'Đo nhiệt độ tuyệt đối. Mọi công thức khí phải dùng kelvin.', 'T(K) = t(°C) + 273'),
        gauge: P('rig', 293, 300, '#0EA5E9', 'Áp kế', 'pressure gauge', 'Đo áp suất khí trong xi-lanh.', '0–700 kPa'),
        curve: P('plot', 234, 289, '#0EA5E9', 'Đường quá trình', 'process curve', 'Nối trạng thái đầu và trạng thái hiện tại. Diện tích dưới đường là công. Đi sang phải là W > 0, sang trái là W < 0.', 'W = diện tích'),
        base: P('rig', 250, 400, '#64748B', 'Đế máy', 'base plate', 'Đỡ xi-lanh, nhiệt kế và áp kế.', 'Không tham gia trao đổi nhiệt')
      },
      quizPins: ['piston', 'weights', 'gas', 'thermostat', 'thermometer', 'gauge', 'curve'],
      steps: [
        S('Đẳng nhiệt (Isothermal)', 'Đẳng nhiệt (Isothermal): T không đổi', 'ΔU = 0 · Q = W', `Bếp giữ khí ở 300 K. Khí giãn thì sinh công, và <b>nhiệt đi vào đúng bằng công sinh ra</b>, nên nội năng không đổi. Đường P–V là một nhánh hyperbol.${en('at constant T the internal energy of an ideal gas does not change, so all heat becomes work.')}`, [['T', '300 K, không đổi'], ['ΔU', '0'], ['P và V', 'tỉ lệ nghịch'], ['12 L → 24 L', 'W = +1729 J']], 'Hô hấp: lồng ngực nở, thể tích phổi tăng, áp suất phổi giảm và không khí đi vào (định luật Boyle).', `Đẳng nhiệt <b>không</b> có nghĩa là Q = 0. Khí vẫn nhận nhiệt; nó chỉ không nóng lên.${en('isothermal means ΔT = 0, not Q = 0.')}`),
        S('Đẳng áp (Isobaric)', 'Đẳng áp (Isobaric): P không đổi', 'W = PΔV', `Số quả cân giữ nguyên nên P không đổi. Nhiệt đi vào chia hai phần: khoảng <b>40% thành công</b>, 60% tăng nội năng (khí đơn nguyên tử). Đường P–V nằm ngang, W là diện tích hình chữ nhật.${en('heat both raises the internal energy and does work, so C_P is larger than C_V.')}`, [['P', '208 kPa, không đổi'], ['V và T', 'tỉ lệ thuận (K)'], ['W : ΔU : Q', '2 : 3 : 5'], ['12 L → 24 L', 'W = +2494 J']], 'Khí nóng trong khinh khí cầu giãn ở áp suất khí quyển nên nhẹ hơn không khí xung quanh.', `Dấu của W: khí <b>giãn</b> thì công do khí sinh ra W &gt; 0. Với quy ước này ΔU = Q − W. Nếu đề định nghĩa W là công <b>tác dụng lên khí</b> thì ΔU = Q + W. Bấm nút "Đổi quy ước dấu" để so sánh.${en('check whether W is work done BY or ON the gas before you write the first law.')}`),
        S('Đẳng tích (Isochoric)', 'Đẳng tích (Isochoric): V không đổi', 'W = 0 · Q = ΔU', `Chốt khóa pít-tông. Không có dịch chuyển nên <b>không có công</b>. Toàn bộ nhiệt làm tăng nội năng, P tăng theo T. Đường P–V thẳng đứng, diện tích bằng 0.${en('no volume change means no work; all heat goes into internal energy.')}`, [['V', '12 L, không đổi'], ['W', '0'], ['P và T', 'tỉ lệ thuận (K)'], ['300 K → 600 K', 'Q = ΔU = +3741 J']], 'Nồi áp suất và nồi hấp tiệt trùng: thể tích cố định, đun nóng làm áp suất tăng mạnh.', `Tăng từ 27 °C lên 54 °C <b>không</b> làm P tăng gấp đôi: phải đổi sang kelvin, 300 K → 327 K, P chỉ tăng 9%.${en('always use kelvin in gas-law ratios.')}`),
        S('Đoạn nhiệt (Adiabatic)', 'Đoạn nhiệt (Adiabatic): không trao đổi nhiệt', 'Q = 0 · ΔU = −W', `Xi-lanh bọc cách nhiệt. Khí giãn phải lấy <b>nội năng của chính nó</b> để sinh công, nên nguội đi. Bị nén thì nóng lên. Đường đoạn nhiệt <b>dốc hơn</b> đường đẳng nhiệt đi qua cùng điểm.${en('with no heat exchange, work comes entirely from internal energy.')}`, [['Q', '0'], ['γ (đơn nguyên tử)', '5/3'], ['12 L → 24 L', 'T: 300 → 189 K'], ['12 L → 6 L', 'T: 300 → 476 K']], 'Động cơ diesel: nén nhanh làm không khí đủ nóng để nhiên liệu tự cháy, không cần bugi.', `Q = 0 <b>không</b> có nghĩa T không đổi. Đoạn nhiệt và đẳng nhiệt là hai quá trình khác nhau: một bên Q = 0, một bên ΔT = 0.${en('adiabatic means Q = 0; the temperature does change.')}`),
        S('Chu trình (P–V cycle)', 'Chu trình Carnot (P–V cycle)', 'W = diện tích vòng kín', `Bốn quá trình nối thành vòng kín. Về lại điểm A thì <b>ΔU = 0</b>, nên công cả vòng bằng nhiệt nhận trừ nhiệt thải, và bằng <b>diện tích bên trong vòng</b>. Đi thuận chiều kim đồng hồ là động cơ nhiệt.${en('over one full cycle ΔU = 0 and the net work equals the enclosed area.')}`, [['Q nhận (450 K)', '≈ +2017 J'], ['Q thải (300 K)', '≈ −1344 J'], ['W cả vòng', '≈ +672 J'], ['Hiệu suất', '33%']], 'Tủ lạnh chạy chu trình ngược chiều kim đồng hồ: tốn công để đưa nhiệt từ chỗ lạnh ra chỗ nóng.', `Thuận chiều kim đồng hồ: W &gt; 0 (động cơ). Ngược chiều: W &lt; 0 (máy lạnh). Hiệu suất dùng <b>kelvin</b>, và luôn nhỏ hơn 100%.${en('clockwise loop = engine; anticlockwise loop = refrigerator.')}`)
      ],
      stage, controls,
      styles: CSS + `
      .anat-player .pl-gas:not(.pl-wide) { max-height:none; }
      .pl-plate { stroke:var(--pl-ink); stroke-width:1.8; } .pl-rib { fill:none; stroke:var(--pl-ink); stroke-opacity:.4; stroke-width:1.2; pointer-events:none; } .pl-bulb { stroke:var(--text-primary); stroke-width:2; } .pl-pipe { fill:none; stroke:var(--pl-ink); stroke-width:10; } .pl-pipe2 { fill:none; stroke:var(--pl-l); stroke-width:6.5; } .pl-back { fill:none; stroke:var(--text-primary); stroke-width:2; } .pl-floor { fill:none; stroke:var(--text-primary); stroke-opacity:.35; stroke-width:1.2; pointer-events:none; }
      .pl-mol { fill:#FDFDFB; stroke:#1B2430; stroke-width:1.3; } .pl-seal { fill:none; stroke:var(--pl-ink); stroke-width:3; } .pl-brass { fill:#D9A441; stroke:#3B2A08; stroke-width:1.2; } .pl-brass2 { fill:#F2CB74; stroke:#3B2A08; stroke-width:1.2; } .pl-jacket { fill:url(#pl-hatch); stroke:var(--text-primary); stroke-width:1.6; pointer-events:none; } .pl-lock { fill:#F43F5E; stroke:var(--pl-ink); stroke-width:1.6; pointer-events:none; }
      .pl-heat path { fill:none; stroke:currentColor; stroke-width:4.5; stroke-linecap:round; } .pl-isoT { fill:none; stroke:var(--text-secondary); stroke-width:1.4; stroke-dasharray:3 5; opacity:.7; } .pl-all { fill:none; stroke:var(--text-secondary); stroke-width:1.6; opacity:.6; } .pl-path { fill:none; stroke:#0EA5E9; stroke-width:4; stroke-linecap:round; }`
    });
  })();

  // ===========================================================================
  // LAB 2 — ĐIỆN MỘT CHIỀU & CẢM ỨNG ĐIỆN TỪ
  // ===========================================================================
  (function electro() {
    const API = 'IMAT_PHYSLAB.em';
    const st = { step: -1, view: 'dc', par: false, U: 12, R1: 4, R2: 8, on: true, off: {}, quiz: false, el: null, y: 75, v: 0, ly: 75, hold: true, drag: false, glide: null, pol: 1, turns: 6, closed: true, I: 0, th: 0, om: 0, dash: 0 };
    const run = A.loop({ id: 'plem', api: API, selector: '.pl-em', bind, frame });
    function solve(U, R1, R2, par, on) {
      if (par) { const I1 = U / R1, I2 = on ? U / R2 : 0; return { Req: on ? (R1 * R2) / (R1 + R2) : R1, I: I1 + I2, I1, I2, U1: U, U2: U, P1: U * I1, P2: U * I2 }; }
      const I = on ? U / (R1 + R2) : 0; return { Req: on ? R1 + R2 : Infinity, I, I1: I, I2: I, U1: I * R1, U2: on ? I * R2 : U, P1: I * I * R1, P2: I * I * R2 };
    }
    // --- A. Mạch điện ----------------------------------------------------------
    const meter = (id, k, x, y, letter, color) => part(id, `<circle cx="${x}" cy="${y}" r="29" class="pl-face hl" style="stroke:${color}"/><path class="pl-scale" d="M${x - 19} ${y - 7}A21 21 0 0 1 ${x + 19} ${y - 7}"/><path data-n="${k}" class="pl-needle" style="stroke-width:2.2" d="M${x} ${y + 1}V${y - 17}"/><text x="${x}" y="${y + 11}" text-anchor="middle" class="pl-num" data-m="${k}" style="font-size:14.5px;stroke:var(--bg-card)"></text><text x="${x}" y="${y + 23}" text-anchor="middle" class="pl-tick" style="font-size:11px;font-weight:800">${letter}</text>`);
    const res = (id, x, y, vert, lab) => part(id, `<rect data-res="${id}" x="${x - (vert ? 18 : 44)}" y="${y - (vert ? 44 : 18)}" width="${vert ? 36 : 88}" height="${vert ? 88 : 36}" rx="6" class="pl-res hl"/><text x="${vert ? x + 26 : x}" y="${vert ? y - 3 : y - 26}" text-anchor="${vert ? 'start' : 'middle'}" class="pl-num">${sub('R', lab)}</text><text data-rv="${id}" x="${vert ? x + 26 : x}" y="${vert ? y + 17 : y + 5}" text-anchor="${vert ? 'start' : 'middle'}" class="${vert ? 'pl-num' : 'pl-in'}"></text>`);
    const sw = (x, y) => `<g class="pl-sw" role="button" tabindex="0" aria-label="Đóng hoặc mở công tắc của R2" onclick="${API}.sw()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${API}.sw()}"><rect x="${x - 26}" y="${y - 28}" width="66" height="56" class="al-hitf"/><path class="pl-swgap" d="M${x} ${y - 18}V${y + 18}"/><path data-sw class="pl-blade" d="M${x} ${y + 18}V${y - 18}"/><circle cx="${x}" cy="${y - 18}" r="5" class="pl-hub"/><circle cx="${x}" cy="${y + 18}" r="5" class="pl-hub"/><text x="${x + 14}" y="${y + 5}" class="pl-tick">S</text></g>`;
    const SEG = { ser: [['I', 'M70 186V80H490V350H70V246']], par: [['I', 'M70 186V80H330'], ['I1', 'M330 80V350'], ['I2', 'M330 80H490V350H330'], ['I', 'M330 350H70V246']] };
    function circuit(q) {
      const p = st.par, seg = SEG[p ? 'par' : 'ser'];
      return `${part('wire', seg.map(([, d]) => `<path class="al-hit" stroke-width="24" d="${d}"/><path class="pl-wire hl" d="${d}"/>`).join(''))}
      ${p ? '<path class="pl-thin" d="M225 80V350"/><circle cx="225" cy="80" r="5" class="pl-hub"/><circle cx="225" cy="350" r="5" class="pl-hub"/><circle cx="330" cy="80" r="6" class="pl-hub"/><circle cx="330" cy="350" r="6" class="pl-hub"/>' : '<path class="pl-thin" d="M258 80V160H382V80M490 108H405V306H490"/>'}
      ${seg.map(([k, d]) => `<path class="pl-dots" data-cur="${k}" d="${d}"/>`).join('')}
      ${part('battery', `<rect x="34" y="186" width="72" height="60" class="pl-cellbg"/><path class="pl-cell hl" d="M42 196H98M56 212H84M42 226H98M56 242H84" /><path class="pl-cell2" d="M56 212H84M56 242H84"/><path class="pl-wire" d="M70 186V196M70 242V250"/><text x="112" y="203" class="pl-num">+</text><text x="112" y="247" class="pl-num">−</text><text data-u x="14" y="172" class="pl-num"></text>`)}
      ${meter('ammeter', 'I', 150, 80, 'A', AMB)}
      ${p ? `${res('r1', 330, 160, true, 1)}${meter('ammeter', 'I1', 330, 280, 'A', AMB)}${res('r2', 490, 150, true, 2)}${sw(490, 228)}${meter('ammeter', 'I2', 490, 300, 'A', AMB)}${meter('voltmeter', 'U1', 225, 215, 'V', '#0EA5E9')}` : `${res('r1', 320, 80, false, 1)}${meter('voltmeter', 'U1', 320, 160, 'V', '#0EA5E9')}${res('r2', 490, 165, true, 2)}${sw(490, 266)}${meter('voltmeter', 'U2', 405, 215, 'V', '#0EA5E9')}`}
      ${q ? '' : `<path class="pl-vec" style="stroke:${AMB};stroke-width:3.4" d="${arrow(190, 52, 46, 0, 10)}"/><text x="213" y="42" text-anchor="middle" class="pl-num">I</text>${p ? text2(280, 392, 'Parallel: same V, currents add', 'Song song: U bằng nhau, dòng cộng lại', 'middle') : text2(280, 392, 'Series: same I, voltages add', 'Nối tiếp: I bằng nhau, hiệu điện thế cộng lại', 'middle')}`}`;
    }
    // --- B. Thả nam châm qua cuộn dây ------------------------------------------
    const CX = 215, C0 = 200, C1 = 330, AR = 64, AY = 23, MH = 46, Y0 = 75, Y1 = 428;
    const turnsY = (n) => Array.from({ length: n }, (_, i) => C0 + ((C1 - C0) * (i + 0.5)) / n);
    const dPhi = (y, n) => turnsY(n).reduce((s, c) => s - (3 * AR ** 3 * (y - c)) / Math.pow(AR * AR + (y - c) ** 2, 2.5), 0) / n;
    const current = (y, v, pol, n, closed) => (closed ? 22 * (n / 6) * pol * dPhi(y, n) * v : 0); // dương: B cảm ứng hướng lên
    const LOOP = (s) => `M${CX + s * 24} 330V200C${CX + s * 24} 112 ${CX + s * 138} 112 ${CX + s * 138} 265C${CX + s * 138} 418 ${CX + s * 24} 418 ${CX + s * 24} 330`;
    function lenz(q) {
      const ys = turnsY(st.turns), nDown = st.pol > 0, half = (y0, y1, c, t) => `<path class="pl-pole" style="fill:${c}" d="${side(CX, y0, y1, 30)}"/>${t ? `<text x="${CX}" y="${(y0 + y1) / 2 + 17}" text-anchor="middle" class="pl-ns">${t}</text>` : ''}`;
      const T = nDown ? [SPOLE, 'S'] : [NPOLE, 'N'], B = nDown ? [NPOLE, 'N'] : [SPOLE, 'S'];
      const mf = [-1, 1].map((s) => [54, 92].map((w) => `<path class="pl-mf" d="M${CX + s * 12} ${MH + 6}C${CX + s * w} ${MH + 34} ${CX + s * w} ${-MH - 34} ${CX + s * 12} ${-MH - 12}"/><path class="pl-mf" style="stroke-dasharray:none" d="${arrow(CX + s * (12 + (w - 12) * 0.75), nDown ? 6 : -10, 0, nDown ? -14 : 14, 9)}"/>`).join('')).join('');
      return `${part('stand', `${feet(CX, 506, 210, 150)}${box(CX, 506, 210, 150, 18)}${screws(CX, 506, 190, 130, 18)}${[-1, 1].map((s) => cyl(CX + s * 92, 60, 486, 5)).join('')}<path class="pl-l" d="M${CX - 96} 56H${CX + 96}V68H${CX - 96}Z"/>${[C0 - 12, C1 + 12].map((y) => `<path class="pl-r" d="M${CX - 96} ${y - 4}H${CX - 68}V${y + 5}H${CX - 96}ZM${CX + 68} ${y - 4}H${CX + 96}V${y + 5}H${CX + 68}Z"/>`).join('')}${cyl(CX, 476, 488, 46, 'pl-dark hl', 'pl-dark')}`)}
      <g class="pl-ind" data-ind>${[-1, 1].map((s) => `<path data-loop d="${LOOP(s)}"/>`).join('')}<path data-iah class="pl-iah"/></g>
      ${part('coil', ys.map((y) => `<path class="pl-cuo" d="M${CX - AR} ${n1(y)}A${AR} ${AY} 0 0 1 ${CX + AR} ${n1(y)}"/><path class="pl-cub" d="M${CX - AR} ${n1(y)}A${AR} ${AY} 0 0 1 ${CX + AR} ${n1(y)}"/>`).join(''))}
      <g data-mag class="pl-grab"><g pointer-events="none">${mf}</g>${part('magnet', `${half(0, MH, B[0], B[1])}${half(-MH, 0, T[0], T[1])}<ellipse class="pl-pole hl" style="fill:${T[0]}" cx="${CX}" cy="${-MH}" rx="30" ry="${n1(30 * K)}"/><rect x="${CX - 40}" y="${-MH - 16}" width="80" height="${MH * 2 + 34}" class="al-hitf"/>`)}</g>
      <g pointer-events="none">${ys.map((y) => { const d = `M${CX - AR} ${n1(y)}A${AR} ${AY} 0 0 0 ${CX + AR} ${n1(y)}`; return `<path class="pl-cuo" d="${d}"/><path class="pl-cu" d="${d}"/><path class="pl-dots" data-turn d="${d}"/>`; }).join('')}</g>
      <path class="pl-wire" d="M${CX + AR} ${n1(ys[0])}H400V340H456V318"/><path class="pl-wire" d="M${CX + AR} ${n1(ys[ys.length - 1])}H378V362H512V318"/><path data-open class="pl-swgap" d="M440 362H468"/><path data-blade class="pl-blade"/>
      ${part('galvanometer', `${cyl(484, 484, 498, 52)}${cyl(484, 300, 484, 8)}<rect x="410" y="180" width="148" height="140" rx="14" class="pl-face hl"/><path class="pl-scale" d="M432 252A66 66 0 0 1 536 252"/>${Array.from({ length: 11 }, (_, i) => { const a = ((-140 + i * 10) * Math.PI) / 180, r = i % 5 ? 62 : 56; return `<path class="pl-scale" d="M${n1(484 + r * Math.cos(a))} ${n1(294 + r * Math.sin(a))}L${n1(484 + 70 * Math.cos(a))} ${n1(294 + 70 * Math.sin(a))}"/>`; }).join('')}<text x="428" y="238" class="pl-tick">−</text><text x="484" y="216" text-anchor="middle" class="pl-tick">0</text><text x="532" y="238" class="pl-tick">+</text><path data-gn class="pl-needle" d="M484 294V230"/><circle cx="484" cy="294" r="6" class="pl-hub"/><circle cx="456" cy="312" r="5" class="pl-screw"/><circle cx="512" cy="312" r="5" class="pl-screw"/>`)}
      <path data-fv class="pl-vec" style="stroke:${VIO}"/><path data-vv class="pl-vec" style="stroke:#0EA5E9"/><path data-ia class="pl-vec" style="stroke:${AMB}"/>
      ${q ? '' : `<text data-ft class="pl-num" style="fill:${VIO}">F</text><text data-vt class="pl-num" style="fill:#0EA5E9">v</text>${text2(410, 152, 'Galvanometer', 'Điện kế')}<g data-bl>${text2(4, 180, 'Induced B', 'B cảm ứng')}<path data-ba class="pl-vec" style="stroke:${GREEN};stroke-width:7"/></g><g data-il>${text2(4, 432, 'Induced I', 'Dòng mặt trước')}</g>${text2(322, 34, 'Drag the magnet, then let go', 'Kéo nam châm rồi thả tay')}`}`;
    }
    const PRE = [() => { st.par = false; st.on = true; }, () => { st.par = true; st.on = true; }, () => mag(Y0, 262), () => mag(265, Y1), () => mag(150)];
    function mag(from, to) { Object.assign(st, { y: from, ly: from, v: 0, I: 0, th: 0, om: 0, hold: true, drag: false, pol: 1, closed: true, glide: to ? { to, v: 170, wait: 0.5 } : null }); if (run.calm()) st.glide = null; }
    function stage(ctx) {
      st.quiz = ctx.isQuiz; let stepped = false;
      if (st.quiz) { st.view = A.quizView(ctx.module); st.step = -1; st.par = false; st.on = true; mag(120); st.glide = null; }
      else if ((stepped = ctx.stepIdx !== st.step)) { st.step = ctx.stepIdx; st.view = st.step < 2 ? 'dc' : 'lenz'; PRE[st.step](); }
      follow(ctx, st.view, stepped, { dc: [0, 'r1'], lenz: [2, 'magnet'] }); const dc = st.view === 'dc', q = st.quiz; Promise.resolve().then(run.attach);
      return `${q ? '' : A.viewTabs(API, [['dc', 'DC circuit', 'Mạch điện một chiều'], ['lenz', "Lenz's law drop rig", 'Thả nam châm qua cuộn dây']], st.view)}
      <svg viewBox="${dc ? '0 0 590 424' : '0 0 590 574'}" class="anat-svg-canvas al-stage pl-stage pl-em w-full h-auto select-none" role="group" aria-label="${dc ? 'Mạch điện hai điện trở với ampe kế và vôn kế' : 'Nam châm rơi qua cuộn dây đồng nối với điện kế'}">${DEFS}${dc ? circuit(q) : lenz(q)}${A.quizPins(ctx.module, st.view)}</svg>
      ${q ? '' : dc ? `${hud([['Req', 'Equivalent R · R tương đương'], ['I', 'Total current · Dòng chính I'], ['I12', 'I₁ · I₂'], ['U12', 'V₁ · V₂'], ['P12', 'Power P₁ · P₂ (công suất)']])}
        <div class="al-panel"><div class="al-row">${btn(two('Series', 'Nối tiếp'), 'IMAT_ANATOMY_SIM.goStep(0)', !st.par)}${btn(two('Parallel', 'Song song'), 'IMAT_ANATOMY_SIM.goStep(1)', st.par)}${btn(two('Switch S', 'Công tắc nhánh R₂'), `${API}.sw()`, st.on, 'data-plsw')}${run.button()}</div>
        <div class="al-sliders">${[['U', 'Voltage V · Hiệu điện thế', 1, 24, 'V'], ['R1', 'Resistance R₁ · Điện trở', 2, 20, 'Ω'], ['R2', 'Resistance R₂ · Điện trở', 2, 20, 'Ω']].map(([k, n, a, b, u]) => A.slider({ id: `pl-${k}`, out: `s${k}`, label: n, min: a, max: b, value: st[k], on: `${API}.dc('${k}',this.value)`, lo: `${a} ${u}`, hi: `${b} ${u}` })).join('')}</div></div>`
        : `<div class="pl-verdict" data-al-out="say"></div>${hud([['phi', 'Flux |Φ| · Từ thông'], ['b', 'Induced B · B cảm ứng'], ['i', 'I seen from above · Nhìn từ trên'], ['g', 'Galvanometer · Điện kế'], ['f', 'Magnetic force · Lực từ']])}
        <div class="al-panel"><div class="al-row">${btn(two('Drop', 'Thả rơi'), `${API}.drop()`)}${btn(two('Lift', 'Kéo lên'), `${API}.lift()`)}${btn(two('Flip poles', 'Đảo cực'), `${API}.flip()`)}${btn(two('Closed circuit', 'Mạch kín'), `${API}.close()`, st.closed, 'data-plcl')}${run.button()}</div>
        <div class="al-sliders">${A.slider({ id: 'pl-y', out: 'sy', label: 'Magnet position · Vị trí nam châm', min: Y0, max: Y1, value: st.y, on: `${API}.pos(this.value)`, lo: 'Trên cuộn dây', hi: 'Dưới cuộn dây' })}${A.slider({ id: 'pl-turns', out: 'sn', label: 'Turns N · Số vòng dây', min: 3, max: 9, value: st.turns, on: `${API}.turns(this.value)`, lo: '3', hi: '9' })}</div></div>`}`;
    }
    function bind(root, host, set) {
      const q = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];
      st.el = { root, host, set, q, dots: all('[data-cur]'), nd: all('[data-n]'), mt: all('[data-m]'), rs: all('[data-res]'), rv: all('[data-rv]'), sw: q('[data-sw]'), u: q('[data-u]'), mag: q('[data-mag]'), turn: all('[data-turn]'), loop: all('[data-loop]') };
      if (st.view === 'lenz') { ['gn', 'ind', 'iah', 'ia', 'fv', 'vv', 'ft', 'vt', 'bl', 'ba', 'il', 'open', 'blade'].forEach((k) => { st.el[k] = q(`[data-${k}]`); }); if (!st.quiz) grab(root, st.el.mag, (off, p) => { if (off === null) { st.drag = st.hold = true; st.glide = null; st.v = 0; if (run.still()) run.toggle(); run.kick(); return p.y - st.y; } st.y = clamp(p.y - off, Y0, Y1); run.kick(); return 0; }, (moved) => { st.drag = false; if (moved) st.hold = false; run.kick(); }); }
    }
    function frame(dt, real) { const e = st.el; if (!e) return false; return st.view === 'dc' ? frameDC(e, dt) : frameLenz(e, dt, real || 0); }
    function frameDC(e, dt) {
      const s = solve(st.U, st.R1, st.R2, st.par, st.on), max = { I: 12, I1: 12, I2: 12, U1: 24, U2: 24 };
      e.dots.forEach((p) => { const k = p.dataset.cur; st.off[k] = ((st.off[k] || 0) + dt * 18 * s[k]) % 26; p.style.strokeDashoffset = n1(-st.off[k]); p.style.opacity = s[k] ? 1 : 0.25; });
      e.nd.forEach((n) => { const c = n.parentNode.querySelector('circle'); n.setAttribute('transform', `rotate(${n1(-60 + 120 * clamp(s[n.dataset.n] / max[n.dataset.n], 0, 1))} ${c.getAttribute('cx')} ${c.getAttribute('cy')})`); });
      e.mt.forEach((m) => say(m, num(s[m.dataset.m], 1))); e.rs.forEach((r) => { r.style.fill = blend('#F1DFB6', '#F97316', Math.sqrt((r.dataset.res === 'r1' ? s.P1 : s.P2) / 150)); }); e.rv.forEach((r) => say(r, `${st[r.dataset.rv.toUpperCase()]} Ω`)); say(e.u, `${st.U} V`);
      const d = e.sw.previousElementSibling.getAttribute('d').match(/[\d.]+/g).map(Number); put(e.sw, st.on ? `M${d[0]} ${d[2]}V${d[1]}` : `M${d[0]} ${d[2]}L${d[0] - 22} ${d[1] + 5}`);
      const o = e.set; o('Req', s.Req === Infinity ? '∞ (hở mạch)' : `${num(s.Req, 2)} Ω`); o('I', `${num(s.I, 2)} A`); o('I12', `${num(s.I1, 2)} · ${num(s.I2, 2)} A`); o('U12', `${num(s.U1, 1)} · ${num(s.U2, 1)} V`); o('P12', `${num(s.P1, 1)} · ${num(s.P2, 1)} W`); ['U', 'R1', 'R2'].forEach((k) => o(`s${k}`, `${st[k]} ${k === 'U' ? 'V' : 'Ω'}`)); return false;
    }
    function frameLenz(e, dt, real) {
      if (dt && !st.quiz) {
        const g = st.glide;
        if (g) { if (g.wait > 0) g.wait -= dt; else { const d = g.to - st.y; st.y += Math.sign(d) * Math.min(Math.abs(d), g.v * dt); if (Math.abs(d) < 0.5) st.glide = null; } }
        if (st.hold) { const v = (st.y - st.ly) / dt; st.v += (v - st.v) * Math.min(1, dt * 18); if (Math.abs(st.v) < 1) st.v = 0; }
        else { const k = st.closed ? 1.2e4 * (st.turns / 6) ** 2 * dPhi(st.y, st.turns) ** 2 : 0; st.v = (st.v + 330 * dt) / (1 + k * dt); st.y += st.v * dt; if (st.y >= Y1) { st.y = Y1; st.v = 0; st.hold = true; } }
        st.ly = st.y;
      } else if (st.quiz || !real) st.ly = st.y;
      const I = st.quiz ? 0 : current(st.y, st.v, st.pol, st.turns, st.closed), a = Math.abs(I); st.I = I;
      for (let i = 0; i < 4 && dt; i++) { const h = dt / 4; st.om += ((clamp(I, -105, 105) * 0.5 - st.th) * 260 - st.om * 14) * h; st.th += st.om * h; }
      e.gn.setAttribute('transform', `rotate(${n1(clamp(st.th, -56, 56))} 484 294)`); at(e.mag, 0, st.y);
      const vis = clamp(a / 12, 0, 1), dir = Math.sign(I); st.dash += dt * clamp(I, -100, 100) * 1.6;
      e.turn.forEach((p) => { p.style.strokeDashoffset = n1(-(st.dash % 26)); p.style.opacity = vis; }); e.ind.style.opacity = vis; e.loop.forEach((p) => { p.style.strokeDashoffset = n1(-(st.dash % 20)); });
      put(e.iah, [-1, 1].map((s) => arrow(CX + s * 138, 265 - dir * 8, 0, dir * 16, 13)).join('')); put(e.ia, a > 3 ? arrow(CX - dir * 34, C1 + 34, dir * 68, 0, 14) : 'M0 0'); e.ia.style.opacity = vis;
      const up = -Math.sign(st.v) /* trục y hướng xuống: −1 là lên */, F = a > 3 && !st.quiz ? clamp(a * 0.9, 18, 70) * up : 0; put(e.fv, F ? arrow(CX - 48, st.y, 0, F, 12) : 'M0 0'); const vl = Math.abs(st.v) > 8 ? Math.sign(st.v) * clamp(Math.abs(st.v) * 0.16, 16, 62) : 0; put(e.vv, vl ? arrow(CX + 48, st.y, 0, vl, 12) : 'M0 0');
      put(e.open, st.closed ? 'M0 0' : 'M430 362H470'); put(e.blade, st.closed ? 'M0 0' : 'M430 362L464 344');
      if (st.quiz) return false;
      e.ft.style.opacity = F ? 1 : 0; e.ft.setAttribute('x', CX - 68); e.ft.setAttribute('y', n1(st.y + F * 0.6 + 5)); e.vt.style.opacity = vl ? 1 : 0; e.vt.setAttribute('x', CX + 58); e.vt.setAttribute('y', n1(st.y + vl * 0.6 + 5)); e.bl.style.opacity = vis; e.il.style.opacity = vis; put(e.ba, dir ? arrow(40, 260 + dir * 32, 0, -dir * 64, 18) : 'M0 0');
      const slope = dPhi(st.y, st.turns) * st.v, still = Math.abs(slope) < 0.12, o = e.set;
      o('phi', still ? 'không đổi' : slope > 0 ? 'đang tăng ↑' : 'đang giảm ↓'); o('b', a < 3 ? '0' : dir > 0 ? 'hướng lên ↑' : 'hướng xuống ↓'); o('i', a < 3 ? '0' : dir > 0 ? 'ngược chiều kim ĐH ↺' : 'cùng chiều kim ĐH ↻'); o('g', `${sg(clamp(I, -100, 100))}% thang đo`); o('f', a < 3 ? '0' : `${up < 0 ? '↑' : '↓'} cản chuyển động`);
      o('say', !st.closed ? 'Mạch hở: vẫn có suất điện động khi Φ đổi, nhưng I = 0 nên không có lực hãm.' : still ? (Math.abs(st.v) > 20 ? 'Nam châm đi qua giữa cuộn: Φ cực đại, tạm thời không đổi, kim về 0.' : 'Nam châm đứng yên: Φ không đổi, kim chỉ 0.') : slope > 0 ? 'Đi vào: Φ tăng → B cảm ứng NGƯỢC chiều B nam châm → cuộn dây đẩy.' : 'Đi ra: Φ giảm → B cảm ứng CÙNG chiều B nam châm → cuộn dây hút giữ lại.');
      o('sy', st.y < C0 - 20 ? 'trên cuộn' : st.y > C1 + 20 ? 'dưới cuộn' : 'trong cuộn'); o('sn', `${st.turns} vòng`); sync('pl-y', st.y); return false;
    }
    const controls = () => (KIT.isQuiz() ? '' : st.view === 'dc' ? formulas([['V = I\\,R', "Ohm's law", 'định luật Ohm'], st.par ? ['\\dfrac{1}{R_{eq}} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2}', 'Parallel', 'song song'] : ['R_{eq} = R_1 + R_2', 'Series', 'nối tiếp'], st.par ? ['R_{eq} = \\dfrac{R_1R_2}{R_1+R_2}', 'Two resistors', 'chỉ đúng cho hai điện trở'] : ['V_1 = V\\,\\dfrac{R_1}{R_1+R_2}', 'Voltage divider', 'chia áp'], ['P = VI = I^2R = \\dfrac{V^2}{R}', 'Power', 'công suất']], 'Nguồn và dây dẫn không có điện trở, ampe kế R = 0, vôn kế R = ∞. Chấm vàng chạy theo chiều dòng điện quy ước (+ → −); electron chạy ngược lại. Tốc độ chấm tỉ lệ với I.')
      : formulas([['\\Phi = B\\,A\\cos\\theta', 'Magnetic flux', 'từ thông'], ['\\varepsilon = -N\\,\\dfrac{\\Delta\\Phi}{\\Delta t}', 'Faraday–Lenz', 'suất điện động cảm ứng'], ['I = \\dfrac{\\varepsilon}{R}', 'Induced current', 'chỉ có khi mạch kín']], 'Cú rơi được chiếu chậm. Số trên điện kế là tỉ lệ so với thang đo, dùng để so sánh chứ không phải ampe thật.'));
    Object.assign(window.IMAT_PHYSLAB, { em: {
      toggle: run.toggle, setView(v) { if (v === st.view) return; KIT.state.selectedPart = v === 'dc' ? 'r1' : 'magnet'; go(v === 'dc' ? 0 : 2); },
      dc(k, v) { st[k] = Number(v); frame(0, 0); run.kick(); }, sw() { st.on = !st.on; document.querySelectorAll('[data-plsw]').forEach((b) => b.setAttribute('aria-pressed', String(st.on))); frame(0, 0); run.kick(); },
      drop() { if (st.y >= Y1 - 1) { st.y = st.ly = Y0; } st.glide = null; st.v = 0; st.hold = false; wake(run); }, lift() { st.hold = true; st.glide = { to: Y0, v: 330, wait: 0 }; wake(run); },
      flip() { st.pol *= -1; redraw(); }, close() { st.closed = !st.closed; document.querySelectorAll('[data-plcl]').forEach((b) => b.setAttribute('aria-pressed', String(st.closed))); frame(0, 0); run.kick(); },
      pos(v) { st.glide = null; st.hold = true; st.y = Number(v); wake(run); }, turns(v) { st.turns = Number(v); redraw(); const i = document.getElementById('pl-turns'); if (i) i.focus({ preventScroll: true }); }, get state() { return st; }
    } }); Object.assign(window.IMAT_PHYSLAB.model, { dc: solve, lenz: current });

    DATA.register({
      id: 'physlab_em', subject: 'physlab', code: 'Lab 2', shortTitle: 'Điện & Cảm ứng từ', title: 'Mạch điện một chiều & Định luật Lenz (DC Circuit & Lenz’s Law)', subtitle: 'So sánh nối tiếp với song song, rồi thả nam châm qua cuộn dây để thấy dòng cảm ứng chống lại sự biến đổi', accentColor: '#0EA5E9', defaultPart: 'r1',
      legend: [{ color: AMB, label: 'Dòng điện (I)' }, { color: GREEN, label: 'B cảm ứng' }, { color: NPOLE, label: 'Cực N' }, { color: SPOLE, label: 'Cực S' }, { color: VIO, label: 'Lực từ (F)' }],
      parts: {
        battery: P('dc', 70, 220, AMB, 'Nguồn điện', 'battery', 'Giữ hiệu điện thế không đổi giữa hai cực. Dòng quy ước đi ra từ cực dương.', 'V = 1–24 V'),
        r1: P('dc', 320, 80, '#F1DFB6', 'Điện trở R₁', 'resistor R₁', 'Màu cam đậm dần khi công suất tỏa nhiệt tăng.', 'P₁ = I₁²R₁'),
        r2: P('dc', 490, 165, '#F97316', 'Điện trở R₂', 'resistor R₂', 'Mắc cùng công tắc S để thử tháo một điện trở khỏi mạch.', 'P₂ = I₂²R₂'),
        ammeter: P('dc', 150, 80, AMB, 'Ampe kế', 'ammeter', 'Mắc NỐI TIẾP, điện trở lí tưởng bằng 0. Mắc song song với nguồn sẽ gây đoản mạch.', 'Đo I (A)'),
        voltmeter: P('dc', 405, 215, '#0EA5E9', 'Vôn kế', 'voltmeter', 'Mắc SONG SONG, điện trở lí tưởng vô cùng lớn nên không có dòng đi qua.', 'Đo V (V)'),
        wire: P('dc', 280, 350, '#94A3B8', 'Dây dẫn', 'wire', 'Coi như không có điện trở, nên hiệu điện thế hai đầu dây bằng 0.', 'R = 0'),
        magnet: P('lenz', 215, 120, NPOLE, 'Nam châm', 'bar magnet', 'Đường sức đi ra từ cực N, đi vào cực S. Nam châm chuyển động làm từ thông qua cuộn dây thay đổi.', 'Kéo hoặc thả'),
        coil: P('lenz', 153, 265, '#B8622F', 'Cuộn dây đồng', 'copper coil', 'Từ thông đổi sinh suất điện động. Đồng không bị nam châm hút, nhưng dòng cảm ứng trong nó tạo từ trường.', 'ε ∝ N'),
        galvanometer: P('lenz', 484, 270, '#0EA5E9', 'Điện kế', 'galvanometer', 'Số 0 ở giữa. Kim lệch hai phía cho biết chiều dòng cảm ứng.', '0 khi Φ không đổi'),
        stand: P('lenz', 215, 508, '#64748B', 'Giá đỡ và đệm', 'stand and cushion', 'Giữ cuộn dây đứng yên và đỡ nam châm khi rơi xuống.', 'Không nhiễm từ')
      },
      quizPins: ['battery', 'r1', 'r2', 'ammeter', 'voltmeter', 'wire', 'magnet', 'coil', 'galvanometer', 'stand'],
      steps: [
        S('Nối tiếp (Series)', 'Mạch nối tiếp (Series circuit)', 'I chung · V chia', `Chỉ có một đường đi, nên <b>dòng điện như nhau</b> ở mọi điểm. Hiệu điện thế chia theo tỉ lệ điện trở: điện trở lớn hơn chiếm nhiều vôn hơn. Mở công tắc S thì cả mạch tắt.${en('one path, one current; the larger resistor takes the larger share of the voltage.')}`, [['R tương đương', 'R₁ + R₂'], ['4 Ω và 8 Ω', '12 Ω'], ['I ở 12 V', '1 A'], ['V₁ · V₂', '4 V · 8 V']], 'Cầu chì mắc nối tiếp với thiết bị: đứt cầu chì là ngắt cả mạch.', `Nối tiếp: điện trở <b>lớn hơn</b> tỏa công suất lớn hơn (P = I²R, I chung). Khi S hở, vôn kế qua chỗ hở chỉ <b>toàn bộ</b> V nguồn, không phải 0.${en('in series the larger R dissipates more power; an open gap shows the full supply voltage.')}`),
        S('Song song (Parallel)', 'Mạch song song (Parallel circuit)', 'V chung · I chia', `Mỗi nhánh nối thẳng vào nguồn, nên <b>hiệu điện thế như nhau</b>. Dòng chính bằng tổng dòng các nhánh; nhánh có điện trở nhỏ hơn nhận nhiều dòng hơn. Mở S thì nhánh R₁ không bị ảnh hưởng.${en('same voltage across each branch; branch currents add up to the total.')}`, [['R tương đương', 'R₁R₂/(R₁ + R₂)'], ['4 Ω và 8 Ω', '2,67 Ω'], ['I ở 12 V', '4,5 A'], ['I₁ · I₂', '3 A · 1,5 A']], 'Ổ cắm trong nhà mắc song song: tắt đèn này không làm tắt đèn kia. Mạch máu các cơ quan cũng mắc song song.', `R tương đương song song luôn <b>nhỏ hơn điện trở nhỏ nhất</b>. Đừng quên nghịch đảo lại sau khi cộng 1/R. Ở đây điện trở <b>nhỏ hơn</b> tỏa công suất lớn hơn (P = V²/R).${en('parallel R_eq is always below the smallest resistor; remember to invert at the end.')}`),
        S('Lenz: đi vào', 'Nam châm đi vào cuộn dây (Magnet entering)', 'Φ tăng → B cảm ứng ngược chiều', `Cực N đi xuống, từ thông hướng xuống qua cuộn dây <b>tăng</b>. Cuộn dây tạo từ trường <b>hướng lên</b> để chống lại sự tăng đó, giống như đưa cực N ra đón cực N: nam châm bị đẩy.${en('flux through the coil increases, so the induced field opposes the magnet’s field and repels it.')}`, [['B nam châm', 'hướng xuống ↓'], ['Φ', 'tăng'], ['B cảm ứng', 'hướng lên ↑'], ['I nhìn từ trên', 'ngược chiều kim đồng hồ']], 'Phanh từ trên tàu điện và tàu lượn dùng lực hãm này, không cần má phanh tiếp xúc.', `Dòng cảm ứng chống lại <b>sự biến đổi</b> của từ thông, không phải chống lại từ trường.${en('the induced current opposes the CHANGE in flux, not the field itself.')}`),
        S('Lenz: đi ra', 'Nam châm đi ra khỏi cuộn dây (Magnet leaving)', 'Φ giảm → B cảm ứng cùng chiều', `Nam châm rời xuống dưới, từ thông hướng xuống <b>giảm</b>. Cuộn dây tạo từ trường <b>hướng xuống</b> để bù lại, hút nam châm về. Kim điện kế lệch sang <b>phía ngược lại</b>. Lực từ vẫn hướng lên, vẫn cản chuyển động.${en('flux decreases, so the induced field points the same way as the magnet’s field and pulls it back.')}`, [['B nam châm', 'hướng xuống ↓'], ['Φ', 'giảm'], ['B cảm ứng', 'hướng xuống ↓'], ['Lực lên nam châm', 'hướng lên, hãm lại']], 'Thả nam châm vào ống đồng: nó rơi chậm hẳn vì vừa bị đẩy ở dưới vừa bị kéo ở trên.', `Lực từ <b>cản chuyển động ở cả hai giai đoạn</b>, nhưng dòng điện đổi chiều. Nếu lực giúp nam châm rơi nhanh hơn thì năng lượng tự sinh ra, trái với định luật bảo toàn năng lượng.${en('the current reverses between entering and leaving, but the force always opposes the motion.')}`),
        S('Đứng yên & mạch hở', 'Khi nào không có dòng cảm ứng? (No induced current)', 'ΔΦ = 0 → ε = 0', `Nam châm đứng yên, dù ở ngay trong cuộn dây, thì từ thông <b>không đổi</b> và kim chỉ 0. Bấm "Mạch kín" để hở mạch rồi thả: vẫn có suất điện động nhưng <b>không có dòng</b>, nên nam châm rơi tự do.${en('no change in flux means no EMF; an open circuit has EMF but no current and no braking.')}`, [['Nam châm đứng yên', 'ε = 0, I = 0'], ['Mạch hở, Φ đổi', 'ε ≠ 0, I = 0'], ['Chuyển động nhanh hơn', 'ε lớn hơn'], ['Nhiều vòng hơn', 'ε lớn hơn']], 'Máy phát điện phải quay liên tục; đứng yên thì từ trường mạnh mấy cũng không phát điện.', `Từ thông <b>lớn</b> không tạo ra dòng điện, từ thông <b>thay đổi nhanh</b> mới tạo. Lúc nam châm ở giữa cuộn, Φ cực đại nhưng ε = 0.${en('EMF depends on the rate of change of flux, not on its size.')}`)
      ],
      stage, controls,
      styles: CSS + `
      .pl-res { stroke:var(--text-primary); stroke-width:2.4; } .pl-in { font:800 15px 'JetBrains Mono',monospace; fill:#1B2430; } .pl-cellbg { fill:var(--anat-stage-bg); } .pl-cell { fill:none; stroke:var(--text-primary); stroke-width:4; } .pl-cell2 { stroke:var(--text-primary); stroke-width:8; } .pl-sw { cursor:pointer; } .pl-swgap { stroke:var(--anat-stage-bg); stroke-width:8; fill:none; } .pl-blade { stroke:#F43F5E; stroke-width:5.5; stroke-linecap:round; fill:none; } .pl-sw:focus-visible .pl-blade { stroke:#FACC15; }
      .pl-cuo { fill:none; stroke:#3F1D0B; stroke-width:11; stroke-linecap:round; } .pl-cu { fill:none; stroke:#D07A3E; stroke-width:7.5; stroke-linecap:round; } .pl-cub { fill:none; stroke:#8F4A20; stroke-width:7.5; stroke-linecap:round; } .al-part.is-picked .pl-cub { stroke:#FACC15; } .pl-stage [data-turn] { stroke-width:6.5; stroke:#FDE047; }
      .pl-pole { stroke:#1B2430; stroke-width:1.8; } .pl-ns { font:800 24px 'Be Vietnam Pro',sans-serif; fill:#fff; pointer-events:none; } .pl-mf { fill:none; stroke:var(--text-secondary); stroke-width:1.6; stroke-dasharray:5 5; opacity:.75; } .pl-ind { pointer-events:none; } .pl-ind path { fill:none; stroke:${GREEN}; stroke-width:3.2; stroke-dasharray:12 8; } .pl-ind .pl-iah { stroke-dasharray:none; stroke-width:4.4; stroke-linecap:round; }`
    });
  })();

  // ===========================================================================
  // LAB 3 — CƠ HỌC. g = 10 m/s²; hệ số ma sát nghỉ cực đại = ma sát trượt = μ
  // ===========================================================================
  (function mechanics() {
    const API = 'IMAT_PHYSLAB.mech', G = 10, L = 5, D = Math.PI / 180, PXM = 52, X0 = 80, Y0 = 356;
    const st = { step: -1, view: 'inc', th: 30, m: 2, mu: 0.2, v0: 20, an: 45, s: 0, v: 0, t: 0, wait: 0, quiz: false, el: null };
    const run = A.loop({ id: 'plmech', api: API, selector: '.pl-mech', bind, frame });
    function incline(th, m, mu, s) {
      const P0 = m * G, Px = P0 * Math.sin(th * D), Py = P0 * Math.cos(th * D), fmax = mu * Py, slip = Px > fmax + 1e-9, f = slip ? fmax : Px, a = slip ? (Px - f) / m : 0;
      const E = Px * L, Qf = slip ? f * s : 0, Ep = Px * (L - s); return { P: P0, Px, Py, N: Py, f, fmax, slip, a, E, Ep, Qf, Ek: Math.max(0, E - Ep - Qf) };
    }
    function flight(v0, an, m, t) {
      const vx = v0 * Math.cos(an * D), u = v0 * Math.sin(an * D), T = (2 * u) / G, q = Math.min(t, T), land = t >= T, vy = u - G * q, y = Math.max(0, u * q - (G * q * q) / 2), E = (m * v0 * v0) / 2, Ep = m * G * y;
      return { vx, vy, x: vx * q, y, T, H: (u * u) / (2 * G), R: vx * T, E, Ep: land ? 0 : Ep, Ek: land ? 0 : E - Ep, Qf: land ? E : 0, land };
    }
    const SC = 7.6, px = (x) => 70 + x * SC, py = (y) => 346 - y * SC;
    const vec = (id, k, c, comp) => part(id, `<path data-v="${k}h" class="al-hit" stroke-width="20"/><path data-v="${k}" class="pl-vec ${comp ? 'is-comp' : ''}" style="stroke:${c}"/>`);
    const lab = (k, t, c) => `<text data-l="${k}" class="pl-num" text-anchor="middle" style="fill:${c}">${t}</text>`;
    const bars = (q) => part('energy', [['Ek', 'Kinetic', 'Động năng', '#0EA5E9'], ['Ep', 'Potential', 'Thế năng', GREEN], ['Qf', st.view === 'inc' ? 'Friction heat' : 'Heat on landing', st.view === 'inc' ? 'Nhiệt do ma sát' : 'Nhiệt khi chạm đất', HOT]].map(([k, e, v, c], i) => { const y = 462 + i * 42; return `${q ? '' : text2(8, y + 9, e, v)}<rect x="140" y="${y}" width="350" height="24" rx="5" class="pl-track hl"/><rect data-e="${k}" x="140" y="${y}" height="24" rx="5" fill="${c}"/><text data-et="${k}" x="500" y="${y + 17}" class="pl-num"></text>`; }).join(''));
    function scene(q) {
      if (st.view === 'inc') return `<path class="pl-ground" d="M20 ${Y0 + 4}H574"/><path class="pl-soil" d="M20 ${Y0 + 4}H574V${Y0 + 12}H20Z"/>
        ${part('slope', '<path data-w3 class="pl-r"/><path data-w2 class="pl-t"/><path data-w1 class="pl-l hl"/><path data-rough class="pl-rough"/>')}
        ${part('angle', '<path data-arc class="pl-arc hl"/><path data-arch class="al-hit" stroke-width="22"/>')}
        <g data-bl>${part('block', '<path class="pl-b3" d="M26 -44L40 -53V-9L26 0Z"/><path class="pl-b2" d="M-26 -44L-12 -53H40L26 -44Z"/><rect x="-26" y="-44" width="52" height="44" rx="2" class="pl-b1 hl"/><path class="pl-grain" d="M-20 -33H20M-20 -11H20"/>')}</g>
        ${vec('py', 'Py', '#FB7185', true)}${vec('px', 'Px', HOT, true)}${vec('weight', 'P', '#EF4444')}${vec('normal', 'N', GREEN)}${vec('friction', 'f', VIO)}<circle data-c r="4.5" class="pl-hub" pointer-events="none"/>
        ${q ? '' : `<g pointer-events="none">${lab('P', 'P', '#EF4444')}${lab('Px', sub('P', 'x'), HOT)}${lab('Py', sub('P', 'y'), '#FB7185')}${lab('N', 'N', GREEN)}${lab('f', sub('f', 'ms'), VIO)}${lab('th', '', 'var(--text-primary)')}</g><g class="pl-lbl" pointer-events="none"><text data-st x="8" y="24"></text><text data-st2 x="8" y="42" class="pl-vi"></text></g>`}${bars(q)}`;
      const ticks = [0, 10, 20, 30, 40, 50, 60].map((x) => `<path class="al-grid" d="M${px(x)} 100V346"/><text x="${px(x)}" y="370" text-anchor="middle" class="pl-tick">${x}</text>`).join('') + [10, 20, 30].map((y) => `<path class="al-grid" d="M70 ${py(y)}H560"/><text x="60" y="${py(y) + 4}" text-anchor="end" class="pl-tick">${y}</text>`).join('');
      return `${ticks}<path class="pl-ground" d="M20 350H574"/><path class="pl-soil" d="M20 350H574V356H20Z"/><path data-alt class="pl-alt"/>${part('path', '<path data-trh class="al-hit" stroke-width="22"/><path data-tr class="pl-tr hl"/>')}<path data-done class="pl-done"/>
        ${part('launcher', '<g data-can><rect x="-16" y="-12" width="62" height="24" rx="6" class="pl-metal hl"/><rect x="38" y="-15" width="10" height="30" rx="3" class="pl-dark"/></g><circle cx="70" cy="346" r="15" class="pl-dark"/><circle cx="70" cy="346" r="5" class="pl-t"/>')}
        ${part('apex', '<path data-ap class="pl-apl"/><circle data-apc r="6" class="al-dot hl" fill="#FACC15"/>')}
        ${part('ball', '<circle data-ball r="12" class="pl-ball hl"/>')}${vec('vx', 'vx', '#0EA5E9', true)}${vec('vy', 'vy', VIO, true)}${vec('gravity', 'g', '#EF4444')}
        ${q ? '' : `<g pointer-events="none">${lab('vx', sub('v', 'x'), '#0EA5E9')}${lab('vy', sub('v', 'y'), VIO)}${lab('g', 'P', '#EF4444')}<text data-hm class="pl-tick" text-anchor="middle"></text><text x="566" y="390" text-anchor="end" class="pl-name">x (m)</text><text x="24" y="92" class="pl-name">y (m)</text></g>${text2(8, 24, 'Only gravity acts in flight', 'Khi bay chỉ có trọng lực tác dụng')}${text2(8, 408, 'Dashed: 90° − θ, same range', 'Nét đứt: góc phụ, cùng tầm xa')}`}${bars(q)}`;
    }
    const PRE = [{ th: 30, mu: 0 }, { th: 20, mu: 0.5 }, { th: 37, mu: 0.25 }, { an: 45, v0: 20 }, { an: 60, v0: 22 }];
    function restart() { st.s = st.v = st.t = st.wait = 0; }
    function stage(ctx) {
      st.quiz = ctx.isQuiz; let stepped = false;
      if (st.quiz) { st.view = A.quizView(ctx.module); st.step = -1; Object.assign(st, { th: 30, mu: 0.3, an: 45, v0: 20 }); restart(); st.s = 1.4; st.t = 0.75; }
      else if ((stepped = ctx.stepIdx !== st.step)) { st.step = ctx.stepIdx; st.view = st.step < 3 ? 'inc' : 'fly'; Object.assign(st, PRE[st.step]); restart(); if (run.calm()) { st.s = st.step === 1 ? 0 : 2; st.t = 0.9; } }
      follow(ctx, st.view, stepped, { inc: [0, 'block'], fly: [3, 'ball'] }); const inc = st.view === 'inc', q = st.quiz; Promise.resolve().then(run.attach);
      const sl = (k, n, a, b, s, lo, hi) => A.slider({ id: `pl-${k}`, out: `s${k}`, label: n, min: a, max: b, step: s, value: st[k], on: `${API}.set('${k}',this.value)`, lo, hi });
      return `${q ? '' : A.viewTabs(API, [['inc', 'Inclined plane', 'Mặt phẳng nghiêng'], ['fly', 'Projectile', 'Ném xiên']], st.view)}
      <svg viewBox="0 0 600 592" class="anat-svg-canvas al-stage pl-stage pl-mech w-full h-auto select-none" role="group" aria-label="${inc ? 'Vật trên mặt phẳng nghiêng với các vectơ lực và biểu đồ năng lượng' : 'Vật ném xiên với quỹ đạo và biểu đồ năng lượng'}">${DEFS}${scene(q)}${A.quizPins(ctx.module, st.view)}</svg>
      ${q ? '' : inc ? hud([['P', 'Weight · Trọng lực P'], ['N', 'Normal · Pháp tuyến N'], ['Px', 'P sin θ · Pₓ'], ['f', 'Friction · Ma sát f'], ['a', 'Acceleration · Gia tốc a'], ['v', 'Speed · Tốc độ v']]) : hud([['vx', 'vₓ (constant · không đổi)'], ['vy', 'v<sub>y</sub> (vertical · phương đứng)'], ['v', 'Speed · Tốc độ v'], ['H', 'Max height · Độ cao cực đại'], ['R', 'Range · Tầm xa'], ['T', 'Flight time · Thời gian bay']])}
      ${q ? '' : `<div class="al-panel"><div class="al-row">${run.button()}${btn(inc ? two('Release again', 'Thả lại từ đỉnh') : two('Launch again', 'Ném lại'), `${API}.again()`)}</div><div class="al-sliders">${inc ? sl('th', 'Slope angle θ · Góc nghiêng', 0, 60, 1, '0°', '60°') + sl('mu', 'Friction μ · Hệ số ma sát', 0, 1, 0.05, '0 (nhẵn)', '1') : sl('v0', 'Launch speed v₀ · Tốc độ ném', 10, 25, 1, '10 m/s', '25 m/s') + sl('an', 'Launch angle θ · Góc ném', 10, 80, 1, '10°', '80°')}${sl('m', 'Mass m · Khối lượng', 0.5, 10, 0.5, '0,5 kg', '10 kg')}</div></div>`}`;
    }
    function bind(root, host, set) {
      const o = { root, set, v: {}, l: {}, e: {}, et: {} }; root.querySelectorAll('[data-v]').forEach((n) => { o.v[n.dataset.v] = n; }); root.querySelectorAll('[data-l]').forEach((n) => { o.l[n.dataset.l] = n; }); root.querySelectorAll('[data-e]').forEach((n) => { o.e[n.dataset.e] = n; }); root.querySelectorAll('[data-et]').forEach((n) => { o.et[n.dataset.et] = n; });
      ['w1', 'w2', 'w3', 'rough', 'arc', 'arch', 'bl', 'c', 'st', 'st2', 'alt', 'tr', 'trh', 'done', 'can', 'ap', 'apc', 'ball', 'hm'].forEach((k) => { o[k] = root.querySelector(`[data-${k}]`); }); st.el = o;
    }
    function draw(e, k, x, y, dx, dy, lx, ly) { const d = arrow(x, y, dx, dy, 13); put(e.v[k], d); put(e.v[`${k}h`], d); const t = e.l[k]; if (t) { const on = Math.hypot(dx, dy) > 5; t.style.opacity = on ? 1 : 0; if (on) { t.setAttribute('x', n1(x + dx + lx)); t.setAttribute('y', n1(y + dy + ly)); } } }
    function energy(e, s) { ['Ek', 'Ep', 'Qf'].forEach((k) => { e.e[k].setAttribute('width', n1(350 * (s.E > 0 ? clamp(s[k] / s.E, 0, 1) : 0))); say(e.et[k], st.quiz ? '' : `${num(s[k], s.E < 100 ? 1 : 0)} J`); }); }
    function frame(dt) { const e = st.el; if (!e) return false; if (st.quiz) dt = 0; if (st.view === 'inc') slide(e, dt); else fly(e, dt); return false; }
    function slide(e, dt) {
      let s = incline(st.th, st.m, st.mu, st.s);
      if (dt && s.slip) { if (st.s < L) { st.t += dt; st.s = Math.min(L, 0.5 * s.a * st.t * st.t); } else if ((st.wait += dt) > 1.8) restart(); }
      s = incline(st.th, st.m, st.mu, st.s); st.v = Math.sqrt(2 * s.a * st.s);
      const c = Math.cos(st.th * D), n = Math.sin(st.th * D), len = PXM * L + 76, tx = X0 + len * c, ty = Y0 - len * n, q = 40 + (L - st.s) * PXM, bx = X0 + q * c, by = Y0 - q * n;
      put(e.w1, `M${X0} ${Y0}L${n1(tx)} ${n1(ty)}V${Y0 + 4}H${X0}Z`); put(e.w2, `M${X0} ${Y0}L${n1(tx)} ${n1(ty)}l22 -13L${X0 + 22} ${Y0 - 13}Z`); put(e.w3, `M${n1(tx)} ${n1(ty)}l22 -13V${Y0 - 9}L${n1(tx)} ${Y0 + 4}Z`);
      const R = [], gap = st.mu > 0 ? 6 + 10 * (1 - st.mu) : 0; for (let d = 12; gap && d < len - 4; d += gap) R.push(`M${n1(X0 + d * c)} ${n1(Y0 - d * n)}l${n1(5 * n - 4 * c)} ${n1(5 * c + 4 * n)}`); put(e.rough, st.th > 2 ? R.join('') || 'M0 0' : 'M0 0');
      const ar = `M${X0 + 62} ${Y0}A62 62 0 0 0 ${n1(X0 + 62 * c)} ${n1(Y0 - 62 * n)}`; put(e.arc, ar); put(e.arch, ar);
      e.bl.setAttribute('transform', `translate(${n1(bx)} ${n1(by)}) rotate(${-st.th})`);
      const x = bx - 22 * n, y = by - 22 * c, U = 108 / s.P; at(e.c, x, y); // tâm vật; độ dài mũi tên tính theo P
      draw(e, 'P', x, y, 0, s.P * U, -16, 6); draw(e, 'Py', x, y, s.Py * U * n, s.Py * U * c, 20, 4); draw(e, 'Px', x, y, -s.Px * U * c, s.Px * U * n, -14, 14); draw(e, 'N', x, y, -s.N * U * n, -s.N * U * c, -14, -4); draw(e, 'f', x, y, s.f * U * c, -s.f * U * n, 0, 0); if (e.l.f && s.f > 0.05) { const w = Math.max(s.f * U, 46) + 16; e.l.f.setAttribute('x', n1(x + w * c + 4)); e.l.f.setAttribute('y', n1(y - w * n)); }
      energy(e, s); if (st.quiz) return;
      e.l.th.setAttribute('x', n1(X0 + 84 * Math.cos((st.th * D) / 2) + 10)); e.l.th.setAttribute('y', n1(Y0 - 84 * Math.sin((st.th * D) / 2) + 4)); say(e.l.th, st.th > 8 ? `${st.th}°` : '');
      say(e.st, st.th === 0 ? 'Level surface: N = P' : s.slip ? 'Slides: P sin θ > μN' : 'At rest: P sin θ ≤ μN'); say(e.st2, st.th === 0 ? 'Mặt ngang: N = P' : s.slip ? 'Trượt xuống: thành phần Pₓ thắng ma sát' : 'Đứng yên: ma sát nghỉ cân bằng với Pₓ');
      const o = e.set; o('P', `${num(s.P, 1)} N`); o('N', `${num(s.N, 1)} N`); o('Px', `${num(s.Px, 1)} N`); o('f', `${num(s.f, 1)} N ${s.f < 0.05 ? '' : s.slip ? '(trượt)' : '(nghỉ)'}`); o('a', `${num(s.a, 2)} m/s²`); o('v', `${num(st.v, 2)} m/s`); o('sth', `${st.th}°`); o('smu', num(st.mu, 2)); o('sm', `${num(st.m, 1)} kg`);
    }
    const arc = (v0, an, t1) => { const p = [], f = flight(v0, an, 1, 0); for (let i = 0; i <= 48; i++) { const s = flight(v0, an, 1, ((t1 == null ? f.T : Math.min(t1, f.T)) * i) / 48); p.push(`${n1(px(s.x))} ${n1(py(s.y))}`); } return `M${p.join('L')}`; };
    function fly(e, dt) {
      let s = flight(st.v0, st.an, st.m, st.t); if (dt) { if (!s.land) st.t += dt; else if ((st.wait += dt) > 1.8) restart(); s = flight(st.v0, st.an, st.m, st.t); }
      const key = `${st.v0}|${st.an}`; if (e.key !== key) { e.key = key; const d = arc(st.v0, st.an); put(e.tr, d); put(e.trh, d); put(e.alt, Math.abs(st.an - 45) > 0.5 && !st.quiz ? arc(st.v0, 90 - st.an) : 'M0 0'); e.can.setAttribute('transform', `translate(70 346) rotate(${-st.an})`); const X = px(s.R / 2), Y = py(s.H); put(e.ap, `M${n1(X)} ${n1(Y)}V346`); e.apc.setAttribute('cx', n1(X)); e.apc.setAttribute('cy', n1(Y)); if (e.hm) { e.hm.setAttribute('x', n1(X)); e.hm.setAttribute('y', n1(Y - 34)); say(e.hm, `H = ${num(s.H, 1)} m`); } }
      put(e.done, arc(st.v0, st.an, st.t)); const x = px(s.x), y = py(s.y), k = s.land ? 0 : 3.1; e.ball.setAttribute('cx', n1(x)); e.ball.setAttribute('cy', n1(y - (s.land ? 6 : 0)));
      draw(e, 'vx', x, y, s.vx * k, 0, 16, 5); draw(e, 'vy', x, y, 0, -s.vy * k, -16, s.vy > 0 ? 6 : 2); draw(e, 'g', x - (s.vy < 0 ? 7 : 0), y, 0, s.land ? 0 : 44, s.vy < 0 ? -14 : 14, 4); energy(e, s);
      if (st.quiz) return; if (e.l.vy && s.vy < 0) e.l.vy.setAttribute('x', n1(x + 18));
      const o = e.set, vy = s.land ? 0 : s.vy, vx = s.land ? 0 : s.vx; o('vx', `${num(s.vx, 1)} m/s`); o('vy', s.land ? 'đã chạm đất' : `${sg(vy, 1)} m/s`); o('v', `${num(Math.hypot(vx, vy), 1)} m/s`); o('H', `${num(s.H, 1)} m`); o('R', `${num(s.R, 1)} m`); o('T', `${num(s.T, 2)} s`); o('sv0', `${st.v0} m/s`); o('san', `${st.an}°`); o('sm', `${num(st.m, 1)} kg`);
    }
    const controls = () => (KIT.isQuiz() ? '' : st.view === 'inc' ? formulas([['P_x = mg\\sin\\theta', 'Along the slope', 'dọc theo dốc'], ['N = P_y = mg\\cos\\theta', 'Normal force', 'phản lực pháp tuyến'], ['f_{ms} \\le \\mu N', 'Friction', 'dấu bằng khi vật trượt'], ['a = g(\\sin\\theta - \\mu\\cos\\theta)', 'Acceleration', 'không phụ thuộc m'], ['mgh = \\tfrac{1}{2}mv^2 + f_{ms}\\,s', 'Energy balance', 'bảo toàn năng lượng']], 'g = 10 m/s², dốc dài 5 m, hệ số ma sát nghỉ cực đại coi bằng hệ số ma sát trượt. Độ dài mũi tên lực vẽ theo tỉ lệ với P.')
      : formulas([['v_x = v_0\\cos\\theta', 'Horizontal', 'phương ngang, không đổi'], ['v_y = v_0\\sin\\theta - gt', 'Vertical', 'phương thẳng đứng'], ['H = \\dfrac{v_0^2\\sin^2\\theta}{2g}', 'Max height', 'độ cao cực đại'], ['R = \\dfrac{v_0^2\\sin 2\\theta}{g}', 'Range', 'tầm xa'], ['T = \\dfrac{2v_0\\sin\\theta}{g}', 'Flight time', 'thời gian bay']], 'g = 10 m/s², bỏ qua sức cản không khí. Vật chạm đất mềm và dừng lại, nên động năng thành nhiệt.'));
    Object.assign(window.IMAT_PHYSLAB, { mech: { toggle: run.toggle, setView(v) { if (v === st.view) return; KIT.state.selectedPart = v === 'inc' ? 'block' : 'ball'; go(v === 'inc' ? 0 : 3); }, set(k, v) { st[k] = Number(v); restart(); frame(0); run.kick(); }, again() { restart(); wake(run); }, get state() { return st; } } }); Object.assign(window.IMAT_PHYSLAB.model, { incline, flight });

    DATA.register({
      id: 'physlab_mech', subject: 'physlab', code: 'Lab 3', shortTitle: 'Cơ học', title: 'Cơ học: Mặt phẳng nghiêng & Ném xiên (Mechanics)', subtitle: 'Đổi góc, khối lượng, ma sát, tốc độ và xem lực cùng năng lượng thay đổi ngay', accentColor: '#0EA5E9', defaultPart: 'block',
      legend: [{ color: '#EF4444', label: 'P' }, { color: GREEN, label: 'N' }, { color: VIO, label: 'f ma sát / vy' }, { color: HOT, label: 'Pₓ' }, { color: '#FB7185', label: 'Py' }],
      parts: {
        block: P('inc', 262, 194, '#D9A441', 'Vật nặng', 'block', 'Ba lực tác dụng: trọng lực, phản lực pháp tuyến, ma sát. Pₓ và P_y chỉ là hai thành phần của P, không phải lực thêm vào.', 'm = 0,5–10 kg'),
        weight: P('inc', 266, 328, '#EF4444', 'Trọng lực P', 'weight', 'Luôn hướng thẳng đứng xuống dưới, không vuông góc với dốc.', 'P = mg'),
        normal: P('inc', 219, 132, GREEN, 'Phản lực pháp tuyến N', 'normal force', 'Vuông góc với mặt dốc. Dốc càng đứng, N càng nhỏ.', 'N = mg cos θ'),
        friction: P('inc', 310, 200, VIO, 'Lực ma sát', 'friction', 'Song song với dốc, ngược chiều trượt. Khi vật đứng yên, ma sát nghỉ tự điều chỉnh bằng Pₓ.', 'f ≤ μN'),
        px: P('inc', 210, 254, HOT, 'Thành phần Pₓ', 'component along the slope', 'Kéo vật trượt xuống dốc.', 'Pₓ = mg sin θ'),
        py: P('inc', 318, 306, '#FB7185', 'Thành phần P_y', 'component into the slope', 'Ép vật vào mặt dốc, cân bằng với N.', 'P_y = mg cos θ'),
        angle: P('inc', 158, 336, '#FACC15', 'Góc nghiêng θ', 'slope angle', 'Góc giữa mặt dốc và phương ngang. Cũng là góc giữa P và P_y.', 'Bắt đầu trượt khi tan θ > μ'),
        slope: P('inc', 330, 330, '#94A3B8', 'Mặt phẳng nghiêng', 'inclined plane', 'Vạch nhám dày hơn khi μ lớn hơn.', 'Dài 5 m'),
        energy: P('inc', 330, 474, '#0EA5E9', 'Biểu đồ năng lượng', 'energy bars', 'Tổng ba thanh luôn bằng năng lượng ban đầu.', 'E = Eₖ + Eₚ + Q'),
        ball: P('fly', 151, 286, '#D9A441', 'Vật ném', 'projectile', 'Sau khi rời nòng, không còn lực đẩy nào. Vật bay tiếp do quán tính.', 'a = g, hướng xuống'),
        vx: P('fly', 190, 288, '#0EA5E9', 'Vận tốc ngang vₓ', 'horizontal velocity', 'Không đổi suốt chuyến bay vì không có lực ngang.', 'vₓ = v₀ cos θ'),
        vy: P('fly', 151, 246, VIO, 'Vận tốc đứng v_y', 'vertical velocity', 'Giảm đều 10 m/s mỗi giây, bằng 0 ở đỉnh, rồi đổi dấu.', 'v_y = v₀ sin θ − gt'),
        gravity: P('fly', 151, 318, '#EF4444', 'Trọng lực khi bay', 'gravity in flight', 'Lực duy nhất khi bỏ qua sức cản không khí.', 'P = mg'),
        apex: P('fly', 222, 270, '#FACC15', 'Đỉnh quỹ đạo', 'apex', 'v_y = 0 nhưng vₓ vẫn còn, nên động năng ở đây khác 0.', 'H = v₀² sin²θ / 2g'),
        path: P('fly', 330, 306, '#94A3B8', 'Quỹ đạo parabol', 'parabolic path', 'Ngang đều, đứng biến đổi đều, ghép lại thành parabol.', 'R = v₀² sin 2θ / g'),
        launcher: P('fly', 70, 346, '#64748B', 'Ống phóng', 'launcher', 'Đặt góc ném và tốc độ ban đầu.', 'v₀ = 10–25 m/s')
      },
      quizPins: ['block', 'weight', 'normal', 'friction', 'px', 'py', 'angle', 'ball', 'vx', 'vy', 'gravity', 'apex', 'launcher'],
      steps: [
        S('Phân tích P (Components)', 'Phân tích trọng lực trên dốc (Resolving the weight)', 'Pₓ = mg sin θ · P_y = mg cos θ', `Chọn trục x dọc theo dốc, trục y vuông góc với dốc. Trọng lực tách thành <b>Pₓ</b> kéo vật xuống và <b>P_y</b> ép vật vào mặt dốc. Không ma sát thì a = g sin θ, không phụ thuộc khối lượng.${en('tilt the axes with the slope: mg sin θ pulls the block down, mg cos θ presses it into the surface.')}`, [['θ = 30°', 'sin θ = 0,5'], ['a (μ = 0)', '5 m/s²'], ['Đổi m', 'a không đổi'], ['v ở chân dốc', '7,07 m/s']], 'Đường lên cho xe lăn được làm thoải: sin θ nhỏ nên lực đẩy cần thiết nhỏ.', `Nhầm sin với cos. Thử nhanh: dốc nằm ngang θ = 0 thì Pₓ phải bằng 0, và <b>sin 0 = 0</b>, nên Pₓ đi với sin.${en('sanity check at θ = 0: the along-slope part must vanish, so it goes with sine.')}`),
        S('N và ma sát (Normal & friction)', 'Phản lực và ma sát nghỉ (Normal force & static friction)', 'N = mg cos θ', `Theo phương vuông góc với dốc vật không chuyển động, nên <b>N = mg cos θ</b>. Ở góc 20° với μ = 0,5, ma sát nghỉ cân bằng Pₓ và vật đứng yên. Tăng góc: khi <b>tan θ &gt; μ</b> vật bắt đầu trượt.${en('the block stays at rest while tan θ ≤ μ; static friction only matches what is needed.')}`, [['P (2 kg)', '20 N'], ['N ở 20°', '18,8 N'], ['f nghỉ', '6,8 N (= Pₓ)'], ['Góc bắt đầu trượt', '≈ 27°']], 'Cát đổ đống luôn dừng ở một góc nhất định, gọi là góc nghỉ, với tan θ ≈ μ.', `Trên dốc <b>N ≠ mg</b>. N = mg chỉ đúng trên mặt ngang khi không có lực đứng nào khác. Và ma sát nghỉ <b>không</b> luôn bằng μN; μN chỉ là giá trị lớn nhất.${en('on a slope N = mg cos θ, not mg; μN is the maximum of static friction, not its value.')}`),
        S('Trượt & năng lượng (Energy)', 'Trượt có ma sát: năng lượng đi đâu? (Energy balance)', 'Eₚ → Eₖ + nhiệt', `Vật trượt xuống, <b>thế năng</b> giảm. Một phần thành <b>động năng</b>, phần còn lại thành <b>nhiệt</b> do công của ma sát f·s. Nhìn ba thanh: tổng không đổi.${en('potential energy turns into kinetic energy plus heat; the three bars always add up to the starting energy.')}`, [['θ = 37°, μ = 0,25', 'a ≈ 4,0 m/s²'], ['Eₚ ban đầu (2 kg)', '60 J'], ['Nhiệt do ma sát', '20 J'], ['Eₖ ở chân dốc', '40 J']], 'Phanh ô tô nóng lên khi xuống đèo dài: thế năng của xe biến thành nhiệt.', `Có ma sát thì <b>không</b> dùng được mgh = ½mv². Phải trừ công ma sát: mgh − f·s = ½mv².${en('with friction, mechanical energy is not conserved; subtract the work done against friction.')}`),
        S('Ném xiên (Projectile)', 'Ném xiên: hai chuyển động độc lập (Projectile motion)', 'vₓ không đổi · v_y đổi đều', `Phương ngang không có lực nên <b>vₓ giữ nguyên</b>. Phương đứng chỉ có trọng lực nên v_y giảm đều 10 m/s mỗi giây. Hai góc cộng lại bằng 90° cho cùng tầm xa; xa nhất khi θ = 45°.${en('horizontal velocity is constant, vertical velocity changes at g; complementary angles give equal range.')}`, [['v₀ = 20 m/s, 45°', 'R = 40 m'], ['H', '10 m'], ['T', '2,83 s'], ['Đổi m', 'quỹ đạo không đổi']], 'Vận động viên đẩy tạ chọn góc dưới 45° vì điểm ném cao hơn mặt đất.', `Khi đang bay <b>không có "lực đẩy về phía trước"</b>. Lực duy nhất là trọng lực, kể cả khi vật đang đi lên.${en('there is no forward force in flight; gravity is the only force, even on the way up.')}`),
        S('Năng lượng khi bay', 'Năng lượng của vật ném (Energy in flight)', 'Eₖ + Eₚ = const', `Đi lên: động năng thành thế năng. Đi xuống: ngược lại. Bỏ qua sức cản không khí thì cơ năng <b>không đổi</b> cho đến khi chạm đất, lúc đó động năng thành nhiệt.${en('kinetic and potential energy trade places; their sum stays constant until landing.')}`, [['v₀ = 22 m/s, 60°', 'H = 18,15 m'], ['Eₖ ở đỉnh', '25% ban đầu (cos² 60°)'], ['Eₚ ở đỉnh', '75% ban đầu'], ['Tốc độ khi chạm đất', '= v₀']], 'Bóng rổ ném cầu vồng cao: phần lớn động năng tạm cất dưới dạng thế năng ở đỉnh.', `Ở đỉnh quỹ đạo, <b>v ≠ 0</b>: chỉ v_y = 0, còn vₓ vẫn nguyên. Gia tốc ở đỉnh cũng không bằng 0, vẫn là g.${en('at the apex only the vertical velocity is zero; speed is v₀ cos θ and acceleration is still g.')}`)
      ],
      stage, controls,
      styles: CSS + `
      .pl-ground { stroke:var(--text-primary); stroke-width:2.4; } .pl-soil { fill:var(--border-color); } .pl-rough { stroke:var(--pl-ink); stroke-width:1.8; fill:none; pointer-events:none; } .pl-arc { fill:none; stroke:#EAB308; stroke-width:4; } .pl-b1,.pl-b2,.pl-b3 { stroke:#3B2A08; stroke-width:1.8; } .pl-b1 { fill:#D9A441; } .pl-b2 { fill:#F2CB74; } .pl-b3 { fill:#A97824; } .pl-grain { stroke:#8A5F17; stroke-width:1.4; fill:none; }
      .pl-track { fill:var(--bg-subtle,var(--bg-card)); stroke:var(--text-primary); stroke-width:1.6; } .pl-stage [data-e] { pointer-events:none; } .pl-alt { fill:none; stroke:var(--text-secondary); stroke-width:1.8; stroke-dasharray:3 6; opacity:.8; } .pl-tr { fill:none; stroke:var(--text-secondary); stroke-width:1.6; } .pl-done { fill:none; stroke:#0EA5E9; stroke-width:4; stroke-linecap:round; pointer-events:none; } .pl-ball { fill:#D9A441; stroke:#3B2A08; stroke-width:2; } .pl-apl { stroke:var(--text-secondary); stroke-width:1.4; stroke-dasharray:4 4; }`
    });
  })();
})();
