// Biểu đồ mini bằng SVG chuỗi (không phụ thuộc three.js). Màu và chữ lấy từ lớp CSS .h3-chart trong style.js.
export const f1 = (n) => String(Math.round(n * 10) / 10);
export function frame({ w = 340, h = 200, l = 40, r = 12, t = 12, b = 28, x, y }) {
  const [x0, x1] = x, [y0, y1] = y;
  return { w, h, l, r, t, b, x0, x1, y0, y1, sx: (v) => l + ((v - x0) / (x1 - x0)) * (w - l - r), sy: (v) => t + (1 - (v - y0) / (y1 - y0)) * (h - t - b) };
}
export const text = (x, y, s, cls = 't', anchor = 'start') => `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}">${s}</text>`;
export const line = (f, x1, y1, x2, y2, cls = 'g', dash = '') => `<line class="${cls}" x1="${f1(f.sx(x1))}" y1="${f1(f.sy(y1))}" x2="${f1(f.sx(x2))}" y2="${f1(f.sy(y2))}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
export const curve = (f, pts, cls) => `<path class="${cls}" fill="none" d="M${pts.map(([x, y]) => `${f1(f.sx(x))},${f1(f.sy(y))}`).join('L')}"/>`;
export const dot = (f, x, y, cls = 'm', r = 4.5) => `<circle class="${cls}" cx="${f1(f.sx(x))}" cy="${f1(f.sy(y))}" r="${r}"/>`;
// Trục: xt, yt = [[giá trị, nhãn]]
export function axes(f, xt, yt, xName = '', yName = '') {
  return yt.map(([v, s]) => line(f, f.x0, v, f.x1, v) + text(f.l - 5, f.sy(v) + 4, s, 't', 'end')).join('') + xt.map(([v, s]) => text(f.sx(v), f.h - f.b + 15, s, 't', 'middle')).join('')
    + (xName ? text(f.l + (f.w - f.l - f.r) / 2, f.h - 2, xName, 't', 'middle') : '') + (yName ? text(3, f.t - 1, yName, 't') : '');
}
export const svg = (f, body, label) => `<svg viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
