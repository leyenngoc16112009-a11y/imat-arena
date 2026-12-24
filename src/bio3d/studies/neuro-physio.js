// Sinh lý thần kinh: hình dạng điện thế hoạt động, độ dẫn Na⁺/K⁺, EPSP ở synapse. Hàm thuần, không đụng DOM/3D.
import { clamp, mix, smooth, bell } from '../math.js';

export const AP = { rest: -70, thr: -55, peak: 30, under: -80 };
// tau 0..1: 0–0,12 nghỉ · 0,12–0,22 khử cực tới ngưỡng · 0,22–0,40 Na⁺ vào (tới +30) · 0,40–0,62 K⁺ ra (xuống −80) · 0,62–0,90 hồi về −70
export function vm(tau, { amp = 1, ttx = false } = {}) {
  if (ttx) return AP.rest + 12 * bell(tau, 0.25, 0.12); // thuốc tê/TTX: kích thích không tới ngưỡng, không có xung
  let v;
  if (tau < 0.12) v = AP.rest; else if (tau < 0.22) v = mix(AP.rest, AP.thr, smooth(0.12, 0.22, tau)); else if (tau < 0.4) v = mix(AP.thr, AP.peak, smooth(0.22, 0.4, tau));
  else if (tau < 0.62) v = mix(AP.peak, AP.under, smooth(0.4, 0.62, tau)); else if (tau < 0.9) v = mix(AP.under, AP.rest, smooth(0.62, 0.9, tau)); else v = AP.rest;
  return amp === 1 || v < AP.thr ? v : AP.thr + (v - AP.thr) * amp;
}
export const gNa = (tau, ttx = false) => (ttx ? 0 : bell(tau, 0.31, 0.065));
export const gK = (tau) => bell(tau, 0.5, 0.1);
// Trạng thái kênh Na⁺ cổng điện thế: đóng → mở → bất hoạt → đóng
export const naState = (tau, ttx = false) => (ttx ? 'blocked' : tau < 0.2 || tau >= 0.62 ? 'closed' : tau < 0.4 ? 'open' : 'inactive');
export const kState = (tau) => (tau >= 0.36 && tau < 0.72 ? 'open' : 'closed');

// Synapse: điện thế trước (xung), Ca²⁺ vào cúc, điện thế sau (EPSP) theo tiến trình p 0..1
export function synapse(p, { ttx = false, ache = false } = {}) {
  const pre = vm(clamp(p / 0.16), { ttx }), ca = ttx ? 0 : bell(p, 0.27, 0.085), rise = smooth(0.5, 0.62, p), fall = ache ? 1 : 1 - smooth(0.72, 0.9, p);
  return { pre, ca, post: ttx ? AP.rest : AP.rest + (ache ? 18 : 9) * rise * fall };
}
