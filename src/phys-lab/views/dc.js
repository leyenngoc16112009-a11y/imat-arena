import { solveCircuit, steps } from '../lib/circuit.js';
import { num, svg, text } from '../svg.js';

const opts = (s) => ({ ...s, three: s.three || s.layout === 'mixed' });
const amp = (x) => (x === Infinity ? '∞' : num(x, 2));
const wire = (d, color = 'var(--text-primary)') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
const dots = (d, I, t) => (I ? `<path d="${d}" fill="none" stroke="${I === Infinity ? '#EF4444' : '#F59E0B'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 22" stroke-dashoffset="${-Math.round((t * (I === Infinity ? 140 : Math.min(90, 14 * I))) % 22)}"/>` : '');
function bulb(x, y, id, s, e, below) {
  const k = Math.min(1, (e.P || 0) / 72), name = { R1: 'R₁', R2: 'R₂', R3: 'R₃' }[id];
  return `<circle cx="${x}" cy="${y}" r="${24 + 14 * k}" fill="#FDE047" opacity="${(k * 0.6).toFixed(3)}"/><circle cx="${x}" cy="${y}" r="19" fill="var(--bg-card)" stroke="var(--text-primary)" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="19" fill="#FACC15" opacity="${k.toFixed(3)}"/><path d="M${x - 12} ${y - 12}L${x + 12} ${y + 12}M${x + 12} ${y - 12}L${x - 12} ${y + 12}" stroke="var(--text-primary)" stroke-width="1.6"/>` +
    [`${name} = ${s[id]} Ω`, `${num(e.V, 1)} V · ${amp(e.I)} A`, `P = ${num(e.P, 1)} W`].map((line, k) => text(below ? x : x + 26, (below ? y + 68 : y - 6) + k * 16, line, k ? 'pp-tick' : '', below ? 'middle' : 'start')).join('');
}
function schematic(s, i) {
  const o = opts(s), r = solveCircuit(o), e = r.each, ids = o.three ? ['R1', 'R2', 'R3'] : ['R1', 'R2'];
  let g = '', flow = '';
  const main = 'M60 150V50', back = 'M60 290V180';
  // công tắc S trên dây dưới, ampe kế bên trái
  if (s.layout === 'series') {
    const xs = o.three ? [170, 340, 510] : [230, 430], loop = 'M60 150V50H600V290H60V180';
    g += wire(loop); flow += dots(s.short ? `M60 150V50H${xs[1] - 26}V100H${xs[1] + 26}V50H600V290H60V180` : loop, r.I, s.t);
    ids.forEach((id, k) => { g += bulb(xs[k], 50, id, s, e[id], true); });
    if (s.short) g += wire(`M${xs[1] - 26} 50V100H${xs[1] + 26}V50`, '#EF4444');
  } else {
    const par = s.layout === 'parallel', xs = par ? (o.three ? [190, 340, 490] : [250, 440]) : [330, 490], brs = par ? ids : ['R2', 'R3'], end = xs.at(-1);
    g += wire(`${main}H${end}M${end} 290H60V180`);
    let I = r.I;
    flow += dots(back, r.I, s.t) + dots(main, r.I, s.t) + dots(`M60 50H${xs[0]}`, r.I, s.t) + dots(`M${xs[0]} 290H60`, r.I, s.t);
    xs.forEach((x, k) => {
      const id = brs[k], branch = `M${x} 50V290`; g += wire(branch) + `<circle cx="${x}" cy="50" r="4" fill="var(--text-primary)"/><circle cx="${x}" cy="290" r="4" fill="var(--text-primary)"/>`;
      const short = s.short && id === 'R2', through = short ? r.bypass : e[id].I;
      flow += dots(short ? `M${x} 50V135H${x - 36}V215H${x}V290` : branch, through, s.t); g += bulb(x, 170, id, s, e[id]);
      I = I === Infinity ? (through === Infinity ? 0 : I) : I - through;
      if (k < xs.length - 1) flow += dots(`M${x} 50H${xs[k + 1]}`, I, s.t) + dots(`M${xs[k + 1]} 290H${x}`, I, s.t);
      if (id === 'R2') {
        if (s.short) g += wire(`M${x} 135H${x - 36}V215H${x}`, '#EF4444');
        if (!s.s2) g += `<rect x="${x - 6}" y="96" width="12" height="30" fill="var(--bg-card)"/>${wire(`M${x} 126L${x + 16} 100`, '#EF4444')}${text(x - 14, 114, 'S₂')}`;
      }
    });
    if (!par) g += bulb(180, 50, 'R1', s, e.R1, true);
  }
  if (s.layout === 'series' && !s.s2) { const x = o.three ? 340 : 430; g += `<rect x="${x - 58}" y="42" width="28" height="16" fill="var(--bg-card)"/>${wire(`M${x - 58} 50L${x - 34} 32`, '#EF4444')}${text(x - 46, 26, 'S₂')}`; }
  // công tắc chính, ampe kế, nguồn
  g += flow + `<rect x="120" y="282" width="40" height="16" fill="var(--bg-card)"/>${wire(s.main ? 'M120 290H160' : 'M120 290L156 268', s.main ? 'var(--text-primary)' : '#EF4444')}<circle cx="120" cy="290" r="4" fill="var(--text-primary)"/><circle cx="160" cy="290" r="4" fill="var(--text-primary)"/>${text(140, 312, 'S')}`;
  g += `<circle cx="60" cy="236" r="22" fill="var(--bg-card)" stroke="#F59E0B" stroke-width="2.5"/>${text(60, 233, 'A')}${text(60, 248, amp(r.I), 'pp-tick')}`;
  g += `<rect x="38" y="152" width="44" height="26" fill="var(--bg-card)"/>${wire('M40 156H80', 'var(--text-primary)')}<path d="M48 172H72" stroke="var(--text-primary)" stroke-width="6"/>${text(92, 160, '+')}${text(92, 182, '−')}${text(8, 132, `${s.U} V`, '', 'start')}`;
  return svg(660, 320, g, i('Sơ đồ mạch điện', 'Circuit schematic'));
}
function table(s, i) {
  const o = opts(s), r = solveCircuit(o), ids = o.three ? ['R1', 'R2', 'R3'] : ['R1', 'R2'];
  return `<table class="pp-table"><thead><tr><th>${i('Phần tử', 'Element')}</th><th>${i('Vôn kế', 'Voltmeter')} V</th><th>${i('Ampe kế', 'Ammeter')} A</th><th>P (W)</th></tr></thead><tbody>${ids.map((k) => `<tr><th>${k}</th><td>${num(r.each[k].V, 2)}</td><td>${amp(r.each[k].I)}</td><td>${num(r.each[k].P, 2)}</td></tr>`).join('')}</tbody></table>`;
}

export default {
  id: 'dc', animated: true,
  state: () => ({ layout: 'series', three: false, U: 12, R1: 4, R2: 8, R3: 8, main: true, s2: true, short: false }),
  controls: [
    { k: 'layout', type: 'seg', wide: true, label: ['Kiểu mạch', 'Layout'], options: [['series', 'Nối tiếp', 'Series'], ['parallel', 'Song song', 'Parallel'], ['mixed', 'Hỗn hợp', 'Mixed']] },
    { k: 'U', type: 'range', label: ['Hiệu điện thế V', 'Voltage'], min: 1, max: 24, step: 1, fmt: (v) => `${v} V` },
    { k: 'R1', type: 'range', label: ['R₁', 'R₁'], min: 1, max: 24, step: 1, fmt: (v) => `${v} Ω` },
    { k: 'R2', type: 'range', label: ['R₂', 'R₂'], min: 1, max: 24, step: 1, fmt: (v) => `${v} Ω` },
    { k: 'R3', type: 'range', label: ['R₃', 'R₃'], min: 1, max: 24, step: 1, fmt: (v) => `${v} Ω`, hide: (s) => !s.three && s.layout !== 'mixed' },
    { k: 'three', type: 'toggle', label: ['Thêm R₃', 'Add R₃'], hide: (s) => s.layout === 'mixed' },
    { k: 'main', type: 'toggle', label: ['Công tắc S đóng', 'Switch S closed'] },
    { k: 's2', type: 'toggle', label: ['Công tắc S₂ (nhánh R₂) đóng', 'R₂ switch closed'] },
    { k: 'short', type: 'toggle', label: ['Đoản mạch R₂', 'Short circuit R₂'] }
  ],
  readouts(s) {
    const r = solveCircuit(opts(s));
    return [['R tương đương', 'R_eq', r.Req === Infinity ? '∞' : `${num(r.Req, 2)} Ω`], ['Dòng mạch chính', 'Total current', `${amp(r.I)} A`], ['Công suất nguồn', 'Source power', r.dead ? '∞' : `${num(r.P, 1)} W`]];
  },
  status(s) {
    const r = solveCircuit(opts(s));
    if (!s.main) return ['Công tắc S mở: I = 0 ở mọi nơi.', 'Switch S open: I = 0 everywhere.'];
    if (r.dead) return ['⚠️ Đoản mạch nguồn lí tưởng: R_eq = 0, dòng tiến tới vô hạn, cầu chì phải ngắt. Các đèn tắt.', 'Ideal source short-circuited: R_eq = 0, current grows without limit and the fuse must blow. Lamps go out.'];
    if (r.open) return ['Mạch hở: không có dòng; toàn bộ V nguồn rơi trên chỗ hở.', 'Open circuit: no current; the full supply voltage appears across the gap.'];
    if (s.short && s.s2) return ['R₂ bị nối tắt: dòng đi qua dây, R₂ có V = 0 nên P = 0.', 'R₂ is shorted: current takes the wire, so V = 0 and P = 0 for R₂.'];
    return s.layout === 'series' ? ['Nối tiếp: I bằng nhau, V chia theo tỉ lệ R.', 'Series: same I, voltage splits in proportion to R.'] : s.layout === 'parallel' ? ['Song song: V bằng nhau, dòng cộng lại; R_eq < R nhỏ nhất.', 'Parallel: same V, currents add; R_eq is below the smallest R.'] : ['Hỗn hợp: gộp cụm song song trước, rồi cộng với R₁.', 'Mixed: reduce the parallel pair first, then add R₁.'];
  },
  panel: (s, i) => `${schematic(s, i)}${table(s, i)}<h3>${i('Các bước tính R_eq', 'R_eq steps')}</h3>${steps(opts(s)).map((x) => `<div class="pp-say">${x}</div>`).join('')}`
};
