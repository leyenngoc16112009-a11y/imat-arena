// Hóa 3D · 1 — Hình học phân tử VSEPR và lai hóa. Độ dài tính bằng Å, góc lấy theo số liệu thực nghiệm.
import { THREE, V } from '../bio3d/engine.js';
import { chemKit, EL, HUE, P, vn } from './kit.js';
const RAD = Math.PI / 180, TET = 109.47;
const dir = (az, down) => [Math.sin(down) * Math.sin(az), -Math.cos(down), Math.sin(down) * Math.cos(az)];
// Ba liên kết xòe đều quanh trục −y, góc giữa hai liên kết bất kì bằng a (độ)
const tripod = (a, turn = 0) => { const t = Math.asin(Math.sqrt((1 - Math.cos(a * RAD)) / 1.5)); return [0, 1, 2].map((i) => dir((i * 2 * Math.PI) / 3 + turn, t)); };
const mul = (d, k) => d.map((v) => v * k), add = (a, b) => a.map((v, i) => v + b[i]);
const flat = (deg) => [Math.cos(deg * RAD), 0, Math.sin(deg * RAD)];
// Ba cặp electron tự do của một nguyên tử đầu mút, xếp tứ diện quanh trục liên kết
const caps = (d) => { const u = V(d).normalize(), a = new THREE.Vector3(0.3, 0.8, 0.5).cross(u).normalize(), b = u.clone().cross(a); return [0, 1, 2].map((i) => { const t = (i * 2 * Math.PI) / 3; return u.clone().multiplyScalar(0.33).addScaledVector(a, 0.94 * Math.cos(t)).addScaledVector(b, 0.94 * Math.sin(t)).toArray(); }); };

const four = (el, len) => { const d = [[0, 1, 0], ...tripod(TET, 0.5)]; return { atoms: [['C', [0, 0, 0]], ...d.map((v) => [el, mul(v, len), el === 'Cl' ? caps(v) : []])], bonds: d.map((_, i) => [0, i + 1, 1]) }; };
const T = 1.34 / 2, S = 1.2 / 2, ring = Array.from({ length: 6 }, (_, i) => flat(i * 60));
const nh = tripod(106.7, 0.5), ow = [-1, 1].map((s) => [Math.sin(52.25 * RAD) * s, -Math.cos(52.25 * RAD), 0]), olp = [-1, 1].map((s) => [0, Math.cos(57 * RAD), Math.sin(57 * RAD) * s]);
const bf = [90, 210, 330].map(flat), HC = 121.3;
const eth = [[T, HC], [T, -HC], [-T, 180 - HC], [-T, HC - 180]].map(([x, a]) => add([x, 0, 0], mul(flat(180 - a), 1.09)));

// atoms: [nguyên tố, vị trí, hướng các cặp e tự do]; bonds: [i, j, bậc, hướng tách nét]; angles: [i, tâm, j, chữ]
export const MOLS = [
  { id: 'ch4', f: 'CH₄', vi: 'Metan', en: 'Methane', hyb: 'sp³', ...four('H', 1.09), eye: [0.5, 0.2, 1], r: 1.75, angles: [[1, 0, 3, '109,5°']], mu: 0, d: [0.35, 'H', 'C'], e: 'tứ diện (4 + 0)', shape: 'Tứ diện đều', shapeEn: 'Tetrahedral', sig: '4 σ',
    text: 'Bốn cặp electron liên kết đẩy nhau ra xa nhất có thể, tạo tứ diện đều. Một obitan 2s trộn với ba obitan 2p thành bốn obitan sp³ giống nhau.', ten: 'Four bonding pairs repel equally, so the angle is the ideal 109.5°.', trap: 'Vẽ trên giấy thì CH₄ trông như góc 90°. Trong không gian là 109,5°.' },
  { id: 'ccl4', f: 'CCl₄', vi: 'Cacbon tetraclorua', en: 'Carbon tetrachloride', hyb: 'sp³', ...four('Cl', 1.77), eye: [0.5, 0.2, 1], r: 2.6, angles: [[1, 0, 3, '109,5°']], mu: 0, d: [0.61, 'C', 'Cl'], e: 'tứ diện (4 + 0)', shape: 'Tứ diện đều', shapeEn: 'Tetrahedral', sig: '4 σ', outer: 'Mỗi Cl có 3 cặp',
    text: 'Từng liên kết C–Cl phân cực về phía Cl, nhưng bốn mũi tên xếp tứ diện đều nên cộng lại bằng 0. Phân tử không phân cực.', ten: 'Four polar bonds, zero net dipole: symmetry cancels them.', trap: 'Liên kết phân cực KHÔNG có nghĩa là phân tử phân cực. CCl₄ không phân cực; CHCl₃ thì phân cực vì mất tính đối xứng.' },
  { id: 'nh3', f: 'NH₃', vi: 'Amoniac', en: 'Ammonia', hyb: 'sp³', atoms: [['N', [0, 0, 0], [[0, 1, 0]]], ...nh.map((v) => ['H', mul(v, 1.012)])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], eye: [0.4, 0.12, 1], r: 1.75, rx: 2.75, at: [0, 0.1, 0], angles: [[1, 0, 2, '107°']], mu: 1.47, net: [[1.55, -0.75, 0], [1.55, 0.85, 0]], d: [0.84, 'H', 'N'], e: 'tứ diện (3 + 1)', shape: 'Chóp tam giác', shapeEn: 'Trigonal pyramidal', sig: '3 σ',
    text: 'N có 3 cặp liên kết và 1 cặp tự do. Cặp tự do chiếm chỗ rộng hơn nên ép góc H–N–H từ 109,5° xuống 107°.', ten: 'One lone pair squeezes the bond angle to 107°.', trap: 'Hình của các cặp electron là TỨ DIỆN, còn hình phân tử là CHÓP TAM GIÁC. Đề hay hỏi lẫn hai thứ này.' },
  { id: 'h2o', f: 'H₂O', vi: 'Nước', en: 'Water', hyb: 'sp³', atoms: [['O', [0, 0, 0], olp], ...ow.map((v) => ['H', mul(v, 0.958)])], bonds: [[0, 1, 1], [0, 2, 1]], eye: [0.55, 0.12, 1], r: 1.65, rx: 2.7, at: [0, 0.1, 0], angles: [[1, 0, 2, '104,5°']], mu: 1.85, net: [[1.5, -0.8, 0], [1.5, 0.95, 0]], d: [1.24, 'H', 'O'], e: 'tứ diện (2 + 2)', shape: 'Gấp khúc (chữ V)', shapeEn: 'Bent', sig: '2 σ',
    text: 'O có 2 cặp liên kết và 2 cặp tự do. Hai cặp tự do ép góc xuống 104,5°. Hai lưỡng cực O–H cộng lại thành một lưỡng cực lớn hướng về O.', ten: 'Two lone pairs: bent shape, 104.5°, strongly polar.', trap: 'H₂O không thẳng như CO₂: cặp tự do trên nguyên tử TRUNG TÂM mới làm gấp phân tử.' },
  { id: 'bf3', f: 'BF₃', vi: 'Bo triflorua', en: 'Boron trifluoride', hyb: 'sp²', atoms: [['B', [0, 0, 0]], ...bf.map((v) => ['F', mul(v, 1.31), caps(v)])], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], eye: [0.25, 0.85, 1], r: 2.1, angles: [[1, 0, 2, '120°']], empty: true, mu: 0, d: [1.94, 'B', 'F'], e: 'tam giác phẳng (3 + 0)', shape: 'Tam giác phẳng', shapeEn: 'Trigonal planar', sig: '3 σ', outer: 'Mỗi F có 3 cặp',
    text: 'B chỉ có 3 cặp liên kết và không có cặp tự do nên phân tử phẳng, góc 120°. Obitan 2p không lai hóa còn trống, vì vậy BF₃ nhận cặp electron: axit Lewis.', ten: 'Six electrons around B, planar, and a Lewis acid.', trap: 'BF₃ phẳng, không phân cực; NH₃ hình chóp, phân cực. Cùng công thức AX₃ nhưng khác nhau ở cặp electron tự do.' },
  { id: 'co2', f: 'CO₂', vi: 'Cacbon đioxit', en: 'Carbon dioxide', hyb: 'sp', atoms: [['C', [0, 0, 0]], ['O', [-1.16, 0, 0], [[-0.5, 0, 0.866], [-0.5, 0, -0.866]]], ['O', [1.16, 0, 0], [[0.5, 0.866, 0], [0.5, -0.866, 0]]]], bonds: [[0, 1, 2, [0, 1, 0]], [0, 2, 2, [0, 0, 1]]], eye: [0.25, 0.4, 1], r: 1.75, rx: 3, angles: [[1, 0, 2, '180°']], pi: [[0, 1, [0, 1, 0], 0], [0, 2, [0, 0, 1], 1]], mu: 0, d: [0.89, 'C', 'O'], e: 'thẳng (2 + 0)', shape: 'Thẳng', shapeEn: 'Linear', sig: '2 σ + 2 π', outer: 'Mỗi O có 2 cặp',
    text: 'C có hai vùng electron nên lai hóa sp, góc 180°. Hai liên kết C=O đều phân cực mạnh nhưng ngược chiều nhau, nên lưỡng cực triệt tiêu.', ten: 'Two opposite C=O dipoles cancel: polar bonds, non-polar molecule.', trap: 'CO₂ có liên kết phân cực nhưng phân tử KHÔNG phân cực. Các cặp tự do nằm trên O, không nằm trên C, nên không làm gấp phân tử.' },
  { id: 'c2h4', f: 'C₂H₄', vi: 'Etilen', en: 'Ethene', hyb: 'sp²', atoms: [['C', [-T, 0, 0]], ['C', [T, 0, 0]], ...eth.map((p) => ['H', p])], bonds: [[0, 1, 2, [0, 0, 1]], [1, 2, 1], [1, 3, 1], [0, 4, 1], [0, 5, 1]], eye: [0.35, 0.5, 1], r: 1.8, rx: 2.9, angles: [[0, 1, 2, '121°']], pi: [[0, 1, [0, 1, 0], 0]], mu: 0, d: [0.35, 'H', 'C'], e: 'tam giác phẳng quanh mỗi C', shape: 'Phẳng', shapeEn: 'Planar', sig: '5 σ + 1 π',
    text: 'Mỗi C dùng ba obitan sp² tạo liên kết σ trong mặt phẳng. Hai obitan p còn lại xen phủ bên, tạo liên kết π ở trên và dưới mặt phẳng.', ten: 'A double bond is one σ plus one π; the π bond blocks rotation.', trap: 'Hai đám mây trên và dưới là MỘT liên kết π, không phải hai. Liên kết đôi = 1 σ + 1 π.' },
  { id: 'c2h2', f: 'C₂H₂', vi: 'Axetilen', en: 'Ethyne', hyb: 'sp', atoms: [['C', [-S, 0, 0]], ['C', [S, 0, 0]], ['H', [S + 1.06, 0, 0]], ['H', [-S - 1.06, 0, 0]]], bonds: [[0, 1, 3, [0, 1, 0]], [1, 2, 1], [0, 3, 1]], eye: [0.3, 0.4, 1], r: 1.6, rx: 2.8, angles: [[0, 1, 2, '180°']], pi: [[0, 1, [0, 1, 0], 0], [0, 1, [0, 0, 1], 1]], mu: 0, d: [0.35, 'H', 'C'], e: 'thẳng quanh mỗi C', shape: 'Thẳng', shapeEn: 'Linear', sig: '3 σ + 2 π',
    text: 'Mỗi C lai hóa sp, còn hai obitan p vuông góc nhau. Chúng tạo hai liên kết π bao quanh trục C–C.', ten: 'A triple bond is one σ plus two perpendicular π bonds.', trap: 'Liên kết ba = 1 σ + 2 π. Nối càng nhiều càng NGẮN và bền: C–C 1,54 Å > C=C 1,34 Å > C≡C 1,20 Å.' },
  { id: 'c6h6', f: 'C₆H₆', vi: 'Benzen', en: 'Benzene', hyb: 'sp²', atoms: [...ring.map((v) => ['C', mul(v, 1.39)]), ...ring.map((v) => ['H', mul(v, 2.48)])], bonds: [...ring.map((_, i) => [i, (i + 1) % 6, i % 2 ? 1 : 2, 'in']), ...ring.map((_, i) => [i, i + 6, 1])], eye: [0.2, 0.75, 1], r: 2.6, rx: 4, angles: [[0, 1, 2, '120°']], ring: true, mu: 0, d: [0.35, 'H', 'C'], e: 'tam giác phẳng quanh mỗi C', shape: 'Lục giác phẳng', shapeEn: 'Planar hexagon', sig: '12 σ + 6 e⁻ π',
    text: 'Sáu obitan p xen phủ thành hai vòng electron liên tục ở trên và dưới mặt phẳng. Sáu electron π thuộc về cả vòng, không thuộc riêng liên kết nào.', ten: 'Six delocalised π electrons; all C–C bonds are equal (1.39 Å).', trap: 'Benzen KHÔNG có ba liên kết đôi xen kẽ thật. Sáu liên kết C–C dài bằng nhau, nên benzen ưu tiên phản ứng THẾ hơn phản ứng cộng.' }
];
const BY = Object.fromEntries(MOLS.map((m) => [m.id, m]));
const polar = (m) => m.mu > 0, muText = (m) => (polar(m) ? `μ = ${vn(m.mu)} D` : 'μ = 0');

const build = (mol) => async (kit, s, { dark }) => {
  const c = chemKit(kit, dark), id = (k) => `${mol.id}_${k}`, center = V(mol.atoms[0][1]), pos = mol.atoms.map((a) => V(a[1])), eye = V(mol.eye).normalize(), G = {}; // G: nhóm bật tắt
  for (const k of ['lone', 'ang', 'dip', 'pi', 'lewis', 'hyb']) { G[k] = new THREE.Group(); kit.root.add(G[k]); }
  const twoC = mol.atoms[1][0] === 'C', at = {}; // hai C trung tâm (etilen, axetilen, benzen)
  mol.atoms.forEach(([el, p], i) => c.atom(id(i === 0 || el === 'C' ? 'center' : 'outer'), el, p));
  // liên kết σ, và nét đôi/ba kiểu Lewis khi tắt đám mây π
  const stick = kit.mat(dark ? '#9AA3B2' : '#8A93A3', { roughness: 0.5 });
  mol.bonds.forEach(([i, j, n, o]) => {
    const a = pos[i], b = pos[j]; if (n === 1) { c.rod(id('bond'), a, b, 0.085, stick); return; }
    const m = c.rod(id('bond'), a, b, 0.085, stick); G.pi.attach(m); const w = o === 'in' ? a.clone().add(b).normalize().negate() : V(o);
    for (const k of n === 3 ? [-1, 0, 1] : [-0.5, 0.5]) { const d = w.clone().multiplyScalar(k * 0.21); c.rod(id('bond'), a.clone().add(d), b.clone().add(d), 0.055, stick, G.lewis); }
  });
  at.bond = pos[mol.bonds[0][0]].clone().lerp(pos[mol.bonds[0][1]], 0.52);
  // cặp electron tự do: thùy lớn ở nguyên tử trung tâm, thùy nhỏ nhạt hơn ở nguyên tử ngoài
  mol.atoms.forEach(([el, p, lps], i) => (lps || []).forEach((d) => {
    const main = i === 0, g = new THREE.Group(); g.position.copy(V(p)); G.lone.add(g); const L = main ? 1.15 : EL[el][1] + 0.36, W = main ? 0.36 : 0.17; c.lobe(id('lone'), d, L, W, c.cloud(HUE.lone, main ? 0.52 : 0.34), g);
    const u = V(d).normalize(), side = u.clone().cross(eye).normalize(); for (const k of [-1, 1]) { const e = kit.add(id('lone'), new THREE.SphereGeometry(main ? 0.06 : 0.04, 14, 10), kit.mat('#6B1E8C'), g); e.position.copy(u).multiplyScalar(L * 0.72).addScaledVector(side, k * (main ? 0.12 : 0.07)); }
    if (!at.lone || (main && d[2] > 0)) at.lone = V(p).addScaledVector(u, L * 0.8);
  }));
  // đám mây π: hai thùy ở hai phía của trục liên kết
  const pi = [c.cloud(HUE.pi, 0.52), c.cloud(HUE.pi2, 0.52)];
  (mol.pi || []).forEach(([i, j, n, k]) => { const mid = pos[i].clone().lerp(pos[j], 0.5), ax = pos[j].clone().sub(pos[i]), l = ax.length(), N = V(n); for (const s2 of [1, -1]) { const m = kit.add(id('pi'), new THREE.SphereGeometry(1, 32, 22), pi[k], G.pi); m.scale.set(l * 0.62, 0.2, 0.27); m.position.copy(mid).addScaledVector(N, s2 * 0.56); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax.clone().normalize(), N, ax.clone().normalize().cross(N))); if (!at.pi) at.pi = m.position.clone(); } });
  if (mol.ring) { for (const y of [0.55, -0.55]) { const m = kit.add(id('pi'), new THREE.TorusGeometry(1.33, 0.24, 20, 72).rotateX(Math.PI / 2), pi[0], G.pi); m.position.y = y; m.scale.y = 0.75; } at.pi = new THREE.Vector3(0.9, 0.62, 0.98); }
  // obitan lai hóa trên nguyên tử trung tâm (và C thứ hai)
  const hm = c.cloud(HUE.hyb, 0.5), centers = mol.ring ? [0, 1, 2, 3, 4, 5] : twoC ? [0, 1] : [0];
  centers.forEach((i) => { const g = new THREE.Group(); g.position.copy(pos[i]); G.hyb.add(g); mol.bonds.filter((b) => b[0] === i || b[1] === i).forEach((b) => { const d = pos[b[0] === i ? b[1] : b[0]].clone().sub(pos[i]); c.lobe(id('hyb'), d, d.length() * 0.72, 0.25, hm, g); if (!at.hyb || (d.x > 0 && !mol.ring)) at.hyb = pos[i].clone().addScaledVector(d, 0.45).add(new THREE.Vector3(0, 0.15, 0.1)); }); });
  if (mol.empty) { const em = kit.mat('#B9C2D0', { transparent: true, opacity: 0.36, depthWrite: false, side: THREE.FrontSide }); for (const y of [1, -1]) c.lobe(id('hyb'), [0, y, 0], 1.05, 0.3, em, G.hyb); at.hyb = new THREE.Vector3(0, 0.85, 0.1); }
  // góc liên kết: cung và hình quạt
  mol.angles.forEach(([i, k, j, label]) => {
    const O = pos[k], a = pos[i].clone().sub(O).normalize(), b = pos[j].clone().sub(O).normalize(), th = a.angleTo(b), n = th > 3.1 ? new THREE.Vector3(0, 0, 1) : a.clone().cross(b).normalize(), q = new THREE.Quaternion(), R = Math.min(0.72, pos[i].distanceTo(O) * 0.62), ps = Array.from({ length: 33 }, (_, t) => a.clone().applyQuaternion(q.setFromAxisAngle(n, (th * t) / 32)).multiplyScalar(R).add(O));
    kit.tube(id('angle'), ps, 0.022, kit.mat(HUE.angle), { seg: 48, sides: 8, parent: G.ang }); const f = new THREE.BufferGeometry(), v = []; for (let t = 0; t < 32; t++) v.push(...O.toArray(), ...ps[t].toArray(), ...ps[t + 1].toArray()); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.computeVertexNormals();
    kit.add(null, f, new THREE.MeshBasicMaterial({ color: HUE.angle, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), G.ang); at.angle = ps[16]; c.text(label, 0.27, { color: dark ? '#8FE0B8' : '#17643F', pill: HUE.angle, lift: 0.3, parent: G.ang }).position.copy(O).addScaledVector(ps[16].clone().sub(O).normalize(), R + 0.2);
  });
  // lưỡng cực của từng liên kết (dài theo Δ độ âm điện) và lưỡng cực tổng
  const [de, from] = mol.d; mol.bonds.forEach(([i, j]) => {
    if (mol.atoms[i][0] === mol.atoms[j][0]) return; const plus = mol.atoms[i][0] === from ? i : j, a = pos[plus], b = pos[plus === i ? j : i], u = b.clone().sub(a).normalize(), side = u.clone().cross(eye).normalize(); if (side.y < 0) side.negate();
    const mid = a.clone().lerp(b, 0.5).addScaledVector(side, mol.pi ? 0.3 : 0.33).addScaledVector(eye, mol.pi ? 0.5 : 0.1), h = Math.min(0.24 + de * 0.26, a.distanceTo(b) * 0.42); c.arrow(id('dipole'), de < 0.4 ? 0.022 : 0.032, HUE.bond, G.dip).point(mid.clone().addScaledVector(u, -h), mid.clone().addScaledVector(u, h)); if (!at.dipole) at.dipole = mid;
  });
  const below = new THREE.Vector3(0, 1, 0).addScaledVector(eye, -eye.y).normalize().multiplyScalar(-mol.r * 0.9).add(V(mol.at || [0, 0, 0])), ink = dark ? '#FFB08A' : '#A8350A';
  if (mol.net) { c.arrow(id('net'), 0.06, HUE.net, G.dip).point(...mol.net); at.net = V(mol.net[0]).lerp(V(mol.net[1]), 0.6); c.text(muText(mol), 0.27, { color: ink, pill: HUE.net, parent: G.dip }).position.copy(V(mol.net[0])).add(new THREE.Vector3(0, -0.28, 0)); }
  else c.text('Σμ = 0', 0.09 * mol.r + 0.1, { color: ink, pill: HUE.net, parent: G.dip }).position.copy(below);
  const show = { center: () => pos[0], outer: () => pos[twoC ? mol.atoms.length - 1 : 1], bond: () => at.bond, lone: (st) => st.lone && at.lone, angle: (st) => st.ang && at.angle, dipole: (st) => st.dip && at.dipole, net: (st) => st.dip && at.net, pi: (st) => st.pi && at.pi, hyb: (st) => st.hyb && at.hyb };
  return {
    cam: { eye: mol.eye, at: mol.at || [0, 0, 0], r: mol.r, rx: mol.rx || mol.r * 1.45 },
    update(st) { for (const k of ['lone', 'ang', 'dip', 'hyb', 'pi']) G[k].visible = st[k]; G.lewis.visible = !st.pi; },
    anchors: Object.fromEntries(Object.entries(show).map(([k, f]) => [id(k), (st) => f(st) || null]))
  };
};

// ---- Lời giải thích từng phần, ghép từ dữ liệu phân tử
const parts = {}, own = (m) => {
  const c = m.atoms[0][0], o = m.atoms.find((a) => a[0] !== c), lpC = (m.atoms[0][2] || []).length, hasLone = lpC || m.outer, out = o[0], p = {};
  p.center = P(`Central atom (${c})`, `Nguyên tử trung tâm ${c}`, `Lai hóa ${m.hyb}. Số vùng electron quanh ${c} quyết định kiểu lai hóa: 4 vùng là sp³, 3 vùng là sp², 2 vùng là sp.`, `${m.hyb} · ${m.e}`, 'Đếm VÙNG electron, không đếm số liên kết: một liên kết đôi hay ba vẫn chỉ là một vùng.');
  p.outer = P(`Outer atom (${out})`, `Nguyên tử ngoài ${out}`, out === 'H' ? 'H dùng obitan 1s để xen phủ trục với obitan lai hóa, tạo liên kết σ.' : `${out} âm điện hơn ${c} nên kéo electron liên kết về phía mình, mang một phần điện âm (δ−).`, `Δ độ âm điện = ${vn(m.d[0])}`, out === 'H' ? 'H chỉ có một liên kết và không bao giờ có cặp electron tự do.' : `Cặp electron tự do trên ${out} không quyết định hình dạng quanh nguyên tử trung tâm.`);
  p.bond = P('Bonds', 'Liên kết', m.sig.includes('π') ? 'Một liên kết σ nằm trên trục nối hai hạt nhân; phần còn lại của liên kết bội là π. Tắt nút "Đám mây π" để xem cách vẽ Lewis.' : 'Liên kết đơn là liên kết σ: xen phủ trục, electron nằm giữa hai hạt nhân.', m.sig, 'Liên kết đơn = 1 σ; đôi = 1 σ + 1 π; ba = 1 σ + 2 π.');
  p.angle = P('Bond angle', 'Góc liên kết', lpC ? `Góc chuẩn của tứ diện là 109,5°. ${lpC === 1 ? 'Một cặp' : 'Hai cặp'} electron tự do đẩy mạnh hơn cặp liên kết nên góc nhỏ lại.` : 'Các vùng electron đẩy nhau ra xa nhất có thể.', m.angles[0][3], 'Lực đẩy: tự do–tự do > tự do–liên kết > liên kết–liên kết. Vì vậy 109,5° → 107° → 104,5°.');
  p.dipole = P('Bond dipole', 'Lưỡng cực liên kết', `Mũi tên đi từ δ+ (${m.d[1]}) sang δ− (${m.d[2]}); gạch ngang đánh dấu đầu dương.${m.d[0] < 0.4 ? ' Liên kết C–H có Δ rất nhỏ nên thường được coi là không phân cực.' : ''}`, `Δ độ âm điện = ${vn(m.d[0])}`, polar(m) ? 'Phải cộng VECTƠ các lưỡng cực, không cộng độ lớn.' : 'Các mũi tên đối xứng triệt tiêu nhau: phân tử không phân cực.');
  p.hyb = P(m.empty ? 'sp² hybrids + empty p' : `${m.hyb} hybrid orbitals`, m.empty ? 'Obitan sp² và p trống' : `Obitan lai hóa ${m.hyb}`, m.empty ? 'Ba thùy nằm trong mặt phẳng là obitan sp². Hai thùy nhạt thẳng đứng là obitan 2p trống, nơi nhận cặp electron của bazơ Lewis.' : `Obitan lai hóa hướng về các đỉnh của hình ${m.e.split(' (')[0]}, mỗi thùy tạo một liên kết σ hoặc chứa một cặp tự do.`, { 'sp³': '25% s · 75% p', 'sp²': '33% s · 67% p', sp: '50% s · 50% p' }[m.hyb], 'Liên kết π KHÔNG do obitan lai hóa tạo ra, mà do obitan p thuần xen phủ bên.');
  if (hasLone) p.lone = P('Lone pairs', 'Cặp electron tự do', lpC ? `${c} có ${lpC} cặp electron tự do. Chúng chỉ bị một hạt nhân hút nên phình rộng và đẩy mạnh hơn cặp liên kết.` : `${m.outer} electron tự do. Nguyên tử trung tâm không có cặp nào, nên hình dạng vẫn đối xứng.`, lpC ? `${lpC} cặp trên ${c}` : `${m.outer}, 0 cặp trên ${c}`, 'Khi gọi tên HÌNH PHÂN TỬ chỉ nhìn vị trí các nguyên tử, không kể cặp tự do.');
  if (m.net) p.net = P('Net dipole', 'Lưỡng cực tổng', `Tổng vectơ các lưỡng cực liên kết, cùng đóng góp của cặp tự do, hướng về ${c}. Phân tử có đầu âm ở ${c} và đầu dương ở phía H.`, muText(m), `Phân tử phân cực tan tốt trong nước. ${m.id === 'h2o' ? 'H₂O' : 'NH₃'} còn tạo được liên kết hiđro.`);
  if (m.pi || m.ring) p.pi = P(m.ring ? 'Delocalised π ring' : 'π bond cloud', m.ring ? 'Vòng π giải tỏa' : 'Đám mây π', m.ring ? 'Sáu obitan p vuông góc với mặt phẳng vòng nhập lại thành hai vòng electron.' : 'Hai obitan p song song xen phủ bên. Mật độ electron nằm ở hai phía của trục, bằng 0 ngay trên trục.', m.ring ? '6 electron π, thỏa 4n + 2 với n = 1' : m.sig, m.ring ? 'Điều kiện thơm: vòng phẳng, liên hợp kín, có 4n + 2 electron π.' : 'Liên kết π yếu hơn σ nên bị phá trước trong phản ứng cộng.');
  Object.entries(p).forEach(([k, v]) => { parts[`${m.id}_${k}`] = v; }); return Object.keys(p);
};
const badges = {}, legend = {}, controls = [], views = MOLS.map((m) => {
  const keys = own(m), id = (k) => `${m.id}_${k}`, has = (k) => keys.includes(k); badges[id('angle')] = () => m.angles[0][3]; if (m.net) badges[id('net')] = () => `${vn(m.mu)} D`;
  if (has('lone')) controls.push({ view: m.id, type: 'toggle', id: 'lone', vi: 'Cặp e tự do', plain: true });
  controls.push({ view: m.id, type: 'toggle', id: 'ang', vi: 'Góc liên kết', plain: true }, { view: m.id, type: 'toggle', id: 'dip', vi: 'Lưỡng cực', plain: true }); if (has('pi')) controls.push({ view: m.id, type: 'toggle', id: 'pi', vi: 'Đám mây π', plain: true });
  controls.push({ view: m.id, type: 'toggle', id: 'hyb', vi: 'Obitan lai hóa', plain: true });
  legend[m.id] = [...(has('lone') ? [[HUE.lone, 'Cặp e tự do · Lone pair']] : []), [HUE.angle, 'Góc · Angle'], [HUE.bond, 'Lưỡng cực liên kết · Bond dipole'], [HUE.net, 'Lưỡng cực tổng · Net dipole'], ...(has('pi') ? [[HUE.pi, m.pi && m.pi.length > 1 ? 'π thứ nhất · 1st π' : 'π']] : []), ...(m.pi && m.pi.length > 1 ? [[HUE.pi2, 'π thứ hai · 2nd π']] : [])];
  return { id: m.id, vi: m.f, en: m.hyb, build: build(m), part: id('angle'), parts: keys.map(id), labels: () => ['center', 'outer', 'lone', 'angle', 'dipole', 'net', 'pi', 'hyb'].filter(has).map(id) };
});

export default {
  id: 'vsepr', title: 'Hình học phân tử VSEPR & Lai hóa 3D', en: 'VSEPR & Hybridization', source: [], views, controls, legend, badges, parts, tail: '', band: true, credit: 'Độ dài và góc theo thực nghiệm; cỡ nguyên tử và obitan là minh họa',
  defaults: { lone: true, ang: true, dip: true, pi: true, hyb: false },
  status(view) { const m = BY[view]; return { vi: `${m.f} · ${m.vi}`, en: m.en, rows: [['Hình phân tử', m.shape], ['Shape', m.shapeEn], ['Vùng electron', m.e], ['Lai hóa', m.hyb], ['Góc liên kết', m.angles[0][3]], ['Liên kết', m.sig], ['Momen lưỡng cực', muText(m)], ['Phân tử', polar(m) ? 'phân cực' : 'không phân cực']], text: `${m.text}</p><p lang="en">${m.ten}`, trap: m.trap }; },
  note: 'Vị trí nguyên tử dựng theo độ dài liên kết và góc thực nghiệm. Quả cầu được thu nhỏ để thấy liên kết. Thùy obitan và đám mây π chỉ là hình minh họa, không phải mặt đẳng mật độ tính toán. Mũi tên lưỡng cực liên kết dài theo hiệu độ âm điện Pauling; momen lưỡng cực tổng là số đo ở pha khí.'
};
