// Vị trí của nguyên tố Z = 1–118 trong bảng 18 cột. Hàng f tách riêng (La–Yb, Ac–No); Lu, Lr ở nhóm 3.
export function place(z) {
  const ends = [2, 10, 18, 36, 54, 86, 118], period = ends.findIndex((e) => z <= e) + 1, i = z - (ends[period - 2] || 0);
  const f = (z >= 57 && z <= 70) || (z >= 89 && z <= 102);
  if (f) return { period, group: 3, block: 'f', row: period + 2, col: 4 + ((z >= 89 ? z - 89 : z - 57)) };
  let group;
  if (period === 1) group = z === 1 ? 1 : 18;
  else if (period <= 3) group = i <= 2 ? i : i + 10;
  else if (period <= 5) group = i;
  else group = i <= 2 ? i : i - 14;
  const block = z === 2 || group <= 2 ? 's' : group >= 13 ? 'p' : 'd';
  return { period, group, block, row: period, col: group };
}
