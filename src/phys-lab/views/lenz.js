import { flux, emf } from '../lib/em.js';
import { num, svg, text, line, path, arrow } from '../svg.js';

export const TOP = 6, FULL = 16;
const clock = () => performance.now();
// Vận tốc nam châm lúc này (dương: đi lên)
export function velocity(s) {
  if (clock() - s.moved < 150) return s.vy;
  return s.playing && !s.held ? -s.speed : 0;
}
export function drive(s, y) {
  const t = clock(), dt = Math.min(0.2, Math.max(0.016, (t - (s.moved || t - 50)) / 1000)), to = Math.max(-TOP, Math.min(TOP, y));
  s.vy = Math.max(-8, Math.min(8, (to - s.y) / dt)); s.y = to; s.moved = t; s.playing = false;
}
export const now = (s) => { const v = velocity(s); return { v, phi: flux(s.y, s.m, s.turns), e: emf(s.y, v, s.m, s.turns) }; };
function graphs(s, i) {
  const c = now(s), X = (y) => 40 + ((TOP - y) / (2 * TOP)) * 320, ys = Array.from({ length: 97 }, (_, k) => TOP - k / 8);
  const plot = (top, f, max, color, name, val) => line(40, top + 55, 360, top + 55, 'var(--border-color)') + path(ys.map((y) => [X(y), top + 55 - (f(y) / max) * 48]), color, 2.5) + `<circle cx="${X(s.y)}" cy="${top + 55 - Math.max(-1, Math.min(1, val / max)) * 48}" r="5" fill="${color}"/>` + text(8, top + 14, name, '', 'start');
  const vy = c.v || -s.speed, phiMax = Math.abs(flux(0, 1, s.turns)) * 1.05;
  let g = plot(0, (y) => flux(y, s.m, s.turns), phiMax, '#A855F7', 'Φ', c.phi) + plot(115, (y) => emf(y, vy, s.m, s.turns), FULL, '#22C55E', 'ε', c.e);
  g += line(X(0), 4, X(0), 232, 'var(--text-secondary)', 1, 'stroke-dasharray="4 4"') + text(X(0), 248, i('giữa cuộn', 'coil centre'), 'pp-tick') + text(40, 248, i('trên', 'above'), 'pp-tick') + text(360, 248, i('dưới', 'below'), 'pp-tick');
  // điện kế số 0 ở giữa
  const a = (Math.max(-1, Math.min(1, c.e / FULL)) * 55 * Math.PI) / 180;
  g += `<path d="M410 150A80 80 0 0 1 540 150" fill="none" stroke="var(--text-primary)" stroke-width="2"/>` + line(475, 190, 475 + 85 * Math.sin(a), 190 - 85 * Math.cos(a), '#EF4444', 3) + `<circle cx="475" cy="190" r="5" fill="var(--text-primary)"/>` + text(415, 172, '−') + text(535, 172, '+') + text(475, 90, '0', 'pp-tick') + text(475, 220, i('Điện kế', 'Galvanometer'));
  return svg(560, 255, g, i('Từ thông, suất điện động và điện kế', 'Flux, EMF and galvanometer'));
}
function side(s) {
  const c = now(s), y = 150 - s.y * 20, top = s.m > 0 ? ['N', '#DC2626', 'S', '#2563EB'] : ['S', '#2563EB', 'N', '#DC2626'];
  let g = [-30, -15, 0, 15, 30].map((d) => `<ellipse cx="160" cy="${150 + d}" rx="55" ry="11" fill="none" stroke="#B8622F" stroke-width="4"/>`).join('');
  g += `<rect x="144" y="${y - 34}" width="32" height="34" fill="${top[1]}"/><rect x="144" y="${y}" width="32" height="34" fill="${top[3]}"/>${text(160, y - 12, top[0], '', 'middle', '#fff')}${text(160, y + 22, top[2], '', 'middle', '#fff')}`;
  if (Math.abs(c.e) > 0.2) g += arrow(250, 150 + Math.sign(c.e) * 30, 0, -Math.sign(c.e) * 60, '#22C55E', 5) + text(270, 155, 'B_ind', '', 'start');
  return svg(320, 300, g, 'Nam châm và cuộn dây');
}

export default {
  id: 'lenz', animated: true,
  state: () => ({ y: 4, vy: 0, moved: -1e9, m: -1, speed: 3, turns: 7 }),
  controls: [
    { k: 'm', type: 'seg', label: ['Cực hướng xuống', 'Pole facing the coil (from above)'], options: [[-1, 'Cực N xuống', 'N down'], [1, 'Cực S xuống', 'S down']] },
    { k: 'speed', type: 'range', label: ['Tốc độ hạ', 'Drop speed'], min: 1, max: 6, step: 0.5, fmt: (v) => `×${num(v, 1)}` },
    { k: 'turns', type: 'range', label: ['Số vòng N', 'Turns N'], min: 3, max: 10, step: 1 },
    { k: 'y', type: 'range', label: ['Vị trí nam châm (kéo)', 'Magnet position (drag)'], min: -TOP, max: TOP, step: 0.1, fmt: (v) => (v > 1.5 ? 'trên · above' : v < -1.5 ? 'dưới · below' : 'trong · inside') },
    { act: 'drop', type: 'btn', label: ['Thả từ trên xuống', 'Drop from the top'], run(s) { s.y = TOP; s.moved = -1e9; s.playing = true; } }
  ],
  set(s, k) { if (k === 'y') { const to = s.y; s.y = s.last ?? TOP; drive(s, to); } s.last = s.y; },
  busy: (s) => clock() - s.moved < 250,
  step(s, dt) { s.y -= s.speed * dt; if (s.y < -TOP) s.y = TOP; s.last = s.y; },
  readouts(s) {
    const c = now(s), on = Math.abs(c.e) > 0.2, up = c.e > 0, move = Math.abs(c.v) > 0.1;
    return [['Từ thông |Φ|', 'Flux', num(Math.abs(c.phi), 2)], ['ε (tương đối)', 'EMF (relative)', num(c.e, 1)], ['B cảm ứng', 'Induced B', on ? (up ? '↑ lên · up' : '↓ xuống · down') : '0'], ['I nhìn từ trên', 'I seen from above', on ? (up ? '↺ CCW' : '↻ CW') : '0'], ['Lực lên nam châm', 'Force on magnet', on && move ? (c.v < 0 ? '↑ cản lại' : '↓ cản lại') : '0']];
  },
  status(s) {
    const c = now(s);
    if (Math.abs(c.v) < 0.1) return ['Nam châm đứng yên: Φ không đổi, ε = 0 dù Φ lớn.', 'Magnet at rest: flux is constant, so ε = 0 even when Φ is large.'];
    if (Math.abs(c.e) < 0.2) return ['Ở giữa cuộn hoặc quá xa: Φ gần như không đổi, ε ≈ 0.', 'At the coil centre or far away: flux barely changes, ε ≈ 0.'];
    return s.y * c.v < 0 ? ['Đi vào: |Φ| tăng → B cảm ứng NGƯỢC chiều B nam châm → cuộn dây đẩy.', 'Approaching: |Φ| rises → induced B opposes the magnet’s B → repulsion.'] : ['Đi ra: |Φ| giảm → B cảm ứng CÙNG chiều B nam châm → cuộn dây hút giữ lại.', 'Leaving: |Φ| falls → induced B supports the magnet’s B → attraction.'];
  },
  panel: graphs, flat: side,
  scene: () => import('../scenes/lenz.js')
};
