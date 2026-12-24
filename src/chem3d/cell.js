// Hóa 3D · 2 — Pin Galvani lắp được (Mg, Zn, Fe, Pb, Cu, Ag) và so sánh với điện phân. Cốc 100 mL.
// Số liệu ở ../data/chem/electrochem.js, mọi phép tính ở ./lib/electro.js; tệp này chỉ dựng hình và giao diện.
import { THREE, V, clamp, mix, smooth, seeded, curve, morph } from '../bio3d/engine.js';
import { chemKit, P, vn } from './kit.js';
import { METALS } from '../data/chem/electrochem.js';
import { cellState, conc } from './lib/electro.js';
const PX = 3, R = 1.7, H = 3.4, LV = 2.55, CUT = 0.72, ION = { a: '#4F6078', c: '#1D4ED8', k: '#A855F7', no: '#15803D' }, EC = '#FACC15';
const sv = (x) => `${x > 0 ? '+' : ''}${vn(x)} V`;

async function build(kit, s, { dark }) {
  const c = chemKit(kit, dark), root = kit.root, G = (parent = root) => { const g = new THREE.Group(); parent.add(g); return g; }, rnd = seeded(41);
  const first = cellState(s), elec = first.mode === 'electrolytic', sides = ['left', 'right'], metal = (side) => s[side], info = (side) => METALS[s[side]], role = (side) => (first.anode === side ? 'anode' : 'cathode');
  describe(s);
  const wood = kit.mat(dark ? '#6A5B4A' : '#D9C4A3', { roughness: 0.75, clearcoat: 0 }), dk = kit.mat('#3B4552', { roughness: 0.5 }), brass = kit.mat('#C9A24B', { metalness: 0.6, roughness: 0.35 });
  const box = (w, h, d, x, y, z, m, part = null, parent = root) => { const b = kit.add(part, new THREE.BoxGeometry(w, h, d), m, parent); b.position.set(x, y, z); return b; };
  // ---- Bàn, giá đỡ đèn và vôn kế
  box(10.2, 0.22, 4.5, 0, -0.17, 0, wood); box(4.6, 0.14, 2.2, 0, 4.86, -1, wood); for (const x of [-2.1, 2.1]) box(0.16, 4.9, 0.16, x, 2.35, -1.98, wood);
  // ---- Cốc và dung dịch, bản cắt mở và bản nguyên
  const glass = kit.mat(dark ? '#BFD6E6' : '#9DBFD3', { transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.12, clearcoat: 1 }), rimM = kit.mat(dark ? '#CFE3F0' : '#6F97AE', { transparent: true, opacity: 0.75, roughness: 0.2 });
  const disc = (r, h, cut) => { const n = 72, a0 = cut ? Math.asin(-CUT / r) : 0, a1 = cut ? Math.PI - a0 : Math.PI * 2, pts = Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }); if (!cut) pts.pop(); return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2); };
  const wall = (cut) => { const f = cut ? Math.acos(CUT / R) : 0; return new THREE.LatheGeometry([[R - 0.07, 0.06], [R - 0.07, H - 0.05], [R + 0.05, H], [R + 0.07, H - 0.06], [R, H - 0.14], [R, 0.06]].map((p) => new THREE.Vector2(...p)), 72, f, Math.PI * 2 - 2 * f); };
  const cups = [true, false].map((cut) => { const g = G(); for (const sx of [-1, 1]) { const b = new THREE.Group(); b.position.x = sx * (PX - 0.4); g.add(b); const w = kit.add(null, wall(cut), glass, b), fl = kit.add(null, disc(R, 0.06, cut), rimM, b); fl.position.y = -0.05; w.renderOrder = 3; const f = cut ? Math.acos(CUT / R) : 0, rim = kit.add(null, new THREE.TorusGeometry(R + 0.02, 0.045, 10, 80, Math.PI * 2 - 2 * f).rotateX(Math.PI / 2).rotateY(-(Math.PI / 2 - f)), rimM, b); rim.position.y = H - 0.03; } return g; });
  const lm = sides.map((side) => kit.mat(info(side).sol, { transparent: true, opacity: info(side).tint ? 0.45 * info(side).tint : 0.22, depthWrite: false, side: THREE.FrontSide, roughness: 0.15 }));
  cups.forEach((g, i) => g.children.forEach((b, k) => { const m = kit.add(role(sides[k]) === 'anode' ? 'asol' : 'csol', disc(R - 0.08, LV, !i), lm[k], b); m.position.y = 0.02; m.renderOrder = 2; }));
  // ---- Hai lá kim loại: phần ngâm của anode mòn dần, của cathode dày thêm
  const TH = 0.26, W = 0.95, y0 = 0.45, y1 = 4.15, wet = (y) => 1 - smooth(LV - 0.25, LV + 0.05, y), bump = (x, y) => 0.5 + 0.22 * Math.sin(x * 17 + Math.sin(y * 9) * 2) + 0.2 * Math.sin(y * 13 + Math.cos(x * 11) * 2.2) + 0.1 * Math.sin(x * 31 - y * 27);
  const plate = () => new THREE.BoxGeometry(W, y1 - y0, TH, 26, 90, 3).translate(0, (y0 + y1) / 2, 0);
  const erode = () => morph(plate(), (x, y, z) => { const k = wet(y), b = bump(x, y); return [-x * k * (0.12 + 0.3 * bump(y, 1)), 0.22 * (1 - smooth(y0, y0 + 0.5, y)) * (0.7 + 0.3 * Math.sin(x * 9)), -z * k * (0.42 + 0.5 * b)]; });
  const grow = () => morph(plate(), (x, y, z) => { const k = wet(y), b = bump(x + 2, y); return [Math.sign(x) * smooth(W * 0.42, W * 0.5, Math.abs(x)) * k * (0.05 + 0.12 * b), -0.08 * k * (1 - smooth(y0, y0 + 0.1, y)), (z / (TH / 2)) * k * (0.05 + 0.17 * b)]; });
  const plates = sides.map((side, i) => { const g = role(side) === 'anode' ? erode() : first.water ? plate() : grow(), m = kit.add(role(side), g, kit.mat(info(side).color, { metalness: 0.4, roughness: 0.52, side: THREE.FrontSide })); m.position.x = (i ? 1 : -1) * PX; if (g.morphAttributes.position) m.updateMorphTargets(); m.frustumCulled = false; return m; });
  for (const sx of [-1, 1]) {
    const side = sx < 0 ? 'left' : 'right', rod = kit.add(null, new THREE.CylinderGeometry(0.07, 0.07, 3.7, 14).rotateZ(Math.PI / 2), wood); rod.position.set(sx * (PX - 0.4), H + 0.09, -0.21); box(0.34, 0.3, 0.44, sx * PX, y1, 0, dk);
    c.text(`${metal(side)} (${first.sign[side]}) ${role(side)}`, 0.4, { color: dark ? '#E4E1DA' : '#1B2430', pill: role(side) === 'anode' ? '#D9480F' : '#2563EB', lift: 0.3 }).position.set(sx * PX, 3.62, 0.15);
  }
  // ---- Cầu muối
  const bg = G(), bp = [[-1.55, 1.25, 0.2], [-1.55, 2.6, 0.2], [-1.55, 3.5, 0.2], [-1.2, 4.05, 0.2], [-0.5, 4.27, 0.2], [0.5, 4.27, 0.2], [1.2, 4.05, 0.2], [1.55, 3.5, 0.2], [1.55, 2.6, 0.2], [1.55, 1.25, 0.2]], bc = curve(bp), gel = kit.mat(dark ? '#A9C7A4' : '#CFE3C4', { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.FrontSide, roughness: 0.3 }), tube = kit.tube('bridge', bc, 0.27, gel, { seg: 90, sides: 22, parent: bg }); tube.renderOrder = 4;
  for (const sx of [-1, 1]) { const pl = kit.add('bridge', new THREE.CylinderGeometry(0.275, 0.25, 0.2, 22), kit.mat('#F3EEE2', { roughness: 0.9 }), bg); pl.position.set(sx * 1.55, 1.2, 0.2); }
  // ---- Dây dẫn, tải hoặc nguồn, công tắc
  const wm = kit.mat(dark ? '#8492A6' : '#475569', { roughness: 0.6 }), z = 0.1, A1 = [[-PX, y1 + 0.12, 0], [-PX, 4.7, 0.03], [-2.75, 5.05, z], [-2.2, 5.06, z], [-1.6, 5.02, z], [-1.02, 5.03, z]], A2 = [[-0.58, 5.03, z], [0, 5.02, z], [0.5, 5.05, z]], A3 = [[1.5, 5.05, z], [1.9, 5.03, z], [2.3, 5.06, z], [2.75, 5.05, z], [PX, 4.7, 0.03], [PX, y1 + 0.12, 0]];
  for (const pts of [A1, A2, A3]) kit.tube('wire', pts, 0.05, wm, { seg: 40, sides: 10 }); const path = curve([...A1, [-0.8, 5.3, z], ...A2, [1, 5.12, z], ...A3]);
  let glow = null, halo = null;
  if (elec) { // điện phân: thay bóng đèn bằng nguồn một chiều, cực + nối vào anode
    box(0.9, 0.55, 0.45, -0.8, 5.25, z, kit.mat('#2F3B52', { roughness: 0.5 }), 'lamp');
    const plus = first.anode === 'left' ? -1 : 1; c.text('+', 0.34, { color: '#FFFFFF', pill: '#DC2626', lift: 0.3 }).position.set(-0.8 + plus * 0.3, 5.3, z + 0.3); c.text('−', 0.34, { color: '#FFFFFF', pill: '#2563EB', lift: 0.3 }).position.set(-0.8 - plus * 0.3, 5.3, z + 0.3);
  } else {
    kit.add('lamp', new THREE.CylinderGeometry(0.24, 0.28, 0.22, 24), dk.clone()).position.set(-0.8, 5.04, z);
    const bulbM = kit.mat('#FFF3C4', { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.FrontSide, roughness: 0.1 }), bulb = kit.add('lamp', new THREE.SphereGeometry(0.33, 28, 20), bulbM); bulb.position.set(-0.8, 5.44, z);
    glow = kit.add(null, new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: '#FFC928', toneMapped: false })); glow.position.copy(bulb.position); halo = kit.add(null, new THREE.SphereGeometry(0.52, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.25, depthWrite: false })); halo.position.copy(bulb.position);
  }
  for (const x of [0.5, 1.5]) box(0.16, 0.2, 0.26, x, 5.02, z, brass, 'switch'); const blade = G(); blade.position.set(0.5, 5.12, z); kit.add('switch', new THREE.BoxGeometry(1.08, 0.06, 0.14).translate(0.52, 0, 0), brass, blade); const knob = kit.add('switch', new THREE.SphereGeometry(0.1, 16, 12), dk.clone(), blade); knob.position.set(1.08, 0.06, 0);
  // ---- Vôn kế: mắc song song, số đo vẽ lên màn hình
  box(2.5, 1.75, 0.6, 0, 5.8, -1.45, kit.mat('#F2B632', { roughness: 0.55 }), 'voltmeter'); box(2.3, 1.55, 0.06, 0, 5.8, -1.14, dk.clone(), 'voltmeter');
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176; const g2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const scr = kit.add(null, new THREE.PlaneGeometry(2.06, 0.71), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 6.12, -1.1); let shownV = '';
  const screen = (t) => { if (t === shownV) return; shownV = t; g2.fillStyle = '#CFE0C3'; g2.fillRect(0, 0, 512, 176); g2.fillStyle = '#14210F'; g2.font = "800 124px 'JetBrains Mono', ui-monospace, monospace"; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(t, 256, 94); tex.needsUpdate = true; };
  for (const [sx, col] of [[-1, '#1F2937'], [1, '#DC2626']]) { const m = kit.mat(col, { roughness: 0.6 }), j = kit.add('voltmeter', new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16).rotateZ(Math.PI / 2), m); j.position.set(sx * 1.3, 5.75, -1.3); kit.tube('voltmeter', [[sx * PX, y1 + 0.1, -0.1], [sx * (PX + 0.12), 4.8, -0.35], [sx * 2.75, 5.55, -0.9], [sx * 2.1, 5.85, -1.25], [sx * 1.35, 5.75, -1.3]], 0.035, m, { seg: 50, sides: 8 }); }
  // ---- Electron phát sáng trên dây
  const NE = 22, core = kit.dots('electron', NE, 0.085, EC), aura = kit.instanced(null, new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFC21A', transparent: true, opacity: 0.32, depthWrite: false }), NE); core.mesh.material.emissiveIntensity = 0.9; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(), pt = new THREE.Vector3();
  // ---- Ion: quả cầu có ghi công thức
  const ionM = {}, ionG = new THREE.SphereGeometry(0.19, 24, 16), ion = (kind, label, part) => { const m = kit.add(part, ionG, ionM[kind + part] || (ionM[kind + part] = kit.mat(ION[kind], { roughness: 0.45, side: THREE.FrontSide }))); c.text(label, 0.19, { lift: 0.2, parent: m }); return m; };
  const spot = (sx, used) => { for (let t = 0; t < 4000; t++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 1.32, p = new THREE.Vector3(sx * (PX - 0.4) + Math.cos(a) * r, mix(0.3, LV - 0.28, rnd()), Math.sin(a) * r), dx = Math.abs(p.x - sx * PX); if (p.z > CUT - 0.26 || (dx < 0.72 && Math.abs(p.z) < 0.5) || (dx < 0.6 && p.z < 0) || Math.hypot(p.x - sx * 1.55, p.z - 0.2) < 0.5 || used.some((u) => u.distanceTo(p) < (t < 2500 ? 0.44 : 0.36))) continue; used.push(p); return p; } const p = new THREE.Vector3(sx * (PX - 0.4), 0.3, -1); used.push(p); return p; };
  const A = info(first.anode), C = info(first.cathode), ax = first.anode === 'left' ? -1 : 1, cx = -ax, UA = [], UC = [];
  const poolA = Array.from({ length: 9 }, () => [ion('a', A.ion, 'asol'), spot(ax, UA)]), poolC = Array.from({ length: 9 }, () => [ion('c', C.ion, 'csol'), spot(cx, UC)]);
  for (let i = 0; i < 4; i++) { ion('no', 'NO₃⁻', 'asol').position.copy(spot(ax, UA)); ion('no', 'NO₃⁻', 'csol').position.copy(spot(cx, UC)); }
  // cation rời mặt anode, tới mặt cathode (mặt trước, ngay chỗ cắt mở); khi nước bị khử thì bọt H₂ nổi lên
  const NF = 5, face = (sx, i) => new THREE.Vector3(sx * PX + (((i * 0.618) % 1) - 0.5) * 0.7, 0.75 + ((i * 0.382) % 1) * 1.55, 0.18), out = (sx, i) => new THREE.Vector3(sx * PX + (i % 2 ? 0.75 : -0.62), 0.5 + ((i * 0.55) % 1) * 1.6, 0.45);
  const offA = Array.from({ length: NF }, (_, i) => [ion('a', A.ion, 'anode'), face(ax, i), out(ax, i)]);
  const onC = Array.from({ length: NF }, (_, i) => [ion('c', first.water ? 'H₂' : C.ion, 'cathode'), first.water ? face(cx, i) : out(cx, i), first.water ? face(cx, i).setY(LV + 0.1) : face(cx, i)]);
  const NB = 5, bk = Array.from({ length: NB }, () => ion('k', 'K⁺', 'kion')), bn = Array.from({ length: NB }, () => ion('no', 'NO₃⁻', 'nion')); [...bk, ...bn].forEach((m) => bg.add(m));
  const fade = (u) => clamp(Math.min(u, 1 - u) / 0.12), put = (m, k) => { m.visible = k > 0.02; m.scale.setScalar(Math.max(k, 0.001)); }, along = (u, m, dy) => { bc.getPointAt(clamp(u), pt); if (u > 1 || u < 0) pt.y -= (u > 1 ? u - 1 : -u) * 6; m.position.copy(pt); const top = pt.y > 3.4 ? 1 : 0; m.position.x += (1 - top) * dy * 0.6; m.position.y += top * dy * 0.6; m.position.z += Math.abs(dy) * 0.2; };
  const views = { all: { eye: [0.16, 0.2, 1], at: [0, 3.35, 0], r: 3.75, rx: 5.9 }, anode: { eye: [ax * 0.2, 0.14, 1], at: [ax * 2.7, 1.6, 0], r: 1.75, rx: 2.5 }, cathode: { eye: [cx * 0.2, 0.14, 1], at: [cx * 2.7, 1.6, 0], r: 1.75, rx: 2.5 }, bridge: { eye: [0, 0.16, 1], at: [0, 2.9, 0], r: 2, rx: 2.9 } };
  return {
    cam: (st) => views[st.focus],
    update(st, dt) {
      if (dt && st.p >= 1 && cellState({ ...st, p: 0 }).run) st.p = 0;
      let m = cellState(st); if (dt && m.run) { st.p = clamp(st.p + dt / 45); st.clock += dt; m = cellState(st); }
      const t = st.clock; plates.forEach((k) => { if (k.morphTargetInfluences) k.morphTargetInfluences[0] = st.p; }); screen(`${vn(m.read)} V`);
      cups[0].visible = st.cut; cups[1].visible = !st.cut; bg.visible = st.br; blade.rotation.z = st.on ? 0 : 0.75;
      sides.forEach((side, i) => { if (info(side).tint) lm[i].opacity = mix(0.18, 0.5, clamp(Math.sqrt(m.conc[side] / 1.2))) * info(side).tint; }); if (glow) glow.visible = halo.visible = m.run;
      // electron trong dây luôn đi từ anode sang cathode; đường dây được vẽ từ trái sang phải
      for (let i = 0; i < NE; i++) { const u = (i / NE + t * 0.06) % 1; path.getPointAt(m.anode === 'left' ? u : 1 - u, pt); core.set(i, pt.x, pt.y, pt.z, 1); aura.setMatrixAt(i, M4.compose(pt, q, one.setScalar(m.run ? 1 : 0.001))); } aura.instanceMatrix.needsUpdate = true;
      const many = (pool, v) => pool.forEach(([o, p], i) => { o.position.copy(p); put(o, clamp(Math.sqrt(v / 2) * pool.length - i)); }); many(poolA, m.conc[m.anode]); many(poolC, m.conc[m.cathode]);
      const flow = (list) => list.forEach(([o, a, b], i) => { const u = (t * 0.22 + i / NF) % 1; o.position.lerpVectors(a, b, smooth(0, 1, u)); o.position.z += Math.sin(u * Math.PI) * 0.12; put(o, m.run ? fade(u) : 0); }); flow(offA); flow(onC);
      // anion về anode, cation về cathode
      const right = m.cathode === 'right';
      for (let i = 0; i < NB; i++) { const u = (t * 0.07 + i / NB) % 1, k = mix(0.3, 1.07, u), n = mix(0.7, -0.07, u); along(right ? k : 1 - k, bk[i], 0.12); put(bk[i], m.run ? fade(u) * 0.85 : 0); along(right ? n : 1 - n, bn[i], -0.12); put(bn[i], m.run ? fade(u) * 0.85 : 0); }
      if (!m.run) return false;
    },
    anchors: { anode: [ax * (PX + 0.3), 1.5, 0.12], cathode: [cx * (PX + 0.3), 1.5, 0.12], asol: [ax * (PX + 0.9), 0.6, 0.4], csol: [cx * (PX + 0.9), 0.6, 0.4], bridge: (st) => (st.br ? [0.4, 4.35, 0.3] : null), electron: [-2.4, 5.1, 0.1], wire: [2.35, 5.06, 0.1], lamp: [-0.8, 5.65, 0.2], switch: [1, 5.2, 0.2], voltmeter: [0.8, 6.55, -1.1], kion: (st) => (st.br ? [cx * 1.55, 3, 0.4] : null), nion: (st) => (st.br ? [ax * 1.55, 3, 0.4] : null) }
  };
}

const M = (x) => `${x < 0.1 ? vn(x, 3) : vn(x)} M`, grams = (x) => `${x > 0.00005 ? '+' : x < -0.00005 ? '−' : ''}${vn(Math.abs(x))} g`;
// Chữ trạng thái: [tiêu đề vi, en, giải thích vi, en, bẫy vi, en]
function mode(s, m) {
  if (!s.br) return ['Đã rút cầu muối: I = 0', 'No salt bridge: I = 0', 'Hai cốc tích điện trái dấu (cốc anode thừa dương, cốc cathode thừa âm). Điện tích dồn lại chặn dòng electron gần như tức thì.', 'Charge builds up in both half-cells and stops the electron flow almost at once.', 'Cầu muối KHÔNG dẫn electron. Nó cho ion đi qua để hai dung dịch trung hòa điện.', 'The salt bridge carries ions, never electrons; it keeps both solutions neutral.'];
  if (!s.on) return ['Mạch hở: I = 0', 'Open circuit: I = 0', 'Không có dòng điện nên phản ứng dừng; vôn kế vẫn chỉ hiệu điện thế giữa hai điện cực.', 'No current flows, yet the voltmeter still reads the potential difference.', 'Mạch hở thì I = 0 chứ không phải E = 0.', 'Open circuit means I = 0, not E = 0.'];
  if (m.mode === 'electrolytic') return ['Điện phân: nguồn ngoài ép phản ứng chạy ngược', 'Electrolytic: an external supply drives the reverse reaction', `Anode (+): ${m.anodeHalf}. Cathode (−): ${m.cathodeHalf}. Nguồn phải cấp điện áp lớn hơn ${vn(m.E)} V (chưa tính quá thế).${m.water ? ' Mg²⁺ không bị khử trong nước: H₂O bị khử, thoát H₂.' : ''}`, `Anode (+) oxidation, cathode (−) reduction. The supply must exceed ${vn(m.E)} V (overpotential ignored).${m.water ? ' Mg²⁺ is not reduced in water: H₂ forms instead.' : ''}`, 'Anode LUÔN là nơi oxi hóa ("An Ox, Red Cat"). Chỉ DẤU đổi: pin anode âm, điện phân anode dương.', 'Oxidation is ALWAYS at the anode. Only the sign flips: negative in a galvanic cell, positive in electrolysis.'];
  if (s.p >= 1) return ['Phản ứng gần như dừng', 'Nearly exhausted', 'Ion ở cathode gần cạn (hoặc hai nồng độ đã cân bằng) nên mô phỏng dừng.', 'The cathode cation is almost used up (or the concentrations have equalised).', 'Pin chết khi đạt CÂN BẰNG: E = 0 và Q = K. E° thì không đổi.', 'A dead cell is at equilibrium: E = 0, Q = K, while E° is unchanged.'];
  if (m.E === 0) return ['Hai nửa pin giống nhau: E = 0', 'Identical half-cells: E = 0', 'Cùng kim loại, cùng nồng độ nên không có hiệu thế. Đổi một nồng độ để tạo pin nồng độ.', 'Same metal and concentration: no potential difference. Change one concentration to get a concentration cell.', 'Pin nồng độ có E° = 0 nhưng E ≠ 0.', 'A concentration cell has E° = 0 but E ≠ 0.'];
  return ['Pin đang phóng điện', 'Galvanic cell discharging', `Anode (−): ${m.anodeHalf}. Cathode (+): ${m.cathodeHalf}. Electron đi trong dây từ anode sang cathode.`, 'The anode (−) is oxidised, the cathode (+) is reduced; electrons flow anode → cathode through the wire.', 'E°(pin) = E°(cathode) − E°(anode). KHÔNG nhân E° với hệ số cân bằng.', 'E°cell = E°cathode − E°anode. Never multiply E° by a stoichiometric coefficient.'];
}

const PARTS = {};
// Tên và lời giải thích đổi theo cặp kim loại đang lắp
function describe(s) {
  const m = cellState(s), A = METALS[m.anodeMetal], C = METALS[m.cathodeMetal], el = m.mode === 'electrolytic';
  Object.assign(PARTS, {
    anode: P(`${m.anodeMetal} anode (${el ? '+' : '−'})`, `Anode ${A.vi}`, `Nơi xảy ra sự OXI HÓA: ${m.anodeHalf}. Lá kim loại mòn dần.`, `E°(${A.ion}/${m.anodeMetal}) = ${sv(A.E)}`, 'Anode luôn là nơi oxi hóa; âm trong pin, dương trong điện phân.', `Oxidation site: ${m.anodeHalf}. The metal wears away.`, 'Anode = oxidation; negative in a galvanic cell, positive in electrolysis.'),
    cathode: P(`${m.cathodeMetal} cathode (${el ? '−' : '+'})`, `Cathode ${C.vi}`, `Nơi xảy ra sự KHỬ: ${m.cathodeHalf}.${m.water ? ' Không có Mg bám vào.' : ''}`, `E°(${C.ion}/${m.cathodeMetal}) = ${sv(C.E)}`, m.water ? 'Điện phân dung dịch muối của kim loại hoạt động mạnh (K, Na, Ca, Mg, Al) thu được H₂, không thu được kim loại.' : 'Cathode là nơi khử; khối lượng tăng khi kim loại bám vào.', `Reduction site: ${m.cathodeHalf}.`, m.water ? 'Electrolysing aqueous salts of very reactive metals gives H₂, not the metal.' : 'Cathode = reduction; it gains mass when metal plates out.'),
    asol: P(`${A.salt} solution`, `Dung dịch ${A.salt}`, `[${A.ion}] tăng dần vì kim loại anode tan ra.`, '100 mL', 'Dung dịch luôn trung hòa điện nhờ cầu muối.', `[${A.ion}] rises as the anode dissolves.`, 'The salt bridge keeps the solution neutral.'),
    csol: P(`${C.salt} solution`, `Dung dịch ${C.salt}`, m.water ? 'Nước bị khử, dung dịch quanh cathode có tính bazơ.' : `[${C.ion}] giảm dần vì ion bị khử.`, '100 mL', 'Cu²⁺ xanh lam, Fe²⁺ lục nhạt; Zn²⁺, Ag⁺, Pb²⁺, Mg²⁺ không màu.', m.water ? 'Water is reduced; the solution turns basic near the cathode.' : `[${C.ion}] falls as ions are reduced.`, 'Cu²⁺ is blue, Fe²⁺ pale green; Zn²⁺, Ag⁺, Pb²⁺, Mg²⁺ are colourless.'),
    bridge: P('Salt bridge (KNO₃)', 'Cầu muối', 'Ống thạch chứa KNO₃. Ion đi ra hai đầu để bù điện tích.', 'KNO₃ trong thạch', 'Electron không đi qua cầu muối. Với Ag⁺ và Pb²⁺ không được dùng KCl vì tạo kết tủa.', 'An agar tube of KNO₃; its ions balance the charge in each beaker.', 'Electrons never cross the bridge. Do not use KCl with Ag⁺ or Pb²⁺: they precipitate.'),
    nion: P('NO₃⁻ → anode', 'Ion NO₃⁻', 'Anion đi về phía anode.', 'ANion → ANode', 'Anion về anode, cation về cathode, trong cả pin lẫn điện phân.', 'Anions move towards the anode.', 'Anions → anode, cations → cathode, in both cell types.'),
    kion: P('K⁺ → cathode', 'Ion K⁺', 'Cation đi về phía cathode.', 'CATion → CAThode', 'K⁺ không bị khử trong nước.', 'Cations move towards the cathode.', 'K⁺ is not reduced in water.'),
    electron: P('Electron flow (anode → cathode)', 'Dòng electron', `Electron đi trong dây dẫn từ anode (${m.anodeMetal}) sang cathode (${m.cathodeMetal})${el ? ', do nguồn ngoài bơm' : ''}.`, 'Anode → cathode', 'Chiều dòng điện quy ước NGƯỢC chiều electron.', `Electrons travel through the wire from the ${m.anodeMetal} anode to the ${m.cathodeMetal} cathode.`, 'Conventional current runs opposite to electron flow.'),
    wire: P('External wire', 'Dây dẫn ngoài', 'Nối hai điện cực qua công tắc và tải hoặc nguồn.', 'Chỉ có electron', 'Mạch ngoài dẫn bằng electron, mạch trong dẫn bằng ion.', 'Connects the electrodes through the switch and the load or supply.', 'Electrons outside, ions inside.'),
    lamp: el
      ? P('DC power supply', 'Nguồn một chiều', 'Cực dương của nguồn hút electron khỏi anode, cực âm đẩy electron vào cathode.', `U > ${vn(m.E)} V`, 'Điện phân KHÔNG tự diễn biến: ΔG > 0, cần điện năng.', 'The supply pulls electrons from the anode and pushes them into the cathode.', 'Electrolysis is non-spontaneous: ΔG > 0.')
      : P('Lamp (load)', 'Bóng đèn', 'Biến điện năng thành ánh sáng khi mạch kín và còn cầu muối.', 'ΔG° = −nFE°', 'Pin tự diễn biến: ΔG < 0 và E > 0.', 'Turns electrical energy into light while the circuit is closed.', 'A galvanic cell is spontaneous: ΔG < 0, E > 0.'),
    switch: P('Switch', 'Công tắc', 'Đóng hoặc ngắt mạch.', 'Nối tiếp', 'Ngắt công tắc không làm mất suất điện động.', 'Opens or closes the circuit.', 'Opening the switch does not remove the EMF.'),
    voltmeter: P('Voltmeter', 'Vôn kế', 'Đo hiệu điện thế giữa hai điện cực, mắc song song.', 'E(nửa pin) = E° + (0,059/n)·log[Mⁿ⁺]', 'Chất RẮN không có trong biểu thức Nernst: lá kim loại to hơn không làm tăng điện áp.', 'Measures the potential difference between the electrodes, in parallel.', 'Solids do not appear in the Nernst expression: a bigger electrode gives no extra voltage.')
  });
}
const DEFAULTS = { left: 'Zn', right: 'Cu', cl: 0, cr: 0, mode: 'galvanic', p: 0, clock: 0, on: true, br: true, cut: true, focus: 'all' };
describe(DEFAULTS);

const table = (s) => {
  const m = cellState(s), A = METALS[m.anodeMetal], C = METALS[m.cathodeMetal];
  return `<table class="h3-table"><tr><th>Nửa pin · Half-cell</th><th>E° (V)</th><th></th></tr>${Object.entries(METALS).map(([k, x]) => { const role = s.left === s.right && k === s.left ? 'anode | cathode' : k === m.anodeMetal ? 'anode' : k === m.cathodeMetal ? 'cathode' : ''; return `<tr${role ? ' data-on' : ''}><td>${x.ion} + ${x.n}e⁻ ⇌ ${k}</td><td>${sv(x.E)}</td><td>${role}</td></tr>`; }).join('')}</table><div class="h3-count"><span>E°cell = E°cathode − E°anode = (${sv(C.E)}) − (${sv(A.E)}) = ${vn(C.E - A.E)} V</span></div>`;
};
const compare = (s) => `<table class="h3-table"><tr><th></th><th${s.mode === 'galvanic' ? ' style="color:var(--accent)"' : ''}>Galvanic · Pin</th><th${s.mode === 'electrolytic' ? ' style="color:var(--accent)"' : ''}>Electrolytic · Điện phân</th></tr>${[['Anode', '− (oxidation)', '+ (oxidation)'], ['Cathode', '+ (reduction)', '− (reduction)'], ['Electron (dây)', 'anode → cathode', 'anode → cathode'], ['ΔG / tự diễn biến', '< 0 · có', '> 0 · không'], ['Năng lượng', 'hóa → điện', 'điện → hóa']].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table><div class="h3-count"><span>An Ox · Red Cat</span></div>`;

// Sơ đồ 2D dự phòng khi không dựng được 3D
function flatCell(s) {
  const m = cellState(s), cup = (side, x) => `<path d="M${x} 70V170H${x + 110}V70" fill="none" stroke="currentColor" stroke-width="3"/><rect x="${x + 3}" y="100" width="104" height="67" fill="${METALS[s[side]].sol}" fill-opacity=".35"/><rect x="${x + 44}" y="50" width="22" height="100" fill="${METALS[s[side]].color}" stroke="#1F2937"/><text x="${x + 55}" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${s[side]} (${m.sign[side]}) ${m.anode === side ? 'anode' : 'cathode'}</text>`;
  return `<svg viewBox="0 0 340 200" role="img" aria-label="Sơ đồ pin ${s.left} và ${s.right}">${cup('left', 20)}${cup('right', 210)}<path d="M75 50V24H265V50" fill="none" stroke="currentColor" stroke-width="2"/>${s.br ? '<path d="M115 130V84H225V130" fill="none" stroke="#8FBF8A" stroke-width="12" stroke-opacity=".8"/>' : ''}<text x="170" y="18" text-anchor="middle" font-size="12" fill="currentColor">${m.anode === 'left' ? 'e⁻ →' : '← e⁻'} · ${vn(m.read)} V</text></svg>`;
}

const view = 'cell', metals = Object.keys(METALS).map((k) => [k, k]);
const conLabel = (side) => (s) => ({ vi: `[${METALS[s[side]].ion}] ${side === 'left' ? 'trái' : 'phải'}`, en: `${side} cell` });
export default {
  id: 'cell', code: 'Chem 3D.2', title: 'Pin Galvani & Điện phân 3D', en: 'Galvanic vs Electrolytic Cell', source: [], tail: '', band: true, fallback: flatCell, defaults: DEFAULTS,
  views: [{ id: view, vi: 'Pin', en: 'Cell', build, part: 'anode', play: ['▶ Chạy', '❚❚ Dừng'], parts: ['anode', 'cathode', 'asol', 'csol', 'bridge', 'nion', 'kion', 'electron', 'wire', 'lamp', 'switch', 'voltmeter'], labels: (s) => ({ all: ['voltmeter', 'anode', 'cathode', 'bridge', 'electron', 'asol', 'csol', 'lamp', 'switch'], anode: ['anode', 'asol', 'nion'], cathode: ['cathode', 'csol', 'kion'], bridge: ['bridge', 'nion', 'kion'] })[s.focus] }],
  controls: [
    { view, type: 'seg', id: 'mode', vi: 'Chế độ', en: 'Mode', rebuild: true, reset: { p: 0 }, options: [['galvanic', 'Pin Galvani', 'Anode − / Cathode +'], ['electrolytic', 'Điện phân', 'Anode + / Cathode −']] },
    { view, type: 'seg', id: 'left', vi: 'Nửa pin trái', en: 'Left', rebuild: true, reset: { p: 0 }, options: metals },
    { view, type: 'seg', id: 'right', vi: 'Nửa pin phải', en: 'Right', rebuild: true, reset: { p: 0 }, options: metals },
    { view, type: 'range', id: 'p', vi: 'Mức phản ứng', en: 'Extent', min: 0, max: 1, step: 0.005, stops: true, fmt: (v) => `${Math.round(v * 100)}%` },
    { view, type: 'range', id: 'cl', label: conLabel('left'), min: -30, max: 3, step: 1, reset: { p: 0 }, fmt: (v) => M(conc(v)) },
    { view, type: 'range', id: 'cr', label: conLabel('right'), min: -30, max: 3, step: 1, reset: { p: 0 }, fmt: (v) => M(conc(v)) },
    { view, type: 'seg', id: 'focus', vi: 'Góc nhìn', en: 'Camera', recam: true, options: [['all', 'Toàn cảnh', 'Overview'], ['anode', 'Anode', 'Oxidation'], ['cathode', 'Cathode', 'Reduction'], ['bridge', 'Cầu muối', 'Salt bridge']] },
    { view, type: 'toggle', id: 'on', vi: 'Đóng công tắc', en: 'Switch' }, { view, type: 'toggle', id: 'br', vi: 'Cầu muối', en: 'Salt bridge' }, { view, type: 'toggle', id: 'cut', vi: 'Cắt mở cốc', en: 'Cut-away', plain: true },
    { view, type: 'chart', id: 'etable', vi: 'Bảng thế khử chuẩn', en: 'Standard reduction potentials', draw: table },
    { view, type: 'chart', id: 'compare', vi: 'Pin so với điện phân', en: 'Galvanic vs electrolytic', draw: compare }
  ],
  legend: { cell: [[EC, 'e⁻'], [ION.a, 'Cation anode'], [ION.c, 'Cation cathode'], [ION.no, 'NO₃⁻'], [ION.k, 'K⁺']] },
  badges: { voltmeter: (s) => `${vn(cellState(s).read)} V`, asol: (s) => { const m = cellState(s); return M(m.conc[m.anode]); }, csol: (s) => { const m = cellState(s); return M(m.conc[m.cathode]); } },
  feynman: { cell: { q: ['Trong một câu: vì sao rút cầu muối thì dòng điện tắt?', 'In one sentence: why does removing the salt bridge stop the current?'], a: ['Không có ion bù điện tích, cốc anode tích dương và cốc cathode tích âm, chặn electron chạy tiếp.', 'With no ions to balance charge, the anode beaker turns positive and the cathode beaker negative, blocking further electron flow.'] } },
  anki: [
    ...Object.entries(METALS).map(([k, x]) => [`E°(${x.ion}/${k}) = ?`, `${sv(x.E)} · ${x.ion} + ${x.n}e⁻ ⇌ ${k}`, 'IMAT Chemistry Electrochemistry E0']),
    ['Anode và cathode: dấu trong pin Galvani và trong điện phân?<br><i>Signs in galvanic vs electrolytic cells?</i>', 'Galvanic: anode −, cathode +. Electrolytic: anode +, cathode −. Anode = oxidation (An Ox, Red Cat).', 'IMAT Chemistry Electrochemistry trap']
  ],
  status(v, s, lang) {
    const m = cellState(s), t = mode(s, m), en = lang === 'en';
    return { vi: t[0], en: t[1], rows: [['Anode', `${m.anodeMetal} (${m.sign[m.anode]})`], ['Cathode', `${m.cathodeMetal} (${m.sign[m.cathode]})`], ['E°cell', `${vn(METALS[m.cathodeMetal].E - METALS[m.anodeMetal].E)} V`], [m.mode === 'electrolytic' ? (en ? 'Minimum supply' : 'Nguồn tối thiểu') : 'E (Nernst)', `${vn(m.E, 3)} V`], [en ? 'Voltmeter' : 'Vôn kế', `${vn(m.read, 3)} V`], [en ? 'Current I' : 'Dòng điện I', m.I ? (en ? 'flowing' : 'có dòng') : '0'], [`[${METALS[s.left].ion}] ${en ? 'left' : 'trái'}`, M(m.conc.left)], [`[${METALS[s.right].ion}] ${en ? 'right' : 'phải'}`, M(m.conc.right)], [`Δm ${s.left} ${en ? 'left' : 'trái'}`, grams(m.mass.left)], [`Δm ${s.right} ${en ? 'right' : 'phải'}`, grams(m.mass.right)]], text: t[2], textEn: t[3], trap: t[4], trapEn: t[5] };
  },
  parts: PARTS,
  note: 'Mô hình ở 25 °C, 100 mL mỗi cốc, dung dịch nitrat, bỏ qua điện trở trong, quá thế và hoạt độ. Ở điện phân, điện áp ghi ra chỉ là giá trị tối thiểu lí thuyết. Mg thật còn khử nước chậm ngay cả trong pin. Tốc độ, cỡ và số ion, độ mòn và lớp kim loại bám đều được phóng đại để dễ nhìn.'
};
