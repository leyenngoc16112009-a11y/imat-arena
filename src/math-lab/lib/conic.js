// Thiết diện của mặt nón hai tầng. Thuần toán, không DOM.
// Trục nón là Oy: x² + z² = (y·tan β)². Mặt phẳng tạo góc α với TRỤC, cách đỉnh một khoảng d:
//   P(s, t) = d·n + s·u + t·w,  u = (sin α, cos α, 0),  n = (−cos α, sin α, 0),  w = (0, 0, 1)
// Thế vào phương trình nón: t² = (e² − 1)s² + 2·d·sin α·cos α/cos²β·s + d²(tan²β·sin²α − cos²α), e = cos α / cos β.
const RAD = Math.PI / 180;

export const eccentricity = (alpha, beta) => (alpha === 90 ? 0 : alpha === beta ? 1 : Math.cos(alpha * RAD) / Math.cos(beta * RAD));
export const kindOf = (alpha, beta) => (alpha === 90 ? 'circle' : alpha === beta ? 'parabola' : alpha > beta ? 'ellipse' : 'hyperbola');

export function frameOf(alpha, d) {
  const S = Math.sin(alpha * RAD), C = Math.cos(alpha * RAD), u = [S, C, 0], n = [-C, S, 0];
  return { u, n, point: (s, t = 0) => [d * n[0] + s * u[0], d * n[1] + s * u[1], t] };
}

// Mọi đại lượng tính theo toạ độ s trên mặt phẳng cắt (trục đối xứng chính của conic)
export function section(alpha, beta, d) {
  const kind = kindOf(alpha, beta), e = eccentricity(alpha, beta), T = Math.tan(beta * RAD), S = Math.sin(alpha * RAD), C = Math.cos(alpha * RAD);
  const out = { kind, e, T, T2: T * T, alpha, beta, d, degenerate: d === 0 };
  if (d === 0) return out;
  if (kind === 'parabola') {
    const p = (d * T) / 2, vertex = (d * (1 - T * T)) / (2 * T);
    return { ...out, p, center: vertex, vertices: [vertex], foci: [vertex + p], directrices: [vertex - p] };
  }
  const k = Math.abs(1 - e * e), a = (d * T) / k, b = (d * T) / Math.sqrt(k), c = e * a;
  const center = kind === 'circle' ? 0 : (d * S * C) / (Math.cos(beta * RAD) ** 2 - C * C);
  return {
    ...out, a, b, c, a2: a * a, b2: b * b, center,
    vertices: [center - a, center + a],
    foci: kind === 'circle' ? [center] : [center - c, center + c],
    directrices: kind === 'circle' ? [] : [center - a / e, center + a / e],
    asymptote: kind === 'hyperbola' ? b / a : null
  };
}

// Đường cắt trên mặt nón: mỗi đường sinh (góc phương vị θ) gặp mặt phẳng ở λ = d / (sin α·cos β − cos α·sin β·cos θ).
// Trả về các đoạn liên tục nằm trong |y| ≤ H.
export function curve3d(alpha, beta, d, H, steps = 720) {
  const sb = Math.sin(beta * RAD), cb = Math.cos(beta * RAD), S = Math.sin(alpha * RAD), C = Math.cos(alpha * RAD);
  if (d === 0) {
    // Suy biến: mặt phẳng đi qua đỉnh. cos θ = tan α / tan β
    const k = alpha === 90 ? Infinity : (S * cb) / (C * sb);
    if (alpha !== beta && k > 1) return [];
    const th = Math.acos(Math.min(1, k)), L = H / cb;
    return [...new Set(alpha === beta ? [0] : [th, -th])].map((t) => [-L, L].map((l) => [l * sb * Math.cos(t), l * cb, l * sb * Math.sin(t)]));
  }
  const runs = []; let run = [], sign = 0;
  const flush = () => { if (run.length > 1) runs.push(run); run = []; };
  for (let i = 0; i <= steps; i++) {
    const th = -Math.PI + (i / steps) * 2 * Math.PI, den = S * cb - C * sb * Math.cos(th), l = d / den;
    if (Math.abs(den) < 1e-9 || Math.abs(l * cb) > H) { flush(); sign = 0; continue; }
    if (sign && Math.sign(l) !== sign) flush();
    sign = Math.sign(l);
    run.push([l * sb * Math.cos(th), l * cb, l * sb * Math.sin(th)]);
  }
  flush();
  return runs;
}

// Đường cong trong mặt phẳng cắt: toạ độ (X, Y) với gốc ở tâm (hoặc đỉnh parabol)
export function curve2d(q, reach) {
  const N = 200, run = (f, lo, hi) => Array.from({ length: N + 1 }, (_, i) => f(lo + ((hi - lo) * i) / N));
  if (q.degenerate) return [];
  if (q.kind === 'parabola') { const m = Math.sqrt(4 * q.p * reach); return [run((y) => [(y * y) / (4 * q.p), y], -m, m)]; }
  if (q.kind !== 'hyperbola') return [run((w) => [q.a * Math.cos(w), q.b * Math.sin(w)], 0, 2 * Math.PI)];
  const m = Math.asinh(reach / q.b);
  return [1, -1].map((side) => run((w) => [side * q.a * Math.cosh(w), q.b * Math.sinh(w)], -m, m));
}
