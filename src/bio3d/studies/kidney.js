// Bio 4.5 · 3D — Thận (mặt ngoài và mạch: BodyParts3D; cấu trúc bên trong và nephron: dựng minh họa).
import { THREE, V, clamp, smooth, mix, seeded, curve, tubeGeometry, texture, crevice } from '../engine.js';
import { renal, nkccOf, PATHS } from './kidney-physio.js';
import { PARTS, LESION, PATH_INFO, FEYNMAN, ANKI } from '../data/kidney.js';
const P = (en, vi, role, metrics, trap) => ({ en, vi, role, metrics, trap });

const R = (s) => renal(s.gfr, s.adh, s.aldo, nkccOf(s.path));

async function buildKidney(kit, s, { onProgress }) {
  const { geo } = await kit.load('models/kidney/kidney.glb', onProgress);
  // hệ trục của thận trái: trục dài (PCA), hướng ra rốn thận, pháp tuyến mặt cắt
  const kp = geo.kidney_l.attributes.position, c = new THREE.Vector3(), t = new THREE.Vector3(); for (let i = 0; i < kp.count; i++) c.add(t.fromBufferAttribute(kp, i)); c.multiplyScalar(1 / kp.count);
  let ax = new THREE.Vector3(0, 1, 0); for (let k = 0; k < 24; k++) { const n = new THREE.Vector3(); for (let i = 0; i < kp.count; i++) { t.fromBufferAttribute(kp, i).sub(c); n.addScaledVector(t, t.dot(ax)); } ax = n.normalize(); } if (ax.y < 0) ax.negate();
  const near = (name, to) => { const p = geo[name].attributes.position; let b = 1e9; const o = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); const d = t.distanceToSquared(to); if (d < b) { b = d; o.copy(t); } } return o; };
  const hil = near('artery_l', c).lerp(near('vein_l', c), 0.5).sub(c); hil.addScaledVector(ax, -hil.dot(ax)).normalize(); const nrm = new THREE.Vector3().crossVectors(hil, ax).normalize(); if (nrm.z < 0) nrm.negate();
  const at = (h, a, n = 0) => c.clone().addScaledVector(hil, h).addScaledVector(ax, a).addScaledVector(nrm, n), cut = kit.plane(nrm, c);
  const solid = new THREE.Mesh(geo.kidney_l, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), rim = (o, d) => { ray.set(o, d); const h = ray.intersectObject(solid); return h.length ? h[h.length - 1].distance : 2; };

  const grain = texture((u, v, r) => { const n = 0.8 + 0.2 * r(); return [n, n * 0.94, n * 0.92]; }, { repeat: [16, 16], seed: 9 }), stria = texture((u, v, r) => { const n = 0.84 + 0.12 * Math.sin(u * Math.PI * 12); return [n, n * 0.95, n * 0.95]; }, { seed: 4 });
  const K = kit.add('capsule', crevice(geo.kidney_l, '#A8473D', '#5F211F'), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.38, clearcoat: 0.45, clippingPlanes: [cut] }));
  // xoang thận: khoảng rỗng chứa đài, bể thận và mỡ
  const hS = rim(c, hil), o = at(0.75, 0), basis = new THREE.Matrix4().makeBasis(hil, ax, new THREE.Vector3().crossVectors(hil, ax)), sinusG = new THREE.SphereGeometry(1, 48, 32).applyMatrix4(new THREE.Matrix4().makeScale(1.45, 2.6, 0.95)).applyMatrix4(basis).translate(...at(hS - 1.42, 0).toArray());
  const sinus = kit.add('sinus', sinusG, new THREE.MeshStandardMaterial({ color: '#E2C07C', roughness: 0.85, side: THREE.BackSide, clippingPlanes: [cut] }));
  const caps = [kit.cap(K, cut, new THREE.MeshStandardMaterial({ color: '#CC7463', map: grain, roughness: 0.75 }), { holes: [sinusG], size: 16 })];
  // Đài và bể thận có sẵn trong lưới niệu quản của nguồn. Thu phần nằm trong thận về phía bể thận để chừa chỗ cho tháp thận.
  const pelvis = at(2, -0.6, -0.4), rel = new THREE.Vector3(), coord = (p) => { rel.copy(p).sub(c); return [rel.dot(hil), rel.dot(ax), rel.dot(nrm)]; }, ug = geo.ureter_l, up = ug.attributes.position, inside = (k) => k[1] > -4.5 && k[0] < 2.6;
  for (let i = 0; i < up.count; i++) { t.fromBufferAttribute(up, i); const k = coord(t); if (!inside(k)) continue; t.sub(pelvis).multiplyScalar(mix(0.64, 1, smooth(0.8, 2.5, k[0]))).add(pelvis); up.setXYZ(i, t.x, t.y, t.z); } ug.computeVertexNormals(); crevice(ug, '#EAD79B', '#A98F55');
  { const zone = { calyx: [], pelvis: [], ureter: [] }, ix = ug.index.array; for (let i = 0; i < ix.length; i += 3) { const k = coord(t.fromBufferAttribute(up, ix[i])); zone[!inside(k) ? 'ureter' : k[0] < 0.9 ? 'calyx' : 'pelvis'].push(ix[i], ix[i + 1], ix[i + 2]); } for (const z in zone) { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, ug.attributes[n]); g.setIndex(zone[z]); kit.add(z, g, kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.42, clearcoat: 0.3 })); } }
  // tháp thận: nhú (đỉnh) đặt đúng đầu các đài thận, đáy hướng ra vỏ; chỗ trống giữa hai đài được thêm tháp phụ
  const ends = []; { const all = []; for (let i = 0; i < up.count; i++) { const k = coord(t.fromBufferAttribute(up, i)); if (inside(k) && k[0] < 1) all.push({ r: Math.hypot(k[0] - 0.75, k[1]), a: Math.atan2(k[1], k[0] - 0.75) }); } all.sort((x, y) => y.r - x.r); const turn = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y))); for (const e of all) if (e.r > 0.9 && Math.abs(e.a) > 1.25 && ends.every((x) => turn(x.a, e.a) > 0.5)) ends.push(e); for (let d = 1.3; d < 5; d += 0.12) { const g = Math.atan2(Math.sin(d), Math.cos(d)); if (ends.every((x) => turn(x.a, g) > 0.42)) ends.push({ r: 0, a: g }); } }
  const pyr = ends.map(({ r, a }) => {
    const d = hil.clone().multiplyScalar(Math.cos(a)).addScaledVector(ax, Math.sin(a)), R = rim(o, d), base = R * 0.8, apex = Math.min(Math.max(r - 0.12, R * 0.42), base - 0.75), len = base - apex, w = Math.min(0.78, base * 0.23), prof = [[0, 0], [0.12, 0.05], [0.3, 0.32], [0.62, 0.72], [0.9, 0.93], [0.97, 1], [0.7, 1.08], [0.35, 1.12], [0, 1.13]].map(([x, y]) => new THREE.Vector2(x * w, y * len)), g = new THREE.LatheGeometry(prof, 36);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(d, nrm).normalize(), d, nrm).setPosition(o.clone().addScaledVector(d, apex))); g.computeVertexNormals();
    const tex = stria.clone(), cap = kit.cap(kit.add('pyramid', g, kit.mat('#8E342E', { clippingPlanes: [cut] })), cut, new THREE.MeshStandardMaterial({ color: '#8F342C', map: tex, roughness: 0.75 }), { size: 14 }); caps.push(cap); tex.center.set(0.5, 0.5); tex.repeat.set(4, 4);
    const l = d.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm).invert()); tex.rotation = Math.atan2(l.x, l.y); return { d, a, r, base, tip: o.clone().addScaledVector(d, apex) };
  });
  const lateral = pyr.reduce((x, y) => (Math.cos(y.a) < Math.cos(x.a) ? y : x)), high = pyr.reduce((x, y) => (Math.abs(y.a - 2.1) < Math.abs(x.a - 2.1) ? y : x)), calyxAt = near('ureter_l', at(-0.3, 1.4, 0.5)), pelvisAt = near('ureter_l', at(1.1, 1, 0.5));
  const tube = (part, name, color, dark) => kit.add(part, crevice(geo[name], color, dark), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.42, clearcoat: 0.3 }));
  tube('artery', 'artery_l', '#D2433C', '#7E1F1D'); tube('vein', 'vein_l', '#4B71B5', '#263F70'); tube('adrenal', 'adrenal_l', '#E0AE5B', '#8F6326');
  for (const [part, name] of [['artery', 'artery_l'], ['vein', 'vein_l']]) { const e = near(name, pelvis), mats = part === 'artery' ? '#D2433C' : '#4B71B5'; [1.5, 0, -1.4].forEach((y, i) => kit.tube(part, [e, e.clone().lerp(at(1.1, y * 0.6, -0.25 + (part === 'vein' ? 0.12 : -0.1)), 0.6), at(0.15, y + (part === 'vein' ? 0.25 : 0), -0.2)], (u) => mix(0.17, 0.05, u), kit.mat(mats), { seg: 24, sides: 10 })); }
  const rest = [tube('capsule', 'kidney_r', '#A8473D', '#5F211F'), tube('artery', 'artery_r', '#D2433C', '#7E1F1D'), tube('vein', 'vein_r', '#4B71B5', '#263F70'), tube('ureter', 'ureter_r', '#EAD79B', '#A98F55'), tube('adrenal', 'adrenal_r', '#E0AE5B', '#8F6326'), tube('artery', 'aorta', '#C4453F', '#7E1F1D'), tube('vein', 'ivc', '#44699F', '#263F70')];
  { const a = kit.plane([0, 1, 0], [0, 8.4, 0]), b = kit.plane([0, -1, 0], [0, -8.4, 0]); rest.slice(5).forEach((m) => { m.material.clippingPlanes = [a, b]; }); }
  const line = []; for (let y = c.y - 5; y > -14; y -= 1.6) { const m = new THREE.Vector3(); let n = 0; for (let i = 0; i < up.count; i++) if (Math.abs(up.getY(i) - y) < 0.45) { m.add(t.fromBufferAttribute(up, i)); n++; } if (n) line.push(m.multiplyScalar(1 / n)); }
  return {
    cam: (st) => (st.scope === 'one' ? { eye: nrm.clone().multiplyScalar(1).add(new THREE.Vector3(0, 0.12, 0.25)).toArray(), at: at(0.6, 0.2).toArray(), r: 8, rx: 7 } : { eye: [0.05, 0.08, 1], at: [0, -4.5, 0], r: 15.5, rx: 10.5 }),
    update(st) { const open = st.kcut === 'cut'; cut.constant = open ? cut.normal.clone().multiplyScalar(-1).dot(c) + st.kdepth : 1e3; caps.forEach((x) => { x.group.visible = open; }); sinus.visible = open; kit.parts.get('pyramid').forEach((m) => { m.visible = open; }); rest.forEach((m) => { m.visible = st.scope === 'both'; }); },
    anchors: { cortex: (st) => (st.kcut === 'cut' ? o.clone().addScaledVector(lateral.d, lateral.base * 1.17).addScaledVector(nrm, st.kdepth) : null), pyramid: (st) => (st.kcut === 'cut' ? o.clone().addScaledVector(high.d, high.base * 0.8).addScaledVector(nrm, st.kdepth) : null), calyx: (st) => (st.kcut === 'cut' ? calyxAt : null), pelvis: (st) => (st.kcut === 'cut' ? pelvisAt : null), capsule: at(-2.4, -1.6, 0.4), artery: near('artery_l', at(5, 0.5)), vein: near('vein_l', at(4.4, 0)), ureter: line[2], adrenal: near('adrenal_l', at(0, 9)), sinus: (st) => (st.kcut === 'cut' ? at(0.9, 0.9, -0.3) : null) },
    refine: (id, pt, hits) => { if (id !== 'capsule' || !hits.find((h) => h.cut && h.object === K && h.point === pt)) return id; return 'cortex'; }
  };
}

// ---- Nephron: đơn vị vẽ, vỏ ở trên (y > 1), tủy ở dưới
const SEG = [
  { id: 'pct', u: 0.4, color: '#E9A15B' }, { id: 'desc', u: 0.55, color: '#7DB9DE' }, { id: 'asc', u: 0.72, color: '#C8CF6A' }, { id: 'dct', u: 0.84, color: '#B48AD0' }, { id: 'cd', u: 1, color: '#58B8A6' }
];
async function buildNephron(kit, s, { onProgress }) {
  onProgress && onProgress(1); let medM = null; const C = new THREE.Vector3(-3, 3.7, 0), glass = (color) => kit.mat(color, { transparent: true, opacity: 0.6, depthWrite: false, roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide });
  // nền: vỏ → tủy, sậm dần theo độ thẩm thấu
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#D9A08E'); k.addColorStop(0.36, '#D59482'); k.addColorStop(0.4, '#B8685C'); k.addColorStop(1, '#6A2430'); g.fillStyle = k; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = medM = kit.add('medulla', new THREE.PlaneGeometry(12.4, 14.4), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.5, side: THREE.DoubleSide, roughness: 1 })); m.position.set(0.2, -0.9, -1.9); }
  const pctP = [[-1.95, 3.6, 0], [-1.2, 3.7, 0.2], [-0.5, 4.7, 0.5], [0.3, 5, 0], [0.2, 4.1, -0.6], [-0.7, 3.4, -0.5], [-0.6, 2.6, 0.4], [0.35, 2.9, 0.6], [0.75, 3.6, 0.1], [0.75, 2.6, -0.4], [0.1, 1.9, -0.2], [-0.5, 1.2, 0]];
  const descP = [[-0.6, 0.4, 0], [-0.6, -3, 0], [-0.6, -5.6, 0], [-0.35, -6.6, 0]], ascP = [[0.05, -6.95, 0], [0.45, -6.6, 0], [0.7, -5.6, 0], [0.7, -2.4, 0], [0.75, 0.4, 0], [0.4, 1.5, 0.9], [-1.4, 2.4, 1.1], [-2.7, 5.05, 0.75]];
  const dctP = [[-1.7, 5.6, 0.5], [0.4, 5.8, 0.3], [1.5, 5.2, 0.6], [1.8, 4.2, 0], [2.5, 3.8, -0.4], [2.6, 4.9, 0], [3.2, 5.2, 0.2], [3.9, 4.6, 0]], cdP = [[4, 3, 0], [4, 0, 0], [4, -4, 0], [4, -7.6, 0]];
  const all = curve([...pctP, ...descP, ...ascP, ...dctP, ...cdP]), LEN = 600, S = Array.from({ length: LEN + 1 }, (_, i) => all.getPointAt(i / LEN));
  const uOf = (p) => { let b = 1e9, o = 0; const t = V(p); S.forEach((q, i) => { const d = q.distanceToSquared(t); if (d < b) { b = d; o = i; } }); return o / LEN; }, cuts = [0, uOf(pctP[11]), uOf(ascP[0]), uOf(ascP[7]), uOf(dctP[7]), 1];
  const sub = (a, b, n = 60) => curve(Array.from({ length: n + 1 }, (_, i) => S[Math.round(mix(a, b, i / n) * LEN)])), rad = { pct: () => 0.33, desc: (u) => (u < 0.08 ? mix(0.33, 0.17, u / 0.08) : 0.17), asc: (u) => (u < 0.35 ? 0.17 : mix(0.17, 0.27, clamp((u - 0.35) / 0.1))), dct: () => 0.28, cd: (u) => mix(0.3, 0.44, clamp(u * 3)) };
  const peri = (() => { const c = sub(cuts[0], cuts[1], 80), fr = c.computeFrenetFrames(160, false); return Array.from({ length: 221 }, (_, i) => { const u = i / 220, p = c.getPointAt(u), k = Math.min(160, Math.floor(u * 160)), t = u * Math.PI * 2 * 9; return p.clone().addScaledVector(fr.normals[k], Math.cos(t) * 0.52).addScaledVector(fr.binormals[k], Math.sin(t) * 0.52); }); })();
  kit.tube('peritubular', peri, 0.055, kit.mat('#B0384A', { roughness: 0.4 }), { seg: 300, sides: 6 }); // mao mạch quấn quanh ống lượn gần
  SEG.forEach((g, i) => { const m = kit.add(g.id, tubeGeometry(sub(cuts[i], cuts[i + 1], i === 1 ? 40 : 70), rad[g.id], 160, 18), glass(g.color)); m.renderOrder = 20; });
  // tiểu cầu thận trong nang Bowman mở nắp
  const cut = kit.plane([0, 0, 1], [0, 0, 0.35]), B = kit.add('bowman', new THREE.SphereGeometry(1.12, 56, 40).translate(...C.toArray()), kit.mat('#E9C08E', { clippingPlanes: [cut], roughness: 0.4 })); kit.cap(B, cut, new THREE.MeshStandardMaterial({ color: '#B98348' }), { shell: 0.09, size: 8 });
  const knot = Array.from({ length: 64 }, (_, i) => { const t = (i / 63) * Math.PI * 2, r = 0.62, w = 0.23; const a = t * 5, b = t * 3; return [C.x + Math.cos(a) * (r * 0.62 + w * Math.cos(b * 2.33)) , C.y + 0.02 + Math.sin(a) * (r * 0.62 + w * Math.cos(b * 2.33)), C.z + 0.55 * Math.sin(b * 1.7 + a * 0.5)]; });
  const kn = curve(knot); kit.add('glomerulus', tubeGeometry(kn, 0.115, 420, 10), kit.mat('#D8413A', { roughness: 0.35, clearcoat: 0.6 }));
  kit.tube('afferent', [[-5.9, 5.6, -0.2], [-4.6, 5.5, 0], [-3.6, 5.05, 0.05], [-3.25, 4.2, 0.1]], 0.24, kit.mat('#D8413A'), { seg: 40 }); kit.tube('efferent', [[-2.8, 4.2, 0], [-2.45, 5, -0.25], [-1.9, 5.5, -0.7], [-0.9, 5.6, -1], [0.4, 4.6, -1.05], [0.9, 3.3, -0.95], [0.1, 2.1, -0.9]], (u) => mix(0.16, 0.1, u), kit.mat('#B0384A'), { seg: 60 });
  { const m = kit.add('jga', new THREE.SphereGeometry(0.3, 24, 18), kit.mat('#F3DE6C')); m.scale.set(1.25, 0.7, 0.8); m.position.set(-3, 5.05, 0.35); }
  // mạch thẳng: xuống sâu trong tủy rồi quay lên
  const vr = curve([[0.1, 2.1, -0.9], [-1.35, 0.6, -0.5], [-1.45, -3, -0.4], [-1.3, -6.3, -0.3], [-0.2, -7.4, -0.5], [1.4, -6.6, -0.4], [1.6, -3, -0.4], [1.7, 0.8, -0.6], [2.2, 2.6, -1.1], [3, 3, -1.4]]), vg = tubeGeometry(vr, 0.12, 160, 10), vc = new Float32Array(vg.attributes.position.count * 3), r0 = new THREE.Color('#C73B40'), r1 = new THREE.Color('#4A69AE'), q = new THREE.Color();
  for (let i = 0; i <= 160; i++) { q.copy(r0).lerp(r1, i / 160); for (let j = 0; j <= 10; j++) q.toArray(vc, (i * 11 + j) * 3); } vg.setAttribute('color', new THREE.BufferAttribute(vc, 3)); kit.add('vasa', vg, kit.mat('#FFFFFF', { vertexColors: true }));
  // kênh AQP2 trên ống góp
  const NA = 44, rnd = seeded(8), aq = kit.instanced('aqp2', new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10), kit.mat('#2BE0C0', { emissive: '#0E8F78', emissiveIntensity: 0.4 }), NA), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), pa = new THREE.Vector3(), da = new THREE.Vector3(), AQ = Array.from({ length: NA }, (_, i) => ({ a: rnd() * Math.PI * 2, y: mix(2.4, -7, (i + rnd()) / NA) }));
  // dịch lọc: hạt bị hấp thu rời ống ở đúng đoạn của nó
  const ND = 330, dots = kit.dots(null, ND, 0.072, '#FFFFFF'), D = Array.from({ length: ND }, (_, i) => ({ off: i / ND, rank: rnd(), a: rnd() * 6.28, w: rnd(), j: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5] }));
  // NKCC2 (nhánh lên dày) và ENaC (ống xa): vị trí trên thành ống, cùng các ion chạy qua
  const sites = (u0, u1, n, ok = () => true) => { const ix = []; for (let i = Math.round(u0 * LEN); i <= Math.round(u1 * LEN); i++) if (ok(S[i])) ix.push(i); return Array.from({ length: n }, (_, i) => { const p = S[ix[Math.floor(((i + 0.5) / n) * ix.length)]], t = rnd() * 6.283; return { p, d: new THREE.Vector3(Math.cos(t), 0, Math.sin(t)) }; }); };
  const NK = 28, nkS = sites(cuts[2], cuts[3], NK, (p) => p.y < 0.1 && p.y > -6.2), NE = 18, neS = sites(cuts[3] + 0.015, cuts[4] - 0.01, NE);
  const nk = kit.instanced('nkcc', new THREE.BoxGeometry(0.17, 0.17, 0.17), kit.mat('#FFFFFF', { roughness: 0.4 }), NK), en = kit.instanced('enac', new THREE.SphereGeometry(0.1, 14, 10), kit.mat('#F59E0B', { roughness: 0.4, emissive: '#B45309', emissiveIntensity: 0.3 }), NE);
  const ionA = kit.dots(null, 60, 0.055, '#FFFFFF'), ionB = kit.dots(null, 40, 0.055, '#FFFFFF'), teal = new THREE.Color('#37C3B2'), red = new THREE.Color('#E5484D'), gold = new THREE.Color('#FFC93C'), green = new THREE.Color('#4ADE80'), violet = new THREE.Color('#C084FC'); for (let i = 0; i < 60; i++) ionA.color(i, i % 3 ? green : gold); for (let i = 0; i < 40; i++) ionB.color(i, i % 2 ? violet : gold);
  const osmStops = [[60, '#CFEFFF'], [150, '#BFE3F0'], [300, '#F7E38B'], [700, '#EFAA3C'], [1200, '#C2571A']].map(([v, c]) => [v, new THREE.Color(c)]), osmColor = (v) => { for (let i = 1; i < osmStops.length; i++) if (v <= osmStops[i][0]) return q.copy(osmStops[i - 1][1]).lerp(osmStops[i][1], (v - osmStops[i - 1][0]) / (osmStops[i][0] - osmStops[i - 1][0])); return q.copy(osmStops[4][1]); };
  const profile = (u, r) => { // độ thẩm thấu và phần nước còn lại tại vị trí u
    const k = cuts, f = (a, b) => clamp((u - a) / (b - a)), end = clamp(Math.sqrt(r.urine / r.filtrate) * 0.42, 0.015, 0.18);
    if (u < k[1]) return [300, 1 - 0.65 * f(0, k[1])]; if (u < k[2]) return [mix(300, r.peak, f(k[1], k[2])), mix(0.35, 0.2, f(k[1], k[2]))]; if (u < k[3]) return [mix(r.peak, r.ascEnd, f(k[2], k[3])), 0.2]; if (u < k[4]) return [mix(r.ascEnd, Math.min(300, Math.max(80, r.osm)), f(k[3], k[4])), mix(0.2, Math.max(end, 0.17), f(k[3], k[4]))]; const g = f(k[4], 1); return [mix(Math.min(300, Math.max(80, r.osm)), r.osm, g), mix(Math.max(end, 0.17), end, g)];
  };
  return {
    cam: { eye: [0.1, 0.08, 1], at: [0.1, -0.8, 0], r: 7.9, rx: 6.4 },
    update(st, dt) {
      const r = R(st), nkc = nkccOf(st.path); if (dt) st.nflow = (st.nflow + dt * 0.035 * (st.gfr / 125)) % 1;
      // AQP2 chèn dần vào màng đỉnh theo mức ADH (bay từ túi trong tế bào ra màng)
      const tg = st.adh / 100; st.aqp = dt ? st.aqp + clamp(tg - st.aqp, -dt * 0.5, dt * 0.5) : tg;
      AQ.forEach((a, i) => { const k = clamp((st.aqp - ((i * 0.618) % 1)) * 10); da.set(Math.cos(a.a), 0, Math.sin(a.a)); pa.set(4, a.y, 0).addScaledVector(da, 0.43 + (1 - k) * 0.5); Q.setFromUnitVectors(up, da); one.setScalar(Math.max(0.0001, k)); aq.setMatrixAt(i, M.compose(pa, Q, one)); }); aq.instanceMatrix.needsUpdate = true;
      medM.material.opacity = 0.2 + 0.3 * nkc;
      // NKCC2 bơm Na⁺, K⁺, 2Cl⁻ ra dịch kẽ; thuốc lợi tiểu quai chặn (đỏ, ion gần như ngừng)
      const onA = Math.round(60 * mix(0.1, 1, nkc)), onB = Math.round(40 * st.aldo / 100), nEn = Math.round(NE * st.aldo / 100), fl = st.nflow * 14;
      nkS.forEach((p, i) => { pa.copy(p.p).addScaledVector(p.d, 0.3); one.setScalar(mix(0.65, 1, nkc)); nk.setMatrixAt(i, M.compose(pa, Q.identity(), one)); nk.setColorAt(i, nkc < 0.5 ? red : teal); }); nk.instanceMatrix.needsUpdate = true; nk.instanceColor.needsUpdate = true;
      neS.forEach((p, i) => { pa.copy(p.p).addScaledVector(p.d, 0.3); one.setScalar(i < nEn ? 1 : 0.0001); en.setMatrixAt(i, M.compose(pa, Q.identity(), one)); }); en.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 60; i++) { const p = nkS[i % NK], t = (i / 60 + fl) % 1; ionA.set(i, p.p.x + p.d.x * (0.3 + t), p.p.y + (i % 5) * 0.02, p.p.z + p.d.z * (0.3 + t), i < onA ? 1 - t : 0); }
      for (let i = 0; i < 40; i++) { const p = neS[i % NE], t = (i / 40 + fl * 0.7) % 1, d = i % 2 ? 1.25 - t : 0.3 + t; ionB.set(i, p.p.x + p.d.x * d, p.p.y, p.p.z + p.d.z * d, i < onB ? Math.min(1, t * 5, (1 - t) * 5) : 0); }
      const many = clamp(st.gfr / 125, 0.12, 1.4) / 1.4;
      D.forEach((d, i) => {
        const u = (d.off + st.nflow) % 1; if (d.w > many) { dots.set(i, 0, 0, 0, 0); return; } const [osm, left] = profile(u, r); let k = 1, x = 0, p;
        if (d.rank < left) p = S[Math.floor(u * LEN)]; else { let a = 0, b = u; for (let n = 0; n < 9; n++) { const m = (a + b) / 2; if (profile(m, r)[1] > d.rank) a = m; else b = m; } x = (u - b) * 9; if (x > 1) { dots.set(i, 0, 0, 0, 0); return; } p = S[Math.floor(b * LEN)]; k = 1 - x; }
        const spread = x ? 0.3 + x * 0.75 : 0; dots.set(i, p.x + d.j[0] * 0.2 + Math.cos(d.a) * spread, p.y + d.j[1] * 0.2 + (x ? Math.sin(d.a) * spread * 0.5 : 0), p.z + d.j[2] * 0.2 + Math.sin(d.a) * spread, k); dots.color(i, x ? q.set('#7CCBFF') : osmColor(osm));
      });
    },
    anchors: { nkcc: [1.0, -2.6, 0.3], enac: [3.45, 5.1, 0.3], peritubular: [1.2, 3.7, 0.4], osm_cortex: [-5.5, 2.4, -1.8], osm_mid: [-5.5, -2.2, -1.8], osm_tip: [-5.5, -6.3, -1.8], bowman: [-4.05, 3.4, 0.35], glomerulus: [-3, 3.6, 0.7], afferent: [-5.2, 5.6, 0.2], efferent: [-1.9, 5.5, -0.5], jga: [-3, 5.2, 0.6], pct: [0.3, 5, 0.3], desc: [-0.6, -2.4, 0.2], asc: [0.7, -3.6, 0.2], dct: [2.6, 4.9, 0.3], cd: [4, -1.4, 0.45], aqp2: (st) => (st.adh > 8 ? [4.3, -4.6, 0.3] : null), vasa: [1.6, -5.2, -0.3], medulla: [-4.6, -4.4, -1.8] }
  };
}

const STUDY = {
  id: 'kidney', code: 'Bio 4.5', feynman: FEYNMAN, anki: ANKI, title: 'Thận & Nephron 3D', en: 'Kidney & Nephron', source: ['kidney'],
  defaults: { scope: 'one', kcut: 'cut', kdepth: 0, gfr: 125, adh: 50, aldo: 40, path: 'normal', aqp: 0.5, nflow: 0 },
  views: [
    { id: 'kidney', vi: 'Quả thận', en: 'Kidney', build: buildKidney, part: 'pyramid', parts: ['cortex', 'pyramid', 'calyx', 'pelvis', 'sinus', 'capsule', 'artery', 'vein', 'ureter', 'adrenal'], labels: (s) => (s.scope === 'one' ? ['cortex', 'pyramid', 'calyx', 'pelvis', 'artery', 'vein', 'ureter', 'adrenal'] : ['artery', 'vein', 'ureter', 'adrenal']) },
    { id: 'nephron', vi: 'Nephron', en: 'Nephron', build: buildNephron, part: 'cd', play: ['▶ Cho dịch chảy', '❚❚ Dừng'], parts: ['glomerulus', 'bowman', 'afferent', 'efferent', 'jga', 'pct', 'peritubular', 'desc', 'asc', 'nkcc', 'dct', 'enac', 'cd', 'aqp2', 'vasa', 'medulla', 'osm_cortex', 'osm_mid', 'osm_tip'], labels: () => ['glomerulus', 'pct', 'peritubular', 'desc', 'asc', 'nkcc', 'dct', 'enac', 'cd', 'aqp2', 'osm_cortex', 'osm_tip'] }
  ],
  controls: [
    { view: 'kidney', type: 'seg', id: 'scope', vi: 'Phạm vi', recam: true, options: [['one', 'Thận trái', 'Left kidney'], ['both', 'Hai thận & mạch', 'Both kidneys']] },
    { view: 'kidney', type: 'seg', id: 'kcut', vi: 'Hiển thị', options: [['whole', 'Nguyên vẹn', 'Intact'], ['cut', 'Cắt mở', 'Cutaway']] },
    { view: 'kidney', type: 'range', id: 'kdepth', vi: 'Độ sâu cắt', min: -0.6, max: 0.6, step: 0.05, flip: true, when: (s) => s.kcut === 'cut' },
    { view: 'nephron', type: 'seg', id: 'path', vi: 'Ca bệnh / Thuốc', en: 'Condition / Drug', anim: true, reset: (v) => ({ adh: PATHS[v].adh, gfr: PATHS[v].gfr, aldo: PATHS[v].aldo }), options: Object.entries(PATHS).map(([k, p]) => [k, p.vi, p.en]) },
    { view: 'nephron', type: 'range', id: 'adh', vi: 'ADH', en: 'ADH (vasopressin)', min: 0, max: 100, step: 1, locked: (s) => s.path === 'di', reset: (v, s) => (s.path === 'loop' ? {} : { path: 'normal' }), fmt: (v) => (v < 15 ? 'Rất thấp' : v < 40 ? 'Thấp' : v < 65 ? 'Vừa' : v < 90 ? 'Cao' : 'Tối đa') },
    { view: 'nephron', type: 'range', id: 'aldo', vi: 'Aldosterone', en: 'Aldosterone', min: 0, max: 100, step: 1, reset: (v, s) => (s.path === 'loop' ? {} : { path: 'normal' }), fmt: (v) => (v < 25 ? 'Thấp' : v < 60 ? 'Vừa' : 'Cao') },
    { view: 'nephron', type: 'range', id: 'gfr', vi: 'GFR', en: 'GFR', min: 15, max: 180, step: 1, reset: (v, s) => (s.path === 'loop' ? {} : { path: 'normal' }), fmt: (v) => `${v} mL/phút` }
  ],
  legend: { nephron: [['#CFEFFF', 'Dịch loãng'], ['#F7E38B', '300 mOsm'], ['#C2571A', 'Dịch đặc'], ['#7CCBFF', 'Được tái hấp thu'], ['#37C3B2', 'NKCC2 hoạt động'], ['#E5484D', 'NKCC2 bị chặn'], ['#FFC93C', 'Na⁺'], ['#4ADE80', 'Cl⁻'], ['#C084FC', 'K⁺'], ['#2BE0C0', 'AQP2']] },
  badges: { desc: (s) => `300 → ${R(s).peak} mOsm`, asc: (s) => `${R(s).peak} → ${Math.round(R(s).ascEnd)} mOsm`, cd: (s) => `Nước tiểu ${Math.round(R(s).osm)} mOsm`, pct: () => 'Tái hấp thu ~65%', osm_cortex: () => '300 mOsm/L', osm_mid: (s) => `~${Math.round((300 + R(s).peak) / 2)} mOsm/L`, osm_tip: (s) => `${R(s).peak} mOsm/L` },
  status(view, s) {
    if (view === 'kidney') return { vi: 'Đường đi của nước tiểu', en: 'Urine pathway', rows: [['Lọc máu', 'Vỏ thận'], ['Cô đặc', 'Tủy thận'], ['Gom', 'Đài → bể thận'], ['Dẫn đi', 'Niệu quản']], text: 'Nước tiểu rời đỉnh tháp thận (nhú thận), nhỏ vào đài thận nhỏ, đài thận lớn, bể thận rồi xuống niệu quản tới bàng quang.', trap: 'Cầu thận chỉ có ở VỎ. Quai Henle và ống góp đi sâu vào TỦY.' };
    const r = R(s), hi = s.adh >= 65, lo = s.adh < 40, pi = PATH_INFO[s.path], rows = [['Dịch lọc', `${r.filtrate.toFixed(0)} L/ngày`], ['Nước tiểu', `${r.urine.toFixed(1)} L/ngày`], ['Độ đặc', `${Math.round(r.osm)} mOsm`], ['Gradient tủy', `300 → ${r.peak} mOsm`], ['Na⁺ thải (FENa)', `${r.fena.toFixed(1)}%`], ['Nước thu lại', `${r.reabs.toFixed(1)}%`]];
    if (pi && s.path !== 'normal') return { vi: pi.vi, en: pi.en, rows, text: pi.text, trap: pi.trap };
    return { vi: hi ? 'ADH cao: giữ nước' : lo ? 'ADH thấp: thải nước' : 'ADH vừa phải', en: hi ? 'Antidiuresis' : lo ? 'Water diuresis' : 'Normal hydration', rows,
      text: (hi ? 'ADH gắn thụ thể V2, đưa kênh AQP2 ra màng đỉnh ống góp. Nước đi theo gradient thẩm thấu vào tủy: nước tiểu ít và đặc.' : lo ? 'Ít kênh AQP2 trên ống góp nên nước ở lại trong lòng ống: nước tiểu nhiều và loãng.' : 'Một phần kênh AQP2 đang mở, nước tiểu có độ đặc trung bình.') + (s.gfr < 60 ? ' GFR thấp: máu được lọc ít hơn, urea và creatinine trong máu tăng.' : ''), trap: s.gfr < 60 ? 'GFR giảm thì creatinine máu TĂNG. Co tiểu động mạch ĐẾN làm giảm GFR; co nhẹ tiểu động mạch ĐI làm tăng áp suất lọc.' : lo ? 'Rượu ức chế ADH nên gây tiểu nhiều. Đái tháo NHẠT là do thiếu hoặc kháng ADH, không liên quan đường huyết.' : 'ADH tăng tái hấp thu NƯỚC; aldosterone tăng tái hấp thu Na⁺. ADH do vùng dưới đồi tổng hợp, thùy sau tuyến yên giải phóng.' };
  },
  parts: {
    ...PARTS,
    cortex: P('Renal cortex', 'Vỏ thận', 'Lớp ngoài, chứa tiểu cầu thận, ống lượn gần và ống lượn xa. Phần vỏ xen giữa các tháp là cột thận.', '~300 mOsm/L', 'Mọi cầu thận đều nằm ở vỏ.'),
    pyramid: P('Medullary pyramid', 'Tháp tủy thận', 'Khối nón có vân dọc do quai Henle, mạch thẳng và ống góp chạy song song. Đỉnh tháp là nhú thận.', '~8–18 tháp mỗi thận', 'Càng vào sâu trong tủy càng ưu trương, tới ~1200 mOsm/L.'),
    calyx: P('Renal calyces', 'Đài thận', 'Các chén hứng nước tiểu từ nhú thận, dồn về bể thận.', 'Đài nhỏ → đài lớn', 'Từ đây trở đi nước tiểu không đổi thành phần nữa.'),
    pelvis: P('Renal pelvis', 'Bể thận', 'Phễu gom nước tiểu từ các đài thận xuống niệu quản.', 'Nằm trong xoang thận', 'Bể thận (renal pelvis) không phải khung chậu (pelvis).'),
    sinus: P('Renal sinus', 'Xoang thận', 'Khoang chứa đài thận, bể thận, mạch máu và mô mỡ. Mở ra ngoài ở rốn thận.', 'Chứa đầy mỡ', 'Rốn thận (hilum) là cửa ra vào của động mạch, tĩnh mạch và niệu quản.'),
    capsule: P('Renal capsule', 'Bao thận', 'Bao xơ mỏng bọc ngoài và bảo vệ thận.', 'Thận dài ~11 cm · nặng ~150 g', 'Thận nằm SAU phúc mạc. Thận phải thường thấp hơn thận trái vì có gan phía trên.'),
    artery: P('Renal artery', 'Động mạch thận', 'Nhánh của động mạch chủ bụng, đưa máu giàu O₂ và nhiều urea tới thận.', '~20–25% cung lượng tim', 'Phần lớn máu tới thận là để LỌC, không phải để nuôi thận.'),
    vein: P('Renal vein', 'Tĩnh mạch thận', 'Đưa máu đã lọc về tĩnh mạch chủ dưới.', 'Bên trái dài hơn bên phải', 'Máu tĩnh mạch thận có ÍT urea hơn động mạch thận.'),
    ureter: P('Ureter', 'Niệu quản', 'Ống cơ trơn đẩy nước tiểu xuống bàng quang bằng nhu động.', 'Dài ~25–30 cm', 'Ureter nối thận với bàng quang; urethra dẫn từ bàng quang ra ngoài.'),
    adrenal: P('Adrenal gland', 'Tuyến thượng thận', 'Tuyến nội tiết nằm trên thận. Vỏ tiết cortisol và aldosterone, tủy tiết adrenaline.', 'Không thuộc hệ bài tiết', 'Aldosterone do VỎ thượng thận tiết; adrenaline do TỦY thượng thận tiết.'),
    glomerulus: P('Glomerulus', 'Tiểu cầu thận', 'Búi mao mạch có cửa sổ. Huyết áp đẩy nước và chất nhỏ qua màng lọc vào nang Bowman.', 'P mao mạch ~55 mmHg · P lọc ~10 mmHg', 'Protein và tế bào máu KHÔNG qua được. Glucose và amino acid có qua rồi được lấy lại hết.'),
    bowman: P("Bowman's capsule", 'Nang Bowman', 'Chén hai lớp hứng dịch lọc từ cầu thận. Lớp trong có tế bào chân (podocyte) với các khe lọc.', '~125 mL dịch lọc/phút', 'Lọc cầu thận là quá trình THỤ ĐỘNG nhờ áp suất, không chọn lọc theo nhu cầu cơ thể.'),
    afferent: P('Afferent arteriole', 'Tiểu động mạch đến', 'Đưa máu vào cầu thận. Đường kính lớn hơn tiểu động mạch đi, góp phần giữ áp suất lọc cao.', 'Rộng hơn mạch đi', 'Cầu thận nằm giữa HAI tiểu động mạch, không phải giữa động mạch và tĩnh mạch.'),
    efferent: P('Efferent arteriole', 'Tiểu động mạch đi', 'Dẫn máu đã lọc ra khỏi cầu thận tới mao mạch quanh ống và mạch thẳng.', 'Hẹp hơn mạch đến', 'Máu ở đây ĐẶC protein hơn, nên kéo nước từ ống lượn gần trở lại.'),
    jga: P('Juxtaglomerular apparatus', 'Bộ máy cạnh cầu thận', 'Vết đặc của ống xa đo NaCl; tế bào cạnh cầu thận tiết renin khi huyết áp hoặc NaCl giảm.', 'Renin → angiotensin II → aldosterone', 'Renin là ENZYME, do THẬN tiết. ACE chủ yếu ở phổi.'),
    pct: P('Proximal convoluted tubule', 'Ống lượn gần', 'Tái hấp thu toàn bộ glucose, amino acid và phần lớn Na⁺, nước, HCO₃⁻. Tế bào có nhiều vi nhung mao và ty thể.', '~65% nước và Na⁺ · dịch vẫn 300 mOsm', 'Glucose có trong nước tiểu khi vượt ngưỡng thận ~180 mg/dL (chất mang bị bão hòa).'),
    desc: P('Descending limb', 'Nhánh xuống quai Henle', 'Thấm nước nhưng hầu như không thấm muối. Nước ra tủy ưu trương nên dịch đặc dần.', '300 → 1200 mOsm/L', 'Nhánh XUỐNG thấm NƯỚC, nhánh LÊN thấm MUỐI. Đề hay đảo hai nhánh.'),
    asc: P('Ascending limb', 'Nhánh lên quai Henle', 'Không thấm nước. Đoạn dày bơm chủ động Na⁺, K⁺, Cl⁻ ra ngoài, tạo tủy ưu trương và làm dịch loãng đi.', '1200 → 100 mOsm/L', 'Lợi tiểu quai (furosemide) ức chế NKCC2 ở đoạn dày này.'),
    dct: P('Distal convoluted tubule', 'Ống lượn xa', 'Tái hấp thu thêm Na⁺, Ca²⁺ theo tín hiệu hormone (aldosterone, PTH) và tiết H⁺, K⁺.', 'Đầu ống: ~100 mOsm/L', 'PTH tăng tái hấp thu Ca²⁺ ở đây. Aldosterone giữ Na⁺ nhưng làm MẤT K⁺.'),
    cd: P('Collecting duct', 'Ống góp', 'Nhận dịch từ nhiều nephron và đi xuyên tủy. ADH quyết định bao nhiêu nước được lấy lại ở đây.', 'Ra: 60–1200 mOsm/L', 'Không có ADH thì ống góp hầu như KHÔNG thấm nước. Hãy kéo thanh ADH để xem.'),
    aqp2: P('Aquaporin-2 channels', 'Kênh nước AQP2', 'Kênh protein cho nước đi qua màng. ADH làm các túi chứa AQP2 hòa vào màng đỉnh tế bào ống góp.', 'ADH → V2 → cAMP → AQP2', 'Nước qua aquaporin là THẨM THẤU thụ động, không phải vận chuyển chủ động.'),
    vasa: P('Vasa recta', 'Mạch thẳng', 'Mao mạch hình chữ U chạy cạnh quai Henle. Dòng chậm và ngược chiều nên mang nước đi mà không rửa trôi gradient tủy.', 'Trao đổi ngược dòng', 'Quai Henle TẠO gradient (nhân ngược dòng); mạch thẳng GIỮ gradient (trao đổi ngược dòng).'),
    medulla: P('Medullary gradient', 'Gradient tủy thận', 'Dịch kẽ đặc dần từ ranh giới vỏ–tủy tới nhú thận. Đây là lực kéo nước ra khỏi ống góp khi có ADH.', '300 → 1200 mOsm/L', 'Quai Henle càng DÀI thì cô đặc nước tiểu càng tốt, ví dụ thú sa mạc.')
  },
  note: 'Mặt ngoài thận, mạch thận, niệu quản và tuyến thượng thận là hình BodyParts3D. Bể thận và các đài thận có trong lưới niệu quản của nguồn; phần này được thu nhỏ lại để chừa chỗ cho tủy. Nguồn không có vỏ, tháp và xoang thận riêng, nên chúng được dựng theo giải phẫu điển hình, với nhú thận đặt ở đầu các đài. Nephron là hình dựng, không đúng tỉ lệ. Lượng và độ đặc nước tiểu tính bằng mô hình rút gọn (thải ~600 mOsm chất tan mỗi ngày), chỉ để thấy xu hướng.'
};
for (const k in LESION) STUDY.parts[k].lesion = LESION[k];
export default STUDY;
