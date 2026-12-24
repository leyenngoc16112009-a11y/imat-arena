// Đồ thị chiều dài băng theo mức co: A nằm ngang (không đổi), I và H đi xuống.
import { frame, axes, curve, dot, line, text, svg } from '../charts.js';
import { bands } from './sarcomere-physio.js';

const X = Array.from({ length: 41 }, (_, i) => i / 40);
export function bandChart(s) {
  const f = frame({ x: [0, 1], y: [0, 2.6], h: 205, r: 74 }), b = bands(s.c);
  const series = [['L', 'c0', 't', 'Z–Z ▼'], ['A', 'cPost', 'tp', 'A giữ ='], ['I', 'c1', 'tb', 'I ▼'], ['H', 'cNa', 'ta', 'H ▼']];
  return svg(f, axes(f, [[0, 'giãn'], [0.5, 'mức co'], [1, 'co']], [[0, '0'], [1, '1'], [2, '2']], '', 'µm')
    + series.map(([k, cls, tc, name]) => curve(f, X.map((c) => [c, bands(c)[k]]), cls) + dot(f, s.c, b[k], 'm', 3.5) + text(f.w - f.r + 6, f.sy(bands(1)[k]) + (k === 'H' ? 2 : 4), name, tc)).join('')
    + line(f, s.c, 0, s.c, 2.6, 'cur', '3 3'), 'Băng A không đổi; sarcomere, băng I và vùng H ngắn lại khi co');
}
