// Chế độ 2: Bảng tuần hoàn, nhóm IA–VIIIA, xu hướng biến đổi và Quick Challenge.
import { element, bySym, SYMBOLS } from '../data/chem/elements.js';
import { GROUPS, FLAMES, PERIOD3, TRENDS, METALLOIDS, NONMETALS, ANOMALIES, ISO, SETS, TRAPS, FEYNMAN } from '../data/chem/periodic.js';
import { configure, shorthand, chargeText } from './lib/econfig.js';
import { place } from './lib/layout.js';
import { question } from './lib/quiz.js';
import { formulaHTML } from '../chem-lab/formula.js';
import { createMode, STAGE, esc } from './common.js';
import { flatSpheres } from './flat.js';

const KEY = 'imat_periodic_traps_v1';
const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x) ? x : []; } catch (_) { return []; } };
const st = { z: 11, group: 'IA', trend: 'block', set: 'p3', ox: 2, n: 0, pick: -1, score: [0, 0], log: load() };

const metalScore = (e) => Math.min(1, Math.max(0, (3.98 - (e.eneg ?? 3.98)) / 3.16));
const value = (e, k) => (k === 'r' ? e.r : k === 'eneg' ? e.eneg : k === 'ie' ? e.ie[0] : k === 'metal' ? (e.eneg == null ? null : metalScore(e)) : null);
const kindOf = (e) => (METALLOIDS.includes(e.sym) ? ['á kim', 'metalloid'] : NONMETALS.includes(e.sym) ? ['phi kim', 'non-metal'] : ['kim loại', 'metal']);
const range = Object.fromEntries(['r', 'eneg', 'ie'].map((k) => { const v = SYMBOLS.slice(0, 36).map((_, i) => value(element(i + 1), k)).filter((x) => x != null); return [k, [Math.min(...v), Math.max(...v)]]; }));
const norm = (e, k) => (k === 'metal' ? value(e, k) : (value(e, k) - range[k][0]) / (range[k][1] - range[k][0]));
const heat = (t) => `hsl(${Math.round(215 - 205 * t)} 75% 55% / .55)`;
const solid = (t) => `hsl(${Math.round(215 - 205 * t)}, 70%, 52%)`; // THREE.Color chỉ đọc hsl() dạng có dấu phẩy
const odd = (sym) => st.trend === 'ie' && ANOMALIES.some((a) => a.low === sym);

function items() {
  if (ISO[st.set]) {
    const list = ISO[st.set], max = Math.max(...list.map((x) => x[2]));
    return list.map(([s, q, r], i) => ({ label: s + chargeText(q), value: `${r} pm`, size: (r / max) * 1, color: solid(1 - i / (list.length - 1)) }));
  }
  const k = st.trend === 'block' ? 'r' : st.trend;
  return SETS.find((s) => s[0] === st.set)[3].map((s) => {
    const e = bySym(s), v = value(e, k), t = v == null ? 0 : norm(e, k);
    // bán kính tỉ lệ thật; các đại lượng khác phóng theo thang để thấy chênh lệch
    const size = v == null ? 0.12 : k === 'r' ? v / 205 : 0.25 + 0.75 * t;
    return { label: s, value: v == null ? '—' : k === 'r' ? `${v} pm` : k === 'metal' ? kindOf(e)[0] : String(v), size, color: k === 'ie' && odd(s) ? '#DC2626' : v == null ? '#94A3B8' : solid(t) };
  });
}
function cell(z, m) {
  const sym = SYMBOLS[z - 1], p = place(z), known = z <= 36, g = GROUPS.find((x) => x.id === st.group);
  const v = known && st.trend !== 'block' ? value(element(z), st.trend) : null;
  const bg = st.trend === 'block' ? '' : v == null ? '' : `background:${heat(norm(element(z), st.trend))};`;
  const dim = st.trend === 'block' ? !(g.groups.includes(p.group) && p.block !== 'f' && !(g.id === 'IA' && z === 1)) : v == null;
  return `<button type="button" data-z="${z}" class="${st.trend === 'block' ? `al-${p.block}` : ''} ${dim ? 'is-dim' : ''} ${odd(sym) ? 'is-odd' : ''}" style="${bg}grid-column:${p.col};grid-row:${p.row + 1}" aria-pressed="${z === st.z}" aria-label="${z} ${sym} ${m.t('khối', 'block').replace(/<.*$/, '')} ${p.block}${v == null ? '' : ` ${TRENDS[st.trend].en} ${st.trend === 'metal' ? kindOf(element(z))[1] : v}`}"><small>${z}</small>${sym}</button>`;
}
function detail(m) {
  const z = st.z, p = place(z), sym = SYMBOLS[z - 1];
  if (z > 36) return `<p><b>${sym}</b> · Z = ${z} · ${m.t(`khối ${p.block}. Phòng này chỉ có số liệu chi tiết cho Z = 1–36.`, `${p.block}-block. Detailed data covers Z = 1–36 only.`)}</p>`;
  const e = element(z), k = kindOf(e);
  return `<p><b>${sym} · ${m.lang === 'en' ? e.en : e.vi}</b> · Z = ${z} · ${shorthand(configure(z).occ)} · ${m.t(k[0], k[1])}</p><p>r = ${e.r} pm · χ = ${e.eneg ?? '—'} · IE₁ = ${e.ie[0]} kJ/mol</p><div class="al-chips"><button type="button" data-open="${z}">⚛ ${m.t('Mở cấu tạo nguyên tử', 'Open atom view')}</button></div>`;
}
function groupHTML(m) {
  const g = GROUPS.find((x) => x.id === st.group);
  return `<h3>${m.t(`Nhóm ${g.id}: ${g.vi}`, `Group ${g.id}: ${g.en}`)}</h3><p><span class="al-badge">${g.valence}</span></p><p>${m.t(...g.trend)}</p>${g.eq.map((x) => `<div class="al-eq">${formulaHTML(x)}</div>`).join('')}
    <h3 style="margin-top:14px">${m.t('Màu ngọn lửa', 'Flame tests')}</h3><div class="al-flames">${FLAMES.map((f) => `<div class="al-flame"><i style="color:${f.color}"></i><b>${formulaHTML(f.ion)}</b><span>${m.lang === 'en' ? f.en : f.vi}</span></div>`).join('')}</div>`;
}
function oxideHTML(m) {
  const o = PERIOD3[st.ox];
  return `<h3>${m.t('Oxit và hiđroxit chu kì 3: bazơ → lưỡng tính → axit', 'Period 3 oxides and hydroxides: basic → amphoteric → acidic')}</h3><div class="al-scroll"><div class="al-oxides">${PERIOD3.map((x, i) => `<button type="button" class="al-${x.kind}" data-ox="${i}" aria-pressed="${i === st.ox}">${formulaHTML(x.oxide)}<br>${formulaHTML(x.hydroxide)}<small>${m.lang === 'en' ? x.en : x.vi}</small></button>`).join('')}</div></div><div class="al-eq">${formulaHTML(o.eq)}</div>${o.kind === 'amph' ? `<div class="al-eq">${formulaHTML('Al(OH)3(s) + 3HCl(aq) -> AlCl3(aq) + 3H2O(l)')}</div><div class="al-eq">${formulaHTML('Al(OH)3(s) + NaOH(aq) -> NaAlO2(aq) + 2H2O(l)')}</div>` : ''}`;
}
function quizHTML(m) {
  const q = question(st.n), done = st.pick >= 0, pick = (x) => (x[0] === x[1] ? x[0] : m.t(x[0], x[1]));
  return `<h3>Quick Challenge · ${st.score[0]}/${st.score[1]} <small>${m.t('không máy tính', 'no calculator')}</small></h3><p>${pick(q.q)}</p><div class="h3-guess">${q.options.map((o, i) => `<button type="button" data-answer="${i}" ${done ? 'disabled' : ''}>${done && i === q.answer ? '✓ ' : done && i === st.pick ? '✗ ' : ''}${pick(o)}</button>`).join('')}</div>
    ${done ? `<p class="h3-fb" role="status">${st.pick === q.answer ? '✓ Đúng · Correct' : '✗ Chưa đúng · Not quite'}</p><p>${pick(q.why)}</p><button type="button" class="h3-btn" data-act="next">${m.t('Câu tiếp', 'Next')}</button>` : ''}
    <p><b>${m.t(`Nhật ký bẫy: ${st.log.length} câu sai (được đưa vào file Anki)`, `Trap log: ${st.log.length} missed (included in the Anki file)`)}</b></p>${st.log.slice(-3).reverse().map((x) => `<p><small>• ${esc(x.q)} → ${esc(x.a)}</small></p>`).join('')}${st.log.length ? '<button type="button" class="h3-btn" data-act="clearlog">Xóa nhật ký · Clear</button>' : ''}`;
}
function render(m) {
  const t = TRENDS[st.trend];
  m.$('[data-slot=table]').innerHTML = `<div class="h3-seg" role="group" aria-label="Tô màu theo">${Object.entries(TRENDS).map(([k, x]) => `<button type="button" data-trend="${k}" aria-pressed="${k === st.trend}">${m.t(x.vi, x.en)}</button>`).join('')}</div>
    <div class="al-chips" role="group" aria-label="Nhóm">${GROUPS.map((g) => `<button type="button" data-group="${g.id}" aria-pressed="${g.id === st.group}">${g.id}</button>`).join('')}</div>`;
  const scroller = m.$('.al-scroll'), x = scroller.scrollLeft;
  scroller.innerHTML = `<div class="al-table">${Array.from({ length: 18 }, (_, i) => `<span style="grid-column:${i + 1};grid-row:1">${i + 1}</span>`).join('')}${SYMBOLS.map((_, i) => cell(i + 1, m)).join('')}</div>`;
  scroller.scrollLeft = x;
  m.$('[data-slot=legend]').innerHTML = st.trend === 'block' ? `<div class="al-chips">${['s', 'p', 'd', 'f'].map((b) => `<span class="al-badge al-${b}">${b}-block</span>`).join('')}</div>` : `<p>${st.trend === 'metal' ? m.t('Đỏ = kim loại hơn · xanh = phi kim hơn.', 'Red = more metallic · blue = more non-metallic.') : m.t(`Đỏ = lớn · xanh = nhỏ (${t.unit}).`, `Red = high · blue = low (${t.unit}).`)} ${m.t(...t.note)}</p>`;
  m.$('[data-slot=detail]').innerHTML = detail(m);
  m.$('[data-slot=group]').innerHTML = groupHTML(m);
  m.$('[data-slot=sets]').innerHTML = `<h3>${m.t('So sánh quả cầu 3D', '3D sphere comparator')} <small>${ISO[st.set] ? m.t('bán kính ion', 'ionic radius') : m.t((TRENDS[st.trend === 'block' ? 'r' : st.trend]).vi, (TRENDS[st.trend === 'block' ? 'r' : st.trend]).en)}</small></h3><div class="al-chips">${SETS.map(([id, vi, en]) => `<button type="button" data-set="${id}" aria-pressed="${id === st.set}">${m.t(vi, en)}</button>`).join('')}</div>`;
  m.$('[data-slot=note]').innerHTML = ISO[st.set] ? m.t(`${ISO[st.set].map(([s, q]) => s + chargeText(q)).join(' > ')}: cùng số electron, hạt nhân nhiều proton hơn hút chặt hơn.`, 'Same number of electrons; more protons pull them in tighter.')
    : st.trend === 'ie' ? ANOMALIES.map((a) => m.t(a.vi, a.en)).join('<br>') : m.t('Cỡ cầu tỉ lệ với bán kính; với đại lượng khác, cỡ và màu theo độ lớn.', 'Sphere size follows radius; for other properties size and colour follow the value.');
  m.$('[data-slot=oxides]').innerHTML = oxideHTML(m);
  m.$('[data-slot=quiz]').innerHTML = quizHTML(m);
}
function anki() {
  const tag = (t) => `IMAT Chemistry Periodic ${t}`;
  return [
    ...GROUPS.map((g) => [`Nhóm ${g.id} (${g.en}): cấu hình hóa trị và xu hướng?`, `${g.valence}<br>${g.trend[0]}<br><i>${g.trend[1]}</i><br>${g.eq.map(formulaHTML).join('<br>')}`, tag(`group ${g.id}`)]),
    ...FLAMES.map((f) => [`Màu ngọn lửa của ${formulaHTML(f.ion)}?<br><i>Flame colour?</i>`, `${f.vi} / ${f.en}`, tag('flame')]),
    ...PERIOD3.map((o) => [`Tính axit–bazơ của ${formulaHTML(o.oxide)} và ${formulaHTML(o.hydroxide)}?`, `${o.vi} / ${o.en}<br>${formulaHTML(o.eq)}`, tag('period3')]),
    ...ANOMALIES.map((a) => [`IE₁: ${a.low} và ${a.high}, bên nào thấp hơn, vì sao?`, `${a.vi}<br><i>${a.en}</i>`, tag('ie-anomaly')]),
    [`⚠️ ${TRAPS.table[1]}`, TRAPS.table[0], tag('trap')],
    [FEYNMAN.table.q.join('<br>'), FEYNMAN.table.a.join('<br>'), tag('feynman')],
    ...st.log.map((x) => [esc(x.q), `${esc(x.a)}<br>${esc(x.why)}`, tag(`mistake ${x.type}`)])
  ];
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st.log)); } catch (_) { /* bộ nhớ đầy hoặc bị chặn: giữ trong phiên này */ } };

export function tableMode(openAtom) {
  const onClick = (d, m) => {
    if (d.open) { openAtom(Number(d.open)); return; }
    if (d.z) { st.z = Number(d.z); const g = place(st.z).group, hit = GROUPS.find((x) => x.groups.includes(g)); if (hit && place(st.z).block !== 'f') st.group = hit.id; }
    else if (d.group) { st.group = d.group; st.trend = 'block'; }
    else if (d.trend) st.trend = d.trend;
    else if (d.set) st.set = d.set;
    else if (d.ox) st.ox = Number(d.ox);
    else if (d.answer) {
      const q = question(st.n); st.pick = Number(d.answer); st.score[1]++;
      if (st.pick === q.answer) st.score[0]++;
      else { st.log = [...st.log.filter((x) => x.q !== q.q[0]), { q: q.q[0], a: q.options[q.answer][0], why: q.why[0], type: q.type }].slice(-50); keep(); }
    } else if (d.act === 'next') { st.n++; st.pick = -1; }
    else if (d.act === 'clearlog') { st.log = []; keep(); }
    else return;
    m.refresh();
  };
  const m = createMode({
    title: 'Bảng tuần hoàn, Nhóm IA–VIIIA & Xu hướng', en: 'Periodic Table & Trends', trap: TRAPS.table, feynman: FEYNMAN.table, anki, ankiName: 'imat-periodic-trends.tsv', render, onClick,
    scene: () => { const list = items(); return { key: `${st.set} ${ISO[st.set] ? '' : st.trend}`, make: (s) => s.spheres(list), flat: () => flatSpheres(list) }; },
    body: `<section class="h3-card"><div data-slot="table"></div><div class="al-scroll"></div><div data-slot="legend"></div><div data-slot="detail"></div></section>
      <div class="al-cols"><div><section class="h3-card"><div data-slot="sets"></div>${STAGE}<p data-slot="note"></p></section><section class="h3-card" data-slot="oxides"></section></div><div><section class="h3-card" data-slot="group"></section><section class="h3-card" data-slot="quiz"></section></div></div>`
  });
  m.state = st;
  return m;
}
