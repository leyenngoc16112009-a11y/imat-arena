// Xi-lanh trong suốt, pít-tông chuyển động, hạt khí có tốc độ tỉ lệ √T, đĩa nhiệt đổi màu theo chiều dòng nhiệt.
import { THREE, tools, dragger } from './common.js';
import { seeded, gauss } from './random.js';
import { now, bounds, default as view } from '../views/gas.js';
import { isCycle } from '../lib/thermo.js';

const RAD = 2.6, H = 7, Y0 = -3.6, N = 110;
export function build(kit, s, { dark }) {
  const k = tools(kit, dark), rnd = seeded(11), metal = kit.mat('#9AA5B4', { metalness: 0.6, roughness: 0.35 });
  kit.add(null, new THREE.CylinderGeometry(RAD + 0.08, RAD + 0.08, H + 0.4, 48, 1, true), k.glass(0.16)).position.y = Y0 + H / 2;
  for (const y of [Y0, Y0 + H + 0.4]) { const ring = kit.add(null, new THREE.TorusGeometry(RAD + 0.08, 0.06, 10, 56), metal); ring.rotation.x = Math.PI / 2; ring.position.y = y; }
  const plateMat = kit.mat('#64748B', { emissive: '#000000' });
  kit.add(null, new THREE.CylinderGeometry(RAD + 0.5, RAD + 0.5, 0.55, 48), plateMat).position.y = Y0 - 0.3;
  const piston = new THREE.Group(); kit.root.add(piston);
  kit.add('piston', new THREE.CylinderGeometry(RAD - 0.02, RAD - 0.02, 0.4, 48), metal, piston).position.y = 0.2;
  kit.add('piston', new THREE.CylinderGeometry(0.25, 0.25, 2.2, 20), metal, piston).position.y = 1.5;
  const weights = Array.from({ length: 6 }, (_, i) => { const m = kit.add('piston', new THREE.CylinderGeometry(1.3, 1.3, 0.22, 36), kit.mat('#D9A441', { metalness: 0.4 }), piston); m.position.y = 0.55 + i * 0.25; return m; });
  const jacket = [0.2, 0.5, 0.8].map((f) => { const m = kit.add(null, new THREE.TorusGeometry(RAD + 0.2, 0.16, 8, 56), kit.mat('#F2C14E', { roughness: 0.9 })); m.rotation.x = Math.PI / 2; m.position.y = Y0 + H * f; return m; });
  const dots = kit.dots(null, N, 0.13, dark ? '#FBBF24' : '#D9480F');
  const P = Array.from({ length: N }, () => { const r = Math.sqrt(rnd()) * (RAD - 0.2), a = rnd() * Math.PI * 2; return { x: r * Math.cos(a), z: r * Math.sin(a), u: rnd(), vx: gauss(rnd), vy: gauss(rnd), vz: gauss(rnd) }; });
  const qin = k.label('Q vào · heat in', 0.6, '#F97316'), qout = k.label('Q ra · heat out', 0.6, '#38BDF8');
  qin.position.set(0, Y0 - 1.3, RAD); qout.position.copy(qin.position);
  let last = s.t;
  return {
    cam: { eye: [0.35, 0.22, 1], at: [0, 0.3, 0], r: 6.4, rx: 4 }, anchors: {},
    update(s) {
      const c = now(s), h = Math.min(1, c.V / bounds(s).V) * H, dt = Math.max(0, Math.min(0.1, s.t - last)); last = s.t;
      piston.position.y = Y0 + h;
      const speed = 2.4 * Math.sqrt(c.T / 300) * dt;
      P.forEach((p, i) => {
        p.x += p.vx * speed; p.z += p.vz * speed; p.u += (p.vy * speed) / Math.max(h, 0.5);
        const r = Math.hypot(p.x, p.z), R = RAD - 0.2;
        if (r > R) { const nx = p.x / r, nz = p.z / r, d = p.vx * nx + p.vz * nz; if (d > 0) { p.vx -= 2 * d * nx; p.vz -= 2 * d * nz; } p.x = nx * R; p.z = nz * R; }
        if (p.u < 0) { p.u = -p.u % 1; p.vy = Math.abs(p.vy); } if (p.u > 1) { p.u = 1 - ((p.u - 1) % 1); p.vy = -Math.abs(p.vy); }
        dots.set(i, p.x, Y0 + 0.14 + p.u * Math.max(0.05, h - 0.28), p.z);
      });
      weights.forEach((w, i) => { w.visible = i < Math.max(1, Math.min(6, Math.round(c.P / 100))); });
      jacket.forEach((j) => { j.visible = c.kind === 'adiabatic'; });
      const f = c.kind === 'adiabatic' ? 0 : s.flow || 0;
      plateMat.emissive.set(f > 0 ? '#F97316' : f < 0 ? '#0EA5E9' : '#000000'); plateMat.emissiveIntensity = f ? 0.7 : 0;
      qin.visible = f > 0; qout.visible = f < 0;
    },
    // kéo pít-tông để đổi thể tích (các quá trình đơn, trừ đẳng tích)
    drag: (() => {
      const d = dragger(piston, (p, st) => { if (isCycle(st.mode) || st.mode === 'isochoric') return; st.V = Math.max(6, Math.min(24, ((p.y - Y0) / H) * bounds(st).V)); view.set(st, 'V'); });
      return { hit: (ndc, cam, st) => !isCycle(st.mode) && st.mode !== 'isochoric' && d.hit(ndc, cam), move: d.move };
    })()
  };
}
