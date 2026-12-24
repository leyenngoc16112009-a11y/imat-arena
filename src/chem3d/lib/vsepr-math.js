// Hóa học thuần cho VSEPR: dựng tọa độ, đếm vùng electron, σ/π, lưỡng cực. Không phụ thuộc three.js hay DOM.
export const EN = { H: 2.2, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, P: 2.19, S: 2.58, Cl: 3.16, Br: 2.96 }; // thang Pauling
const RAD = Math.PI / 180;
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const mul = (a, k) => a.map((v) => v * k);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(...a);
export const unit = (a) => mul(a, 1 / (len(a) || 1));
export const angle = (a, o, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(a, o)), unit(sub(b, o)))))) / RAD;

export const flat = (deg) => [Math.cos(deg * RAD), 0, Math.sin(deg * RAD)];
const dir = (az, down) => [Math.sin(down) * Math.sin(az), -Math.cos(down), Math.sin(down) * Math.cos(az)];
// Ba liên kết xòe đều quanh trục −y, góc giữa hai liên kết bất kì bằng a (độ)
export const tripod = (a, turn = 0) => { const t = Math.asin(Math.sqrt((1 - Math.cos(a * RAD)) / 1.5)); return [0, 1, 2].map((i) => dir((i * 2 * Math.PI) / 3 + turn, t)); };
// Ba cặp electron tự do của một nguyên tử đầu mút, xếp tứ diện quanh trục liên kết
export const caps = (d) => {
  const u = unit(d), a = unit(cross([0.3, 0.8, 0.5], u)), b = cross(u, a);
  return [0, 1, 2].map((i) => { const t = (i * 2 * Math.PI) / 3; return add(add(mul(u, 0.33), mul(a, 0.94 * Math.cos(t))), mul(b, 0.94 * Math.sin(t))); });
};

// Số liệu của nguyên tử trung tâm (atoms[0])
export function domains(mol) {
  const lp = (mol.atoms[0][2] || []).length, bp = mol.bonds.filter(([i, j]) => i === 0 || j === 0).length;
  return { bp, lp, sn: bp + lp };
}
export const HYB = { 2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²' };
export const ELECTRON_GEOMETRY = { 2: ['thẳng', 'linear'], 3: ['tam giác phẳng', 'trigonal planar'], 4: ['tứ diện', 'tetrahedral'], 5: ['lưỡng tháp tam giác', 'trigonal bipyramidal'], 6: ['bát diện', 'octahedral'] };
export const SHAPES = {
  '2,0': ['Thẳng', 'Linear'], '3,0': ['Tam giác phẳng', 'Trigonal planar'], '3,1': ['Gấp khúc (chữ V)', 'Bent'], '4,0': ['Tứ diện', 'Tetrahedral'],
  '4,1': ['Chóp tam giác', 'Trigonal pyramidal'], '4,2': ['Gấp khúc (chữ V)', 'Bent'], '5,0': ['Lưỡng tháp tam giác', 'Trigonal bipyramidal'], '6,0': ['Bát diện', 'Octahedral']
};
export const shapeOf = (mol) => { if (mol.shape) return mol.shape; const d = domains(mol); return SHAPES[`${d.sn},${d.lp}`]; };
export function sigmaPi(mol) {
  return mol.bonds.reduce((t, [, , n]) => ({ sigma: t.sigma + 1, pi: t.pi + n - 1 }), { sigma: 0, pi: 0 });
}
// Lưỡng cực từng liên kết: vectơ đi từ δ+ sang δ−, độ lớn bằng Δ độ âm điện
export function bondDipoles(mol) {
  const out = [];
  mol.bonds.forEach(([i, j]) => {
    const [a, b] = [mol.atoms[i][0], mol.atoms[j][0]]; if (a === b) return;
    const [plus, minus] = EN[a] < EN[b] ? [i, j] : [j, i], de = Math.abs(EN[a] - EN[b]);
    out.push({ plus, minus, de, from: mol.atoms[plus][0], to: mol.atoms[minus][0], vec: mul(unit(sub(mol.atoms[minus][1], mol.atoms[plus][1])), de) });
  });
  return out;
}
export const netDipole = (mol) => bondDipoles(mol).reduce((s, d) => add(s, d.vec), [0, 0, 0]);
export const isPolar = (mol) => mol.mu > 0;
