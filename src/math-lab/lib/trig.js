// Giá trị lượng giác đúng, góc radian, dấu theo góc phần tư và sóng A·sin(Bx + C). Thuần toán, không DOM.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a) || 1);
export const norm = (deg) => ((deg % 360) + 360) % 360;

// k·π/n dạng rút gọn: piFrac(3, 2) → "3π/2"
export function piFrac(k, n = 1) {
  if (!k) return '0';
  const g = gcd(k, n), p = Math.abs(k / g), q = n / g;
  return `${k / g < 0 ? '−' : ''}${p === 1 ? '' : p}π${q === 1 ? '' : `/${q}`}`;
}
export const radians = (deg) => (Number.isInteger(deg) ? piFrac(deg, 180) : null);

const REF = { 0: ['0', '1', '0'], 30: ['1/2', '√3/2', '√3/3'], 45: ['√2/2', '√2/2', '1'], 60: ['√3/2', '1/2', '√3'], 90: ['1', '0', null] };
export const quadrant = (deg) => { const g = norm(deg); return g % 90 === 0 ? 0 : Math.floor(g / 90) + 1; };

// Trả { sin, cos, tan } dạng chuỗi đúng; tan = null khi không xác định; null nếu không phải góc đặc biệt
export function exactTrig(deg) {
  const g = norm(deg), ref = g <= 90 ? g : g <= 180 ? 180 - g : g <= 270 ? g - 180 : 360 - g, row = REF[ref];
  if (!row) return null;
  const s = g > 180 ? -1 : 1, c = g > 90 && g < 270 ? -1 : 1;
  const signed = (v, k) => (v == null || v === '0' || k > 0 ? v : `−${v}`);
  return { sin: signed(row[0], s), cos: signed(row[1], c), tan: signed(row[2], s * c) };
}
export const values = (deg) => { const t = (deg * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t); return { sin: s, cos: c, tan: Math.abs(c) < 1e-9 ? null : s / c }; };

export const SPECIAL = [0, 30, 45, 60, 90, 180, 270, 360];
const SNAPS = Array.from({ length: 25 }, (_, i) => i * 15).filter((g) => g % 30 === 0 || g % 45 === 0);
export const snap = (deg, tol = 3) => SNAPS.find((g) => Math.abs(g - deg) <= tol) ?? Math.round(deg);

// y = A·sin(Bx + C), với C = cTwelfths·π/12
export function wave(A, B, cTwelfths) {
  const C = (cTwelfths * Math.PI) / 12, halfB = Math.round(B * 2);
  return {
    f: (x) => A * Math.sin(B * x + C),
    amplitude: Math.abs(A),
    period: B ? (2 * Math.PI) / Math.abs(B) : null,
    periodText: B ? piFrac(4, Math.abs(halfB)) : null, // 2π/|B| = 4π/|2B|
    shift: B ? -C / B : null,
    shiftText: B ? piFrac(-cTwelfths * Math.sign(halfB), 6 * Math.abs(halfB)) : null // −C/B
  };
}
