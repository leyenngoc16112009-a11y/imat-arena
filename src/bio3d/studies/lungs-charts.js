// Biểu đồ mini của phổi: spirogram thể tích phổi và đường cong O₂–Hb (Bohr).
import { frame, text, line, curve, dot, axes, svg, f1 } from '../charts.js';
import { breath, volumes, lungVolume, bohr, sat, P50 } from './lungs-physio.js';

export function spirogram(st) {
  const v = volumes(st.vent, st.lesion === 'ptx'), f = frame({ w: 340, h: 210, l: 8, r: 64, t: 12, b: 10, x: [0, 2], y: [0, 6000] }), W = f.sx(2) - f.sx(0), band = (lo, hi, cls) => `<rect class="${cls}" x="${f1(f.sx(0))}" y="${f1(f.sy(hi))}" width="${f1(W)}" height="${f1(Math.max(1, f.sy(lo) - f.sy(hi)))}"/>`;
  const R = v.RV, E = v.RV + v.ERV, T = E + v.TV, A = v.TLC, lab = (lo, hi, s) => text(f.sx(0) + 6, (f.sy(lo) + f.sy(hi)) / 2 + 4, s, 'tb');
  const pts = Array.from({ length: 121 }, (_, i) => { const ph = (i / 60) % 1; return [i / 60, lungVolume(breath(ph === 0 && i ? 0.999 : ph).e0, v)]; });
  const ph = ((st.phase % 1) + 1) % 1, cur = lungVolume(breath(ph).e0, v);
  const body = band(0, R, 'b1') + band(R, E, 'b2') + band(E, T, 'b3') + band(T, A, 'b4') + lab(0, R, `RV ${Math.round(v.RV)}`) + lab(R, E, `ERV ${Math.round(v.ERV)}`) + lab(E, T, `TV ${Math.round(v.TV)}`) + lab(T, A, `IRV ${Math.round(v.IRV)}`)
    + curve(f, pts, 'c1') + dot(f, ph, cur, 'm') + line(f, 2, R, 2, A, 'br') + text(f.sx(2) + 6, f.sy((R + A) / 2) + 4, `VC ${Math.round(v.VC)}`, 'tb') + text(f.sx(2) + 6, f.sy(A) + 4, `TLC ${Math.round(v.TLC)}`, 't') + text(f.sx(2) + 6, f.sy(R) + 4, 'mL', 't');
  return svg(f, body, `Spirogram: TV ${Math.round(v.TV)}, IRV ${Math.round(v.IRV)}, ERV ${Math.round(v.ERV)}, RV ${Math.round(v.RV)}, VC ${Math.round(v.VC)} mL`);
}

export function bohrCurve(st) {
  const b = bohr(st.bohr, st.vent), f = frame({ w: 340, h: 230, l: 40, r: 12, t: 12, b: 34, x: [0, 140], y: [0, 100] }), pts = (p50) => Array.from({ length: 71 }, (_, i) => [i * 2, sat(i * 2, p50) * 100]);
  const sT = sat(40, b.p50) * 100, sL = sat(100, b.p50) * 100, dir = { right: 'Dịch PHẢI · Hb nhả O₂ dễ hơn', left: 'Dịch TRÁI · Hb giữ O₂ chặt hơn', none: 'Bình thường' }[b.shift];
  const body = axes(f, [[0, '0'], [20, '20'], [40, '40'], [60, '60'], [80, '80'], [100, '100'], [120, '120']], [[0, '0'], [25, '25'], [50, '50'], [75, '75'], [100, '100%']], 'pO₂ (mmHg)') + line(f, 40, 0, 40, 100, 'ref', '3 3') + line(f, 100, 0, 100, 100, 'ref', '3 3') + line(f, 0, 50, 140, 50, 'ref', '2 4')
    + curve(f, pts(P50), 'c0') + curve(f, pts(b.p50), 'c1') + dot(f, 40, sT, 'm') + dot(f, 100, sL, 'm') + dot(f, b.p50, 50, 'm2', 3.5)
    + text(f.sx(40) + 4, f.sy(0) - 6, 'Mô 40', 't') + text(f.sx(100) - 4, f.sy(0) - 6, 'Phổi 100', 't', 'end') + text(f.sx(40) + 7, f.sy(sT) + 15, `${sT.toFixed(0)}%`, 'tb') + text(f.sx(100) - 7, f.sy(sL) + 16, `${sL.toFixed(0)}%`, 'tb', 'end')
    + text(f.sx(138), f.sy(50), `pH ${b.pH.toFixed(2)} · pCO₂ ${b.pCO2.toFixed(0)} · ${b.temp.toFixed(1)}°C`, 'tb', 'end') + text(f.sx(138), f.sy(42), `P50 ${b.p50.toFixed(1)} mmHg (chuẩn 26,8)`, 't', 'end') + text(f.sx(138), f.sy(34), dir, 't', 'end');
  return svg(f, body, `Đường cong O₂–Hb: P50 ${b.p50.toFixed(1)} mmHg, bão hòa ${sT.toFixed(0)}% ở 40 mmHg và ${sL.toFixed(0)}% ở 100 mmHg`);
}
