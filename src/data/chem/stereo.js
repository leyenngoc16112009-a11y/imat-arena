// Mô hình đối quang / meso. Nhóm lớn (COOH, CH₃…) vẽ thành một quả cầu ghi công thức.
// atoms: { el: nhãn nhóm, pos }; centres: [{ atom, nb: 4 nguyên tử gắn vào, ranks }] (rank lớn = ưu tiên cao)
const RAD = Math.PI / 180, T = 109.47 * RAD, L = 1.25;
export const DIRS = [[0, 1, 0], ...[-40, 80, 200].map((a) => [Math.sin(T) * Math.sin(a * RAD), Math.cos(T), Math.sin(T) * Math.cos(a * RAD)])];
export const LOOK = { H: ['#F4F1EA', '#1B2430', 0.34], C: ['#4A5260', '#FFFFFF', 0.38], Br: ['#8F3B26', '#FFFFFF', 0.46], Cl: ['#3C9A4E', '#FFFFFF', 0.44], F: ['#8FD6A0', '#12351F', 0.38], OH: ['#D64541', '#FFFFFF', 0.46], COOH: ['#B0413E', '#FFFFFF', 0.56], 'CH₃': ['#6B7585', '#FFFFFF', 0.52], 'NH₂': ['#3E6FD0', '#FFFFFF', 0.48] };

const one = (groups, ranks) => ({ atoms: [{ el: 'C', pos: [0, 0, 0] }, ...groups.map((el, i) => ({ el, pos: DIRS[i].map((v) => v * L) }))], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]], centres: ranks ? [{ atom: 0, nb: [1, 2, 3, 4], ranks }] : [] });
// Meso: cấu dạng che khuất, có mặt phẳng đối xứng cắt ngang liên kết C2–C3
const meso = () => {
  const h = 0.72, arm = (s) => [0, 120, 240].map((az) => [Math.sin(T) * Math.sin(az * RAD) * L, s * (h - Math.cos(T) * L), Math.sin(T) * Math.cos(az * RAD) * L]);
  const atoms = [{ el: 'C', pos: [0, h, 0] }, { el: 'C', pos: [0, -h, 0] }]; [1, -1].forEach((s) => arm(s).forEach((pos, i) => atoms.push({ el: ['COOH', 'OH', 'H'][i], pos })));
  return { atoms, bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]], centres: [{ atom: 0, nb: [3, 2, 1, 4], ranks: [4, 3, 2, 1] }, { atom: 1, nb: [6, 5, 0, 7], ranks: [4, 3, 2, 1] }] };
};
export const MODELS = {
  chbrclf: { f: 'CHBrClF', vi: 'Bromoclofloometan', en: 'Bromochlorofluoromethane', ...one(['H', 'Br', 'Cl', 'F'], [1, 4, 3, 2]), order: 'Br > Cl > F > H' },
  lactic: { f: 'CH₃CH(OH)COOH', vi: 'Axit lactic', en: 'Lactic acid', ...one(['H', 'OH', 'COOH', 'CH₃'], [1, 4, 3, 2]), order: 'OH > COOH > CH₃ > H' },
  alanine: { f: 'CH₃CH(NH₂)COOH', vi: 'Alanin', en: 'Alanine', ...one(['H', 'NH₂', 'COOH', 'CH₃'], [1, 4, 3, 2]), order: 'NH₂ > COOH > CH₃ > H' },
  achiral: { f: 'CH₂ClBr', vi: 'Bromoclometan (không bất đối)', en: 'Bromochloromethane (achiral)', ...one(['H', 'Br', 'Cl', 'H'], null), order: '' },
  meso: { f: 'HOOC–CH(OH)–CH(OH)–COOH', vi: 'Axit meso-tartaric', en: 'meso-Tartaric acid', ...meso(), order: 'OH > COOH > CH(OH)COOH > H' }
};
