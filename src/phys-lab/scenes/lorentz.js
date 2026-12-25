// Hạt mang điện trong từ trường đều: ba vectơ v, B, F và quỹ đạo tròn / xoắn ốc.
import { THREE, tools } from './common.js';
import { gyro } from '../lib/em.js';
import { calc, UNIT } from '../views/lorentz.js';

export function build(kit, s, { dark }) {
  const k = tools(kit, dark);
  k.grid(16, 1, -4);
  const field = [];
  for (const x of [-6, 0, 6]) for (const z of [-6, 0, 6]) field.push({ x, z, a: k.vector('#22C55E', 0.05) });
  const ball = kit.add(null, new THREE.SphereGeometry(0.42, 28, 18), kit.mat('#EF4444'));
  const sign = { '1': k.label('+q', 0.6, '#EF4444'), '-1': k.label('−q', 0.6, '#2563EB'), '0': k.label('q = 0', 0.6, '#64748B') };
  const trail = k.line(Array.from({ length: 241 }, () => [0, 0, 0]), '#F59E0B');
  const v = k.vector('#0EA5E9', 0.09, 'v'), B = k.vector('#22C55E', 0.1, 'B'), F = k.vector('#EC4899', 0.09, 'F');
  const wrap = (y) => ((((y + 3.5) % 7) + 7) % 7) - 3.5;
  return {
    cam: { eye: [0.55, 0.7, 1], at: [0, 0, 0], r: 6.4, rx: 7.6 }, anchors: {},
    update(s) {
      const c = calc(s), g = gyro(s.q, s.up, s.phi), a = (s.pitch * Math.PI) / 180, r = Number.isFinite(c.r) ? c.r * UNIT : 0, cot = Math.cos(a) / Math.sin(a);
      // vị trí theo góc pha; q = 0 thì đi thẳng theo hướng vận tốc ban đầu
      const at = (phi) => g.s ? [r * Math.sin(phi), r * cot * phi * s.up, -g.s * r * Math.cos(phi)] : [(((phi * 1.6) % 16) - 8) * Math.sin(a), (((phi * 1.6) % 16) - 8) * Math.cos(a) * s.up, 0];
      const p = at(s.phi), shift = g.s ? wrap(p[1]) - p[1] : 0, here = [p[0], p[1] + shift, p[2]];
      ball.position.set(...here); ball.material.color.set(s.q > 0 ? '#EF4444' : s.q < 0 ? '#2563EB' : '#94A3B8');
      Object.entries(sign).forEach(([q, tag]) => { tag.visible = Number(q) === s.q; tag.position.set(here[0], here[1] - 0.9, here[2]); });
      const pos = trail.geometry.attributes.position;
      // vệt: hai vòng gần nhất, hoặc đoạn thẳng từ mép trái tới hạt
      const span = g.s ? Math.min(s.phi + 6.4, 4 * Math.PI) : ((s.phi * 1.6) % 16) / 1.6;
      for (let i = 0; i <= 240; i++) { const q = at(s.phi - span * (1 - i / 240) - (g.s ? 0 : 1e-9)); pos.setXYZ(i, q[0], q[1] + shift, q[2]); }
      pos.needsUpdate = true;
      const len = 1 + s.v * 0.28;
      const vd = g.s ? [g.v[0] * Math.sin(a), Math.cos(a) * s.up, g.v[2] * Math.sin(a)] : [Math.sin(a), Math.cos(a) * s.up, 0];
      v.set(here, vd.map((x) => x * len));
      B.set(here, [0, s.up * (1 + s.B * 2.4), 0]);
      const fl = g.s ? 0.8 + s.v * s.B * 0.4 : 0;
      F.set(here, g.f.map((x) => x * fl));
      field.forEach((f) => f.a.set([f.x, -s.up * 0.7 - 2, f.z], [0, s.up * (0.7 + s.B * 1.6), 0]));
    }
  };
}
