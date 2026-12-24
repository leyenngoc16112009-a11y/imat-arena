// Cảnh three.js của phòng Nguyên tử & Bảng tuần hoàn. Chỉ được tải cùng engine.js khi mở tab.
import { THREE, V } from '../bio3d/engine.js';
import { chemKit } from '../chem3d/kit.js';
import { PHASE, LOBES } from './flat.js';

const ink = (dark) => (dark ? '#F1F5F9' : '#1B2430');
// Trục hóa học (x, y, z lên trên) → trục three.js (y lên trên)
const axis = ([x, y, z]) => [x, z, -y];

export const bohr = (shells, label) => ({
  async build(kit, s, { dark }) {
    const c = chemKit(kit, dark), rings = [];
    kit.add(null, new THREE.SphereGeometry(0.55, 32, 22), kit.mat('#D9480F', { roughness: 0.4 }));
    c.text(label, 0.42, { color: '#FFFFFF', lift: 0.62 });
    const dot = new THREE.SphereGeometry(0.14, 18, 12), eMat = kit.mat('#3E8BE8', { roughness: 0.35 }), ringMat = kit.mat(dark ? '#7C8798' : '#8A93A3');
    shells.forEach((count, i) => {
      const R = 1.25 + i * 0.85, g = new THREE.Group(); kit.root.add(g); rings.push(g);
      kit.add(null, new THREE.TorusGeometry(R, 0.018, 8, 96), ringMat);
      for (let k = 0; k < count; k++) { const a = (k / count) * Math.PI * 2, m = kit.add(null, dot, eMat, g); m.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); }
      c.text(`${'KLMNO'[i]} ${count}`, 0.32, { color: ink(dark), pill: '#3E8BE8', top: true }).position.set(R * 0.707, R * 0.707, 0.1);
    });
    const r = 1.25 + (shells.length - 1) * 0.85 + 0.45;
    return { cam: { eye: [0, -0.25, 1], at: [0, 0, 0], r: Math.max(2, r) }, anchors: {}, update(st, dt) { rings.forEach((g, i) => { g.rotation.z += (dt * 0.9) / (i + 1); }); } };
  }
});

export const orbital = (key) => ({
  async build(kit, s, { dark }) {
    const c = chemKit(kit, dark), o = LOBES[key], mats = PHASE.map((col) => c.cloud(col, 0.62)), axisMat = kit.mat(dark ? '#8A94A6' : '#6B7585');
    for (const [name, d] of [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]]) {
      const u = V(axis(d)); c.rod(null, u.clone().multiplyScalar(-2.5), u.clone().multiplyScalar(2.5), 0.018, axisMat);
      c.text(name, 0.38, { color: ink(dark), top: true }).position.copy(u.multiplyScalar(2.8));
    }
    if (o.sphere) o.sphere.forEach(([r, phase]) => kit.add(null, new THREE.SphereGeometry(r, 40, 28), mats[phase]));
    (o.lobes || []).forEach(([d, phase]) => c.lobe(null, axis(d), 1.9, o.wide, mats[phase]));
    if (o.ring) kit.add(null, new THREE.TorusGeometry(0.8, 0.26, 20, 60).rotateX(Math.PI / 2), mats[1]);
    return { cam: { eye: [0.75, 0.55, 1], at: [0, 0, 0], r: 3.1 }, anchors: {}, update() {} };
  }
});

// items: [{ label, value, size, color }]; size là bán kính vẽ (đơn vị cảnh)
export const spheres = (items) => ({
  async build(kit, s, { dark }) {
    const c = chemKit(kit, dark), cols = Math.ceil(items.length / (items.length > 4 ? 2 : 1)), rows = Math.ceil(items.length / cols), dx = 2.3, dy = 3;
    items.forEach((it, i) => {
      const x = ((i % cols) - (cols - 1) / 2) * dx, y = ((rows - 1) / 2 - Math.floor(i / cols)) * dy;
      const m = kit.add(null, new THREE.SphereGeometry(it.size, 36, 24), kit.mat(it.color, { roughness: 0.38, clearcoat: 0.35 })); m.position.set(x, y, 0);
      c.text(it.label, 0.42, { color: ink(dark), top: true }).position.set(x, y + 1.25, 0);
      c.text(it.value, 0.34, { color: ink(dark), pill: it.color, top: true }).position.set(x, y - 1.25, 0);
    });
    return { cam: { eye: [0, 0.12, 1], at: [0, 0, 0], r: (rows * dy) / 2 + 0.2, rx: (cols * dx) / 2 + 0.2 }, anchors: {}, update() {} };
  }
});
