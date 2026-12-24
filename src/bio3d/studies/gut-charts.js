// Máy đo pH, đường tiêu hóa / hấp thu và bảng hormone của viên thức ăn (SVG chuỗi).
import { frame, axes, curve, dot, line, text, svg, f1 } from '../charts.js';
import { PH, STAGE_VI, stageOf, digest, absorbed, hormones } from './gut-physio.js';

export function phMeter(s) {
  const i = stageOf(s.pos), ph = PH[i], x = (v) => 14 + (v / 14) * 312;
  const cells = Array.from({ length: 14 }, (_, k) => `<rect x="${f1(x(k))}" y="40" width="${f1(312 / 14 + 0.5)}" height="22" fill="hsl(${Math.round((k / 13) * 270)} 65% 52%)"/>`).join('');
  const ticks = [0, 2, 4, 6, 7, 8, 10, 14].map((v) => text(x(v), 78, v, 't', 'middle')).join('');
  return `<svg viewBox="0 0 340 108" role="img" aria-label="pH tại ${STAGE_VI[i]}: ${ph}">${cells}${ticks}<path d="M${f1(x(ph))},38l-7,-11h14z" fill="currentColor"/>${text(170, 18, `${STAGE_VI[i]} · pH ${ph}`, 'tb', 'middle')}${text(x(2), 100, '▲ dạ dày 2', 'ta', 'middle')}${text(x(8), 100, '▲ tá tràng 8', 'tk', 'middle')}</svg>`;
}
const X = Array.from({ length: 51 }, (_, i) => i / 10);
export function digestChart(s) {
  const f = frame({ x: [0, 5], y: [0, 100], h: 190, r: 26 }), m = s.macro, p = s.patho, pos = Math.min(5, s.pos);
  return svg(f, axes(f, [[0, 'miệng'], [2, 'dạ dày'], [3, 'tá tr.'], [4, 'ruột non'], [5, 'đại tr.']], [[0, '0'], [50, '50'], [100, '100']], '', '%')
    + (p === 'normal' ? '' : curve(f, X.map((x) => [x, digest(m, x)]), 'c0'))
    + curve(f, X.map((x) => [x, digest(m, x, p)]), 'c1') + curve(f, X.map((x) => [x, absorbed(m, x, p)]), 'cPost')
    + line(f, pos, 0, pos, 100, 'cur', '3 3') + dot(f, pos, digest(m, pos, p)) + text(f.l + 6, 22, 'đã tiêu hóa', 'tb') + text(f.l + 6, 37, 'đã hấp thu', 'tp') + (p === 'normal' ? '' : text(f.l + 6, 52, '- - bình thường')), 'Phần trăm đã tiêu hóa và hấp thu dọc ống tiêu hóa');
}
const H = [['gastrin', 'Gastrin', 'G (dạ dày) → HCl ↑'], ['secretin', 'Secretin', 'S (tá tràng) → tụy tiết HCO₃⁻'], ['cck', 'CCK', 'I (tá tràng) → mật + enzyme tụy']];
export function hormonePanel(s) {
  const h = hormones(s.macro === 'all' ? 'protein' : s.macro, s.pos);
  return `<svg viewBox="0 0 340 138" role="img" aria-label="Hormone đang tiết">${H.map(([k, name, what], i) => { const y = 6 + i * 45, v = h[k]; return `<rect x="4" y="${y}" width="332" height="39" rx="8" fill="${v ? '#F2C14E' : 'none'}" fill-opacity="${v === 2 ? 0.38 : 0.16}" stroke="currentColor" stroke-opacity="${v ? 0.8 : 0.22}"/>${text(14, y + 17, `${v === 2 ? '●●' : v ? '●○' : '○○'} ${name}`, v ? 'tb' : 't')}${text(14, y + 32, what)}`; }).join('')}</svg>`;
}
