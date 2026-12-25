// 1 mol khí lí tưởng đơn nguyên tử, quá trình thuận nghịch. P: kPa, V: L, T: K, W/Q/U: J (1 kPa·L = 1 J).
export const R = 8.314, CV = 1.5 * R, CP = 2.5 * R, GAMMA = 5 / 3;
export const V1 = 12, T1 = 300;
export const kelvin = (c) => c + 273;
export const pressure = (V, T) => (R * T) / V;
// η Carnot: nhận nhiệt độ °C, luôn đổi sang kelvin. celsius là đáp án SAI nếu quên đổi.
export function carnotEta(tHc, tCc) {
  const TH = kelvin(tHc), TC = kelvin(tCc);
  return { TH, TC, eta: 1 - TC / TH, celsius: tHc ? 1 - tCc / tHc : NaN };
}
// Bốn đỉnh của chu trình
export function corners(mode, { th = 227, tc = 27 } = {}) {
  if (mode === 'rect') {
    const lo = pressure(V1, T1), hi = 2 * lo;
    return [[V1, lo], [V1, hi], [2 * V1, hi], [2 * V1, lo]].map(([V, P]) => ({ V, P, T: (P * V) / R }));
  }
  const TH = kelvin(th), TC = kelvin(tc), k = Math.pow(TH / TC, 1.5), a = 7, b = 12;
  return [[a, TH], [b, TH], [b * k, TC], [a * k, TC]].map(([V, T]) => ({ V, T, P: pressure(V, T) }));
}
const LEG = { rect: ['isochoric', 'isobaric', 'isochoric', 'isobaric'], carnot: ['isothermal', 'adiabatic', 'isothermal', 'adiabatic'] };
// Một chặng từ trạng thái a tới tỉ lệ u ∈ [0,1] của chặng a→b
function leg(kind, a, b, u) {
  let V = a.V + (b.V - a.V) * u, T = a.T, W = 0;
  if (kind === 'isothermal') W = R * a.T * Math.log(V / a.V);
  else if (kind === 'isobaric') { T = (a.T * V) / a.V; W = a.P * (V - a.V); }
  else if (kind === 'isochoric') { V = a.V; T = a.T + (b.T - a.T) * u; }
  else { T = a.T * Math.pow(a.V / V, GAMMA - 1); W = -CV * (T - a.T); }
  const dU = CV * (T - a.T);
  return { V, T, P: pressure(V, T), W, dU, Q: dU + W };
}
export const isCycle = (mode) => mode === 'rect' || mode === 'carnot';
// x: thể tích (isothermal/isobaric/adiabatic), nhiệt độ K (isochoric), tiến độ 0..1 (chu trình)
export function solve(mode, x, opts) {
  if (isCycle(mode)) {
    const c = corners(mode, opts), kinds = LEG[mode], seg = Math.min(3, Math.floor(x * 4));
    let W = 0, dU = 0, Q = 0;
    for (let i = 0; i < seg; i++) { const s = leg(kinds[i], c[i], c[(i + 1) % 4], 1); W += s.W; dU += s.dU; Q += s.Q; }
    const s = leg(kinds[seg], c[seg], c[(seg + 1) % 4], x * 4 - seg);
    return { ...s, W: W + s.W, dU: dU + s.dU, Q: Q + s.Q, seg, kind: kinds[seg], heat: s.Q };
  }
  const a = { V: V1, T: T1, P: pressure(V1, T1) };
  const b = mode === 'isochoric' ? { V: V1, T: x } : { V: x, T: T1 };
  const s = leg(mode, a, b, 1);
  return { ...s, seg: 0, kind: mode, heat: s.Q };
}
// Công thực, nhiệt nhận và hiệu suất của một chu trình trọn vẹn
export function cycleTotals(mode, opts) {
  const c = corners(mode, opts);
  let W = 0, Qin = 0, Qout = 0;
  LEG[mode].forEach((k, i) => { const s = leg(k, c[i], c[(i + 1) % 4], 1); W += s.W; if (s.Q > 1e-9) Qin += s.Q; else if (s.Q < -1e-9) Qout -= s.Q; });
  return { W, Qin, Qout, eta: W / Qin };
}
// Sign convention: cùng một quá trình, hai cách ghi công
export const signed = (s, chem) => ({ q: s.Q, w: chem ? -s.W : s.W, dU: s.dU });
// Maxwell–Boltzmann cho heli (M = 4 g/mol): mật độ xác suất theo tốc độ v (m/s)
export const M_HE = 0.004;
export const vProb = (T, M = M_HE) => Math.sqrt((2 * R * T) / M);
export const maxwell = (v, T, M = M_HE) => { const vp = vProb(T, M), u = v / vp; return (4 / (Math.sqrt(Math.PI) * vp)) * u * u * Math.exp(-u * u); };
