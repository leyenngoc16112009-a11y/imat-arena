import { projectile } from '../lib/mech.js';
import { num, svg, text, line, path, arrow, bars } from '../svg.js';

export const calc = (s, t = s.clock) => projectile({ v0: s.v0, an: s.an, m: s.m, t });
export const arc = (s, an, n = 60) => { const T = projectile({ v0: s.v0, an }).T; return Array.from({ length: n + 1 }, (_, i) => { const p = projectile({ v0: s.v0, an, t: (T * i) / n }); return [p.x, p.y]; }); };
function side(s) {
  const c = calc(s), X = (x) => 40 + x * 7.6, Y = (y) => 260 - y * 7.6;
  let g = line(30, 260, 550, 260, 'var(--text-primary)', 2);
  for (const x of [10, 20, 30, 40, 50, 60]) g += line(X(x), 256, X(x), 264) + text(X(x), 278, `${x} m`, 'pp-tick');
  if (Math.abs(s.an - 45) > 0.5) g += path(arc(s, 90 - s.an).map(([x, y]) => [X(x), Y(y)]), 'var(--text-secondary)', 1.8, 'stroke-dasharray="4 6"');
  g += path(arc(s, s.an).map(([x, y]) => [X(x), Y(y)]), '#F59E0B', 2.5);
  const x = X(c.x), y = Y(c.y);
  g += `<circle cx="${x}" cy="${y}" r="8" fill="#D9A441" stroke="#3B2A08"/>` + arrow(x, y, c.vx * 3, 0, '#0EA5E9', 4) + arrow(x, y, 0, c.land ? 0 : -c.vy * 3, '#A855F7', 4) + text(x + c.vx * 3 + 12, y + 4, 'vx') + text(x - 14, y - c.vy * 3, 'vy');
  return svg(560, 290, g, 'Quỹ đạo ném xiên');
}
export default {
  id: 'projectile', animated: true,
  state: () => ({ an: 30, v0: 20, m: 1, clock: 0.5 }),
  controls: [
    { k: 'an', type: 'range', label: ['Góc ném θ', 'Launch angle'], min: 10, max: 80, step: 1, fmt: (v) => `${v}° (góc phụ ${90 - v}°)` },
    { k: 'v0', type: 'range', label: ['Vận tốc đầu v₀', 'Launch speed'], min: 10, max: 25, step: 1, fmt: (v) => `${v} m/s` },
    { k: 'm', type: 'range', label: ['Khối lượng m', 'Mass'], min: 0.5, max: 10, step: 0.5, fmt: (v) => `${num(v, 1)} kg` },
    { act: 'again', type: 'btn', label: ['Ném lại', 'Launch again'], run(s) { s.clock = 0; s.playing = true; } }
  ],
  set(s) { s.clock = s.playing ? 0 : calc(s, 0).T * 0.3; },
  step(s, dt) { s.clock += dt; if (s.clock > calc(s).T + 1.2) s.clock = 0; },
  readouts(s) {
    const c = calc(s);
    return [['v_x (không đổi)', 'constant', `${num(c.vx, 1)} m/s`], ['v_y', 'vertical', `${num(c.vy, 1)} m/s`], ['Độ cao cực đại H', 'Max height', `${num(c.H, 1)} m`], ['Tầm xa R', 'Range', `${num(c.R, 1)} m`], ['Thời gian bay T', 'Flight time', `${num(c.T, 2)} s`]];
  },
  status: (s) => (s.an === 45 ? ['θ = 45°: tầm xa lớn nhất.', 'θ = 45° gives the maximum range.'] : [`Đường nét đứt ${90 - s.an}° có cùng tầm xa R nhưng khác H và thời gian bay.`, `The dashed ${90 - s.an}° arc has the same R but a different H and flight time.`]),
  panel(s, i) {
    const c = calc(s);
    return `<h3>${i('Năng lượng khi bay', 'Energy in flight')}</h3>${bars([[i('Động năng E_k', 'Kinetic'), c.Ek, '#0EA5E9'], [i('Thế năng E_p', 'Potential'), c.Ep, '#22C55E']], c.E, i('Biểu đồ năng lượng', 'Energy bars'))}`;
  },
  flat: side,
  scene: () => import('../scenes/projectile.js')
};
