// Số đúng dạng Σ (phân số)·π^p·√n, đủ cho hình học không gian và Oxy. Không phụ thuộc DOM.
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const rat = (n, d = 1) => { const g = gcd(n, d), s = d < 0 ? -1 : 1; return [(s * n) / g, (s * d) / g]; };
const radd = ([a, b], [c, d]) => rat(a * d + c * b, b * d);
const rmul = ([a, b], [c, d]) => rat(a * c, b * d);

// Phân số của một số thực (liên phân số): nhận đúng 1/3, 25/12, 1/650… thay vì làm tròn thập phân
function toRat(x) {
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0, v = x;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(v);
    [h0, h1] = [h1, a * h1 + h0]; [k0, k1] = [k1, a * k1 + k0];
    if (Math.abs(x - h1 / k1) <= 1e-12 * Math.abs(x) || k1 > 1e6) break;
    v = 1 / (v - a);
  }
  return rat(h1, k1);
}

export class Ex {
  constructor(terms = []) {
    this.terms = new Map();
    for (const [c, p, n] of terms) this.#push(c, p, n);
  }
  #push(c, p, n) {
    const key = `${p}|${n}`, old = this.terms.get(key), sum = old ? radd(old[0], c) : c;
    if (sum[0]) this.terms.set(key, [sum, p, n]); else this.terms.delete(key);
  }
  list() { return [...this.terms.values()]; }
  add(o) { return new Ex([...this.list(), ...ex(o).list()]); }
  sub(o) { return this.add(ex(o).mul(-1)); }
  mul(o) {
    const out = [];
    for (const [c, p, n] of this.list()) for (const [d, q, m] of ex(o).list()) {
      const g = gcd(n, m); // √n·√m = g·√(nm/g²) khi n, m không còn thừa số chính phương
      out.push([rmul(rmul(c, d), [g, 1]), p + q, (n / g) * (m / g)]);
    }
    return new Ex(out);
  }
  num() { return this.list().reduce((s, [[a, b], p, n]) => s + (a / b) * Math.PI ** p * Math.sqrt(n), 0); }
  toString() {
    const parts = this.list().sort((x, y) => y[1] - x[1] || x[2] - y[2]).map(([[a, b], p, n]) => {
      const sym = `${p > 0 ? (p > 1 ? 'π²' : 'π') : ''}${n > 1 ? `√${n}` : ''}`, m = Math.abs(a);
      let top = `${m === 1 && sym ? '' : m}${sym}`;
      let bottom = `${b > 1 ? b : ''}${p < 0 ? 'π' : ''}`;
      if (b > 1 && p < 0) bottom = `(${bottom})`;
      return { neg: a < 0, s: bottom ? `${top}/${bottom}` : top };
    });
    if (!parts.length) return '0';
    return parts.map((t, i) => (i ? (t.neg ? ' − ' : ' + ') : t.neg ? '−' : '') + t.s).join('');
  }
}

// Số thập phân ngắn (bước thanh trượt, lưới bắt điểm) → phân số đúng
export const ex = (x) => (x instanceof Ex ? x : new Ex([[toRat(x), 0, 1]]));
export const frac = (a, b = 1) => new Ex([[rat(a, b), 0, 1]]);
export const PI = new Ex([[[1, 1], 1, 1]]);
export const INV_PI = new Ex([[[1, 1], -1, 1]]);
// √x với x ≥ 0; trả null nếu số quá lớn để rút gọn đúng
export function sqrt(x) {
  const [a, b] = toRat(x);
  let n = a * b;
  if (n < 0 || n > 1e12) return null;
  if (!n) return new Ex();
  let out = 1;
  for (let k = 2; k * k <= n; k++) while (n % (k * k) === 0) { n /= k * k; out *= k; }
  return new Ex([[rat(out, b), 0, n]]);
}

export const dec = (x, d = 2) => String(Number(x.toFixed(d)) || 0).replace('.', ',').replace('-', '−');
// "25π ≈ 78,54"; số nguyên hoặc thập phân ngắn thì chỉ ghi một lần
export function both(v) {
  if (!(v instanceof Ex)) return dec(v);
  const s = v.toString(), d = dec(v.num());
  // Kích thước lẻ (ví dụ h suy ra từ l) cho phân số vô nghĩa: chỉ ghi số gần đúng
  if (v.list().some(([[a, b], , n]) => b > 200 || Math.abs(a) > 1e6 || n > 1e5)) return `≈ ${d}`;
  if (/[π√]/.test(s)) return `${s} ≈ ${d}`;
  return s.includes('/') ? `${s} = ${d}` : d;
}
