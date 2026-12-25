export const G = 10;
export const FLUIDS = { oil: 800, water: 1000, brine: 1200 };
// Vật thể tích V (m³) trong chất lỏng
export function buoyancy(rhoObj, rhoFluid, V = 1e-3) {
  const state = rhoObj < rhoFluid ? 'float' : rhoObj > rhoFluid ? 'sink' : 'neutral';
  const frac = state === 'float' ? rhoObj / rhoFluid : 1;
  const P = rhoObj * V * G, FA = rhoFluid * V * frac * G;
  return { state, frac, P, FA, N: Math.max(0, P - FA) };
}
// Ống Venturi nằm ngang, chất lỏng lí tưởng (nước). r tính bằng cm, v m/s, h1 cột nước tại đoạn rộng (m).
export function venturi({ r1 = 2, r2, v1, h1 = 2.2, rho = 1000 }) {
  const ratio = (r1 / r2) ** 2, v2 = v1 * ratio, dP = 0.5 * rho * (v2 * v2 - v1 * v1), dh = dP / (rho * G);
  return { ratio, v2, dP, dh, h1, h2: h1 - dh, Q: Math.PI * (r1 / 100) ** 2 * v1 * 1000 };
}
