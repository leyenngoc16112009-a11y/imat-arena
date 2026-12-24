// Toán thuần của sarcomere (µm), không đụng DOM/3D. Sợi không đổi chiều dài; mọi băng suy ra từ khoảng cách Z–Z.
import { clamp, mix } from '../math.js';

export const THICK = 1.6, THIN = 1.0, L0 = 2.5, L1 = 2.0;
export function bands(c) { const L = mix(L0, L1, clamp(c)); return { L, A: THICK, I: L - THICK, H: Math.max(0, L - 2 * THIN) }; }
// Trạng thái cầu ngang theo Ca²⁺ và ATP
export const regime = (s) => (s.atp ? (s.ca ? 'contract' : 'relax') : 'rigor');
// Công tắc bệnh lý ↔ công tắc Ca²⁺ / ATP (hai chiều, luôn khớp nhau)
export const pathoOf = (s) => (!s.atp ? 'rigor' : !s.ca ? 'noca' : 'normal');
export const PATHO = { normal: { ca: true, atp: true }, rigor: { ca: true, atp: false }, noca: { ca: false, atp: true } };
