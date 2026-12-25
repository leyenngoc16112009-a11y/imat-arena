// Hình học khối (thuần toán, không DOM, không three.js): công thức đúng, đỉnh/mặt, khai triển, thiết diện.
// Hệ trục: y thẳng đứng, khối nằm giữa gốc O. Mặt = đa giác lồi (mảng điểm [x,y,z]).
import { ex, frac, sqrt, PI, INV_PI } from './exact.js';

const TAU = Math.PI * 2, N = 48;
const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const mulv = (p, k) => [p[0] * k, p[1] * k, p[2] * k];
const ring = (r, y, n = N, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [r * Math.sin(a), y, r * Math.cos(a)]; });
const loop = (p) => p.map((v, i) => [v, p[(i + 1) % p.length]]);
const chain = (p) => p.slice(1).map((v, i) => [p[i], v]);

// Lăng trụ / chóp / chóp cụt tổng quát từ đa giác đáy và đa giác đỉnh
function prismLike(base, top, { smooth = false } = {}) {
  const n = base.length, faces = [base, ...(top.length > 1 ? [top] : [])], edges = [...loop(base), ...(top.length > 1 ? loop(top) : [])];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push(top.length > 1 ? [base[i], base[j], top[j], top[i]] : [base[i], base[j], top[0]]);
    if (!smooth || i % (n / 4) === 0) edges.push([base[i], top[top.length > 1 ? i : 0]]);
  }
  return { faces, edges };
}

// Hộp chữ nhật mở ra quanh mặt trước; t: 0 đóng → 1 trải phẳng
export function boxNet(w, h, d, t) {
  const x = w / 2, y = h / 2, z = d / 2, f = (t * Math.PI) / 2, s = Math.sin(f), c = Math.cos(f);
  const front = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  const flap = (p, q, dir, len) => [p, q, add(q, mulv(dir, len)), add(p, mulv(dir, len))];
  const right = flap(front[1], front[2], [s, 0, -c], d);
  const psi = -Math.PI / 2 + t * Math.PI;
  const faces = [
    front, right,
    flap(front[0], front[3], [-s, 0, -c], d),
    flap(front[3], front[2], [0, s, -c], d),
    flap(front[0], front[1], [0, -s, -c], d),
    flap(right[3], right[2], [Math.sin(psi), 0, -Math.cos(psi)], w)
  ];
  return { faces, edges: faces.flatMap(loop) };
}

// Trụ: mặt xung quanh duỗi thành hình chữ nhật 2πr × h, hai đáy lật lên/xuống
export function cylinderNet(r, h, t) {
  const y = h / 2, rho = t > 0.999 ? Infinity : r / (1 - t);
  const at = (s, yy) => (Number.isFinite(rho) ? [rho * Math.sin(s / rho), yy, r - rho * (1 - Math.cos(s / rho))] : [s, yy, r]);
  const ss = Array.from({ length: N + 1 }, (_, i) => -Math.PI * r + (i / N) * TAU * r);
  const faces = ss.slice(1).map((s, i) => [at(ss[i], -y), at(s, -y), at(s, y), at(ss[i], y)]);
  const f = (t * Math.PI) / 2;
  const disk = (yy, sign) => {
    const dir = [0, sign * Math.sin(f), -Math.cos(f)], c = add([0, yy, r], mulv(dir, r));
    return Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return add(c, add(mulv(dir, -r * Math.cos(a)), [r * Math.sin(a), 0, 0])); });
  };
  const top = disk(y, 1), bot = disk(-y, -1);
  const edges = [...chain(ss.map((s) => at(s, y))), ...chain(ss.map((s) => at(s, -y))), [at(ss[0], -y), at(ss[0], y)], [at(ss[N], -y), at(ss[N], y)], ...loop(top), ...loop(bot)];
  return { faces: [...faces, top, bot], edges };
}

// Nón: mặt xung quanh mở thành quạt bán kính l, góc 2πr/l; đáy lật ra ngoài cung
export function coneNet(r, h, t) {
  const l = Math.hypot(r, h), al = Math.asin(r / l), be = al + t * (Math.PI / 2 - al), apex = [0, h / 2, 0];
  const g = [0, -h / l, r / l], axis = [0, -Math.cos(al - be), Math.sin(al - be)];
  const e1 = mulv(add(g, mulv(axis, -Math.cos(be))), 1 / Math.sin(be));
  const pt = (u) => { const psi = (u * Math.sin(al)) / Math.sin(be); return add(apex, mulv(add(mulv(axis, Math.cos(be)), add(mulv(e1, Math.sin(be) * Math.cos(psi)), [Math.sin(be) * Math.sin(psi), 0, 0])), l)); };
  const rim = Array.from({ length: N + 1 }, (_, i) => pt(-Math.PI + (i / N) * TAU));
  const phi = t * (Math.PI / 2 + al), dir = [0, -Math.sin(phi), -Math.cos(phi)], c = add([0, -h / 2, r], mulv(dir, r));
  const disk = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return add(c, add(mulv(dir, -r * Math.cos(a)), [r * Math.sin(a), 0, 0])); });
  const faces = [...rim.slice(1).map((p, i) => [apex, rim[i], p]), disk];
  return { faces, edges: [...chain(rim), [apex, rim[0]], [apex, rim[N]], ...loop(disk)] };
}

function sphereMesh(R, c = [0, 0, 0]) {
  const lat = 16, at = (i, j) => { const p = -Math.PI / 2 + (i / lat) * Math.PI, a = (j / N) * TAU; return add(c, [R * Math.cos(p) * Math.sin(a), R * Math.sin(p), R * Math.cos(p) * Math.cos(a)]); };
  const faces = [];
  for (let i = 0; i < lat; i++) for (let j = 0; j < N; j++) faces.push([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]);
  const edges = [...loop(ring(R, c[1])), ...loop(ring(R, 0).map(([x, , z]) => add(c, [x, z, 0])))];
  return { faces, edges };
}

const slant = (x, h) => sqrt(x * x + h * h);
const sec = (name, pts, area) => ({ name, pts, area });
const circleSec = (r, y) => sec(['Hình tròn', 'Circle'], ring(r, y), PI.mul(r * r));
const rectPts = (w, y, d) => [[-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]];
const seg = (k, a, b) => ({ k, a, b });

// Mỗi khối: dims = [khoá, nhãn, min, max, mặc định]; calc(p) → số đo, đường phụ, mesh(t), section(u), axial()
export const SOLIDS = {
  cube: { vi: 'Lập phương', en: 'Cube', dims: [['a', 'Cạnh a', 1, 8, 4]], net: true, calc({ a }) {
    const h = a / 2;
    return { V: ex(a * a * a), Sxq: ex(4 * a * a), Stp: ex(6 * a * a), H: a,
      extra: [['d', 'Đường chéo khối d = a√3', sqrt(3 * a * a)]],
      lines: [seg('d', [-h, -h, h], [h, h, -h]), seg('a', [-h, -h, h], [h, -h, h])],
      mesh: (t = 0) => boxNet(a, a, a, t),
      section: (u) => sec(['Hình vuông', 'Square'], rectPts(a, -h + u * a, a), ex(a * a)),
      axial: () => sec(['Hình chữ nhật chéo a√2 × a', 'Diagonal rectangle'], [[-h, -h, h], [h, -h, -h], [h, h, -h], [-h, h, h]], sqrt(2).mul(a * a)) };
  } },
  box: { vi: 'Hộp chữ nhật', en: 'Rectangular prism', dims: [['a', 'Dài a', 1, 12, 3], ['b', 'Rộng b', 1, 12, 4], ['c', 'Cao c', 1, 12, 12]], net: true, calc({ a, b, c }) {
    const x = a / 2, y = c / 2, z = b / 2;
    return { V: ex(a * b * c), Sxq: ex(2 * c * (a + b)), Stp: ex(2 * (a * b + b * c + c * a)), H: c,
      extra: [['d', 'Đường chéo khối d = √(a²+b²+c²)', sqrt(a * a + b * b + c * c)]],
      lines: [seg('d', [-x, -y, z], [x, y, -z]), seg('a', [-x, -y, z], [x, -y, z]), seg('b', [x, -y, z], [x, -y, -z]), seg('c', [-x, -y, z], [-x, y, z])],
      mesh: (t = 0) => boxNet(a, c, b, t),
      section: (u) => sec(['Hình chữ nhật a × b', 'Rectangle'], rectPts(a, -y + u * c, b), ex(a * b)),
      axial: () => sec(['Hình chữ nhật chéo √(a²+b²) × c', 'Diagonal rectangle'], [[-x, -y, z], [x, -y, -z], [x, y, -z], [-x, y, z]], sqrt(a * a + b * b).mul(c)) };
  } },
  prism3: { vi: 'Lăng trụ đứng tam giác vuông', en: 'Right triangular prism', dims: [['a', 'Cạnh góc vuông a', 1, 12, 3], ['b', 'Cạnh góc vuông b', 1, 12, 4], ['h', 'Chiều cao h', 1, 12, 6]], calc({ a, b, h }) {
    const y = h / 2, d = slant(a, b), base = [[-a / 2, -y, b / 2], [a / 2, -y, b / 2], [-a / 2, -y, -b / 2]], top = base.map(([px, , pz]) => [px, y, pz]);
    const Sxq = d.add(a + b).mul(h);
    return { V: ex(a * b * h).mul(frac(1, 2)), Sxq, Stp: Sxq.add(a * b), H: h,
      extra: [['d', 'Cạnh huyền đáy d = √(a²+b²)', d]],
      lines: [seg('h', base[0], top[0]), seg('a', base[0], base[1]), seg('b', base[0], base[2]), seg('d', base[1], base[2])],
      mesh: () => prismLike(base, top),
      section: (u) => sec(['Tam giác bằng đáy', 'Triangle congruent to base'], base.map(([px, , pz]) => [px, -y + u * h, pz]), ex(a * b).mul(frac(1, 2))) };
  } },
  prism6: { vi: 'Lăng trụ lục giác đều', en: 'Regular hexagonal prism', dims: [['a', 'Cạnh đáy a', 1, 8, 3], ['h', 'Chiều cao h', 1, 12, 5]], calc({ a, h }) {
    const y = h / 2, base = ring(a, -y, 6), top = ring(a, y, 6), B = sqrt(3).mul(frac(3, 2)).mul(a * a);
    return { V: B.mul(h), Sxq: ex(6 * a * h), Stp: B.mul(2).add(6 * a * h), H: h,
      extra: [['B', 'Đáy B = 3√3a²/2', B]],
      lines: [seg('h', [0, -y, 0], [0, y, 0]), seg('r', [0, -y, 0], base[0]), seg('a', base[0], base[1])],
      mesh: () => prismLike(base, top),
      section: (u) => sec(['Lục giác đều', 'Regular hexagon'], ring(a, -y + u * h, 6), B) };
  } },
  pyr3: { vi: 'Chóp tam giác đều', en: 'Regular triangular pyramid', dims: [['a', 'Cạnh đáy a', 1, 12, 6], ['h', 'Chiều cao h', 1, 12, 4]], calc({ a, h }) {
    const y = h / 2, R = a / Math.sqrt(3), base = ring(R, -y, 3), apex = [0, y, 0], mid = mulv(add(base[1], base[2]), 0.5);
    const l = sqrt(h * h + (a * a) / 12), B = sqrt(3).mul(frac(1, 4)).mul(a * a), Sxq = l.mul(frac(3, 2)).mul(a);
    return { V: B.mul(h).mul(frac(1, 3)), Sxq, Stp: Sxq.add(B), H: h,
      extra: [['l', 'Trung đoạn l = √(h² + a²/12)', l], ['r', 'r nội tiếp đáy = a√3/6', sqrt(3).mul(a).mul(frac(1, 6))]],
      lines: [seg('h', [0, -y, 0], apex), seg('r', [0, -y, 0], mid), seg('l', mid, apex), seg('a', base[0], base[1])],
      mesh: () => prismLike(base, [apex]),
      section: (u) => sec(['Tam giác đều đồng dạng', 'Similar triangle'], ring(R * (1 - u), -y + u * h, 3), B.mul(ex((1 - u) ** 2))) };
  } },
  pyr4: { vi: 'Chóp tứ giác đều', en: 'Regular square pyramid', dims: [['a', 'Cạnh đáy a', 1, 12, 6], ['h', 'Chiều cao h', 1, 12, 4]], calc({ a, h }) {
    const y = h / 2, x = a / 2, base = rectPts(a, -y, a), apex = [0, y, 0], l = slant(x, h), Sxq = l.mul(2 * a);
    return { V: ex(a * a * h).mul(frac(1, 3)), Sxq, Stp: Sxq.add(a * a), H: h,
      extra: [['l', 'Trung đoạn l = √(h² + (a/2)²)', l], ['d', 'Cạnh bên √(h² + a²/2)', sqrt(h * h + (a * a) / 2)]],
      lines: [seg('h', [0, -y, 0], apex), seg('r', [0, -y, 0], [x, -y, 0]), seg('l', [x, -y, 0], apex), seg('d', base[1], apex), seg('a', base[0], base[1])],
      mesh: () => prismLike(base, [apex]),
      section: (u) => sec(['Hình vuông đồng dạng', 'Similar square'], rectPts(a * (1 - u), -y + u * h, a * (1 - u)), ex(a * a).mul(ex((1 - u) ** 2))),
      axial: () => sec(['Tam giác cân (mặt chéo)', 'Diagonal triangle'], [base[0], base[2], apex], sqrt(2).mul(a * h).mul(frac(1, 2))) };
  } },
  cyl: { vi: 'Trụ', en: 'Cylinder', dims: [['r', 'Bán kính r', 0.5, 8, 3], ['h', 'Chiều cao h', 1, 12, 4]], net: true, calc({ r, h }) {
    const y = h / 2, Sxq = PI.mul(2 * r * h);
    return { V: PI.mul(r * r * h), Sxq, Stp: Sxq.add(PI.mul(2 * r * r)), H: h,
      extra: [['d', 'Đường chéo thiết diện qua trục √(4r²+h²)', slant(2 * r, h)]],
      lines: [seg('h', [0, -y, 0], [0, y, 0]), seg('r', [0, -y, 0], [r, -y, 0]), seg('d', [-r, -y, 0], [r, y, 0])],
      mesh: (t = 0) => (t ? cylinderNet(r, h, t) : prismLike(ring(r, -y), ring(r, y), { smooth: true })),
      section: (u) => circleSec(r, -y + u * h),
      axial: () => sec(['Hình chữ nhật 2r × h', 'Rectangle 2r × h'], [[-r, -y, 0], [r, -y, 0], [r, y, 0], [-r, y, 0]], ex(2 * r * h)) };
  } },
  cone: { vi: 'Nón', en: 'Cone', dims: [['r', 'Bán kính r', 0.5, 8, 3], ['h', 'Chiều cao h', 0.5, 12, 4], ['l', 'Đường sinh l', 1, 14.5, 5]], net: true, calc({ r, h, l: given }) {
    const y = h / 2, l = slant(r, h), L = l ? l.num() : given, Sxq = l && PI.mul(r).mul(l);
    return { V: PI.mul(r * r * h).mul(frac(1, 3)), Sxq, Stp: Sxq.add(PI.mul(r * r)), H: h,
      extra: [['l', 'Đường sinh l = √(r² + h²)', l], ['θ', 'Góc quạt khai triển = 360°·r/l', (360 * r) / L]],
      lines: [seg('h', [0, -y, 0], [0, y, 0]), seg('r', [0, -y, 0], [r, -y, 0]), seg('l', [r, -y, 0], [0, y, 0])],
      mesh: (t = 0) => (t ? coneNet(r, h, t) : prismLike(ring(r, -y), [[0, y, 0]], { smooth: true })),
      section: (u) => circleSec(r * (1 - u), -y + u * h),
      axial: () => sec(['Tam giác cân cạnh bên l', 'Isosceles triangle'], [[-r, -y, 0], [r, -y, 0], [0, y, 0]], ex(r * h)) };
  } },
  frustum: { vi: 'Nón cụt', en: 'Conical frustum', dims: [['R', 'Đáy lớn R', 1, 8, 6], ['r', 'Đáy nhỏ r', 0.5, 8, 3], ['h', 'Chiều cao h', 1, 12, 4]], calc({ R, r, h }) {
    const y = h / 2, l = slant(R - r, h), Sxq = PI.mul(R + r).mul(l);
    return { V: PI.mul((R * R + R * r + r * r) * h).mul(frac(1, 3)), Sxq, Stp: Sxq.add(PI.mul(R * R + r * r)), H: h,
      extra: [['l', 'Đường sinh l = √(h² + (R−r)²)', l]],
      lines: [seg('h', [0, -y, 0], [0, y, 0]), seg('R', [0, -y, 0], [R, -y, 0]), seg('r', [0, y, 0], [r, y, 0]), seg('l', [R, -y, 0], [r, y, 0])],
      mesh: () => prismLike(ring(R, -y), ring(r, y), { smooth: true }),
      section: (u) => circleSec(R + (r - R) * u, -y + u * h),
      axial: () => sec(['Hình thang cân', 'Isosceles trapezoid'], [[-R, -y, 0], [R, -y, 0], [r, y, 0], [-r, y, 0]], ex((R + r) * h)) };
  } },
  sphere: { vi: 'Cầu', en: 'Sphere', dims: [['R', 'Bán kính R', 0.5, 8, 5]], calc({ R }) {
    const S = PI.mul(4 * R * R);
    return { V: PI.mul(R * R * R).mul(frac(4, 3)), Sxq: null, Stp: S, H: 2 * R, extra: [],
      lines: [seg('R', [0, 0, 0], [R, 0, 0])],
      mesh: () => sphereMesh(R),
      section: (u) => { const d = -R + 2 * R * u, rr = Math.max(0, R * R - d * d); return { ...circleSec(Math.sqrt(rr), d), area: PI.mul(ex(rr)), dist: Math.abs(d) }; },
      axial: () => sec(['Đường tròn lớn', 'Great circle'], ring(R, 0).map(([px, , pz]) => [px, pz, 0]), PI.mul(R * R)) };
  } }
};

// Hình lồng nhau: outer (kính mờ) + inner (đặc); ratio = V trong : V ngoài
const inside = (R) => SOLIDS.sphere.calc({ R });
export const NESTED = {
  sphereCube: { vi: 'Cầu nội tiếp lập phương', en: 'Sphere inscribed in cube', dims: [['a', 'Cạnh a', 1, 8, 6]], calc({ a }) {
    const o = SOLIDS.cube.calc({ a }), i = inside(a / 2);
    return { outer: o, inner: i, H: a, rel: 'r = a/2', names: ['Cầu', 'Lập phương'], ratio: PI.mul(frac(1, 6)), lines: [seg('r', [0, 0, 0], [a / 2, 0, 0])] };
  } },
  cubeSphere: { vi: 'Lập phương nội tiếp cầu', en: 'Cube inscribed in sphere', dims: [['R', 'Bán kính cầu R', 1, 8, 3]], calc({ R }) {
    const a = (2 * R) / Math.sqrt(3), side = sqrt(3).mul(frac(2, 3)).mul(R), h = a / 2;
    const i = { ...SOLIDS.cube.calc({ a }), V: side.mul(side).mul(side), Stp: side.mul(side).mul(6) };
    return { outer: inside(R), inner: i, H: 2 * R, rel: `a√3 = 2R → a = ${side}`, names: ['Lập phương', 'Cầu'], ratio: sqrt(3).mul(frac(2, 3)).mul(INV_PI), lines: [seg('R', [0, 0, 0], [h, h, -h]), seg('d', [-h, -h, -h], [h, h, h]), seg('a', [-h, -h, h], [h, -h, h])] };
  } },
  coneCyl: { vi: 'Nón trong trụ (1 : 3)', en: 'Cone in cylinder (1 : 3)', dims: [['r', 'Bán kính r', 0.5, 8, 3], ['h', 'Chiều cao h', 1, 12, 6]], calc(p) {
    const o = SOLIDS.cyl.calc(p), i = SOLIDS.cone.calc(p);
    return { outer: o, inner: i, H: p.h, rel: 'chung đáy r, chung chiều cao h', names: ['Nón', 'Trụ'], ratio: frac(1, 3), lines: i.lines };
  } },
  sphereCyl: { vi: 'Cầu trong trụ (Archimedes 2 : 3)', en: 'Sphere in cylinder (Archimedes 2 : 3)', dims: [['r', 'Bán kính r', 0.5, 6, 3]], calc({ r }) {
    const o = SOLIDS.cyl.calc({ r, h: 2 * r });
    return { outer: o, inner: inside(r), H: 2 * r, rel: 'h = 2r; S cầu : S toàn phần trụ cũng = 2 : 3', names: ['Cầu', 'Trụ'], ratio: frac(2, 3), lines: [seg('r', [0, 0, 0], [r, 0, 0]), seg('h', [0, -r, 0], [0, r, 0])] };
  } }
};

export const solidOf = (id) => SOLIDS[id] || NESTED[id];
export const defaults = (id) => Object.fromEntries(solidOf(id).dims.map(([k, , , , v]) => [k, v]));
// Nón: l và h ràng buộc nhau (l² = r² + h²)
export function setDim(id, p, k, v) {
  p[k] = v;
  if (id !== 'cone') return p;
  if (k === 'l') { p.l = Math.max(v, p.r + 0.1); p.h = Math.sqrt(p.l * p.l - p.r * p.r); } else p.l = Math.hypot(p.r, p.h);
  return p;
}
