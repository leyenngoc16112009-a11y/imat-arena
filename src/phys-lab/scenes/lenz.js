// Ống dây đồng, nam châm kéo–thả, đường sức B_ext (đi theo nam châm) và B_ind (đổi chiều theo dòng cảm ứng), điện kế.
import { THREE, tools, dragger } from './common.js';
import { now, drive, FULL, TOP } from '../views/lenz.js';

const R = 2, HALF = 1.5;
export function build(kit, s, { dark }) {
  const k = tools(kit, dark), UP = new THREE.Vector3(0, 1, 0);
  const cone = (color, parent) => kit.add(null, new THREE.ConeGeometry(0.16, 0.4, 12), kit.mat(color, { emissive: color, emissiveIntensity: 0.35 }), parent);
  const aim = (m, dir) => m.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  // cuộn dây
  const copper = kit.mat('#C8743A', { metalness: 0.65, roughness: 0.32 });
  let coil = null, turns = 0;
  const rebuild = (n) => {
    if (coil) { kit.root.remove(coil); coil.geometry.dispose(); }
    const pts = Array.from({ length: n * 40 + 1 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [R * Math.cos(a), -HALF + (2 * HALF * i) / (n * 40), -R * Math.sin(a)]; });
    coil = kit.tube(null, pts, 0.1, copper, { seg: n * 56, sides: 8 }); turns = n;
  };
  // nam châm: nhóm có cực N ở +y cục bộ, lật khi đảo cực
  const magnet = new THREE.Group(), flip = new THREE.Group(); magnet.add(flip); kit.root.add(magnet);
  for (const [color, y] of [['#DC2626', 0.75], ['#2563EB', -0.75]]) kit.add('magnet', new THREE.BoxGeometry(1.1, 1.5, 1.1), kit.mat(color), flip).position.y = y;
  const nTag = k.label('N', 0.6, '#DC2626', magnet), sTag = k.label('S', 0.6, '#2563EB', magnet);
  const fieldColor = dark ? '#B9C4D6' : '#5B6B84';
  for (let az = 0; az < 4; az++) for (const L of [2.4, 3.8]) {
    const a = (az * Math.PI) / 2 + Math.PI / 4;
    const at = (t) => { const r = L * Math.sin(t) ** 2, x = r * Math.sin(t); return [x * Math.cos(a), r * Math.cos(t) * 1.15, x * Math.sin(a)]; };
    k.line(Array.from({ length: 41 }, (_, i) => at(0.35 + ((Math.PI - 0.7) * i) / 40)), fieldColor, { parent: flip, opacity: 0.6 });
    // ngoài nam châm: đường sức đi từ N sang S
    const m = cone(fieldColor, flip); m.scale.setScalar(0.6); m.position.set(...at(Math.PI / 2)); aim(m, new THREE.Vector3(0, -1, 0));
  }
  // từ trường cảm ứng quanh cuộn
  const ind = new THREE.Group(); kit.root.add(ind);
  const arrows = [];
  for (const a of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const cx = Math.cos(a), cz = Math.sin(a);
    const pts = Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * Math.PI * 2, rad = 0.8 + 2.3 * (1 - Math.cos(t)) / 2 * 1.2; return [cx * rad, Math.sin(t) * 3.1, cz * rad]; });
    k.line(pts, '#22C55E', { parent: ind });
    for (const [i, up] of [[0, 1], [24, -1]]) { const m = cone('#22C55E', ind); m.position.set(...pts[i]); arrows.push([m, up]); }
  }
  // mũi tên dòng điện trên vòng dây
  const current = Array.from({ length: 6 }, () => cone('#FACC15'));
  // điện kế
  const gx = 6.2;
  kit.add(null, new THREE.BoxGeometry(3.4, 2.6, 0.4), kit.mat(dark ? '#252B36' : '#F1F5F9')).position.set(gx, -1.4, -0.3);
  k.line(Array.from({ length: 25 }, (_, i) => { const a = ((-55 + (110 * i) / 24) * Math.PI) / 180; return [gx + 1.5 * Math.sin(a), -2.3 + 1.5 * Math.cos(a), -0.05]; }), k.ink);
  const needle = new THREE.Group(); needle.position.set(gx, -2.3, 0); kit.root.add(needle);
  kit.add(null, new THREE.BoxGeometry(0.07, 1.55, 0.07), kit.mat('#EF4444'), needle).position.y = 0.78;
  k.label('Điện kế · G', 0.5, null).position.set(gx, -3.1, 0);
  for (const y of [-HALF, HALF]) k.line([[R, y, 0], [gx - 1.7, y * 0.3 - 1.4, -0.2]], '#C8743A');
  const F = k.vector('#A855F7', 0.09, 'F'), vel = k.vector('#0EA5E9', 0.09, 'v'), bind = k.vector('#22C55E', 0.14, 'B_ind');
  let phase = 0, last = s.t, angle = 0;
  const drag = dragger(magnet, (p, st) => drive(st, p.y));
  return {
    cam: { eye: [0.25, 0.28, 1], at: [1.4, 0.4, 0], r: 8.6, rx: 7.4 }, anchors: {}, drag,
    update(s) {
      if (turns !== s.turns) rebuild(s.turns);
      const c = now(s), I = Math.max(-1, Math.min(1, c.e / FULL)), mag = Math.min(1, Math.abs(c.e) / 6), dir = Math.abs(c.e) > 0.2 ? Math.sign(c.e) : 0, dt = Math.max(0, Math.min(0.1, s.t - last)); last = s.t;
      magnet.position.y = s.y; flip.rotation.z = s.m > 0 ? 0 : Math.PI;
      nTag.position.set(0, s.m * 0.8, 0.9); sTag.position.set(0, -s.m * 0.8, 0.9);
      ind.visible = !!dir;
      ind.children.forEach((o) => { if (o.isLine) { o.material.transparent = true; o.material.opacity = 0.15 + 0.75 * mag; } });
      // lòng cuộn (chỉ số 0) đi theo B_ind, phía ngoài đi ngược lại
      arrows.forEach(([m, inside]) => aim(m, new THREE.Vector3(0, dir * inside || 1, 0)));
      // dương = ngược chiều kim đồng hồ nhìn từ trên: x = R cos θ, z = −R sin θ
      phase += dt * I * 7;
      current.forEach((m, i) => {
        const a = phase + (i / current.length) * Math.PI * 2; m.visible = !!dir; m.scale.setScalar(0.6 + mag * 0.8);
        m.position.set((R + 0.25) * Math.cos(a), i % 2 ? HALF : -HALF, -(R + 0.25) * Math.sin(a)); aim(m, new THREE.Vector3(-Math.sin(a) * (dir || 1), 0, -Math.cos(a) * (dir || 1)));
      });
      const moving = Math.abs(c.v) > 0.1;
      vel.set([-1.3, s.y, 0], [0, moving ? Math.sign(c.v) * Math.min(2.4, 0.5 + Math.abs(c.v) * 0.3) : 0, 0]);
      F.set([1.3, s.y, 0], [0, dir && moving ? -Math.sign(c.v) * Math.min(2.4, 0.4 + Math.abs(c.e) * 0.3) : 0, 0]);
      bind.set([0, 2.2 * -dir || 0, 0], [0, dir * Math.min(3, 0.8 + mag * 2.2), 0]);
      angle += (-I * 0.96 - angle) * (s.playing || s.held ? 0.18 : 1); needle.rotation.z = angle;
      nTag.visible = sTag.visible = Math.abs(s.y) <= TOP;
    }
  };
}
