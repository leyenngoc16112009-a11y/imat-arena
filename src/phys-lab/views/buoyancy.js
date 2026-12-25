import { buoyancy, FLUIDS } from '../lib/fluid.js';
import { num, svg, text, line, arrow } from '../svg.js';

// Toạ độ chung với cảnh 3D: mặt thoáng y = 2, đáy y = −3,5, cạnh khối 2,4
export const SURF = 2, FLOOR = -3.5, A = 2.4;
export const calc = (s) => buoyancy(s.rho, FLUIDS[s.fluid]);
export const target = (s) => { const b = calc(s); return b.state === 'float' ? SURF + A / 2 - b.frac * A : b.state === 'sink' ? FLOOR + A / 2 : (SURF + FLOOR) / 2; };
export const COLOR = { oil: '#E5B94E', water: '#38BDF8', brine: '#2DD4BF' };
function side(s, i) {
  const b = calc(s), k = 38, Y = (y) => 150 - y * k, c = Y(s.y), a = A * k, h = 34 + Math.min(1, b.P / 20) * 60, fa = (h * b.FA) / b.P;
  let g = `<rect x="80" y="${Y(SURF)}" width="300" height="${Y(FLOOR) - Y(SURF)}" fill="${COLOR[s.fluid]}" opacity=".25"/>${line(80, Y(SURF), 380, Y(SURF), COLOR[s.fluid], 3)}<path d="M80 ${Y(3.6)}V${Y(FLOOR)}H380V${Y(3.6)}" fill="none" stroke="var(--text-primary)" stroke-width="2.5"/>`;
  g += `<rect x="${230 - a / 2}" y="${c - a / 2}" width="${a}" height="${a}" rx="4" fill="#D9A441" opacity=".85" stroke="#3B2A08" stroke-width="2"/>`;
  g += arrow(208, c, 0, h, '#EF4444', 5) + text(196, c + h, 'P', '', 'end') + arrow(252, c, 0, -fa, '#22C55E', 5) + text(264, c - fa + 6, 'F_A', '', 'start');
  if (b.N > 1e-9) g += arrow(230, c + a / 2, 0, -(h * b.N) / b.P, '#A855F7', 5) + text(240, c + a / 2 - 8, 'N', '', 'start');
  g += text(392, Y(SURF) + 4, `ρ_f = ${FLUIDS[s.fluid]}`, 'pp-tick', 'start') + text(8, 20, `${i('Chìm', 'Submerged')}: ${num(b.frac * 100)}%`, '', 'start') + `<rect x="8" y="28" width="12" height="100" fill="none" stroke="var(--text-primary)"/><rect x="8" y="${128 - b.frac * 100}" width="12" height="${b.frac * 100}" fill="${COLOR[s.fluid]}"/>`;
  return svg(470, 300, g, i('Vật trong chất lỏng', 'Object in fluid'));
}
export default {
  id: 'buoyancy', animated: true,
  state: () => ({ rho: 600, fluid: 'water', y: SURF + A / 2 - 0.6 * A, vy: 0 }),
  controls: [
    { k: 'fluid', type: 'seg', wide: true, label: ['Chất lỏng', 'Fluid'], options: [['oil', 'Dầu 800', 'Oil'], ['water', 'Nước 1000', 'Water'], ['brine', 'Nước muối 1200', 'Salt water']] },
    { k: 'rho', type: 'range', label: ['Khối lượng riêng vật', 'Object density'], min: 200, max: 2000, step: 50, fmt: (v) => `${v} kg/m³` }
  ],
  set(s) { if (!s.playing) { s.y = target(s); s.vy = 0; } },
  step(s, dt) { s.vy = (s.vy + (target(s) - s.y) * 14 * dt) * Math.exp(-3 * dt); s.y = Math.max(FLOOR + A / 2, s.y + s.vy * dt); },
  readouts(s) {
    const b = calc(s);
    return [['Trọng lượng P', 'Weight', `${num(b.P, 2)} N`], ['Lực đẩy F_A', 'Buoyant force', `${num(b.FA, 2)} N`], ['V_chìm / V', 'V_sub / V', b.state === 'float' ? `${s.rho}/${FLUIDS[s.fluid]} = ${num(b.frac, 3)}` : '1'], ['Lực đáy N', 'Floor force', `${num(b.N, 2)} N`]];
  },
  status(s) {
    const st = calc(s).state;
    return st === 'float' ? ['NỔI (ρ_vật < ρ_lỏng): F_A = P, phần chìm = ρ_vật/ρ_lỏng.', 'FLOATS: F_A = P and the submerged fraction is ρ_obj/ρ_fluid.'] : st === 'sink' ? ['CHÌM (ρ_vật > ρ_lỏng): F_A < P, đáy bể đỡ phần còn lại.', 'SINKS: F_A < P; the floor supplies the rest.'] : ['LƠ LỬNG (ρ bằng nhau): F_A = P ở mọi độ sâu.', 'NEUTRAL: equal densities, F_A = P at any depth.'];
  },
  panel: side, flat: (s) => side(s, (v) => v),
  scene: () => import('../scenes/buoyancy.js')
};
