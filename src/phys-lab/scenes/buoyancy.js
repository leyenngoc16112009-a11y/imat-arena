// Bể chất lỏng trong suốt, khối vật nổi / chìm / lơ lửng với các lực P, F_A, N.
import { THREE, tools } from './common.js';
import { calc, SURF, FLOOR, A, COLOR } from '../views/buoyancy.js';

export function build(kit, s, { dark }) {
  const k = tools(kit, dark), W = 9, D = 5;
  const tank = new THREE.BoxGeometry(W, 7.4, D);
  kit.add(null, tank, k.glass(0.08)).position.y = FLOOR + 3.7;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(tank), new THREE.LineBasicMaterial({ color: k.ink })); edges.position.y = FLOOR + 3.7; kit.root.add(edges);
  const liquid = kit.mat(COLOR.water, { transparent: true, opacity: 0.26, depthWrite: false, roughness: 0.2 });
  kit.add(null, new THREE.BoxGeometry(W - 0.1, SURF - FLOOR, D - 0.1), liquid).position.y = (SURF + FLOOR) / 2;
  const box = kit.add(null, new THREE.BoxGeometry(A, A, A), kit.mat('#D9A441', { roughness: 0.7 }));
  const P = k.vector('#EF4444', 0.11, 'P'), FA = k.vector('#22C55E', 0.11, 'F_A'), N = k.vector('#A855F7', 0.11, 'N');
  return {
    cam: { eye: [0.3, 0.22, 1], at: [0, -0.2, 0], r: 6.6, rx: 6 }, anchors: {},
    update(s) {
      const b = calc(s), len = 1.4 + Math.min(1, b.P / 20) * 2;
      liquid.color.set(COLOR[s.fluid]); box.position.y = s.y;
      P.set([-0.8, s.y, A / 2 + 0.15], [0, -len, 0]);
      FA.set([0.9, s.y, A / 2 + 0.15], [0, (len * b.FA) / b.P, 0]);
      N.set([0, s.y - A / 2, A / 2 + 0.3], [0, b.N > 1e-9 ? (len * b.N) / b.P : 0, 0]);
    }
  };
}
