// Ống Venturi trong suốt: đường dòng, hạt chạy nhanh ở cổ hẹp và ba ống đo áp.
import { THREE, tools } from './common.js';
import { calc, radius, speedAt } from '../views/venturi.js';

const HEAD = 2.3, N = 90;
export function build(kit, s, { dark }) {
  const k = tools(kit, dark), SEG = 84, SIDES = 32;
  // ống: trụ dọc trục x, co bán kính tại chỗ khi đổi r₂
  const geo = new THREE.CylinderGeometry(1, 1, 14, SIDES, SEG, true).rotateZ(-Math.PI / 2), base = geo.attributes.position.array.slice();
  kit.add(null, geo, k.glass(0.18));
  const streams = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; streams.push({ a, line: k.line(Array.from({ length: 71 }, () => [0, 0, 0]), '#38BDF8', { opacity: 0.55 }) }); }
  const water = kit.mat('#38BDF8', { transparent: true, opacity: 0.75 }), glass = k.glass(0.16);
  const tubes = [-5.2, 0, 5.2].map((x, i) => {
    const wall = kit.add(null, new THREE.CylinderGeometry(0.36, 0.36, 1, 20, 1, true), glass), col = kit.add(null, new THREE.CylinderGeometry(0.3, 0.3, 1, 20), water);
    const tag = k.label(`h${'₁₂₃'[i]}`, 0.62, '#0284C7');
    return { x, wall, col, tag };
  });
  const dots = kit.dots(null, N, 0.14, '#0284C7');
  const parts = Array.from({ length: N }, (_, i) => ({ x: -7 + ((i * 14) / N) % 14, f: 0.3 + 0.5 * ((i % 3) / 2), a: i * 2.4 }));
  const v1 = k.vector('#0EA5E9', 0.09, 'v₁'), v2 = k.vector('#F97316', 0.09, 'v₂');
  let shape = 0, last = s.t;
  return {
    cam: { eye: [0.12, 0.2, 1], at: [0, 2.2, 0], r: 6.2, rx: 8 }, anchors: {},
    update(s) {
      const c = calc(s), dt = Math.max(0, Math.min(0.1, s.t - last)); last = s.t;
      if (shape !== s.r2) {
        shape = s.r2; const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = base[i * 3], r = radius(x, s.r2); pos.setXYZ(i, x, base[i * 3 + 1] * r, base[i * 3 + 2] * r); }
        pos.needsUpdate = true; geo.computeVertexNormals();
        for (const st of streams) { const p = st.line.geometry.attributes.position; for (let i = 0; i <= 70; i++) { const x = -7 + i / 5, r = radius(x, s.r2) * 0.66; p.setXYZ(i, x, r * Math.cos(st.a), r * Math.sin(st.a)); } p.needsUpdate = true; }
      }
      parts.forEach((p, i) => {
        p.x += speedAt(p.x, s) * dt * 1.6; if (p.x > 7) p.x -= 14;
        const r = radius(p.x, s.r2) * p.f; dots.set(i, p.x, r * Math.cos(p.a), r * Math.sin(p.a));
      });
      tubes.forEach((t, i) => {
        const h = [c.h1, c.h2, c.h1][i] * HEAD, foot = radius(t.x, s.r2), top = c.h1 * HEAD + 2.6;
        t.wall.scale.y = top - foot; t.wall.position.set(t.x, (top + foot) / 2, 0);
        const height = Math.max(0.02, h - (foot - 0.6)); t.col.scale.y = height; t.col.position.set(t.x, foot + height / 2, 0);
        t.tag.position.set(t.x + 0.95, foot + height, 0);
      });
      v1.set([-6.6, -2.7, 0], [0.8 + s.v1 * 1.2, 0, 0]); v2.set([-0.8, -2.7, 0], [Math.min(6, 0.8 + c.v2 * 0.9), 0, 0]);
    }
  };
}
