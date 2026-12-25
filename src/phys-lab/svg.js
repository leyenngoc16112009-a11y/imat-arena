// Tiện ích vẽ SVG 2D dùng chung cho bảng đồ thị và hình dự phòng.
export const n1 = (x) => Math.round(x * 10) / 10;
export const num = (x, d = 0) => (x === Infinity ? '∞' : (Object.is(Number(x.toFixed(d)), -0) ? 0 : x).toFixed(d).replace('.', ',').replace('-', '−'));
export const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" class="pp-svg" role="img" aria-label="${label}">${body}</svg>`;
export const text = (x, y, s, cls = '', anchor = 'middle', fill = '') => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" class="${cls}"${fill ? ` style="fill:${fill}"` : ''}>${s}</text>`;
export const line = (x1, y1, x2, y2, color = 'var(--text-secondary)', w = 1.5, extra = '') => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${color}" stroke-width="${w}" ${extra}/>`;
export function arrow(x, y, dx, dy, color, w = 3) {
  const l = Math.hypot(dx, dy); if (l < 3) return '';
  const k = Math.min(10, l * 0.6), ux = dx / l, uy = dy / l, X = x + dx, Y = y + dy, b = (s) => `${n1(X - ux * k - uy * k * 0.55 * s)} ${n1(Y - uy * k + ux * k * 0.55 * s)}`;
  return `<path d="M${n1(x)} ${n1(y)}L${n1(X)} ${n1(Y)}M${b(1)}L${n1(X)} ${n1(Y)}L${b(-1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
export const path = (pts, color, w = 2, extra = '') => `<path d="M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
// Hệ trục: trả hàm đổi toạ độ và phần nền lưới
export function axes({ x0 = 48, y0 = 26, w, h, xmax, ymax, xl, yl, nx = 4, ny = 4 }) {
  const X = (v) => x0 + (v / xmax) * w, Y = (v) => y0 + h - (v / ymax) * h;
  let g = '';
  for (let i = 1; i <= nx; i++) { const v = (xmax * i) / nx; g += line(X(v), y0, X(v), y0 + h, 'var(--border-color)', 1) + text(X(v), y0 + h + 15, num(v), 'pp-tick'); }
  for (let i = 1; i <= ny; i++) { const v = (ymax * i) / ny; g += line(x0, Y(v), x0 + w, Y(v), 'var(--border-color)', 1) + text(x0 - 5, Y(v) + 4, num(v, ymax < 1 ? 4 : 0), 'pp-tick', 'end'); }
  g += `<path d="M${x0} ${y0}V${y0 + h}H${x0 + w}" fill="none" stroke="var(--text-primary)" stroke-width="1.8"/>` + text(x0 + w, y0 + h + 30, xl, 'pp-tick', 'end') + text(4, y0 - 13, yl, 'pp-tick', 'start');
  return { X, Y, g };
}
// Thanh năng lượng: rows = [[nhãn, giá trị, màu]], tổng = total
export function bars(rows, total, label) {
  const body = rows.map(([name, v, c], i) => { const y = 8 + i * 30, w = total > 0 ? Math.max(0, Math.min(1, v / total)) * 270 : 0; return `${text(8, y + 15, name, '', 'start')}<rect x="210" y="${y}" width="270" height="20" rx="5" fill="var(--bg-subtle)" stroke="var(--border-color)"/><rect x="210" y="${y}" width="${n1(w)}" height="20" rx="5" fill="${c}"/>${text(488, y + 15, `${num(v, total < 100 ? 1 : 0)} J`, 'pp-tick', 'start')}`; }).join('');
  return svg(560, rows.length * 30 + 10, body, label);
}
