// Lập thể thuần: quy tắc CIP, chồng ảnh gương bằng phép quay thật (không lật), E/Z.
import { add, sub, mul, dot, cross, len, unit } from './vsepr-math.js';

export const mirror = ([x, y, z]) => [-x, y, z];
// ranks: 4 số, lớn = ưu tiên cao. Nhìn từ phía đối diện nhóm thấp nhất, 1→2→3 cùng chiều kim đồng hồ là R
export function cip(ranks, dirs) {
  if (new Set(ranks).size < 4) return null;
  const o = ranks.map((r, i) => [r, dirs[i]]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  return dot(cross(sub(o[0], o[3]), sub(o[1], o[3])), sub(o[2], o[3])) > 0 ? 'S' : 'R';
}
export const apply = (m, v) => m.map((row) => dot(row, v));
const basis = (a, b) => { const x = unit(a), z = unit(cross(x, b)); return [x, cross(z, x), z]; };
// Phép quay đưa khung (a1, a2) trùng khung (b1, b2): R = Σ b_k a_kᵀ
function rotation(a1, a2, b1, b2) {
  const A = basis(a1, a2), B = basis(b1, b2);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => A.reduce((t, a, k) => t + B[k][i] * a[j], 0)));
}
// atoms: [{ el, pos }]. Tìm phép quay làm ảnh gương trùng được nhiều vị trí nhất với phân tử gốc
export function superpose(atoms) {
  const centre = mul(atoms.reduce((s, a) => add(s, a.pos), [0, 0, 0]), 1 / atoms.length);
  const orig = atoms.map((a) => ({ el: a.el, p: sub(a.pos, centre) })), img = atoms.map((a) => ({ el: a.el, p: sub(mirror(a.pos), mirror(centre)) }));
  const usable = (list, i, j) => len(list[i].p) > 0.1 && len(cross(list[i].p, list[j].p)) > 0.1;
  let best = null;
  for (let i = 0; i < img.length; i++) for (let j = 0; j < img.length; j++) {
    if (i === j || !usable(img, i, j)) continue;
    for (let k = 0; k < orig.length; k++) for (let l = 0; l < orig.length; l++) {
      if (k === l || orig[k].el !== img[i].el || orig[l].el !== img[j].el || !usable(orig, k, l)) continue;
      if (Math.abs(len(img[i].p) - len(orig[k].p)) > 0.05 || Math.abs(len(img[j].p) - len(orig[l].p)) > 0.05 || Math.abs(dot(img[i].p, img[j].p) - dot(orig[k].p, orig[l].p)) > 0.1) continue;
      const R = rotation(img[i].p, img[j].p, orig[k].p, orig[l].p);
      // hits[n]: nguyên tử gốc thứ n có nguyên tử ảnh cùng loại nằm đè lên không
      const moved = img.map((a) => ({ el: a.el, p: apply(R, a.p) })), over = orig.map((o) => moved.find((m) => len(sub(m.p, o.p)) < 0.2));
      const hits = orig.map((o, n) => !!over[n] && over[n].el === o.el), score = hits.filter(Boolean).length;
      if (!best || score > best.score) best = { R, score, hits, over: over.map((m) => (m ? m.el : null)), centre };
    }
  }
  return { ...best, superimposable: best.score === atoms.length };
}
// Alken: mỗi C có hai nhóm [{ z: số hiệu nguyên tử, pos }]; so nhóm ưu tiên cao của hai C
export function ez(left, right) {
  const top = (g) => (g[0].z === g[1].z ? null : g[0].z > g[1].z ? g[0] : g[1]), a = top(left), b = top(right);
  return a && b ? (Math.sign(a.pos[1]) === Math.sign(b.pos[1]) ? 'Z' : 'E') : null;
}
