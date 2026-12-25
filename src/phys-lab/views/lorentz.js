import { lorentz, gyro } from '../lib/em.js';
import { num, svg, text, arrow } from '../svg.js';

export const UNIT = 120; // đơn vị cảnh trên 1 mét (1,2 đơn vị = 1 cm)
export const calc = (s) => lorentz({ q: s.q, v: s.v * 1e5, B: s.B * s.up, pitch: s.pitch });
function top(s) {
  const c = calc(s), g = gyro(s.q, s.up, s.phi), R = Number.isFinite(c.r) ? c.r * 100 * 30 : 0, cx = 200, cy = 190 - g.s * R;
  let out = '';
  for (let x = 40; x < 400; x += 72) for (let y = 30; y < 360; y += 72) out += text(x, y + 5, s.up > 0 ? '⊙' : '⊗', 'pp-tick');
  let px = cx, py = cy;
  // nhìn từ trên xuống (+y): x sang phải, +z hướng xuống màn hình
  if (g.s) { out += `<circle cx="${cx}" cy="${cy + g.s * R}" r="${R}" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="6 5"/>`; px = cx + R * Math.sin(s.phi); py = cy + g.s * R * (1 - Math.cos(s.phi)); }
  else { px = 40 + ((s.phi * 60) % 320); py = 190; }
  const vl = 12 + s.v * 8;
  out += arrow(px, py, g.v[0] * vl, g.v[2] * vl, '#0EA5E9', 4) + text(px + g.v[0] * (vl + 14), py + g.v[2] * (vl + 14), 'v');
  if (g.s) { const fl = 12 + s.v * s.B * 8; out += arrow(px, py, g.f[0] * fl, g.f[2] * fl, '#EC4899', 4) + text(px + g.f[0] * (fl + 14), py + g.f[2] * (fl + 14), 'F'); }
  out += `<circle cx="${px}" cy="${py}" r="9" fill="${s.q > 0 ? '#EF4444' : s.q < 0 ? '#2563EB' : '#94A3B8'}"/>` + text(px, py + 4, s.q > 0 ? '+' : s.q < 0 ? '−' : '0', '', 'middle', '#fff') + text(8, 372, s.up > 0 ? '⊙ B ra khỏi mặt hình · out of page' : '⊗ B đi vào mặt hình · into page', 'pp-tick', 'start');
  return svg(400, 380, out, 'Quỹ đạo nhìn dọc theo từ trường');
}

export default {
  id: 'lorentz', animated: true,
  state: () => ({ q: 1, v: 5, B: 0.4, up: 1, pitch: 90, phi: 0.8 }),
  controls: [
    { k: 'q', type: 'seg', label: ['Điện tích', 'Charge'], options: [[1, '+q', '+q'], [-1, '−q', '−q'], [0, 'q = 0', 'q = 0']] },
    { k: 'up', type: 'seg', label: ['Chiều B', 'Direction of B'], options: [[1, 'B lên ↑', 'B up'], [-1, 'B xuống ↓', 'B down']] },
    { k: 'v', type: 'range', label: ['Tốc độ v', 'Speed'], min: 2, max: 8, step: 0.5, fmt: (v) => `${num(v, 1)}×10⁵ m/s` },
    { k: 'B', type: 'range', label: ['Cảm ứng từ B', 'Field strength'], min: 0.2, max: 1, step: 0.1, fmt: (v) => `${num(v, 1)} T` },
    { k: 'pitch', type: 'range', label: ['Góc giữa v và B', 'Angle between v and B'], min: 30, max: 90, step: 5, fmt: (v) => `${v}°${v === 90 ? ' (tròn · circle)' : ' (xoắn · helix)'}` }
  ],
  set(s, k) { if (k !== 'phi') s.phi = 0.8; },
  step(s, dt) { s.phi += dt * s.B * 3; },
  readouts(s) {
    const c = calc(s);
    return [['Lực |F|', 'Force', c.F ? `${num(c.F * 1e14, 2)}×10⁻¹⁴ N` : '0'], ['Bán kính r', 'Radius', Number.isFinite(c.r) ? `${num(c.r * 100, 2)} cm` : '∞'], ['Chu kì T', 'Period', Number.isFinite(c.T) ? `${num(c.T * 1e9)} ns` : '—'], ['v⊥ (quay)', 'v⊥', `${num(c.perp / 1e5, 2)}×10⁵ m/s`], ['v∥ (trôi)', 'v∥', `${num(Math.abs(c.para) / 1e5, 2)}×10⁵ m/s`], ['Bước xoắn', 'Helix pitch', Number.isFinite(c.pitchLength) && s.pitch < 90 ? `${num(c.pitchLength * 100, 2)} cm` : '—']];
  },
  status(s) {
    if (!s.q) return ['q = 0: không có lực từ, hạt đi thẳng.', 'q = 0: no magnetic force, straight line.'];
    return s.pitch === 90 ? ['v, B, F đôi một vuông góc. F là lực hướng tâm nên quỹ đạo tròn, tốc độ không đổi.', 'v, B and F are mutually perpendicular. F is centripetal: a circle at constant speed.'] : ['F vuông góc cả v và B. v∥ không bị lực tác dụng nên quỹ đạo là đường xoắn ốc.', 'F is perpendicular to both v and B. v∥ is unaffected, so the path is a helix.'];
  },
  panel: top, flat: top,
  scene: () => import('../scenes/lorentz.js')
};
