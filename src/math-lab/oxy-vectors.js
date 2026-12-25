// Tab Vectơ Oxy: kéo ngọn u, v; tổng, hiệu, hình chiếu, tích vô hướng, cos, ⊥ / ∥.
import * as G from './lib/plane.js';
import { dec } from './lib/exact.js';
import { t, btn } from './shell.js';

const BLUE = '#0EA5E9', RED = '#F43F5E', VIO = '#A855F7', GREEN = '#22C55E', AMB = '#F59E0B', O = [0, 0];
const pt = (p) => `(${dec(p[0])}; ${dec(p[1])})`;

export function vectorsTab(ui) {
  const s = { u: [4, 3], v: [-3, 4], sum: true, diff: false, proj: false, mag: true, dot: true, cos: true };
  const drag = (k) => ({ p: s[k], set: (p) => { s[k] = p.map((v) => G.snap(v, ui.snap())); } });
  return {
    id: 'vec',
    handles: () => [drag('u'), drag('v')],
    draw(f) {
      const r = G.vectors(s.u, s.v);
      let out = '';
      if (s.sum) out += f.seg(s.u, r.sum, 'var(--text-secondary)', { dash: true, w: 1.6 }) + f.seg(s.v, r.sum, 'var(--text-secondary)', { dash: true, w: 1.6 }) + f.vector(O, r.sum, VIO) + f.label(r.sum, 'u+v', VIO);
      if (s.diff) out += f.vector(s.v, s.u, GREEN) + f.label(G.times(G.plus(s.u, s.v), 0.5), 'u−v', GREEN);
      if (s.proj) out += f.seg(s.u, r.proj, AMB, { dash: true }) + f.vector(O, r.proj, AMB, { w: 6 }) + f.label(r.proj, 'proj', AMB, 8, 20);
      return out + f.vector(O, s.u, BLUE) + f.vector(O, s.v, RED) + f.handle(s.u, BLUE, 'u') + f.handle(s.v, RED, 'v');
    },
    controls() {
      const num = (k, label) => `<label class="ml2-num">${label}<input type="number" step="any" data-k="${k}" aria-label="${label}"></label>`;
      return `<div class="h3-row">${num('u0', 'u₁')}${num('u1', 'u₂')}${num('v0', 'v₁')}${num('v1', 'v₂')}</div>
        <div class="h3-row">${[['sum', 'u + v'], ['diff', 'u − v'], ['proj', t('Hình chiếu', 'Projection')], ['mag', t('Độ dài', 'Magnitudes')], ['dot', t('Tích vô hướng', 'Dot product')], ['cos', 'cos θ']].map(([k, label]) => btn('flag', k, label, s[k])).join('')}</div>`;
    },
    values: () => ({ u0: s.u[0], u1: s.u[1], v0: s.v[0], v1: s.v[1] }),
    read() {
      const r = G.vectors(s.u, s.v), rows = [`u = ${pt(s.u)} · v = ${pt(s.v)}`];
      const exact = (text, val) => (/√/.test(text) ? `${text} ≈ ${dec(val, 3)}` : dec(val, 3));
      if (s.sum) rows.push(`u + v = ${pt(r.sum)}`);
      if (s.diff) rows.push(`u − v = ${pt(r.diff)}`);
      if (s.mag) rows.push(`|u| = ${exact(G.normText(s.u), r.nu)} · |v| = ${exact(G.normText(s.v), r.nv)}`);
      if (s.dot) rows.push(`u·v = ${dec(s.u[0])}·${dec(s.v[0])} + ${dec(s.u[1])}·${dec(s.v[1])} = ${dec(r.dot, 4)}`);
      if (s.cos) rows.push(r.cos == null ? 'cos θ không xác định (vectơ 0)' : `cos θ = ${exact(G.cosText(s.u, s.v), r.cos)} · θ = ${dec(r.angle, 1)}°`);
      if (s.proj) rows.push(`proj_v u = ${pt(r.proj)}`);
      const badges = `${r.perp ? '<span class="ml2-badge">⊥ Vuông góc</span>' : ''}${r.parallel ? '<span class="ml2-badge">∥ Cùng phương</span>' : ''}`;
      return `<div>${badges}</div><p class="ml2-eq">${rows.join('<br>')}</p>`;
    },
    input(k, v) { s[k[0]] = [...s[k[0]]]; s[k[0]][Number(k[1])] = v; },
    act(act, val) { if (act === 'flag') { s[val] = !s[val]; return 'render'; } return null; }
  };
}
