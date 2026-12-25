// Hàm số, đạo hàm, nguyên hàm, tiệm cận, cực trị, điểm uốn, tích phân có dấu và diện tích. Thuần toán, không DOM.
const PI = Math.PI;
const n = (v) => String(Number(Math.abs(v).toFixed(2))).replace('.', ',');
const signed = (v) => (v < 0 ? `−${n(v)}` : n(v));
export function poly(terms) {
  let out = '';
  for (const [c, v] of terms) {
    if (Math.abs(c) < 1e-9) continue;
    const body = v && Math.abs(Math.abs(c) - 1) < 1e-9 ? v : `${n(c)}${v}`;
    out += out ? ` ${c < 0 ? '−' : '+'} ${body}` : `${c < 0 ? '−' : ''}${body}`;
  }
  return out || '0';
}
const coef = (c) => (c === 1 ? '' : c === -1 ? '−' : signed(c));
const trigC = (c) => (!c ? '' : ` ${c < 0 ? '−' : '+'} ${Math.abs(c) === 12 ? '' : `${Math.abs(c)}·`}π${Math.abs(c) === 12 ? '' : '/12'}`);
const phase = (p) => (p.c * PI) / 12;
// Các nghiệm Bx + C = first + kπ nằm trong [lo, hi]
const lattice = (B, C, first, lo, hi) => {
  if (!B) return [];
  const [u, v] = [B * lo + C, B * hi + C].sort((x, y) => x - y), out = [];
  for (let k = Math.ceil((u - first) / PI - 1e-9); first + k * PI <= v + 1e-9; k++) out.push((first + k * PI - C) / B);
  return out.sort((x, y) => x - y);
};
const none = { extrema: [], inflections: [] };

export const PRESETS = {
  quad: {
    vi: 'Bậc hai', en: 'Quadratic', params: [['a', -3, 3, 0.5], ['b', -5, 5, 0.5], ['c', -5, 5, 0.5]], def: { a: 1, b: -2, c: -3 }, start: { x0: 3, x1: -2, x2: 4 },
    f: (x, p) => p.a * x * x + p.b * x + p.c, d: (x, p) => 2 * p.a * x + p.b, F: (x, p) => (p.a * x ** 3) / 3 + (p.b * x * x) / 2 + p.c * x,
    text: (p) => poly([[p.a, 'x²'], [p.b, 'x'], [p.c, '']]), dtext: (p) => poly([[2 * p.a, 'x'], [p.b, '']]),
    features: (p) => (p.a ? { extrema: [{ x: -p.b / (2 * p.a), type: p.a > 0 ? 'min' : 'max' }], inflections: [] } : none)
  },
  cubic: {
    vi: 'Bậc ba', en: 'Cubic', params: [['a', -2, 2, 0.5], ['b', -3, 3, 0.5], ['c', -5, 5, 0.5]], def: { a: 0.5, b: 0, c: -2 }, start: { x0: -1, x1: -2, x2: 2 },
    f: (x, p) => p.a * x ** 3 + p.b * x * x + p.c * x, d: (x, p) => 3 * p.a * x * x + 2 * p.b * x + p.c, F: (x, p) => (p.a * x ** 4) / 4 + (p.b * x ** 3) / 3 + (p.c * x * x) / 2,
    text: (p) => poly([[p.a, 'x³'], [p.b, 'x²'], [p.c, 'x']]), dtext: (p) => poly([[3 * p.a, 'x²'], [2 * p.b, 'x'], [p.c, '']]),
    features(p) {
      if (!p.a) return p.b ? { extrema: [{ x: -p.c / (2 * p.b), type: p.b > 0 ? 'min' : 'max' }], inflections: [] } : none;
      const disc = 4 * p.b * p.b - 12 * p.a * p.c, at = (s) => (-2 * p.b + s * Math.sqrt(disc)) / (6 * p.a);
      // f′ đổi dấu chỉ khi Δ > 0; nghiệm kép là điểm uốn có tiếp tuyến ngang
      const extrema = disc > 1e-9 ? [-1, 1].map((s) => ({ x: at(s), type: s > 0 ? 'min' : 'max' })).sort((u, v) => u.x - v.x) : [];
      return { extrema, inflections: [-p.b / (3 * p.a)] };
    }
  },
  rational: {
    vi: 'Phân thức', en: 'Rational (ax+b)/(cx+d)', params: [['a', -5, 5, 0.5], ['b', -5, 5, 0.5], ['c', -3, 3, 0.5], ['d', -5, 5, 0.5]], def: { a: 2, b: 1, c: 1, d: -1 }, start: { x0: 3, x1: 2, x2: 5 },
    f: (x, p) => { const den = p.c * x + p.d; return Math.abs(den) < 1e-12 ? NaN : (p.a * x + p.b) / den; },
    d: (x, p) => { const den = p.c * x + p.d; return Math.abs(den) < 1e-12 ? NaN : (p.a * p.d - p.b * p.c) / (den * den); },
    F: (x, p) => (p.c ? (p.a / p.c) * x + ((p.b * p.c - p.a * p.d) / (p.c * p.c)) * Math.log(Math.abs(p.c * x + p.d)) : ((p.a * x * x) / 2 + p.b * x) / p.d),
    text: (p) => `(${poly([[p.a, 'x'], [p.b, '']])}) / (${poly([[p.c, 'x'], [p.d, '']])})`,
    dtext: (p) => `${signed(p.a * p.d - p.b * p.c)} / (${poly([[p.c, 'x'], [p.d, '']])})²`,
    features: () => none,
    invalid: (p) => !p.c && !p.d,
    // Tử và mẫu tỉ lệ (ad = bc) thì chỉ là hàm hằng bị khoét một lỗ, không có tiệm cận đứng
    hole: (p) => (p.c && Math.abs(p.a * p.d - p.b * p.c) < 1e-9 ? { x: -p.d / p.c, y: p.a / p.c } : null),
    vertical: (p) => (p.c && Math.abs(p.a * p.d - p.b * p.c) > 1e-9 ? -p.d / p.c : null),
    horizontal: (p) => (p.c && Math.abs(p.a * p.d - p.b * p.c) > 1e-9 ? p.a / p.c : null)
  },
  exp: {
    vi: 'Mũ', en: 'Exponential a·e^(bx)', params: [['a', -3, 3, 0.5], ['b', -1.5, 1.5, 0.25]], def: { a: 1, b: 0.5 }, start: { x0: 2, x1: 0, x2: 3 },
    f: (x, p) => p.a * Math.exp(p.b * x), d: (x, p) => p.a * p.b * Math.exp(p.b * x), F: (x, p) => (p.b ? (p.a / p.b) * Math.exp(p.b * x) : p.a * x),
    text: (p) => (!p.a ? '0' : !p.b ? signed(p.a) : `${coef(p.a)}e^(${coef(p.b)}x)`), dtext: (p) => (!p.a || !p.b ? '0' : `${coef(p.a * p.b)}e^(${coef(p.b)}x)`),
    features: () => none, horizontal: (p) => (p.a && p.b ? 0 : null)
  },
  log: {
    vi: 'Lôgarit', en: 'Logarithm ln(x−h)', params: [['h', -4, 3, 0.5]], def: { h: 0 }, start: { x0: 2, x1: 0.5, x2: 4 },
    f: (x, p) => (x > p.h ? Math.log(x - p.h) : NaN), d: (x, p) => (x > p.h ? 1 / (x - p.h) : NaN), F: (x, p) => (x > p.h ? (x - p.h) * Math.log(x - p.h) - (x - p.h) : 0),
    text: (p) => `ln(${poly([[1, 'x'], [-p.h, '']])})`, dtext: (p) => `1 / (${poly([[1, 'x'], [-p.h, '']])})`,
    features: () => none, min: (p) => p.h, open: true, vertical: (p) => p.h
  },
  sqrt: {
    vi: 'Căn bậc hai', en: 'Square root √(x−h)', params: [['h', -4, 3, 0.5]], def: { h: -1 }, start: { x0: 3, x1: 0, x2: 4 },
    f: (x, p) => (x >= p.h ? Math.sqrt(x - p.h) : NaN), d: (x, p) => (x > p.h ? 0.5 / Math.sqrt(x - p.h) : NaN), F: (x, p) => (2 / 3) * Math.max(0, x - p.h) ** 1.5,
    text: (p) => `√(${poly([[1, 'x'], [-p.h, '']])})`, dtext: (p) => `1 / (2√(${poly([[1, 'x'], [-p.h, '']])}))`,
    features: () => none, min: (p) => p.h
  },
  trig: {
    vi: 'Lượng giác', en: 'Trigonometric A·sin(Bx+C)', params: [['a', -4, 4, 0.5], ['b', -3, 3, 0.5], ['c', -12, 12, 1]], def: { a: 2, b: 1, c: 0 }, start: { x0: 1, x1: 0, x2: 5 },
    f: (x, p) => p.a * Math.sin(p.b * x + phase(p)), d: (x, p) => p.a * p.b * Math.cos(p.b * x + phase(p)),
    F: (x, p) => (p.b ? (-p.a / p.b) * Math.cos(p.b * x + phase(p)) : p.a * Math.sin(phase(p)) * x),
    text: (p) => (!p.a ? '0' : `${coef(p.a)}sin(${coef(p.b)}${p.b ? 'x' : ''}${trigC(p.c)})`),
    dtext: (p) => (!p.a || !p.b ? '0' : `${coef(p.a * p.b)}cos(${coef(p.b)}x${trigC(p.c)})`),
    features(p, lo, hi) {
      if (!p.a) return none;
      const extrema = lattice(p.b, phase(p), PI / 2, lo, hi).map((x) => ({ x, type: p.a * Math.sin(p.b * x + phase(p)) > 0 ? 'max' : 'min' }));
      return { extrema, inflections: lattice(p.b, phase(p), 0, lo, hi) };
    }
  }
};

export const domainMin = (id, p) => (PRESETS[id].min ? PRESETS[id].min(p) : -Infinity);

export function analyse(id, p, lo, hi) {
  const g = PRESETS[id], { extrema, inflections } = g.features(p, lo, hi), at = (x) => ({ x, y: g.f(x, p) }), inside = (x) => x >= lo && x <= hi;
  return {
    extrema: extrema.filter((e) => inside(e.x)).map((e) => ({ ...e, ...at(e.x) })),
    inflections: inflections.filter(inside).map(at),
    vertical: g.vertical?.(p) ?? null, horizontal: g.horizontal?.(p) ?? null, hole: g.hole?.(p) ?? null
  };
}

export function tangent(id, p, x0) {
  const g = PRESETS[id], y = g.f(x0, p), m = g.d(x0, p);
  return Number.isFinite(y) && Number.isFinite(m) ? { x: x0, y, m, n: y - m * x0 } : { x: x0, y, m: null, n: null };
}

function zeros(f, a, b) {
  const out = [], N = 600;
  let px = a, py = f(a);
  for (let i = 1; i <= N; i++) {
    const x = a + ((b - a) * i) / N, y = f(x);
    if (y === 0 && i < N) out.push(x);
    else if (Number.isFinite(py) && Number.isFinite(y) && py * y < 0) {
      let lo = px, hi = x;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
      out.push((lo + hi) / 2);
    }
    px = x; py = y;
  }
  return out;
}

// signed = F(x2) − F(x1); area = tổng |ΔF| giữa các nghiệm. status: 'ok' | 'domain' (ra ngoài miền) | 'diverges' (vượt tiệm cận đứng)
export function integral(id, p, x1, x2) {
  const g = PRESETS[id], a = Math.min(x1, x2), b = Math.max(x1, x2), bad = (status) => ({ status, signed: null, area: null, roots: [] });
  if (g.invalid?.(p) || a < domainMin(id, p) - 1e-9) return bad('domain');
  const v = id === 'rational' ? g.vertical(p) : null;
  if (v != null && v >= a - 1e-9 && v <= b + 1e-9) return bad('diverges');
  const hole = g.hole?.(p);
  // Lỗ khuyết bỏ được: hàm hằng a/c, tích phân vẫn xác định
  if (hole) { const s = hole.y * (x2 - x1); return { status: 'ok', signed: s, area: Math.abs(s), roots: [] }; }
  const roots = a < b ? zeros((x) => g.f(x, p), a, b) : [], cuts = [a, ...roots, b];
  const area = cuts.slice(1).reduce((s, x, i) => s + Math.abs(g.F(x, p) - g.F(cuts[i], p)), 0);
  return { status: 'ok', signed: g.F(x2, p) - g.F(x1, p), area, roots };
}
