import { venturi } from '../lib/fluid.js';
import { num, svg, text, line, path, arrow } from '../svg.js';

export const calc = (s) => venturi({ r2: s.r2, v1: s.v1 });
// bán kính (cm) dọc ống, x ∈ [−7, 7]; đoạn cổ |x| < 1,5, chuyển tiếp tới |x| = 4
export function radius(x, r2) {
  const u = Math.min(1, Math.max(0, (Math.abs(x) - 1.5) / 2.5));
  return r2 + (2 - r2) * (1 - Math.cos(Math.PI * u)) / 2;
}
export const speedAt = (x, s) => s.v1 * (2 / radius(x, s.r2)) ** 2;
function side(s, i) {
  const c = calc(s), X = (x) => 280 + x * 36, mid = 220, k = 14, xs = Array.from({ length: 71 }, (_, n) => -7 + n / 5);
  let g = '';
  for (const [x, h, name] of [[-5.2, c.h1, 'h₁'], [0, c.h2, 'h₂'], [5.2, c.h1, 'h₃']]) {
    const base = mid - radius(x, s.r2) * k, top = base - h * 70;
    g += `<rect x="${X(x) - 9}" y="20" width="18" height="${base - 20}" fill="none" stroke="var(--text-secondary)"/><rect x="${X(x) - 8}" y="${top}" width="16" height="${base - top}" fill="#38BDF8" opacity=".7"/>${text(X(x) + 14, top + 4, `${name} = ${num(h, 2)} m`, 'pp-tick', 'start')}`;
  }
  g += path(xs.map((x) => [X(x), mid - radius(x, s.r2) * k]), 'var(--text-primary)', 2.5) + path(xs.map((x) => [X(x), mid + radius(x, s.r2) * k]), 'var(--text-primary)', 2.5);
  for (const f of [-0.66, -0.22, 0.22, 0.66]) {
    const pts = xs.map((x) => [X(x), mid + f * radius(x, s.r2) * k]);
    g += path(pts, '#38BDF8', 1.2, 'opacity=".55"');
  }
  for (let n = 0; n < 4; n++) {
    let x = -7;
    // vị trí theo thời gian: tích phân ngược dx/v để hạt đi nhanh ở cổ hẹp
    let total = 0; const times = xs.map((p) => (total += 0.2 / speedAt(p, s)));
    const at = ((s.t * 2.5 + (n * total) / 4) % total); x = xs[times.findIndex((v) => v >= at)] ?? 7;
    for (const f of [-0.44, 0, 0.44]) g += `<circle cx="${X(x)}" cy="${mid + f * radius(x, s.r2) * k}" r="4" fill="#0284C7"/>`;
  }
  g += arrow(X(-5.6), 268, 12 + s.v1 * 8, 0, '#0EA5E9', 4) + text(X(-5.2), 290, `v₁ = ${num(s.v1, 2)} m/s`, 'pp-tick') + arrow(X(-0.6), 268, Math.min(150, 12 + c.v2 * 8), 0, '#F97316', 4) + text(X(0), 290, `v₂ = ${num(c.v2, 2)} m/s`, 'pp-tick') + line(X(-7), 12, X(7), 12, 'var(--border-color)');
  return svg(560, 300, g, i('Ống Venturi và ba ống đo áp', 'Venturi pipe with pressure tubes'));
}
export default {
  id: 'venturi', animated: true,
  state: () => ({ r2: 1, v1: 0.5 }),
  controls: [
    { k: 'r2', type: 'range', label: ['Bán kính cổ r₂', 'Throat radius r₂'], min: 0.8, max: 2, step: 0.05, fmt: (v) => `${num(v, 2)} cm` },
    { k: 'v1', type: 'range', label: ['Tốc độ vào v₁', 'Inlet speed v₁'], min: 0.2, max: 1, step: 0.05, fmt: (v) => `${num(v, 2)} m/s` }
  ],
  readouts(s) {
    const c = calc(s);
    return [['A₁/A₂ = (r₁/r₂)²', 'Area ratio', num(c.ratio, 2)], ['v₂ = v₁·A₁/A₂', 'Throat speed', `${num(c.v2, 2)} m/s`], ['ΔP = P₁ − P₂', 'Pressure drop', `${num(c.dP / 1000, 2)} kPa`], ['Δh', 'Head difference', `${num(c.dh * 100, 1)} cm`], ['Lưu lượng Q', 'Flow rate', `${num(c.Q, 2)} L/s`]];
  },
  status: (s) => (s.r2 >= 1.99 ? ['Ống đều: v₂ = v₁ nên ba cột nước cao bằng nhau.', 'Uniform pipe: v₂ = v₁, so all three columns are level.'] : ['Cổ hẹp: cùng lưu lượng qua diện tích nhỏ hơn → nhanh hơn → áp suất tĩnh thấp hơn.', 'Throat: the same flow through a smaller area → faster → lower static pressure.']),
  panel: side, flat: (s) => side(s, (v) => v),
  scene: () => import('../scenes/venturi.js')
};
