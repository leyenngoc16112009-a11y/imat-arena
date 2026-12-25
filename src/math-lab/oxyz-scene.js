// Vectơ Oxyz: trục z đứng. Toạ độ toán (x, y, z) → three (y, z, x), giữ nguyên tay phải.
import { THREE } from '../bio3d/engine.js';
import { chemKit } from '../chem3d/kit.js';

const map = ([x, y, z]) => [y, z, x];
import { cross3 } from './lib/vector3.js';

export function build(kit, s, { dark }) {
  const c = chemKit(kit, dark), ink = dark ? '#E8ECF2' : '#1B2430';
  const grid = new THREE.GridHelper(12, 12, dark ? '#46505F' : '#A9B4C2', dark ? '#2C333F' : '#D3DAE3'); kit.root.add(grid);
  const arrow = (color, r, name) => {
    const a = c.arrow(null, r, color); a.bar.visible = false;
    const tag = c.text(name, 0.6, { color, pill: color, top: true });
    return (from, d, on = true) => {
      const to = from.map((v, i) => v + d[i]);
      a.point(map(from), map(to)); if (!on) a.g.visible = false;
      const len = Math.hypot(...d) || 1;
      tag.visible = a.g.visible; tag.position.set(...map(to.map((v, i) => v + (d[i] / len) * 0.45)));
    };
  };
  const O = [0, 0, 0];
  [['x', [6.5, 0, 0]], ['y', [0, 6.5, 0]], ['z', [0, 0, 6.5]]].forEach(([n, d]) => arrow(ink, 0.025, n)(O, d));
  const U = arrow('#0EA5E9', 0.07, 'u'), Vv = arrow('#F43F5E', 0.07, 'v'), sum = arrow('#A855F7', 0.05, 'u+v'), n = arrow('#22C55E', 0.055, 'u×v');
  const dashes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: ink, dashSize: 0.25, gapSize: 0.18 })); dashes.frustumCulled = false; kit.root.add(dashes);
  return {
    cam: { eye: [0.75, 0.5, 1], at: [0, 1, 0], r: 8, rx: 8 }, anchors: {},
    update(s) {
      const add = s.u.map((v, i) => v + s.v[i]), k = cross3(s.u, s.v), len = Math.hypot(...k), shrink = len > 7 ? 7 / len : 1;
      U(O, s.u); Vv(O, s.v); sum(O, add, s.sum); n(O, k.map((x) => x * shrink), s.cross);
      // đường gióng xuống mặt phẳng Oxy và cạnh hình bình hành
      const pts = [s.u, s.v].flatMap((p) => [p, [p[0], p[1], 0], [p[0], p[1], 0], O]);
      if (s.sum) pts.push(s.u, add, s.v, add);
      dashes.geometry.dispose(); dashes.geometry = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...map(p)))); dashes.computeLineDistances();
    }
  };
}
