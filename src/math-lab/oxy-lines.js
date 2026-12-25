// Tab Đường thẳng: kéo A, B, P; song song / vuông góc / hình chiếu / đối xứng / đường thứ hai.
import * as G from './lib/plane.js';
import { dec } from './lib/exact.js';
import { tl, t, btn } from './shell.js';

const BLUE = '#0EA5E9', AMB = '#F59E0B', VIO = '#A855F7', GREEN = '#22C55E', RED = '#F43F5E';
const pt = (p) => `(${dec(p[0])}; ${dec(p[1])})`;

export function linesTab(ui) {
  const fresh = () => ({ A: [-4, -2], B: [4, 2], P: [-2, 3], C: [-3, 4], D: [3, -4], eq: null, par: false, perp: false, proj: true, refl: false, two: false, drill: null });
  let s = fresh();
  const main = () => s.eq || G.lineThrough(s.A, s.B);
  const drag = (k) => ({ p: s[k], set: (p) => { const q = p.map((v) => G.snap(v, ui.snap())), other = { A: 'B', B: 'A', C: 'D', D: 'C' }[k]; if (other && q[0] === s[other][0] && q[1] === s[other][1]) return; s[k] = q; if (k === 'A' || k === 'B') s.eq = null; if (s.drill) s.drill.result = null; } });
  const place = (l) => { s.eq = l; [s.A, s.B] = G.pointsOn(l); };

  return {
    id: 'lines',
    handles: () => ['A', 'B', ...(s.drill ? [] : ['P', ...(s.two ? ['C', 'D'] : [])])].map(drag),
    draw(f) {
      const l = main();
      if (s.drill) {
        const done = s.drill.result != null;
        return `${done ? f.line(s.drill.target, GREEN, { dash: true }) : ''}${f.line(l, BLUE)}${f.handle(s.A, BLUE, 'A')}${f.handle(s.B, BLUE, 'B')}`;
      }
      const H = G.project(s.P, l), R = G.reflect(s.P, l);
      let out = f.line(l, BLUE);
      if (s.par) out += f.line(G.parallelThrough(s.P, l), VIO, { dash: true, w: 2.4 });
      if (s.perp) out += f.line(G.perpThrough(s.P, l), GREEN, { dash: true, w: 2.4 });
      if (s.refl) out += f.seg(s.P, R, RED, { dash: true }) + f.dot(R, RED, 'P′') + f.dot(H, AMB, 'H');
      else if (s.proj) out += f.seg(s.P, H, AMB, { dash: true }) + f.dot(H, AMB, 'H');
      if (s.two) {
        const m = G.lineThrough(s.C, s.D), x = G.intersect(l, m);
        out += f.line(m, RED);
        if (x.rel === 'cross') out += f.dot(x.p, AMB, 'I', 6);
        out += f.handle(s.C, RED, 'C') + f.handle(s.D, RED, 'D');
      }
      return out + f.handle(s.A, BLUE, 'A') + f.handle(s.B, BLUE, 'B') + f.handle(s.P, AMB, 'P');
    },
    controls() {
      if (s.drill) return `<p class="ml2-eq">${tl('Kéo A, B để đường thẳng khớp', 'Drag A, B to match')}: ${s.drill.text}</p><div class="h3-row">${btn('check', '', t('Kiểm tra', 'Check'))}${btn('drill', 'new', t('Đề khác', 'New target'))}${btn('drill', 'off', t('Thoát', 'Exit'))}</div>`;
      const num = (k, label) => `<label class="ml2-num">${label}<input type="number" step="any" data-k="${k}" aria-label="${label}"></label>`;
      return `<div class="h3-row">${num('a', 'a')}${num('b', 'b')}${num('c', 'c')}</div><div class="h3-row">${num('m', 'm')}${num('q', 'q')}</div>
        <div class="h3-row">${btn('flag', 'par', t('Song song qua P', 'Parallel via P'), s.par)}${btn('flag', 'perp', t('Vuông góc qua P', 'Perpendicular via P'), s.perp)}${btn('flag', 'proj', t('Hình chiếu H', 'Projection H'), s.proj)}${btn('flag', 'refl', t('Đối xứng P′', 'Reflection P′'), s.refl)}${btn('flag', 'two', t('Đường thứ hai CD', 'Second line CD'), s.two)}${btn('drill', 'new', t('Kéo đúng phương trình', 'Blind-match drill'))}</div>`;
    },
    values() {
      const l = main(), sl = G.slope(l);
      return { a: l.a, b: l.b, c: l.c, m: sl ? Number(sl.m.toFixed(4)) : '', q: sl ? Number(sl.q.toFixed(4)) : '' };
    },
    read() {
      if (s.drill) {
        const r = s.drill.result;
        if (r == null) return `<p>${tl('Phương trình của đường đang kéo được ẩn cho tới khi bạn bấm Kiểm tra.', 'Your line’s equation stays hidden until you press Check.')}</p>`;
        return `<p class="h3-fb">${r ? '✓ Khớp chính xác · Exact match' : '✗ Chưa khớp · Not yet'}</p><p class="ml2-eq">Đề: ${s.drill.text}<br>Bạn: ${G.lineText(main())}<br>Đáp án: ${G.lineText(s.drill.target)} ⇔ ${G.slopeText(s.drill.target)}</p>`;
      }
      const l = main(), H = G.project(s.P, l), rows = [`d: ${G.lineText(l)}`, `d: ${G.slopeText(l)}`, `n = (${dec(l.a, 3)}; ${dec(l.b, 3)}) · u = (${dec(-l.b, 3)}; ${dec(l.a, 3)})`, `d(P, d) = ${dec(G.distance(s.P, l), 3)}`];
      if (s.proj || s.refl) rows.push(`H = ${pt(H)}`);
      if (s.refl) rows.push(`P′ = ${pt(G.reflect(s.P, l))}`);
      if (s.par) rows.push(`∥: ${G.lineText(G.parallelThrough(s.P, l))}`);
      if (s.perp) { const p = G.perpThrough(s.P, l); rows.push(`⊥: ${G.lineText(p)}`, G.slope(l) && G.slope(p) && G.slope(l).m ? `m·m′ = ${dec(G.slope(l).m * G.slope(p).m)}` : 'Một đường đứng, một đường ngang: không dùng m·m′ = −1'); }
      if (s.two) {
        const m = G.lineThrough(s.C, s.D), x = G.intersect(l, m);
        rows.push(`CD: ${G.lineText(m)}`, x.rel === 'cross' ? `I = ${pt(x.p)} · φ = ${dec(G.lineAngle(l, m), 1)}°` : x.rel === 'same' ? 'Hai đường trùng nhau · coincident' : 'Song song · parallel (không giao)', `a₁a₂ + b₁b₂ = ${dec(l.a * m.a + l.b * m.b, 3)}${Math.abs(l.a * m.a + l.b * m.b) < 1e-9 ? ' → ⊥' : ''}`);
      }
      return `<p class="ml2-eq">${rows.join('<br>')}</p>`;
    },
    input(k, v) {
      const cur = this.values();
      if (k === 'm' || k === 'q') place(G.tidy({ a: k === 'm' ? v : cur.m || 0, b: -1, c: k === 'q' ? v : cur.q || 0 }));
      else { const l = { ...main(), [k]: v }; if (l.a || l.b) place(G.tidy(l)); }
    },
    act(act, val) {
      if (act === 'flag') { s[val] = !s[val]; return 'render'; }
      if (act === 'check') { s.drill.result = G.sameLine(main(), s.drill.target); return 'render'; }
      if (act === 'drill') {
        if (val === 'off') s.drill = null;
        else {
          let target; do target = G.lineTarget(); while (G.sameLine(target, G.lineThrough([-4, -2], [4, 2])));
          const asSlope = Math.random() < 0.5 && G.slope(target) && Number.isInteger(G.slope(target).m * 4) && Number.isInteger(G.slope(target).q * 4);
          s.eq = null; s.A = [-4, -2]; s.B = [4, 2];
          s.drill = { target, text: asSlope ? G.slopeText(target) : G.lineText(target), result: null };
        }
        return 'render';
      }
      return null;
    }
  };
}
