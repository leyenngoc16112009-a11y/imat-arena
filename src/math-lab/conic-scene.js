// Cảnh 3D: mặt nón hai tầng trong suốt, mặt phẳng cắt, giao tuyến, tiêu điểm, đường chuẩn. Hình học lấy từ lib/conic.js.
import { THREE, V, tubeGeometry, curve } from '../bio3d/engine.js';
import { chemKit } from '../chem3d/kit.js';
import { section, curve3d, frameOf } from './lib/conic.js';

const H = 4, HALF = 4.6;

export function build(kit, s, { dark }) {
  const c = chemKit(kit, dark), ink = dark ? '#E8ECF2' : '#1B2430';
  const glass = (color, opacity) => kit.mat(color, { transparent: true, opacity, depthWrite: false, roughness: 0.4 });
  const coneMat = glass('#4C8FBF', 0.22), planeMat = glass('#F6C945', 0.3), curveMat = kit.mat('#0EA5E9', { emissive: '#0EA5E9', emissiveIntensity: 0.45 }), focusMat = kit.mat('#F43F5E', { emissive: '#F43F5E', emissiveIntensity: 0.4 });
  const mk = (material, order, parent = kit.root) => { const m = kit.add(null, new THREE.BufferGeometry(), material, parent); m.renderOrder = order; m.frustumCulled = false; return m; };
  const swap = (m, g) => { m.geometry.dispose(); m.geometry = g; };
  const lines = (color) => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; kit.root.add(l); return l; };
  const points = (list) => new THREE.BufferGeometry().setFromPoints(list.map(V));
  const cone = mk(coneMat, 2), rims = lines(ink), axis = lines(ink), sheet = mk(planeMat, 3), border = lines('#B7791F'), dir = lines('#F59E0B');
  const tubes = new THREE.Group(); kit.root.add(tubes);
  const foci = [0, 1].map(() => kit.add(null, new THREE.SphereGeometry(0.13, 20, 14), focusMat));
  const tags = ['F₁', 'F₂'].map((n) => c.text(n, 0.45, { color: '#F43F5E', pill: '#F43F5E', top: true }));
  const axisTag = c.text('trục / axis', 0.38, { color: ink, pill: ink, top: true }); axisTag.position.set(0, H + 0.6, 0);
  axis.geometry.dispose(); axis.geometry = points([[0, -H - 0.3, 0], [0, H + 0.3, 0]]);
  let beta = 0;

  return {
    cam: { eye: [-0.6, 0.55, 0.75], at: [0, 0, 0], r: 6.2, rx: 5.4 }, anchors: {},
    update(s) {
      if (beta !== s.beta) {
        beta = s.beta;
        const R = H * Math.tan((beta * Math.PI) / 180), lathe = new THREE.LatheGeometry([new THREE.Vector2(R, -H), new THREE.Vector2(0, 0), new THREE.Vector2(R, H)], 72);
        swap(cone, lathe);
        const ring = [];
        for (const y of [-H, H]) for (let i = 0; i < 72; i++) for (const k of [i, i + 1]) ring.push([R * Math.cos((k / 72) * 2 * Math.PI), y, R * Math.sin((k / 72) * 2 * Math.PI)]);
        swap(rims, points(ring));
      }
      const f = frameOf(s.alpha, s.d), q = section(s.alpha, s.beta, s.d);
      const corner = [[-HALF, -3.2], [HALF, -3.2], [HALF, 3.2], [-HALF, 3.2]].map(([a, b]) => f.point(a, b));
      const quad = points([0, 1, 2, 0, 2, 3].map((i) => corner[i])); quad.computeVertexNormals(); swap(sheet, quad);
      swap(border, points(corner.flatMap((p, i) => [p, corner[(i + 1) % 4]])));
      for (const m of [...tubes.children]) { m.geometry.dispose(); tubes.remove(m); }
      for (const run of curve3d(s.alpha, s.beta, s.d, H, 360)) {
        const pts = run.length > 2 ? run : [run[0], V(run[0]).lerp(V(run[1]), 0.5).toArray(), run[1]];
        mk(curveMat, 1, tubes).geometry = tubeGeometry(curve(pts), 0.06, Math.min(240, pts.length * 2), 8);
      }
      const inside = (x) => Math.abs(f.point(x)[1]) <= H + 0.5 && Math.abs(x) <= 9;
      foci.forEach((ball, i) => {
        const x = q.foci?.[i];
        ball.visible = tags[i].visible = x != null && inside(x) && q.kind !== 'circle';
        if (ball.visible) { ball.position.set(...f.point(x)); tags[i].position.set(...f.point(x, 0.55)); }
      });
      const d = [];
      (q.directrices || []).filter(inside).forEach((x) => { for (let z = -3.2; z < 3.2; z += 0.4) d.push(f.point(x, z), f.point(x, z + 0.22)); });
      swap(dir, points(d));
    }
  };
}
