// Hình 2D (SVG) dự phòng khi WebGL mất hoặc không tạo được: chiếu cầu–que theo hướng nhìn của cảnh 3D.
import { cross, dot, unit, sub } from './lib/vsepr-math.js';

// atoms: [{ pos, color, ink, r, label }]; bonds: [[i, j, bậc]]
export function ballStick(atoms, bonds, eye, caption) {
  const z = unit(eye), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
  const P = atoms.map((a) => ({ ...a, u: dot(a.pos, x), v: -dot(a.pos, y), d: dot(a.pos, z) }));
  const pad = Math.max(...atoms.map((a) => a.r)) + 0.3, us = P.map((p) => p.u), vs = P.map((p) => p.v);
  const x0 = Math.min(...us) - pad, y0 = Math.min(...vs) - pad, w = Math.max(...us) - x0 + pad, h = Math.max(...vs) - y0 + pad, n = (t) => Math.round(t * 100) / 100;
  const sticks = bonds.flatMap(([i, j, order = 1]) => {
    const a = P[i], b = P[j], s = unit(sub([-(b.v - a.v), b.u - a.u, 0], [0, 0, 0]));
    return (order === 3 ? [-1, 0, 1] : order === 2 ? [-0.6, 0.6] : [0]).map((k) => `<line x1="${n(a.u + s[0] * k * 0.14)}" y1="${n(a.v + s[1] * k * 0.14)}" x2="${n(b.u + s[0] * k * 0.14)}" y2="${n(b.v + s[1] * k * 0.14)}" stroke="#8A93A3" stroke-width="${order > 1 ? 0.08 : 0.14}"/>`);
  });
  const balls = [...P].sort((a, b) => a.d - b.d).map((a) => `<circle cx="${n(a.u)}" cy="${n(a.v)}" r="${a.r}" fill="${a.color}" stroke="#1F2937" stroke-width="0.04"/><text x="${n(a.u)}" y="${n(a.v + a.r * 0.32)}" text-anchor="middle" font-size="${n(a.r * (a.label.length > 2 ? 0.6 : 0.85))}" font-weight="800" fill="${a.ink}">${a.label}</text>`);
  return `<svg viewBox="${n(x0)} ${n(y0)} ${n(w)} ${n(h)}" role="img" aria-label="${caption}">${sticks.join('')}${balls.join('')}</svg>`;
}
