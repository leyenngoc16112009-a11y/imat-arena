// Lab Xác suất: Venn đúng tỉ lệ, cây Bayes trên 1.000 người, liệt kê nPr / nCr.
import { t, tl, set, btn, slider } from './shell.js';
import { mathShell } from './kit2d.js';
import { bounds, clampJoint, events, screening, venn, nPr, nCr, fact, combos, perms } from './lib/prob.js';
import { dec } from './lib/exact.js';
import { PROB } from '../data/math/analysis-content.js';

const BLUE = '#0EA5E9', AMB = '#F59E0B', TEAL = '#14B8A6', RED = '#F43F5E', GREY = '#94A3B8';
const TABS = [['venn', 'Biểu đồ Venn', 'Venn diagram'], ['bayes', 'Cây Bayes', 'Bayes test tree'], ['count', 'nPr và nCr', 'nPr vs nCr']];
const REG = [['or', 'A ∪ B'], ['notA', 'Aᶜ'], ['AgB', 'A | B'], ['and', 'A ∩ B'], ['BgA', 'B | A']];
const COL = { A: BLUE, B: AMB, C: '#22C55E', D: '#A855F7', E: RED };
const pct = (x) => (x == null ? '—' : `${dec(x * 100, 1)}%`);

function vennSvg(s) {
  const v = venn(s.A, s.B, s.AB, 150), MX = 300, MY = 185, a = MX + v.ax, b = MX + v.bx;
  const circ = (x, r, attr) => `<circle cx="${x.toFixed(1)}" cy="${MY}" r="${r.toFixed(1)}" ${attr}/>`;
  const fill = (color, o = 0.55) => `fill="${color}" fill-opacity="${o}"`, blank = 'fill="var(--bg-card)"';
  const both = (attr) => `<g clip-path="url(#mp-a)">${circ(b, v.rb, attr)}</g>`;
  const box = `<rect x="10" y="10" width="580" height="350" rx="14"`;
  const shade = {
    or: circ(a, v.ra, `fill="${TEAL}"`) + circ(b, v.rb, `fill="${TEAL}"`),
    notA: `${box} ${fill(TEAL)}/>` + circ(a, v.ra, blank),
    AgB: circ(b, v.rb, fill(AMB, 0.28)) + both(fill(TEAL, 0.85)),
    BgA: circ(a, v.ra, fill(BLUE, 0.28)) + both(fill(TEAL, 0.85)),
    and: both(fill(TEAL, 0.85))
  }[s.reg];
  return `<svg class="ma-svg" viewBox="0 0 600 370" role="img" aria-label="Biểu đồ Venn của A và B, đang tô ${REG.find((r) => r[0] === s.reg)[1]}"><defs><clipPath id="mp-a">${circ(a, v.ra, '')}</clipPath></defs>
    ${box} fill="none" stroke="currentColor" stroke-width="2"/><g opacity="${s.reg === 'or' ? 0.6 : 1}">${shade}</g>
    ${circ(a, v.ra, `fill="none" stroke="${BLUE}" stroke-width="4"`)}${circ(b, v.rb, `fill="none" stroke="${AMB}" stroke-width="4"`)}
    <text x="${(a - v.ra * 0.75).toFixed(1)}" y="${(MY - v.ra * 0.8 - 6).toFixed(1)}" style="fill:${BLUE};font-size:22px">A</text><text x="${(b + v.rb * 0.75).toFixed(1)}" y="${(MY - v.rb * 0.8 - 6).toFixed(1)}" style="fill:${AMB};font-size:22px">B</text>
    <text x="24" y="34">${tl('Không gian mẫu', 'Sample space')}</text></svg>`;
}
function vennRead(s) {
  const p = events(s.A, s.B, s.AB), lim = bounds(s.A, s.B), d = (x) => dec(x, 3);
  const line = { or: `P(A∪B) = ${d(s.A)} + ${d(s.B)} − ${d(s.AB)} = ${d(p.or)}`, notA: `P(Aᶜ) = 1 − ${d(s.A)} = ${d(p.notA)}`, AgB: `P(A|B) = ${d(s.AB)} / ${d(s.B)} = ${d(p.AgB)}`, and: `P(A∩B) = ${d(s.AB)}`, BgA: `P(B|A) = ${d(s.AB)} / ${d(s.A)} = ${d(p.BgA)}` }[s.reg];
  return `<h3>${t('Biến cố và xác suất', 'Events and probabilities')}</h3><div class="pp-say ml2-eq">${line}</div>
    <dl class="pp-read"><div><dt>P(A∪B)</dt><dd>${d(p.or)}</dd></div><div><dt>P(Aᶜ)</dt><dd>${d(p.notA)}</dd></div><div><dt>P(A|B)</dt><dd>${d(p.AgB)}</dd></div><div><dt>P(B|A)</dt><dd>${d(p.BgA)}</dd></div><div><dt>P(A)·P(B)</dt><dd>${d(s.A * s.B)}</dd></div><div><dt>${tl('Quan hệ', 'Relation')}</dt><dd>${p.exclusive ? 'xung khắc / exclusive' : p.independent ? 'độc lập / independent' : 'phụ thuộc / dependent'}</dd></div></dl>
    <p>${tl('Giới hạn hợp lệ', 'Valid bounds')}: ${d(lim.lo)} ≤ P(A∩B) ≤ ${d(lim.hi)}</p>`;
}

// 1000 người, mỗi ô một người, xếp theo bốn nhóm
function crowd(q) {
  const groups = [[q.tp, RED, 1], [q.fn, RED, 0.3], [q.fp, AMB, 1], [q.tn, GREY, 0.3]];
  let i = 0, out = '';
  for (const [n, color, o] of groups) {
    let d = '';
    for (let k = 0; k < n; k++, i++) d += `M${(i % 50) * 12} ${Math.floor(i / 50) * 9}h10v7h-10z`;
    out += `<path d="${d}" fill="${color}" fill-opacity="${o}"/>`;
  }
  return `<svg class="ma-svg" viewBox="0 0 598 178" role="img" aria-label="1000 người: ${q.tp} dương tính thật, ${q.fn} âm tính giả, ${q.fp} dương tính giả, ${q.tn} âm tính thật">${out}</svg>`;
}
function treeSvg(q) {
  const box = (x, y, w, color, top, bottom) => `<rect x="${x}" y="${y}" width="${w}" height="54" rx="10" fill="var(--bg-card)" stroke="${color}" stroke-width="3"/><text x="${x + w / 2}" y="${y + 23}" text-anchor="middle" style="font-size:17px">${top}</text><text x="${x + w / 2}" y="${y + 43}" text-anchor="middle" class="ox-tick">${bottom}</text>`;
  const link = (a, b) => `<path d="M${a}L${b}" stroke="var(--text-secondary)" stroke-width="2" fill="none"/>`;
  return `<svg class="ma-svg" viewBox="0 0 600 300" role="img" aria-label="Cây xét nghiệm trên 1000 người">${link('300 58', '150 110')}${link('300 58', '450 110')}${link('150 164', '75 220')}${link('150 164', '225 220')}${link('450 164', '375 220')}${link('450 164', '525 220')}
    ${box(220, 4, 160, 'currentColor', `${q.total}`, 'người / people')}${box(75, 110, 150, RED, `${q.sick}`, 'bệnh / disease')}${box(375, 110, 150, GREY, `${q.healthy}`, 'khỏe / healthy')}
    ${box(8, 220, 134, RED, `${q.tp}`, '+ thật (TP)')}${box(158, 220, 134, GREY, `${q.fn}`, '− giả (FN)')}${box(308, 220, 134, AMB, `${q.fp}`, '+ giả (FP)')}${box(458, 220, 134, GREY, `${q.tn}`, '− thật (TN)')}
    <text x="300" y="294" text-anchor="middle">${tl('Tổng dương tính', 'All positives')}: ${q.tp} + ${q.fp} = ${q.positive}</text></svg>`;
}
function bayesRead(q) {
  return `<h3>P(${tl('Bệnh', 'Disease')} | +) ≠ P(+ | ${tl('Bệnh', 'Disease')})</h3><div class="pp-say ml2-eq">P(Disease|+) = ${q.tp} / ${q.positive} = ${pct(q.ppv)}<br>P(+|Disease) = ${q.tp} / ${q.sick} = ${pct(q.sensitivity)}</div>
    <p>${t(`Trong ${q.positive} người dương tính chỉ có ${q.tp} người thật sự mắc bệnh.`, `Of ${q.positive} positive results only ${q.tp} really have the disease.`)}</p>${q.rounded ? `<p>${t(`Số người đã làm tròn; công thức Bayes chính xác cho ${pct(q.exact)}.`, `Head counts are rounded; exact Bayes gives ${pct(q.exact)}.`)}</p>` : ''}`;
}

function countSvg(s) {
  const all = 'ABCDE'.slice(0, s.n).split(''), groups = combos(all, s.r), F = fact(s.r), perm = s.mode === 'perm';
  const cols = groups.length <= 5 ? groups.length : 5, w = F > 3 ? 148 : 112, per = F > 3 ? 2 : 1;
  const perRow = Math.min(cols, F > 3 ? 4 : 5), h = 40 + Math.ceil(F / per) * 23, width = perRow * (w + 8), height = Math.ceil(groups.length / perRow) * (h + 8);
  const tok = (ch, x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${COL[ch]}"/><text x="${x}" y="${y + 4}" text-anchor="middle" style="font-size:11px;fill:#0B1016">${ch}</text>`;
  const cards = groups.map((g, i) => {
    const x = (i % perRow) * (w + 8) + 4, y = Math.floor(i / perRow) * (h + 8) + 4;
    const lines = perms(g).map((p, j) => { const cx = x + (per > 1 ? (j % 2) * (w / 2) + w / 4 : w / 2), cy = y + 42 + Math.floor(j / per) * 23; return `<g opacity="${perm || !j ? 1 : 0.22}">${p.map((ch, k) => tok(ch, cx + (k - (s.r - 1) / 2) * 20, cy)).join('')}</g>`; }).join('');
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="var(--bg-card)" stroke="${perm ? 'var(--border-color)' : TEAL}" stroke-width="2.4"/><text x="${x + w / 2}" y="${y + 20}" text-anchor="middle">{${g.join(',')}}</text>${lines}`;
  }).join('');
  return `<svg class="ma-svg" viewBox="0 0 ${width} ${height}" style="max-width:${Math.min(640, width * 1.3)}px" role="img" aria-label="${groups.length} tổ hợp, mỗi tổ hợp ${F} cách xếp">${cards}</svg>`;
}
function countRead(s) {
  const P = nPr(s.n, s.r), C = nCr(s.n, s.r), F = fact(s.r), set2 = `{${'ABCDE'.slice(0, s.n).split('').join(', ')}}`;
  const down = Array.from({ length: s.r }, (_, i) => s.n - i).join('·');
  return `<h3>${t(`Chọn ${s.r} từ ${set2}`, `Pick ${s.r} from ${set2}`)}</h3><div class="pp-say ml2-eq">${s.n}P${s.r} = ${s.n}!/(${s.n}−${s.r})! = ${s.r > 1 ? `${down} = ` : ''}${P}<br>${s.n}C${s.r} = ${s.n}P${s.r} / ${s.r}! = ${P}/${F} = ${C}</div>
    <p>${s.mode === 'perm' ? t(`Có thứ tự: đếm MỌI hàng, được ${P}. AB khác BA.`, `Order matters: count EVERY row, ${P}. AB differs from BA.`) : t(`Không thứ tự: mỗi thẻ đếm 1 lần, được ${C}. {A,B} = {B,A}.`, `Order ignored: count each card once, ${C}. {A,B} = {B,A}.`)}</p>`;
}

export function createProbLab() {
  const s = { tab: 'venn', reg: 'or', A: 0.5, B: 0.4, AB: 0.2, sick: 10, sens: 90, fpr: 9, n: 4, r: 2, mode: 'perm' };
  const ticks = (k, v) => (k === 'sick' ? `${v} / 1000 (${dec(v / 10)}%)` : k === 'sens' || k === 'fpr' ? `${v}%` : dec(v));

  const page = {
    title: ['Xác suất, Bayes & Tổ hợp', 'Probability, Bayes & counting'],
    render() {
      set(shell.top, `<div class="h3-seg" role="group" aria-label="Chủ đề">${TABS.map(([k, vi, en]) => `<button type="button" data-act="tab" data-val="${k}" aria-pressed="${s.tab === k}">${t(vi, en)}</button>`).join('')}</div>`);
      set(ctl, s.tab === 'venn'
        ? `<div class="pp-ctl"><div class="h3-row pp-wide" role="group" aria-label="Vùng tô">${REG.map(([k, label]) => btn('reg', k, label, s.reg === k)).join('')}</div>${slider('A', 'P(A)', 0.05, 0.95, 0.01, s.A)}${slider('B', 'P(B)', 0.05, 0.95, 0.01, s.B)}${slider('AB', 'P(A∩B)', 0, 1, 0.01, s.AB)}<div class="h3-row pp-wide">${btn('make', 'ind', t('Đặt độc lập', 'Independent'))}${btn('make', 'exc', t('Đặt xung khắc', 'Mutually exclusive'))}</div></div>`
        : s.tab === 'bayes'
          ? `<div class="pp-ctl">${slider('sick', tl('Số người mắc bệnh', 'Prevalence'), 1, 500, 1, s.sick)}${slider('sens', tl('Độ nhạy', 'Sensitivity'), 50, 100, 1, s.sens)}${slider('fpr', tl('Dương tính giả', 'False-positive rate'), 0, 50, 1, s.fpr)}</div>`
          : `<div class="pp-ctl">${slider('n', 'n', 2, 5, 1, s.n)}${slider('r', 'r', 1, 3, 1, s.r)}<div class="h3-row pp-wide">${btn('mode', 'perm', t('Có thứ tự nPr', 'Permutations'), s.mode === 'perm')}${btn('mode', 'comb', t('Không thứ tự nCr', 'Combinations'), s.mode === 'comb')}</div></div>`);
    },
    paint() {
      ctl.querySelectorAll('[data-out]').forEach((o) => { o.textContent = ticks(o.dataset.out, s[o.dataset.out]); });
      ctl.querySelectorAll('input[data-k]').forEach((i) => { if (document.activeElement !== i || i.dataset.k === 'AB') i.value = s[i.dataset.k]; });
      if (s.tab === 'venn') { set(view, vennSvg(s)); set(shell.side, vennRead(s)); }
      else if (s.tab === 'bayes') { const q = screening(s.sick, s.sens / 100, s.fpr / 100); set(view, `${treeSvg(q)}${crowd(q)}<div class="ml2-key"><span style="color:${RED}">■ bệnh, + (đậm) / − (nhạt)</span><span style="color:${AMB}">■ khỏe mà + (FP)</span><span style="color:${GREY}">■ khỏe, −</span></div>`); set(shell.side, bayesRead(q)); }
      else { set(view, countSvg(s)); set(shell.side, countRead(s)); }
    },
    input(k, v) {
      s[k] = v;
      if (k === 'n') s.r = Math.min(s.r, v);
      if (k === 'r') s.n = Math.max(s.n, v);
      if (k === 'A' || k === 'B' || k === 'AB') s.AB = Math.round(clampJoint(s.A, s.B, s.AB) * 1e4) / 1e4;
    },
    act(act, val) {
      if (act === 'tab') s.tab = val;
      else if (act === 'reg') s.reg = val;
      else if (act === 'mode') s.mode = val;
      else if (act === 'make') { if (val === 'ind') s.AB = Math.round(s.A * s.B * 1e4) / 1e4; else { if (s.A + s.B > 1) s.B = Math.round((1 - s.A) * 100) / 100; s.AB = 0; } }
      else return null;
      return 'render';
    }
  };
  const shell = mathShell('probability', PROB, page), { root } = shell;
  shell.main.innerHTML = '<section class="h3-card" data-view></section><section class="h3-card"><div data-ctl></div></section>';
  const view = shell.main.querySelector('[data-view]'), ctl = shell.main.querySelector('[data-ctl]');
  shell.render();
  return { root, refresh: () => page.paint(), state: () => s };
}
