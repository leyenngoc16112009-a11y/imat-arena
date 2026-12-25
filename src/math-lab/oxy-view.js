// Lab Oxy: ba tab SVG (đường thẳng, đường tròn, vectơ), tab Oxyz 3D và ngăn cầu nối công thức.
import { createShell, stage3d, t, tl, set, btn, slider } from './shell.js';
import { frame, draggable, SIZE } from './oxy-svg.js';
import { linesTab } from './oxy-lines.js';
import { circlesTab } from './oxy-circles.js';
import { vectorsTab } from './oxy-vectors.js';
import { cross3, vectorsSvg } from './lib/vector3.js';
import { sqrt, dec } from './lib/exact.js';
import { TABS, TRAP, FEYNMAN, FORMULAS, BRIDGE, DRILL } from '../data/math/oxy-content.js';

const CSS = `
.ml2 .ox-svg { display:block; width:100%; max-width:min(100%,72vh); min-width:0; margin:0 auto; aspect-ratio:1; touch-action:pan-y; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; cursor:crosshair; }
.ox-grid { stroke:var(--border-color); stroke-width:1; fill:none; } .ox-axis { stroke:var(--text-primary); stroke-width:1.8; fill:none; }
.ml2 .ox-svg text { paint-order:stroke; stroke:var(--bg-card); stroke-width:3px; } .ml2 .ox-svg .ox-tick { font:600 13px 'JetBrains Mono',monospace; fill:var(--text-secondary); } .ml2 .ox-svg .ox-lbl { font:800 17px 'JetBrains Mono',monospace; fill:var(--text-primary); }
.ml2 details summary { min-height:44px; display:flex; align-items:center; font-weight:700; cursor:pointer; }
.dz .ml2 .ox-svg { max-width:min(100%,calc(100dvh - 160px)); }
`;

export function createOxyLab() {
  if (!document.getElementById('ox-style')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ox-style', textContent: CSS }));
  const s = { tab: 'lines', snap: 1, span: 10 };
  const ui = { snap: () => s.snap };
  const tabs = { lines: linesTab(ui), circles: circlesTab(ui), vec: vectorsTab(ui) };
  const q = { u: [3, 1, 1], v: [1, 3, 2], sum: false, cross: true, playing: false };
  let gl;
  const cur = () => tabs[s.tab];

  const page = {
    title: ['Hệ toạ độ Oxy & Oxyz', 'Coordinate geometry'],
    topicKey: () => s.tab,
    trap: () => TRAP[s.tab],
    feynman: () => FEYNMAN[s.tab],
    drills: () => DRILL[s.tab],
    formulas: () => `<h3>Công thức · Formulas</h3><ul class="ml2-fx">${FORMULAS[s.tab].map(([f, en]) => `<li>${f}<small>${en}</small></li>`).join('')}</ul>`,
    anki() {
      const tag = (id, k) => `IMAT Math MathLab oxy ${id} ${k}`;
      return TABS.flatMap(([id, vi, en]) => [
        ...FORMULAS[id].map(([f, name]) => [`${vi} / ${en}: ${name}?`, f, tag(id, 'formula')]),
        [`Bẫy IMAT / Exam trap: ${vi}`, `${TRAP[id][0]}<br><i>${TRAP[id][1]}</i>`, tag(id, 'trap')],
        [`${FEYNMAN[id].q[0]}<br><i>${FEYNMAN[id].q[1]}</i>`, `${FEYNMAN[id].a[0]}<br><i>${FEYNMAN[id].a[1]}</i>`, tag(id, 'feynman')],
        ...DRILL[id].map(([qv, qe, o, a, wv, we]) => [`${qv}<br><i>${qe}</i>`, `<b>${o[a]}</b><br>${wv}<br><i>${we}</i>`, tag(id, 'drill')])
      ]).concat(BRIDGE.map(([name, a, b]) => [`Oxy → Oxyz: ${name}. ${a} thành?`, b, tag('bridge', 'formula')]));
    },
    // Phóng to: đổi khoảng trục (Oxy) hoặc khoảng cách máy quay (Oxyz)
    zoom: {
      zoomBy: (f) => { if (s.tab === 'oxyz') gl.zoomBy(f); else { s.span = Math.max(5, Math.min(20, s.span / f)); page.paint(); } },
      reset: () => { if (s.tab === 'oxyz') gl.look(); else { s.span = 10; page.paint(); } },
      percent: () => (s.tab === 'oxyz' ? gl.zoom : 10 / s.span), hint: 'Kéo điểm để đổi phương trình · nút +− đổi tỉ lệ trục'
    },
    render() {
      set(top, `<div class="h3-seg" role="group" aria-label="Chủ đề">${TABS.map(([k, vi, en]) => `<button type="button" data-act="tab" data-val="${k}" aria-pressed="${s.tab === k}">${t(vi, en)}</button>`).join('')}</div>`);
      const threeD = s.tab === 'oxyz';
      plane.hidden = threeD; host.hidden = !threeD;
      set(ctl, threeD
        ? `<div class="pp-ctl">${['u', 'v'].flatMap((k) => ['x', 'y', 'z'].map((a, i) => slider(`${k}${i}`, `${k} · ${a}`, -5, 5, 1, q[k][i]))).join('')}<div class="h3-row pp-wide">${btn('q', 'sum', 'u + v', q.sum)}${btn('q', 'cross', 'u × v', q.cross)}${btn('look', '', t('Đặt lại góc nhìn', 'Reset view'))}</div></div>`
        : `<div class="h3-row"><span class="h3-lab">Snap</span><div class="h3-seg">${[[1, '1'], [0.5, '0,5'], [0, tl('Tự do', 'Free')]].map(([v, label]) => `<button type="button" data-act="snap" data-val="${v}" aria-pressed="${s.snap === v}">${label}</button>`).join('')}</div>${btn('fit', '', t('Lưới ±10', 'Reset grid'))}</div>${cur().controls()}`);
      set(bridge, `<details${s.bridge ? ' open' : ''}><summary>🌉 Oxy ↔ Oxyz · ${tl('Cầu nối công thức', 'Formula bridge')}</summary><div class="ml2-scroll"><table><tr><th></th><th>Oxy (2D)</th><th>Oxyz (3D)</th></tr>${BRIDGE.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div>${threeD ? '' : btn('tab', 'oxyz', t('Mở tab Vectơ Oxyz 3D', 'Open the 3D Oxyz tab'))}</details>`);
      bridge.querySelector('details').addEventListener('toggle', (e) => { s.bridge = e.target.open; });
    },
    paint() {
      if (s.tab === 'oxyz') {
        ctl.querySelectorAll('[data-out]').forEach((o) => { o.textContent = dec(q[o.dataset.out[0]][o.dataset.out[1]]); });
        const dot = q.u.reduce((a, x, i) => a + x * q.v[i], 0), n2 = (w) => w.reduce((a, x) => a + x * x, 0), vec = (w) => `(${w.map((x) => dec(x)).join('; ')})`;
        const norm = (w) => `${sqrt(n2(w))} ≈ ${dec(Math.sqrt(n2(w)))}`, den = Math.sqrt(n2(q.u) * n2(q.v));
        set(side, `<h3>${t('Vectơ trong không gian', 'Vectors in space')}</h3><p class="ml2-eq">u = ${vec(q.u)}<br>v = ${vec(q.v)}<br>u·v = ${dec(dot)}${den && !dot ? ' <span class="ml2-badge">⊥</span>' : ''}<br>|u| = ${norm(q.u)}<br>|v| = ${norm(q.v)}<br>${den ? `cos θ = ${dec(dot / den, 3)}` : 'cos θ không xác định'}<br>u × v = ${vec(cross3(q.u, q.v))}${cross3(q.u, q.v).every((x) => !x) && den ? ' <span class="ml2-badge">∥</span>' : ''}</p>`);
        gl.draw();
        return;
      }
      const f = frame(s.span);
      svg.innerHTML = f.grid + cur().draw(f);
      set(side, `<h3>${t(...TABS.find((x) => x[0] === s.tab).slice(1))}</h3>${cur().read()}`);
      const values = cur().values();
      ctl.querySelectorAll('input[data-k]').forEach((i) => { if (document.activeElement !== i) i.value = values[i.dataset.k]; });
    },
    input(k, v) {
      if (s.tab === 'oxyz') q[k[0]][Number(k[1])] = v;
      else cur().input(k, v);
    },
    act(act, val) {
      if (act === 'tab') s.tab = val;
      else if (act === 'snap') s.snap = Number(val);
      else if (act === 'fit') s.span = 10;
      else if (act === 'q') q[val] = !q[val];
      else if (act === 'look') { gl.look(); return null; }
      else return cur()?.act(act, val);
      return 'render';
    }
  };
  const shell = createShell('oxy', page), { root } = shell;
  const top = root.querySelector('[data-top]'), main = root.querySelector('[data-main]'), side = root.querySelector('[data-side]');
  main.innerHTML = `<section class="h3-card" data-plane><svg class="ox-svg" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="Mặt phẳng toạ độ Oxy, kéo các điểm để thay đổi"></svg></section><div class="h3-stage" hidden></div><section class="h3-card"><div data-ctl></div></section><section class="h3-card" data-bridge></section>`;
  const plane = main.querySelector('[data-plane]'), svg = plane.querySelector('svg'), host = main.querySelector('.h3-stage'), ctl = main.querySelector('[data-ctl]'), bridge = main.querySelector('[data-bridge]');
  draggable(svg, () => (s.tab === 'oxyz' ? [] : cur().handles()), () => s.span, () => page.paint());
  gl = stage3d({ host, root, spec: () => ({ id: 'oxyz', load: () => import('./oxyz-scene.js') }), state: () => q, flat: () => vectorsSvg(q), label: () => 'Mô hình 3D: vectơ u, v trong Oxyz' });
  shell.render();
  return { root, refresh: () => page.paint(), state: () => s, show: (k) => { if (TABS.some((x) => x[0] === k)) { s.tab = k; shell.render(); } } };
}
