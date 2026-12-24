// Sinh lý thận (mô hình rút gọn): lọc, gradient tủy, nước tiểu, Na⁺. Hàm thuần, không đụng DOM/3D.
import { clamp, mix } from '../math.js';

// Ca bệnh / thuốc: đặt sẵn ba thanh trượt. nkcc: phần NKCC2 còn hoạt động ở nhánh lên dày
export const PATHS = {
  normal: { adh: 50, gfr: 125, aldo: 40, nkcc: 1, vi: 'Bình thường', en: 'Normal' },
  dehyd: { adh: 95, gfr: 110, aldo: 80, nkcc: 1, vi: 'Mất nước', en: 'Dehydration' },
  overhyd: { adh: 5, gfr: 135, aldo: 20, nkcc: 1, vi: 'Thừa nước', en: 'Overhydration' },
  di: { adh: 0, gfr: 125, aldo: 40, nkcc: 1, vi: 'Đái tháo nhạt', en: 'Diabetes insipidus' },
  loop: { adh: 50, gfr: 125, aldo: 60, nkcc: 0.15, vi: 'Lợi tiểu quai', en: 'Loop diuretic' }
};
export const nkccOf = (path) => (PATHS[path] || PATHS.normal).nkcc;

// Chất tan phải thải ~600 mOsm/ngày. ADH đặt độ đặc muốn đạt (60 → 1200), gradient tủy (do NKCC2) là trần
export function renal(gfr, adh, aldo = 40, nkcc = 1) {
  const filtrate = gfr * 1.44, peak = Math.round(300 + 900 * nkcc), want = 60 * 20 ** (adh / 100), osm0 = clamp(want, 60, peak), osm = mix(osm0, 300, 1 - nkcc);
  const load = 600 * Math.min(1, gfr / 100) + 900 * (1 - nkcc), urine = Math.min(filtrate * 0.2, load / osm);
  const fena = 0.006 * (1.6 - 1.2 * aldo / 100) * 100 + 17 * (1 - nkcc); // % Na⁺ lọc bị thải
  return { filtrate, peak, osm, urine, load, fena, ascEnd: mix(100, 300, 1 - nkcc), reabs: 100 * (1 - urine / filtrate), oliguria: urine < 0.4, polyuria: urine > 3 };
}
// Độ thẩm thấu dịch kẽ theo độ sâu: 0 = ranh giới vỏ–tủy, 1 = đỉnh nhú
export const interstitial = (depth, peak) => mix(300, peak, clamp(depth));
