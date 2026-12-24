// Bio 4.2 · 3D — Phổi (BodyParts3D) và phế nang (dựng minh họa).
import { THREE, V, clamp, smooth, mix, seeded, curve, tubeGeometry, texture, morph, crevice } from '../engine.js';
import { IN, VENT, WALL, breath, volumes, lungVolume, bohr, sat, exchange } from './lungs-physio.js';
import { spirogram, bohrCurve } from './lungs-charts.js';
import { PARTS, FEYNMAN, ANKI } from '../data/lungs.js';
const P = (en, vi, role, metrics, trap) => ({ en, vi, role, metrics, trap });
const TAU = Math.PI * 2, depthOf = (st) => (VENT[st.vent] || VENT.normal).depth;

// Trường chuyển động chung cho phổi, đường thở và cơ hoành nên chúng không tách rời hay xuyên nhau
export function field(x, y, z) {
  const down = smooth(-22, -5, y) * (1 - smooth(-3, 12, y)), out = smooth(-14, -2, y) * (1 - 0.5 * smooth(2, 13, y));
  return [x * 0.055 * out, -1.9 * down, (z + 6) * 0.06 * out];
}
const LOBES = { lobe_ru: ['lung_r', '#D99A9C'], lobe_rm: ['lung_r', '#CE8791'], lobe_rl: ['lung_r', '#D2908F'], lobe_lu: ['lung_l', '#D99A9C'], lobe_ll: ['lung_l', '#CB8890'] };

async function buildChest(kit, s, { onProgress }) {
  const { geo, meta } = await kit.load('models/lungs/lungs.glb', onProgress), infl = [0], cut = kit.plane([0, 0, 1], [0, 0, 1]);
  const spongy = texture((u, v, r) => { const n = 0.82 + 0.18 * r(); return [n, n * 0.97, n * 0.97]; }, { repeat: [14, 14] });
  const lobes = [], caps = [], isR = [], inflR = [0], HIL = new THREE.Vector3(-3.4, 2.5, 0.4);
  for (const [name, [part, color]] of Object.entries(LOBES)) {
    const m = kit.add(part, morph(crevice(geo[name], color, '#8E4F5C', 0.8), field), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.5, clearcoat: 0.25, clippingPlanes: [cut] })); m.morphTargetInfluences = part === 'lung_r' ? inflR : infl; m.frustumCulled = false; lobes.push(m); isR.push(part === 'lung_r');
    caps.push(kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: '#E3A9A8', map: spongy, roughness: 0.8 })));
  }
  const put = (part, name, color, dark) => { const m = kit.add(part, morph(crevice(geo[name], color, dark), field), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.55 })); m.morphTargetInfluences = infl; m.frustumCulled = false; return m; };
  // Lồng ngực (dựng minh họa): xương sườn nâng lên và nở ra theo nhịp thở; trong suốt để thấy phổi
  const ribs = new THREE.Group(); kit.root.add(ribs); const ribMat = new THREE.MeshStandardMaterial({ color: '#EADFC8', roughness: 0.6, transparent: true, opacity: 0.5, depthWrite: false, clippingPlanes: [cut] });
  for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) { const w = Math.sin((Math.PI * (i + 0.8)) / 9.6), A = 11.5 + 3.2 * w, B = 10.3 + 1.2 * w, yb = 11 - i * 2.6; kit.tube('ribcage', Array.from({ length: 21 }, (_, k) => { const ph = 0.18 + (k / 20) * (Math.PI - 0.36); return [sd * A * Math.sin(ph), yb - 5 * (1 + Math.cos(ph)) / 2, 0.3 + B * Math.cos(ph)]; }), 0.33, ribMat, { seg: 30, sides: 8, parent: ribs }); }
  kit.add('ribcage', new THREE.BoxGeometry(2.6, 16, 1), ribMat, ribs).position.set(0, -1, 11.6);
  const pleural = kit.add('pleural_air', new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: '#9FD8EC', transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.2, side: THREE.DoubleSide, clippingPlanes: [cut] })); pleural.position.set(-6.6, 0.4, 0.2); pleural.scale.set(7.6, 14, 10.2); pleural.visible = false;
  const trachea = put('trachea', 'trachea', '#EFE0C6', '#B99C78'); put('bronchi', 'bronchi', '#EBD3B4', '#B58E6B'); const dia = put('diaphragm', 'diaphragm', '#B5564D', '#6E2A28');
  // gân trung tâm của cơ hoành sáng màu hơn phần cơ
  { const g = dia.geometry, p = g.attributes.position, c = g.attributes.color, t = new THREE.Color('#E9D9C2'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(c, i).lerp(t, 0.75 * smooth(-7.5, -5, p.getY(i)) * (1 - smooth(4.5, 7.5, Math.abs(Math.abs(p.getX(i)) - 3)))); c.setXYZ(i, q.r, q.g, q.b); } }

  // Khí chạy theo tâm thật của cây phế quản
  const tp = trachea.geometry.attributes.position, top = []; for (let k = 0; k < 6; k++) { const c = new THREE.Vector3(); let n = 0; const y0 = 17.4 - k * 2.1; for (let i = 0; i < tp.count; i++) if (Math.abs(tp.getY(i) - y0) < 0.5) { c.x += tp.getX(i); c.y += tp.getY(i); c.z += tp.getZ(i); n++; } if (n) top.push(c.multiplyScalar(1 / n).toArray()); }
  const paths = meta.airways.map((a) => { const c = curve([...top, ...a.filter((_, i) => i % 2 === 0 || i === a.length - 1)]); return Array.from({ length: 81 }, (_, i) => c.getPointAt(i / 80)); });
  const N = 156, air = kit.dots(null, N, 0.2, '#6FD3F2'), rnd = seeded(11), off = Array.from({ length: N }, () => rnd() * 1.7 - 0.85);
  const ext = (name, d) => { const p = geo[name].attributes.position, dir = V(d); let b = -1e9, o = 0; for (let i = 0; i < p.count; i++) { const k = p.getX(i) * dir.x + p.getY(i) * dir.y + p.getZ(i) * dir.z; if (k > b) { b = k; o = i; } } return new THREE.Vector3().fromBufferAttribute(p, o); };
  const move = (p, on) => (st) => { const e = breath(st.phase, depthOf(st)).e, f = field(p.x, p.y, p.z), q = new THREE.Vector3(p.x + f[0] * e, p.y + f[1] * e, p.z + f[2] * e); return on && on(st, q) === false ? null : q; };
  const face = (x, y) => (st) => { const e = breath(st.phase, depthOf(st)).e, z = st.cutaway === 'cut' ? st.depth : 6; const f = field(x, y, 0); return new THREE.Vector3(x + f[0] * e, y + f[1] * e, z); };
  const inBlue = new THREE.Color('#6FD3F2'), outGrey = new THREE.Color('#C9A6E8'), rN = seeded(5), pathOf = off.map(() => Math.floor(rN() * paths.length));
  let lastIn = null; Object.assign(air.mesh.material, { depthTest: false, transparent: true }); air.mesh.renderOrder = 90; // thấy được hạt khí bên trong ống
  return {
    cam: { eye: [0.12, 0.12, 1], at: [0, -3.3, 0], r: 23, rx: 16 },
    update(st, dt) {
      const vp = VENT[st.vent] || VENT.normal, ptx = st.lesion === 'ptx'; if (dt) st.phase = (st.phase + dt * vp.rate / 60) % 1; const b = breath(st.phase, vp.depth); infl[0] = b.e; inflR[0] = ptx ? 0 : b.e;
      st.col = dt ? st.col + clamp((ptx ? 1 : 0) - st.col, -dt * 0.8, dt * 0.8) : ptx ? 1 : 0; // phổi phải xẹp dần quanh rốn phổi
      lobes.forEach((m, i) => { if (!isR[i]) return; const k = 1 - 0.5 * st.col; m.scale.setScalar(k); m.position.copy(HIL).multiplyScalar(1 - k); });
      pleural.visible = st.col > 0.02 && st.cutaway !== 'airway'; pleural.material.opacity = 0.3 * st.col; ribs.visible = st.cutaway !== 'airway'; ribs.scale.set(1 + 0.045 * b.e, 1, 1 + 0.035 * b.e); ribs.position.y = 0.5 * b.e;
      const cutOn = st.cutaway === 'cut', ghost = st.cutaway === 'airway'; cut.constant = cutOn ? st.depth : 1e3; caps.forEach((c, i) => { c.group.visible = cutOn && !(isR[i] && st.col > 0.05); });
      lobes.forEach((m) => { const t = m.material; if (t.transparent !== ghost) { t.transparent = ghost; t.needsUpdate = true; } t.opacity = ghost ? 0.16 : 1; t.depthWrite = !ghost; m.renderOrder = ghost ? 60 : 0; });
      air.mesh.visible = st.cutaway !== 'whole'; if (lastIn !== b.inhale) { lastIn = b.inhale; for (let i = 0; i < N; i++) air.color(i, b.inhale ? inBlue : outGrey); }
      for (let i = 0; i < N; i++) { const u = off[i] + b.e * 0.85, path = paths[pathOf[i]]; if (u <= 0 || u >= 1) { air.set(i, 0, 0, 0, 0); continue; } const p = path[Math.floor(u * 80)], f = field(p.x, p.y, p.z); air.set(i, p.x + f[0] * b.e, p.y + f[1] * b.e, p.z + f[2] * b.e, Math.min(1, (1 - u) * 6)); }
    },
    anchors: { trachea: move(new THREE.Vector3(0.2, 12, 1.4)), bronchi: move(V(meta.airways[0].find((p) => p[0] < -2.2) || meta.airways[0][3]), (st) => st.cutaway !== 'whole'), lung_r: face(-7.5, 3), lung_l: face(8, 2), diaphragm: move(ext('diaphragm', [0.35, 0.8, 0.6])), ribcage: (st) => new THREE.Vector3(-14.6 - 0.6 * breath(st.phase, depthOf(st)).e, 3, 0.4), pleural_air: (st) => (st.col > 0.3 ? new THREE.Vector3(-10.5, -4, 7) : null) }
  };
}

async function buildAlveolus(kit, s, { onProgress }) {
  onProgress && onProgress(1); const cut = kit.plane([0, 0, 1], [0, 0, 0]), clip = [cut], R = 2;
  const pink = '#E8A3A8', wob = (g, a, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + a * Math.sin(x * k + 1) * Math.cos(y * k * 1.1) * Math.sin(z * k * 0.9 + 2); p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; };
  // phế nang chính, mở nắp phía trước
  const wall = kit.add('type1', wob(new THREE.SphereGeometry(R, 72, 48), 0.02, 2), kit.mat(pink, { clippingPlanes: clip, roughness: 0.42, clearcoat: 0.5 })); kit.cap(wall, cut, new THREE.MeshStandardMaterial({ color: '#C96F7C', roughness: 0.7 }), { shell: 0.1, size: 12 });
  const thick = kit.add('type1', new THREE.SphereGeometry(R - 0.1, 60, 40), kit.mat('#B98A86', { clippingPlanes: clip, roughness: 0.8 })); const thickCap = kit.cap(thick, cut, new THREE.MeshStandardMaterial({ color: '#9C6A66', roughness: 0.9 }), { shell: 0.24, size: 12 });
  const film = kit.add('surfactant', new THREE.SphereGeometry(R - 0.13, 60, 40), kit.mat('#9FD8EC', { clippingPlanes: clip, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1, clearcoat: 1 }));
  // các phế nang lân cận và ống phế nang
  const near = [[-3.3, 2.6, -1.4, 1.7], [3.3, 2.7, -1.5, 1.75], [-3.1, -2.5, -2.6, 1.8], [3.2, -2.4, -2.7, 1.8], [0, -0.2, -4.7, 2]].map(([x, y, z, r], i) => { const m = kit.add('duct', wob(new THREE.SphereGeometry(r, 48, 32), 0.03, 2 + i * 0.3), kit.mat('#DE9BA2', { roughness: 0.45, clearcoat: 0.4 })); m.position.set(x, y, z); return m; });
  kit.tube('duct', [[0, 1.8, -0.7], [0, 3.3, -0.9], [0.3, 4.6, -1], [0.2, 6.2, -1]], (u) => 0.85 - 0.15 * u, kit.mat('#DDA08E', { roughness: 0.5 }), { seg: 50, sides: 28 });
  for (let i = 0; i < 7; i++) { const m = kit.add('duct', new THREE.TorusGeometry(0.83 - i * 0.012, 0.07, 10, 40), kit.mat('#B65E5C')); m.position.set(0.02 + i * 0.045, 3.1 + i * 0.42, -0.9); m.rotation.x = Math.PI / 2; }
  // mao mạch chạy sát thành, mở nửa trước
  const A0 = 168, A1 = 372, arc = Array.from({ length: 15 }, (_, i) => { const a = ((A0 + ((A1 - A0) * i) / 14) * Math.PI) / 180; return [Math.cos(a) * 2.53, Math.sin(a) * 2.53, 0]; });
  const cap = curve([[-7, 1.7, -0.3], [-5, 1.5, -0.1], [-3.4, 1.35, 0], ...arc, [3.4, 1.35, 0], [5, 1.5, -0.1], [7, 1.7, -0.3]]), Ug = 240, geoCap = tubeGeometry(cap, 0.44, Ug, 24), blue = new THREE.Color('#5563A8'), red = new THREE.Color('#D8433D'), q = new THREE.Color();
  // đoạn nằm sát phế nang: u0..u1
  const pts = Array.from({ length: 401 }, (_, i) => cap.getPointAt(i / 400)), touch = pts.map((p, i) => [i / 400, Math.hypot(p.x, p.y)]).filter(([, d]) => d < 2.6), u0 = touch[0][0], u1 = touch[touch.length - 1][0], along = (u) => clamp((u - u0) / (u1 - u0));
  const col = new Float32Array(geoCap.attributes.position.count * 3); geoCap.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const vessel = kit.add('capillary', geoCap, kit.mat('#FFFFFF', { vertexColors: true, clippingPlanes: clip, roughness: 0.45 })); kit.cap(vessel, cut, new THREE.MeshStandardMaterial({ color: '#8E3348', roughness: 0.7 }), { shell: 0.08, size: 20 });
  const nets = near.map((n) => { const g = new THREE.Group(); kit.root.add(g); return g; }); near.forEach((n, k) => { for (let j = 0; j < 4; j++) { const r = 0; n.geometry.computeBoundingSphere(); const Rn = n.geometry.boundingSphere.radius * 1.0, ax = new THREE.Vector3(Math.sin(k * 2 + j), Math.cos(j * 1.7 + k), 0.4 * Math.sin(j)).normalize(), a = new THREE.Vector3(0, 0, 1).cross(ax).normalize(), b = ax.clone().cross(a); const pt = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * TAU; return a.clone().multiplyScalar(Math.cos(t) * Rn).addScaledVector(b, Math.sin(t) * Rn).addScaledVector(ax, Rn * 0.16 * Math.sin(t * 3 + j + r)).add(n.position); }); kit.tube('capillary', pt, 0.13, kit.mat(j % 2 ? '#B8485A' : '#7A5B9E', { roughness: 0.4 }), { seg: 90, sides: 8, closed: true, parent: nets[k] }); } });
  // tế bào type II và đại thực bào
  for (const a of [118, 205, 318]) { const m = kit.add('type2', wob(new THREE.SphereGeometry(0.26, 24, 18), 0.12, 9), kit.mat('#E7C37A')), r = (a * Math.PI) / 180; m.position.set(Math.cos(r) * 1.72, Math.sin(r) * 1.72, -0.35); const n = kit.add('type2', new THREE.SphereGeometry(0.11, 16, 12), kit.mat('#8A5C93')); n.position.copy(m.position).add(new THREE.Vector3(0, 0, 0.2)); }
  { const m = kit.add('macrophage', wob(new THREE.SphereGeometry(0.34, 32, 24), 0.28, 8), kit.mat('#B9A3D6')); m.position.set(-0.75, 0.75, -1.35); }
  // hồng cầu hai mặt lõm
  const prof = [[0, 0.05], [0.1, 0.055], [0.19, 0.1], [0.27, 0.105], [0.325, 0.05], [0.33, 0], [0.325, -0.05], [0.27, -0.105], [0.19, -0.1], [0.1, -0.055], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), NR = 17, rbc = kit.instanced('rbc', new THREE.LatheGeometry(prof, 28), kit.mat('#FFFFFF', { roughness: 0.4, clearcoat: 0.4 }), NR);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), dark = new THREE.Color('#6B2238'), bright = new THREE.Color('#F0362E');
  const NG = 90, o2 = kit.dots(null, NG, 0.062, '#59C7F0'), co2 = kit.dots(null, NG, 0.062, '#F2A541'), rnd = seeded(3), G = Array.from({ length: NG }, () => ({ a: rnd(), t: rnd(), k: rnd(), z: -rnd() * 0.35 }));
  let key = ''; const gasOf = (st) => { const vp = VENT[st.vent] || VENT.normal; return { pA: clamp(st.pao2 + vp.pA, 30, 140), opt: { p50: bohr(st.bohr, st.vent).p50, pc: vp.pc }, pc: vp.pc }; };
  return {
    cam: { eye: [0.12, 0.14, 1], at: [0, 0.7, -0.6], r: 5.3, rx: 6.2 },
    update(st, dt) {
      if (dt) st.flow = (st.flow + dt * 0.045) % 1; const gs = gasOf(st), k = `${st.pao2}|${st.wall}|${st.vent}|${st.bohr}`;
      if (k !== key) { key = k; const n = geoCap.attributes.color; for (let i = 0; i <= Ug; i++) { const e = exchange(gs.pA, st.wall, along(i / Ug), gs.opt); q.copy(blue).lerp(red, clamp((e.sat - 0.7) / 0.28)); for (let j = 0; j <= 24; j++) n.setXYZ(i * 25 + j, q.r, q.g, q.b); } n.needsUpdate = true; thick.visible = thickCap.group.visible = st.wall === 'thick'; for (const i of [2, 3]) near[i].visible = nets[i].visible = st.wall !== 'area'; film.visible = st.wall !== 'thick'; }
      for (let i = 0; i < NR; i++) { const u = (i / NR + st.flow) % 1, e = exchange(gs.pA, st.wall, along(u), gs.opt); cap.getPointAt(u, pos); cap.getTangentAt(u, T); Q.setFromUnitVectors(up, T); pos.z -= 0.08; rbc.setMatrixAt(i, M.compose(pos, Q, one)); rbc.setColorAt(i, q.copy(dark).lerp(bright, clamp((e.sat - 0.6) / 0.38))); } rbc.instanceMatrix.needsUpdate = true; rbc.instanceColor.needsUpdate = true;
      // hạt khí: chỉ hiện ở nơi còn chênh lệch áp suất riêng phần
      G.forEach((g, i) => { const e = exchange(gs.pA, st.wall, g.a, gs.opt), w = WALL[st.wall], a = ((A0 + (A1 - A0) * g.a) * Math.PI) / 180, t = (g.t + st.flow * 9 * (0.6 + g.k * 0.5)) % 1, fade = Math.min(1, t * 6, (1 - t) * 6);
        const go = ((gs.pA - e.o2) / 60) * w.o2 * 2.6 > g.k, r = mix(0.7, 2.5, t); o2.set(i, Math.cos(a) * r, Math.sin(a) * r, g.z, go ? fade : 0);
        const gc = ((e.co2 - gs.pc) / 5) * w.co2 * 2.2 > g.k, a2 = a + 0.045, r2 = mix(2.5, 0.7, t); co2.set(i, Math.cos(a2) * r2, Math.sin(a2) * r2, g.z - 0.1, gc ? fade : 0); });
    },
    anchors: { lumen: [0.2, 0.3, -0.8], type1: [1.75, 0.9, 0], type2: [-1.56, -0.73, -0.2], surfactant: [0.9, -1.6, -0.3], macrophage: [-0.75, 0.8, -1.05], capillary: [-5, 1.6, 0.2], rbc: [4.2, 1.5, 0.2], membrane: [-0.2, -2.05, 0], duct: [0.3, 4.6, -0.1] }
  };
}

export default {
  id: 'lungs', code: 'Bio 4.2', title: 'Phổi & Phế nang 3D', en: 'Lungs & Alveolus', source: ['chest'], feynman: FEYNMAN, anki: ANKI,
  defaults: { phase: 0.12, cutaway: 'cut', depth: 1.2, flow: 0, pao2: 100, wall: 'normal', vent: 'normal', lesion: 'normal', bohr: 0, col: 0 },
  views: [
    { id: 'chest', vi: 'Phổi & cơ hoành', en: 'Lungs & diaphragm', build: buildChest, part: 'diaphragm', play: ['▶ Cho thở', '❚❚ Dừng thở'], parts: ['trachea', 'bronchi', 'lung_r', 'lung_l', 'diaphragm', 'ribcage', 'pleural_air'], labels: () => ['trachea', 'bronchi', 'lung_r', 'lung_l', 'diaphragm', 'ribcage', 'pleural_air'] },
    { id: 'alveolus', vi: 'Phế nang', en: 'Gas exchange', build: buildAlveolus, part: 'membrane', play: ['▶ Cho máu chảy', '❚❚ Dừng'], parts: ['lumen', 'membrane', 'type1', 'type2', 'surfactant', 'capillary', 'rbc', 'macrophage', 'duct'], labels: () => ['type1', 'type2', 'macrophage', 'capillary', 'rbc', 'membrane', 'duct'] }
  ],
  controls: [
    { view: 'chest', type: 'range', id: 'phase', vi: 'Nhịp thở', en: 'Breath cycle', min: 0, max: 0.999, step: 0.001, stops: true, fmt: (v) => (v < IN ? 'Hít vào' : 'Thở ra') },
    { view: 'chest', type: 'seg', id: 'cutaway', vi: 'Hiển thị', en: 'Display', options: [['whole', 'Nguyên vẹn', 'Intact'], ['cut', 'Cắt mở', 'Cutaway'], ['airway', 'Cây phế quản', 'Airways']] },
    { view: 'chest', type: 'seg', id: 'lesion', vi: 'Bệnh lý', en: 'Pathology', anim: true, options: [['normal', 'Bình thường', 'Normal'], ['ptx', 'Tràn khí màng phổi', 'Pneumothorax']] },
    { view: ['chest', 'alveolus'], type: 'seg', id: 'vent', vi: 'Thông khí', en: 'Ventilation', anim: true, options: [['normal', 'Bình thường', 'Eupnea'], ['hyper', 'Tăng thông khí', 'Hyperventilation'], ['hypo', 'Giảm thông khí', 'Hypoventilation']] },
    { view: ['chest', 'alveolus'], type: 'range', id: 'bohr', vi: 'Hiệu ứng Bohr', en: 'Bohr effect', min: -50, max: 50, step: 1, fmt: (v) => { const b = bohr(v); return `pH ${b.pH.toFixed(2)} · pCO₂ ${b.pCO2.toFixed(0)} · P₅₀ ${b.p50.toFixed(0)}`; } },
    { view: 'chest', type: 'chart', id: 'spiro', vi: 'Thể tích phổi', en: 'Lung volumes (spirogram, mL)', draw: spirogram },
    { view: ['chest', 'alveolus'], type: 'chart', id: 'bohrc', vi: 'Đường cong O₂–Hb', en: 'O₂–Hb dissociation (Bohr)', draw: bohrCurve },
    { view: 'chest', type: 'range', id: 'depth', vi: 'Độ sâu cắt', min: -5, max: 8, step: 0.1, flip: true, when: (s) => s.cutaway === 'cut' },
    { view: 'alveolus', type: 'range', id: 'pao2', vi: 'pO₂ phế nang', en: 'Alveolar pO₂', min: 45, max: 120, step: 1, fmt: (v) => `${v} mmHg` },
    { view: 'alveolus', type: 'seg', id: 'wall', vi: 'Màng hô hấp', en: 'Respiratory membrane', options: [['normal', 'Bình thường', 'Normal'], ['thick', 'Dày lên', 'Fibrosis'], ['area', 'Mất diện tích', 'Emphysema']] }
  ],
  legend: { chest: [['#6FD3F2', 'Khí hít vào'], ['#C9A6E8', 'Khí thở ra']], alveolus: [['#59C7F0', 'O₂'], ['#F2A541', 'CO₂'], ['#5563A8', 'Máu nghèo O₂'], ['#D8433D', 'Máu giàu O₂']] },
  status(view, s) {
    if (view === 'chest') {
      const vp = VENT[s.vent] || VENT.normal, ptx = s.lesion === 'ptx', b = breath(s.phase, vp.depth), v = volumes(s.vent, ptx), L = lungVolume(b.e0, v) / 1000, extra = { hyper: ' Tăng thông khí: thở nhanh và sâu hơn, thải CO₂ nhiều nên pCO₂ giảm, pH tăng (kiềm hô hấp).', hypo: ' Giảm thông khí: thở chậm và nông, CO₂ ứ lại nên pCO₂ tăng, pH giảm (toan hô hấp).', normal: '' }[s.vent];
      if (ptx) return { vi: 'Tràn khí màng phổi (phổi phải)', en: 'Pneumothorax (right lung)', rows: [['Phổi phải', 'XẸP, không nở theo'], ['Nhịp thở', `${vp.rate}/phút`], ['P màng phổi (P)', '760 mmHg'], ['Thể tích phổi', `${L.toFixed(2)} L`]], text: 'Khí lọt vào khoang màng phổi nên áp suất ở đây bằng khí quyển, mất lực kéo giữ phổi mở. Phổi phải xẹp lại do đàn hồi dù lồng ngực và cơ hoành vẫn chuyển động; phổi trái vẫn thông khí bình thường.' + extra, trap: 'Hai khoang màng phổi tách biệt: tràn khí một bên chỉ xẹp phổi bên đó. Bình thường áp suất màng phổi LUÔN âm hơn áp suất phế nang.' };
      return { vi: b.inhale ? 'Hít vào (chủ động)' : 'Thở ra (thụ động lúc nghỉ)', en: b.inhale ? 'Inspiration' : 'Expiration', rows: [['Cơ hoành', b.inhale ? 'CO, hạ xuống' : 'GIÃN, vòm lên'], ['Nhịp thở', `${vp.rate}/phút`], ['P phế nang', `${b.palv.toFixed(1)} mmHg`], ['P màng phổi', `${b.ppl.toFixed(1)} mmHg`], ['Thể tích phổi', `${L.toFixed(2)} L`]],
        text: (b.inhale ? 'Cơ hoành co, lồng ngực rộng ra và kéo phổi nở theo. Thể tích tăng nên áp suất phế nang thấp hơn khí quyển (760 mmHg): khí đi vào.' : 'Cơ hoành giãn, phổi đàn hồi co lại. Thể tích giảm nên áp suất phế nang cao hơn khí quyển: khí đi ra.') + extra, trap: s.vent === 'hyper' ? 'Tăng thông khí làm pCO₂ GIẢM và pH TĂNG (kiềm hô hấp); đường cong O₂–Hb dịch TRÁI. Thở thêm không tăng đáng kể O₂ máu vì Hb đã bão hòa ~98%.' : s.vent === 'hypo' ? 'Giảm thông khí làm pCO₂ TĂNG và pH GIẢM (toan hô hấp). Chính nồng độ CO₂ (không phải O₂) là tín hiệu chính điều hòa nhịp thở.' : b.inhale ? 'Thể tích tăng TRƯỚC, áp suất giảm SAU, rồi khí mới vào (Boyle). Phổi không tự hút khí.' : 'Thở ra lúc nghỉ KHÔNG cần co cơ. Áp suất màng phổi vẫn thấp hơn khí quyển.' };
    }
    const gs = { pA: clamp(s.pao2 + (VENT[s.vent] || VENT.normal).pA, 30, 140), pc: (VENT[s.vent] || VENT.normal).pc }, bo = bohr(s.bohr, s.vent), e = exchange(gs.pA, s.wall, 1, { p50: bo.p50, pc: gs.pc }), n = { normal: ['Khuếch tán qua màng hô hấp', 'Diffusion', 'Mỗi khí tự đi từ nơi áp suất riêng phần cao sang thấp: O₂ vào máu, CO₂ ra phế nang. Bình thường máu cân bằng với phế nang chỉ sau khoảng 1/3 quãng đường mao mạch.', 'Trao đổi khí là khuếch tán THỤ ĐỘNG, không dùng ATP.'], thick: ['Màng dày lên (xơ phổi)', 'Fibrosis', 'Định luật Fick: tốc độ khuếch tán tỉ lệ nghịch với bề dày. O₂ không kịp cân bằng trước khi máu rời mao mạch.', 'O₂ giảm trước CO₂, vì CO₂ tan trong nước tốt hơn và khuếch tán nhanh hơn O₂ khoảng 20 lần.'], area: ['Mất diện tích (khí phế thũng)', 'Emphysema', 'Vách phế nang bị phá, nhiều túi nhỏ gộp thành túi lớn. Diện tích trao đổi giảm nên lượng O₂ vào máu giảm.', 'Khí phế thũng giảm DIỆN TÍCH; xơ phổi tăng BỀ DÀY. Cả hai đều giảm khuếch tán theo Fick.'] }[s.wall];
    return { vi: n[0], en: n[1], rows: [['pO₂ phế nang', `${gs.pA.toFixed(0)} mmHg`], ['pO₂ máu vào → ra', `40 → ${e.o2.toFixed(0)} mmHg`], ['pCO₂ vào → ra', `45 → ${e.co2.toFixed(0)} mmHg`], ['Hb bão hòa O₂', `${Math.round(sat(40, bo.p50) * 100)} → ${Math.round(e.sat * 100)}%`], ['P₅₀ (Bohr)', `${bo.p50.toFixed(1)} mmHg${bo.shift === 'right' ? ' ▶' : bo.shift === 'left' ? ' ◀' : ''}`]], text: n[2] + (bo.shift === 'right' ? ' Đường cong dịch PHẢI (pH thấp, pCO₂ cao, nóng): ở mô Hb nhả thêm O₂; ở phổi bão hòa chỉ giảm nhẹ.' : bo.shift === 'left' ? ' Đường cong dịch TRÁI (kiềm, ít CO₂, lạnh): Hb giữ O₂ chặt hơn, mô nhận O₂ khó hơn.' : ''), trap: n[3] };
  },
  parts: {
    ...PARTS,
    trachea: P('Trachea', 'Khí quản', 'Ống dẫn khí được các vòng sụn chữ C giữ luôn mở. Biểu mô có lông chuyển và tế bào đài đẩy bụi ra ngoài.', 'Dài ~10–12 cm · 16–20 vòng sụn', 'Vòng sụn hở ở phía SAU, chỗ áp vào thực quản.'),
    bronchi: P('Bronchial tree', 'Cây phế quản', 'Khí quản chia hai phế quản chính, rồi phế quản thùy: 3 ở phổi phải, 2 ở phổi trái, và chia nhỏ dần tới phế nang.', '~23 lần chia nhánh', 'Dị vật hay rơi vào phế quản PHẢI vì nó rộng, ngắn và dốc hơn. Tiểu phế quản KHÔNG có sụn.'),
    lung_r: P('Right lung', 'Phổi phải', 'Gồm 3 thùy: trên, giữa, dưới. Lớn hơn phổi trái.', '3 thùy · 2 khe liên thùy', 'Phải 3 thùy, trái 2 thùy. Trên màn hình, phổi phải của người bệnh nằm bên TRÁI bạn.'),
    lung_l: P('Left lung', 'Phổi trái', 'Gồm 2 thùy: trên và dưới. Có khuyết tim để nhường chỗ cho tim.', '2 thùy · 1 khe liên thùy', 'Phổi không có cơ xương để tự nở. Nó nở vì lồng ngực kéo qua màng phổi.'),
    diaphragm: P('Diaphragm', 'Cơ hoành', 'Cơ hít vào chính, hình vòm, ngăn ngực với bụng. Khi co, vòm hạ xuống và dẹt lại.', 'Thần kinh hoành C3–C5 · hạ ~1–2 cm lúc nghỉ', 'Cơ hoành CO là HÍT VÀO. Đây là cơ xương, do thần kinh hoành (phrenic) điều khiển.'),
    lumen: P('Alveolar lumen', 'Lòng phế nang', 'Túi khí ở tận cùng đường dẫn khí. Khí ở đây được làm mới sau mỗi nhịp thở nên luôn giữ chênh lệch áp suất riêng phần với máu.', 'pO₂ ~100 · pCO₂ ~40 mmHg', 'pO₂ phế nang (~100) thấp hơn khí trời (~160) vì trộn với khí cặn, hơi nước và CO₂.'),
    membrane: P('Respiratory membrane', 'Màng hô hấp', 'Khí phải đi qua ba lớp: tế bào phế nang type I, màng đáy chung và nội mô mao mạch.', 'Dày ~0,5 µm · diện tích ~70 m²', 'Mỏng và rộng, hai yếu tố làm khuếch tán nhanh theo định luật Fick.'),
    type1: P('Type I pneumocyte', 'Tế bào phế nang type I', 'Tế bào vảy rất dẹt, phủ gần hết bề mặt phế nang. Đây là nơi khí đi qua.', '~95% diện tích bề mặt', 'Type I để TRAO ĐỔI KHÍ, type II để TIẾT SURFACTANT. Đề hay đổi chỗ hai loại này.'),
    type2: P('Type II pneumocyte', 'Tế bào phế nang type II', 'Tế bào hình khối tiết surfactant và có thể phân chia để thay tế bào type I bị hỏng.', '~5% diện tích', 'Trẻ sinh non thiếu surfactant nên phế nang dễ xẹp (hội chứng suy hô hấp sơ sinh).'),
    surfactant: P('Surfactant', 'Lớp surfactant', 'Hỗn hợp phospholipid và protein trải trên lớp nước lót phế nang, làm giảm sức căng bề mặt.', 'Thành phần chính: DPPC', 'Surfactant GIẢM sức căng bề mặt. Laplace P = 2T/r: phế nang nhỏ dễ xẹp hơn nếu thiếu nó.'),
    capillary: P('Pulmonary capillary', 'Mao mạch phổi', 'Lưới mao mạch bao quanh phế nang. Máu nghèo O₂ đến từ động mạch phổi, máu giàu O₂ rời đi qua tĩnh mạch phổi.', 'Máu ở lại ~0,75 giây', 'ĐỘNG mạch phổi mang máu NGHÈO O₂. Tên gọi theo hướng đi so với tim.'),
    rbc: P('Red blood cell', 'Hồng cầu', 'Chứa hemoglobin, mỗi phân tử gắn tối đa 4 O₂. Hồng cầu đổi từ đỏ sẫm sang đỏ tươi khi nhận O₂.', '~7–8 µm · ~98% O₂ đi cùng Hb', 'CO (carbon monoxide) gắn Hb mạnh hơn O₂ khoảng 200 lần. Phần lớn CO₂ đi dưới dạng HCO₃⁻.'),
    macrophage: P('Alveolar macrophage', 'Đại thực bào phế nang', 'Tế bào miễn dịch đi lại trên mặt phế nang, thực bào bụi và vi khuẩn.', 'Còn gọi là "dust cell"', 'Phế nang không có lông chuyển, nên việc dọn dẹp ở đây là của đại thực bào.'),
    duct: P('Alveolar duct & sac', 'Ống & túi phế nang', 'Đoạn cuối đường dẫn khí, mở vào nhiều phế nang nằm sát nhau.', '~300–500 triệu phế nang', 'Vùng dẫn khí (khí quản tới tiểu phế quản tận) không trao đổi khí: khoảng chết ~150 mL.')
  },
  note: 'Phổi, khí quản, phế quản và cơ hoành là hình BodyParts3D của một nam giới trưởng thành, đã giảm lưới và tô màu lại. Chuyển động thở được dựng minh họa và hơi phóng đại; áp suất và thể tích là số điển hình lúc nghỉ, không phải kết quả đo. Cảnh phế nang là hình dựng, không đúng tỉ lệ; đường pO₂ dọc mao mạch là mô hình rút gọn.'
};
