import { incline } from '../lib/mech.js';
import { num, svg, text, arrow, bars } from '../svg.js';

export const calc = (s) => incline({ th: s.th, m: s.m, mus: s.mus, muk: s.muk, s: s.d });
const COL = { P: '#EF4444', Px: '#F97316', Py: '#FB7185', N: '#22C55E', f: '#A855F7' };
function side(s) {
  const c = calc(s), t = (s.th * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)], n = [Math.sin(t), -Math.cos(t)], L = 300, x0 = 60, y0 = 40 + L * u[1];
  const top = [x0, y0 - L * u[1]], at = (d) => [top[0] + u[0] * (24 + (d / 5) * (L - 48)) + n[0] * 20, top[1] + u[1] * (24 + (d / 5) * (L - 48)) + n[1] * 20];
  const [x, y] = at(s.d), k = 80 / c.P;
  let g = `<path d="M${x0} ${y0}H${x0 + L * u[0]}L${x0} ${top[1]}Z" fill="var(--bg-subtle)" stroke="var(--text-primary)" stroke-width="2"/><rect x="-24" y="-20" width="48" height="40" fill="#D9A441" stroke="#3B2A08" stroke-width="2" transform="translate(${x} ${y}) rotate(${s.th})"/>`;
  for (const [name, dx, dy] of [['P', 0, c.P], ['Px', u[0] * c.Px, u[1] * c.Px], ['Py', -n[0] * c.Py, -n[1] * c.Py], ['N', n[0] * c.N, n[1] * c.N], ['f', -u[0] * c.f, -u[1] * c.f]]) g += arrow(x, y, dx * k, dy * k, COL[name], 3.5) + (Math.hypot(dx, dy) * k > 6 ? text(x + dx * k * 1.18, y + dy * k * 1.18 + 4, name, '', 'middle', COL[name]) : '');
  return svg(440, y0 + 100, g, 'Sơ đồ lực trên mặt phẳng nghiêng');
}
export default {
  id: 'incline', animated: true,
  state: () => ({ th: 30, m: 2, mus: 0.4, muk: 0.25, d: 1, clock: 0.84 }),
  controls: [
    { k: 'th', type: 'range', label: ['Góc nghiêng θ', 'Slope angle'], min: 0, max: 60, step: 1, fmt: (v) => `${v}°` },
    { k: 'm', type: 'range', label: ['Khối lượng m', 'Mass'], min: 0.5, max: 10, step: 0.5, fmt: (v) => `${num(v, 1)} kg` },
    { k: 'mus', type: 'range', label: ['Ma sát nghỉ μs', 'Static friction μs'], min: 0, max: 1.2, step: 0.05, fmt: (v) => num(v, 2) },
    { k: 'muk', type: 'range', label: ['Ma sát trượt μk (≤ μs)', 'Kinetic friction μk'], min: 0, max: 1.2, step: 0.05, fmt: (v) => num(v, 2) },
    { act: 'again', type: 'btn', label: ['Thả lại từ đỉnh', 'Release again'], run(s) { s.d = 0; s.clock = 0; s.playing = true; } }
  ],
  set(s, k) { if (k === 'muk') s.mus = Math.max(s.mus, s.muk); if (k === 'mus') s.muk = Math.min(s.muk, s.mus); s.d = 0; s.clock = 0; },
  step(s, dt) {
    const c = calc(s); if (!c.slip) return;
    s.clock += dt; const d = 0.5 * c.a * s.clock ** 2;
    s.d = Math.min(c.L, d); if (d > c.L && s.clock > Math.sqrt((2 * c.L) / c.a) + 1.5) { s.d = 0; s.clock = 0; }
  },
  readouts(s) {
    const c = calc(s);
    return [['P = mg', 'Weight', `${num(c.P, 1)} N`], ['Pₓ = mg sin θ', 'Along slope', `${num(c.Px, 1)} N`], ['P_y = mg cos θ', 'Into slope', `${num(c.Py, 1)} N`], ['N', 'Normal', `${num(c.N, 1)} N`], [c.slip ? 'f_k (trượt)' : 'f_ms (nghỉ)', c.slip ? 'kinetic' : 'static', `${num(c.f, 1)} N`], ['Gia tốc a', 'Acceleration', `${num(c.a, 2)} m/s²`], ['Tốc độ v', 'Speed', `${num(c.v, 2)} m/s`], ['Góc tới hạn', 'Critical angle', `${num(c.critical, 1)}°`]];
  },
  status(s) {
    const c = calc(s), tn = num(Math.tan((s.th * Math.PI) / 180), 2);
    return c.slip ? [`TRƯỢT: tan θ = ${tn} > μs = ${num(s.mus, 2)}. Đổi m: a không đổi.`, `SLIDES: tan θ = ${tn} > μs. Changing m leaves a unchanged.`] : [`ĐỨNG YÊN: tan θ = ${tn} ≤ μs = ${num(s.mus, 2)}. f_ms chỉ bằng Pₓ, không phải μs·N.`, `AT REST: tan θ = ${tn} ≤ μs. Static friction equals Pₓ, not μs·N.`];
  },
  panel(s, i) {
    const c = calc(s);
    return `<h3>${i('Năng lượng', 'Energy bars')}</h3>${bars([[i('Động năng E_k', 'Kinetic'), c.Ek, '#0EA5E9'], [i('Thế năng E_p', 'Potential'), c.Ep, '#22C55E'], [i('Nhiệt E_heat', 'Heat'), c.heat, '#F97316']], c.E, i('Biểu đồ năng lượng', 'Energy bars'))}`;
  },
  flat: side,
  scene: () => import('../scenes/incline.js')
};
