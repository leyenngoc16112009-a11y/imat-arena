// Hóa 3D · 3 — Đồng phân lập thể: đối quang (ảnh gương) và cis–trans.
import { THREE, V, clamp, mix, smooth } from '../bio3d/engine.js';
import { chemKit, EL, HUE, P, vn } from './kit.js';
const RAD = Math.PI / 180, D = 1.95, L = 1.25, RANK = { Br: 35, Cl: 17, F: 9, H: 1 }, OK = '#15803D', BAD = '#DC2626';
const T = 109.47 * RAD, DIRS = [[0, 1, 0], ...[-40, 80, 200].map((a) => [Math.sin(T) * Math.sin(a * RAD), Math.cos(T), Math.sin(T) * Math.cos(a * RAD)])];
export const SETS = { chiral: ['H', 'Br', 'Cl', 'F'], same: ['H', 'Br', 'Cl', 'H'] }, mirror = ([x, y, z]) => [-x, y, z];
// Quy tắc CIP: nhìn từ phía đối diện nhóm ưu tiên thấp nhất, 1 → 2 → 3 thuận chiều kim đồng hồ là R
export function cip(els, dirs) { if (new Set(els).size < 4) return null; const o = els.map((e, i) => [RANK[e], V(dirs[i])]).sort((a, b) => b[0] - a[0]).map((x) => x[1]); return o[0].clone().cross(o[1]).dot(o[2]) > 0 ? 'S' : 'R'; }
// Phép quay đưa cặp hướng (a1, a2) trùng (b1, b2)
const frame = (a, b) => { const x = V(a).normalize(), z = x.clone().cross(V(b)).normalize(); return new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z); };
export const align = (a1, a2, b1, b2) => new THREE.Quaternion().setFromRotationMatrix(frame(b1, b2).multiply(frame(a1, a2).transpose()));

async function buildChiral(kit, s, { dark }) {
  const c = chemKit(kit, dark), RA = 0.42, Y = new THREE.Vector3(0, 1, 0), sets = {};
  for (const [key, els] of Object.entries(SETS)) {
    const g = new THREE.Group(); kit.root.add(g); const mk = (dirs, ghost) => {
      const m = new THREE.Group(), o = ghost ? { transparent: true } : {}, list = [], mat = (col, x) => { const k = kit.mat(col, { roughness: 0.4, clearcoat: 0.3, side: THREE.FrontSide, ...o, ...x }); list.push(k); return k; }; g.add(m);
      const stick = mat(dark ? '#9AA3B2' : '#8A93A3'), C = c.atom('carbon', 'C', [0, 0, 0], { r: 0.38, parent: m, mat: mat(dark ? '#6B7585' : EL.C[0]) }), at = dirs.map((d, i) => { c.rod(null, [0, 0, 0], V(d).multiplyScalar(L), 0.09, stick, m); return c.atom(els[i], els[i], V(d).multiplyScalar(L), { r: RA, parent: m, mat: mat(EL[els[i]][0]) }); }); return { m, at, C, list };
    }, left = mk(DIRS), right = mk(DIRS.map(mirror), true), md = DIRS.map(mirror);
    // chất có 4 nhóm khác nhau: khớp H và Br; chất có hai H giống nhau: khớp Br và Cl
    const Q = key === 'chiral' ? align(md[0], md[1], DIRS[0], DIRS[1]) : align(md[1], md[2], DIRS[1], DIRS[2]);
    const marks = DIRS.map((d, i) => { const j = md.findIndex((x) => V(x).applyQuaternion(Q).distanceTo(V(d)) < 0.05), hit = els[i] === els[j], t = c.text(hit ? `✓ ${els[i]}` : `✗ ${els[i]} ≠ ${els[j]}`, 0.36, { color: hit ? (dark ? '#86EFAC' : OK) : (dark ? '#FDA4AF' : BAD), pill: hit ? OK : BAD, top: true, parent: left.m }); t.position.copy(V(d).multiplyScalar(L + 0.62)); return { t, hit }; });
    sets[key] = { g, left, right, Q, marks };
  }
  const plane = new THREE.Group(); kit.root.add(plane); const pm = kit.mat('#7FB4D6', { transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.1 }), em = kit.mat('#5B93B8', { transparent: true }); for (const [w, h, y, z] of [[3.06, 0.05, 1.85, 0], [3.06, 0.05, -1.85, 0], [0.05, 3.7, 0, 1.5], [0.05, 3.7, 0, -1.5]]) kit.add('mirror', new THREE.BoxGeometry(0.05, h, w), em, plane).position.set(0, y, z); kit.add('mirror', new THREE.PlaneGeometry(3, 3.7).rotateY(Math.PI / 2), pm, plane);
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), w = new THREE.Vector3(), now = () => sets[s.sub], pos = (i) => () => now().left.at[i].getWorldPosition(w).clone(), letter = { chiral: ['R', 'S'], same: ['', ''] };
  const names = letter.chiral.map((t, i) => { const n = c.text(`${i ? 'Ảnh gương' : 'Phân tử'} · ${t}`, 0.34, { color: dark ? '#E4E1DA' : '#1B2430', pill: '#3A6788' }), n2 = c.text(i ? 'Ảnh gương' : 'Phân tử', 0.34, { color: dark ? '#E4E1DA' : '#1B2430', pill: '#3A6788' }); return [n, n2]; });
  return {
    cam: { eye: [0.12, 0.34, 1], at: [0, -0.1, 0], r: 2.3, rx: 4.1 },
    update(st, dt) {
      const goal = st.ov ? 1 : 0; if (dt) st.k = goal > st.k ? Math.min(1, st.k + dt / 1.8) : Math.max(0, st.k - dt / 1.2); else if (!st.playing) st.k = goal; const k = smooth(0, 1, st.k), a = st.spin * RAD;
      for (const [key, v] of Object.entries(sets)) {
        v.g.visible = key === st.sub; const { left, right } = v; left.m.position.x = -D * (1 - k); right.m.position.x = D * (1 - k); left.m.quaternion.setFromAxisAngle(Y, a); q0.setFromAxisAngle(Y, -a); q1.setFromAxisAngle(Y, a).multiply(v.Q); right.m.quaternion.slerpQuaternions(q0, q1, k);
        const sh = 1 + 0.3 * k; [right.C, ...right.at].forEach((m) => { m.scale.setScalar(sh); m.userData.letter.visible = k < 0.35; }); right.list.forEach((m) => { m.opacity = mix(1, 0.42, k); m.depthWrite = k < 0.5; }); v.marks.forEach((m) => { m.t.visible = k > 0.985; });
      }
      plane.visible = k < 0.9; pm.opacity = 0.2 * (1 - k); em.opacity = 1 - k; names.forEach(([n, n2], i) => { n.visible = st.sub === 'chiral' && k < 0.3; n2.visible = st.sub === 'same' && k < 0.3; n.position.set((i ? 1 : -1) * D, -1.75, 0); n2.position.copy(n.position); });
      if (st.k === goal) return false;
    },
    anchors: { carbon: () => now().left.C.getWorldPosition(w).clone(), H: pos(0), Br: pos(1), Cl: pos(2), F: (st) => (st.sub === 'chiral' ? pos(3)() : null), mirror: (st) => (st.k < 0.5 ? [0, 1.6, 0] : null) }
  };
}

const HALF = 0.67, CCl = 122 * RAD, CH = 120 * RAD;
async function buildAlkene(kit, s, { dark }) {
  const c = chemKit(kit, dark), root = kit.root, X = new THREE.Vector3(1, 0, 0), stick = kit.mat(dark ? '#9AA3B2' : '#8A93A3', { roughness: 0.5 });
  // sx = −1: nửa trái đứng yên; +1: nửa phải quay quanh trục C=C (góc 0 là cis)
  const half = (sx, ghost) => { const g = new THREE.Group(); root.add(g); const cl = [sx * (HALF - Math.cos(CCl) * 1.72), Math.sin(CCl) * 1.72, 0], h = [sx * (HALF - Math.cos(CH) * 1.08), -Math.sin(CH) * 1.08, 0], C = [sx * HALF, 0, 0], see = (col) => (ghost ? kit.mat(col, { transparent: true, opacity: 0.38, depthWrite: false, side: THREE.FrontSide }) : undefined), id = (p) => (ghost ? null : p);
    c.rod(id('cc'), C, cl, 0.085, ghost ? see('#8A93A3') : stick, g); c.rod(id('cc'), C, h, 0.085, ghost ? see('#8A93A3') : stick, g); if (!ghost) c.atom('cc', 'C', C, { parent: g }); return { g, cl: c.atom(id('hi'), 'Cl', cl, { parent: g, mat: see(EL.Cl[0]), letter: !ghost }), h: c.atom(id('lo'), 'H', h, { parent: g, mat: see(EL.H[0]), letter: !ghost }) }; };
  const left = half(-1), right = half(1), ghost = half(1, true); c.rod('cc', [-HALF, 0, 0], [HALF, 0, 0], 0.09, stick);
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

const chem = (en, vi, r, role, trap) => P(en, vi, role, `Số hiệu nguyên tử ${r}`, trap);
const ALK = {
  cis: ['cis-1,2-đicloeten', 'cis-1,2-Dichloroethene', '1,90 D', '≈ 60 °C', 'Hai Cl ở cùng phía. Hai lưỡng cực C–Cl cộng lại nên phân tử phân cực và sôi ở nhiệt độ cao hơn.', 'Same side: dipoles add, so cis is polar and boils higher.', 'Cis phân cực hơn nên SÔI cao hơn. Trans xếp khít hơn nên thường NÓNG CHẢY cao hơn. Đề hay đảo hai ý này.'],
  trans: ['trans-1,2-đicloeten', 'trans-1,2-Dichloroethene', '0 D', '≈ 48 °C', 'Hai Cl ở hai phía đối nhau. Hai lưỡng cực triệt tiêu nên phân tử không phân cực dù có liên kết C–Cl phân cực.', 'Opposite sides: dipoles cancel, so trans is non-polar.', 'Cis và trans là hai CHẤT khác nhau, không phải hai cấu dạng: muốn đổi phải phá liên kết π.'],
  none: ['Liên kết π đang bị phá', 'π bond breaking', 'n/a', 'n/a', 'Khi quay, hai obitan p lệch nhau nên hết xen phủ. Ở 90° liên kết π mất hẳn. Cần khoảng 270 kJ/mol, nhiệt độ phòng không đủ.', 'At 90° the p orbitals no longer overlap: the π bond is gone.', 'C–C đơn quay tự do nên không có cis–trans. C=C thì không quay được.']
};
export default {
  id: 'stereo', title: 'Đồng phân lập thể 3D', en: 'Chirality & Cis–Trans', source: [], tail: '', band: true,
  defaults: { sub: 'chiral', ov: false, k: 0, spin: 0, iso: 'cis', seen: 'cis', goal: null, tw: 0, moved: 0, ghost: false, dip: true },
  views: [
    { id: 'chiral', vi: 'Đối quang', en: 'Enantiomers', build: buildChiral, part: 'carbon', parts: ['carbon', 'Br', 'Cl', 'F', 'H', 'mirror'], labels: () => ['carbon', 'mirror'] },
    { id: 'alkene', vi: 'Cis – Trans', en: 'Geometric isomers', build: buildAlkene, part: 'cc', parts: ['cc', 'pi', 'hi', 'lo', 'net'], labels: () => ['cc', 'pi', 'hi', 'lo', 'net'] }
  ],
  controls: [
    { view: 'chiral', type: 'range', id: 'spin', vi: 'Xoay từng phân tử', min: -180, max: 180, step: 1, stops: true, fmt: (v) => `${String(v).replace('-', '−')}°` },
    { view: 'chiral', type: 'seg', id: 'sub', vi: 'Chất', options: [['chiral', 'CHFClBr', '4 different groups'], ['same', 'CH₂ClBr', '2 identical H']] }, { view: 'chiral', type: 'toggle', id: 'ov', vi: 'Chồng hai phân tử' },
    { view: 'alkene', type: 'range', id: 'tw', vi: 'Thử xoay quanh C=C', min: 0, max: 180, step: 1, stops: true, fmt: (v) => `${Math.round(v)}°` },
    { view: 'alkene', type: 'seg', id: 'iso', vi: 'Đồng phân', anim: true, options: [['cis', 'Cis', 'Z · same side'], ['trans', 'Trans', 'E · opposite sides']] }, { view: 'alkene', type: 'toggle', id: 'ghost', vi: 'Chồng đồng phân kia', plain: true, when: (s) => s.iso !== 'none' }, { view: 'alkene', type: 'toggle', id: 'dip', vi: 'Lưỡng cực', plain: true }
  ],
  legend: { chiral: [[EL.Br[0], 'Br'], [EL.Cl[0], 'Cl'], [EL.F[0], 'F'], ['#CFC8B8', 'H'], [EL.C[0], 'C']], alkene: [[EL.Cl[0], 'Cl'], ['#CFC8B8', 'H'], [HUE.pi, 'π'], [HUE.net, 'Lưỡng cực tổng · Net dipole']] },
  status(view, s) {
    if (view === 'alkene') { const a = ALK[s.iso === 'none' || s.goal !== null ? 'none' : s.iso]; return { vi: a[0], en: a[1], rows: [['Góc xoay C=C', `${Math.round(s.tw)}°`], ['Xen phủ p–p', `${Math.round(Math.abs(Math.cos(s.tw * RAD)) * 100)}%`], ['Momen lưỡng cực', a[2]], ['Nhiệt độ sôi', a[3]]], text: `${a[4]}</p><p lang="en">${a[5]}`, trap: a[6] }; }
    const ch = s.sub === 'chiral', on = s.k > 0.98, l = cip(SETS[s.sub], DIRS), r = cip(SETS[s.sub], DIRS.map(mirror));
    return { vi: ch ? (on ? 'Không chồng khít được' : 'Hai chất đối quang') : on ? 'Chồng khít hoàn toàn' : 'Phân tử không bất đối', en: ch ? (on ? 'Non-superimposable' : 'Enantiomers') : on ? 'Superimposable: same molecule' : 'Achiral', rows: [['Nhóm khác nhau trên C', ch ? '4 / 4' : '3 / 4'], ['Cấu hình', ch ? `${l} và ${r}` : 'không có R/S'], ['Quang hoạt', ch ? 'có' : 'không'], ['Vị trí trùng khi chồng', ch ? '2 / 4' : '4 / 4']],
      text: ch ? (on ? 'Đã khớp C, H và Br thì Cl và F lại nằm đổi chỗ. Xoay cách nào cũng còn ít nhất hai nhóm sai vị trí.</p><p lang="en">However you turn it, at least two groups end up swapped.' : 'Cacbon nối với 4 nhóm khác nhau nên phân tử và ảnh gương là hai chất khác nhau, như bàn tay trái và tay phải.</p><p lang="en">Four different groups: the molecule and its mirror image are different.') : 'Hai nhóm H giống nhau nên phân tử có mặt phẳng đối xứng. Xoay ảnh gương là trùng khít với phân tử ban đầu.</p><p lang="en">Two identical groups give a mirror plane, so the image is the same molecule.',
      trap: ch ? 'Hai chất đối quang có CÙNG nhiệt độ sôi, độ tan, momen lưỡng cực. Chúng chỉ khác chiều quay ánh sáng phân cực và cách phản ứng với chất bất đối khác, như enzyme.' : 'Chỉ cần hai nhóm trên C giống nhau là C đó không bất đối. Nhìn kĩ CH₂, CH₃, C=C: không bao giờ là C bất đối.' };
  },
  parts: {
    carbon: P('Stereocentre (C*)', 'Cacbon bất đối', 'Cacbon sp³ nối với bốn nhóm. Khi cả bốn nhóm khác nhau, nó là tâm lập thể.', 'n tâm → tối đa 2ⁿ đồng phân', 'Glyxin (H₂N–CH₂–COOH) là amino axit duy nhất trong 20 loại chuẩn không có C bất đối.'),
    Br: chem('Bromine (priority 1)', 'Nhóm Br', 35, 'Ưu tiên cao nhất theo quy tắc CIP vì có số hiệu nguyên tử lớn nhất.', 'CIP xếp theo SỐ HIỆU NGUYÊN TỬ của nguyên tử gắn trực tiếp, không theo kích thước nhóm.'),
    Cl: chem('Chlorine (priority 2)', 'Nhóm Cl', 17, 'Ưu tiên thứ hai. Đọc theo chiều Br → Cl → F để gán R hoặc S.', 'Đổi chỗ hai nhóm bất kì thì R thành S.'),
    F: chem('Fluorine (priority 3)', 'Nhóm F', 9, 'Ưu tiên thứ ba. F và Cl là hai nhóm bị đổi chỗ khi chồng ảnh gương.', 'F âm điện nhất, nhưng độ âm điện không quyết định thứ tự CIP.'),
    H: chem('Hydrogen (lowest)', 'Nhóm H', 1, 'Ưu tiên thấp nhất. Khi gán R/S phải nhìn từ phía đối diện với H.', 'Nếu H hướng về phía người nhìn thì kết quả đọc được phải đảo ngược.'),
    mirror: P('Mirror plane', 'Mặt gương', 'Mỗi nguyên tử bên trái có một nguyên tử bên phải cách gương đúng bằng khoảng cách đó.', 'x → −x', 'R/S là quy ước đặt tên, KHÔNG cho biết chất quay ánh sáng sang phải (+) hay trái (−).'),
    cc: P('C=C double bond', 'Liên kết đôi C=C', 'Một liên kết σ nằm trên trục và một liên kết π ở hai phía. Hai C và bốn nguyên tử gắn vào nằm trên cùng mặt phẳng.', '1 σ + 1 π · 1,34 Å', 'Có cis–trans khi MỖI C của C=C mang hai nhóm khác nhau. CH₂=CHCl không có.'),
    pi: P('π bond', 'Liên kết π', 'Hai obitan p phải song song mới xen phủ. Kéo thanh xoay để thấy đám mây π mờ dần rồi mất ở 90°.', '≈ 270 kJ/mol', 'Chính liên kết π cản sự quay, không phải liên kết σ.'),
    hi: P('Chlorine (higher priority)', 'Nhóm Cl', 'Nhóm ưu tiên cao hơn trên mỗi C. Cùng phía là Z, khác phía là E.', 'Z = cùng phía · E = khác phía', 'Cis/trans so sánh nhóm GIỐNG nhau; E/Z so sánh nhóm ƯU TIÊN. Hai cách gọi không phải lúc nào cũng trùng.'),
    lo: P('Hydrogen', 'Nhóm H', 'Nhóm ưu tiên thấp hơn trên mỗi C.', 'C–H 1,08 Å', 'Axit béo không no trong tự nhiên chủ yếu là CIS: mạch gấp khúc nên dầu lỏng ở nhiệt độ phòng.'),
    net: P('Net dipole', 'Lưỡng cực tổng', 'Tổng vectơ hai lưỡng cực C–Cl. Lớn nhất ở cis, bằng 0 ở trans.', 'cis 1,90 D · trans 0 D', 'Muốn biết phân tử có phân cực không thì phải xét HÌNH DẠNG, không chỉ liên kết.')
  },
  note: 'Cảnh đối quang dùng bốn quả cầu bằng nhau và liên kết dài bằng nhau để dễ so sánh vị trí. Cảnh cis–trans dựng theo độ dài và góc liên kết xấp xỉ thực nghiệm; mức xen phủ lấy theo |cos θ|, là mô hình đơn giản cho obitan p. Từ 90° trở đi hai obitan p xen phủ lại với chiều kia để tạo đồng phân còn lại.'
};
