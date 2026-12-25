import { R, corners, solve, isCycle, cycleTotals, carnotEta, signed, maxwell, vProb } from '../lib/thermo.js';
import { num, svg, text, line, path, axes } from '../svg.js';

const MODES = [['isothermal', 'Đẳng nhiệt', 'Isothermal'], ['isobaric', 'Đẳng áp', 'Isobaric'], ['isochoric', 'Đẳng tích', 'Isochoric'], ['adiabatic', 'Đoạn nhiệt', 'Adiabatic'], ['rect', 'Chu trình chữ nhật', 'Rectangular cycle'], ['carnot', 'Chu trình Carnot', 'Carnot cycle']];
export const xOf = (s) => (isCycle(s.mode) ? s.p : s.mode === 'isochoric' ? s.T : s.V);
export const now = (s) => solve(s.mode, xOf(s), s);
const sg = (x) => `${x > 0.5 ? '+' : ''}${num(Math.round(x) || 0)} J`;
// Dấu dòng nhiệt tức thời = đạo hàm Q theo hướng đang đi
function move(s, key, value) {
  const before = now(s).Q; s[key] = value; const after = now(s);
  s.flow = isCycle(s.mode) ? Math.sign(after.heat) : Math.sign(Math.round((after.Q - before) * 100));
}
export function bounds(s) {
  if (s.mode === 'carnot') { const c = corners('carnot', s); return { V: Math.ceil((c[2].V * 1.08) / 4) * 4, P: Math.ceil((c[0].P * 1.1) / 100) * 100 }; }
  return { V: 28, P: s.mode === 'rect' ? 500 : 700 };
}
function points(s, to) {
  const n = isCycle(s.mode) ? 120 : 40, from = isCycle(s.mode) ? 0 : s.mode === 'isochoric' ? 300 : 12, out = [];
  for (let i = 0; i <= n; i++) out.push(solve(s.mode, from + ((to - from) * i) / n, s));
  if (isCycle(s.mode)) for (let k = 1; k < 4; k++) if (k / 4 < to) out.splice(out.findIndex((p, i) => (to * i) / n > k / 4), 0, solve(s.mode, k / 4, s));
  return out;
}
function pv(s, i) {
  const b = bounds(s), a = axes({ w: 330, h: 230, xmax: b.V, ymax: b.P, xl: 'V (L)', yl: 'P (kPa)', nx: 4, ny: b.P / 100 }), P = (p) => [a.X(p.V), a.Y(p.P)], cur = now(s);
  let g = a.g;
  const done = points(s, xOf(s)).map(P);
  if (isCycle(s.mode)) {
    const loop = points(s, 0.99999).map(P), c = corners(s.mode, s);
    g += `<path d="M${loop.join('L')}Z" fill="#14B8A6" fill-opacity=".25"/>` + path(loop, 'var(--text-secondary)', 1.5) + c.map((p, k) => text(a.X(p.V) + (k < 2 ? -10 : 10), a.Y(p.P) - 6, 'ABCD'[k])).join('');
    g += text(a.X((c[0].V + c[2].V) / 2), a.Y((c[1].P + c[3].P) / 2), 'W_net');
  } else if (s.mode !== 'isochoric') {
    g += `<path d="M${done.join('L')}L${a.X(cur.V)} ${a.Y(0)}L${a.X(12)} ${a.Y(0)}Z" fill="${cur.W >= 0 ? '#14B8A6' : '#F43F5E'}" fill-opacity=".3"/>`;
  }
  g += path(done, '#0EA5E9', 3.5) + `<circle cx="${done.at(-1)[0]}" cy="${done.at(-1)[1]}" r="6" fill="#F97316" stroke="var(--bg-card)" stroke-width="2"/>`;
  return svg(400, 295, g, i('Đồ thị P–V', 'P–V diagram'));
}
function speeds(s, i) {
  const T = now(s).T, a = axes({ w: 330, h: 230, x0: 56, xmax: 4000, ymax: 0.0012, xl: 'v (m/s)', yl: 'f(v)', ny: 3 });
  const curve = (t) => Array.from({ length: 81 }, (_, k) => [a.X(k * 50), a.Y(maxwell(k * 50, t))]);
  const g = a.g + path(curve(300), 'var(--text-secondary)', 1.5, 'stroke-dasharray="5 5"') + path(curve(T), '#F97316', 3) + line(a.X(vProb(T)), a.Y(0), a.X(vProb(T)), a.Y(maxwell(vProb(T), T)), '#F97316', 1.5) +
    text(390, 30, `${num(T)} K`, '', 'end', '#F97316') + text(390, 48, `v_p = ${num(vProb(T))} m/s`, 'pp-tick', 'end') + text(390, 66, '- - 300 K', 'pp-tick', 'end');
  return svg(400, 295, g, i('Phân bố tốc độ phân tử', 'Speed distribution'));
}
const SAY = {
  isothermal: ['T không đổi nên ΔU = 0: nhiệt trao đổi đúng bằng công.', 'Constant T, so ΔU = 0: heat equals work.'],
  isobaric: ['P không đổi: W = PΔV (hình chữ nhật dưới đường).', 'Constant P: W = PΔV, the rectangle under the line.'],
  isochoric: ['V không đổi nên W = 0: toàn bộ nhiệt đổi nội năng.', 'Constant V, so W = 0: all heat changes U.'],
  adiabatic: ['Q = 0: khí giãn thì lấy nội năng để sinh công nên nguội đi.', 'Q = 0: expanding gas pays for the work from U and cools.'],
  rect: ['Diện tích vòng kín là W_net. Đi thuận chiều kim đồng hồ: động cơ nhiệt.', 'The enclosed area is W_net. Clockwise means heat engine.'],
  carnot: ['Hai đẳng nhiệt + hai đoạn nhiệt. Sau một vòng ΔU = 0 nên W_net = Q_H − Q_C.', 'Two isotherms and two adiabats. ΔU = 0 per cycle, so W_net = Q_H − Q_C.']
};

export default {
  id: 'gas', animated: true,
  state: () => ({ mode: 'isothermal', V: 18, T: 300, p: 0, th: 227, tc: 27, chem: 0, dir: 1, flow: 1 }),
  controls: [
    { k: 'mode', type: 'seg', wide: true, label: ['Quá trình', 'Process'], options: MODES },
    { k: 'V', type: 'range', label: ['Thể tích', 'Volume'], min: 6, max: 24, step: 0.1, fmt: (v) => `${num(v, 1)} L`, hide: (s) => isCycle(s.mode) || s.mode === 'isochoric' },
    { k: 'T', type: 'range', label: ['Nhiệt độ', 'Temperature'], min: 150, max: 600, step: 1, fmt: (v) => `${num(v)} K = ${num(v - 273)} °C`, hide: (s) => s.mode !== 'isochoric' },
    { k: 'p', type: 'range', label: ['Vị trí trên chu trình', 'Cycle progress'], min: 0, max: 0.999, step: 0.001, fmt: (v) => ['A→B', 'B→C', 'C→D', 'D→A'][Math.floor(v * 4)], hide: (s) => !isCycle(s.mode) },
    { k: 'th', type: 'range', label: ['Nguồn nóng t_H (°C)', 'Hot reservoir (°C)'], min: 127, max: 327, step: 1, fmt: (v) => `${v} °C = ${v + 273} K`, hide: (s) => s.mode !== 'carnot' },
    { k: 'tc', type: 'range', label: ['Nguồn lạnh t_C (°C)', 'Cold reservoir (°C)'], min: -23, max: 77, step: 1, fmt: (v) => `${v} °C = ${v + 273} K`, hide: (s) => s.mode !== 'carnot' },
    { k: 'chem', type: 'seg', wide: true, label: ['Quy ước dấu', 'Sign convention'], options: [[0, 'Vật lý: Q = ΔU + W_by', 'Physics'], [1, 'Hóa học: ΔU = q + w_on', 'Chemistry']] }
  ],
  set(s, k) {
    if (k === 'mode') { Object.assign(s, { V: 12, T: 300, p: 0, dir: 1, flow: 0 }); if (!s.playing) { s.V = 20; s.T = 480; s.p = 0.375; } }
    else if (k === 'V' || k === 'T' || k === 'p') { s.playing = false; const to = s[k]; s[k] = s.prev?.[k] ?? to; move(s, k, to); }
    s.prev = { V: s.V, T: s.T, p: s.p };
  },
  step(s, dt) {
    if (isCycle(s.mode)) move(s, 'p', (s.p + dt * 0.07) % 0.999);
    else {
      const k = s.mode === 'isochoric' ? 'T' : 'V', [lo, hi, rate] = k === 'T' ? [150, 600, 70] : [6, 24, 2.8]; let v = s[k] + s.dir * rate * dt;
      if (v >= hi) { v = hi; s.dir = -1; } else if (v <= lo) { v = lo; s.dir = 1; }
      move(s, k, v);
    }
    s.prev = { V: s.V, T: s.T, p: s.p };
  },
  readouts(s) {
    const c = now(s), g = signed(c, !!s.chem);
    const rows = [['Áp suất P', 'Pressure', `${num(c.P)} kPa`], ['Thể tích V', 'Volume', `${num(c.V, 1)} L`], ['Nhiệt độ T', 'Temperature', `${num(c.T)} K`], ['ΔU', 'ΔU', sg(g.dU)],
      s.chem ? ['q (hệ nhận)', 'q (into system)', sg(g.q)] : ['Q (khí nhận)', 'Q (into gas)', sg(g.q)],
      s.chem ? ['w_on (công lên khí)', 'w_on', sg(g.w)] : ['W_by (khí sinh công)', 'W_by', sg(g.w)]];
    if (isCycle(s.mode)) {
      const t = cycleTotals(s.mode, s);
      rows.push(['W_net một vòng', 'W_net per cycle', `${num(t.W)} J`], ['Q nhận vào', 'Heat absorbed', `${num(t.Qin)} J`], ['η = W_net/Q_in', 'Efficiency', `${num(t.eta * 100, 1)}%`]);
      if (s.mode === 'carnot') { const e = carnotEta(s.th, s.tc); rows.push(['1 − T_C/T_H (K)', 'in kelvin', `1 − ${e.TC}/${e.TH} = ${num(e.eta * 100, 1)}%`], ['✗ Nếu dùng °C', '✗ Celsius trap', `${num(e.celsius * 100, 1)}%`]); }
    }
    return rows;
  },
  status(s) {
    const [vi, en] = SAY[s.mode], law = s.chem ? 'ΔU = q + w' : 'Q = ΔU + W';
    return [`${law}. ${vi}`, `${law}. ${en}`];
  },
  panel: (s, i) => `<div class="pp-pair">${pv(s, i)}${speeds(s, i)}</div>`,
  flat: (s) => pv(s, (vi) => vi),
  scene: () => import('../scenes/gas.js')
};
