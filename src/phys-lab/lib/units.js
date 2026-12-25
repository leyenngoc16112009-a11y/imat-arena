// Kiểm tra đơn vị SI: quy mọi đơn vị về số mũ của (kg, m, s, A, K, mol) rồi so hai vế.
const BASE = ['kg', 'm', 's', 'A', 'K', 'mol'];
const DERIVED = {
  N: 'kg m s^-2', J: 'kg m^2 s^-2', W: 'kg m^2 s^-3', Pa: 'kg m^-1 s^-2', C: 'A s', V: 'kg m^2 s^-3 A^-1',
  ohm: 'kg m^2 s^-3 A^-2', T: 'kg s^-2 A^-1', Wb: 'kg m^2 s^-2 A^-1'
};
// expr: các đơn vị cách nhau bằng dấu cách, số mũ viết ^n. Ví dụ 'kg m^-3 m^3 s^-2'; '1' là không thứ nguyên.
export function dims(expr, sign = 1, out = {}) {
  for (const tok of String(expr).trim().split(/\s+/)) {
    if (!tok || tok === '1') continue;
    const [u, p = '1'] = tok.split('^'), e = Number(p) * sign;
    if (DERIVED[u]) dims(DERIVED[u], e, out);
    else if (BASE.includes(u)) out[u] = (out[u] || 0) + e;
    else throw new Error(`Đơn vị lạ: ${u}`);
  }
  return out;
}
export const sameUnit = (a, b) => { const x = dims(a), y = dims(b); return BASE.every((u) => (x[u] || 0) === (y[u] || 0)); };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
export const pretty = (expr) => String(expr).split(/\s+/).map((t) => t.replace('ohm', 'Ω').replace(/\^(-?\d+)/, (_, n) => [...n].map((c) => SUP[c]).join(''))).join('·');
export const baseForm = (expr) => { const d = dims(expr), s = BASE.filter((u) => d[u]).map((u) => (d[u] === 1 ? u : `${u}^${d[u]}`)).join(' '); return pretty(s || '1'); };
