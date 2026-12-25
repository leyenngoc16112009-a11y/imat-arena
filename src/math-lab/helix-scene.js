// Cảnh 3D: trục x là góc θ. Helix (x, sin θ, cos θ) chiếu xuống mặt sàn (cos) và mặt đứng phía sau (sin).
import { THREE, V, tubeGeometry, curve } from '../bio3d/engine.js';
import { chemKit } from '../chem3d/kit.js';

const R = 1.4, X0 = -4.2, STEP = 1.3, WALL = -2.4, FLOOR = -2.4;

export function build(kit, s, { dark }) {
  const c = chemKit(kit, dark), ink = dark ? '#E8ECF2' : '#1B2430';
  const lines = (color) => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; kit.root.add(l); return l; };
  const put = (l, pts) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(pts.map(V)); };
  const tube = (color) => { const m = kit.add(null, new THREE.BufferGeometry(), kit.mat(color, { emissive: color, emissiveIntensity: 0.35 })); m.frustumCulled = false; return m; };
  const ball = (color, r) => kit.add(null, new THREE.SphereGeometry(r, 20, 14), kit.mat(color, { emissive: color, emissiveIntensity: 0.4 }));
  const wall = (color, w, h, at, flat) => { const m = kit.add(null, new THREE.PlaneGeometry(w, h), kit.mat(color, { transparent: true, opacity: 0.09, depthWrite: false })); if (flat) m.rotation.x = -Math.PI / 2; m.position.set(...at); };
  const span = 2 * Math.PI * STEP;
  wall('#F43F5E', span, 3.8, [X0 + span / 2, 0, WALL]); wall('#0EA5E9', span, 3.8, [X0 + span / 2, FLOOR, 0], true);

  const axis = lines(ink), guide = lines(dark ? '#7C8696' : '#7B8794'), ringL = lines(ink), tanLine = lines('#A855F7');
  const helix = tube('#F6C945'), sinT = tube('#F43F5E'), cosT = tube('#0EA5E9'), sinBar = tube('#F43F5E'), cosBar = tube('#0EA5E9'), tanBar = tube('#A855F7'), radius = tube(ink);
  const P = ball('#FACC15', 0.14), Ps = ball('#F43F5E', 0.1), Pc = ball('#0EA5E9', 0.1);
  const tag = (name, color) => c.text(name, 0.42, { color, pill: color, top: true });
  const sinTag = tag('sin θ', '#F43F5E'), cosTag = tag('cos θ', '#0EA5E9'), tanTag = tag('tan θ', '#A855F7'), thTag = tag('θ →', ink);
  thTag.position.set(X0 + span + 0.7, 0, 0);
  put(axis, [[X0 - 0.4, 0, 0], [X0 + span + 0.3, 0, 0], [X0, -1.9, 0], [X0, 2.3, 0], [X0, 0, -1.9], [X0, 0, 1.9]]);
  put(ringL, Array.from({ length: 96 }, (_, i) => [i, i + 1]).flat().map((i) => { const a = (i / 96) * 2 * Math.PI; return [X0, R * Math.sin(a), R * Math.cos(a)]; }));
  const bar = (m, a, b) => { m.visible = V(a).distanceTo(V(b)) > 0.04; if (!m.visible) return; m.geometry.dispose(); m.geometry = tubeGeometry(curve([a, V(a).lerp(V(b), 0.5), b]), 0.05, 2, 8); };
  const path = (m, pts) => { m.geometry.dispose(); m.geometry = tubeGeometry(curve(pts), 0.035, 160, 8); };
  let unroll = -1;

  return {
    cam: { eye: [0.55, 0.42, 1], at: [-0.4, -0.3, 0], r: 4.2, rx: 6 }, anchors: {},
    update(s) {
      const k = s.unroll / 100, x = (t) => X0 + t * STEP * k;
      if (unroll !== s.unroll) {
        unroll = s.unroll;
        const ts = Array.from({ length: 121 }, (_, i) => (i / 120) * 2 * Math.PI);
        // k = 0: helix chập lại thành vòng tròn, bóng chiếu chỉ còn một đoạn
        path(helix, ts.map((t) => [x(t), R * Math.sin(t), R * Math.cos(t)]));
        sinT.visible = cosT.visible = k > 0.02;
        if (k > 0.02) { path(sinT, ts.map((t) => [x(t), R * Math.sin(t), WALL])); path(cosT, ts.map((t) => [x(t), FLOOR, R * Math.cos(t)])); }
      }
      const th = (s.deg * Math.PI) / 180, sn = Math.sin(th), cs = Math.cos(th), p = [x(th), R * sn, R * cs], here = [x(th), 0, 0];
      P.position.set(...p); Ps.position.set(p[0], p[1], WALL); Pc.position.set(p[0], FLOOR, p[2]);
      bar(radius, here, p); bar(sinBar, [p[0], 0, p[2]], p); bar(cosBar, here, [p[0], 0, p[2]]);
      put(guide, [p, [p[0], p[1], WALL], p, [p[0], FLOOR, p[2]], [X0, p[1], p[2]], p]);
      // tan θ đo trên tiếp tuyến cos = 1 của vòng tròn đầu trục; cắt ở ±2 bán kính
      const tn = Math.abs(cs) < 1e-6 ? null : sn / cs, h = tn == null ? 0 : Math.max(-2, Math.min(2, tn)) * R;
      put(tanLine, [[X0, -2 * R, R], [X0, 2 * R, R], ...(tn != null && Math.abs(tn) <= 2 ? [[X0, 0, 0], [X0, h, R]] : [])]);
      bar(tanBar, [X0, 0, R], [X0, h, R]);
      sinTag.position.set(p[0], p[1] + 0.35, WALL); cosTag.position.set(p[0], FLOOR + 0.3, p[2]); tanTag.visible = tanBar.visible; tanTag.position.set(X0 - 0.5, h / 2, R + 0.2);
    }
  };
}
