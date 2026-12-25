// Mặt phẳng nghiêng 3D với P, Pₓ, P_y, N và lực ma sát.
import { THREE, V, tools } from './common.js';
import { calc } from '../views/incline.js';

const M = 1.6; // đơn vị cảnh trên mỗi mét dọc dốc
export function build(kit, s, { dark }) {
  const k = tools(kit, dark), wedge = kit.add(null, new THREE.BufferGeometry(), kit.mat(dark ? '#4B5668' : '#AEBACB', { flatShading: true }));
  k.grid(20, 1, -0.02);
  const block = kit.add(null, new THREE.BoxGeometry(1.3, 1, 1.3), kit.mat('#D9A441', { roughness: 0.7 }));
  const vec = { P: k.vector('#EF4444', 0.1, 'P'), Px: k.vector('#F97316', 0.07, 'Pₓ'), Py: k.vector('#FB7185', 0.07, 'P_y'), N: k.vector('#22C55E', 0.1, 'N'), fs: k.vector('#A855F7', 0.042, 'f_ms'), fk: k.vector('#A855F7', 0.042, 'f_k') };
  const theta = k.label('θ', 0.6, '#B7791F');
  let shape = -1;
  return {
    cam: { eye: [0.16, 0.12, 1], at: [0, 3.2, 0], r: 6.4, rx: 7 }, anchors: {},
    update(s) {
      const c = calc(s), t = (s.th * Math.PI) / 180, L = c.L * M, cos = Math.cos(t), sin = Math.sin(t);
      const x0 = -(L * cos) / 2, top = [x0, L * sin, 0], u = V([cos, -sin, 0]), n = V([sin, cos, 0]);
      if (shape !== s.th) {
        shape = s.th;
        const tri = new THREE.Shape([new THREE.Vector2(x0, 0), new THREE.Vector2(x0 + L * cos, 0), new THREE.Vector2(x0, Math.max(0.02, L * sin))]);
        wedge.geometry.dispose(); wedge.geometry = new THREE.ExtrudeGeometry(tri, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5);
        theta.position.set(x0 + L * cos - 1.5, 0.25 + Math.min(1, sin), 1.6); theta.visible = s.th > 4;
      }
      const at = V(top).addScaledVector(u, 0.8 + (s.d / c.L) * (L - 1.6)).addScaledVector(n, 0.5);
      block.position.copy(at); block.rotation.z = -t;
      const o = at.clone().add(V([0, 0, 1.75])), unit = 3.6 / c.P;
      vec.P.set(o, [0, -c.P * unit, 0]);
      vec.Px.set(o, u.clone().multiplyScalar(c.Px * unit));
      vec.Py.set(o, n.clone().multiplyScalar(-c.Py * unit));
      vec.N.set(o, n.clone().multiplyScalar(c.N * unit));
      const up = u.clone().multiplyScalar(-c.f * unit);
      vec.fs.set(o, c.slip ? [0, 0, 0] : up); vec.fk.set(o, c.slip ? up : [0, 0, 0]);
    }
  };
}
