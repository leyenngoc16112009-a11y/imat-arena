// Xác suất hai biến cố, Bayes theo số người, hình học Venn và đếm nPr / nCr. Thuần toán, không DOM.
const round = (x) => Math.round(x * 1e6) / 1e6;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const bounds = (pa, pb) => ({ lo: round(Math.max(0, pa + pb - 1)), hi: round(Math.min(pa, pb)) });
export const clampJoint = (pa, pb, pab) => { const { lo, hi } = bounds(pa, pb); return clamp(pab, lo, hi); };

export function events(pa, pb, pab) {
  const or = round(pa + pb - pab);
  return {
    or, and: pab, notA: round(1 - pa), onlyA: round(pa - pab), onlyB: round(pb - pab), none: round(1 - or),
    AgB: pb ? pab / pb : null, BgA: pa ? pab / pa : null,
    independent: Math.abs(pab - pa * pb) < 5e-4, exclusive: pab < 5e-4
  };
}

// total người; sick người bệnh; sens, fpr là tỉ lệ 0..1. Số người được làm tròn, exact là giá trị Bayes chưa làm tròn.
export function screening(sick, sens, fpr, total = 1000) {
  const healthy = total - sick, tp = Math.round(sick * sens), fp = Math.round(healthy * fpr), positive = tp + fp;
  const exactPos = sick * sens + healthy * fpr;
  const whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
  return {
    total, sick, healthy, tp, fn: sick - tp, fp, tn: healthy - fp, positive,
    ppv: positive ? tp / positive : null, sensitivity: sick ? tp / sick : null, exact: exactPos ? (sick * sens) / exactPos : null,
    rounded: !whole(sick * sens) || !whole(healthy * fpr)
  };
}

const lens = (d, a, b) => {
  if (d >= a + b) return 0;
  if (d <= Math.abs(a - b)) return Math.PI * Math.min(a, b) ** 2;
  const p = Math.acos(clamp((d * d + a * a - b * b) / (2 * d * a), -1, 1)), q = Math.acos(clamp((d * d + b * b - a * a) / (2 * d * b), -1, 1));
  return a * a * (p - Math.sin(2 * p) / 2) + b * b * (q - Math.sin(2 * q) / 2);
};
// Hai hình tròn có diện tích và phần giao tỉ lệ đúng với xác suất (R: bán kính ứng với P = 1)
export function venn(pa, pb, pab, R) {
  const ra = R * Math.sqrt(pa), rb = R * Math.sqrt(pb), goal = Math.PI * R * R * pab;
  let lo = Math.abs(ra - rb), hi = ra + rb, d;
  if (pab < 5e-4) d = hi + 6;
  else if (pab > Math.min(pa, pb) - 5e-4) d = lo;
  else for (let i = 0; i < 50; i++) { d = (lo + hi) / 2; if (lens(d, ra, rb) > goal) lo = d; else hi = d; }
  const left = Math.min(-ra, d - rb), right = Math.max(ra, d + rb), ax = -(left + right) / 2;
  return { ra, rb, ax, bx: ax + d, overlap: lens(d, ra, rb) / (Math.PI * R * R) };
}

export const fact = (n) => (n < 2 ? 1 : n * fact(n - 1));
export const nPr = (n, r) => fact(n) / fact(n - r);
export const nCr = (n, r) => nPr(n, r) / fact(r);
export const combos = (s, r) => (r === 0 ? [[]] : s.flatMap((x, i) => combos(s.slice(i + 1), r - 1).map((c) => [x, ...c])));
export const perms = (s) => (s.length < 2 ? [s] : s.flatMap((x, i) => perms([...s.slice(0, i), ...s.slice(i + 1)]).map((p) => [x, ...p])));
