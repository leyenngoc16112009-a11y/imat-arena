// Hình học phẳng Oxy (thuần toán): đường thẳng ax + by + c = 0, đường tròn, vectơ.
import { ex, frac, sqrt, dec } from './exact.js';

export const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
export const len = (u) => Math.hypot(u[0], u[1]);
export const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
export const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];
export const times = (p, k) => [p[0] * k, p[1] * k];
export const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
export const snap = (x, step) => { const s = step || 0.01; return Number((Math.round(x / s) * s).toFixed(2)) || 0; };

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
// Rút về hệ số nguyên tối giản (đầu vào tối đa 4 chữ số thập phân), a > 0 hoặc a = 0 và b > 0
export function tidy({ a, b, c }) {
  let v = [a, b, c].map((x) => Math.round(x * 10000));
  const g = gcd(gcd(v[0], v[1]), v[2]) || 1;
  v = v.map((x) => x / g);
  if (v[0] < 0 || (v[0] === 0 && v[1] < 0)) v = v.map((x) => -x);
  if (Math.max(...v.map(Math.abs)) > 200) { const k = Math.abs(v[0] || v[1]); v = v.map((x) => x / k); }
  return { a: v[0] || 0, b: v[1] || 0, c: v[2] || 0 };
}
export function lineThrough(P, Q) {
  const a = Q[1] - P[1], b = P[0] - Q[0];
  return a || b ? tidy({ a, b, c: -(a * P[0] + b * P[1]) }) : null;
}
export const evalLine = (l, p) => l.a * p[0] + l.b * p[1] + l.c;
export const distance = (p, l) => Math.abs(evalLine(l, p)) / Math.hypot(l.a, l.b);
export function project(p, l) { const k = evalLine(l, p) / (l.a * l.a + l.b * l.b); return [p[0] - k * l.a, p[1] - k * l.b]; }
export const reflect = (p, l) => sub(times(project(p, l), 2), p);
export const parallelThrough = (p, l) => tidy({ a: l.a, b: l.b, c: -(l.a * p[0] + l.b * p[1]) });
export const perpThrough = (p, l) => tidy({ a: l.b, b: -l.a, c: -(l.b * p[0] - l.a * p[1]) });
export const slope = (l) => (Math.abs(l.b) < 1e-9 ? null : { m: -l.a / l.b || 0, q: -l.c / l.b || 0 });
export function intersect(l1, l2) {
  const D = l1.a * l2.b - l2.a * l1.b;
  if (Math.abs(D) < 1e-9) {
    const same = Math.abs(l1.a * l2.c - l2.a * l1.c) < 1e-9 && Math.abs(l1.b * l2.c - l2.b * l1.c) < 1e-9;
    return { rel: same ? 'same' : 'parallel' };
  }
  return { rel: 'cross', p: [(l1.b * l2.c - l2.b * l1.c) / D, (l2.a * l1.c - l1.a * l2.c) / D] };
}
export const lineAngle = (l1, l2) => (Math.acos(Math.min(1, Math.abs(l1.a * l2.a + l1.b * l2.b) / (Math.hypot(l1.a, l1.b) * Math.hypot(l2.a, l2.b)))) * 180) / Math.PI;
// Hai điểm trên đường thẳng (để đặt lại điểm kéo khi người học gõ phương trình)
export function pointsOn(l) {
  const p = project([0, 0], l), n = Math.hypot(l.a, l.b);
  if (Math.abs(l.b) < 1e-9) return [[p[0], -2], [p[0], 2]];
  const u = [l.b / n, -l.a / n], s = u[0] < 0 ? -1 : 1;
  if (Math.abs(l.a) < 1e-9) return [[-3, p[1]], [3, p[1]]];
  const m = -l.a / l.b, q = -l.c / l.b, x = Math.abs(m) <= 2.5 ? 3 * s * u[0] * s : 2 / Math.abs(m);
  return [[-x, m * -x + q], [x, m * x + q]];
}

const near = (x, tol) => Math.abs(x) <= tol;
export function lineCircle(l, I, r, tol = 0.02) {
  const d = distance(I, l), H = project(I, l);
  if (near(d - r, tol)) return { d, rel: 'tangent', pts: [H], H };
  if (d > r) return { d, rel: 'out', pts: [], H };
  const half = Math.sqrt(r * r - d * d), n = Math.hypot(l.a, l.b), u = [-l.b / n, l.a / n];
  return { d, rel: 'cut', pts: [plus(H, times(u, half)), sub(H, times(u, half))], H, chord: 2 * half };
}
export const tangentAt = (I, M) => lineThrough(M, plus(M, [-(M[1] - I[1]), M[0] - I[0]]));
export function circleCircle(I, r, J, s, tol = 0.02) {
  const d = len(sub(I, J));
  let rel = 'cut';
  if (d <= tol && near(r - s, tol)) rel = 'same';
  else if (near(d - (r + s), tol)) rel = 'touchOut';
  else if (near(d - Math.abs(r - s), tol)) rel = 'touchIn';
  else if (d > r + s) rel = 'apart';
  else if (d < Math.abs(r - s)) rel = 'inside';
  return { d, rel, tangents: { apart: 4, touchOut: 3, cut: 2, touchIn: 1, inside: 0, same: Infinity }[rel] };
}
export const general = (h, k, r2) => ({ D: -2 * h || 0, E: -2 * k || 0, F: h * h + k * k - r2 });
export const fromGeneral = (D, E, F) => ({ h: -D / 2 || 0, k: -E / 2 || 0, r2: (D * D) / 4 + (E * E) / 4 - F });

export function vectors(u, v) {
  const d = dot(u, v), nu = len(u), nv = len(v), zero = !nu || !nv;
  const cos = zero ? null : Math.max(-1, Math.min(1, d / (nu * nv)));
  return {
    sum: plus(u, v), diff: sub(u, v), dot: d, nu, nv, cos, angle: zero ? null : (Math.acos(cos) * 180) / Math.PI,
    proj: nv ? times(v, d / (nv * nv)) : [0, 0],
    perp: !zero && Math.abs(d) < 1e-9, parallel: !zero && Math.abs(cross(u, v)) < 1e-9
  };
}
export const normText = (u) => sqrt(dot(u, u))?.toString() ?? dec(len(u));
export function cosText(u, v) {
  const q = dot(u, u) * dot(v, v), root = q ? sqrt(q) : null;
  if (!root) return '';
  // u·v / √q = u·v·√q / q
  const out = root.mul(ex(dot(u, v))).mul(frac(10000, Math.round(q * 10000)));
  // Phân số quá lớn thì vô ích cho việc nhẩm: để người gọi ghi số thập phân
  return out.list().every(([[a, b], , n]) => Math.abs(a) < 1e4 && b < 1e4 && n < 1e5) ? out.toString() : '';
}

// ---- Chữ phương trình
const term = (k, v, first) => {
  if (!Math.round(k * 1000)) return '';
  const m = Math.abs(k), body = v && Math.abs(m - 1) < 1e-9 ? v : `${dec(m, 3)}${v}`;
  return first ? `${k < 0 ? '−' : ''}${body}` : ` ${k < 0 ? '−' : '+'} ${body}`;
};
export const sum = (list) => list.reduce((s, [k, v]) => s + term(k, v, !s), '') || '0';
export const lineText = (l) => `${sum([[l.a, 'x'], [l.b, 'y'], [l.c, '']])} = 0`;
export function slopeText(l) {
  const s = slope(l);
  if (!s) return `x = ${dec(-l.c / l.a, 3)} (đứng · không có m)`;
  return `y = ${sum([[s.m, 'x'], [s.q, '']])}`;
}
const shifted = (v, h) => (Math.round(h * 1000) ? `(${v} ${h > 0 ? '−' : '+'} ${dec(Math.abs(h), 3)})²` : `${v}²`);
export const circleText = (h, k, r2) => `${shifted('x', h)} + ${shifted('y', k)} = ${dec(r2, 3)}`;
export function circleGeneralText(h, k, r2) {
  const g = general(h, k, r2);
  return `${sum([[1, 'x²'], [1, 'y²'], [g.D, 'x'], [g.E, 'y'], [g.F, '']])} = 0`;
}

// ---- Kéo đúng phương trình
export const sameLine = (p, q) => !!p && !!q && Math.abs(p.a * q.b - q.a * p.b) < 1e-6 && Math.abs(p.a * q.c - q.a * p.c) < 1e-6 && Math.abs(p.b * q.c - q.b * p.c) < 1e-6;
export const sameCircle = (p, q, tol = 0.05) => Math.abs(p.h - q.h) <= tol && Math.abs(p.k - q.k) <= tol && Math.abs(Math.sqrt(p.r2) - Math.sqrt(q.r2)) <= tol;
export function lineTarget(rnd = Math.random) {
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const P = [int(-4, 4), int(-4, 4)];
  let d = [0, 0];
  while (!d[0] && !d[1]) d = [int(-3, 3), int(-3, 3)];
  return lineThrough(P, plus(P, d));
}
export function circleTarget(rnd = Math.random) {
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const r = int(2, 5);
  return { h: int(-4, 4), k: int(-4, 4), r2: r * r };
}
