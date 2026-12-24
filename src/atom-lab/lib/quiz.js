// Quick Challenge: sinh câu hỏi từ dữ liệu, cố định theo n để kiểm tra được. Hàm thuần.
import { bySym } from '../../data/chem/elements.js';
import { ISO } from '../../data/chem/periodic.js';
import { configure, shorthand, chargeText } from './econfig.js';
import { seeded } from '../../bio3d/engine-lite.js';

const same = (s) => [s, s];
const shuffle = (a, rnd) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const GROUPS = ['IA', 'IIA', 'IIIA', 'IVA', 'VA', 'VIA'], JUMPERS = ['Li', 'Na', 'K', 'Be', 'Mg', 'Ca', 'B', 'Al', 'C', 'Si', 'N', 'P', 'O', 'S'], JUMP_GROUP = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const EN_SETS = [['Na', 'Al', 'Cl'], ['K', 'Na', 'Li'], ['C', 'N', 'O'], ['I', 'Br', 'Cl'], ['Mg', 'S', 'F'], ['Si', 'P', 'O'], ['Ca', 'C', 'F']].filter((s) => s.every((x) => bySym(x)));
const CONFIGS = [['Cr', 0], ['Fe', 2], ['Fe', 3], ['Cu', 0], ['Cu', 1], ['Cu', 2], ['Mn', 2], ['Cr', 3], ['Ni', 2], ['Zn', 2]];

export function question(n) {
  const rnd = seeded(n * 7919 + 17); rnd(); rnd();
  const kind = n % 4, turn = Math.floor(n / 4), pick = (list, step = 1) => list[(turn * step) % list.length];
  if (kind === 0) {
    const i = (turn * 5 + 1) % JUMPERS.length, e = bySym(JUMPERS[i]), g = JUMP_GROUP[i];
    const list = e.ie.slice(0, Math.min(g + 3, e.ie.length)).join(' · ');
    return { type: 'ie', q: [`Nguyên tố X có IE₁, IE₂, … = ${list} kJ/mol. X thuộc nhóm nào?`, `Element X has successive IEs ${list} kJ/mol. Which group?`], options: GROUPS.map(same), answer: g, why: [`Bước nhảy lớn nằm sau IE${g + 1} nên có ${g + 1} electron hóa trị → nhóm ${GROUPS[g]} (X = ${e.sym}).`, `The big jump follows IE${g + 1}, so ${g + 1} valence electron(s): group ${GROUPS[g]} (X = ${e.sym}).`] };
  }
  if (kind === 1) {
    const series = turn % 2 ? ISO.iso18 : ISO.iso10, four = shuffle(series, rnd).slice(0, 4), big = turn % 4 < 2;
    const best = four.reduce((a, b) => ((big ? b[2] > a[2] : b[2] < a[2]) ? b : a));
    return { type: 'size', q: [`Ion nào có bán kính ${big ? 'LỚN' : 'NHỎ'} nhất?`, `Which ion has the ${big ? 'LARGEST' : 'SMALLEST'} radius?`], options: four.map(([s, c]) => same(s + chargeText(c))), answer: four.indexOf(best), why: [`Cùng số electron nên nhiều proton hơn thì nhỏ hơn: ${series.map(([s, c]) => s + chargeText(c)).join(' > ')}.`, `Same electron count, so more protons means smaller: ${series.map(([s, c]) => s + chargeText(c)).join(' > ')}.`] };
  }
  if (kind === 2) {
    const set = pick(EN_SETS, 3).map(bySym), order = [...set].sort((a, b) => a.eneg - b.eneg).map((e) => e.sym), [a, b, c] = order;
    const options = shuffle([[a, b, c], [c, b, a], [b, a, c], [a, c, b]], rnd).map((o) => o.join(' < '));
    const why = order.map((s) => `${s} ${bySym(s).eneg}`).join(' · ');
    return { type: 'eneg', q: [`Thứ tự độ âm điện TĂNG dần của ${shuffle(order, rnd).join(', ')}?`, `Order of INCREASING electronegativity for ${order.slice().sort().join(', ')}?`], options: options.map(same), answer: options.indexOf(order.join(' < ')), why: [`Độ âm điện tăng sang phải, giảm đi xuống: ${why}.`, `Electronegativity increases right and up: ${why}.`] };
  }
  const [sym, q] = pick(CONFIGS), e = bySym(sym), c = configure(e.z, q), right = shorthand(c.occ), count = c.electrons - 18;
  // bẫy: mất 3d trước, hoặc điền thuần Aufbau (4s² luôn đầy)
  const wrong = [`[Ar] 3d${sup(Math.max(0, count - 2))} 4s²`, `[Ar] 3d${sup(count - 1)} 4s¹`, `[Ar] 3d${sup(count)}`, `[Ar] 3d${sup(count + 1)} 4s¹`, `[Ar] 3d${sup(count + 1)}`, `[Ar] 3d${sup(count - 1)}`, `[Ar] 3d${sup(count)} 4s²`].filter((w) => w !== right && !w.includes('⁻') && !/3d¹[¹-⁹]/.test(w));
  const options = shuffle([right, ...[...new Set(wrong)].slice(0, 3)], rnd);
  return { type: 'config', q: [`Cấu hình electron của ${sym}${chargeText(q)} (Z = ${e.z})?`, `Electron configuration of ${sym}${chargeText(q)} (Z = ${e.z})?`], options: options.map(same), answer: options.indexOf(right), why: q ? [`Cation mất 4s trước 3d → ${right}.`, `Cations lose 4s before 3d → ${right}.`] : [`Ngoại lệ bền: 3d bán bão hòa hoặc bão hòa → ${right}.`, `Stability exception: half-filled or full 3d → ${right}.`] };
}
const sup = (n) => (n < 0 ? '⁻' : String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]));
