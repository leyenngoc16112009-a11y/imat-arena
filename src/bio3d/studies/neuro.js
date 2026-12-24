// Bio 4.4 · 3D — Não (BodyParts3D), nơ-ron có myelin và synapse (dựng minh họa).
import { THREE, V, clamp, smooth, mix, seeded, curve, tubeGeometry, crevice } from '../engine.js';
import { vm, naState, kState } from './neuro-physio.js';
import { apGraph, synapseGraph } from './neuro-charts.js';
import { LESION, FEYNMAN, PATH_INFO, ANKI } from '../data/neuro.js';
const P = (en, vi, role, metrics, trap) => ({ en, vi, role, metrics, trap });

// ---- (a) Não
const LOBE = { frontal: ['#D9A08F', '#7E4A40'], parietal: ['#CDB583', '#7A6238'], temporal: ['#A9B98F', '#56683F'], occipital: ['#93AEC9', '#40597A'], limbic: ['#C79ABF', '#6E4569'], insula: ['#C7A58E', '#6F5140'] };
const DEEP = { thalamus: ['#E2A54A', '#8A5A17'], hippocampus: ['#58B79B', '#1F6A56'], amygdala: ['#D8606A', '#7E2831'] };
const MID = { white: ['#EFE3D0', '#B9A78E'], callosum: ['#F4EFE2', '#BDB198'], cerebellum: ['#C98A80', '#5E322D'], pons: ['#D9BE93', '#8E7345'], medulla: ['#CDA878', '#7F6135'], midbrain: ['#E0C9A2', '#92794C'], hypothalamus: ['#E8743B', '#8C3A12'], pituitary: ['#B565C4', '#5F2A6B'] };
const PART_OF = { pons: 'brainstem', medulla: 'brainstem', midbrain: 'brainstem', white: 'white' };
async function buildBrain(kit, s, { onProgress }) {
  const { geo } = await kit.load('models/brain/brain.glb', onProgress), cut = kit.plane([1, 0, 0], [0, 0, 0]), items = [], mats = (c, d) => kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.52, clearcoat: 0.22, clippingPlanes: [cut] });
  const put = (name, part, [c, d], kind, side = 0, gain = 1) => { const m = kit.add(part, crevice(geo[name], c, d, gain), mats(c, d)); items.push({ m, name, part, kind, side, cap: kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), { size: 30 }) }); return m; };
  put('white', 'white', MID.white, 'white'); // tô trước, các cấu trúc khác tô đè lên mặt cắt
  for (const n of ['cerebellum', 'pons', 'medulla', 'midbrain', 'callosum', 'hypothalamus', 'pituitary']) put(n, PART_OF[n] || n, MID[n], n === 'cerebellum' ? 'cerebellum' : 'deep');
  for (const n in DEEP) for (const [e, x] of [['l', 1], ['r', -1]]) put(`${n}_${e}`, n, DEEP[n], 'deep', x);
  for (const n in LOBE) for (const [e, x] of [['l', 1], ['r', -1]]) put(`${n}_${e}`, n, LOBE[n], 'cortex', x, 1.25);
  put('orbital', 'frontal', LOBE.frontal, 'cortex', 0, 1.25);
  const ext = (name, d) => { const p = geo[name].attributes.position, v = V(d).normalize(), t = new THREE.Vector3(), o = new THREE.Vector3(); let b = -1e9; for (let i = 0; i < p.count; i++) { const k = t.fromBufferAttribute(p, i).dot(v); if (k > b) { b = k; o.copy(t); } } return o; }, mid = (name) => { geo[name].computeBoundingBox(); return geo[name].boundingBox.getCenter(new THREE.Vector3()); };
  const shift = (side, k) => side * k * 3.2;
  const lob = (n, d, medial) => (st) => { if (st.bview === 'deep') return null; if (st.bview === 'half') { const p = V(medial); p.x = Math.min(st.bcut, -0.1); return p; } const p = ext(`${n}_l`, d); p.x += shift(1, st.spread); return p; };
  const deep = (n, both) => { const c = mid(n); return (st) => { if (st.bview === 'whole') return null; if (st.bview === 'half') { if (both || c.x < st.bcut - 3) return null; const p = c.clone(); p.x = Math.min(p.x, st.bcut); return p; } return c; }; };
  const anchors = { frontal: lob('frontal', [0.6, 0.35, 0.7], [0, 3.6, 5.6]), parietal: lob('parietal', [0.5, 0.8, -0.35], [0, 4.4, -4.6]), temporal: lob('temporal', [0.9, -0.25, 0.4], [-4, -2, 2]), occipital: lob('occipital', [0.35, 0, -1], [0, 0.2, -7.4]), limbic: (st) => (st.bview === 'half' ? new THREE.Vector3(Math.min(st.bcut, -0.1), 3, 3.6) : null), cerebellum: () => ext('cerebellum', [0.5, -0.4, -0.7]), brainstem: (st) => (st.bview === 'whole' ? mid('medulla').add(new THREE.Vector3(0.5, -1.2, 0.3)) : mid('pons').setX(0).add(new THREE.Vector3(0, -0.4, 1))), callosum: deep('callosum'), thalamus: deep('thalamus_l'), hypothalamus: deep('hypothalamus'), pituitary: deep('pituitary'), hippocampus: deep('hippocampus_l', true), amygdala: deep('amygdala_l', true) };
  { const a = anchors.temporal; anchors.temporal = (st) => (st.bview === 'half' ? null : a(st)); const c = anchors.cerebellum(); anchors.cerebellum = (st) => (st.bview === 'half' ? new THREE.Vector3(Math.min(0, st.bcut), c.y + 1.4, c.z + 1.4) : c); const cc = ext('callosum', [0, 1, 0.1]); anchors.callosum = (st) => (st.bview === 'whole' ? null : new THREE.Vector3(st.bview === 'half' ? Math.min(0, st.bcut) : 0, cc.y - 0.3, cc.z)); const th = mid('thalamus_r'); anchors.thalamus = (st) => (st.bview === 'whole' ? null : st.bview === 'half' ? new THREE.Vector3(Math.min(-0.2, st.bcut), th.y, th.z) : mid('thalamus_l')); }
  return {
    cam: (st) => (st.bview === 'half' ? { eye: [1, 0.12, 0.12], at: [0, -0.9, -0.3], r: 8.6, rx: 9.6 } : st.bview === 'deep' ? { eye: [0.95, 0.25, 0.55], at: [0, -1, -0.4], r: 6.6, rx: 7.6 } : { eye: [0.95, 0.3, 0.5], at: [0, -0.9, -0.3], r: 9.2, rx: 9.8 }),
    update(st) {
      const half = st.bview === 'half', dp = st.bview === 'deep'; cut.constant = half ? st.bcut : 1e3;
      for (const it of items) { const { m, kind, side, cap } = it, t = m.material, ghost = dp && kind !== 'deep'; m.visible = !(dp && kind === 'white'); if (t.transparent !== ghost) { t.transparent = ghost; t.needsUpdate = true; } t.opacity = ghost ? (kind === 'cerebellum' ? 0.35 : 0.07) : 1; t.depthWrite = !ghost; m.renderOrder = ghost ? 70 : 0; const x = half ? 0 : shift(side, st.spread) * (dp ? 0 : 1); m.position.x = x; cap.group.visible = half; }
    },
    anchors
  };
}

// ---- (b) Nơ-ron
export const SPEED = { full: { v: 100, t: 2.6 }, ms: { v: 40, t: 5.2 }, none: { v: 2, t: 11 } };
const NSEG = 7;
async function buildNeuron(kit, s, { onProgress }) {
  onProgress && onProgress(1); const rnd = seeded(77), soma = V([-6.6, 0.9, 0]), body = kit.mat('#C59AC7', { roughness: 0.45, clearcoat: 0.35 }), dend = kit.mat('#B487B8', { roughness: 0.5 });
  { const g = new THREE.SphereGeometry(1.15, 72, 52), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.09 * Math.sin(v.x * 4) * Math.cos(v.y * 3.6) + 0.05 * Math.sin(v.z * 6 + 1), pull = 1 + 0.38 * smooth(0.7, 1.15, v.x) ; p.setXYZ(i, v.x * f * pull, v.y * f * 0.92, v.z * f * 0.8); } g.computeVertexNormals(); const cut = kit.plane([0, 0.25, 1], soma.clone().add(new THREE.Vector3(0, 0, 0.42))); body.clippingPlanes = [cut]; const m = kit.add('soma', g.translate(...soma.toArray()), body); kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: '#E3C6E0', roughness: 0.8 }), { size: 7 }); }
  { const n = kit.add('nucleus', new THREE.SphereGeometry(0.5, 40, 30), kit.mat('#7A4E94', { roughness: 0.4 })); n.position.copy(soma).add(new THREE.Vector3(-0.1, 0.02, 0.2)); const k = kit.add('nucleus', new THREE.SphereGeometry(0.17, 24, 18), kit.mat('#E9B8D4')); k.position.copy(n.position).add(new THREE.Vector3(0.12, 0.1, 0.42)); }
  const grow = (from, dir, len, r, depth) => { const end = from.clone().addScaledVector(dir, len), m = from.clone().lerp(end, 0.55).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.32 * len)); kit.tube('dendrites', [from, m, end], (u) => mix(r, r * 0.55, u), dend, { seg: 16, sides: 9 }); if (!depth) return; for (const g of [-1, 1]) { const d = dir.clone().applyAxisAngle(new THREE.Vector3(0.2, 0.1, 1).normalize(), g * (0.32 + rnd() * 0.32)); d.z += (rnd() - 0.5) * 0.6; grow(end, d.normalize(), len * (0.6 + rnd() * 0.18), r * 0.55, depth - 1); } };
  [105, 140, 172, 205, 238, 68].forEach((a, i) => { const t = (a * Math.PI) / 180, d = new THREE.Vector3(Math.cos(t), Math.sin(t), (i % 3 - 1) * 0.35).normalize(); grow(soma.clone().addScaledVector(d, 0.85), d, 1.25, 0.24, 3); });
  const ax = curve([[-5.45, 0.85, 0], [-4.6, 0.7, 0], [-2.8, 0.2, 0.25], [-0.5, 0.15, 0], [2, -0.35, -0.2], [4.3, -0.45, 0.1], [6.2, -0.1, 0]]), skin = kit.mat('#E3C48F', { roughness: 0.4 });
  kit.add('axon', tubeGeometry(ax, (u) => mix(0.34, 0.15, smooth(0, 0.08, u)), 260, 16), skin); { const m = kit.add('hillock', tubeGeometry(curve([ax.getPointAt(0), ax.getPointAt(0.03), ax.getPointAt(0.065)]), (u) => mix(0.44, 0.19, u), 24, 20), kit.mat('#F0A33B')); m.renderOrder = 1; }
  // các đoạn myelin: đoạn thứ 3 bóc mở để thấy các lớp quấn
  const U0 = 0.09, L = (1 - U0) / NSEG, seg = Array.from({ length: NSEG }, (_, i) => [U0 + i * L + 0.012, U0 + (i + 1) * L - 0.012]), node = Array.from({ length: NSEG + 1 }, (_, i) => U0 + i * L), my = [];
  const part = (a, b, n = 24) => curve(Array.from({ length: n + 1 }, (_, i) => ax.getPointAt(clamp(mix(a, b, i / n)))));
  seg.forEach(([a, b], i) => {
    const g = new THREE.Group(); kit.root.add(g); my.push(g); const shape = (R) => (u) => R * (0.55 + 0.45 * Math.min(1, Math.min(u, 1 - u) * 9));
    if (i !== 2) kit.add('myelin', tubeGeometry(part(a, b), shape(0.44), 60, 26), kit.mat('#F4E9CF', { roughness: 0.35, clearcoat: 0.5 }), g);
    else for (let k = 0; k < 5; k++) { const R = 0.44 - k * 0.055, e = b - (b - a) * 0.13 * k, c = tubeGeometry(part(a, e), shape(R), 60, 26); kit.add('myelin', c, kit.mat(k % 2 ? '#D9BF8E' : '#F6ECD4', { roughness: 0.4 }), g); const ringR = kit.add('myelin', new THREE.TorusGeometry(R * 0.6, 0.03, 8, 30), kit.mat('#C9A66B'), g); ringR.position.copy(ax.getPointAt(e)); ringR.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ax.getTangentAt(e)); }
    const n = kit.add('schwann', new THREE.SphereGeometry(0.17, 20, 14), kit.mat('#5F9E86'), g), m = ax.getPointAt((a + b) / 2); n.scale.set(1.7, 0.7, 1); n.position.set(m.x, m.y + 0.45, m.z + 0.05);
  });
  // cúc tận cùng
  const tip = ax.getPointAt(1), ends = [[8, 1.6, 0.2], [8.4, 0.6, -0.4], [8.5, -0.5, 0.3], [8, -1.5, -0.2]]; ends.forEach((e) => { const p = V(e); kit.tube('terminal', [tip, tip.clone().lerp(p, 0.5).add(new THREE.Vector3(0, -0.12 * Math.sign(e[1]), 0.1)), p], (u) => mix(0.13, 0.08, u), skin, { seg: 24, sides: 10 }); const m = kit.add('terminal', new THREE.SphereGeometry(0.25, 26, 20), kit.mat('#E9B45F')); m.position.copy(p); });
  // vệt sáng của điện thế hoạt động
  const NG = 150, glow = kit.instanced(null, new THREE.TorusGeometry(1, 0.2, 10, 28), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.95, toneMapped: false }), NG), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), sc = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), pt = new THREE.Vector3(), hot = new THREE.Color('#FFD23F'), cool = new THREE.Color('#E86F2E'), c = new THREE.Color(); glow.renderOrder = 40; glow.userData.noPick = true;
  const yAxis = new THREE.Vector3(0, 1, 0), ch = kit.instanced('node', new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), kit.mat('#FFFFFF', { roughness: 0.35 }), (NSEG + 1) * 6);
  const NI = 64, na = kit.dots(null, NI, 0.055, '#FFC93C'), jit = Array.from({ length: NI }, () => [rnd() * 6.283, rnd(), (rnd() - 0.5) * 0.14]);
  const wrapped = (st, u) => { if (st.myelin === 'none') return false; const i = seg.findIndex(([a, b]) => u >= a && u <= b); return i >= 0 && !(st.myelin === 'ms' && (i === 3 || i === 4)); };
  // vị trí mặt trước của xung theo thời gian: đoạn trần đi chậm, đoạn có myelin đi nhanh
  const warp = {}, front = (st, t) => { const k = st.myelin; if (!warp[k]) { const w = [0]; for (let i = 0; i < 400; i++) w.push(w[i] + (wrapped({ myelin: k }, i / 400) ? 0.16 : 1)); warp[k] = w.map((x) => x / w[400]); } const w = warp[k]; let i = 0; while (i < 400 && w[i + 1] < t) i++; return (i + clamp((t - w[i]) / (w[i + 1] - w[i] || 1))) / 400; };
  return {
    cam: { eye: [-0.62, 0.26, 1], at: [-1.1, 0.2, 0], r: 4.2, rx: 10.4 },
    update(st, dt) {
      const ttx = st.drug === 'ttx', ache = st.drug === 'ache';
      if (dt) st.ap += (dt / SPEED[st.myelin].t) * (ache ? 1.3 : 1); if (st.ap > 1.12) st.ap = 0; my.forEach((g, i) => { g.visible = !(st.myelin === 'none' || (st.myelin === 'ms' && (i === 3 || i === 4))); });
      const F = (a) => (a >= 1 ? 2 : front(st, clamp(a))), f0 = F(st.ap), f = ttx ? Math.min(f0, 0.07) : f0, fr = ache ? [f, F((st.ap + 0.55) % 1.12)] : [f], w = 0.035; // AChE ức chế: xung nối tiếp liên tục
      for (let i = 0; i < NG; i++) {
        const u = i / (NG - 1); let k = 0;
        for (const ff of fr) if (!wrapped(st, u)) { const d = ff - u; let kk = d >= -0.01 ? Math.exp(-Math.max(0, d) / w) : 0; if (st.myelin !== 'none') { const n = node.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a)); if (st.myelin === 'full' && u > U0 && Math.abs(n - u) > 0.009) kk = 0; } k = Math.max(k, kk); }
        if (ttx) k *= 0.3; const r = mix(0.36, 0.17, smooth(0, 0.08, u)) * 1.12; sc.set(r, r, r * 1.4).multiplyScalar(k > 0.06 ? 0.85 + 0.3 * k : 0.0001); Q.setFromUnitVectors(z, ax.getTangentAt(u, pt)); ax.getPointAt(u, pt); glow.setMatrixAt(i, M.compose(pt, Q, sc)); glow.setColorAt(i, c.copy(cool).lerp(hot, k));
      } glow.instanceMatrix.needsUpdate = true; glow.instanceColor.needsUpdate = true;
      // Na⁺ vào tại eo đang hoạt động (không có khi bị chặn Na⁺)
      const act = node.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)), on = !ttx && f < 1.05 && Math.abs(act - f) < 0.06; jit.forEach(([a, k, x], i) => { if (!on) { na.set(i, 0, 0, 0, 0); return; } const t = clamp((f - act + 0.06) / 0.12 + k * 0.4 - 0.2), p = ax.getPointAt(clamp(act + x * 0.1)), r = mix(0.75, 0.12, t); na.set(i, p.x + x, p.y + Math.cos(a) * r, p.z + Math.sin(a) * r, t > 0 && t < 1 ? 1 : 0); });
      // đồng bộ đồ thị điện thế: eo gần nhất mà xung đã đi qua; mất myelin làm xung yếu
      let ni = -1; node.forEach((n, i) => { if (n <= f + 1e-6) ni = i; }); st.tau = ttx ? clamp(f0 / 0.12) : ni < 0 ? clamp(f / U0) * 0.999 : clamp((f - node[ni]) / 0.1); st.amp = st.myelin === 'ms' && ni >= 3 && ni <= 5 ? 0.55 : 1;
      // kênh cổng điện thế tại từng eo: 3 kênh Na⁺ (vàng) + 3 kênh K⁺ (xanh)
      for (let i = 0; i <= NSEG; i++) { const t = ttx ? 0 : f < node[i] ? 0 : clamp((f - node[i]) / 0.1); ax.getPointAt(node[i], pt); for (let j = 0; j < 6; j++) { const a = (j * Math.PI) / 3, rr = V([0, Math.cos(a), Math.sin(a)]), isNa = j % 2 === 0, stt = isNa ? naState(t, ttx) : kState(t), open = stt === 'open'; Q.setFromUnitVectors(yAxis, rr); sc.set(1, open ? 1.9 : 0.8, 1); ch.setMatrixAt(i * 6 + j, M.compose(pt.clone().addScaledVector(rr, 0.2), Q, sc)); ch.setColorAt(i * 6 + j, c.set(isNa ? { closed: '#B58A2B', open: '#FFD23F', inactive: '#8A8A8A', blocked: '#E5484D' }[stt] : open ? '#5AA2FF' : '#4B6FA8')); } } ch.instanceMatrix.needsUpdate = true; ch.instanceColor.needsUpdate = true;
    },
    anchors: { dendrites: [-8.1, 2.4, 0.2], soma: [-6.6, 1.9, 0.3], nucleus: [-6.6, 0.95, 0.75], hillock: ax.getPointAt(0.03), axon: (st) => (st.myelin === 'none' ? ax.getPointAt(0.4) : null), myelin: (st) => (st.myelin === 'none' ? null : ax.getPointAt((seg[2][0] + seg[2][1]) / 2).add(new THREE.Vector3(0, -0.35, 0.2))), schwann: (st) => (st.myelin === 'none' ? null : ax.getPointAt((seg[1][0] + seg[1][1]) / 2).add(new THREE.Vector3(0, 0.5, 0.1))), node: (st) => (st.myelin === 'none' ? null : ax.getPointAt(node[5])), terminal: [8.45, -0.5, 0.4] }
  };
}

// ---- (c) Synapse hóa học
const STEPS = [[0, 'Xung tới cúc tận cùng', 'Action potential arrives', 'Điện thế hoạt động lan tới màng trước synapse và khử cực màng.'], [0.14, 'Ca²⁺ đi vào', 'Ca²⁺ influx', 'Kênh Ca²⁺ cổng điện thế mở, Ca²⁺ khuếch tán từ khe synapse vào cúc tận cùng.'], [0.32, 'Xuất bào túi synapse', 'Exocytosis', 'Ca²⁺ làm protein SNARE kéo túi hòa vào màng trước, đổ chất dẫn truyền ra khe.'], [0.5, 'Gắn thụ thể, Na⁺ vào', 'Receptor binding', 'Chất dẫn truyền khuếch tán qua khe và gắn thụ thể ở màng sau. Kênh cổng ligand mở, Na⁺ vào gây EPSP.'], [0.74, 'Dọn chất dẫn truyền', 'Clearance', 'Chất dẫn truyền bị enzyme phân hủy (AChE) hoặc được thu hồi về màng trước, nên tín hiệu dừng lại.']];
export const stepAt = (p) => { let i = 0; while (i < 4 && p >= STEPS[i + 1][0]) i++; return i; };
async function buildSynapse(kit, s, { onProgress }) {
  onProgress && onProgress(1); const cut = kit.plane([0, 0, 1], [0, 0, 0.3]), rnd = seeded(21), Y0 = 0.55, Y1 = -0.75;
  // cúc tận cùng: mặt dưới phẳng, thân nối lên sợi trục
  const prof = [[0.001, Y0], [1.6, Y0], [2.35, Y0 + 0.1], [2.75, Y0 + 0.6], [2.7, 1.9], [2.1, 2.8], [1.1, 3.4], [0.62, 4], [0.55, 5.4], [0.5, 5.41], [0.001, 5.42]].map(([x, y]) => new THREE.Vector2(x, y)), bg = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(90).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), Math.max(Y0, p.y))), 72);
  const pre = kit.add('presynaptic', bg, kit.mat('#D9A7D3', { clippingPlanes: [cut], roughness: 0.4, clearcoat: 0.4 })); kit.cap(pre, cut, new THREE.MeshStandardMaterial({ color: '#A9669F' }), { shell: 0.1, size: 14 });
  // gai sợi nhánh nhận tín hiệu
  const post = new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, Y1], [1.7, Y1], [2.6, Y1 - 0.12], [3, Y1 - 0.6], [2.8, Y1 - 1.25], [1.9, Y1 - 1.8], [1.1, Y1 - 2.4], [0.85, Y1 - 3.4], [0.001, Y1 - 3.42]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), Math.min(Y1, p.y))).reverse(), 72);
  const pm = kit.add('postsynaptic', post, kit.mat('#8FB2CF', { clippingPlanes: [cut], roughness: 0.45, clearcoat: 0.3 })); kit.cap(pm, cut, new THREE.MeshStandardMaterial({ color: '#6D8FB0' }), { shell: 0.1, size: 14 });
  // ty thể
  { const g = new THREE.CapsuleGeometry(0.34, 0.85, 12, 30), h = new THREE.Group(); kit.root.add(h); h.position.set(1.35, 2.15, -0.35); h.rotation.z = 1.1; kit.add('mito', g, kit.mat('#E08B4E'), h); for (let i = 0; i < 6; i++) { const t = kit.add('mito', new THREE.TorusGeometry(0.33, 0.028, 8, 28), kit.mat('#A9532A'), h); t.position.y = (i - 2.5) * 0.18; t.rotation.x = Math.PI / 2; } }
  // túi synapse
  const NV = 15, ves = Array.from({ length: NV }, (_, i) => ({ x: i < 5 ? -1.6 + i * 0.8 : (rnd() - 0.6) * 3.2, y: i < 5 ? Y0 + 0.42 : 1.35 + rnd() * 1.3, z: i < 5 ? -0.15 - (i % 2) * 0.35 : -0.1 - rnd() * 1.1, dock: i < 5 })), vm = ves.map((v) => { const m = kit.add('vesicle', new THREE.SphereGeometry(0.26, 28, 20), kit.mat('#7FC9A4', { transparent: true, opacity: 0.72, roughness: 0.25, clearcoat: 0.6 })); m.position.set(v.x, v.y, v.z); return m; });
  // kênh Ca²⁺ và thụ thể
  const chan = [-1.98, -1.2, -0.4, 0.4, 1.2, 1.98].map((x, i) => { const m = kit.add('ca_channel', new THREE.CylinderGeometry(0.13, 0.13, 0.36, 18), kit.mat('#4C86D8')); m.position.set(x, Y0 + 0.03, -0.02 - (i % 2) * 0.2); return m; });
  const rec = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(), x = -2 + i * 0.5; g.position.set(x, Y1 - 0.02, -0.02 - (i % 2) * 0.3); kit.root.add(g); return [-1, 1].map((e) => { const m = kit.add('receptor', new THREE.CapsuleGeometry(0.075, 0.34, 8, 14), kit.mat('#E2574C'), g); m.position.x = e * 0.09; return [m, e]; }); });
  const NT = 100, nt = kit.dots(null, NT, 0.062, '#2FAE7A'), NC = 40, ca = kit.dots(null, NC, 0.07, '#4C86D8'), NN = 45, na = kit.dots(null, NN, 0.065, '#FFC93C'), T = Array.from({ length: NT }, (_, i) => ({ v: i % 5, a: rnd() * 6.28, r: Math.cbrt(rnd()) * 0.17, b: rnd(), k: rnd(), x: (rnd() - 0.5) * 1.6 })), rr = Array.from({ length: 60 }, () => [rnd(), rnd(), rnd()]);
  const ring = kit.add(null, new THREE.TorusGeometry(0.62, 0.1, 12, 40), new THREE.MeshBasicMaterial({ color: '#FFD23F', toneMapped: false })); ring.rotation.x = Math.PI / 2;
  return {
    cam: { eye: [0.1, 0.12, 1], at: [0, 0.75, -0.4], r: 3.6, rx: 4.6 },
    update(st, dt) {
      if (dt) st.syn = (st.syn + dt / 9) % 1; const p = st.syn, rel = st.drug === 'ttx' ? 0 : 1, ache = st.drug === 'ache'; ring.visible = p < 0.14 && !!rel; const ry = mix(5.2, 0.7, p / 0.14); ring.position.set(0, ry, 0); ring.scale.setScalar(ry > 3.8 ? 1 : mix(1, 4.2, smooth(3.9, 2.2, ry) || clamp((3.9 - ry) / 1.7)));
      const open = rel * smooth(0.13, 0.17, p) * (1 - smooth(0.36, 0.42, p)); chan.forEach((m) => { m.scale.set(1 + 0.5 * open, 1, 1 + 0.5 * open); });
      const fuse = rel * smooth(0.32, 0.44, p), back = rel * smooth(0.86, 0.99, p); vm.forEach((m, i) => { const v = ves[i]; if (!v.dock) { m.position.y = v.y + 0.03 * Math.sin(p * 40 + i); return; } const y = mix(v.y, Y0 + 0.06, fuse); m.position.y = back > 0 ? mix(1.2, v.y, back) : y; const k = back > 0 ? back : 1 - 0.75 * smooth(0.4, 0.5, p) * rel; m.scale.set(k * (1 + 0.5 * fuse * (back ? 0 : 1)), k * (1 - 0.55 * fuse * (back ? 0 : 1)), k); m.visible = back > 0 || p < 0.52 || !rel; });
      const go = rel * smooth(0.52, 0.58, p) * (ache ? 1 : 1 - smooth(0.76, 0.84, p)); rec.forEach((r) => r.forEach(([m, e]) => { m.position.x = e * (0.09 + 0.055 * go); m.rotation.z = -e * 0.2 * go; }));
      T.forEach((t, i) => { const v = ves[t.v], x0 = v.x + Math.cos(t.a) * t.r, y0 = mix(v.y, Y0 + 0.06, fuse) + Math.sin(t.a) * t.r, z0 = v.z + 0.1, rx = -2 + Math.round((v.x + t.x + 2) / 0.5) * 0.5, d = rel * smooth(0.42 + t.b * 0.06, 0.58 + t.b * 0.06, p), gone = ache ? 0 : smooth(0.76 + t.b * 0.08, 0.86 + t.b * 0.08, p); if (p > 0.95 && rel && !ache) { nt.set(i, x0, mix(1.2, v.y, back) + Math.sin(t.a) * t.r, z0, back); return; } const x = mix(x0, clamp(rx, -2, 2) + (t.k - 0.5) * 0.1, d), y = mix(y0, Y1 + 0.24 + t.b * 0.1, d) + gone * (t.k > 0.5 ? 1.0 : 0.2); nt.set(i, x + gone * (t.k - 0.5) * 1.4, y, mix(z0, 0.05, d), 1 - gone); });
      for (let i = 0; i < NC; i++) { const [a, b, c] = rr[i], q = clamp((p - 0.15 - a * 0.14) / 0.12), x = [-1.98, -1.2, -0.4, 0.4, 1.2, 1.98][i % 6]; ca.set(i, x + (b - 0.5) * (q < 0.4 ? 0.12 : 0.7), mix(Y0 - 0.5, Y0 + 0.9 + c * 0.4, q), 0.02 - c * 0.2, rel * (p < 0.5 ? 1 - smooth(0.44, 0.5, p) : smooth(0.9, 1, p) * (q > 0 ? 0.001 : 1))); }
      for (let i = 0; i < NN; i++) { const [a, b, c] = rr[i], q = !rel ? 0 : ache && p > 0.6 ? (p * 6 + a) % 1 : clamp((p - 0.55 - a * 0.16) / 0.1), x = -2 + (i % 9) * 0.5; na.set(i, x + (b - 0.5) * 0.1 + (q > 0.6 ? (c - 0.5) * 0.4 * (q - 0.6) * 2 : 0), mix(Y1 + 0.55, Y1 - 0.85, q), 0.02, q > 0 && q < 1 ? 1 : 0); }
    },
    anchors: { presynaptic: [-2.35, 2.2, 0.3], vesicle: [-1.6, 1.05, 0.1], ca_channel: [1.98, 0.6, 0.1], cleft: [2.75, -0.1, 0.2], receptor: [1.5, -0.7, 0.1], postsynaptic: [-2.2, -1.9, 0.3], mito: [1.35, 2.2, 0], transmitter: (st) => (st.syn > 0.5 && st.syn < 0.8 ? [-0.5, -0.45, 0.1] : [0, 1, 0.1]) }
  };
}

const STUDY = {
  id: 'neuro', code: 'Bio 4.4', feynman: FEYNMAN, anki: ANKI, title: 'Não, Nơ-ron & Synapse 3D', en: 'Brain, Neuron & Synapse', source: ['brain'],
  defaults: { bview: 'whole', bcut: 0, spread: 0, myelin: 'full', ap: 0.02, syn: 0.02, drug: 'none', tau: 0, amp: 1 },
  views: [
    { id: 'brain', vi: 'Não', en: 'Brain', build: buildBrain, part: 'frontal', parts: ['frontal', 'parietal', 'temporal', 'occipital', 'limbic', 'cerebellum', 'brainstem', 'callosum', 'white', 'thalamus', 'hypothalamus', 'pituitary', 'hippocampus', 'amygdala', 'insula'], labels: (s) => (s.bview === 'whole' ? ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'brainstem'] : s.bview === 'half' ? ['frontal', 'parietal', 'occipital', 'limbic', 'callosum', 'thalamus', 'hypothalamus', 'pituitary', 'brainstem', 'cerebellum'] : ['callosum', 'thalamus', 'hypothalamus', 'pituitary', 'hippocampus', 'amygdala', 'brainstem', 'cerebellum']) },
    { id: 'neuron', vi: 'Nơ-ron', en: 'Myelinated neuron', build: buildNeuron, part: 'node', play: ['▶ Phát xung', '❚❚ Dừng'], parts: ['dendrites', 'soma', 'nucleus', 'hillock', 'axon', 'myelin', 'schwann', 'node', 'terminal'], labels: () => ['dendrites', 'soma', 'nucleus', 'hillock', 'axon', 'myelin', 'schwann', 'node', 'terminal'] },
    { id: 'synapse', vi: 'Synapse', en: 'Chemical synapse', build: buildSynapse, part: 'vesicle', play: ['▶ Truyền tin', '❚❚ Dừng'], parts: ['presynaptic', 'vesicle', 'transmitter', 'ca_channel', 'cleft', 'receptor', 'postsynaptic', 'mito'], labels: () => ['presynaptic', 'vesicle', 'ca_channel', 'cleft', 'receptor', 'postsynaptic', 'mito'] }
  ],
  controls: [
    { view: 'brain', type: 'seg', id: 'bview', en: 'Display', vi: 'Hiển thị', recam: true, options: [['whole', 'Toàn não', 'Whole'], ['half', 'Bổ dọc', 'Sagittal cut'], ['deep', 'Cấu trúc sâu', 'Deep structures']] },
    { view: 'brain', type: 'range', id: 'bcut', vi: 'Vị trí cắt', min: -5.5, max: 5.5, step: 0.1, flip: true, when: (s) => s.bview === 'half' },
    { view: 'brain', type: 'range', id: 'spread', vi: 'Tách hai bán cầu', min: 0, max: 1, step: 0.01, when: (s) => s.bview === 'whole' },
    { view: ['neuron', 'synapse'], type: 'seg', id: 'drug', vi: 'Thuốc / Chặn kênh', en: 'Channel blocker / drug', anim: true, reset: { ap: 0, syn: 0 }, options: [['none', 'Bình thường', 'Normal'], ['ttx', 'Gây tê / TTX (chặn Na⁺)', 'Local anaesthetic / TTX'], ['ache', 'Ức chế AChE', 'AChE inhibitor']] },
    { view: 'neuron', type: 'seg', id: 'myelin', vi: 'Bao myelin / Mất myelin', en: 'Myelin / Demyelination', reset: { ap: 0 }, options: [['full', 'Đủ myelin', 'Myelinated'], ['ms', 'Mất một đoạn', 'Demyelinated'], ['none', 'Không myelin', 'Unmyelinated']] },
    { view: 'neuron', type: 'range', id: 'ap', vi: 'Vị trí xung', en: 'Impulse position', min: 0, max: 1, step: 0.002, stops: true },
    { view: 'neuron', type: 'chart', id: 'apg', vi: 'Đồ thị điện thế hoạt động (mV)', en: 'Action potential graph', draw: apGraph },
    { view: 'synapse', type: 'chart', id: 'syng', vi: 'Đồ thị synapse (mV)', en: 'Synapse graph', draw: synapseGraph },
    { view: 'synapse', type: 'range', id: 'syn', vi: 'Tiến trình', en: 'Progress', min: 0, max: 0.999, step: 0.001, stops: true, fmt: (v) => `Bước ${stepAt(v) + 1}/5` }
  ],
  legend: { neuron: [['#FFD23F', 'Vùng đang khử cực'], ['#FFC93C', 'Na⁺ đi vào']], synapse: [['#4C86D8', 'Ca²⁺'], ['#2FAE7A', 'Chất dẫn truyền'], ['#FFC93C', 'Na⁺']] },
  status(view, s) {
    if (view === 'brain') return { whole: { vi: 'Các thùy của đại não', en: 'Cerebral lobes', rows: [['Trán', 'Vận động, kế hoạch'], ['Đỉnh', 'Cảm giác thân thể'], ['Thái dương', 'Nghe, ngôn ngữ'], ['Chẩm', 'Thị giác']], text: 'Rãnh trung tâm ngăn thùy trán (vỏ vận động) với thùy đỉnh (vỏ cảm giác). Mỗi bán cầu điều khiển nửa người đối bên.', trap: 'Bán cầu TRÁI điều khiển nửa người PHẢI vì đường vận động bắt chéo ở hành não.' }, half: { vi: 'Mặt cắt dọc giữa', en: 'Midsagittal section', rows: [['Trên thể chai', 'Hồi đai (hệ viền)'], ['Dưới thể chai', 'Đồi thị'], ['Dưới đồi thị', 'Vùng dưới đồi'], ['Treo phía dưới', 'Tuyến yên']], text: 'Nhìn từ trên xuống: thể chai, đồi thị, vùng dưới đồi rồi tuyến yên. Thân não gồm trung não, cầu não, hành não.', trap: 'Vùng DƯỚI ĐỒI (hypothalamus) điều khiển tuyến yên. ĐỒI THỊ (thalamus) là trạm chuyển tiếp cảm giác.' }, deep: { vi: 'Cấu trúc sâu', en: 'Deep structures', rows: [['Hồi hải mã', 'Trí nhớ mới'], ['Hạnh nhân', 'Sợ hãi, cảm xúc'], ['Đồi thị', 'Chuyển tiếp cảm giác'], ['Vùng dưới đồi', 'Nội môi, hormone']], text: 'Vỏ não được làm mờ để thấy các nhân nằm sâu. Hồi hải mã và hạnh nhân nằm trong thùy thái dương.', trap: 'Khứu giác là giác quan KHÔNG đi qua đồi thị trước khi tới vỏ não.' } }[s.bview];
    if (view === 'neuron') { const m = s.myelin, v = SPEED[m], pi = PATH_INFO[s.drug], mv = vm(s.tau, { amp: s.amp ?? 1, ttx: s.drug === 'ttx' }); const o = { vi: { full: 'Dẫn truyền nhảy cóc', ms: 'Mất myelin một đoạn', none: 'Dẫn truyền liên tục' }[m], en: { full: 'Saltatory conduction', ms: 'Demyelination', none: 'Continuous conduction' }[m], rows: [['Tốc độ điển hình', m === 'full' ? 'tới ~100 m/s' : m === 'ms' ? 'chậm hoặc tắc' : '~0,5–2 m/s'], ['Tạo lại xung ở', m === 'full' ? 'Eo Ranvier' : m === 'ms' ? 'Eo + đoạn trần' : 'Dọc cả sợi'], ['Biên độ', m === 'ms' ? 'Có thể tắt giữa chừng' : 'Không giảm']], text: { full: 'Myelin cách điện nên dòng ion chỉ qua màng ở eo Ranvier. Điện thế hoạt động được tạo lại ở từng eo, trông như nhảy từ eo này sang eo khác.', ms: 'Ở đoạn mất myelin, dòng điện bị rò nên xung đi chậm lại và có thể không tới được eo kế tiếp. Đây là cơ chế của bệnh đa xơ cứng.', none: 'Không có myelin, từng đoạn màng liền kề phải khử cực lần lượt nên xung đi chậm hơn nhiều.' }[m], trap: { full: 'Kích thích mạnh hơn KHÔNG làm xung to hơn hay nhanh hơn, chỉ làm TẦN SỐ xung tăng (tất cả hoặc không).', ms: 'Đa xơ cứng phá myelin ở TRUNG ƯƠNG (oligodendrocyte). Guillain–Barré phá myelin ở NGOẠI BIÊN (Schwann).', none: 'Sợi trục TO hơn dẫn nhanh hơn vì điện trở trong thấp hơn. Myelin và đường kính là hai yếu tố quyết định.' }[m], v };
      o.rows = [['Điện thế tại eo (đồ thị)', `${mv.toFixed(0)} mV`], ...o.rows]; return pi ? { ...o, vi: pi.vi, en: pi.en, text: pi.text, trap: pi.trap } : o; }
    const i = stepAt(s.syn), x = STEPS[i], o = { vi: `Bước ${i + 1}: ${x[1]}`, en: x[2], rows: [['Kênh Ca²⁺', s.syn > 0.14 && s.syn < 0.4 ? 'MỞ' : 'ĐÓNG'], ['Thụ thể', s.syn > 0.54 && s.syn < 0.8 ? 'MỞ' : 'ĐÓNG'], ['Chiều truyền', 'Trước → sau']], text: x[3], trap: ['Synapse hóa học truyền MỘT CHIỀU, vì túi chỉ có ở màng trước và thụ thể chỉ có ở màng sau.', 'Tín hiệu trực tiếp gây xuất bào là Ca²⁺ đi vào, không phải Na⁺.', 'Chất dẫn truyền ra khe bằng XUẤT BÀO (cần ATP), không qua kênh.', 'Qua khe synapse là KHUẾCH TÁN. Thụ thể ở đây là kênh cổng LIGAND, không phải cổng điện thế.', 'Ức chế AChE (chất độc thần kinh, thuốc trừ sâu phospho hữu cơ) làm ACh ở lại lâu và gây co cứng.'][i] }, pi = PATH_INFO[s.drug]; return pi ? { ...o, vi: pi.vi, en: pi.en, text: pi.text, trap: pi.trap } : o;
  },
  parts: {
    frontal: P('Frontal lobe', 'Thùy trán', 'Vận động chủ ý, lập kế hoạch, ra quyết định. Vỏ vận động sơ cấp nằm ở hồi trước trung tâm; vùng Broca (nói) thường ở bán cầu trái.', 'Trước rãnh trung tâm', 'Broca: hiểu được nhưng NÓI khó. Wernicke: nói trôi chảy nhưng KHÔNG hiểu.'),
    parietal: P('Parietal lobe', 'Thùy đỉnh', 'Cảm giác thân thể (chạm, đau, nhiệt, vị trí cơ thể) và định hướng không gian.', 'Vỏ cảm giác: hồi sau trung tâm', 'Vận động ở TRƯỚC, cảm giác ở SAU rãnh trung tâm.'),
    temporal: P('Temporal lobe', 'Thùy thái dương', 'Nghe, hiểu ngôn ngữ (vùng Wernicke) và trí nhớ (hồi hải mã nằm bên trong).', 'Dưới rãnh bên', 'Vỏ thính giác ở thùy THÁI DƯƠNG, không phải thùy chẩm.'),
    occipital: P('Occipital lobe', 'Thùy chẩm', 'Xử lý thị giác. Vỏ thị giác sơ cấp nằm quanh rãnh cựa.', 'Phía sau cùng của đại não', 'Đánh vào SAU đầu có thể gây rối loạn nhìn dù mắt bình thường.'),
    limbic: P('Limbic cortex (cingulate & parahippocampal)', 'Vỏ hệ viền', 'Hồi đai và hồi cạnh hải mã, liên quan cảm xúc, động lực và trí nhớ.', 'Ôm quanh thể chai', 'Hệ viền gồm cả hồi hải mã và hạnh nhân.'),
    insula: P('Insula', 'Thùy đảo', 'Vỏ não nằm sâu trong rãnh bên, liên quan vị giác và cảm giác nội tạng.', 'Bị thùy trán, đỉnh, thái dương che', 'Không nhìn thấy từ ngoài nếu không tách rãnh bên.'),
    cerebellum: P('Cerebellum', 'Tiểu não', 'Phối hợp động tác, giữ thăng bằng và tư thế. Không khởi phát vận động.', '~10% thể tích, ~80% số nơ-ron của não', 'Tổn thương tiểu não gây THẤT ĐIỀU (mất phối hợp), không gây liệt. Triệu chứng ở CÙNG bên.'),
    brainstem: P('Brainstem', 'Thân não', 'Gồm trung não, cầu não và hành não. Hành não chứa trung tâm hô hấp, tim mạch và phản xạ nuốt, nôn.', 'Trung não · cầu não · hành não', 'Trung tâm nhịp thở và tim ở HÀNH NÃO (medulla). Tổn thương ở đây có thể tử vong.'),
    white: P('Cerebral white matter', 'Chất trắng', 'Các bó sợi trục có myelin nối các vùng vỏ não với nhau và với phần dưới.', 'Trắng vì myelin', 'Não: chất xám ở NGOÀI. Tủy sống: chất xám ở TRONG.'),
    callosum: P('Corpus callosum', 'Thể chai', 'Bó sợi lớn nhất, nối hai bán cầu đại não.', '~200 triệu sợi trục', 'Cắt thể chai từng dùng để điều trị động kinh nặng, gây hội chứng "não tách đôi".'),
    thalamus: P('Thalamus', 'Đồi thị', 'Trạm chuyển tiếp gần như mọi cảm giác lên vỏ não, trừ khứu giác.', 'Hai bên não thất ba', 'Thalamus chuyển tiếp CẢM GIÁC; hypothalamus giữ NỘI MÔI.'),
    hypothalamus: P('Hypothalamus', 'Vùng dưới đồi', 'Điều hòa thân nhiệt, đói, khát, nhịp ngày đêm và điều khiển tuyến yên. Tổng hợp ADH và oxytocin.', 'Nặng ~4 g', 'ADH và oxytocin được TỔNG HỢP ở đây, chỉ được dự trữ và GIẢI PHÓNG ở thùy sau tuyến yên.'),
    pituitary: P('Pituitary gland', 'Tuyến yên', 'Thùy trước tiết GH, TSH, ACTH, FSH, LH, prolactin. Thùy sau giải phóng ADH và oxytocin.', '~1 cm, treo dưới vùng dưới đồi', 'Thùy trước nhận lệnh bằng HORMONE qua hệ cửa; thùy sau nhận lệnh bằng SỢI TRỤC.'),
    hippocampus: P('Hippocampus', 'Hồi hải mã', 'Hình thành trí nhớ dài hạn mới và định hướng không gian.', 'Trong thùy thái dương', 'Tổn thương hai bên: không tạo được trí nhớ MỚI, trí nhớ cũ thường vẫn còn.'),
    amygdala: P('Amygdala', 'Hạnh nhân', 'Xử lý sợ hãi và cảm xúc, gắn cảm xúc với trí nhớ.', 'Ngay trước hồi hải mã', 'Amygdala cho CẢM XÚC, hippocampus cho TRÍ NHỚ.'),
    dendrites: P('Dendrites', 'Sợi nhánh', 'Nhận tín hiệu từ nơ-ron khác và đưa về thân.', 'Tín hiệu đi VÀO thân', 'Sợi nhánh mang tín hiệu VÀO, sợi trục mang tín hiệu RA.'),
    soma: P('Cell body (soma)', 'Thân nơ-ron', 'Chứa nhân, lưới nội chất hạt (thể Nissl) và ty thể. Nơi cộng gộp tín hiệu tới.', 'Có thể Nissl', 'Cụm thân nơ-ron: nhân (nucleus) ở trung ương, hạch (ganglion) ở ngoại biên.'),
    nucleus: P('Nucleus', 'Nhân', 'Chứa DNA. Nhân con lớn vì nơ-ron tổng hợp nhiều protein.', 'Dừng ở G₀', 'Hầu hết nơ-ron trưởng thành không phân chia.'),
    hillock: P('Axon hillock', 'Đồi sợi trục', 'Nơi các điện thế sau synapse được cộng gộp. Nếu chạm ngưỡng thì điện thế hoạt động khởi phát ở đoạn đầu sợi trục ngay cạnh.', 'Ngưỡng ~−55 mV', 'Điện thế hoạt động bắt đầu ở ĐÂY, không phải ở sợi nhánh.'),
    axon: P('Axon', 'Sợi trục', 'Dẫn điện thế hoạt động từ thân tới cúc tận cùng.', 'Dài tới ~1 m', 'Biên độ xung KHÔNG giảm theo quãng đường vì được tạo lại liên tục.'),
    myelin: P('Myelin sheath', 'Bao myelin', 'Nhiều lớp màng giàu lipid quấn quanh sợi trục. Đoạn thứ ba trên hình được bóc mở để thấy các lớp.', 'Cách điện', 'Myelin làm tăng tốc độ VÀ tiết kiệm ATP, vì ít ion phải bơm lại.'),
    schwann: P('Schwann cell', 'Tế bào Schwann', 'Tế bào thần kinh đệm ngoại biên, mỗi tế bào quấn một đoạn của một sợi trục.', 'Một đoạn ~0,2–2 mm', 'Ngoại biên: SCHWANN (1 đoạn). Trung ương: OLIGODENDROCYTE (nhiều đoạn).'),
    node: P('Node of Ranvier', 'Eo Ranvier', 'Khoảng hở giữa hai đoạn myelin, tập trung rất nhiều kênh Na⁺ cổng điện thế.', 'Rộng ~1 µm', 'Điện thế hoạt động chỉ được tạo lại ở eo. Dòng điện giữa hai eo vẫn chạy bên trong sợi trục.'),
    terminal: P('Axon terminals', 'Cúc tận cùng', 'Đầu nhánh sợi trục, chứa túi chất dẫn truyền. Mở tab Synapse để phóng to.', 'Tạo synapse', 'Kênh ở đây là kênh Ca²⁺ cổng điện thế.'),
    presynaptic: P('Presynaptic terminal', 'Cúc trước synapse', 'Phần phình cuối sợi trục, chứa túi synapse, ty thể và kênh Ca²⁺.', 'Có túi synapse', 'Nhận ra phía trước nhờ có TÚI, phía sau nhờ có THỤ THỂ.'),
    vesicle: P('Synaptic vesicles', 'Túi synapse', 'Túi màng chứa chất dẫn truyền, hòa vào màng khi có Ca²⁺.', '~40 nm', 'Botulinum toxin cắt SNARE, chặn giải phóng ACh gây liệt MỀM.'),
    transmitter: P('Neurotransmitter', 'Chất dẫn truyền', 'Phân tử mang tín hiệu qua khe: acetylcholine, glutamate, GABA, dopamine...', 'Glutamate kích thích · GABA ức chế', 'GABA mở kênh Cl⁻ gây ức chế (IPSP). Kích thích hay ức chế là do THỤ THỂ quyết định.'),
    ca_channel: P('Voltage-gated Ca²⁺ channel', 'Kênh Ca²⁺ cổng điện thế', 'Mở khi điện thế hoạt động tới, cho Ca²⁺ vào theo gradient.', 'Ngoài ~2 mM · trong ~0,1 µM', 'Mg²⁺ cao hoặc thiếu Ca²⁺ ngoại bào làm GIẢM giải phóng chất dẫn truyền.'),
    cleft: P('Synaptic cleft', 'Khe synapse', 'Khoảng hẹp giữa hai màng, chất dẫn truyền khuếch tán qua đây.', '~20–40 nm', 'Vì phải khuếch tán nên synapse hóa học có độ trễ ~0,5 ms.'),
    receptor: P('Ligand-gated receptor', 'Thụ thể cổng ligand', 'Protein màng sau mở kênh khi gắn chất dẫn truyền.', 'Ví dụ: thụ thể nicotinic', 'Nhược cơ (myasthenia gravis): kháng thể chống thụ thể ACh.'),
    postsynaptic: P('Postsynaptic membrane', 'Màng sau synapse', 'Màng của tế bào nhận, nơi sinh EPSP hoặc IPSP.', 'EPSP khử cực · IPSP tăng phân cực', 'EPSP có BẬC và cộng gộp được; điện thế hoạt động thì tất cả hoặc không.'),
    mito: P('Mitochondria', 'Ty thể', 'Cung cấp ATP để nạp chất dẫn truyền vào túi, tái tạo túi và bơm ion.', 'Nhiều trong cúc tận cùng', 'Chất dẫn truyền khuếch tán qua khe không cần ATP, nhưng nạp túi thì cần.')
  },
  note: 'Não là hình BodyParts3D, đã giảm lưới, gộp các hồi não theo thùy và tô màu để phân biệt (màu không phải màu thật). Nguồn thiếu vài hồi, ví dụ hồi trán dưới, nên có chỗ hở lộ chất trắng ở mặt bên; đó không phải lỗ thật. Nơ-ron và synapse là hình dựng, không đúng tỉ lệ; xung được làm chậm rất nhiều để nhìn kịp.'
};
for (const k in LESION) STUDY.parts[k].lesion = LESION[k];
export default STUDY;
