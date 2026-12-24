// Hóa 3D · 1 — Hình học phân tử VSEPR, lai hóa và phân cực. Số liệu ở ../data/chem/molecules.js, tính toán ở ./lib/vsepr-math.js.
import { THREE, V } from '../bio3d/engine.js';
import { chemKit, EL, HUE, P, vn } from './kit.js';
import { MOLS } from '../data/chem/molecules.js';
import { domains, shapeOf, sigmaPi, bondDipoles, netDipole, isPolar, unit, HYB, ELECTRON_GEOMETRY } from './lib/vsepr-math.js';
import { drill } from './lib/drill.js';
import { ballStick } from './flat.js';

const BY = Object.fromEntries(MOLS.map((m) => [m.id, m])), muText = (m) => (isPolar(m) ? `μ = ${vn(m.mu)} D` : 'μ = 0');
const REPEL = 'LP–LP > LP–BP > BP–BP';
const egText = (m, lang) => { const d = domains(m), g = ELECTRON_GEOMETRY[d.sn]; return `${g[lang === 'en' ? 1 : 0]} (${d.bp} + ${d.lp})${m.shape ? (lang === 'en' ? ' at each C' : ' quanh mỗi C') : ''}`; };
const deltas = (m) => [...new Map(bondDipoles(m).map((d) => [d.from + d.to, `${d.from}→${d.to} Δ ${vn(d.de)}`])).values()].join(' · ');

const build = (mol) => async (kit, s, { dark }) => {
  const c = chemKit(kit, dark), id = (k) => `${mol.id}_${k}`, pos = mol.atoms.map((a) => V(a[1])), eye = V(mol.eye).normalize(), G = {}; // G: nhóm bật tắt
  for (const k of ['lone', 'ang', 'dip', 'pi', 'lewis', 'hyb']) { G[k] = new THREE.Group(); kit.root.add(G[k]); }
  const twoC = mol.atoms[1][0] === 'C', at = {};
  mol.atoms.forEach(([el, p], i) => c.atom(id(i === 0 || (twoC && el === 'C') ? 'center' : 'outer'), el, p));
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
  // obitan lai hóa trên nguyên tử trung tâm (và các C còn lại)
  const hm = c.cloud(HUE.hyb, 0.5), centers = mol.ring ? [0, 1, 2, 3, 4, 5] : twoC ? [0, 1] : [0];
  centers.forEach((i) => {
    const g = new THREE.Group(); g.position.copy(pos[i]); G.hyb.add(g);
    mol.bonds.filter((b) => b[0] === i || b[1] === i).forEach((b) => { const d = pos[b[0] === i ? b[1] : b[0]].clone().sub(pos[i]); c.lobe(id('hyb'), d, d.length() * 0.72, 0.25, hm, g); if (!at.hyb || (d.x > 0 && !mol.ring)) at.hyb = pos[i].clone().addScaledVector(d, 0.45).add(new THREE.Vector3(0, 0.15, 0.1)); });
    (mol.atoms[i][2] || []).forEach((d) => c.lobe(id('hyb'), d, 0.95, 0.25, hm, g));
  });
  if (mol.empty) { const em = kit.mat('#B9C2D0', { transparent: true, opacity: 0.36, depthWrite: false, side: THREE.FrontSide }); for (const y of [1, -1]) c.lobe(id('hyb'), [0, y, 0], 1.05, 0.3, em, G.hyb); at.hyb = new THREE.Vector3(0, 0.85, 0.1); }
  // góc liên kết: cung và hình quạt
  mol.angles.forEach(([i, k, j, label], n0) => {
    const O = pos[k], a = pos[i].clone().sub(O).normalize(), b = pos[j].clone().sub(O).normalize(), th = a.angleTo(b), n = th > 3.1 ? new THREE.Vector3(0, 0, 1) : a.clone().cross(b).normalize(), q = new THREE.Quaternion(), R = Math.min(0.72 + n0 * 0.16, pos[i].distanceTo(O) * 0.62), ps = Array.from({ length: 33 }, (_, t) => a.clone().applyQuaternion(q.setFromAxisAngle(n, (th * t) / 32)).multiplyScalar(R).add(O));
    kit.tube(id('angle'), ps, 0.022, kit.mat(HUE.angle), { seg: 48, sides: 8, parent: G.ang }); const f = new THREE.BufferGeometry(), v = []; for (let t = 0; t < 32; t++) v.push(...O.toArray(), ...ps[t].toArray(), ...ps[t + 1].toArray()); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.computeVertexNormals();
    kit.add(null, f, new THREE.MeshBasicMaterial({ color: HUE.angle, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), G.ang); at.angle = at.angle || ps[16]; c.text(label, 0.27, { color: dark ? '#8FE0B8' : '#17643F', pill: HUE.angle, lift: 0.3, parent: G.ang }).position.copy(O).addScaledVector(ps[16].clone().sub(O).normalize(), R + 0.2);
  });
  // lưỡng cực từng liên kết (dài theo Δ độ âm điện) và lưỡng cực tổng (hướng = tổng vectơ)
  bondDipoles(mol).forEach(({ plus, minus, de }) => {
    const a = pos[plus], b = pos[minus], u = b.clone().sub(a).normalize(), side = u.clone().cross(eye).normalize(); if (side.y < 0) side.negate();
    const mid = a.clone().lerp(b, 0.5).addScaledVector(side, mol.pi ? 0.3 : 0.33).addScaledVector(eye, mol.pi ? 0.5 : 0.1), h = Math.min(0.24 + de * 0.26, a.distanceTo(b) * 0.42); c.arrow(id('dipole'), de < 0.4 ? 0.022 : 0.032, HUE.bond, G.dip).point(mid.clone().addScaledVector(u, -h), mid.clone().addScaledVector(u, h)); if (!at.dipole) at.dipole = mid;
  });
  const below = new THREE.Vector3(0, 1, 0).addScaledVector(eye, -eye.y).normalize().multiplyScalar(-mol.r * 0.82).add(V(mol.at || [0, 0, 0])), ink = dark ? '#FFB08A' : '#A8350A';
  if (mol.net) {
    const d = V(unit(netDipole(mol))).multiplyScalar(0.8), from = V(mol.net).sub(d), to = V(mol.net).add(d);
    c.arrow(id('net'), 0.06, HUE.net, G.dip).point(from, to); at.net = from.clone().lerp(to, 0.6); c.text(muText(mol), 0.27, { color: ink, pill: HUE.net, parent: G.dip }).position.copy(V(mol.net)).add(new THREE.Vector3(0, -1.1, 0));
  } else c.text('Σμ ≈ 0', 0.09 * mol.r + 0.1, { color: ink, pill: HUE.net, parent: G.dip }).position.copy(below);
  const show = { center: () => pos[0], outer: () => pos[pos.length - 1], bond: () => at.bond, lone: (st) => st.lone && at.lone, angle: (st) => st.ang && at.angle, dipole: (st) => st.dip && at.dipole, net: (st) => st.dip && at.net, pi: (st) => st.pi && at.pi, hyb: (st) => st.hyb && at.hyb };
  return {
    cam: { eye: mol.eye, at: mol.at || [0, 0, 0], r: mol.r, rx: mol.rx || mol.r * 1.45 },
    update(st) { for (const k of ['lone', 'ang', 'dip', 'hyb', 'pi']) G[k].visible = st[k]; G.lewis.visible = !st.pi; },
    anchors: Object.fromEntries(Object.entries(show).map(([k, f]) => [id(k), (st) => f(st) || null]))
  };
};

// ---- Lời giải thích từng phần, ghép từ dữ liệu phân tử
const parts = {}, own = (m) => {
  const c = m.atoms[0][0], { sn, lp } = domains(m), hyb = HYB[sn], sp = sigmaPi(m), dip = bondDipoles(m), angles = m.angles.map((a) => a[3]).join(' · '), p = {};
  const outer = [...new Set(m.atoms.slice(1).map((a) => a[0]))].filter((e) => e !== c).join(', '), outerLone = m.atoms.slice(1).some((a) => (a[2] || []).length);
  p.center = P(`Central atom (${c})`, `Nguyên tử trung tâm ${c}`, `Số vùng electron quanh ${c} là ${sn}, ứng với lai hóa ${hyb}.`, `${hyb} · ${egText(m)}`, 'Đếm VÙNG electron, không đếm số liên kết: một liên kết đôi hay ba vẫn chỉ là một vùng.',
    `${c} has ${sn} electron domains, hence ${hyb} hybridisation.`, 'Count electron DOMAINS, not bonds: a double or triple bond is one domain.');
  p.outer = P(`Outer atoms (${outer})`, `Nguyên tử ngoài ${outer}`, `Các nguyên tử ngoài gắn vào ${c}; vị trí của chúng quyết định HÌNH PHÂN TỬ.`, deltas(m) || 'Δ = 0', 'Cặp electron tự do trên nguyên tử ngoài không quyết định hình dạng quanh nguyên tử trung tâm. H không bao giờ có cặp tự do.',
    `Their positions around ${c} define the MOLECULAR shape.`, 'Lone pairs on outer atoms do not set the shape around the centre. H never has a lone pair.');
  p.bond = P('Bonds', 'Liên kết', 'Liên kết đơn là σ (xen phủ trục). Liên kết đôi và ba thêm một hoặc hai liên kết π (xen phủ bên).', `${sp.sigma} σ + ${sp.pi} π`, 'Liên kết đơn = 1 σ; đôi = 1 σ + 1 π; ba = 1 σ + 2 π.', 'A single bond is σ (head-on overlap). Double and triple bonds add one or two π bonds (sideways overlap).', 'Single = 1 σ; double = 1 σ + 1 π; triple = 1 σ + 2 π.');
  p.angle = P('Bond angle', 'Góc liên kết', lp ? `Cặp electron tự do đẩy mạnh hơn cặp liên kết (${REPEL}) nên góc liên kết bị ép nhỏ lại so với góc lí tưởng.` : 'Các vùng electron đẩy nhau ra xa nhất có thể.', angles, `Thứ tự lực đẩy: ${REPEL}. Ví dụ CH₄ 109,5° → NH₃ 107° → H₂O 104,5°.`,
    lp ? `Lone pairs repel more than bonding pairs (${REPEL}), squeezing the angle below the ideal value.` : 'Electron domains move as far apart as possible.', `Repulsion order: ${REPEL}. CH₄ 109.5° → NH₃ 107° → H₂O 104.5°.`);
  if (dip.length) p.dipole = P('Bond dipole', 'Lưỡng cực liên kết', 'Mũi tên đi từ δ+ sang δ−; gạch ngang đánh dấu đầu dương. Độ dài theo hiệu độ âm điện.', deltas(m), isPolar(m) ? 'Phải cộng VECTƠ các lưỡng cực, không cộng độ lớn.' : 'Các mũi tên đối xứng triệt tiêu nhau: liên kết phân cực nhưng phân tử không phân cực.',
    'Arrows run from δ+ to δ−; the crossbar marks the positive end. Length follows the electronegativity difference.', isPolar(m) ? 'Add dipoles as VECTORS, not magnitudes.' : 'Symmetric arrows cancel: polar bonds, non-polar molecule.');
  p.hyb = P(m.empty ? 'sp² hybrids + empty p' : `${hyb} hybrid orbitals`, m.empty ? 'Obitan sp² và p trống' : `Obitan lai hóa ${hyb}`, m.empty ? 'Ba thùy trong mặt phẳng là obitan sp². Hai thùy nhạt thẳng đứng là obitan 2p trống, nơi nhận cặp electron của bazơ Lewis.' : 'Obitan lai hóa hướng theo hình của các vùng electron, mỗi thùy tạo một liên kết σ hoặc chứa một cặp tự do.', sn <= 4 ? { sp: '50% s · 50% p', 'sp²': '33% s · 67% p', 'sp³': '25% s · 75% p' }[hyb] : 'Quy ước học đường (có obitan d)',
    'Liên kết π KHÔNG do obitan lai hóa tạo ra, mà do obitan p (hoặc d) xen phủ bên.', m.empty ? 'Three in-plane sp² lobes; the faint vertical lobes are the empty 2p orbital that accepts a lone pair.' : 'Each hybrid points along an electron domain and holds a σ bond or a lone pair.', 'π bonds come from unhybridised p (or d) orbitals, not from hybrids.');
  if (lp || outerLone) p.lone = P('Lone pairs', 'Cặp electron tự do', lp ? `${c} có ${lp} cặp tự do. Chúng chỉ bị một hạt nhân hút nên phình rộng và đẩy mạnh hơn cặp liên kết.` : `${c} không có cặp tự do nên hình dạng đối xứng; cặp tự do chỉ nằm trên nguyên tử ngoài.`, `${lp} cặp trên ${c} · ${REPEL}`, 'Khi gọi tên HÌNH PHÂN TỬ chỉ nhìn vị trí các nguyên tử, không kể cặp tự do.',
    lp ? `${c} carries ${lp} lone pair(s): held by one nucleus, they spread out and repel more than bonding pairs.` : `${c} has no lone pair, so the shape stays symmetric.`, 'Name the MOLECULAR shape from atom positions only.');
  if (m.net) p.net = P('Net dipole', 'Lưỡng cực tổng', 'Tổng vectơ các lưỡng cực liên kết (cùng đóng góp của cặp tự do) khác 0, nên phân tử phân cực. Mũi tên chỉ về phía δ−.', muText(m), 'Đối xứng quyết định: liên kết phân cực mà không triệt tiêu thì phân tử phân cực.', 'The vector sum of bond dipoles (plus lone-pair contributions) is not zero, so the molecule is polar. The arrow points to δ−.', 'Symmetry decides: polar bonds that do not cancel give a polar molecule.');
  if (m.pi || m.ring) p.pi = P(m.ring ? 'Delocalised π ring' : 'π bond cloud', m.ring ? 'Vòng π giải tỏa' : 'Đám mây π', m.ring ? 'Sáu obitan p vuông góc với mặt phẳng vòng nhập lại thành hai vòng electron.' : 'Hai obitan p song song xen phủ bên. Mật độ electron nằm ở hai phía của trục, bằng 0 ngay trên trục.', m.ring ? '6 electron π, thỏa 4n + 2 với n = 1' : `${sp.pi} π`, m.ring ? 'Điều kiện thơm: vòng phẳng, liên hợp kín, có 4n + 2 electron π.' : 'Liên kết π yếu hơn σ nên bị phá trước trong phản ứng cộng.',
    m.ring ? 'Six p orbitals merge into two electron rings above and below the plane.' : 'Parallel p orbitals overlap sideways; electron density is zero on the bond axis.', m.ring ? 'Aromatic: planar, fully conjugated ring with 4n + 2 π electrons.' : 'A π bond is weaker than σ and breaks first in addition reactions.');
  Object.entries(p).forEach(([k, v]) => { parts[`${m.id}_${k}`] = v; }); return Object.keys(p);
};
const badges = {}, legend = {}, feynman = {}, anki = [], controls = [];
const views = MOLS.map((m) => {
  const keys = own(m), id = (k) => `${m.id}_${k}`, has = (k) => keys.includes(k), sp = sigmaPi(m), d = domains(m);
  badges[id('angle')] = () => m.angles.map((a) => a[3]).join(' · '); if (m.net) badges[id('net')] = () => `${vn(m.mu)} D`;
  const toggle = (tid, vi, en) => controls.push({ view: m.id, type: 'toggle', id: tid, vi, en, plain: true });
  if (has('lone')) toggle('lone', 'Cặp e tự do', 'Lone pairs');
  toggle('ang', 'Góc liên kết', 'Angles'); if (has('dipole')) toggle('dip', 'Lưỡng cực', 'Dipoles'); if (has('pi')) toggle('pi', 'Đám mây π', 'π cloud'); toggle('hyb', 'Obitan lai hóa', 'Hybrids');
  controls.push({ view: m.id, type: 'chart', id: `count_${m.id}`, vi: 'Đếm σ / π và lực đẩy', en: 'σ / π counter', draw: () => `<div class="h3-count"><span>σ = ${sp.sigma}</span><span>π = ${sp.pi}</span><span>SN = ${d.bp} + ${d.lp} = ${d.sn}</span></div><div class="h3-count"><span>${REPEL}</span></div>` });
  legend[m.id] = [...(has('lone') ? [[HUE.lone, 'Cặp e tự do · Lone pair']] : []), [HUE.angle, 'Góc · Angle'], ...(has('dipole') ? [[HUE.bond, 'Lưỡng cực liên kết · Bond dipole']] : []), ...(m.net ? [[HUE.net, 'Lưỡng cực tổng · Net dipole']] : []), ...(has('pi') ? [[HUE.pi, m.pi && m.pi.length > 1 ? 'π thứ nhất · 1st π' : 'π']] : []), ...(m.pi && m.pi.length > 1 ? [[HUE.pi2, 'π thứ hai · 2nd π']] : [])];
  feynman[m.id] = { q: [`Trong một câu: vì sao ${m.f} ${isPolar(m) ? 'phân cực' : 'không phân cực'}?`, `In one sentence: why is ${m.f} ${isPolar(m) ? 'polar' : 'non-polar'}?`], a: [m.text, m.ten] };
  anki.push([`${m.f} (${m.vi} · ${m.en}): số vùng e, lai hóa, hình dạng, góc, σ/π, phân cực?<br><i>Domains, hybridisation, shape, angle, σ/π, polarity?</i>`, `${d.bp} + ${d.lp} = ${d.sn} · ${HYB[d.sn]}<br>${shapeOf(m).join(' · ')} · ${m.angles.map((a) => a[3]).join(' / ')}<br>${sp.sigma} σ + ${sp.pi} π · ${isPolar(m) ? `phân cực / polar (${muText(m)})` : 'không phân cực / non-polar'}<br><b>⚠️ Bẫy IMAT:</b> ${m.trap}<br><i>${m.trapEn}</i>`, `IMAT Chemistry VSEPR ${m.id}`]);
  return { id: m.id, vi: m.f, en: HYB[d.sn], build: build(m), part: id('angle'), parts: keys.map(id), labels: () => ['center', 'outer', 'lone', 'angle', 'dipole', 'net', 'pi', 'hyb'].filter(has).map(id) };
});

const flatFallback = (s, view) => { const m = BY[view] || MOLS[0]; return ballStick(m.atoms.map(([el, pos]) => ({ pos, color: EL[el][0], ink: EL[el][2], r: EL[el][1], label: el })), m.bonds, m.eye, `${m.f}: ${shapeOf(m)[0]}`); };

export default {
  id: 'vsepr', code: 'Chem 3D.1', title: 'VSEPR, Lai hóa & Phân cực 3D', en: 'VSEPR, Hybridisation & Polarity', source: [], views, controls, legend, badges, parts, feynman, anki, tail: '', band: true, credit: 'Độ dài và góc theo thực nghiệm; cỡ nguyên tử và obitan là minh họa',
  drill: (n) => drill(MOLS, n), fallback: flatFallback,
  defaults: { lone: true, ang: true, dip: true, pi: true, hyb: false },
  status(view, s, lang) {
    const m = BY[view], d = domains(m), sp = sigmaPi(m), en = lang === 'en', sh = shapeOf(m);
    return { vi: `${m.f} · ${m.vi}`, en: m.en, rows: [[en ? 'Shape' : 'Hình phân tử', sh[en ? 1 : 0]], [en ? 'Electron domains' : 'Vùng electron', egText(m, lang)], [en ? 'Steric number' : 'Số vùng (SN)', String(d.sn)], [en ? 'Hybridisation' : 'Lai hóa', HYB[d.sn]], [en ? 'Bond angle' : 'Góc liên kết', m.angles.map((a) => a[3]).join(' · ')], [en ? 'σ bonds' : 'Liên kết σ', String(sp.sigma)], [en ? 'π bonds' : 'Liên kết π', String(sp.pi)], [en ? 'Dipole moment' : 'Momen lưỡng cực', muText(m)], [en ? 'Molecule' : 'Phân tử', isPolar(m) ? (en ? 'polar' : 'phân cực') : en ? 'non-polar' : 'không phân cực']], text: m.text, textEn: m.ten, trap: m.trap, trapEn: m.trapEn };
  },
  note: 'Vị trí nguyên tử dựng theo độ dài liên kết và góc thực nghiệm. Quả cầu được thu nhỏ để thấy liên kết. Thùy obitan và đám mây π chỉ là hình minh họa, không phải mặt đẳng mật độ tính toán. Lai hóa sp³d, sp³d² và nối đôi ở SO₂ là quy ước học đường. Mũi tên lưỡng cực liên kết dài theo hiệu độ âm điện Pauling; momen lưỡng cực tổng là số đo ở pha khí.'
};
