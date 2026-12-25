// Mạch một chiều lí tưởng dạng cây nối tiếp/song song. Điện trở 0 = bị nối tắt, Infinity = hở.
const leaf = (id) => ({ id });
export function tree(layout, three) {
  if (layout === 'series') return { s: ['R1', 'R2', ...(three ? ['R3'] : [])].map(leaf) };
  if (layout === 'parallel') return { p: ['R1', 'R2', ...(three ? ['R3'] : [])].map(leaf) };
  return { s: [leaf('R1'), { p: [leaf('R2'), leaf('R3')] }] };
}
export function req(node, R) {
  if (node.id) return R[node.id];
  const rs = (node.s || node.p).map((n) => req(n, R));
  if (node.s) return rs.reduce((a, b) => a + b, 0);
  if (rs.some((r) => r === 0)) return 0;
  const g = rs.reduce((a, r) => a + 1 / r, 0);
  return g ? 1 / g : Infinity;
}
function spread(node, R, V, I, out) {
  if (node.id) { out[node.id] = { V, I, P: Number.isFinite(I) ? V * I : 0 }; return; }
  const kids = node.s || node.p, rs = kids.map((n) => req(n, R));
  if (node.p) {
    const shorted = rs.filter((r) => r === 0).length;
    kids.forEach((n, i) => spread(n, R, V, shorted ? (rs[i] === 0 ? I / shorted : 0) : V / rs[i], out));
    return;
  }
  const opens = rs.filter((r) => r === Infinity).length;
  kids.forEach((n, i) => spread(n, R, opens ? (rs[i] === Infinity ? V / opens : 0) : I * rs[i], opens ? 0 : I, out));
}
// o: { layout, three, U, R1, R2, R3, main: công tắc chính đóng, s2: nhánh R2 đóng, short: nối tắt R2 }
export function solveCircuit(o) {
  const t = tree(o.layout, o.three);
  // S₂ mắc nối tiếp với đèn R₂, dây tắt chỉ nối hai đầu đèn: S₂ mở thì cả nhánh vẫn hở
  const R = { R1: o.R1, R2: o.s2 === false ? Infinity : o.short ? 0 : o.R2, R3: o.R3 };
  const Req = req(t, R), open = o.main === false || Req === Infinity, dead = !open && Req === 0;
  const I = open ? 0 : dead ? Infinity : o.U / Req;
  const each = {};
  if (o.main === false || dead) { // công tắc chính mở: toàn bộ U rơi trên chỗ hở; đoản mạch: hiệu điện thế nguồn sụp về 0
    Object.keys(R).forEach((k) => { each[k] = { V: 0, I: 0, P: 0 }; });
    if (dead) each.R2.I = o.short ? Infinity : 0;
  } else spread(t, R, o.U, I, each);
  // nhánh R₂ bị nối tắt: dòng đi qua dây tắt (bypass), đèn R₂ không có dòng
  let bypass = 0;
  if (o.short) { bypass = each.R2.I; each.R2 = { V: 0, I: 0, P: 0 }; }
  return { bypass, Req, I, open, dead, P: open || dead ? 0 : o.U * I, each, R };
}
const f = (x) => (x === Infinity ? '∞' : String(Math.round(x * 100) / 100).replace('.', ','));
const SUB = { R1: 'R₁', R2: 'R₂', R3: 'R₃' };
// Các bước gộp điện trở, từ trong ra ngoài
export function steps(o) {
  const R = { R1: o.R1, R2: o.s2 === false ? Infinity : o.short ? 0 : o.R2, R3: o.R3 }, out = [];
  if (o.s2 === false) out.push('Nhánh R₂ hở → R₂ = ∞');
  else if (o.short) out.push('R₂ bị dây dẫn nối tắt → R₂ = 0');
  const walk = (n, root) => {
    if (n.id) return { name: SUB[n.id], val: R[n.id] };
    const kids = (n.s || n.p).map((k) => walk(k)), val = req(n, R), names = kids.map((k) => k.name), vals = kids.map((k) => f(k.val));
    const name = root ? 'R_eq' : `R${kids.map((k) => k.name.slice(1)).join('')}`;
    if (n.s) out.push(`${name} = ${names.join(' + ')} = ${vals.join(' + ')} = ${f(val)} Ω`);
    else if (kids.some((k) => k.val === 0)) out.push(`${name} = ${names.join(' ∥ ')} = 0 Ω (dòng đi hết qua dây tắt)`);
    else out.push(`1/${name} = ${names.map((x) => `1/${x}`).join(' + ')} = ${vals.map((v) => `1/${v}`).join(' + ')} → ${name} = ${f(val)} Ω`);
    return { name, val };
  };
  walk(tree(o.layout, o.three), true);
  return out;
}
