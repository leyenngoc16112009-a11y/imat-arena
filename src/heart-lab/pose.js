// Tim 3D — mô hình thời gian và trường biến dạng (thuần toán, không phụ thuộc three.js).
// Thời gian và thể tích thất trái dùng cùng số liệu với mô phỏng 2D (public/heart-anatomy.js):
// chu kỳ 0,83 s ở 72 nhịp/phút, EDV 120 mL, ESV 50 mL. Biên độ co bóp là minh họa, không phải số đo.
export const T = 0.83, EDV = 120, ESV = 50;
export const PHASES = [
  { id: 'fill', from: 0, to: 0.35, en: 'Ventricular filling', vi: 'Đổ đầy thất', av: true, semi: false },
  { id: 'atrial', from: 0.35, to: 0.45, en: 'Atrial systole', vi: 'Nhĩ thu', av: true, semi: false },
  { id: 'isoc', from: 0.45, to: 0.5, en: 'Isovolumetric contraction', vi: 'Co đẳng tích', av: false, semi: false },
  { id: 'eject', from: 0.5, to: 0.75, en: 'Ventricular ejection', vi: 'Tống máu', av: false, semi: true },
  { id: 'isor', from: 0.75, to: 0.83, en: 'Isovolumetric relaxation', vi: 'Giãn đẳng tích', av: false, semi: false }
];
const VOLUME = [[0, 50], [0.06, 70], [0.12, 84], [0.2, 93], [0.35, 99], [0.4, 111], [0.45, 120], [0.5, 120], [0.55, 104], [0.6, 82], [0.67, 60], [0.75, 50], [0.83, 50]];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const wrap = (m) => ((m % T) + T) % T;
export const phaseAt = (m) => { const t = wrap(m); return PHASES.find((p) => t < p.to) || PHASES[4]; };

// Nội suy bậc ba đơn điệu, không vọt quá điểm đo
export const volumeAt = (() => {
  const p = VOLUME, n = p.length, h = [], d = [], g = [];
  for (let i = 0; i < n - 1; i++) { h.push(p[i + 1][0] - p[i][0]); d.push((p[i + 1][1] - p[i][1]) / h[i]); }
  for (let i = 0; i < n; i++) { const a = d[i ? i - 1 : n - 2], b = d[i < n - 1 ? i : 0]; g.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b)); }
  return (m) => {
    const t = wrap(m); let i = 0; while (i < n - 2 && t >= p[i + 1][0]) i++;
    const u = (t - p[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p[i][1] + (u3 - 2 * u2 + u) * h[i] * g[i] + (3 * u2 - 2 * u3) * p[i + 1][1] + (u3 - u2) * h[i] * g[i + 1];
  };
})();

// Mọi thứ trên màn hình (co bóp, van, chữ) đều suy ra từ một biến m.
// Van chuyển trong ~20 ms và luôn đóng hẳn trong hai pha đẳng tích.
export function cycleAt(m) {
  const t = wrap(m), phase = phaseAt(t), volume = volumeAt(t);
  return {
    m: t, phase, volume,
    ventricular: (EDV - volume) / (EDV - ESV),
    atrial: smooth(0.35, 0.43, t) * (1 - smooth(0.46, 0.6, t)),
    av: smooth(0, 0.025, t) * (1 - smooth(0.43, 0.45, t)),
    semi: smooth(0.5, 0.52, t) * (1 - smooth(0.73, 0.75, t))
  };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const TUNE = { squeeze: 10.9, radius: 2, falloff: 3.6, bellows: 1.6, descent: 0.9, atrial: 0.2, sigma: 2.1 };

// Một trường liên tục dùng chung cho mọi khối nên mạch vành, van, cơ nhú luôn dính vào thành tim.
//  thất: bóp quanh trục thất trái + thành tự do thất phải ép về vách + mặt phẳng van hạ về mỏm
//  nhĩ: co quanh tâm nhĩ phải và nhĩ trái
export function makePose({ apex, mitral, rv, ra, la }) {
  const ax = sub(mitral, apex), L = len(ax), a = ax.map((v) => v / L);
  const toRv = sub(rv, apex), sRv = dot(toRv, a), rd = toRv.map((v, i) => v - a[i] * sRv), rl = len(rd), dirRv = rd.map((v) => v / rl);
  return {
    apex, axis: a, length: L,
    ventricular(p) {
      const q = sub(p, apex), s = dot(q, a), r = q.map((v, i) => v - a[i] * s), R = len(r) || 1e-6;
      const w = 1 - smooth(L * 0.8, L * 1.25, s);
      const side = smooth(0, 0.7, dot(r, dirRv) / R);
      const inward = w * ((TUNE.squeeze * R) / (R ** TUNE.falloff + TUNE.radius ** TUNE.falloff) + TUNE.bellows * side * smooth(3, 5.6, R));
      const down = TUNE.descent * smooth(0, L, s) * (1 - smooth(L + 0.6, L + 5, s));
      return r.map((v, i) => -(v / R) * inward - a[i] * down);
    },
    atrial(p) {
      const o = [0, 0, 0];
      for (const c of [ra, la]) { const d = sub(p, c), k = TUNE.atrial * Math.exp(-dot(d, d) / (2 * TUNE.sigma ** 2)); for (let i = 0; i < 3; i++) o[i] -= d[i] * k; }
      return o;
    }
  };
}
