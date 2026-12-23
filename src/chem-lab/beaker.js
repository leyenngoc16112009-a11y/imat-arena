// Cốc phản ứng vẽ bằng Canvas 2D: rót, đổi màu, kết tủa, khí, tráng bạc, tách lớp.
const W = 640, H = 560, X0 = 196, X1 = 444, TOP = 176, BOT = 470, RY = 15, R = 30, LAYER = 82;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); }, lerp = (a, b, k) => a + (b - a) * k;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k, 0, 1))).toString(16).padStart(2, '0')).join(''); };
const alpha = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const sat = (h) => { const v = rgb(h); return Math.max(...v) - Math.min(...v); };
const CLEAR = '#DCEFF8', wet = (r) => r && (r.state === 'aq' || r.state === 'l');

export function createBeaker(canvas) {
  const g = canvas.getContext('2d'); let S = blank(), raf = 0, last = 0, zoom = 1, seen = true;
  function blank() { return { t: 0, a: null, b: null, fx: null, none: false, waiting: false, heat: false, reactAt: 0, bubbles: [], flakes: [], pile: 0, cloud: 0, drops: [], done: true }; }
  const dark = () => document.documentElement.classList.contains('dark');
  const PA = 0.2, PB = 1.9, POUR = 1.5; // lúc bắt đầu rót A, B (giây)

  function fit() { const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2) * Math.min(zoom, 3), w = canvas.clientWidth || r.width, px = clamp(Math.round(w * k), 320, 2600), py = Math.round((px * (canvas.clientHeight || 1)) / (w || 1)); if (canvas.width !== px || canvas.height !== py) { canvas.width = px; canvas.height = Math.max(1, py); } }
  function start() { if (!raf && seen) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) { raf = 0; if (!canvas.isConnected) return; const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now; step(dt); draw(); if (!S.done) raf = requestAnimationFrame(tick); }

  const poured = (at) => ease((S.t - at) / POUR);
  const level = () => { let h = 0; if (wet(S.a)) h += LAYER * poured(PA + 0.35); if (wet(S.b)) h += LAYER * poured(PB + 0.35); return BOT - (h ? h + 6 : 0); };
  const react = () => (S.fx && S.reactAt ? S.t - S.reactAt : -1); // giây kể từ khi bắt đầu phản ứng
  const eaten = () => (S.fx ? ease(react() / 6.5) : 0);
  const solids = () => [S.a && S.a.state === 's' ? { r: S.a, at: PA, x: 272, key: 'a' } : null, S.b && S.b.state === 's' ? { r: S.b, at: PB, x: 366, key: 'b' } : null].filter(Boolean);
  const isLeft = (key) => S.excess === key; // chất dư thì còn lại một phần

  function step(dt) {
    S.t += dt; const top = level(), rt = react();
    if (S.fx && !S.reactAt && S.t > PB + POUR * 0.75) S.reactAt = S.t;
    const add = (o) => { if (S.bubbles.length < 170) S.bubbles.push(o); };
    // Chất khí được dẫn vào qua ống
    [[S.a, PA, 288], [S.b, PB, 352]].forEach(([r, at, x]) => { if (r && r.state === 'g' && S.t > at + 0.5 && S.t < at + 4.2 && top < BOT - 20 && Math.random() < dt * 26) add({ x: x + (Math.random() - 0.5) * 8, y: BOT - 34, r: 3 + Math.random() * 3.5, v: 70 + Math.random() * 40, c: r.color, in: true }); });
    const gas = S.fx && S.fx.gas;
    if (gas && rt > 0.1) {
      const rate = { gentle: 14, medium: 32, vigorous: 72 }[gas.rate] || 30, k = rt < 7 ? 1 : Math.max(0, 1 - (rt - 7) / 5);
      if (k > 0 && Math.random() < dt * rate * k) for (let i = 0; i < (rate > 50 ? 2 : 1); i++) { const s = solids()[0]; add({ x: s ? s.x + (Math.random() - 0.5) * (s.r.form === 'strip' ? 34 : 70) : X0 + 24 + Math.random() * (X1 - X0 - 48), y: s ? BOT - 12 - Math.random() * (s.r.form === 'strip' ? 90 : 12) : BOT - 10 - Math.random() * 60, r: 2 + Math.random() * 4, v: 60 + Math.random() * 60, c: gas.color }); }
      S.cloud = clamp(S.cloud + dt * (rt < 7 ? 0.22 : -0.05) * (rate / 40), 0, 1);
    }
    S.bubbles = S.bubbles.filter((b) => { b.y -= b.v * dt; b.x += Math.sin(b.y / 9 + b.r) * 14 * dt; return b.y > top + 2; });
    const p = S.fx && S.fx.precipitate;
    if (p && p.texture !== 'metal' && rt > 0.15) {
      const gone = p.redissolves ? ease((rt - 3.6) / 2.6) : 0;
      if (rt < 4.6 && !gone && S.flakes.length < 260) for (let i = 0; i < 2; i++) S.flakes.push({ x: X0 + 14 + Math.random() * (X1 - X0 - 28), y: top + 10 + Math.random() * Math.max(10, (BOT - top) * 0.6), r: p.texture === 'gel' ? 4 + Math.random() * 7 : p.texture === 'curd' ? 3 + Math.random() * 4.5 : 1.2 + Math.random() * 2, v: 14 + Math.random() * 26, w: Math.random() * 6 });
      S.flakes = S.flakes.filter((f) => { f.y += f.v * dt * (rt > 1 ? 1 : 0.3); f.x += Math.sin(S.t * 1.6 + f.w) * 7 * dt; if (f.y > BOT - 8 - S.pile * 30) { S.pile = Math.min(1, S.pile + 0.0052); return false; } return true; });
      if (gone) { S.pile *= 1 - dt * 1.6; if (Math.random() < dt * 60) S.flakes.splice(0, 5); if (gone >= 1) { S.flakes = []; S.pile = 0; } }
    }
    const end = S.waiting ? Infinity : S.fx ? S.reactAt + 13 : PB + POUR + 2.2; if ((S.reactAt || !S.fx) && S.t > end && !S.bubbles.length) S.done = true;
  }

  // -------------------------------------------------------------------------
  const inside = () => { g.beginPath(); g.moveTo(X0 + 4, TOP - 40); g.lineTo(X0 + 4, BOT - R); g.quadraticCurveTo(X0 + 4, BOT - 4, X0 + R + 4, BOT - 4); g.lineTo(X1 - R - 4, BOT - 4); g.quadraticCurveTo(X1 - 4, BOT - 4, X1 - 4, BOT - R); g.lineTo(X1 - 4, TOP - 40); g.closePath(); };
  function solution() { // màu dung dịch lúc này
    const A = wet(S.a) ? S.a.color : null, B = wet(S.b) ? S.b.color : null, pb = poured(PB + 0.35);
    let c = A && B ? mix(A, mix(A, B, 0.5), pb) : A || B || CLEAR; if (A && B && A !== B && (A === CLEAR || B === CLEAR)) c = mix(A, A === CLEAR ? B : A, pb * 0.8);
    return S.fx && S.reactAt && S.fx.solution ? mix(c, S.fx.solution, ease(react() / 3.4)) : c;
  }
  const tint = (c) => clamp(0.2 + (sat(c) - 24) / 90, 0.24, 0.86);

  function tube(r, at, right) { // ống nghiệm hoặc ống dẫn khí
    if (!r) return; const k = ease((S.t - at) / 0.45) * (1 - ease((S.t - at - POUR - 0.25) / 0.5)), p = poured(at + 0.35), line = dark() ? '#CBD5E1' : '#475569';
    if (r.state === 'g') {
      const io = ease((S.t - at) / 0.5) * (1 - ease((S.t - at - 4.4) / 0.6)); if (io <= 0.01) return;
      g.save(); g.globalAlpha = io; if (right) { g.translate(W, 0); g.scale(-1, 1); } g.lineJoin = 'round'; const pipe = () => { g.beginPath(); g.moveTo(70, 96); g.lineTo(262, 96); g.quadraticCurveTo(288, 96, 288, 122); g.lineTo(288, BOT - 30); };
      pipe(); g.strokeStyle = line; g.lineWidth = 14; g.stroke(); pipe(); g.strokeStyle = r.color; g.lineWidth = 9; g.stroke(); g.restore(); return;
    }
    g.save(); if (right) { g.translate(W, 0); g.scale(-1, 1); }
    const mx = lerp(96, 250, k), my = lerp(262, 118, k), ang = lerp(Math.PI / 2, Math.PI * 1.14, k), L = 128, hw = 19;
    if (k > 0.85 && p > 0.02 && p < 0.985) { // dòng chất đang rót
      const y1 = r.state === 's' ? BOT - 30 : level() + 4;
      if (r.state === 's') { for (let i = 0; i < 7; i++) { const u = (S.t * 1.7 + i / 7) % 1; g.fillStyle = r.color; g.strokeStyle = line; g.lineWidth = 0.8; g.beginPath(); g.rect(mx + 14 + Math.sin(i * 3) * 6, lerp(my + 8, y1, u * u), 6, 6); g.fill(); g.stroke(); } }
      else { g.beginPath(); g.moveTo(mx + 2, my + 6); g.quadraticCurveTo(mx + 26, my + 14, mx + 28, y1); g.strokeStyle = alpha(r.color === CLEAR ? '#A5D3EA' : r.color, 0.9); g.lineWidth = 8 * Math.sin(Math.PI * clamp(p, 0.12, 0.88)); g.lineCap = 'round'; g.stroke(); }
    }
    const path = () => { g.beginPath(); g.moveTo(0, -hw); g.lineTo(L - hw, -hw); g.arc(L - hw, 0, hw, -Math.PI / 2, Math.PI / 2); g.lineTo(0, hw); g.closePath(); };
    g.save(); g.translate(mx, my); g.rotate(ang); path(); g.fillStyle = dark() ? 'rgba(226,232,240,.10)' : 'rgba(255,255,255,.65)'; g.fill(); path(); g.clip(); g.rotate(-ang); g.translate(-mx, -my);
    const left = 1 - p; if (left > 0.01) { const y = lerp(my + 44, my - 6 + p * 36, k); g.fillStyle = r.state === 's' ? r.color : alpha(r.color === CLEAR ? '#A5D3EA' : r.color, 0.85); g.fillRect(mx - 170, r.state === 's' ? y + 26 * (1 - k) : y, 340, 260); }
    g.restore(); g.save(); g.translate(mx, my); g.rotate(ang); path(); g.strokeStyle = line; g.lineWidth = 2.6; g.stroke(); g.beginPath(); g.moveTo(0, -hw - 4); g.lineTo(0, hw + 4); g.lineWidth = 4; g.lineCap = 'round'; g.stroke(); g.restore(); g.restore();
  }
  function piece(s) {
    const born = ease((S.t - s.at - 0.9) / 0.7); if (born <= 0) return; const r = s.r, used = S.fx && !S.none ? eaten() * (isLeft(s.key) ? 0.4 : 1) : 0, metal = S.fx && S.fx.precipitate && S.fx.precipitate.texture === 'metal', keep = metal ? 1 : 1 - used; if (keep < 0.02) return;
    const y = lerp(BOT - 160, BOT - 8, born); g.save(); g.lineJoin = 'round';
    if (r.form === 'strip') {
      g.translate(s.x, y); g.rotate(0.1); const w = 34 * (0.35 + 0.65 * keep), h = 112 * (0.3 + 0.7 * keep), jag = used * (metal ? 1.6 : 4);
      g.beginPath(); g.moveTo(-w / 2, 0); for (let i = 1; i <= 8; i++) g.lineTo(-w / 2 + Math.abs(Math.sin(i * 2.3)) * jag, (-h * i) / 8); for (let i = 8; i >= 0; i--) g.lineTo(w / 2 - Math.abs(Math.sin(i * 1.7)) * jag, (-h * i) / 8); g.closePath();
      const m = g.createLinearGradient(-w / 2, 0, w / 2, 0); m.addColorStop(0, mix(r.color, '#ffffff', 0.35)); m.addColorStop(0.5, r.color); m.addColorStop(1, mix(r.color, '#000000', 0.3)); g.fillStyle = m; g.fill(); g.strokeStyle = '#1F2937'; g.lineWidth = 1.5; g.stroke();
      if (metal) { const c = S.fx.precipitate.color, n = Math.round(eaten() * 150); for (let i = 0; i < n; i++) { const a = Math.sin(i * 12.99) * 43758.5, b = Math.sin(i * 78.2) * 12543.1, u = a - Math.floor(a), v = b - Math.floor(b), e = i % 3 ? (u < 0.5 ? -w / 2 : w / 2) + (u - 0.5) * 7 : (u - 0.5) * w; g.fillStyle = mix(c, i % 2 ? '#ffffff' : '#000000', 0.16); g.beginPath(); g.arc(e, -v * Math.min(h, BOT - level() - 6), 2 + u * 2.8, 0, 7); g.fill(); } }
    } else if (r.form === 'lump' && S.fx && wet(S.a === r ? S.b : S.a) && (S.a === r ? S.b : S.a).id === 'H2O') { const x = 320 + Math.sin(S.t * 2.1) * 80, ry = 15 * Math.cbrt(keep); g.fillStyle = mix(r.color, '#ffffff', 0.3); g.beginPath(); g.ellipse(x, level() - 3, ry * 1.2, ry, 0, 0, 7); g.fill(); g.strokeStyle = '#1F2937'; g.lineWidth = 1.4; g.stroke(); }
    else { const n = r.form === 'lump' ? 1 : 46, k = Math.cbrt(keep); for (let i = 0; i < n * (n > 1 ? keep : 1); i++) { const u = Math.abs(Math.sin(i * 91.7)), v = Math.abs(Math.sin(i * 37.3)); g.fillStyle = mix(r.color, i % 2 ? '#000000' : '#ffffff', 0.1); g.beginPath(); if (n === 1) g.ellipse(s.x, y - 12 * k, 20 * k, 13 * k, 0, 0, 7); else g.arc(s.x + (u - 0.5) * 104 * (1 - v * 0.6), y - v * 20, 4.2, 0, 7); g.fill(); g.strokeStyle = 'rgba(31,41,55,.45)'; g.lineWidth = 0.8; g.stroke(); } }
    g.restore();
  }
  function draw() {
    fit(); const k = Math.min(canvas.width / W, canvas.height / H); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(k, 0, 0, k, (canvas.width - W * k) / 2, (canvas.height - H * k) / 2); g.imageSmoothingEnabled = true;
    const D = dark(), line = D ? '#CBD5E1' : '#475569', top = level(), full = top < BOT - 2, col = solution(), rt = react();
    // Mặt bàn, bếp
    g.fillStyle = D ? '#2A2F3A' : '#E3DCCB'; g.fillRect(40, 528, 560, 10); g.fillStyle = D ? '#1E222B' : '#CFC6B0'; g.fillRect(40, 538, 560, 5);
    g.strokeStyle = D ? '#64748B' : '#6B7280'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(178, 478); g.lineTo(462, 478); g.moveTo(196, 480); g.lineTo(184, 526); g.moveTo(444, 480); g.lineTo(456, 526); g.stroke();
    if (S.heat) { g.fillStyle = D ? '#94A3B8' : '#64748B'; g.fillRect(302, 512, 36, 15); [[17, 30, '#3B82F6'], [9, 18, '#BAE6FD']].forEach(([w, h, c]) => { const f = h + Math.sin(S.t * 17) * 2; g.fillStyle = c; g.beginPath(); g.moveTo(320 - w, 511); g.quadraticCurveTo(320 - w * 1.1, 511 - f * 0.6, 320, 511 - f); g.quadraticCurveTo(320 + w * 1.1, 511 - f * 0.6, 320 + w, 511); g.closePath(); g.fill(); }); }
    // Khí có màu tụ trên mặt thoáng rồi bay ra
    const gas = S.fx && S.fx.gas, gasIn = [S.a, S.b].find((r) => r && r.state === 'g' && r.id === 'Cl2');
    const fume = (c, a) => { for (let i = 0; i < 13; i++) { const u = (S.t * 0.13 + i / 13) % 1, y = lerp(top - 8, 30, u), x = 320 + Math.sin(i * 5.1 + S.t * 0.7) * (70 + u * 60), q = 40 + u * 40, m = g.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, alpha(c, a * Math.sin(Math.PI * clamp(u + 0.08, 0, 1)))); m.addColorStop(1, alpha(c, 0)); g.fillStyle = m; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } };
    if (gas && gas.color) fume(gas.color, S.cloud * 0.5);
    // Thành sau của cốc
    g.save(); inside(); g.fillStyle = D ? 'rgba(148,163,184,.07)' : 'rgba(255,255,255,.55)'; g.fill(); inside(); g.clip();
    if (gas && gas.later && S.cloud > 0) { const m = g.createLinearGradient(0, TOP - 40, 0, top); m.addColorStop(0, alpha(gas.later, S.cloud * 0.5)); m.addColorStop(1, alpha(gas.later, 0)); g.fillStyle = m; g.fillRect(X0, TOP - 40, X1 - X0, top - TOP + 40); }
    if (gasIn && S.t > 1) { g.fillStyle = alpha(gasIn.color, 0.16 * (1 - eaten())); g.fillRect(X0, TOP, X1 - X0, top - TOP); }
    if (full) {
      const a = tint(col), m = g.createLinearGradient(X0, 0, X1, 0), base = Math.min(...rgb(col)) > 190 ? mix(D ? '#9CCBE3' : '#B5DDF0', col, (sat(col) - 28) / 40) : col; m.addColorStop(0, alpha(mix(base, '#000000', 0.16), a)); m.addColorStop(0.3, alpha(base, a * 0.9)); m.addColorStop(1, alpha(mix(base, '#000000', 0.2), a)); g.fillStyle = m; g.fillRect(X0, top, X1 - X0, BOT - top);
      const L = S.fx && S.fx.layer; if (L && rt > 1) { const h = 44 * ease((rt - 1) / 3), y = L.position === 'bottom' ? BOT - h : top; g.fillStyle = alpha(L.color, 0.92); g.fillRect(X0, y, X1 - X0, h); g.strokeStyle = alpha(mix(L.color, '#000000', 0.45), 0.9); g.lineWidth = 2; g.beginPath(); g.ellipse(320, L.position === 'bottom' ? y : y + h, (X1 - X0) / 2, RY * 0.55, 0, 0, Math.PI); g.stroke(); }
    }
    solids().forEach(piece);
    const p = S.fx && S.fx.precipitate;
    if (p && p.texture !== 'metal') {
      const age = p.later ? ease((rt - 5) / 6) : 0, c = p.later ? mix(p.color, p.later, age) : p.color, edge = mix(c, '#000000', 0.22);
      if (S.pile > 0.01) { const h = 34 * S.pile; g.beginPath(); g.moveTo(X0, BOT); g.lineTo(X0, BOT - h * 0.8); for (let i = 0; i <= 14; i++) g.quadraticCurveTo(X0 + (i - 0.5) * 18, BOT - h - Math.sin(i * 1.9) * 4, X0 + i * 18, BOT - h * (0.86 + 0.14 * Math.sin(i * 2.7))); g.lineTo(X1, BOT); g.closePath(); const m = g.createLinearGradient(0, BOT - h, 0, BOT); m.addColorStop(0, c); m.addColorStop(1, p.later ? mix(p.color, p.later, age * 0.6) : edge); g.fillStyle = m; g.fill(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke(); }
      S.flakes.forEach((f) => { g.fillStyle = alpha(c, p.texture === 'gel' ? 0.72 : 0.95); g.beginPath(); g.ellipse(f.x, f.y, f.r * 1.2, f.r, f.w, 0, 7); g.fill(); if (f.r > 2.6) { g.strokeStyle = alpha(edge, 0.55); g.lineWidth = 0.8; g.stroke(); } });
    }
    S.bubbles.forEach((b) => { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fillStyle = b.c && b.c !== '#E5E7EB' ? alpha(b.c, 0.75) : 'rgba(255,255,255,.42)'; g.fill(); g.strokeStyle = D ? 'rgba(241,245,249,.9)' : 'rgba(51,65,85,.65)'; g.lineWidth = 1.1; g.stroke(); });
    if (S.fx && S.fx.mirror) { const m = ease(rt / 5), y0 = top - 14; if (m > 0) { const s = g.createLinearGradient(X0, 0, X1, 0); [[0, '#6B7280'], [0.1, '#F8FAFC'], [0.24, '#9CA3AF'], [0.42, '#E5E7EB'], [0.6, '#A8B0BB'], [0.8, '#F8FAFC'], [0.92, '#8A929E'], [1, '#4B5563']].forEach(([u, c]) => s.addColorStop(u, alpha(c, 0.95 * m))); g.fillStyle = s; g.fillRect(X0, y0, X1 - X0, BOT - y0); g.strokeStyle = `rgba(255,255,255,${0.65 * m})`; g.lineWidth = 7; g.beginPath(); g.moveTo(236, y0 + 16); g.lineTo(236, BOT - 36); g.stroke(); } }
    g.restore();
    if (full) { g.beginPath(); g.ellipse(320, top, (X1 - X0) / 2 - 4, RY * 0.7, 0, 0, 7); const c = S.fx && S.fx.layer && S.fx.layer.position !== 'bottom' && rt > 2 ? S.fx.layer.color : mix(col, '#ffffff', 0.25); g.fillStyle = alpha(c, D ? 0.55 : 0.8); g.fill(); g.strokeStyle = alpha(mix(c, '#000000', 0.35), 0.7); g.lineWidth = 1.2; g.stroke(); }
    // Thành trước, vạch chia, ánh sáng trên thủy tinh
    g.strokeStyle = line; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X0 - 7, TOP - 44); g.quadraticCurveTo(X0, TOP - 42, X0, TOP - 28); g.lineTo(X0, BOT - R); g.quadraticCurveTo(X0, BOT, X0 + R, BOT); g.lineTo(X1 - R, BOT); g.quadraticCurveTo(X1, BOT, X1, BOT - R); g.lineTo(X1, TOP - 28); g.quadraticCurveTo(X1, TOP - 42, X1 + 7, TOP - 44); g.stroke();
    g.beginPath(); g.ellipse(320, TOP - 44, (X1 - X0) / 2 + 7, RY, 0, 0, 7); g.lineWidth = 2.2; g.stroke();
    g.lineWidth = 1.4; g.font = "600 12px 'JetBrains Mono',monospace"; g.fillStyle = line; g.textAlign = 'right'; [50, 100, 150, 200].forEach((v, i) => { const y = BOT - 58 - i * 58; g.beginPath(); g.moveTo(X1 - 6, y); g.lineTo(X1 - 26, y); g.stroke(); g.fillText(`${v}`, X1 - 32, y + 4); });
    g.strokeStyle = D ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.9)'; g.lineWidth = 6; g.beginPath(); g.moveTo(X0 + 17, TOP); g.lineTo(X0 + 17, BOT - 54); g.stroke();
    tube(S.a, PA, false); tube(S.b, PB, true);
    if (S.none && S.t > PB + POUR + 0.4) { const o = ease((S.t - PB - POUR - 0.4) / 0.5); g.globalAlpha = o; g.fillStyle = D ? '#0F172A' : '#FFFFFF'; g.strokeStyle = '#F59E0B'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(186, 74, 268, 40, 12); g.fill(); g.stroke(); g.fillStyle = D ? '#FCD34D' : '#92400E'; g.font = "700 16px 'Be Vietnam Pro',sans-serif"; g.textAlign = 'center'; g.fillText('Không phản ứng · No reaction', 320, 100); g.globalAlpha = 1; }
  }
  new ResizeObserver(() => draw()).observe(canvas); new MutationObserver(() => draw()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen && !S.done) start(); }).observe(canvas);
  return {
    draw, get state() { return S; },
    reset(o = {}) { S = blank(); S.heat = !!o.heat; draw(); },
    pour({ a, b, heat }) { S = blank(); Object.assign(S, { a, b, heat, waiting: true, done: false }); start(); },
    result({ fx, none, excess }) { S.waiting = false; S.fx = fx || null; S.none = !!none; S.excess = excess || null; S.done = false; start(); },
    setScale(v) { zoom = v; draw(); },
    skip(sec) { for (let i = 0; i < sec * 30; i++) step(1 / 30); draw(); } // dùng để kiểm tra
  };
}
