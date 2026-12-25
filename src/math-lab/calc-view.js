// Lab Giải tích & Tiệm cận: tiếp tuyến kéo được, cực trị, điểm uốn, vùng cấm, tích phân có dấu và diện tích hình học.
import { t, tl, set, btn, slider } from './shell.js';
import { mathShell } from './kit2d.js';
import { frame, draggable } from './oxy-svg.js';
import { PRESETS, domainMin, analyse, tangent, integral, poly } from './lib/calculus.js';
import { dec } from './lib/exact.js';
import { CALC } from '../data/math/analysis-content.js';

const SPAN = 6, BLUE = '#0EA5E9', AMB = '#F59E0B', VIO = '#A855F7', TEAL = '#14B8A6', RED = '#F43F5E', GREEN = '#22C55E';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WHY = { log: 'ln u cần u > 0', sqrt: '√u cần u ≥ 0', rational: 'mẫu ≠ 0' };

export function createCalcLab() {
  const s = { id: 'quad', p: { ...PRESETS.quad.def }, ...PRESETS.quad.start, area: true, der: false };
  const g = () => PRESETS[s.id];
  const pick = (id) => { s.id = id; s.p = { ...PRESETS[id].def }; Object.assign(s, PRESETS[id].start); };
  const lower = () => domainMin(s.id, s.p);
  // x₀ luôn nằm trong miền xác định (và trong khung nhìn)
  const setX0 = (x) => { s.x0 = clamp(x, Math.max(-SPAN, lower() + (g().open ? 0.05 : 0)), SPAN); };

  // Đường cong tách đoạn ở chỗ không xác định, ở tiệm cận đứng và khi ra khỏi khung
  function trace(f, fn, color, extra = '') {
    const v = g().vertical?.(s.p), lo = lower();
    let d = '', pen = false, prev = null;
    const xs = Array.from({ length: 961 }, (_, i) => -SPAN + (i / 960) * 2 * SPAN);
    if (lo > -SPAN && lo < SPAN) xs.push(lo, lo + 1e-6);
    for (const x of xs.sort((a, b) => a - b)) {
      const y = fn(x, s.p), jump = v != null && prev != null && (prev - v) * (x - v) <= 0;
      if (!Number.isFinite(y) || jump) pen = false;
      if (Number.isFinite(y)) { d += `${pen ? 'L' : 'M'}${f.X(x).toFixed(1)} ${f.Y(clamp(y, -30, 30)).toFixed(1)}`; pen = true; }
      prev = x;
    }
    return `<path d="${d}" fill="none" stroke="${color}" ${extra}/>`;
  }
  function graph() {
    const f = frame(SPAN), info = analyse(s.id, s.p, -SPAN, SPAN), tan = tangent(s.id, s.p, s.x0), r = integral(s.id, s.p, s.x1, s.x2), lo = lower();
    let html = f.grid;
    if (lo > -SPAN) html += `<rect x="0" y="0" width="${f.X(Math.min(lo, SPAN)).toFixed(1)}" height="600" fill="${RED}" fill-opacity=".13"/><text x="${clamp(f.X(lo) - 8, 110, 590).toFixed(1)}" y="588" text-anchor="end" style="fill:${RED}">✕ ngoài miền</text>`;
    if (s.area && r.status === 'ok' && s.x1 !== s.x2) {
      const a = Math.min(s.x1, s.x2), b = Math.max(s.x1, s.x2), cuts = [a, ...r.roots, b], hole = info.hole;
      for (let i = 1; i < cuts.length; i++) {
        const u = cuts[i - 1], w = cuts[i] - u, mid = hole ? hole.y : g().f(u + w / 2, s.p);
        const pts = Array.from({ length: 81 }, (_, k) => { const x = u + (w * k) / 80, y = hole ? hole.y : g().f(x, s.p); return `L${f.X(x).toFixed(1)} ${f.Y(clamp(Number.isFinite(y) ? y : -30, -30, 30)).toFixed(1)}`; }).join('');
        html += `<path d="M${f.X(u).toFixed(1)} ${f.Y(0)}${pts}L${f.X(cuts[i]).toFixed(1)} ${f.Y(0)}Z" fill="${mid >= 0 ? TEAL : RED}" fill-opacity=".36"/>`;
      }
    }
    if (info.vertical != null) html += f.seg([info.vertical, -SPAN], [info.vertical, SPAN], RED, { dash: true }) + f.label([info.vertical, SPAN], `x = ${dec(info.vertical)}`, RED, 6, 18);
    if (info.horizontal != null) html += f.seg([-SPAN, info.horizontal], [SPAN, info.horizontal], GREEN, { dash: true }) + f.label([-SPAN, info.horizontal], `y = ${dec(info.horizontal)}`, GREEN, 6, -7);
    if (!g().invalid?.(s.p)) {
      if (s.der) html += trace(f, g().d, VIO, 'stroke-width="2.4" stroke-dasharray="8 6"');
      html += trace(f, info.hole ? (x) => (Math.abs(x - info.hole.x) < 1e-9 ? NaN : info.hole.y) : g().f, BLUE, 'stroke-width="3.8"');
    }
    if (info.hole) html += `<circle cx="${f.X(info.hole.x)}" cy="${f.Y(info.hole.y)}" r="7" fill="var(--bg-card)" stroke="${BLUE}" stroke-width="3"/>`;
    if (tan.m != null && !info.hole) html += f.seg([s.x0 - 14, tan.y - 14 * tan.m], [s.x0 + 14, tan.y + 14 * tan.m], AMB, { w: 3 });
    const inView = (p) => Math.abs(p.y) <= SPAN;
    info.extrema.filter(inView).forEach((p) => { html += f.dot([p.x, p.y], GREEN, '', 6.5) + f.label([p.x, p.y], p.type === 'max' ? 'CĐ max' : 'CT min', GREEN, -26, p.type === 'max' ? -12 : 26); });
    info.inflections.filter(inView).forEach((p) => { const x = f.X(p.x), y = f.Y(p.y); html += `<path d="M${x} ${y - 8}l8 8l-8 8l-8-8Z" fill="${VIO}"/>` + f.label([p.x, p.y], 'uốn', VIO, 10, 18); });
    if (s.area) [['x1', s.x1], ['x2', s.x2]].forEach(([k, x], i) => { html += f.handle([x, 0], TEAL, i ? 'x₂' : 'x₁'); });
    if (Number.isFinite(tan.y)) html += f.handle([s.x0, clamp(tan.y, -SPAN, SPAN)], AMB, 'x₀');
    return { html, info, tan, r };
  }

  const page = {
    title: ['Hàm số, đạo hàm & tích phân', 'Calculus & asymptotes'],
    render() {
      set(shell.top, `<div class="h3-row" role="group" aria-label="Hàm mẫu">${Object.entries(PRESETS).map(([k, v]) => btn('preset', k, t(v.vi, v.en), s.id === k)).join('')}</div>`);
      set(ctl, `<div class="pp-ctl">${g().params.map(([k, a, b, h]) => slider(k, k, a, b, h, s.p[k])).join('')}${slider('x0', 'x₀ · tiếp điểm / tangent point', -SPAN, SPAN, 0.05, s.x0)}${s.area ? slider('x1', 'x₁ · cận dưới / lower', -SPAN, SPAN, 0.1, s.x1) + slider('x2', 'x₂ · cận trên / upper', -SPAN, SPAN, 0.1, s.x2) : ''}
        <div class="h3-row pp-wide">${btn('flag', 'area', t('Tích phân xác định', 'Definite integral'), s.area)}${btn('flag', 'der', t('Vẽ f′(x)', 'Show f′(x)'), s.der)}${btn('reset', '', t('Đặt lại', 'Reset'))}</div></div>`);
    },
    paint() {
      const { html, info, tan, r } = graph();
      svg.innerHTML = html;
      ctl.querySelectorAll('[data-out]').forEach((o) => { const k = o.dataset.out; o.textContent = dec(k in s.p ? s.p[k] : s[k]); });
      ctl.querySelectorAll('input[data-k]').forEach((i) => { const k = i.dataset.k; if (document.activeElement !== i) i.value = k in s.p ? s.p[k] : s[k]; });
      const lo = lower(), v = info.vertical, invalid = g().invalid?.(s.p);
      const domain = invalid ? '∅ (c = d = 0)' : Number.isFinite(lo) ? `x ${g().open ? '>' : '≥'} ${dec(lo)}  (${WHY[s.id]})` : info.hole ? `x ≠ ${dec(info.hole.x)}  (lỗ khuyết / hole)` : v != null ? `x ≠ ${dec(v)}  (${WHY.rational})` : 'ℝ';
      const list = (items) => (items.length ? items.slice(0, 5).map((p) => `(${dec(p.x)}; ${dec(p.y)})`).join(' ') : '—');
      const fail = r.status === 'diverges' ? t('Khoảng lấy tích phân vượt qua tiệm cận đứng: tích phân suy rộng phân kì.', 'The interval crosses a vertical asymptote: the improper integral diverges.') : t('Khoảng lấy tích phân ra ngoài miền xác định.', 'The interval leaves the domain.');
      const line = tan.m == null ? 'f′(x₀) không xác định' : info.hole ? `y = ${dec(info.hole.y)}` : `y = ${poly([[tan.m, 'x'], [tan.n, '']])}`;
      set(shell.side, `<h3>${t(g().vi, g().en)}</h3><p class="ml2-eq">f(x) = ${g().text(s.p)}<br>f′(x) = ${g().dtext(s.p)}<br>D: ${domain}</p><div class="pp-say ml2-eq">${tl('Tiếp tuyến', 'Tangent')} tại x₀ = ${dec(s.x0)}:<br>f′(x₀) = ${tan.m == null ? '—' : dec(info.hole ? 0 : tan.m, 3)}<br>${line}</div>
        <dl class="pp-read"><div><dt>${tl('Cực trị', 'Extrema')} f′ = 0</dt><dd>${list(info.extrema)}</dd></div><div><dt>${tl('Điểm uốn', 'Inflection')}</dt><dd>${list(info.inflections)}</dd></div><div><dt>${tl('Tiệm cận đứng', 'Vertical asymptote')}</dt><dd>${v == null ? '—' : `x = ${dec(v)}`}</dd></div><div><dt>${tl('Tiệm cận ngang', 'Horizontal asymptote')}</dt><dd>${info.horizontal == null ? '—' : `y = ${dec(info.horizontal)}`}</dd></div></dl>
        ${!s.area ? '' : r.status === 'ok' ? `<dl class="pp-read"><div><dt>∫ f dx (${tl('có dấu', 'signed')})</dt><dd>${dec(r.signed, 3)}</dd></div><div><dt>∫ |f| dx (${tl('diện tích', 'area')})</dt><dd>${dec(r.area, 3)}</dd></div></dl>${Math.abs(Math.abs(r.signed) - r.area) > 1e-6 ? `<div class="ml2-warn">${t('Có phần dưới trục (hồng) bị trừ: tích phân khác diện tích.', 'The part below the axis (pink) subtracts, so the integral differs from the area.')}</div>` : ''}` : `<div class="ml2-warn">${fail}</div>`}`);
    },
    input(k, v) { if (k === 'x0') setX0(v); else if (k === 'x1' || k === 'x2') s[k] = v; else { s.p[k] = v; setX0(s.x0); } },
    act(act, val) {
      if (act === 'preset') pick(val);
      else if (act === 'flag') s[val] = !s[val];
      else if (act === 'reset') pick(s.id);
      else return null;
      return 'render';
    }
  };
  const shell = mathShell('calculus', CALC, page), { root } = shell;
  shell.main.innerHTML = `<section class="h3-card"><svg class="ma-svg" viewBox="0 0 600 600" role="img" aria-label="Đồ thị hàm số, kéo x0, x1, x2" style="cursor:crosshair"></svg><div class="ml2-key"><span style="color:${BLUE}"><i></i>f(x)</span><span style="color:${AMB}"><i></i>tiếp tuyến / tangent</span><span style="color:${VIO}"><i></i>f′(x)</span><span style="color:${TEAL}"><i></i>∫ &gt; 0</span><span style="color:${RED}"><i></i>∫ &lt; 0 · tiệm cận đứng</span><span style="color:${GREEN}"><i></i>cực trị · tiệm cận ngang</span></div></section><section class="h3-card"><div data-ctl></div></section>`;
  const svg = shell.main.querySelector('svg'), ctl = shell.main.querySelector('[data-ctl]');
  const step = (x) => Math.round(x * 20) / 20;
  draggable(svg, () => {
    const y = g().f(s.x0, s.p), list = [];
    if (Number.isFinite(y)) list.push({ p: [s.x0, clamp(y, -SPAN, SPAN)], set: ([x]) => setX0(step(x)) });
    if (s.area) ['x1', 'x2'].forEach((k) => list.push({ p: [s[k], 0], set: ([x]) => { s[k] = step(clamp(x, -SPAN, SPAN)); } }));
    return list;
  }, () => SPAN, () => page.paint());
  shell.render();
  return { root, refresh: () => page.paint(), state: () => s };
}
