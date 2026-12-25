// =============================================================================
// IMAT ARENA — Lý · Phòng Lab
//   1. Bộ công cụ SVG dùng chung (AnatLive.lab) cho math-lab.js
//   2. Khung module cho 4 phòng; giao diện và cảnh 3D ở src/phys-lab/ (Vite đóng gói,
//      three.js chỉ tải khi mở khung 3D)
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
  .pl-num { font:700 15px 'JetBrains Mono',monospace; fill:var(--text-primary); paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:4px; stroke-linejoin:round; }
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

  [['gas', 'Lab 1', 'Nhiệt động lực học', 'Nhiệt động lực học 3D: Pít-tông, P–V & Carnot (Thermodynamics)', 'Pít-tông 3D, đồ thị P–V, phân bố tốc độ, chu trình và hiệu suất Carnot'],
    ['em', 'Lab 2', 'Điện & Cảm ứng từ', 'Mạch DC, Định luật Lenz & Lực Lorentz (Circuits & Electromagnetism)', 'Mạch nối tiếp/song song/hỗn hợp, thả nam châm qua ống dây, F = qv × B'],
    ['fluid', 'Lab 3', 'Chất lưu', 'Archimedes & Ống Venturi 3D (Fluid Mechanics)', 'Vật nổi, chìm, lơ lửng; phương trình liên tục và Bernoulli'],
    ['mech', 'Lab 4', 'Cơ học', 'Mặt phẳng nghiêng & Ném xiên 3D (Mechanics)', 'Vectơ lực, ma sát, biểu đồ năng lượng, góc phụ cùng tầm xa']
  ].forEach(([key, code, shortTitle, title, subtitle]) => DATA.register({
    id: `physlab_${key}`, subject: 'physlab', code, shortTitle, title, subtitle, accentColor: '#0EA5E9', defaultPart: 'main', legend: [],
    parts: { main: { vi: title, en: '', role: '', metrics: '', pin: null } }, quizPins: ['main'], steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }], stage: () => '',
    workspace() { Promise.resolve().then(() => mount(key, 60)); return `<div id="physlab-${key}" style="min-height:420px">Đang tải phòng thí nghiệm…</div>`; }
  }));
  // script module nạp sau file này nên chờ một chút nếu chưa sẵn sàng
  function mount(key, tries) {
    const slot = document.getElementById(`physlab-${key}`); if (!slot) return;
    if (window.IMAT_PHYSLAB_APP) { window.IMAT_PHYSLAB_APP.mount(key); return; }
    if (tries > 0) setTimeout(() => mount(key, tries - 1), 150); else slot.textContent = 'Không tải được phòng này. Kiểm tra mạng rồi tải lại trang.';
  }
  window.IMAT_PHYSLAB = true;
})();
