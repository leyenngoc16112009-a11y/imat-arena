// Bio 4.3 · 3D — Cảnh ống tiêu hóa: tạng BodyParts3D, phần dựng thêm (miệng, đường mật) và viên thức ăn.
import { THREE, V, curve, texture, crevice, inset, seeded } from '../engine.js';
import { MACRO } from '../data/gut.js';
import { activeOrgans, SITES, stageOf } from './gut-physio.js';
const ORGAN = { // [màu, rãnh, màu niêm mạc, bề dày thành cm; 0 = tạng đặc]
  esophagus: ['#D08B7C', '#7E4238', '#E7B3A6', 0.22], stomach: ['#D98877', '#843D34', '#E9A99B', 0.32], duodenum: ['#E0A24F', '#8A5716', '#F0C98C', 0.18], jejunum: ['#DE9A8C', '#8B4940', '#F0C0B4', 0.14], ileum: ['#CF8494', '#7A3A4B', '#EDB4BF', 0.14],
  appendix: ['#B8694F', '#6B3222', '#D89A84', 0.1], colon: ['#B9836A', '#663D2C', '#DDB09A', 0.2], rectum: ['#A9695A', '#5E3027', '#D3998B', 0.25], liver: ['#8F3B30', '#4B1915', '', 0], gallbladder: ['#5E9E58', '#2A5526', '#8FC77D', 0.12], pancreas: ['#E3C27A', '#9A7A34', '', 0]
};
const GLAND = ['liver', 'gallbladder', 'pancreas'];
export async function buildTract(kit, s, { onProgress }) {
  const { geo } = await kit.load('models/gut/gut.glb', onProgress), cut = kit.plane([0, 0, 1], [0, 0, 0]), items = [], lob = texture((u, v, r) => { const n = 0.86 + 0.14 * r(); return [n, n, n]; }, { repeat: [12, 12] });
  for (const [id, [c, d, inner, wall]] of Object.entries(ORGAN)) {
    const g = geo[id], m = kit.add(id, crevice(g, c, d, 0.9), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.42, clearcoat: 0.35, clippingPlanes: [cut] })), it = { id, m };
    if (wall) { const ig = inset(g, wall); it.lining = kit.add(id, ig, kit.mat(inner, { roughness: 0.5, clearcoat: 0.4, clippingPlanes: [cut] })); it.cap = kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: d, roughness: 0.8 }), { shell: ig, size: 60 }); } else it.cap = kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: c, map: lob, roughness: 0.8 }), { size: 60 });
    items.push(it);
  }
  const extra = buildExtras(kit, cut);
  const tint = (mat, k) => { if (!mat.userData.base) mat.userData.base = mat.color.clone(); mat.color.copy(mat.userData.base).multiplyScalar(k); };
  const front = (id, d = [0, 0, 1], y = null) => { const p = geo[id].attributes.position, v = V(d).normalize(), t = new THREE.Vector3(), o = new THREE.Vector3(); let b = -1e9; for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); if (y !== null && Math.abs(t.y - y) > 1) continue; const k = t.dot(v); if (k > b) { b = k; o.copy(t); } } return o; };
  const A = { esophagus: front('esophagus', [0, 0, 1], 22), stomach: front('stomach', [0.6, 0.1, 1]), duodenum: front('duodenum', [-0.8, 0, 0.7]), jejunum: front('jejunum', [0.7, 0.2, 1]), ileum: front('ileum', [0.1, -0.3, 1]), appendix: front('appendix', [-0.2, -1, 0.6]), colon: front('colon', [-1, 0, 0.5]), rectum: front('rectum', [0.2, -0.4, 1]), liver: front('liver', [-0.8, 0.2, 0.8]), gallbladder: front('gallbladder', [0, -0.4, 1]), pancreas: front('pancreas', [0.9, 0.3, 0.4]) };
  const near = {}, GONE = { all: [], tube: [...GLAND, 'bileduct', 'stone'], deep: ['liver', 'stomach', 'jejunum', 'ileum', 'colon', 'mouth', 'salivary', 'esophagus'] };
  return {
    cam: (st) => (st.organs === 'deep' ? { eye: [0.05, 0.12, 1], at: [-0.5, -0.6, 0], r: 9.5, rx: 9.5 } : { eye: [0.08, 0.06, 1], at: [0, 4.2, 0], r: 38, rx: 13 }),
    update(st, dt) { if (dt && st.macro !== 'all') st.pos = (st.pos + dt * 0.28) % 5.4; if (dt) st.flow = (st.flow + dt * 0.25) % 1; extra.update(st, GONE[st.organs]);
      const now = st.macro === 'all' ? null : activeOrgans(st.macro, st.pos), sites = now && SITES[st.macro];
      for (const { id, m, lining, cap } of items) { let k = !now ? 1 : now.includes(id) ? 1.12 : sites.includes(id) ? 0.55 : 0.28; if (st.patho === 'celiac' && (id === 'duodenum' || id === 'jejunum')) k *= 0.7; tint(m.material, k); if (lining) tint(lining.material, k); tint(cap.face.material, k); }
      const on = st.gcut < 9.5; cut.constant = on ? st.gcut : 1e3; for (const { id, m, lining, cap } of items) { const gone = GONE[st.organs].includes(id), ghost = gone && st.organs === 'tube', t = m.material; m.visible = !gone || ghost; if (t.transparent !== ghost) { t.transparent = ghost; t.needsUpdate = true; } t.opacity = ghost ? 0.14 : 1; t.depthWrite = !ghost; m.renderOrder = ghost ? 80 : 0; if (lining) lining.visible = on && !gone; cap.group.visible = on && !gone; } },
    anchors: { ...extra.anchors(GONE), ...Object.fromEntries(Object.entries(A).map(([id, p]) => [id, (st) => { if (GONE[st.organs].includes(id)) return null; if (st.gcut >= 9.5 || p.z <= st.gcut) return p; // bị cắt mất: dời tới điểm còn lại gần nhất trên mặt cắt
      const k = near[id]; if (k && k.z === st.gcut) return k.p; const a = geo[id].attributes.position, o = new THREE.Vector3(); let b = 1e9; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (z > st.gcut) continue; const d = (a.getX(i) - p.x) ** 2 + (a.getY(i) - p.y) ** 2 + 4 * (z - st.gcut) ** 2; if (d < b) { b = d; o.fromBufferAttribute(a, i); } } near[id] = { z: st.gcut, p: b < 1e9 ? o : null }; return near[id].p; }])) }
  };
}

// Đường đi của viên thức ăn; STOP = chỉ số điểm ứng với miệng, thực quản, dạ dày, tá tràng, ruột non, đại tràng
const PATH = [[0, 37.4, 2], [0, 36, -1.6], [0, 30, -3], [0, 24, -4.4], [0, 17, -5], [0.3, 11, -2.6], [5, 8.6, -0.4], [6.4, 4.6, 2.2], [2.6, 0.8, 4], [-1.6, 0.6, 2.4], [-3.8, -1.2, 1.4], [-2.6, -5.4, 2.2], [1.4, -3.6, 2], [5, -4.6, 2.4], [1.2, -9, 4], [3.4, -13.6, 3.4], [-3.6, -13, 3], [-0.6, -21, 2], [-6.4, -16.4, 1.4], [-8.4, -8, 1], [-5, -0.6, 4.5], [6.5, -0.4, 3], [8, -12, 1], [1, -22, -3]];
const STOP = [0, 3, 7, 11, 15, 21];
function buildExtras(kit, cut) {
  const clip = [cut], mouth = [], add = (part, g, color, pos, scale) => { const m = kit.add(part, g, kit.mat(color, { roughness: 0.5, clearcoat: 0.3, clippingPlanes: clip })); if (pos) m.position.set(...pos); if (scale) m.scale.set(...scale); mouth.push(m); return m; };
  // Khoang miệng dựng minh họa, mở phía trước
  add('mouth', new THREE.SphereGeometry(3.4, 48, 32, Math.PI / 2 + 1.15, Math.PI * 2 - 2.3), '#C9736E', [0, 37.8, 0.2], [1.15, 0.82, 1.05]);
  add('mouth', new THREE.SphereGeometry(1, 36, 24), '#E0707C', [0, 36.4, 0.8], [2.1, 0.65, 2.5]);
  for (let i = 0; i < 11; i++) { const a = -1.15 + (i / 10) * 2.3; for (const y of [39.1, 36.9]) add('mouth', new THREE.BoxGeometry(0.42, 0.62, 0.34), '#F2EAD8', [Math.sin(a) * 2.75, y, 0.4 + Math.cos(a) * 2.5]).rotation.y = a; }
  add('mouth', new THREE.CylinderGeometry(1.15, 0.8, 3, 28, 1, true), '#D08B7C', [0, 34.9, -2.1]);
  for (const e of [-1, 1]) { add('salivary', new THREE.IcosahedronGeometry(1, 1), '#E8C08A', [e * 4.5, 37.6, -0.8], [0.9, 1.5, 0.8]); add('salivary', new THREE.IcosahedronGeometry(0.75, 1), '#E8C08A', [e * 2.6, 34.9, 0.9], [1.1, 0.8, 1]); }
  // Đường mật dựng minh họa: vẽ đè lên trên để không bị gan che
  const over = (m, order = 70) => { Object.assign(m.material, { depthTest: false, depthWrite: false, transparent: true }); m.renderOrder = order; return m; };
  const green = () => kit.mat('#6FBF5A', { roughness: 0.4 });
  const hep = curve([[-2.4, 3.8, 2.4], [-3.2, 2.2, 3], [-3.5, 0.8, 3.3]]), cys = curve([[-5.6, -0.4, 4.2], [-4.6, 1.6, 2.8], [-3.5, 0.8, 3.3]]), cbd = curve([[-3.5, 0.8, 3.3], [-3.3, -1, 3.2], [-3.4, -2.6, 3], [-3, -3.9, 2.4]]);
  const ducts = [hep, cys, cbd].map((c) => over(kit.tube('bileduct', c, 0.22, green(), { seg: 40, sides: 8 })));
  const stone = over(kit.add('stone', new THREE.DodecahedronGeometry(0.62, 0), kit.mat('#B9A441', { roughness: 0.8 })), 76); stone.position.copy(cbd.getPoint(0.72));
  const bile = kit.dots(null, 18, 0.17, '#D8F04A'); over(bile.mesh, 74);
  // Giọt mỡ ở tá tràng: nhiều giọt nhỏ (nhũ tương) hoặc vài giọt to (tắc mật)
  const rnd = seeded(21), D = Array.from({ length: 40 }, () => [rnd() - 0.5, rnd() - 0.5, rnd()]), drops = kit.dots(null, 40, 0.2, MACRO.lipid.color); over(drops.mesh, 72);
  const path = curve(PATH), at = (pos) => { const p = Math.min(5, pos), i = Math.min(4, Math.floor(p)); return path.getPoint((STOP[i] + (STOP[i + 1] - STOP[i]) * (p - i)) / (PATH.length - 1)); };
  const bolus = over(kit.add(null, new THREE.IcosahedronGeometry(0.95, 1), new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.25, roughness: 0.6 })), 90), halo = over(kit.add(null, new THREE.TorusGeometry(1.5, 0.12, 8, 40), new THREE.MeshBasicMaterial({ color: '#FDE46B' })), 91);
  const b = new THREE.Vector3();
  return {
    update(st, gone) {
      const show = !gone.includes('mouth'), ducted = !gone.includes('bileduct'), blocked = st.patho === 'bile';
      mouth.forEach((m) => { m.visible = show; }); ducts.forEach((m) => { m.visible = ducted; }); stone.visible = ducted && blocked;
      for (let i = 0; i < 18; i++) { const u = (i / 9 + st.flow) % 1, c = i < 9 ? hep : cys; let p = u < 0.5 ? c.getPoint(u * 2) : cbd.getPoint((u - 0.5) * 2); if (blocked && u > 0.82) p = cbd.getPoint(0.6 - 0.12 * (i % 4)); if (ducted) bile.set(i, p.x, p.y, p.z, 1); else bile.set(i, 0, 0, 0, 0); }
      const tracking = st.macro !== 'all', fat = st.macro === 'lipid' && stageOf(st.pos) >= 3;
      D.forEach((d, i) => { const n = blocked ? 5 : 40; if (!fat || i >= n) { drops.set(i, 0, 0, 0, 0); return; } drops.set(i, -2.6 + d[0] * 4.2, -4.6 + d[1] * 2.6, 3.4 + d[2], blocked ? 3.6 : 0.85); });
      bolus.visible = halo.visible = tracking && !(st.organs === 'deep' && stageOf(st.pos) !== 3);
      if (tracking) { b.copy(at(st.pos)); bolus.position.copy(b); halo.position.copy(b); bolus.material.color.set(MACRO[st.macro].color); bolus.material.emissive.set(MACRO[st.macro].color); }
    },
    anchors: (GONE) => { const fix = (id, p, when) => (st) => (GONE[st.organs].includes(id) || (when && !when(st)) ? null : p); return { mouth: fix('mouth', [2.4, 38.6, 2.6]), salivary: fix('salivary', [-4.8, 37.6, 0]), bileduct: fix('bileduct', cbd.getPoint(0.25)), stone: fix('stone', cbd.getPoint(0.72), (s) => s.patho === 'bile') }; }
  };
}
