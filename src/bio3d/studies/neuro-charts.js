// Biểu đồ mini của nơ-ron: đồ thị điện thế hoạt động (đồng bộ với xung 3D) và đồ thị synapse.
import { frame, text, line, curve, dot, axes, svg } from '../charts.js';
import { AP, vm, gNa, gK, synapse } from './neuro-physio.js';

const N = 90, ticks = [[-80, '−80'], [-70, '−70'], [-55, '−55'], [0, '0'], [30, '+30']];
export function apGraph(st) {
  const ttx = st.drug === 'ttx', ache = st.drug === 'ache', amp = st.amp ?? 1, X = ache ? 12 : 6, f = frame({ w: 340, h: 250, l: 40, r: 12, t: 12, b: 84, x: [0, X], y: [-90, 40] }), g = frame({ w: 340, h: 250, l: 40, r: 12, t: 188, b: 24, x: [0, X], y: [0, 1.05] });
  const T = (i) => (i / N) * 5, one = (off) => Array.from({ length: N + 1 }, (_, i) => [off + T(i), vm(i / N, { amp, ttx })]), trace = ache ? [...one(0), ...one(5.5)] : one(0.5);
  const gn = (off) => Array.from({ length: N + 1 }, (_, i) => [off + T(i), gNa(i / N, ttx)]), gk = (off) => Array.from({ length: N + 1 }, (_, i) => [off + T(i), gK(i / N)]);
  const tau = st.tau ?? 0, t0 = ache ? 0 : 0.5, mark = (off) => dot(f, off + tau * 5, vm(tau, { amp, ttx }), 'm');
  const xt = Array.from({ length: Math.floor(X / 2) + 1 }, (_, i) => [i * 2, String(i * 2)]);
  const body = axes(f, [], ticks, '') + line(f, 0, AP.thr, X, AP.thr, 'ref', '4 3') + curve(f, trace, 'c1') + mark(t0) + (ache ? mark(5.5) : '')
    + text(f.sx(X) - 4, f.sy(AP.thr) - 5, 'ngưỡng', 't', 'end') + text(f.l + 6, f.sy(AP.peak) + 12, 'Na⁺ vào', 'ta') + text(f.l + 70, f.sy(-86) - 2, 'K⁺ ra', 'tk') + text(f.l - 36, 10, 'mV', 't')
    + curve(g, ache ? [...gn(0), ...gn(5.5)] : gn(0.5), 'cNa') + curve(g, ache ? [...gk(0), ...gk(5.5)] : gk(0.5), 'cK') + line(g, 0, 0, X, 0, 'g') + xt.map(([v, s]) => text(g.sx(v), g.h - 8, s, 't', 'middle')).join('') + text(g.l, g.t - 5, 'độ dẫn: g Na⁺ (vàng) · g K⁺ (xanh)', 't') + text(g.l - 6, g.h - 8, 'ms', 't', 'end');
  return svg(f, body, `Điện thế hoạt động: nghỉ −70, ngưỡng −55, đỉnh +30, quá phân cực −80 mV. Hiện tại ${vm(tau, { amp, ttx }).toFixed(0)} mV`);
}
export function synapseGraph(st) {
  const o = { ttx: st.drug === 'ttx', ache: st.drug === 'ache' }, f = frame({ w: 340, h: 230, l: 40, r: 12, t: 12, b: 28, x: [0, 1], y: [-90, 40] }), pts = (k) => Array.from({ length: 101 }, (_, i) => [i / 100, k(synapse(i / 100, o))]), p = st.syn, s = synapse(p, o);
  const body = axes(f, [[0, '1'], [0.14, '2'], [0.32, '3'], [0.5, '4'], [0.74, '5']], ticks, 'bước 1–5') + line(f, 0, AP.thr, 1, AP.thr, 'ref', '4 3') + line(f, p, -90, p, 40, 'cur')
    + curve(f, pts((x) => x.pre), 'c1') + curve(f, pts((x) => -85 + x.ca * 40), 'cCa') + curve(f, pts((x) => x.post), 'cPost') + dot(f, p, s.post, 'm2', 4)
    + text(f.sx(0.19), f.sy(AP.peak) + 12, 'xung trước synapse', 'ta') + text(f.sx(0.62), f.sy(-38), o.ache ? 'EPSP kéo dài (AChE)' : 'EPSP sau synapse', 'tp') + text(f.sx(0.27), f.sy(-30), 'Ca²⁺ vào', 'tk', 'middle');
  return svg(f, body, 'Synapse hóa học: xung trước synapse, Ca²⁺ vào cúc tận cùng và điện thế sau synapse theo các bước');
}
