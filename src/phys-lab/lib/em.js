// Cảm ứng điện từ (nam châm = lưỡng cực trên trục cuộn dây) và lực Lorentz. Trục y hướng lên.
export const COIL = { R: 2, half: 1.5, turns: 7 };
const turnY = (n) => Array.from({ length: n }, (_, i) => -COIL.half + (2 * COIL.half * (i + 0.5)) / n);
// Từ thông móc vòng (đơn vị tương đối). m = +1: cực N ở trên (B trên trục hướng lên), −1: cực N ở dưới.
export const flux = (y, m, n = COIL.turns) => turnY(n).reduce((s, c) => s + (m * COIL.R ** 3) / Math.pow(COIL.R ** 2 + (y - c) ** 2, 1.5), 0);
// EMF = −dΦ/dt. Dương: dòng ngược chiều kim đồng hồ nhìn từ trên, B cảm ứng hướng lên.
export function emf(y, vy, m, n = COIL.turns) {
  const d = turnY(n).reduce((s, c) => { const h = y - c; return s - (3 * m * COIL.R ** 3 * h) / Math.pow(COIL.R ** 2 + h * h, 2.5); }, 0);
  return 0 - d * vy;
}

export const PROTON = { m: 1.673e-27, e: 1.602e-19 };
// q ∈ {−1,0,+1}·e, v (m/s), B (T, dấu theo trục y), pitch: góc giữa v và B (độ)
export function lorentz({ q, v, B, pitch = 90 }) {
  const a = (pitch * Math.PI) / 180, perp = v * Math.sin(a), para = v * Math.cos(a) * Math.sign(B || 1), Q = Math.abs(q) * PROTON.e, mag = Math.abs(B);
  const F = Q * perp * mag, r = F ? (PROTON.m * perp) / (Q * mag) : Infinity, T = Q && mag ? (2 * Math.PI * PROTON.m) / (Q * mag) : Infinity;
  return { perp, para, F, r, T, pitchLength: Number.isFinite(T) ? Math.abs(para) * T : Infinity };
}
// Hướng chuyển động theo góc pha φ (rad). Trả vectơ đơn vị v⊥ và chiều lực F = q v × B.
export function gyro(q, B, phi) {
  const s = Math.sign(q) * Math.sign(B), c = Math.cos(s * phi), n = Math.sin(s * phi);
  return { s, v: [c, 0, n], f: s ? [-s * n, 0, s * c] : [0, 0, 0] };
}
