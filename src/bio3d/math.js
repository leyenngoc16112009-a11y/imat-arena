// Toán thuần dùng chung cho các mô hình sinh lý (không phụ thuộc three.js hay DOM).
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
