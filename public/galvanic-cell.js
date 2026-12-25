// =============================================================================
// IMAT ARENA — Hóa · Phòng Thí Nghiệm
//   1. Khung module "Trộn chất A + B" (giao diện do src/chem-lab/main.js gắn vào)
//   2. Mô hình thiết bị: PIN GALVANI Zn–Cu (electron, cầu muối, anode mòn, cathode bồi, vôn kế)
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) return;
  DATA.register({
    id: 'chemlab_mix', subject: 'chemlab', code: 'Lab 1', shortTitle: 'Trộn chất A + B', title: 'Trộn chất A + B (Reaction Sandbox)', subtitle: 'Chọn hai chất, đặt điều kiện, rồi xem hiện tượng, phương trình và cấu trúc phân tử', accentColor: '#0EA5E9', defaultPart: 'beaker', legend: [],
    parts: { beaker: { vi: 'Cốc phản ứng', en: 'beaker', role: '', metrics: '', pin: null } }, quizPins: ['beaker'], steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }], stage: () => '',
    workspace() { Promise.resolve().then(() => { if (window.IMAT_CHEMLAB) window.IMAT_CHEMLAB.mount(); }); return '<div id="chemlab-mount" style="min-height:420px">Đang tải phòng thí nghiệm…</div>'; }
  });

  // Cấu tạo nguyên tử và Bảng tuần hoàn: giao diện ở src/atom-lab/ (Vite đóng gói, three.js chỉ tải khi mở tab)
  [['chemlab_atom', 'atom', 'Lab 3', 'Nguyên tử & Obitan 3D', 'Cấu tạo nguyên tử, Ion & Obitan 3D (Atoms, Ions & Orbitals)', 'Z = 1–36, ion, đồng vị, cấu hình electron, ô obitan, 4 số lượng tử và IE liên tiếp'],
    ['chemlab_periodic', 'periodic', 'Lab 4', 'Bảng tuần hoàn & Xu hướng', 'Bảng tuần hoàn, Nhóm IA–VIIIA & Xu hướng (Periodic Trends)', 'Khối s p d f, nhóm, màu ngọn lửa, oxit chu kì 3, bản đồ nhiệt, ion đẳng electron và Quick Challenge']
  ].forEach(([id, mode, code, shortTitle, title, subtitle]) => DATA.register({
    id, subject: 'chemlab', code, shortTitle, title, subtitle, accentColor: '#0EA5E9', defaultPart: 'main', legend: [],
    parts: { main: { vi: title, en: '', role: '', metrics: '', pin: null } }, quizPins: ['main'], steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }], stage: () => '',
    workspace() { Promise.resolve().then(() => { if (window.IMAT_ATOMLAB) window.IMAT_ATOMLAB.mount(mode); }); return `<div id="atomlab-${mode}" style="min-height:420px">Đang tải phòng thí nghiệm…</div>`; }
  }));

  const { clamp, n1, mix, track, num, part, blend, smooth } = A, API = 'IMAT_GALVANIC', V = 0.1, F = 96485;
  const ZN = '#9AA5B4', CU = '#B8622F', E = '#FACC15', KP = '#A855F7', NO = '#22C55E';
  // Mô hình: 100 mL mỗi cốc; x là số mol/L Cu²⁺ đã bị khử
  const st = { zn: 1, cu: 1, x: 0, t: 0, on: true, step: -1, el: null };
  const zn = () => st.zn + st.x, cu = () => Math.max(1e-4, st.cu - st.x), frac = () => clamp(st.x / st.cu, 0, 1), empty = () => st.x >= st.cu * 0.985;
  const emf = () => 1.10 - 0.02958 * Math.log10(zn() / cu()), flowing = () => st.on && !empty();

  const wire = track([[150, 214], [150, 190], [156, 172], [176, 168], [250, 168], [300, 168], [350, 168], [424, 168], [444, 172], [450, 190], [450, 214]]);
  const bridge = track([[214, 432], [214, 340], [216, 282], [236, 256], [300, 250], [364, 256], [384, 282], [386, 340], [386, 432]]);
  const W1 = 'M150 214V182Q150 168 164 168H236', W2 = 'M364 168H436Q450 168 450 182V214', BR = 'M214 440V290Q214 250 254 250H346Q386 250 386 290V440';
  const cup = (x0, x1) => `M${x0 - 6} 298Q${x0} 300 ${x0} 310V538Q${x0} 562 ${x0 + 24} 562H${x1 - 24}Q${x1} 562 ${x1} 538V310Q${x1} 300 ${x1 + 6} 298`, sol = (x0, x1) => `M${x0 + 2} 352V538Q${x0 + 2} 560 ${x0 + 24} 560H${x1 - 24}Q${x1 - 2} 560 ${x1 - 2} 538V352Z`;
  const ZI = [[86, 378], [112, 412], [86, 446], [112, 480], [86, 514], [250, 402], [214, 488], [246, 514]], SI = [[115, 378], [86, 412], [251, 440], [184, 520]]; // chỗ đứng, không chồng nhau
  const R = A.rng(19), SEED = Array.from({ length: 60 }, () => [R(), R(), R()]);
  const ion = (t, c, r) => `<g class="gc-ion"><circle r="${r || 11}" fill="${c}"/><text y="3.4">${t}</text></g>`;
  const slot = (x) => ((x % 1) + 1) % 1, fade = (u) => clamp(Math.min(u / 0.12, (1 - u) / 0.12), 0, 1);
  const LABEL = [
    ['s', 100, 'Electron flow (Zn → Cu)', 'Electron đi từ Zn sang Cu', [190, 168]], ['s', 236, 'Zinc anode (−)', 'Anode kẽm: bị oxi hóa', [140, 262]], ['s', 400, 'ZnSO₄ solution', 'Dung dịch ZnSO₄', [92, 420]], ['s', 512, 'Corroded surface', 'Bề mặt Zn bị ăn mòn', [168, 470]],
    ['e', 60, 'Voltmeter', 'Vôn kế', [338, 62]], ['e', 150, 'Lamp (load)', 'Bóng đèn', [318, 162]], ['e', 236, 'Copper cathode (+)', 'Cathode đồng: xảy ra sự khử', [460, 262]], ['e', 320, 'Salt bridge (KNO₃)', 'Cầu muối KNO₃', [386, 300]], ['e', 420, 'CuSO₄ solution', 'Dung dịch CuSO₄', [516, 420]], ['e', 512, 'Copper plating', 'Đồng bám thêm', [468, 484]]
  ];
  const run = A.loop({ id: 'galvanic', api: API, selector: '.gc-stage', bind, frame });

  function stage(ctx) {
    if (ctx.stepIdx !== st.step) { st.step = ctx.stepIdx; st.on = st.step !== 0; if (st.step === 0) st.x = 0; else if (run.calm() && st.step < 4) st.x = Math.max(st.x, st.cu * 0.3); if (st.step === 4) st.x = 0; }
    const quiz = ctx.isQuiz, tight = A.tight(); Promise.resolve().then(run.attach);
    const plug = (x) => `<path class="gc-plug" d="M${x - 10} 430h20v14h-20z"/>`;
    return `<svg viewBox="${tight ? '34 0 532 590' : '-160 0 920 590'}" class="anat-svg-canvas al-stage gc-stage w-full h-auto select-none" role="group" aria-label="Pin Galvani Zn–Cu: hai cốc dung dịch nối bằng cầu muối, dây dẫn, bóng đèn và vôn kế">
      <path class="gc-bench" d="M44 564H556V574H44Z"/>
      ${part('voltmeter', `<path class="gc-thin" d="M176 168V70Q176 62 184 62H248M424 168V70Q424 62 416 62H352"/><circle cx="300" cy="62" r="52" class="gc-meter hl"/><path class="gc-scale" d="M262 56A42 42 0 0 1 338 56"/>${[0, 0.5, 1, 1.5].map((v) => { const a = ((-150 + v * 80) * Math.PI) / 180; return `<path class="gc-tick" d="M${n1(300 + 36 * Math.cos(a))} ${n1(74 + 36 * Math.sin(a))}L${n1(300 + 43 * Math.cos(a))} ${n1(74 + 43 * Math.sin(a))}"/>`; }).join('')}<path data-needle class="gc-needle" d="M300 74V40"/><circle cx="300" cy="74" r="4" class="gc-hub"/><text x="300" y="98" data-v class="gc-volt"></text>`)}
      ${part('wire', `<path class="al-hit" stroke-width="22" d="${W1}${W2}"/><path class="gc-wire hl" d="${W1}${W2}"/>`)}
      ${part('lamp', '<path class="gc-wire" d="M236 168H274M326 168H364"/><circle data-glow cx="300" cy="160" r="38" class="gc-glow"/><path class="gc-bulb hl" d="M284 184C284 174 272 170 272 154A28 28 0 0 1 328 154C328 170 316 174 316 184Z"/><path data-fil class="gc-fil" d="M290 182L292 158L297 166L303 154L308 166L310 182"/><path class="gc-cap" d="M284 184H316V196H284Z"/>')}
      <g class="gc-sw" role="button" tabindex="0" aria-label="Đóng hoặc mở mạch" onclick="${API}.toggleSwitch()" onkeydown="if(event.key==='Enter')${API}.toggleSwitch()"><rect x="206" y="138" width="54" height="50" class="al-hitf"/><path class="gc-gap" d="M214 168H252"/><path data-sw class="gc-blade" d="M212 168H254"/><circle cx="212" cy="168" r="5" class="gc-hub"/><circle cx="254" cy="168" r="5" class="gc-hub"/></g>
      ${part('znso4', `<path class="gc-zns hlf" d="${sol(66, 268)}"/>`)}
      ${part('cuso4', `<path data-blue class="gc-cus hlf" d="${sol(332, 534)}"/>`)}
      ${part('bridge', `<path class="al-hit" stroke-width="36" d="${BR}"/><path class="gc-brl hl" d="${BR}"/><path class="gc-br" d="${BR}"/>${plug(214)}${plug(386)}`)}
      ${part('anode', '<path data-zn class="gc-zn hl" d="M136 214H164V530H136Z"/><path class="gc-clip" d="M138 206H162V222H138Z"/>')}
      ${part('cathode', '<path class="gc-cu hl" d="M436 214H464V530H436Z"/><path data-plate class="gc-plate"/><path class="gc-clip" d="M438 206H462V222H438Z"/>')}
      <g data-zi pointer-events="none">${ion('Zn²⁺', '#64748B', 12).repeat(12)}</g><g data-ci pointer-events="none">${ion('Cu²⁺', '#1D4ED8', 12).repeat(12)}</g><g data-si pointer-events="none">${ion('SO₄²⁻', '#B45309', 13).repeat(8)}</g>
      <g data-k pointer-events="none">${ion('K⁺', KP, 9.5).repeat(5)}</g><g data-n pointer-events="none">${ion('NO₃⁻', NO, 11).repeat(5)}</g>
      <g data-e pointer-events="none">${`<g class="gc-e"><circle r="7.5"/><path d="M-3.6 0H3.6"/></g>`.repeat(12)}</g>
      <path class="gc-glass" d="${cup(64, 270)}"/><path class="gc-glass" d="${cup(330, 536)}"/>
      <g class="gc-sign" pointer-events="none"><text x="120" y="240">−</text><text x="482" y="240">+</text></g>
      ${quiz ? '' : '<g class="gc-half" pointer-events="none"><text x="167" y="585">Zn → Zn²⁺ + 2e⁻</text><text x="433" y="585">Cu²⁺ + 2e⁻ → Cu</text></g>'}
      ${tight ? '' : A.labels(LABEL.map(([s, y, en, vi, to]) => [s === 's' ? -152 : 752, y, s === 's' ? 'start' : 'end', en, vi, to]))}${KIT.quizPins(ctx.module)}</svg>
    ${quiz ? '' : `<div class="al-hud">${[['emf', 'Voltmeter · Vôn kế'], ['flow', 'Circuit · Mạch ngoài'], ['czn', '[Zn²⁺]'], ['ccu', '[Cu²⁺]'], ['mzn', 'Zn anode · Khối lượng'], ['mcu', 'Cu cathode · Khối lượng']].map(([k, n]) => `<div><small>${n}</small><b data-al-out="${k}"></b></div>`).join('')}</div>
    <div class="al-panel"><div class="al-row">${run.button()}<button type="button" class="al-btn" data-gc-sw aria-pressed="${st.on}" onclick="${API}.toggleSwitch()">Công tắc</button><button type="button" class="al-btn" onclick="${API}.reset()">Pin mới (1 M)</button></div>
    <div class="al-sliders">${[['zn', '[Zn²⁺] ban đầu'], ['cu', '[Cu²⁺] ban đầu']].map(([k, n]) => A.slider({ id: `gc-${k}`, out: `s${k}`, label: n, min: -30, max: 3, value: Math.round(Math.log10(st[k]) * 10), on: `${API}.setConc('${k}',this.value)`, lo: '0,001 M', hi: '2 M' })).join('')}</div></div>`}`;
  }
  function bind(root, host, set) {
    const q = (s) => root.querySelector(s), kids = (s) => Array.from(q(s).children);
    st.el = { set, needle: q('[data-needle]'), v: q('[data-v]'), glow: q('[data-glow]'), fil: q('[data-fil]'), sw: q('[data-sw]'), blue: q('[data-blue]'), zn: q('[data-zn]'), plate: q('[data-plate]'), zi: kids('[data-zi]'), ci: kids('[data-ci]'), si: kids('[data-si]'), k: kids('[data-k]'), n: kids('[data-n]'), e: kids('[data-e]'), chart: host.querySelector('.gc-chart') };
  }
  const move = (el, x, y, o) => { el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`); el.style.opacity = o.toFixed(2); };
  function frame(dt) {
    const e = st.el; if (!e) return false; const go = flowing(); st.t += dt; if (go && dt) st.x = Math.min(st.cu * 0.985, st.x + dt * st.cu * 0.022);
    const t = st.t, f = frac(), eat = clamp(st.x / 1.2, 0, 1), v = emf();
    // Anode: phần ngâm mòn dần, bề mặt rỗ; cathode: lớp đồng dày lên
    const L = [], Q = []; for (let i = 0; i <= 14; i++) { const y = 352 + i * 12.7, pit = eat * (5 + 5 * Math.abs(Math.sin(i * 2.4))); L.push([136 + pit * 0.75, y]); Q.push([164 - pit, y]); }
    e.zn.setAttribute('d', `M136 214H164V346L${Q.map((p) => p.map(n1).join(' ')).join('L')}L${L.reverse().map((p) => p.map(n1).join(' ')).join('L')}L136 346Z`);
    const g = eat * 12, P = []; for (let i = 0; i <= 14; i++) P.push([464 + g * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.9))), 354 + i * 12.6]); const M = P.map((p, i) => [900 - p[0] + (i % 2) * eat * 2, p[1]]);
    e.plate.setAttribute('d', eat > 0.01 ? `M464 352L${P.map((p) => p.map(n1).join(' ')).join('L')}L464 ${532 + g * 0.5}H436L${M.reverse().map((p) => p.map(n1).join(' ')).join('L')}L436 352Z` : 'M0 0');
    const c = cu(); e.blue.style.fill = blend('#D7ECF7', '#2F8FE0', clamp((Math.log10(c) + 3) / 3.3, 0, 1)); e.blue.style.fillOpacity = (0.35 + 0.45 * clamp((Math.log10(c) + 3) / 3.3, 0, 1)).toFixed(2);
    // Vôn kế đo suất điện động: có số ngay cả khi mạch đèn hở
    e.needle.setAttribute('transform', `rotate(${n1(-60 + v * 80)} 300 74)`); const vt = `${num(v, 2)} V`; if (e.v.textContent !== vt) e.v.textContent = vt;
    e.glow.style.opacity = go ? 0.5 + 0.08 * Math.sin(t * 5) : 0; e.fil.style.stroke = go ? '#F59E0B' : '#64748B'; e.sw.setAttribute('d', st.on ? 'M212 168H254' : 'M212 168L246 144');
    e.e.forEach((el, i) => { const p = wire.at(slot(i / 12 + t * 0.09)); const u = slot(i / 12 + t * 0.09), lamp = p[0] > 270 && p[0] < 330; move(el, p[0], p[1], go ? fade(u) * (lamp ? 0.25 : 1) : i % 3 ? 0 : p[0] < 212 ? 0.9 : 0); });
    // Zn²⁺ rời anode đi vào dung dịch
    const many = (m) => clamp(Math.round(2 + (Math.log10(m) + 3) * 2.7), 1, 11);
    e.zi.forEach((el, i) => { const s = SEED[i]; if (i < 4) { const u = slot(i / 4 + t * 0.13), y = 390 + s[1] * 130; move(el, 166 + u * 34 + (s[0] < 0.5 ? -u * 104 - 28 : 0), y + Math.sin(t + i) * 4 - u * 18, go ? fade(u) : 0); } else { const p = ZI[i - 4]; move(el, p[0], p[1] + Math.sin(t * 0.8 + i) * 3, i - 4 < many(zn()) - 2 ? 1 : 0); } });
    e.ci.forEach((el, i) => { const s = SEED[i + 14]; if (i < 4) { const u = slot(i / 4 + t * 0.13), y = 390 + s[1] * 130, a = s[0] < 0.5 ? [360, y - 16] : [512, y - 16], p = mix(a, [s[0] < 0.5 ? 428 : 474, y], u); move(el, p[0], p[1], go ? fade(u) : 0); } else { const p = ZI[i - 4]; move(el, 600 - p[0], p[1] + Math.cos(t * 0.8 + i) * 3, i - 4 < many(c) - 2 ? 1 : 0); } });
    e.si.forEach((el, i) => { const p = SI[i % 4]; move(el, i < 4 ? p[0] : 600 - p[0], p[1] + Math.sin(t * 0.6 + i * 2) * 3, 1); });
    // Cầu muối: K⁺ sang cathode, NO₃⁻ sang anode
    e.k.forEach((el, i) => { const u = slot(i / 5 + (go ? t * 0.075 : 0)), p = bridge.at(0.5 + u * 0.56 > 1 ? 1 : 0.5 + u * 0.5), out = u > 0.9 ? (u - 0.9) * 260 : 0; move(el, p[0] + 5 * (u < 0.3 ? 0 : 1) + out * 0.4, p[1] - 5 * (1 - clamp(u * 2, 0, 1)) + out, fade(u)); });
    e.n.forEach((el, i) => { const u = slot(i / 5 + 0.1 + (go ? t * 0.075 : 0)), p = bridge.at(0.5 - u * 0.5), out = u > 0.9 ? (u - 0.9) * 260 : 0; move(el, p[0] - 4 * (u < 0.3 ? 0 : 1) - out * 0.4, p[1] + 5 * (1 - clamp(u * 2, 0, 1)) + out, fade(u)); });
    const s = e.set, sci = (m) => (m >= 0.0995 ? `${num(m, 2)} M` : `${num(m, 4)} M`), n = st.x * V;
    s('emf', `${num(v, 2)} V`); s('flow', !st.on ? 'Hở, đèn tắt' : empty() ? 'Pin cạn (hết Cu²⁺)' : 'Kín, đèn sáng'); s('czn', sci(zn())); s('ccu', sci(c)); s('mzn', `${n > 0.00004 ? '−' : ''}${num(n * 65.38, 2)} g`); s('mcu', `${n > 0.00004 ? '+' : ''}${num(n * 63.55, 2)} g`); s('szn', sci(st.zn)); s('scu', sci(st.cu)); s('q', num(zn() / c, zn() / c < 10 ? 2 : 0)); s('ch', `${num(2 * n * F)} C`); s('used', `${num(f * 100)}%`);
    if (e.chart) { const o = e.chart.querySelector('.al-dot'), lq = clamp(Math.log10(zn() / c), -4, 4); o.setAttribute('cx', n1(gx(lq))); o.setAttribute('cy', n1(gy(1.1 - 0.02958 * lq))); }
    return false;
  }
  const gx = (l) => 60 + ((l + 4) / 8) * 480, gy = (v) => 20 + ((1.24 - v) / 0.28) * 130;
  const chart = () => (KIT.isQuiz() ? '' : `<div class="al-chart-head"><b>Nernst: E = 1,10 − 0,0296 · log([Zn²⁺]/[Cu²⁺])</b></div><svg viewBox="0 0 560 190" class="gc-chart w-full h-auto" role="img" aria-label="Suất điện động giảm khi tỉ số [Zn²⁺]/[Cu²⁺] tăng">${[1, 1.1, 1.2].map((v) => `<line x1="60" x2="540" y1="${n1(gy(v))}" y2="${n1(gy(v))}" class="al-grid"/><text x="52" y="${n1(gy(v) + 4)}" text-anchor="end" class="al-axis">${num(v, 1)} V</text>`).join('')}${[-4, -2, 0, 2, 4].map((l) => `<text x="${n1(gx(l))}" y="168" text-anchor="middle" class="al-axis">${l < 0 ? '−' : ''}${Math.abs(l)}</text>`).join('')}<text x="300" y="185" text-anchor="middle" class="al-axis">log([Zn²⁺]/[Cu²⁺])</text><path class="al-curve" stroke="var(--accent)" d="M${gx(-4)} ${n1(gy(1.1 + 0.1183))}L${gx(4)} ${n1(gy(1.1 - 0.1183))}"/><circle r="7" class="al-dot" fill="${E}"/></svg>`);
  const controls = () => `<div class="anat-parts-card">${A.reads([['q', 'Reaction quotient Q', '[Zn²⁺]/[Cu²⁺]'], ['ch', 'Charge passed', 'Điện lượng đã chuyển'], ['used', 'Cu²⁺ consumed', 'Cu²⁺ đã phản ứng']])}<p class="al-note">E°(pin) = E°(cathode) − E°(anode) = (+0,34) − (−0,76) = <b>1,10 V</b> ở 25 °C, mọi nồng độ 1 M.</p><p class="al-note">Mỗi cốc tính 100 mL. Thời gian được tua nhanh, bỏ qua điện trở trong nên số đo không giảm khi đèn sáng.</p></div>`;

  const redraw = () => window.IMAT_ANATOMY_SIM && window.IMAT_ANATOMY_SIM.refresh();
  window[API] = {
    toggle: run.toggle,
    toggleSwitch() { st.on = !st.on; document.querySelectorAll('[data-gc-sw]').forEach((b) => b.setAttribute('aria-pressed', String(st.on))); frame(0); run.kick(); },
    setConc(k, v) { st[k] = 10 ** (Number(v) / 10); st.x = 0; frame(0); run.kick(); },
    reset() { st.zn = st.cu = 1; st.x = 0; redraw(); },
    model: { emf, set(z, c, x) { st.zn = z; st.cu = c; st.x = x || 0; frame(0); return emf(); }, get x() { return st.x; } }
  };
  const P = (x, y, dot, vi, en, role, metrics) => ({ vi, en, role, metrics, dot, pin: { x, y } });
  const S = (short, title, tag, mechanism, physiology, clinical, trap) => ({ short, title, tag, mechanism, physiology, clinical, trap });
  DATA.register({
    id: 'chemlab_galvanic', subject: 'chemlab', code: 'Lab 2', shortTitle: 'Mô hình thiết bị · Pin Zn–Cu', title: 'Pin Galvani Zn–Cu (Galvanic Cell)', subtitle: 'Hóa năng biến thành điện năng: Zn bị oxi hóa ở anode, Cu²⁺ bị khử ở cathode', accentColor: '#0EA5E9', defaultPart: 'anode',
    legend: [{ color: E, label: 'Electron' }, { color: '#64748B', label: 'Zn²⁺' }, { color: '#1D4ED8', label: 'Cu²⁺' }, { color: KP, label: 'K⁺' }, { color: NO, label: 'NO₃⁻' }, { color: '#B45309', label: 'SO₄²⁻' }],
    parts: {
      anode: P(150, 280, ZN, 'Anode kẽm (cực −)', 'zinc anode', 'Zn nhường electron: Zn → Zn²⁺ + 2e⁻. Lá kẽm mòn dần. ⚠️ Bẫy IMAT: trong pin, anode là cực ÂM; trong bình điện phân, anode là cực DƯƠNG. Ở cả hai, anode luôn là nơi oxi hóa.', 'E°(Zn²⁺/Zn) = −0,76 V'),
      cathode: P(450, 280, CU, 'Cathode đồng (cực +)', 'copper cathode', 'Cu²⁺ nhận electron ngay trên bề mặt: Cu²⁺ + 2e⁻ → Cu. Lá đồng dày lên.', 'E°(Cu²⁺/Cu) = +0,34 V'),
      znso4: P(96, 540, '#CBD5E1', 'Dung dịch ZnSO₄', 'zinc sulfate solution', 'Không màu. [Zn²⁺] tăng dần khi pin hoạt động.', '100 mL'),
      cuso4: P(508, 540, '#2F8FE0', 'Dung dịch CuSO₄', 'copper(II) sulfate solution', 'Màu xanh do Cu²⁺, nhạt dần vì Cu²⁺ bị khử.', '100 mL'),
      bridge: P(300, 250, NO, 'Cầu muối', 'salt bridge', 'Giữ hai dung dịch trung hòa điện: NO₃⁻ đi về phía anode, K⁺ đi về phía cathode. ⚠️ Bẫy IMAT: electron KHÔNG đi qua cầu muối, chỉ có ion.', 'KNO₃ trong thạch'),
      wire: P(400, 168, E, 'Dây dẫn ngoài', 'external wire', 'Electron đi từ Zn (−) sang Cu (+). Chiều dòng điện quy ước thì ngược lại.', 'Chỉ có electron, không có ion'),
      lamp: P(300, 152, '#F59E0B', 'Bóng đèn', 'lamp (load)', 'Tải tiêu thụ điện năng. Sáng khi mạch kín.', 'Nối tiếp với công tắc'),
      voltmeter: P(300, 40, '#0EA5E9', 'Vôn kế', 'voltmeter', 'Đo suất điện động giữa hai điện cực, mắc song song. Mạch đèn hở vẫn có số đo.', 'E°(pin) = 1,10 V')
    },
    quizPins: ['anode', 'cathode', 'znso4', 'cuso4', 'bridge', 'wire', 'lamp', 'voltmeter'],
    steps: [
      S('Cấu tạo', 'Bước 1: Hai nửa pin (Half-cells)', 'Mạch hở · E = 1,10 V', 'Mỗi nửa pin là một kim loại nhúng trong dung dịch muối của nó. Zn dễ nhường electron hơn Cu, nên giữa hai điện cực có hiệu điện thế dù <b>mạch đèn đang hở</b>.', [['E°(Zn²⁺/Zn)', '−0,76 V'], ['E°(Cu²⁺/Cu)', '+0,34 V'], ['E°(pin)', '+1,10 V'], ['Kí hiệu pin', 'Zn | Zn²⁺ || Cu²⁺ | Cu']], 'Pin Daniell (1836) từng cấp điện cho các máy điện báo đầu tiên.', 'Bẫy: tính E°(pin) = E°(cathode) − E°(anode). Không nhân E° với hệ số cân bằng.'),
      S('Anode mòn', 'Bước 2: Oxi hóa ở anode (Oxidation)', 'Zn → Zn²⁺ + 2e⁻', 'Đóng mạch, nguyên tử Zn để lại 2 electron trên lá kim loại và đi vào dung dịch dưới dạng <b>Zn²⁺</b>. Lá kẽm mòn, [Zn²⁺] tăng.', [['Quá trình', 'oxi hóa'], ['Dấu điện cực', 'âm (−)'], ['Khối lượng Zn', 'giảm 65,4 g mỗi mol'], ['Electron', 'rời khỏi điện cực']], 'Tàu biển gắn khối kẽm vào vỏ thép: kẽm mòn thay cho sắt (bảo vệ cathode).', 'Bẫy: "An Ox, Red Cat": Anode Oxidation, Reduction Cathode, đúng cho cả pin lẫn điện phân.'),
      S('Cathode bồi', 'Bước 3: Khử ở cathode (Reduction)', 'Cu²⁺ + 2e⁻ → Cu', 'Electron chạy qua dây tới lá đồng. <b>Cu²⁺</b> trong dung dịch nhận electron và bám thành Cu. Màu xanh nhạt dần.', [['Quá trình', 'khử'], ['Dấu điện cực', 'dương (+)'], ['Khối lượng Cu', 'tăng 63,5 g mỗi mol'], ['Màu dung dịch', 'nhạt dần']], 'Mạ đồng và tinh luyện đồng dùng cùng nửa phản ứng này, nhưng nhờ nguồn điện ngoài.', 'Bẫy: 1 mol Cu cần 2 mol electron, tức 2 × 96 485 C.'),
      S('Cầu muối', 'Bước 4: Cầu muối giữ trung hòa điện (Salt bridge)', 'NO₃⁻ → anode · K⁺ → cathode', 'Bên anode thừa điện dương vì có thêm Zn²⁺, bên cathode thiếu điện dương vì mất Cu²⁺. <b>Anion NO₃⁻</b> đi về anode, <b>cation K⁺</b> đi về cathode để bù. Bỏ cầu muối thì dòng điện tắt gần như ngay.', [['Anion', 'về phía anode'], ['Cation', 'về phía cathode'], ['Mạch ngoài', 'electron'], ['Mạch trong', 'ion']], 'Dùng KNO₃ vì ion của nó không tạo kết tủa với chất trong hai cốc. Với Ag⁺ thì không được dùng KCl.', 'Bẫy: electron không bao giờ bơi trong dung dịch hay đi qua cầu muối.'),
      S('Nernst', 'Bước 5: Nồng độ và điện áp (Nernst equation)', 'E = 1,10 − 0,0296 log Q', 'Khi pin chạy, [Zn²⁺] tăng và [Cu²⁺] giảm nên <b>E giảm chậm</b>. Kéo hai thanh nồng độ để thấy: tăng [Cu²⁺] làm E tăng, tăng [Zn²⁺] làm E giảm.', [['n', '2 electron'], ['Q', '[Zn²⁺]/[Cu²⁺]'], ['Mỗi lần Q ×10', 'E giảm 0,03 V'], ['Cân bằng', 'E = 0, pin chết']], 'Điện thế màng tế bào cũng tính bằng phương trình Nernst, dùng cho K⁺ và Na⁺.', 'Bẫy: chất RẮN không có mặt trong Q, nên lá kim loại to hơn không làm tăng điện áp, chỉ dùng được lâu hơn.')
    ],
    stage, chart, controls,
    styles: A.CSS + `
    .gc-stage path { stroke-linejoin:round; } .gc-bench { fill:var(--border-color); } .gc-wire { fill:none; stroke:#334155; stroke-width:6; stroke-linecap:round; } html.dark .gc-wire { stroke:#94A3B8; } .gc-thin { fill:none; stroke:#DC2626; stroke-width:3; } .gc-meter { fill:var(--bg-card); stroke:var(--text-primary); stroke-width:3; } .gc-scale { fill:none; stroke:var(--text-secondary); stroke-width:2; } .gc-tick { stroke:var(--text-primary); stroke-width:2; } .gc-needle { stroke:#DC2626; stroke-width:3; stroke-linecap:round; } .gc-hub { fill:var(--text-primary); } .gc-volt { font:700 17px 'JetBrains Mono',monospace; text-anchor:middle; fill:var(--text-primary); }
    .gc-glow { fill:#FDE047; } .gc-bulb { fill:#FEF9C3; fill-opacity:.45; stroke:var(--text-primary); stroke-width:2.2; } .gc-fil { fill:none; stroke-width:2.6; } .gc-cap { fill:#94A3B8; stroke:var(--text-primary); stroke-width:1.6; } .gc-sw { cursor:pointer; } .gc-gap { stroke:var(--anat-stage-bg); stroke-width:9; } .gc-blade { stroke:#F59E0B; stroke-width:6; stroke-linecap:round; }
    .gc-zns { fill:#8CCBEA; fill-opacity:.32; } .gc-cus { fill:#2F8FE0; } .gc-glass { fill:none; stroke:var(--text-primary); stroke-width:3; stroke-linecap:round; pointer-events:none; } .gc-brl { fill:none; stroke:var(--text-primary); stroke-width:31; } .gc-br { fill:none; stroke:#E9F2E4; stroke-width:26; pointer-events:none; } html.dark .gc-br { stroke:#38473F; } .gc-plug { fill:#F8FAFC; stroke:var(--text-primary); stroke-width:1.4; pointer-events:none; }
    .gc-zn { fill:${ZN}; stroke:#1F2937; stroke-width:2; } .gc-cu { fill:${CU}; stroke:#1F2937; stroke-width:2; } .gc-plate { fill:#D9773C; stroke:#7C2D12; stroke-width:1.2; pointer-events:none; } .gc-clip { fill:#475569; stroke:#1F2937; stroke-width:1.4; } .gc-ion circle { stroke:#111827; stroke-width:1.2; } .gc-ion text { font:700 7.8px 'JetBrains Mono',monospace; text-anchor:middle; fill:#fff; } .gc-e circle { fill:${E}; stroke:#713F12; stroke-width:1.5; } .gc-e path { stroke:#1B2430; stroke-width:2.2; }
    .gc-sign text { font:700 30px 'JetBrains Mono',monospace; text-anchor:middle; fill:var(--text-primary); } .gc-half text { font:700 14px 'JetBrains Mono',monospace; text-anchor:middle; fill:var(--text-primary); }`
  });
})();
