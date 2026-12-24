// Sơ đồ 2D dự phòng khi không có WebGL: một sarcomere ở đúng mức co hiện tại.
import { bands, THICK, THIN, regime } from './sarcomere-physio.js';

export function sarcomereSvg(s) {
  const b = bands(s.c), U = 130, mid = 200, z = [mid - (b.L * U) / 2, mid + (b.L * U) / 2], a = (THICK * U) / 2;
  const ln = (x1, x2, y, color, w) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="${w}"/>`;
  const tx = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${t}</text>`;
  const thin = [40, 80, 120].map((y) => ln(z[0], z[0] + THIN * U, y, '#4FA9C9', 5) + ln(z[1] - THIN * U, z[1], y, '#4FA9C9', 5)).join('');
  const thick = [60, 100].map((y) => ln(mid - a, mid + a, y, '#B8475C', 11)).join('');
  return `<svg viewBox="0 0 400 210" role="img" aria-label="Sơ đồ sarcomere 2D">${thin}${thick}${z.map((x) => ln(x, x, 0, '', 0) + `<line x1="${x}" y1="28" x2="${x}" y2="132" stroke="currentColor" stroke-width="4"/>` + tx(x, 20, 'Z')).join('')}<line x1="${mid}" y1="50" x2="${mid}" y2="112" stroke="#9C6BC0" stroke-width="3"/>${tx(mid, 20, 'M')}
<rect x="${mid - a}" y="145" width="${2 * a}" height="8" fill="#35D07F"/>${tx(mid, 168, `A ${b.A.toFixed(2)} µm (không đổi)`)}
${[z[0], mid + a].map((x) => `<rect x="${x}" y="145" width="${(b.I / 2) * U}" height="8" fill="#FF9F1C"/>`).join('')}${tx(mid, 188, `I ${b.I.toFixed(2)} µm · H ${b.H.toFixed(2)} µm (ngắn lại khi co)`)}${tx(mid, 206, { contract: 'Đang co', relax: 'Không có Ca²⁺: giãn', rigor: 'ATP = 0: cầu ngang khóa' }[regime(s)])}</svg>`;
}
