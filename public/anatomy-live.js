// =============================================================================
// IMAT ARENA — anatomy-live.js: phần dùng chung cho các mô phỏng giải phẫu "sống"
// (đường cong hữu cơ, vòng lặp chuyển động, nhãn song ngữ, nút/thanh trượt).
// Nạp sau anatomy-simulator.js, trước lungs-, nephron-, digestive- và neuron-anatomy.js.
// =============================================================================
(function () {
  'use strict';
  const KIT = window.AnatomyKit;
  if (!KIT) return;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const n1 = (x) => Math.round(x * 10) / 10;
  const pt = (p) => `${n1(p[0])} ${n1(p[1])}`;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const near = (pts, i, closed) => (closed ? pts[(i + pts.length) % pts.length] : pts[clamp(i, 0, pts.length - 1)]);

  // Catmull–Rom → Bézier bậc ba
  function smooth(pts, closed) {
    let d = `M${pt(pts[0])}`;
    for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++) {
      const a = near(pts, i - 1, closed), b = near(pts, i, closed), c = near(pts, i + 1, closed), e = near(pts, i + 2, closed);
      d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  // Dời đường theo pháp tuyến; d > 0 là bên trái hướng đi (trục y hướng xuống)
  const offset = (pts, d, closed) => pts.map((p, i) => {
    const a = near(pts, i - 1, closed), b = near(pts, i + 1, closed), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d];
  });
  // Lấy mẫu đều theo chiều dài: at(u) → [x, y, góc độ]
  function track(pts, count) {
    const raw = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = near(pts, i - 1), b = pts[i], c = pts[i + 1], e = near(pts, i + 2);
      const p1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], p2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
      for (let j = 0; j < 14; j++) { const t = j / 14, s = 1 - t; raw.push([0, 1].map((k) => s * s * s * b[k] + 3 * s * s * t * p1[k] + 3 * s * t * t * p2[k] + t * t * t * c[k])); }
    }
    raw.push(pts[pts.length - 1]);
    const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const total = len[len.length - 1], n = count || Math.max(24, Math.round(total / 6)), even = [];
    for (let i = 0, j = 0; i <= n; i++) { const s = (total * i) / n; while (j < raw.length - 2 && len[j + 1] < s) j++; even.push(mix(raw[j], raw[j + 1], clamp((s - len[j]) / (len[j + 1] - len[j] || 1), 0, 1))); }
    return {
      pts: even, total,
      at(u) { const q = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), a = even[i], b = even[i + 1], p = mix(a, b, q - i); return [p[0], p[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI]; }
    };
  }
  const rng = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const num = (x, d) => (Object.is(Number(x.toFixed(d || 0)), -0) ? 0 : x).toFixed(d || 0).replace('.', ',');
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const blend = (a, b, k) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(k, 0, 1))).join(',')})`; };

  // Bộ phận bấm được; lớp .hl đổi màu viền, .hlf đổi màu nền khi được chọn
  function part(id, inner, again) {
    if (KIT.isQuiz()) return `<g>${inner}</g>`;
    let a = KIT.partAttrs(id).replace(/^class="([^"]*)"/, (x, c) => `class="al-part${c.includes('is-selected') ? ' is-picked' : ''}"`);
    if (again) a = a.replace(/tabindex="0" role="button" aria-label="[^"]*"/, 'aria-hidden="true"');
    return `<g ${a}>${inner}</g>`;
  }
  const labels = (list) => `<g class="al-labels" pointer-events="none">${list.map(([x, y, side, en, vi, to]) => {
    const w = Math.max(en.length * 8, vi.length * 7.3), end = side === 'end', fx = end ? Math.max(x - w - 4, to[0] + 8) : Math.min(x + w + 4, to[0] - 8);
    return `<line x1="${n1(fx)}" y1="${y + 1}" x2="${to[0]}" y2="${to[1]}"/><circle cx="${to[0]}" cy="${to[1]}" r="3"/><text x="${x}" y="${y}" text-anchor="${side}" class="al-en">${en}</text><text x="${x}" y="${y + 17}" text-anchor="${side}" class="al-vi">${vi}</text>`;
  }).join('')}</g>`;
  const tag = (x, y, en, vi) => `<g class="al-tag" pointer-events="none"><text x="${x}" y="${y}">${en}</text>${vi ? `<text x="${x}" y="${y + 16}" class="al-tag-vi">${vi}</text>` : ''}</g>`;
  // Màn hẹp / tự kiểm tra: bỏ nhãn ngoài để hình đủ to
  const tight = () => KIT.isQuiz() || window.innerWidth < 1024;

  // Quiz: mỗi bộ phận thuộc một khung nhìn; khung nhìn chạy theo số đang chọn
  const quizView = (mod) => mod.parts[mod.quizPins[KIT.state.quizActivePinIdx] || mod.quizPins[0]].view;
  const quizPins = (mod, view) => {
    const parts = {}; Object.keys(mod.parts).forEach((id) => { const p = mod.parts[id]; parts[id] = p.view === view ? p : { ...p, pin: null }; });
    return KIT.quizPins({ ...mod, parts });
  };

  // Vòng lặp: chỉ chạy khi sân khấu đang hiện; tôn trọng chế độ giảm chuyển động
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function loop(o) {
    const S = { paused: false, optIn: false, seen: true, root: null, frame: 0, last: 0, watch: null };
    const calm = () => reduce.matches && !S.optIn;
    const still = () => S.paused || calm();
    function tick(now) {
      S.frame = 0;
      if (!S.root || !S.root.isConnected) { S.root = null; return; }
      const dt = S.last ? Math.min((now - S.last) / 1000, 1 / 30) : 1 / 60; S.last = now;
      const busy = o.frame(still() ? 0 : dt, dt);
      if (S.seen && (!still() || busy)) S.frame = requestAnimationFrame(tick);
    }
    const kick = () => { if (!S.frame && S.root && S.seen) { S.last = 0; S.frame = requestAnimationFrame(tick); } };
    const sync = () => document.querySelectorAll(`[data-al-run="${o.id}"]`).forEach((b) => { b.textContent = still() ? '▶ Chạy' : '❚❚ Tạm dừng'; b.setAttribute('aria-pressed', String(!still())); });
    return {
      calm, still, kick,
      toggle() { if (still()) { S.paused = false; S.optIn = true; } else S.paused = true; sync(); kick(); },
      pause() { S.paused = true; sync(); kick(); },
      attach() {
        const root = document.querySelector(o.selector); if (!root || root === S.root) return;
        S.root = root; const sim = document.getElementById('anat-sim-root'), box = document.getElementById('diagram-zoom-overlay'), all = (q) => [box, sim].flatMap((n) => (n ? [...n.querySelectorAll(q)] : []));
        const host = !sim ? document : box ? { querySelectorAll: all, querySelector: (q) => all(q)[0] || null } : sim; // hình có thể đang nằm trong lớp phủ phóng to
        const out = {}; host.querySelectorAll('[data-al-out]').forEach((el) => { (out[el.dataset.alOut] = out[el.dataset.alOut] || []).push(el); });
        o.bind(root, host, (key, text) => (out[key] || []).forEach((el) => { if (el.textContent !== text) el.textContent = text; }));
        if (S.watch) S.watch.disconnect(); S.seen = true;
        S.watch = new IntersectionObserver((l) => { S.seen = l[l.length - 1].isIntersecting; if (S.seen) kick(); }, { rootMargin: '120px 0px' });
        S.watch.observe(root); o.frame(0, 0); sync(); kick();
      },
      button: () => `<button type="button" data-al-run="${o.id}" class="al-btn" onclick="${o.api}.toggle()">${still() ? '▶ Chạy' : '❚❚ Tạm dừng'}</button>`
    };
  }

  const viewTabs = (api, list, cur) => `<div class="al-row al-views" role="group" aria-label="Khung nhìn">${list.map(([id, en, vi]) => `<button type="button" class="al-btn" aria-pressed="${id === cur}" onclick="${api}.setView('${id}')"><span>${en}</span><small>${vi}</small></button>`).join('')}</div>`;
  const slider = (o) => `<label class="al-range" for="${o.id}"><span class="al-range-head"><span>${o.label}</span><b data-al-out="${o.out}"></b></span><input id="${o.id}" type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}" oninput="${o.on}"><span class="al-ends"><span>${o.lo}</span><span>${o.hi}</span></span></label>`;
  const reads = (rows) => `<dl class="al-read">${rows.map(([key, en, vi]) => `<div><dt>${en}<small>${vi}</small></dt><dd data-al-out="${key}"></dd></div>`).join('')}</dl>`;

  const CSS = `
  .al-stage { --al-line:#4A1D24; --al-paper:#FFF8F1; font-family:'Be Vietnam Pro',sans-serif; } html.dark .al-stage { --al-line:#1C0A0E; }
  .al-part { cursor:pointer; outline:none; }
  .al-part.is-picked .hl,.al-part:focus-visible .hl { stroke:#FACC15 !important; } .al-part.is-picked .hlf,.al-part:focus-visible .hlf { fill:#FACC15 !important; fill-opacity:.55; }
  .al-hit { fill:none; stroke:#fff; stroke-opacity:0; pointer-events:stroke; stroke-linecap:round; } .al-hitf { fill:#fff; fill-opacity:0; pointer-events:all; }
  .al-labels line { stroke:var(--text-primary); stroke-width:1.1; opacity:.75; } .al-labels circle { fill:var(--text-primary); stroke:var(--anat-stage-bg); stroke-width:1.2; }
  .al-labels text { paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:4px; stroke-linejoin:round; } .al-en { font-size:14.5px; font-weight:700; fill:var(--text-primary); } .al-vi { font-size:13.5px; font-weight:500; fill:var(--text-secondary); }
  .al-tag text { text-anchor:middle; font-size:16px; font-weight:800; fill:#fff; paint-order:stroke; stroke:rgba(15,23,42,.72); stroke-width:4px; stroke-linejoin:round; } .al-tag .al-tag-vi { font-size:13.5px; font-weight:700; }
  .al-mol text { font:800 8.5px 'JetBrains Mono',monospace; text-anchor:middle; fill:#1B2430; }
  .al-row { display:flex; flex-wrap:wrap; gap:8px; } .al-views { padding:4px 4px 8px; } .al-panel { padding:10px 8px 6px; }
  .al-btn { min-height:44px; padding:6px 14px; border:2px solid var(--text-primary); border-radius:12px; background:var(--bg-card); color:var(--text-primary); font-size:13px; font-weight:700; line-height:1.25; text-align:left; } .al-btn small { display:block; font-size:11.5px; font-weight:500; opacity:.85; }
  .al-btn[aria-pressed="true"] { background:#FDE46B; color:#1B2430; } .al-btn[data-al-run] { min-width:118px; text-align:center; background:var(--bg-card); color:var(--text-primary); } .al-btn:active { transform:translate(2px,2px); }
  .al-hud { display:grid; grid-template-columns:repeat(auto-fit,minmax(118px,1fr)); gap:6px 12px; padding:8px; border-top:1px solid var(--border-color); } .al-hud > div { min-width:0; } .al-hud small { display:block; font-size:11.5px; color:var(--text-secondary); } .al-hud b { font:700 15px 'JetBrains Mono',monospace; color:var(--text-primary); font-variant-numeric:tabular-nums; }
  .al-sliders { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:4px 18px; } .al-range { display:block; margin-top:8px; font-size:13px; font-weight:600; color:var(--text-primary); } .al-range-head { display:flex; justify-content:space-between; gap:8px; } .al-range-head b { font:700 13px 'JetBrains Mono',monospace; color:var(--accent); white-space:nowrap; }
  .al-range input { display:block; width:100%; min-height:40px; accent-color:var(--accent); cursor:pointer; touch-action:pan-y; } .al-ends { display:flex; justify-content:space-between; font-size:11.5px; font-weight:500; color:var(--text-secondary); margin-top:-6px; }
  .al-read { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px 16px; margin:0; } .al-read dt { font-size:12.5px; font-weight:600; color:var(--text-primary); } .al-read dt small { display:block; font-size:11.5px; font-weight:500; color:var(--text-secondary); } .al-read dd { margin:0; font:700 15px 'JetBrains Mono',monospace; color:var(--accent); font-variant-numeric:tabular-nums; }
  .al-note { margin-top:10px; font-size:12.5px; line-height:1.6; color:var(--text-secondary); }
  .al-chart-head { display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 14px; font-size:12.5px; color:var(--text-primary); } .al-key { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:11.5px; color:var(--text-secondary); } .al-key i { display:inline-block; width:14px; height:3px; margin-right:5px; vertical-align:middle; }
  .al-grid { stroke:var(--border-color); } .al-axis { font:500 11px 'JetBrains Mono',monospace; fill:var(--text-secondary); } .al-curve { fill:none; stroke-width:2.4; stroke-linejoin:round; stroke-linecap:round; } .al-cursor { stroke:var(--accent); stroke-width:1.8; } .al-dot { stroke:var(--bg-card); stroke-width:2; }
  @media (max-width:1023px) { .anat-player:has(.al-stage) .anat-workspace { display:flex; flex-direction:column; align-items:stretch; } .anat-player:has(.al-stage) .anat-stage-col { position:static; max-height:none; overflow:visible; } }
  `;
  window.AnatLive = { clamp, n1, pt, mix, smooth, offset, track, rng, num, blend, part, labels, tag, tight, quizView, quizPins, loop, viewTabs, slider, reads, CSS };
})();
