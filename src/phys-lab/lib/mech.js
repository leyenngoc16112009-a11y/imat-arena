export const G = 10;
const D = Math.PI / 180;
// Vật thả từ nghỉ trên dốc dài L; s: quãng đường đã trượt
export function incline({ th, m, mus, muk, s = 0, L = 5 }) {
  const P = m * G, Px = P * Math.sin(th * D), Py = P * Math.cos(th * D), k = Math.min(muk, mus);
  const slip = Px > mus * Py + 1e-9, f = slip ? k * Py : Px, a = slip ? (Px - f) / m : 0;
  const d = Math.min(Math.max(s, 0), L), E = Px * L, Ep = Px * (L - d), heat = slip ? f * d : 0;
  return { P, Px, Py, N: Py, fmax: mus * Py, f, slip, a, E, Ep, heat, Ek: slip ? Math.max(0, E - Ep - heat) : 0, v: Math.sqrt(2 * a * d), L, critical: Math.atan(mus) / D };
}
export function projectile({ v0, an, m = 1, t = 0 }) {
  const vx = v0 * Math.cos(an * D), u = v0 * Math.sin(an * D), T = (2 * u) / G, q = Math.min(t, T), land = t >= T;
  const vy = u - G * q, y = Math.max(0, u * q - (G * q * q) / 2), E = (m * v0 * v0) / 2;
  return { vx, vy, x: vx * q, y, T, H: (u * u) / (2 * G), R: vx * T, E, Ep: m * G * y, Ek: E - m * G * y, land };
}
