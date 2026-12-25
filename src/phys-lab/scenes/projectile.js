// Ném xiên: quỹ đạo θ, cung "bóng ma" góc 90° − θ cùng tầm xa, vectơ v_x và v_y.
import { THREE, tools } from './common.js';
import { calc, arc } from '../views/projectile.js';

const U = 0.26; // đơn vị cảnh trên mỗi mét
export function build(kit, s, { dark }) {
  const k = tools(kit, dark), X = (x) => x * U - 8.2, at = ([x, y]) => [X(x), y * U, 0];
  k.grid(20, 1, -0.02);
  const make = (color, o) => k.line(Array.from({ length: 61 }, () => [0, 0, 0]), color, o);
  const path = make('#F59E0B'), ghost = make(dark ? '#B9C4D6' : '#5B6B84', { dashed: true });
  const fill = (line, pts) => { const p = line.geometry.attributes.position; pts.forEach((q, i) => p.setXYZ(i, ...at(q))); p.needsUpdate = true; line.geometry.computeBoundingSphere(); if (line.material.isLineDashedMaterial) line.computeLineDistances(); };
  const barrel = new THREE.Group(); barrel.position.set(X(0), 0.1, 0); kit.root.add(barrel);
  kit.add(null, new THREE.CylinderGeometry(0.28, 0.34, 1.3, 20).rotateZ(-Math.PI / 2).translate(0.55, 0, 0), kit.mat('#64748B', { metalness: 0.5 }), barrel);
  const ball = kit.add(null, new THREE.SphereGeometry(0.3, 24, 16), kit.mat('#D9A441'));
  const apex = kit.add(null, new THREE.SphereGeometry(0.14, 16, 10), kit.mat('#FACC15', { emissive: '#FACC15', emissiveIntensity: 0.5 }));
  const hTag = k.label('H', 0.6, '#B7791F'), rTag = k.label('R', 0.6, '#B7791F'), land = kit.add(null, new THREE.TorusGeometry(0.4, 0.07, 8, 32).rotateX(Math.PI / 2), kit.mat('#F59E0B'));
  const vx = k.vector('#0EA5E9', 0.045, 'vx'), vy = k.vector('#A855F7', 0.045, 'vy');
  let shape = '';
  return {
    cam: { eye: [0.05, 0.14, 1], at: [0, 3.8, 0], r: 6, rx: 9.6 }, anchors: {},
    update(s) {
      const c = calc(s), key = `${s.an}|${s.v0}`;
      if (shape !== key) {
        shape = key; fill(path, arc(s, s.an)); fill(ghost, arc(s, 90 - s.an)); ghost.visible = s.an !== 45; barrel.rotation.z = (s.an * Math.PI) / 180;
        apex.position.set(X(c.R / 2), c.H * U, 0); hTag.position.set(X(c.R / 2), c.H * U + 0.6, 0); rTag.position.set(X(c.R), -0.6, 0.4); land.position.set(X(c.R), 0.05, 0);
      }
      const x = X(c.x), y = c.y * U;
      ball.position.set(x, y, 0);
      vx.set([x, y, 0.35], [c.vx * U * 0.7, 0, 0]); vy.set([x, y, 0.35], [0, c.land ? 0 : c.vy * U * 0.7, 0]);
    }
  };
}
