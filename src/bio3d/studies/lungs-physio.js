// Sinh lý hô hấp: nhịp thở, thể tích phổi, đường cong O₂–Hb và hiệu ứng Bohr. Hàm thuần, không đụng DOM/3D.
import { clamp } from '../math.js';

// ---- Nhịp thở: hít vào 40%, thở ra 60% thời gian
export const IN = 0.4;
// off: độ lệch gán vào thanh Bohr (tăng thông khí → kiềm hô hấp → pH tăng; giảm thông khí → toan hô hấp)
export const VENT = {
  normal: { rate: 12, depth: 1, pA: 0, pc: 40, off: 0, vi: 'Thở bình thường', en: 'Eupnea' },
  hyper: { rate: 26, depth: 1.9, pA: 12, pc: 25, off: -35, vi: 'Tăng thông khí', en: 'Hyperventilation' },
  hypo: { rate: 6, depth: 0.55, pA: -30, pc: 60, off: 35, vi: 'Giảm thông khí', en: 'Hypoventilation' }
};
export function breath(p, depth = 1) {
  const inhale = p < IN, u = inhale ? p / IN : (p - IN) / (1 - IN), e0 = inhale ? (1 - Math.cos(Math.PI * u)) / 2 : (1 + Math.cos(Math.PI * u)) / 2, flow = Math.sin(Math.PI * u) * depth;
  return { e0, e: e0 * depth, inhale, flow, palv: 760 + (inhale ? -1 : 1) * flow, ppl: 756 - 2 * e0 * depth };
}

// ---- Thể tích phổi (mL). Tăng thông khí dùng thêm IRV, giảm thông khí chừa dư địa; tràn khí mất ~55% do một phổi xẹp
export const NORMAL_VOL = { TV: 500, IRV: 3000, ERV: 1100, RV: 1200 };
export function volumes(vent = 'normal', ptx = false) {
  const tv = NORMAL_VOL.TV * VENT[vent].depth, k = ptx ? 0.45 : 1, TV = tv * k, IRV = (NORMAL_VOL.IRV - (tv - NORMAL_VOL.TV)) * k, ERV = NORMAL_VOL.ERV * k, RV = NORMAL_VOL.RV * k;
  return { TV, IRV, ERV, RV, VC: TV + IRV + ERV, TLC: TV + IRV + ERV + RV, FRC: ERV + RV };
}
export const lungVolume = (e0, v) => v.FRC + v.TV * e0;

// ---- Đường cong phân ly O₂–Hb (Hill n≈2,7) và hiệu ứng Bohr
export const P50 = 26.8, HILL = 2.7;
export const sat = (p, p50 = P50) => p ** HILL / (p ** HILL + p50 ** HILL);
// level −50..+50: âm = kiềm / ít CO₂ / lạnh (dịch trái), dương = acid / nhiều CO₂ / nóng (dịch phải)
export function bohr(level, vent = 'normal') {
  const eff = clamp(level + VENT[vent].off, -60, 60), b = eff / 50, pH = 7.4 - 0.2 * b, pCO2 = 40 + (b > 0 ? 20 : 15) * b, temp = 37 + 3 * b;
  const p50 = P50 * 10 ** (0.48 * (7.4 - pH) + 0.024 * (temp - 37));
  return { level: eff, pH, pCO2, temp, p50, shift: p50 > P50 * 1.04 ? 'right' : p50 < P50 * 0.96 ? 'left' : 'none' };
}

// ---- Trao đổi khí dọc mao mạch: pO₂ máu tiến tới pO₂ phế nang; pCO₂ máu tiến tới pCO₂ phế nang
export const WALL = { normal: { o2: 1, co2: 1 }, thick: { o2: 0.17, co2: 0.8 }, area: { o2: 0.3, co2: 0.6 } };
export function exchange(pA, wall, u, { p50 = P50, pc = 40 } = {}) {
  const w = WALL[wall], o2 = pA - (pA - 40) * Math.exp(-9 * w.o2 * u), co2 = pc + (45 - pc) * Math.exp(-11 * w.co2 * u);
  return { o2, co2, sat: sat(o2, p50) };
}
