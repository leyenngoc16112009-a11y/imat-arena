// Vẽ lưới Oxy và hình trên SVG, kèm kéo điểm bằng chuột / ngón tay / Apple Pencil.
export const SIZE = 600;
const n1 = (x) => Math.round(x * 10) / 10;

export function frame(span) {
  const U = SIZE / 2 / span, X = (x) => SIZE / 2 + x * U, Y = (y) => SIZE / 2 - y * U, P = ([x, y]) => `${n1(X(x))} ${n1(Y(y))}`;
  const N = Math.floor(span), every = span > 12 ? 5 : span > 7 ? 2 : 1;
  let grid = '';
  for (let i = -N; i <= N; i++) {
    grid += `<path d="M${n1(X(i))} 0V${SIZE}M0 ${n1(Y(i))}H${SIZE}" class="ox-grid"/>`;
    if (i && i % every === 0 && Math.abs(i) < span - 0.4) grid += `<text x="${n1(X(i))}" y="${SIZE / 2 + 17}" text-anchor="middle" class="ox-tick">${i}</text><text x="${SIZE / 2 - 7}" y="${n1(Y(i) + 4)}" text-anchor="end" class="ox-tick">${i}</text>`;
  }
  grid += `<path d="M0 ${SIZE / 2}H${SIZE}M${SIZE / 2} 0V${SIZE}" class="ox-axis"/><text x="${SIZE - 8}" y="${SIZE / 2 - 8}" class="ox-lbl" text-anchor="end">x</text><text x="${SIZE / 2 + 9}" y="15" class="ox-lbl">y</text><text x="${SIZE / 2 - 7}" y="${SIZE / 2 + 17}" text-anchor="end" class="ox-tick">O</text>`;
  const label = (p, str, color, dx = 10, dy = -10) => `<text x="${n1(X(p[0]) + dx)}" y="${n1(Y(p[1]) + dy)}" class="ox-lbl" style="fill:${color}">${str}</text>`;
  return {
    grid, X, Y, U, label,
    // đường thẳng ax + by + c = 0 kéo dài hết khung
    line(l, color, { dash = false, w = 3 } = {}) {
      if (!l) return '';
      const k = -l.c / (l.a * l.a + l.b * l.b), n = Math.hypot(l.a, l.b), m = [l.a * k, l.b * k], u = [-l.b / n, l.a / n], L = span * 4;
      return `<path d="M${P([m[0] - u[0] * L, m[1] - u[1] * L])}L${P([m[0] + u[0] * L, m[1] + u[1] * L])}" stroke="${color}" stroke-width="${w}" fill="none"${dash ? ' stroke-dasharray="9 7"' : ''}/>`;
    },
    seg: (a, b, color, { dash = false, w = 2.4 } = {}) => `<path d="M${P(a)}L${P(b)}" stroke="${color}" stroke-width="${w}" fill="none"${dash ? ' stroke-dasharray="7 6"' : ''}/>`,
    circle: (c, r, color, { dash = false } = {}) => `<circle cx="${n1(X(c[0]))}" cy="${n1(Y(c[1]))}" r="${n1(r * U)}" stroke="${color}" stroke-width="3" fill="${color}" fill-opacity=".07"${dash ? ' stroke-dasharray="9 7"' : ''}/>`,
    vector(a, b, color, { dash = false, w = 3.6 } = {}) {
      const x = X(a[0]), y = Y(a[1]), dx = X(b[0]) - x, dy = Y(b[1]) - y, l = Math.hypot(dx, dy);
      if (l < 4) return '';
      const h = Math.min(12, l * 0.5), ux = dx / l, uy = dy / l, T = [x + dx, y + dy], wing = (s) => `${n1(T[0] - ux * h - uy * h * 0.55 * s)} ${n1(T[1] - uy * h + ux * h * 0.55 * s)}`;
      return `<path d="M${n1(x)} ${n1(y)}L${n1(T[0])} ${n1(T[1])}M${wing(1)}L${n1(T[0])} ${n1(T[1])}L${wing(-1)}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"${dash ? ' stroke-dasharray="8 6"' : ''}/>`;
    },
    dot: (p, color, name, r = 5) => `<circle cx="${n1(X(p[0]))}" cy="${n1(Y(p[1]))}" r="${r}" fill="${color}"/>${name ? label(p, name, color) : ''}`,
    handle: (p, color, name) => `<circle cx="${n1(X(p[0]))}" cy="${n1(Y(p[1]))}" r="17" fill="${color}" fill-opacity=".18"/><circle cx="${n1(X(p[0]))}" cy="${n1(Y(p[1]))}" r="8" fill="${color}" stroke="var(--bg-card)" stroke-width="2"/>${name ? label(p, name, color, 13, -11) : ''}`
  };
}

// handles(): [{ p:[x,y], set([x,y]) }]. Chỉ chặn cuộn trang khi chạm trúng điểm kéo.
export function draggable(svg, handles, getSpan, changed) {
  let grab = null, id = null;
  const at = (e) => { const r = svg.getBoundingClientRect(), k = SIZE / r.width, U = SIZE / 2 / getSpan(); const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; return { p: [(x - SIZE / 2) / U, (SIZE / 2 - y) / U], tol: (26 * k) / U }; };
  const hit = (e) => { const { p, tol } = at(e); let best = null, d = Math.max(tol, 0.6); for (const h of handles()) { const q = Math.hypot(h.p[0] - p[0], h.p[1] - p[1]); if (q < d) { d = q; best = h; } } return best && { h: best, off: [best.p[0] - p[0], best.p[1] - p[1]] }; };
  svg.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && hit(e.touches[0])) e.preventDefault(); }, { passive: false });
  svg.addEventListener('pointerdown', (e) => { if (id !== null || (e.pointerType === 'mouse' && e.button)) return; const g = hit(e); if (!g) return; grab = g; id = e.pointerId; e.preventDefault(); e.stopPropagation(); try { svg.setPointerCapture(id); } catch (_) { /* con trỏ đã nhả */ } });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return; e.preventDefault(); e.stopPropagation();
    const { p } = at(e), span = getSpan(), lim = (v) => Math.max(-span, Math.min(span, v));
    grab.h.set([lim(p[0] + grab.off[0]), lim(p[1] + grab.off[1])]); grab.h.p = [p[0] + grab.off[0], p[1] + grab.off[1]]; changed();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => svg.addEventListener(type, (e) => { if (e.pointerId === id) { id = null; grab = null; } }));
}
