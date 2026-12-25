// Lab Mặt nón & Conic: lát cắt 3D đồng bộ với hình phẳng (tiêu điểm, đường chuẩn, đỉnh, tiệm cận) và phương trình chính tắc.
import { stage3d, t, tl, set, btn, slider } from './shell.js';
import { mathShell } from './kit2d.js';
import { frame } from './oxy-svg.js';
import { section, curve2d, curve3d, frameOf } from './lib/conic.js';
import { ex, dec, sqrt } from './lib/exact.js';
import { CONIC } from '../data/math/analysis-content.js';

const NAMES = { circle: ['Đường tròn', 'Circle'], ellipse: ['Elip', 'Ellipse'], parabola: ['Parabol', 'Parabola'], hyperbola: ['Hyperbol', 'Hyperbola'] };
const RULE = { circle: 'α = 90°, e = 0', ellipse: 'β < α < 90°, 0 < e < 1', parabola: 'α = β, e = 1', hyperbola: '0° ≤ α < β, e > 1' };
const T2 = { 30: [1, 3], 45: [1, 1], 60: [3, 1] };
const HEIGHT = 4;

// Đúng phân số khi α, β là góc đặc biệt; còn lại ghi xấp xỉ
const exactCase = (s) => !!T2[s.beta] && [0, 30, 45, 60, 90].includes(s.alpha);
const show = (s, v) => (exactCase(s) && Math.abs(v) < 1e6 ? ex(Math.abs(v) < 1e-12 ? 0 : v).toString() : dec(v, 3));
// Độ dài a, b, c… là căn của một số hữu tỉ: viết dạng √ thay vì ép thành phân số
const surd = (s, v) => (exactCase(s) ? sqrt(v * v)?.toString() ?? dec(v, 3) : dec(v, 3));
const under = (str) => (/[/]/.test(str) ? `(${str})` : str);

export function equation(s, q) {
  if (q.degenerate) return q.kind === 'hyperbola' ? 'Hai đường thẳng cắt nhau tại đỉnh' : q.kind === 'parabola' ? 'Một đường sinh (đường thẳng kép)' : 'Một điểm: đỉnh nón';
  if (q.kind === 'parabola') {
    const four = T2[s.beta] ? sqrt(T2[s.beta][0] / T2[s.beta][1]).mul(ex(2 * s.d)).toString() : dec(4 * q.p, 3);
    return `Y² = ${under(four)}·X`;
  }
  const a2 = show(s, q.a2);
  if (q.kind === 'circle') return `X² + Y² = ${a2}`;
  return `X²/${under(a2)} ${q.kind === 'ellipse' ? '+' : '−'} Y²/${under(show(s, q.b2))} = 1`;
}

// Hình phẳng: gốc ở tâm (đỉnh parabol), trục X là trục đối xứng chính
function plane(s, q) {
  if (q.degenerate) return { span: 5, body: (f) => (q.kind === 'hyperbola' ? [1, -1].map((k) => { const m = k * Math.sqrt(q.e * q.e - 1); return f.seg([-6, -6 * m], [6, 6 * m], '#0EA5E9', { w: 3.4 }); }).join('') : q.kind === 'parabola' ? f.seg([-6, 0], [6, 0], '#0EA5E9', { w: 3.4 }) : f.dot([0, 0], '#0EA5E9', 'đỉnh', 6)) };
  const par = q.kind === 'parabola', o = q.center;
  const xs = [...q.vertices, ...q.foci, ...q.directrices].map((v) => Math.abs(v - o));
  const need = Math.max(...xs, q.b || 0, par ? 4 * q.p : 0, q.kind === 'hyperbola' ? 2 * q.a : 0);
  const span = Math.max(2, Math.min(16, need * 1.3));
  return {
    span,
    body(f) {
      const vline = (x, color) => f.seg([x, -span], [x, span], color, { dash: true, w: 2.4 });
      let html = '';
      if (q.kind === 'hyperbola') html += [1, -1].map((k) => f.seg([-span * 1.5, -k * q.asymptote * span * 1.5], [span * 1.5, k * q.asymptote * span * 1.5], '#A855F7', { dash: true })).join('');
      html += curve2d(q, span * 1.6).map((run) => `<path d="M${run.map(([x, y]) => `${f.X(x).toFixed(1)} ${f.Y(y).toFixed(1)}`).join('L')}" fill="none" stroke="#0EA5E9" stroke-width="3.6"/>`).join('');
      q.directrices.forEach((x, i) => { if (Math.abs(x - o) < span) html += vline(x - o, '#F59E0B') + f.label([x - o, span * 0.86], `Δ${q.directrices.length > 1 ? (i ? '₂' : '₁') : ''}`, '#F59E0B', 5, 0); });
      q.foci.forEach((x, i) => { if (Math.abs(x - o) < span) html += f.dot([x - o, 0], '#F43F5E', q.kind === 'circle' ? 'tâm' : q.foci.length > 1 ? `F${i ? '₂' : '₁'}` : 'F', 6); });
      if (q.kind !== 'circle') q.vertices.forEach((x, i) => { if (Math.abs(x - o) < span) html += f.dot([x - o, 0], '#22C55E', '', 5) + f.label([x - o, 0], par ? 'V' : `V${i ? '₂' : '₁'}`, '#22C55E', -10, 24); });
      return html;
    }
  };
}

export function createConicLab() {
  const s = { beta: 30, alpha: 60, d: 1.5 };
  let gl;
  const snapAlpha = (v) => [s.beta, 0, 30, 45, 60, 90].find((g) => Math.abs(g - v) <= 1) ?? v;
  const side3d = () => { // dự phòng 2D: nhìn từ cạnh, mặt cắt thành một đường thẳng
    const tn = Math.tan((s.beta * Math.PI) / 180), k = 34, X = (x) => 160 + x * k, Y = (y) => 150 - y * k, f = frameOf(s.alpha, s.d);
    const a = f.point(-7), b = f.point(7), run = curve3d(s.alpha, s.beta, s.d, HEIGHT, 360).map((r) => `<path d="M${r.map(([x, y, z]) => `${X(x).toFixed(1)} ${(Y(y) + z * k * 0.18).toFixed(1)}`).join('L')}" fill="none" stroke="#0EA5E9" stroke-width="3"/>`).join('');
    return `<svg viewBox="0 0 320 300" role="img" aria-label="Nón nhìn từ cạnh và mặt phẳng cắt"><defs><clipPath id="mc-clip"><rect width="320" height="300"/></clipPath></defs><g clip-path="url(#mc-clip)"><path d="M${X(-HEIGHT * tn)} ${Y(HEIGHT)}L${X(HEIGHT * tn)} ${Y(-HEIGHT)}M${X(HEIGHT * tn)} ${Y(HEIGHT)}L${X(-HEIGHT * tn)} ${Y(-HEIGHT)}" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M160 5V295" stroke="currentColor" stroke-dasharray="4 4"/><path d="M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}" stroke="#F59E0B" stroke-width="3"/>${run}</g></svg>`;
  };

  const page = {
    title: ['Mặt nón & Đường conic', 'Double cone slicer'],
    render() {
      set(shell.top, `<div class="h3-row" role="group" aria-label="Loại lát cắt">${Object.entries(NAMES).map(([k, v]) => `<button type="button" class="h3-btn" data-act="kind" data-val="${k}" aria-pressed="${section(s.alpha, s.beta, s.d).kind === k}">${t(...v)}</button>`).join('')}</div>`);
    },
    paint() {
      const q = section(s.alpha, s.beta, s.d);
      shell.top.querySelectorAll('[data-act="kind"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === q.kind)));
      ctl.querySelector('[data-out="alpha"]').textContent = `${s.alpha}°`; ctl.querySelector('[data-out="beta"]').textContent = `${s.beta}°`; ctl.querySelector('[data-out="d"]').textContent = dec(s.d);
      ctl.querySelectorAll('input[data-k]').forEach((i) => { if (document.activeElement !== i) i.value = s[i.dataset.k]; });
      ctl.querySelectorAll('[data-act="beta"]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.val) === s.beta)));
      const view = plane(s, q), f = frame(view.span);
      svg.innerHTML = f.grid + view.body(f);
      const len = (v) => surd(s, Math.abs(v)), pm = (v) => `(±${len(v)}; 0)`;
      const rows = q.degenerate ? [] : [
        ...(q.kind === 'circle' ? [['r', len(q.a)]] : q.kind === 'parabola' ? [['p', len(q.p)]] : [['a', len(q.a)], ['b', len(q.b)], ['c', len(q.c)]]),
        ...(q.kind === 'circle' ? [] : q.kind === 'parabola'
          ? [[tl('Tiêu điểm', 'Focus'), `(${len(q.p)}; 0)`], [tl('Đường chuẩn', 'Directrix'), `X = −${under(len(q.p))}`], [tl('Đỉnh', 'Vertex'), '(0; 0)']]
          : [[tl('Tiêu điểm', 'Foci'), pm(q.c)], [tl('Đường chuẩn', 'Directrices'), `X = ±${under(len(q.a / q.e))}`], [tl('Đỉnh', 'Vertices'), pm(q.a)]]),
        ...(q.asymptote ? [[tl('Tiệm cận', 'Asymptotes'), `Y = ±${under(len(q.asymptote))}·X`]] : [])
      ];
      set(shell.side, `<h3><span class="ml2-badge">e ${exactCase(s) ? '=' : '≈'} ${dec(q.e, 3)}</span>${t(...NAMES[q.kind])}</h3><p class="ml2-eq">${RULE[q.kind]}<br>e = cos ${s.alpha}° / cos ${s.beta}°</p><div class="pp-say ml2-eq">${equation(s, q)}</div>
        <dl class="pp-read">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${q.degenerate ? `<div class="ml2-warn">${t('d = 0: mặt phẳng đi qua đỉnh, conic suy biến.', 'd = 0: the plane passes through the apex, so the conic degenerates.')}</div>` : ''}`);
      gl.draw();
    },
    input(k, v) { if (k === 'alpha') s.alpha = snapAlpha(v); else { if (k === 'beta' && s.alpha === s.beta) s.alpha = v; s[k] = v; } },
    act(act, val) {
      if (act === 'kind') s.alpha = val === 'circle' ? 90 : val === 'parabola' ? s.beta : val === 'ellipse' ? (s.beta < 60 ? 60 : 75) : s.beta > 30 ? 30 : 0;
      else if (act === 'alpha') s.alpha = val === 'beta' ? s.beta : Number(val);
      else if (act === 'beta') { if (s.alpha === s.beta) s.alpha = Number(val); s.beta = Number(val); }
      else if (act === 'look') { gl.look(); return null; }
      return null;
    },
    extraCards: () => Object.entries(NAMES).map(([k, [vi, en]]) => [`Cắt nón: khi nào được ${vi} / ${en}?`, RULE[k], 'IMAT Math MathLab conic slice'])
  };
  page.zoom = { zoomBy: (f) => gl.zoomBy(f), reset: () => gl.look(), percent: () => gl.zoom, hint: 'Kéo để xoay mặt nón · chụm hoặc cuộn để phóng' };
  const shell = mathShell('conic', CONIC, page), { root } = shell;
  shell.main.innerHTML = `<div class="h3-stage"></div><section class="h3-card"><div class="pp-ctl">${slider('alpha', 'α · góc mặt phẳng với trục / plane–axis angle', 0, 90, 1, s.alpha)}${slider('beta', 'β · nửa góc ở đỉnh / half-angle', 15, 70, 5, s.beta)}${slider('d', 'd · cách đỉnh / distance from apex', 0, 2.5, 0.25, s.d)}
    <div class="h3-row pp-wide"><span class="h3-lab">α</span>${[90, 60, 45, 30, 0].map((g) => btn('alpha', g, `${g}°`)).join('')}${btn('alpha', 'beta', 'α = β')}</div>
    <div class="h3-row pp-wide"><span class="h3-lab">β</span>${[30, 45, 60].map((g) => btn('beta', g, `${g}°`, false)).join('')}${btn('look', '', 'Đặt lại góc nhìn · Reset view')}</div></div></section>
    <section class="h3-card"><svg class="ma-svg" viewBox="0 0 600 600" role="img" aria-label="Conic trong mặt phẳng cắt: tiêu điểm, đường chuẩn, đỉnh, tiệm cận"></svg><div class="ml2-key"><span style="color:#F43F5E"><i></i>F · tiêu điểm / focus</span><span style="color:#F59E0B"><i></i>Δ · đường chuẩn / directrix</span><span style="color:#22C55E"><i></i>V · đỉnh / vertex</span><span style="color:#A855F7"><i></i>tiệm cận / asymptote</span></div></section>`;
  const ctl = shell.main.querySelector('.pp-ctl'), svg = shell.main.querySelector('.ma-svg');
  gl = stage3d({ host: shell.main.querySelector('.h3-stage'), root, spec: () => ({ id: 'conic', load: () => import('./conic-scene.js') }), state: () => s, flat: side3d, label: () => 'Mô hình 3D: mặt nón hai tầng và mặt phẳng cắt' });
  shell.render();
  return { root, refresh: () => page.paint(), state: () => s };
}
