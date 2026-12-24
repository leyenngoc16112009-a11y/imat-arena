// Hóa 3D · 2 — Pin Galvani Zn–Cu. Cùng mô hình với bản 2D (public/galvanic-cell.js): 100 mL mỗi cốc, p là phần Cu²⁺ đã bị khử.
import { THREE, V, clamp, mix, smooth, seeded, curve, morph } from '../bio3d/engine.js';
import { chemKit, P, vn } from './kit.js';
const END = 0.985, VOL = 0.1, PX = 3, R = 1.7, H = 3.4, LV = 2.55, CUT = 0.72, ZN = '#9AA5B4', CU = '#C4693A', ION = { zn: '#4F6078', cu: '#1D4ED8', k: '#A855F7', no: '#15803D', so: '#B45309' }, EC = '#FACC15';
export const conc = (v) => 10 ** (v / 10);
export function cell(s) { const x = s.p * END * conc(s.cu), zn = conc(s.zn) + x, cu = conc(s.cu) - x, e = 1.10 - 0.02958 * Math.log10(zn / cu); return { x, zn, cu, e, read: s.br ? e : 0, run: s.on && s.br && s.p < 1 }; }

async function build(kit, s, { dark }) {
  const c = chemKit(kit, dark), root = kit.root, G = (parent = root) => { const g = new THREE.Group(); parent.add(g); return g; }, rnd = seeded(41);
  const wood = kit.mat(dark ? '#6A5B4A' : '#D9C4A3', { roughness: 0.75, clearcoat: 0 }), dk = kit.mat('#3B4552', { roughness: 0.5 }), brass = kit.mat('#C9A24B', { metalness: 0.6, roughness: 0.35 });
  const box = (w, h, d, x, y, z, m, part = null, parent = root) => { const b = kit.add(part, new THREE.BoxGeometry(w, h, d), m, parent); b.position.set(x, y, z); return b; };
  // ---- Bàn, giá đỡ đèn và vôn kế
  box(10.2, 0.22, 4.5, 0, -0.17, 0, wood); box(4.6, 0.14, 2.2, 0, 4.86, -1, wood); for (const x of [-2.1, 2.1]) box(0.16, 4.9, 0.16, x, 2.35, -1.98, wood);
  // ---- Cốc và dung dịch, bản cắt mở và bản nguyên
  const glass = kit.mat(dark ? '#BFD6E6' : '#9DBFD3', { transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.12, clearcoat: 1 }), rimM = kit.mat(dark ? '#CFE3F0' : '#6F97AE', { transparent: true, opacity: 0.75, roughness: 0.2 });
  const disc = (r, h, cut) => { const n = 72, a0 = cut ? Math.asin(-CUT / r) : 0, a1 = cut ? Math.PI - a0 : Math.PI * 2, pts = Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }); if (!cut) pts.pop(); return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2); };
  const wall = (cut) => { const f = cut ? Math.acos(CUT / R) : 0; return new THREE.LatheGeometry([[R - 0.07, 0.06], [R - 0.07, H - 0.05], [R + 0.05, H], [R + 0.07, H - 0.06], [R, H - 0.14], [R, 0.06]].map((p) => new THREE.Vector2(...p)), 72, f, Math.PI * 2 - 2 * f); };
  const cups = [true, false].map((cut) => { const g = G(); for (const sx of [-1, 1]) { const b = new THREE.Group(); b.position.x = sx * (PX - 0.4); g.add(b); const w = kit.add(null, wall(cut), glass, b), fl = kit.add(null, disc(R, 0.06, cut), rimM, b); fl.position.y = -0.05; w.renderOrder = 3; const f = cut ? Math.acos(CUT / R) : 0, rim = kit.add(null, new THREE.TorusGeometry(R + 0.02, 0.045, 10, 80, Math.PI * 2 - 2 * f).rotateX(Math.PI / 2).rotateY(-(Math.PI / 2 - f) ), rimM, b); rim.position.y = H - 0.03; } return g; });
  const lm = [kit.mat('#A9CBDC', { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.FrontSide, roughness: 0.15 }), kit.mat('#2F8FE0', { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.FrontSide, roughness: 0.15 })];
  cups.forEach((g, i) => g.children.forEach((b, k) => { const m = kit.add(k ? 'cuso4' : 'znso4', disc(R - 0.08, LV, !i), lm[k], b); m.position.y = 0.02; m.renderOrder = 2; }));
  // ---- Hai lá kim loại: phần ngâm của Zn mòn dần, phần ngâm của Cu dày thêm
  const TH = 0.26, W = 0.95, y0 = 0.45, y1 = 4.15, wet = (y) => 1 - smooth(LV - 0.25, LV + 0.05, y), bump = (x, y) => 0.5 + 0.22 * Math.sin(x * 17 + Math.sin(y * 9) * 2) + 0.2 * Math.sin(y * 13 + Math.cos(x * 11) * 2.2) + 0.1 * Math.sin(x * 31 - y * 27);
  const plate = () => new THREE.BoxGeometry(W, y1 - y0, TH, 26, 90, 3).translate(0, (y0 + y1) / 2, 0);
  const zg = morph(plate(), (x, y, z) => { const k = wet(y), b = bump(x, y); return [-x * k * (0.12 + 0.3 * bump(y, 1)), 0.22 * (1 - smooth(y0, y0 + 0.5, y)) * (0.7 + 0.3 * Math.sin(x * 9)), -z * k * (0.42 + 0.5 * b)]; });
  const cg = morph(plate(), (x, y, z) => { const k = wet(y), b = bump(x + 2, y); return [Math.sign(x) * smooth(W * 0.42, W * 0.5, Math.abs(x)) * k * (0.05 + 0.12 * b), -0.08 * k * (1 - smooth(y0, y0 + 0.1, y)), (z / (TH / 2)) * k * (0.05 + 0.17 * b)]; });
  const plates = [[zg, 'anode', ZN, -PX], [cg, 'cathode', CU, PX]].map(([g, part, col, x]) => { const m = kit.add(part, g, kit.mat(col, { metalness: 0.4, roughness: 0.52, side: THREE.FrontSide })); m.position.x = x; m.updateMorphTargets(); m.frustumCulled = false; return m; });
  for (const sx of [-1, 1]) { const rod = kit.add(null, new THREE.CylinderGeometry(0.07, 0.07, 3.7, 14).rotateZ(Math.PI / 2), wood); rod.position.set(sx * (PX - 0.4), H + 0.09, -0.21); box(0.34, 0.3, 0.44, sx * PX, y1, 0, dk); c.text(sx < 0 ? 'Zn (−)' : 'Cu (+)', 0.42, { color: dark ? '#E4E1DA' : '#1B2430', pill: sx < 0 ? ZN : CU, lift: 0.3 }).position.set(sx * PX, 3.62, 0.15); }
  // ---- Cầu muối
  const bg = G(), bp = [[-1.55, 1.25, 0.2], [-1.55, 2.6, 0.2], [-1.55, 3.5, 0.2], [-1.2, 4.05, 0.2], [-0.5, 4.27, 0.2], [0.5, 4.27, 0.2], [1.2, 4.05, 0.2], [1.55, 3.5, 0.2], [1.55, 2.6, 0.2], [1.55, 1.25, 0.2]], bc = curve(bp), gel = kit.mat(dark ? '#A9C7A4' : '#CFE3C4', { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.FrontSide, roughness: 0.3 }), tube = kit.tube('bridge', bc, 0.27, gel, { seg: 90, sides: 22, parent: bg }); tube.renderOrder = 4;
  for (const sx of [-1, 1]) { const pl = kit.add('bridge', new THREE.CylinderGeometry(0.275, 0.25, 0.2, 22), kit.mat('#F3EEE2', { roughness: 0.9 }), bg); pl.position.set(sx * 1.55, 1.2, 0.2); }
  // ---- Dây dẫn, đèn, công tắc
  const wm = kit.mat(dark ? '#8492A6' : '#475569', { roughness: 0.6 }), z = 0.1, A1 = [[-PX, y1 + 0.12, 0], [-PX, 4.7, 0.03], [-2.75, 5.05, z], [-2.2, 5.06, z], [-1.6, 5.02, z], [-1.02, 5.03, z]], A2 = [[-0.58, 5.03, z], [0, 5.02, z], [0.5, 5.05, z]], A3 = [[1.5, 5.05, z], [1.9, 5.03, z], [2.3, 5.06, z], [2.75, 5.05, z], [PX, 4.7, 0.03], [PX, y1 + 0.12, 0]];
  for (const pts of [A1, A2, A3]) kit.tube('wire', pts, 0.05, wm, { seg: 40, sides: 10 }); const path = curve([...A1, [-0.8, 5.3, z], ...A2, [1, 5.12, z], ...A3]);
  kit.add('lamp', new THREE.CylinderGeometry(0.24, 0.28, 0.22, 24), dk.clone()).position.set(-0.8, 5.04, z); const bulbM = kit.mat('#FFF3C4', { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.FrontSide, roughness: 0.1 }), bulb = kit.add('lamp', new THREE.SphereGeometry(0.33, 28, 20), bulbM); bulb.position.set(-0.8, 5.44, z); const glow = kit.add(null, new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: '#FFC928', toneMapped: false })); glow.position.copy(bulb.position); const halo = kit.add(null, new THREE.SphereGeometry(0.52, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.25, depthWrite: false })); halo.position.copy(bulb.position);
  for (const x of [0.5, 1.5]) box(0.16, 0.2, 0.26, x, 5.02, z, brass, 'switch'); const blade = G(); blade.position.set(0.5, 5.12, z); kit.add('switch', new THREE.BoxGeometry(1.08, 0.06, 0.14).translate(0.52, 0, 0), brass, blade); const knob = kit.add('switch', new THREE.SphereGeometry(0.1, 16, 12), dk.clone(), blade); knob.position.set(1.08, 0.06, 0);
  // ---- Vôn kế: mắc song song, số đo vẽ lên màn hình
  box(2.5, 1.75, 0.6, 0, 5.8, -1.45, kit.mat('#F2B632', { roughness: 0.55 }), 'voltmeter'); box(2.3, 1.55, 0.06, 0, 5.8, -1.14, dk.clone(), 'voltmeter');
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; const g2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const scr = kit.add(null, new THREE.PlaneGeometry(2.06, 0.71), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 6.12, -1.1); let shownV = '';
  const screen = (t) => { if (t === shownV) return; shownV = t; g2.fillStyle = '#CFE0C3'; g2.fillRect(0, 0, 512, 176); g2.fillStyle = '#14210F'; g2.font = "800 124px 'JetBrains Mono', ui-monospace, monospace"; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(t, 256, 94); tex.needsUpdate = true; };
  for (const [sx, col] of [[-1, '#1F2937'], [1, '#DC2626']]) { const m = kit.mat(col, { roughness: 0.6 }), j = kit.add('voltmeter', new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16).rotateZ(Math.PI / 2), m); j.position.set(sx * 1.3, 5.75, -1.3); kit.tube('voltmeter', [[sx * PX, y1 + 0.1, -0.1], [sx * (PX + 0.12), 4.8, -0.35], [sx * 2.75, 5.55, -0.9], [sx * 2.1, 5.85, -1.25], [sx * 1.35, 5.75, -1.3]], 0.035, m, { seg: 50, sides: 8 }); }
  // ---- Electron phát sáng trên dây
  const NE = 22, core = kit.dots('electron', NE, 0.085, EC), aura = kit.instanced(null, new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFC21A', transparent: true, opacity: 0.32, depthWrite: false }), NE); core.mesh.material.emissiveIntensity = 0.9; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(), pt = new THREE.Vector3();
  // ---- Ion: quả cầu có ghi công thức
  const ionM = {}, ionG = new THREE.SphereGeometry(0.19, 24, 16), ion = (kind, label, part) => { const m = kit.add(part, ionG, ionM[kind + part] || (ionM[kind + part] = kit.mat(ION[kind], { roughness: 0.45, side: THREE.FrontSide }))); c.text(label, 0.19, { lift: 0.2, parent: m }); return m; };
  const spot = (sx, used) => { for (let t = 0; t < 4000; t++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.32, p = new THREE.Vector3(sx * (PX - 0.4) + Math.cos(a) * r, mix(0.3, LV - 0.28, rnd()), Math.sin(a) * r), dx = Math.abs(p.x - sx * PX); if (p.z > CUT - 0.26 || (dx < 0.72 && Math.abs(p.z) < 0.5) || (dx < 0.6 && p.z < 0 ) || Math.hypot(p.x - sx * 1.55, p.z - 0.2) < 0.5 || used.some((u) => u.distanceTo(p) < (t < 2500 ? 0.44 : 0.36))) continue; used.push(p); return p; } const p = new THREE.Vector3(sx * (PX - 0.4), 0.3, -1); used.push(p); return p; };
  const UL = [], UR = [], poolZ = Array.from({ length: 9 }, () => [ion('zn', 'Zn²⁺', 'znso4'), spot(-1, UL)]), poolC = Array.from({ length: 9 }, () => [ion('cu', 'Cu²⁺', 'cuso4'), spot(1, UR)]); for (let i = 0; i < 4; i++) { ion('so', 'SO₄²⁻', 'znso4').position.copy(spot(-1, UL)); ion('so', 'SO₄²⁻', 'cuso4').position.copy(spot(1, UR)); }
  // Zn²⁺ rời mặt lá kẽm, Cu²⁺ tới mặt lá đồng (mặt trước, ngay chỗ cắt mở)
  const NF = 5, face = (sx, i) => new THREE.Vector3(sx * PX + (((i * 0.618) % 1) - 0.5) * 0.7, 0.75 + ((i * 0.382) % 1) * 1.55, 0.1), out = (sx, i) => new THREE.Vector3(sx * PX + (i % 2 ? 0.75 : -0.62), 0.5 + ((i * 0.55) % 1) * 1.6, 0.45), offZ = Array.from({ length: NF }, (_, i) => [ion('zn', 'Zn²⁺', 'anode'), face(-1, i), out(-1, i)]), onC = Array.from({ length: NF }, (_, i) => [ion('cu', 'Cu²⁺', 'cathode'), out(1, i), face(1, i)]);
  const NB = 5, bk = Array.from({ length: NB }, () => ion('k', 'K⁺', 'kion')), bn = Array.from({ length: NB }, () => ion('no', 'NO₃⁻', 'nion')); [...bk, ...bn].forEach((m) => bg.add(m));
  const fade = (u) => clamp(Math.min(u, 1 - u) / 0.12), put = (m, k) => { m.visible = k > 0.02; m.scale.setScalar(Math.max(k, 0.001)); }, along = (u, m, dy) => { bc.getPointAt(clamp(u), pt); if (u > 1 || u < 0) pt.y -= (u > 1 ? u - 1 : -u) * 6; m.position.copy(pt); const top = pt.y > 3.4 ? 1 : 0; m.position.x += (1 - top) * dy * 0.6; m.position.y += top * dy * 0.6; m.position.z += Math.abs(dy) * 0.2; };
  const Cw = new THREE.Color('#A9CBDC'), Cb = new THREE.Color('#2F8FE0'), views = { all: { eye: [0.16, 0.2, 1], at: [0, 3.35, 0], r: 3.75, rx: 5.9 }, anode: { eye: [-0.2, 0.14, 1], at: [-2.7, 1.6, 0], r: 1.75, rx: 2.5 }, cathode: { eye: [0.2, 0.14, 1], at: [2.7, 1.6, 0], r: 1.75, rx: 2.5 }, bridge: { eye: [0, 0.16, 1], at: [0, 2.9, 0], r: 2, rx: 2.9 } };
  return {
    cam: (st) => views[st.focus],
    update(st, dt) {
      if (dt && st.p >= 1 && cell({ ...st, p: 0 }).run) st.p = 0; let m = cell(st); if (dt && m.run) { st.p = clamp(st.p + dt / 45); st.clock += dt; m = cell(st); }
      const t = st.clock; plates.forEach((k) => { k.morphTargetInfluences[0] = st.p; }); screen(`${vn(m.read)} V`);
      cups[0].visible = st.cut; cups[1].visible = !st.cut; bg.visible = st.br; blade.rotation.z = st.on ? 0 : 0.75;
      const k = clamp(Math.sqrt(m.cu / 1.2)); lm[1].color.copy(Cw).lerp(Cb, k); lm[1].opacity = mix(0.2, 0.48, k); glow.visible = halo.visible = m.run;
      for (let i = 0; i < NE; i++) { path.getPointAt((i / NE + t * 0.06) % 1, pt); core.set(i, pt.x, pt.y, pt.z, 1); aura.setMatrixAt(i, M.compose(pt, q, one.setScalar(m.run ? 1 : 0.001))); } aura.instanceMatrix.needsUpdate = true;
      const many = (pool, v) => pool.forEach(([o, p], i) => { o.position.copy(p); put(o, clamp(Math.sqrt(v / 2) * pool.length - i)); }); many(poolZ, m.zn); many(poolC, m.cu);
      const flow = (list) => list.forEach(([o, a, b], i) => { const u = (t * 0.22 + i / NF) % 1; o.position.lerpVectors(a, b, smooth(0, 1, u)); o.position.z += Math.sin(u * Math.PI) * 0.12; put(o, m.run ? fade(u) : 0); }); flow(offZ); flow(onC);
      for (let i = 0; i < NB; i++) { const u = (t * 0.07 + i / NB) % 1; along(mix(0.3, 1.07, u), bk[i], 0.12); put(bk[i], fade(u) * 0.85); along(mix(0.7, -0.07, u), bn[i], -0.12); put(bn[i], fade(u) * 0.85); }
      if (!m.run) return false;
    },
    anchors: { anode: [-PX - 0.3, 1.5, 0.12], cathode: [PX + 0.3, 1.5, 0.12], znso4: [-PX - 0.9, 0.6, 0.4], cuso4: [PX + 0.9, 0.6, 0.4], bridge: (st) => (st.br ? [0.4, 4.35, 0.3] : null), electron: [-2.4, 5.1, 0.1], wire: [2.35, 5.06, 0.1], lamp: [-0.8, 5.65, 0.2], switch: [1, 5.2, 0.2], voltmeter: [0.8, 6.55, -1.1], kion: (st) => (st.br ? [1.55, 3, 0.4] : null), nion: (st) => (st.br ? [-1.55, 3, 0.4] : null) }
  };
}

const g3 = (x) => `${vn(x)} g`, M = (x) => `${x < 0.1 ? vn(x, 3) : vn(x)} M`;
const MODE = {
  run: ['Pin đang phóng điện', 'Discharging', 'Zn nhường electron ở anode: Zn → Zn²⁺ + 2e⁻. Electron chạy qua dây tới lá Cu, tại đó Cu²⁺ + 2e⁻ → Cu. Lá kẽm mòn, lá đồng dày lên, màu xanh nhạt dần.', 'Zinc is oxidised, copper(II) is reduced; electrons flow Zn → Cu.', 'ANODE = OXI HÓA, CATHODE = KHỬ ("An Ox, Red Cat"), đúng cho cả pin lẫn điện phân. Trong PIN anode là cực ÂM; trong bình điện phân anode là cực DƯƠNG.'],
  open: ['Mạch đèn đang hở', 'Open circuit', 'Không có dòng qua đèn nên phản ứng dừng, nhưng vôn kế vẫn chỉ suất điện động vì hiệu điện thế giữa hai điện cực vẫn còn.', 'No current flows, yet the voltmeter still reads the EMF.', 'Mạch hở thì I = 0 chứ không phải E = 0.'],
  cut: ['Đã rút cầu muối', 'No salt bridge', 'Cốc kẽm thừa điện dương, cốc đồng thừa điện âm. Điện tích dồn lại chặn dòng electron gần như ngay lập tức, nên vôn kế về 0.', 'Without ion flow, charge builds up and the current stops.', 'Cầu muối KHÔNG dẫn electron. Nó cho ion đi qua để hai dung dịch trung hòa điện.'],
  end: ['Cu²⁺ gần cạn', 'Nearly exhausted', 'Gần hết Cu²⁺ để khử nên mô phỏng dừng ở đây. Điện áp chỉ giảm chậm theo phương trình Nernst trong gần suốt quá trình.', 'Voltage falls slowly (Nernst) until the Cu²⁺ is almost gone.', 'Pin chết khi đạt CÂN BẰNG: E = 0 và Q = K. E° thì không đổi.']
}, view = 'cell';
export default {
  id: 'cell', title: 'Pin Galvani Zn–Cu 3D', en: 'Galvanic (Daniell) Cell', source: [], tail: '', band: true,
  defaults: { p: 0, clock: 0, on: true, br: true, cut: true, focus: 'all', zn: 0, cu: 0 },
  views: [{ id: view, vi: 'Pin', en: 'Cell', build, part: 'anode', play: ['▶ Chạy', '❚❚ Dừng'], parts: ['anode', 'cathode', 'znso4', 'cuso4', 'bridge', 'nion', 'kion', 'electron', 'wire', 'lamp', 'switch', 'voltmeter'], labels: (s) => ({ all: ['voltmeter', 'anode', 'cathode', 'bridge', 'electron', 'znso4', 'cuso4', 'lamp', 'switch'], anode: ['anode', 'znso4', 'nion'], cathode: ['cathode', 'cuso4', 'kion'], bridge: ['bridge', 'nion', 'kion'] })[s.focus] }],
  controls: [
    { view, type: 'range', id: 'p', vi: 'Mức phóng điện', min: 0, max: 1, step: 0.005, stops: true, fmt: (v) => `${Math.round(v * 100)}%` },
    { view, type: 'range', id: 'zn', vi: '[Zn²⁺] ban đầu', min: -20, max: 3, step: 1, reset: { p: 0 }, fmt: (v) => M(conc(v)) }, { view, type: 'range', id: 'cu', vi: '[Cu²⁺] ban đầu', min: -20, max: 3, step: 1, reset: { p: 0 }, fmt: (v) => M(conc(v)) },
    { view, type: 'seg', id: 'focus', vi: 'Góc nhìn', recam: true, options: [['all', 'Toàn cảnh', 'Overview'], ['anode', 'Anode', 'Oxidation'], ['cathode', 'Cathode', 'Reduction'], ['bridge', 'Cầu muối', 'Salt bridge']] },
    { view, type: 'toggle', id: 'on', vi: 'Đóng công tắc' }, { view, type: 'toggle', id: 'br', vi: 'Cầu muối' }, { view, type: 'toggle', id: 'cut', vi: 'Cắt mở cốc', plain: true }
  ],
  legend: { cell: [[EC, 'e⁻'], [ION.zn, 'Zn²⁺'], [ION.cu, 'Cu²⁺'], [ION.so, 'SO₄²⁻'], [ION.no, 'NO₃⁻'], [ION.k, 'K⁺']] },
  badges: { voltmeter: (s) => `${vn(cell(s).read)} V`, znso4: (s) => M(cell(s).zn), cuso4: (s) => M(cell(s).cu) },
  status(v, s) { const m = cell(s), k = !s.br ? 'cut' : !s.on ? 'open' : s.p >= 1 ? 'end' : 'run', t = MODE[k]; return { vi: t[0], en: t[1], rows: [['E° của pin', '1,10 V'], ['Vôn kế', `${vn(m.read, 3)} V`], ['[Zn²⁺]', M(m.zn)], ['[Cu²⁺]', M(m.cu)], ['Zn mất', g3(m.x * VOL * 65.38)], ['Cu bám thêm', g3(m.x * VOL * 63.55)]], text: `${t[2]}</p><p lang="en">${t[3]}`, trap: t[4] }; },
  parts: {
    anode: P('Zinc anode (−)', 'Anode kẽm', 'Nơi xảy ra sự OXI HÓA. Zn để lại 2 electron trên lá kim loại rồi tan vào dung dịch dưới dạng Zn²⁺, nên lá kẽm mòn dần.', 'E°(Zn²⁺/Zn) = −0,76 V', 'Anode luôn là nơi oxi hóa. Dấu của nó mới thay đổi: âm trong pin, dương trong điện phân.'),
    cathode: P('Copper cathode (+)', 'Cathode đồng', 'Nơi xảy ra sự KHỬ. Cu²⁺ nhận 2 electron ngay trên bề mặt và bám thành lớp đồng mới.', 'E°(Cu²⁺/Cu) = +0,34 V', 'E°(pin) = E°(cathode) − E°(anode) = 0,34 − (−0,76) = 1,10 V. Không nhân E° với hệ số.'),
    znso4: P('ZnSO₄ solution', 'Dung dịch ZnSO₄', 'Không màu. [Zn²⁺] tăng dần khi pin hoạt động.', '100 mL', 'Zn²⁺ không màu vì phân lớp 3d đã đầy (3d¹⁰).'),
    cuso4: P('CuSO₄ solution', 'Dung dịch CuSO₄', 'Màu xanh do ion Cu²⁺ ngậm nước. Nhạt dần vì Cu²⁺ bị khử.', '100 mL', 'Màu xanh là của Cu²⁺, không phải của SO₄²⁻.'),
    bridge: P('Salt bridge (KNO₃)', 'Cầu muối', 'Ống thạch chứa KNO₃. Ion đi ra hai đầu để bù điện tích, giữ cho hai dung dịch trung hòa.', 'KNO₃ trong thạch', 'Electron không bao giờ đi qua cầu muối hay bơi trong dung dịch.'),
    nion: P('NO₃⁻ → anode', 'Ion NO₃⁻', 'Anion đi về phía anode, nơi đang dư điện dương do Zn²⁺ mới sinh ra.', 'ANion → ANode', 'Anion về anode, cation về cathode, trong cả pin lẫn điện phân.'),
    kion: P('K⁺ → cathode', 'Ion K⁺', 'Cation đi về phía cathode để thay chỗ điện dương của Cu²⁺ đã bị khử.', 'CATion → CAThode', 'K⁺ không bị khử ở cathode: Cu²⁺ dễ nhận electron hơn nhiều.'),
    electron: P('Electron flow (Zn → Cu)', 'Dòng electron', 'Electron đi trong dây dẫn từ cực âm (Zn) sang cực dương (Cu), qua bóng đèn.', '2 mol e⁻ cho mỗi mol Zn', 'Chiều dòng điện QUY ƯỚC ngược với chiều electron: từ Cu sang Zn ở mạch ngoài.'),
    wire: P('External wire', 'Dây dẫn ngoài', 'Nối hai điện cực qua công tắc và bóng đèn.', 'Chỉ có electron', 'Mạch ngoài dẫn bằng electron, mạch trong dẫn bằng ion.'),
    lamp: P('Lamp (load)', 'Bóng đèn', 'Biến điện năng thành ánh sáng. Sáng khi mạch kín và còn cầu muối.', 'ΔG° = −nFE° ≈ −212 kJ/mol', 'Pin tự diễn biến: ΔG < 0 và E > 0. Điện phân thì ngược lại.'),
    switch: P('Switch', 'Công tắc', 'Đóng hoặc ngắt mạch đèn.', 'Nối tiếp với đèn', 'Ngắt công tắc không làm mất suất điện động.'),
    voltmeter: P('Voltmeter', 'Vôn kế', 'Đo hiệu điện thế giữa hai điện cực. Mắc song song và có điện trở rất lớn nên gần như không có dòng đi qua.', 'E = 1,10 − 0,0296 · log([Zn²⁺]/[Cu²⁺])', 'Chất RẮN không có trong Q: lá kim loại to hơn không làm tăng điện áp.')
  },
  note: 'Mô hình ở 25 °C, 100 mL mỗi cốc, bỏ qua điện trở trong nên vôn kế luôn chỉ đúng suất điện động theo Nernst (dùng nồng độ thay hoạt độ). Tốc độ, cỡ và số ion, độ mòn của lá kẽm và lớp đồng bám đều được phóng đại để dễ nhìn.'
};
