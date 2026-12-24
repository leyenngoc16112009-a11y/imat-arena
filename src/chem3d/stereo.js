// Hóa 3D · 3 — Đồng phân lập thể: đối quang / meso (ảnh gương) và cis–trans (E/Z).
// Mô hình ở ../data/chem/stereo.js; CIP, phép chồng ảnh gương và E/Z ở ./lib/stereo-math.js.
import { THREE, V, clamp, mix, smooth } from '../bio3d/engine.js';
import { chemKit, EL, HUE, P, vn } from './kit.js';
import { MODELS, LOOK } from '../data/chem/stereo.js';
import { cip, superpose, mirror, ez } from './lib/stereo-math.js';
import { ballStick } from './flat.js';

const RAD = Math.PI / 180, D = 1.95, OK = '#15803D', BAD = '#DC2626';
const configs = (m, flip) => m.centres.map((c) => cip(c.ranks, c.nb.map((i) => (flip ? mirror(m.atoms[i].pos) : m.atoms[i].pos))));
const SUP = Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, superpose(m.atoms)]));

async function buildChiral(kit, s, { dark }) {
  const c = chemKit(kit, dark), model = MODELS[s.sub], sup = SUP[s.sub], Y = new THREE.Vector3(0, 1, 0), g = new THREE.Group(); kit.root.add(g); describe(s);
  const centre = sup.centre, main = model.centres[0] ? model.centres[0] : { atom: 0, nb: [1, 2, 3, 4], ranks: [1, 4, 3, 2] };
  // thứ tự ưu tiên của bốn nhóm quanh tâm thứ nhất → phần prio1…prio4
  const order = [...main.nb.keys()].sort((a, b) => main.ranks[b] - main.ranks[a]).map((i) => main.nb[i]), partOf = (i) => (model.atoms[i].el === 'C' ? 'carbon' : order.includes(i) ? 'prio' + (order.indexOf(i) + 1) : 'other');
  const make = (ghost) => {
    const m = new THREE.Group(), list = [], o = ghost ? { transparent: true } : {}, mat = (col) => { const k = kit.mat(col, { roughness: 0.4, clearcoat: 0.3, side: THREE.FrontSide, ...o }); list.push(k); return k; }; g.add(m);
    const at = (i) => { const d = model.atoms[i].pos.map((v, k) => v - centre[k]); return V(ghost ? mirror(d) : d); };
    const stick = mat(dark ? '#9AA3B2' : '#8A93A3'); model.bonds.forEach(([i, j]) => c.rod(null, at(i), at(j), 0.09, stick, m));
    const balls = model.atoms.map((a, i) => { const [col, ink, r] = LOOK[a.el], b = kit.add(partOf(i), new THREE.SphereGeometry(r, 36, 24), mat(dark && a.el === 'C' ? '#6B7585' : col), m); b.position.copy(at(i)); b.userData.letter = c.text(a.el, Math.min(r * 1.1, (r * 2.6) / a.el.length), { color: ink, lift: r * 1.22, parent: b }); return b; });
    return { m, balls, list };
  };
  const left = make(false), right = make(true), R = sup.R, Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(R[0][0], R[0][1], R[0][2], 0, R[1][0], R[1][1], R[1][2], 0, R[2][0], R[2][1], R[2][2], 0, 0, 0, 0, 1));
  model.centres.forEach((x) => c.text('*', 0.55, { color: dark ? '#FDE46B' : '#B45309', top: true, parent: left.balls[x.atom] }).position.set(0.34, 0.34, 0));
  const marks = model.atoms.flatMap((a, i) => { if (a.el === 'C') return []; const hit = sup.hits[i], t = c.text(hit ? '✓ ' + a.el : '✗ ' + a.el + ' ≠ ' + sup.over[i], 0.34, { color: hit ? (dark ? '#86EFAC' : OK) : (dark ? '#FDA4AF' : BAD), pill: hit ? OK : BAD, top: true, parent: left.m }); t.position.copy(left.balls[i].position).multiplyScalar(1.45).add(new THREE.Vector3(0, 0.3, 0)); return [t]; });
  const plane = new THREE.Group(); kit.root.add(plane); const pm = kit.mat('#7FB4D6', { transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.1 }), em = kit.mat('#5B93B8', { transparent: true }); for (const [w, h, y, z] of [[3.06, 0.05, 1.85, 0], [3.06, 0.05, -1.85, 0], [0.05, 3.7, 0, 1.5], [0.05, 3.7, 0, -1.5]]) kit.add('mirror', new THREE.BoxGeometry(0.05, h, w), em, plane).position.set(0, y, z); kit.add('mirror', new THREE.PlaneGeometry(3, 3.7).rotateY(Math.PI / 2), pm, plane);
  const cfg = configs(model, false).join(','), names = [cfg ? 'Phân tử · ' + cfg : 'Phân tử', cfg ? 'Ảnh gương · ' + configs(model, true).join(',') : 'Ảnh gương'].map((t, i) => { const n = c.text(t, 0.32, { color: dark ? '#E4E1DA' : '#1B2430', pill: '#3A6788' }); n.position.set((i ? 1 : -1) * D, -2.05, 0); return n; });
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), w = new THREE.Vector3(), pos = (i) => () => (i === undefined ? null : left.balls[i].getWorldPosition(w).clone());
  return {
    cam: { eye: [0.12, 0.34, 1], at: [0, -0.2, 0], r: 2.4, rx: 4.1 },
    update(st, dt) {
      const goal = st.ov ? 1 : 0; if (dt) st.k = goal > st.k ? Math.min(1, st.k + dt / 1.8) : Math.max(0, st.k - dt / 1.2); else if (!st.playing) st.k = goal; const k = smooth(0, 1, st.k), a = st.spin * RAD;
      left.m.position.x = -D * (1 - k); right.m.position.x = D * (1 - k); left.m.quaternion.setFromAxisAngle(Y, a); q0.setFromAxisAngle(Y, -a); q1.setFromAxisAngle(Y, a).multiply(Q); right.m.quaternion.slerpQuaternions(q0, q1, k);
      right.balls.forEach((m) => { m.scale.setScalar(1 + 0.3 * k); m.userData.letter.visible = k < 0.35; }); right.list.forEach((m) => { m.opacity = mix(1, 0.42, k); m.depthWrite = k < 0.5; }); marks.forEach((t) => { t.visible = k > 0.985; });
      plane.visible = k < 0.9; pm.opacity = 0.2 * (1 - k); em.opacity = 1 - k; names.forEach((n) => { n.visible = k < 0.3; });
      if (st.k === goal) return false;
    },
    anchors: { carbon: pos(model.centres[0] ? model.centres[0].atom : 0), prio1: pos(order[0]), prio2: pos(order[1]), prio3: pos(order[2]), prio4: pos(order[3]), mirror: (st) => (st.k < 0.5 ? [0, 1.6, 0] : null) }
  };
}

const HALF = 0.67, CCl = 122 * RAD, CH = 120 * RAD;
async function buildAlkene(kit, s, { dark }) {
  const c = chemKit(kit, dark), root = kit.root, X = new THREE.Vector3(1, 0, 0), stick = kit.mat(dark ? '#9AA3B2' : '#8A93A3', { roughness: 0.5 });
  // sx = −1: nửa trái đứng yên; +1: nửa phải quay quanh trục C=C (góc 0 là cis)
  const half = (sx, ghost) => { const g = new THREE.Group(); root.add(g); const cl = [sx * (HALF - Math.cos(CCl) * 1.72), Math.sin(CCl) * 1.72, 0], h = [sx * (HALF - Math.cos(CH) * 1.08), -Math.sin(CH) * 1.08, 0], C = [sx * HALF, 0, 0], see = (col) => (ghost ? kit.mat(col, { transparent: true, opacity: 0.38, depthWrite: false, side: THREE.FrontSide }) : undefined), id = (p) => (ghost ? null : p);
    c.rod(id('cc'), C, cl, 0.085, ghost ? see('#8A93A3') : stick, g); c.rod(id('cc'), C, h, 0.085, ghost ? see('#8A93A3') : stick, g); if (!ghost) c.atom('cc', 'C', C, { parent: g }); return { g, cl: c.atom(id('hi'), 'Cl', cl, { parent: g, mat: see(EL.Cl[0]), letter: !ghost }), h: c.atom(id('lo'), 'H', h, { parent: g, mat: see(EL.H[0]), letter: !ghost }) }; };
  const left = half(-1), right = half(1), ghost = half(1, true); c.rod('cc', [-HALF, 0, 0], [HALF, 0, 0], 0.09, stick);
  for (const h of [left, right]) { const zs = [[h.cl, 17], [h.h, 1]].sort((a, b) => b[1] - a[1]); zs.forEach(([m], i) => c.text(String(i + 1), 0.34, { color: dark ? '#E4E1DA' : '#1B2430', pill: i ? '#64748B' : '#D9480F', lift: 0.45, parent: m }).position.set(0, m === h.cl ? 0.62 : -0.52, 0)); }
  // hai obitan p; khi song song thì xen phủ thành π, khi vuông góc thì π mất
  const pm = kit.mat(HUE.pi, { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.FrontSide }), pl = c.cloud(HUE.pi, 0.5), cloud = [1, -1].map((z) => { const m = kit.add('pi', new THREE.SphereGeometry(1, 32, 22), pm); m.scale.set(0.84, 0.27, 0.2); m.position.z = z * 0.56; return m; }), lobes = [new THREE.Group(), new THREE.Group()]; lobes.forEach((g, i) => { g.position.x = (i ? 1 : -1) * HALF; root.add(g); for (const z of [1, -1]) c.lobe('pi', [0, 0, z], 0.95, 0.22, pl, g); });
  const net = c.arrow('net', 0.055, HUE.net), tag = {}; for (const [k, t] of [['cis', 'μ = 1,90 D'], ['trans', 'Σμ = 0']]) tag[k] = c.text(t, 0.28, { color: dark ? '#FFB08A' : '#A8350A', pill: HUE.net });
  const bad = c.text('✗ không trùng', 0.3, { color: dark ? '#FDA4AF' : BAD, pill: BAD, top: true }), w = new THREE.Vector3(), at = (m) => m.getWorldPosition(w).clone(), n = new THREE.Vector3();
  return {
    cam: { eye: [0.22, 0.22, 1], at: [0, 0, 0], r: 2.7, rx: 3.7 },
    update(st, dt) {
      if (st.iso !== st.seen) { st.goal = st.iso === 'cis' ? 0 : 180; st.seen = st.iso; } if (!st.playing && st.goal !== null) { if (st.moved === st.tw) st.tw = st.goal; st.goal = null; }
      if (dt && st.goal !== null) { const d = st.goal - st.tw, v = dt * 130; st.tw = Math.abs(d) <= v ? st.goal : st.tw + Math.sign(d) * v; if (st.tw === st.goal) st.goal = null; }
      st.moved = st.tw; if (st.goal === null) st.iso = st.seen = st.tw < 3 ? 'cis' : st.tw > 177 ? 'trans' : 'none';
      const a = st.tw * RAD, ov = Math.abs(Math.cos(a)), end = st.iso !== 'none' && st.goal === null; right.g.quaternion.setFromAxisAngle(X, a); lobes[1].quaternion.copy(right.g.quaternion); lobes.forEach((g) => { g.visible = ov < 0.97; }); pm.opacity = 0.52 * smooth(0.25, 1, ov); cloud.forEach((m) => { m.visible = ov > 0.3; });
      ghost.g.visible = bad.visible = st.ghost && end; ghost.g.quaternion.setFromAxisAngle(X, Math.PI - a); if (bad.visible) bad.position.copy(ghost.cl.getWorldPosition(w)).add(n.set(0.1, st.iso === 'cis' ? -0.7 : 0.7, 0));
      // lưỡng cực tổng tỉ lệ với cos(góc/2), nằm giữa hai liên kết C–Cl
      const m = Math.cos(a / 2), dir = n.set(0, Math.cos(a / 2), Math.sin(a / 2)); net.g.visible = false; if (m > 0.15 && st.dip) net.point(dir.clone().multiplyScalar(0.75), dir.clone().multiplyScalar(0.75 + 1.15 * m)); tag.cis.visible = st.dip && st.iso === 'cis' && end; tag.trans.visible = st.dip && st.iso === 'trans' && end; tag.cis.position.set(0, 2.12, 0); tag.trans.position.set(0, 1.35, 0);
      if (st.goal === null) return false;
    },
    anchors: { cc: [0.25, 0, 0.09], pi: (st) => (Math.abs(Math.cos(st.tw * RAD)) > 0.6 ? [-0.3, -0.05, 0.72] : [-HALF, 0, 0.75]), hi: () => at(right.cl), lo: () => at(left.h), net: (st) => (st.dip && st.tw < 100 ? n.set(0, Math.cos(st.tw * RAD / 2), Math.sin(st.tw * RAD / 2)).multiplyScalar(1.2).toArray() : null) }
  };
}

const CHIRAL_PARTS = {};
function describe(s) {
  const m = MODELS[s.sub], main = m.centres[0] || { atom: 0, nb: [1, 2, 3, 4], ranks: [1, 4, 3, 2] }, chiral = m.centres.length > 0;
  [...main.nb.keys()].sort((a, b) => main.ranks[b] - main.ranks[a]).forEach((k, i) => {
    const el = m.atoms[main.nb[k]].el;
    CHIRAL_PARTS['prio' + (i + 1)] = chiral
      ? P(el + ' (CIP priority ' + (i + 1) + ')', 'Nhóm ' + el + ' · ưu tiên ' + (i + 1), 'Thứ tự ưu tiên quanh cacbon bất đối: ' + m.order + '.', 'CIP: số hiệu nguyên tử lớn hơn thì ưu tiên cao hơn', 'CIP xét SỐ HIỆU NGUYÊN TỬ của nguyên tử gắn trực tiếp; bằng nhau thì xét tiếp các nguyên tử kế. Không xét kích thước nhóm.', 'CIP priority around the stereocentre: ' + m.order + '.', 'Compare the atomic number of the directly bonded atom first, then move outwards. Size of the group does not matter.')
      : P(el + ' substituent', 'Nhóm ' + el, 'Cacbon này có hai H giống nhau nên không có thứ tự R/S.', 'Không phải tâm lập thể', 'Chỉ cần hai nhóm giống nhau là cacbon đó không bất đối.', 'This carbon carries two identical H atoms, so there is no R/S label.', 'Two identical groups on a carbon mean it is not a stereocentre.');
  });
}

const chem = (en, vi, metrics, role, trap, roleEn, trapEn) => P(en, vi, role, metrics, trap, roleEn, trapEn);
const PARTS = Object.assign(CHIRAL_PARTS, {
  carbon: chem('Stereocentre (C*)', 'Cacbon bất đối (*)', 'n tâm → tối đa 2ⁿ đồng phân', 'Cacbon sp³ nối với bốn nhóm khác nhau, được đánh dấu * trên mô hình.', 'Glyxin là amino axit duy nhất trong 20 loại chuẩn không có C bất đối.', 'An sp³ carbon with four different groups, marked * on the model.', 'Glycine is the only achiral one of the 20 standard amino acids.'),
  mirror: chem('Mirror plane', 'Mặt gương', 'x → −x', 'Mỗi nguyên tử bên trái có một ảnh cách gương đúng bằng khoảng cách đó.', 'R/S là quy ước đặt tên, KHÔNG cho biết chất quay ánh sáng sang phải (+) hay trái (−).', 'Every atom on the left has an image the same distance from the mirror.', 'R/S is a naming rule and says nothing about (+) or (−) rotation.'),
  cc: chem('C=C double bond', 'Liên kết đôi C=C', '1 σ + 1 π · 1,34 Å', 'Một liên kết σ trên trục và một liên kết π ở hai phía. Sáu nguyên tử cùng nằm trên một mặt phẳng.', 'Có cis–trans khi MỖI C của C=C mang hai nhóm khác nhau. CH₂=CHCl không có.', 'One σ bond on the axis plus one π bond; all six atoms are coplanar.', 'Cis–trans needs two different groups on EACH carbon of C=C.'),
  pi: chem('π bond', 'Liên kết π', '≈ 270 kJ/mol', 'Hai obitan p phải song song mới xen phủ. Kéo thanh xoay để thấy đám mây π mờ dần rồi mất ở 90°.', 'Chính liên kết π cản sự quay, không phải liên kết σ.', 'The p orbitals must be parallel to overlap; twisting to 90° destroys the π bond.', 'It is the π bond, not σ, that blocks rotation.'),
  hi: chem('Chlorine (priority 1)', 'Cl · ưu tiên 1', 'Z = cùng phía · E = khác phía', 'Nhóm ưu tiên cao hơn trên mỗi C (huy hiệu 1). Cùng phía là Z, khác phía là E.', 'Cis/trans so nhóm GIỐNG nhau; E/Z so nhóm ƯU TIÊN. Với CHCl=CClBr hai cách gọi có thể ngược nhau.', 'The higher-priority group on each carbon (badge 1): same side = Z, opposite = E.', 'Cis/trans compares identical groups; E/Z compares priorities. They do not always match.'),
  lo: chem('Hydrogen (priority 2)', 'H · ưu tiên 2', 'C–H 1,08 Å', 'Nhóm ưu tiên thấp hơn trên mỗi C (huy hiệu 2).', 'Axit béo không no tự nhiên chủ yếu là CIS: mạch gấp khúc nên dầu lỏng ở nhiệt độ phòng.', 'The lower-priority group on each carbon (badge 2).', 'Natural unsaturated fatty acids are mostly cis, so oils are liquid.'),
  net: chem('Net dipole', 'Lưỡng cực tổng', 'cis 1,90 D · trans 0 D', 'Tổng vectơ hai lưỡng cực C–Cl. Lớn nhất ở cis, bằng 0 ở trans.', 'Muốn biết phân tử có phân cực không thì phải xét HÌNH DẠNG, không chỉ liên kết.', 'Vector sum of the two C–Cl dipoles: largest in cis, zero in trans.', 'Polarity depends on SHAPE, not only on the bonds.')
});
describe({ sub: 'chbrclf' });

// [vi, en, μ, t°sôi, giải thích vi, en, bẫy vi, en]
const ALK = {
  cis: ['cis-(Z)-1,2-đicloeten', 'cis-(Z)-1,2-Dichloroethene', '1,90 D', '≈ 60 °C', 'Hai Cl ở cùng phía. Hai lưỡng cực C–Cl cộng lại nên phân tử phân cực và sôi ở nhiệt độ cao hơn.', 'Same side: the dipoles add, so cis is polar and boils higher.', 'Cis phân cực hơn nên SÔI cao hơn. Trans xếp khít hơn nên thường NÓNG CHẢY cao hơn. Đề hay đảo hai ý này.', 'Cis is more polar so it BOILS higher; trans packs better so it often MELTS higher.'],
  trans: ['trans-(E)-1,2-đicloeten', 'trans-(E)-1,2-Dichloroethene', '0 D', '≈ 48 °C', 'Hai Cl ở hai phía đối nhau. Hai lưỡng cực triệt tiêu nên phân tử không phân cực dù có liên kết C–Cl phân cực.', 'Opposite sides: the dipoles cancel, so trans is non-polar.', 'Cis và trans là hai CHẤT khác nhau, không phải hai cấu dạng: muốn đổi phải phá liên kết π.', 'Cis and trans are different compounds, not conformers: interconversion breaks the π bond.'],
  none: ['Liên kết π đang bị phá', 'π bond breaking', 'n/a', 'n/a', 'Khi quay, hai obitan p lệch nhau nên hết xen phủ. Ở 90° liên kết π mất hẳn. Cần khoảng 270 kJ/mol, nhiệt độ phòng không đủ.', 'At 90° the p orbitals no longer overlap: the π bond is gone.', 'C–C đơn quay tự do nên không có cis–trans. C=C thì không quay được.', 'C–C single bonds rotate freely (no cis–trans); C=C does not.']
};
const ezOf = (tw) => ez([{ z: 17, pos: [0, 1, 0] }, { z: 1, pos: [0, -1, 0] }], [{ z: 17, pos: [0, Math.cos(tw * RAD), 0] }, { z: 1, pos: [0, -Math.cos(tw * RAD), 0] }]);

function flatStereo(s, view) {
  if (view === 'alkene') { const cis = s.iso !== 'trans', a = [['C', [-0.67, 0, 0]], ['C', [0.67, 0, 0]], ['Cl', [-1.6, 1.4, 0]], ['H', [-1.2, -0.95, 0]], ['Cl', [1.6, cis ? 1.4 : -1.4, 0]], ['H', [1.2, cis ? -0.95 : 0.95, 0]]]; return ballStick(a.map(([el, pos]) => ({ pos, color: EL[el][0], ink: EL[el][2], r: EL[el][1], label: el })), [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]], [0, 0, 1], cis ? 'cis (Z)' : 'trans (E)'); }
  const m = MODELS[s.sub], atoms = [-1, 1].flatMap((side) => m.atoms.map((a) => { const p = side > 0 ? mirror(a.pos) : a.pos, [color, ink, r] = LOOK[a.el]; return { pos: [p[0] + side * 2, p[1], p[2]], color, ink, r, label: a.el }; }));
  return ballStick(atoms, [...m.bonds, ...m.bonds.map(([i, j]) => [i + m.atoms.length, j + m.atoms.length])], [0.12, 0.34, 1], m.f + ' và ảnh gương');
}

const MIRROR_TRAP = ['Hai chất đối quang có CÙNG nhiệt độ sôi, độ tan, momen lưỡng cực. Chúng chỉ khác chiều quay ánh sáng phân cực và cách phản ứng với chất bất đối khác, như enzyme.', 'Enantiomers share boiling point, solubility and dipole moment; they differ only in optical rotation and in reactions with other chiral things.'];
export default {
  id: 'stereo', code: 'Chem 3D.3', title: 'Đồng phân lập thể 3D', en: 'Chirality & Cis–Trans', source: [], tail: '', band: true, fallback: flatStereo,
  defaults: { sub: 'chbrclf', ov: false, k: 0, spin: 0, iso: 'cis', seen: 'cis', goal: null, tw: 0, moved: 0, ghost: false, dip: true },
  views: [
    { id: 'chiral', vi: 'Đối quang', en: 'Enantiomers', build: buildChiral, part: 'carbon', parts: ['carbon', 'prio1', 'prio2', 'prio3', 'prio4', 'mirror'], labels: () => ['carbon', 'mirror'] },
    { id: 'alkene', vi: 'Cis – Trans', en: 'Geometric isomers', build: buildAlkene, part: 'cc', parts: ['cc', 'pi', 'hi', 'lo', 'net'], labels: () => ['cc', 'pi', 'hi', 'lo', 'net'] }
  ],
  controls: [
    { view: 'chiral', type: 'seg', id: 'sub', vi: 'Chất', en: 'Compound', rebuild: true, reset: { ov: false, k: 0, spin: 0 }, options: [['chbrclf', 'CHBrClF', 'chiral'], ['lactic', 'Axit lactic', 'lactic acid'], ['alanine', 'Alanin', 'alanine'], ['achiral', 'CH₂ClBr', 'achiral'], ['meso', 'meso-Tartaric', '2 centres']] },
    { view: 'chiral', type: 'range', id: 'spin', vi: 'Xoay từng phân tử', en: 'Rotate', min: -180, max: 180, step: 1, stops: true, fmt: (v) => String(v).replace('-', '−') + '°' },
    { view: 'chiral', type: 'toggle', id: 'ov', vi: 'Thử chồng khít', en: 'Try to Superimpose' },
    { view: 'alkene', type: 'range', id: 'tw', vi: 'Thử xoay quanh C=C', en: 'Twist', min: 0, max: 180, step: 1, stops: true, fmt: (v) => Math.round(v) + '°' },
    { view: 'alkene', type: 'seg', id: 'iso', vi: 'Đồng phân', en: 'Isomer', anim: true, options: [['cis', 'Cis', 'Z · same side'], ['trans', 'Trans', 'E · opposite sides']] },
    { view: 'alkene', type: 'toggle', id: 'ghost', vi: 'Chồng đồng phân kia', en: 'Overlay the other', plain: true, when: (s) => s.iso !== 'none' }, { view: 'alkene', type: 'toggle', id: 'dip', vi: 'Lưỡng cực', en: 'Dipoles', plain: true }
  ],
  legend: { chiral: [['#FDE46B', '* tâm bất đối · stereocentre'], [OK, '✓ trùng'], [BAD, '✗ lệch']], alkene: [[EL.Cl[0], 'Cl'], ['#CFC8B8', 'H'], [HUE.pi, 'π'], [HUE.net, 'Lưỡng cực tổng · Net dipole']] },
  feynman: {
    chiral: { q: ['Trong một câu: khi nào một phân tử và ảnh gương của nó là hai chất khác nhau?', 'In one sentence: when are a molecule and its mirror image different compounds?'], a: ['Khi không có phép quay nào làm chúng trùng khít, thường vì có cacbon nối bốn nhóm khác nhau và phân tử không có mặt phẳng đối xứng.', 'When no rotation can superimpose them, typically a carbon with four different groups and no internal mirror plane.'] },
    alkene: { q: ['Trong một câu: vì sao cis và trans không tự chuyển qua nhau?', 'In one sentence: why do cis and trans not interconvert?'], a: ['Muốn quay quanh C=C phải phá liên kết π, tốn khoảng 270 kJ/mol.', 'Rotating about C=C requires breaking the π bond, about 270 kJ/mol.'] }
  },
  anki: Object.entries(MODELS).map(([k, m]) => [m.f + ' (' + m.vi + ' · ' + m.en + '): có chồng khít với ảnh gương không?<br><i>Superimposable on its mirror image?</i>', (SUP[k].superimposable ? 'Có / Yes: không quang hoạt (achiral' + (k === 'meso' ? ', meso' : '') + ')' : 'Không / No: chiral, có cặp đối quang') + (m.centres.length ? '<br>' + configs(m, false).join(',') + ' · ' + m.order : ''), 'IMAT Chemistry Stereochemistry ' + k]),
  status(view, s, lang) {
    const en = lang === 'en';
    if (view === 'alkene') { const a = ALK[s.iso === 'none' || s.goal !== null ? 'none' : s.iso]; return { vi: a[0], en: a[1], rows: [[en ? 'Twist angle' : 'Góc xoay C=C', Math.round(s.tw) + '°'], ['CIP', s.iso === 'none' || s.goal !== null ? 'n/a' : ezOf(s.tw)], [en ? 'p–p overlap' : 'Xen phủ p–p', Math.round(Math.abs(Math.cos(s.tw * RAD)) * 100) + '%'], [en ? 'Dipole moment' : 'Momen lưỡng cực', a[2]], [en ? 'Boiling point' : 'Nhiệt độ sôi', a[3]]], text: a[4], textEn: a[5], trap: a[6], trapEn: a[7] }; }
    const m = MODELS[s.sub], sup = SUP[s.sub], on = s.k > 0.98, meso = s.sub === 'meso', yes = sup.superimposable;
    const rows = [[en ? 'Compound' : 'Chất', m.f], [en ? 'Stereocentres' : 'Số C bất đối', String(m.centres.length)], [en ? 'Configuration' : 'Cấu hình', m.centres.length ? configs(m, false).join(',') + ' | ' + configs(m, true).join(',') : (en ? 'none' : 'không có R/S')], [en ? 'Optically active' : 'Quang hoạt', yes ? (en ? 'no' : 'không') : (en ? 'yes' : 'có')], [en ? 'Atoms that coincide' : 'Nguyên tử trùng khi chồng', sup.score + ' / ' + m.atoms.length]];
    const out = (vi, enT, text, textEn, trap) => ({ vi, en: enT, rows, text, textEn, trap: trap[0], trapEn: trap[1] });
    if (meso) return out(on ? 'Chồng khít: hợp chất meso' : 'Meso: có 2 C* nhưng achiral', on ? 'Superimposable: meso compound' : 'Meso: two C* yet achiral', 'Hai tâm R và S đối xứng nhau qua một mặt phẳng nằm ngang giữa phân tử, nên ảnh gương chính là phân tử đó sau khi quay.', 'The R and S centres mirror each other through an internal plane, so the mirror image is the same molecule rotated.', ['Có C bất đối CHƯA chắc quang hoạt: hợp chất meso không quang hoạt. Vì vậy axit tartaric chỉ có 3 đồng phân lập thể, không phải 4.', 'Stereocentres do not guarantee optical activity: meso compounds are inactive, so tartaric acid has 3 stereoisomers, not 4.']);
    if (yes) return out(on ? 'Chồng khít hoàn toàn' : 'Phân tử không bất đối', on ? 'Superimposable: same molecule' : 'Achiral', 'Hai nhóm H giống nhau nên phân tử có mặt phẳng đối xứng; xoay ảnh gương là trùng khít.', 'Two identical H atoms give a mirror plane, so the rotated image is the same molecule.', ['Chỉ cần hai nhóm trên C giống nhau là C đó không bất đối: CH₂, CH₃ và C của C=C không bao giờ là C*.', 'Two identical groups mean no stereocentre: CH₂, CH₃ and alkene carbons are never C*.']);
    return out(on ? 'Không chồng khít được' : 'Cặp đối quang', on ? 'Non-superimposable' : 'Enantiomers', on ? 'Đã quay để khớp nhiều vị trí nhất có thể, vẫn còn hai nhóm nằm đổi chỗ.' : 'Cacbon * nối bốn nhóm khác nhau nên phân tử và ảnh gương là hai chất khác nhau, như bàn tay trái và tay phải.', on ? 'Even with the best rotation, two groups remain swapped.' : 'The * carbon has four different groups: the molecule and its mirror image are different compounds.', MIRROR_TRAP);
  },
  parts: PARTS,
  note: 'Cảnh đối quang vẽ mỗi nhóm (OH, COOH, CH₃, NH₂) thành một quả cầu và dùng góc tứ diện lí tưởng. Axit meso-tartaric vẽ ở cấu dạng che khuất để thấy mặt phẳng đối xứng; thật ra phân tử quay tự do quanh C–C. Alanin trong dung dịch trung tính tồn tại dạng ion lưỡng cực. Cảnh cis–trans dùng độ dài và góc xấp xỉ; mức xen phủ lấy theo |cos θ|.'
};
