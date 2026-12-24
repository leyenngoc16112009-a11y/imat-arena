// Cấu hình electron, số lượng tử, ion và nguyên tử khối trung bình. Hàm thuần, không đụng giao diện.
export const L = ['s', 'p', 'd', 'f'];
export const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d']; // Aufbau, đủ cho Z ≤ 36 và anion của chúng
export const SHELLS = ['K', 'L', 'M', 'N', 'O'];
const NOBLE = [['Kr', 36], ['Ar', 18], ['Ne', 10], ['He', 2]];
export const cap = (sub) => 2 * (2 * L.indexOf(sub[1]) + 1);
const byShell = (a, b) => Number(a[0]) - Number(b[0]) || L.indexOf(a[1]) - L.indexOf(b[1]);
export const SUP = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
export const chargeText = (q) => (!q ? '' : `${Math.abs(q) > 1 ? SUP(Math.abs(q)) : ''}${q > 0 ? '⁺' : '⁻'}`);

export function aufbau(n) {
  const occ = {};
  for (const s of ORDER) { if (n <= 0) break; occ[s] = Math.min(n, cap(s)); n -= occ[s]; }
  return occ;
}
// Nguyên tử trung hòa: Aufbau + hai ngoại lệ trong phạm vi Z ≤ 36
export function neutral(z) {
  const occ = aufbau(z);
  if (z === 24 || z === 29) { occ['4s'] = 1; occ['3d'] += 1; }
  return occ;
}
// Ion: cation bỏ electron ở lớp n lớn nhất trước (4p → 4s → 3d); anion thêm theo Aufbau
export function configure(z, q = 0) {
  const n = z - q;
  if (n < 0) return null;
  const occ = neutral(z), removed = [];
  let left = q;
  while (left > 0) {
    const s = Object.keys(occ).filter((k) => occ[k] > 0).sort(byShell).pop();
    occ[s]--; left--; removed.push(s);
    if (!occ[s]) delete occ[s];
  }
  while (left < 0) {
    const s = ORDER.find((k) => (occ[k] || 0) < cap(k));
    occ[s] = (occ[s] || 0) + 1; left++;
  }
  return { z, q, electrons: n, occ, removed, exception: (z === 24 || z === 29) && q === 0, dBlockCation: q > 0 && z >= 21 && z <= 30 };
}
const join = (occ, keys) => keys.map((k) => k + SUP(occ[k])).join(' ');
export const fillingText = (occ) => join(occ, ORDER.filter((k) => occ[k])) || '—';
export const shellOrderText = (occ) => join(occ, Object.keys(occ).sort(byShell)) || '—';
// Viết gọn theo khí hiếm đứng trước (không dùng chính nó cho khí hiếm trung hòa)
export function shorthand(occ, ion = false) {
  const total = Object.values(occ).reduce((a, b) => a + b, 0);
  for (const [sym, z] of NOBLE) {
    const core = aufbau(z);
    if ((total > z || (ion && total === z)) && Object.keys(core).every((k) => occ[k] === core[k])) return `[${sym}] ${join(occ, Object.keys(occ).filter((k) => !core[k]).sort(byShell))}`.trim();
  }
  return shellOrderText(occ);
}
export function shells(occ) {
  const out = [];
  for (const [k, v] of Object.entries(occ)) out[k[0] - 1] = (out[k[0] - 1] || 0) + v;
  return Array.from(out, (x) => x || 0);
}
// Ô obitan theo Hund rồi Pauli: mỗi ô một ml; điền một mũi tên lên vào mọi ô trước khi ghép đôi
export function boxes(sub, count) {
  const l = L.indexOf(sub[1]), m = 2 * l + 1;
  return Array.from({ length: m }, (_, i) => ({ sub, n: Number(sub[0]), l, ml: i - l, spins: [...(i < count ? [0.5] : []), ...(i + m < count ? [-0.5] : [])] }));
}
export const unpaired = (occ) => Object.entries(occ).reduce((t, [s, c]) => t + boxes(s, c).filter((b) => b.spins.length === 1).length, 0);
export function checkQuantum(n, l, ml, ms) {
  if (!Number.isInteger(n) || n < 1) return { ok: false, vi: 'n phải là số nguyên ≥ 1.', en: 'n must be an integer ≥ 1.' };
  if (!Number.isInteger(l) || l < 0 || l > n - 1) return { ok: false, vi: `l chỉ nhận 0 → n − 1, nên với n = ${n} thì l = ${l} không tồn tại.`, en: `l runs from 0 to n − 1, so l = ${l} is impossible for n = ${n}.` };
  if (!Number.isInteger(ml) || Math.abs(ml) > l) return { ok: false, vi: `ml chỉ nhận −l → +l, nên với l = ${l} thì |ml| không được lớn hơn ${l}.`, en: `ml runs from −l to +l, so |ml| cannot exceed ${l}.` };
  if (ms !== 0.5 && ms !== -0.5) return { ok: false, vi: 'ms chỉ nhận +½ hoặc −½.', en: 'ms can only be +½ or −½.' };
  return { ok: true, vi: `Bộ hợp lệ: electron thuộc phân lớp ${n}${L[l] || 'g'}.`, en: `Valid set: an electron in a ${n}${L[l] || 'g'} subshell.` };
}
export const massNumberAverage = (iso) => iso.reduce((t, [a, p]) => t + a * p, 0) / iso.reduce((t, [, p]) => t + p, 0);
// Bước nhảy IE lớn nhất theo tỉ số: trả về số electron bị tách TRƯỚC bước nhảy
export function bigJump(ie) {
  let k = 0, best = 0;
  for (let i = 1; i < ie.length; i++) if (ie[i] / ie[i - 1] > best) { best = ie[i] / ie[i - 1]; k = i; }
  return k;
}
