// Lab Vòng tròn lượng giác: chip góc đặc biệt, vòng dấu ASTC, chiếu sin / cos / tan, helix 3D và sóng A·sin(Bx + C).
import { stage3d, t, tl, set, btn, slider } from './shell.js';
import { mathShell, player } from './kit2d.js';
import { values, exactTrig, radians, quadrant, snap, wave, norm, SPECIAL, piFrac } from './lib/trig.js';
import { dec } from './lib/exact.js';
import { TRIG } from '../data/math/analysis-content.js';

const RED = '#F43F5E', BLUE = '#0EA5E9', VIO = '#A855F7';
const R = 130, CX = 190, CY = 190, D = Math.PI / 180;
const n1 = (v) => Math.round(v * 10) / 10;
const WHEEL = [['I', 'All +', 'sin + cos + tan +'], ['II', 'Sin +', 'cos − tan −'], ['III', 'Tan +', 'sin − cos −'], ['IV', 'Cos +', 'sin − tan −']];

const shownValue = (deg, k) => {
  const e = exactTrig(deg), v = values(deg)[k];
  if (v == null || (e && e.tan === null && k === 'tan')) return 'không xác định';
  if (!e) return dec(v, 3);
  return /[√/]/.test(e[k]) ? `${e[k]} ≈ ${dec(v, 3)}` : e[k];
};

// Vòng tròn đơn vị; mỗi góc phần tư là một nút của vòng dấu ASTC
function circleSvg(deg) {
  const v = values(deg), x = CX + R * v.cos, y = CY - R * v.sin, Q = quadrant(deg);
  const sector = (i) => { const a = i * 90 * D, b = (i + 1) * 90 * D, r = R + 46; return `M${CX} ${CY}L${n1(CX + r * Math.cos(a))} ${n1(CY - r * Math.sin(a))}A${r} ${r} 0 0 0 ${n1(CX + r * Math.cos(b))} ${n1(CY - r * Math.sin(b))}Z`; };
  const wheel = WHEEL.map(([roman, name, signs], i) => { const m = (i * 90 + 45) * D, lx = CX + (R + 10) * Math.cos(m), ly = CY - (R + 24) * Math.sin(m); return `<g data-quad="${i}" role="button" tabindex="0" aria-label="Góc phần tư ${roman}: ${name}, ${signs}" style="cursor:pointer"><path d="${sector(i)}" fill="${Q === i + 1 ? '#F6D33C' : 'var(--text-secondary)'}" fill-opacity="${Q === i + 1 ? 0.28 : 0.06}" stroke="var(--border-color)"/><text x="${n1(lx)}" y="${n1(ly)}" text-anchor="middle" style="font-size:16px">${roman} · ${name}</text></g>`; }).join('');
  const T = v.tan, TY = T == null ? null : CY - T * R, fits = T != null && Math.abs(T) <= 1.45;
  return `${wheel}<path class="ox-axis" d="M10 ${CY}H370M${CX} 10V370"/><circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="currentColor" stroke-width="2.4" pointer-events="none"/>
    <g pointer-events="none"><path d="M${CX + R} 14V366" stroke="${VIO}" stroke-width="1.4" stroke-dasharray="5 5"/>
    ${fits ? `<path d="M${CX} ${CY}L${CX + R} ${n1(TY)}" stroke="${VIO}" stroke-width="1.4" stroke-dasharray="5 5"/><path d="M${CX + R} ${CY}V${n1(TY)}" stroke="${VIO}" stroke-width="5"/>` : ''}
    <path d="M${CX} ${CY}H${n1(x)}" stroke="${BLUE}" stroke-width="5"/><path d="M${n1(x)} ${CY}V${n1(y)}" stroke="${RED}" stroke-width="5"/>
    <path d="M${CX} ${CY}L${n1(x)} ${n1(y)}" stroke="currentColor" stroke-width="2.6"/></g>
    <circle cx="${n1(x)}" cy="${n1(y)}" r="22" fill="#FACC15" fill-opacity=".25"/><circle cx="${n1(x)}" cy="${n1(y)}" r="10" fill="#FACC15" stroke="#1B2430" stroke-width="1.6"/>`;
}

function waveSvg(w, A, xNow) {
  const W = 600, Ht = 250, X = (x) => 40 + (x / (4 * Math.PI)) * 545, k = 100 / Math.max(1, Math.abs(A)), Y = (y) => 125 - y * k;
  const path = (f) => `M${Array.from({ length: 401 }, (_, i) => { const x = (i / 400) * 4 * Math.PI; return `${n1(X(x))} ${n1(Y(f(x)))}`; }).join('L')}`;
  const grid = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path class="ox-grid" d="M${n1(X((i * Math.PI) / 2))} 15V235"/><text class="ox-tick" x="${n1(X((i * Math.PI) / 2))}" y="${Ht - 3}" text-anchor="middle">${piFrac(i, 2)}</text>`).join('');
  const amp = w.amplitude ? [w.amplitude, -w.amplitude].map((v) => `<path class="ox-grid" d="M40 ${n1(Y(v))}H585"/><text class="ox-tick" x="34" y="${n1(Y(v) + 4)}" text-anchor="end">${dec(v, 1)}</text>`).join('') : '';
  const T = w.period && w.period <= 4 * Math.PI + 1e-9 ? `<path d="M${X(0)} 22H${n1(X(w.period))}M${X(0)} 15v14M${n1(X(w.period))} 15v14" stroke="#F59E0B" stroke-width="3" fill="none"/><text x="${n1(X(w.period) + 8)}" y="27">T = ${w.periodText}</text>` : '';
  return `<svg class="ma-svg" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Đồ thị A sin(Bx+C) so với sin x">${grid}${amp}<path class="ox-axis" d="M40 125H590M40 12V238"/>
    <path d="${path(Math.sin)}" fill="none" stroke="var(--text-secondary)" stroke-width="1.8" stroke-dasharray="6 5"/><path d="${path(w.f)}" fill="none" stroke="${RED}" stroke-width="3.4"/>${T}<circle cx="${n1(X(xNow))}" cy="${n1(Y(w.f(xNow)))}" r="6" fill="#FACC15" stroke="#1B2430"/></svg>`;
}

export function createTrigLab() {
  const s = { deg: 30, A: 1, B: 1, C: 0, unroll: 100 };
  let gl;
  const flat = () => `<svg viewBox="0 0 380 380" role="img" aria-label="Vòng tròn đơn vị">${circleSvg(s.deg)}</svg>`;
  let anim;
  const setDeg = (g) => { anim.stop(); s.deg = g; page.paint(); };

  const page = {
    title: ['Vòng tròn lượng giác & Helix', 'Unit circle & helix'],
    hide: () => anim?.stop(),
    render() {
      set(shell.top, `<div class="h3-row" role="group" aria-label="Góc đặc biệt">${SPECIAL.map((g) => `<button type="button" class="h3-btn ma-chip" data-act="deg" data-val="${g}">${radians(g)}<small>${g}°</small></button>`).join('')}</div>`);
    },
    paint() {
      const deg = s.deg, whole = Math.abs(deg - Math.round(deg)) < 1e-9, rad = whole ? radians(Math.round(deg)) : null, special = whole && exactTrig(Math.round(deg)), at = special ? Math.round(deg) : deg;
      shell.top.querySelectorAll('[data-act="deg"]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.val) === deg)));
      circle.innerHTML = circleSvg(at);
      const Q = quadrant(at);
      set(shell.side, `<h3>θ = ${dec(deg, 0)}°${rad && Math.round(deg) % 15 === 0 ? ` = ${rad}` : ` ≈ ${dec(deg * D, 3)} rad`}</h3><dl class="pp-read"><div><dt style="color:${RED}">sin θ</dt><dd>${shownValue(at, 'sin')}</dd></div><div><dt style="color:${BLUE}">cos θ</dt><dd>${shownValue(at, 'cos')}</dd></div><div><dt style="color:${VIO}">tan θ</dt><dd>${shownValue(at, 'tan')}</dd></div></dl>
        <div class="pp-say">${Q ? `${tl('Góc phần tư', 'Quadrant')} ${WHEEL[Q - 1][0]}: ${WHEEL[Q - 1][1]} · ${WHEEL[Q - 1][2]}` : t('Điểm nằm trên trục: sin hoặc cos bằng 0.', 'On an axis: sine or cosine is 0.')}</div>`);
      const w = wave(s.A, s.B, s.C);
      ctl.querySelectorAll('[data-out]').forEach((o) => { const k = o.dataset.out; o.textContent = k === 'deg' ? `${dec(deg, 0)}°` : k === 'unroll' ? `${s.unroll}%` : k === 'C' ? piFrac(s.C, 12) : dec(s[k]); });
      ctl.querySelectorAll('input[data-k]').forEach((i) => { if (document.activeElement !== i) i.value = s[i.dataset.k]; });
      set(graph, waveSvg(w, s.A, deg * D));
      set(info, `<p class="ml2-eq">y = ${dec(s.A)}·sin(${dec(s.B)}x ${s.C < 0 ? '−' : '+'} ${piFrac(Math.abs(s.C), 12)})<br>T = 2π/|B| = ${w.period ? `${w.periodText} ≈ ${dec(w.period, 3)}` : 'không có (B = 0)'}<br>${tl('Biên độ', 'Amplitude')} |A| = ${dec(w.amplitude)}<br>${tl('Dịch ngang', 'Phase shift')} −C/B = ${w.shiftText ?? '—'}</p>`);
      gl.draw();
    },
    input(k, v) { if (k === 'deg') { anim.stop(); s.deg = snap(v); } else s[k] = v; },
    act(act, val) {
      if (act === 'deg') { anim.stop(); s.deg = Number(val); }
      else if (act === 'play') { anim.toggle(); play.setAttribute('aria-pressed', String(anim.on)); }
      else if (act === 'look') gl.look();
      return null;
    },
    extraCards: () => [30, 45, 60, 90, 120, 135, 150, 180, 270].map((g) => { const e = exactTrig(g); return [`sin, cos, tan của ${g}° (${radians(g)})?`, `sin = ${e.sin}, cos = ${e.cos}, tan = ${e.tan ?? 'không xác định / undefined'}`, 'IMAT Math MathLab trig special-angle']; })
  };
  page.zoom = { zoomBy: (f) => gl.zoomBy(f), reset: () => gl.look(), percent: () => gl.zoom, hint: 'Kéo để xoay helix · chụm hoặc cuộn để phóng' };
  const shell = mathShell('trig', TRIG, page), { root } = shell;
  anim = player(root, (dt) => { s.deg = norm(s.deg + dt * 40); page.paint(); }, () => play.setAttribute('aria-pressed', 'false'));
  shell.main.innerHTML = `<div class="h3-stage"></div><section class="h3-card"><div class="ml2-key"><span style="color:${RED}"><i></i>sin θ (mặt đứng / back wall)</span><span style="color:${BLUE}"><i></i>cos θ (mặt sàn / floor)</span><span style="color:${VIO}"><i></i>tan θ</span></div>
    <svg class="ma-svg" data-circle viewBox="0 0 380 380" style="max-width:460px;touch-action:none" aria-label="Vòng tròn đơn vị, kéo điểm vàng"></svg>
    <div class="pp-ctl">${slider('deg', 'θ', 0, 360, 1, s.deg)}${slider('unroll', 'Trải helix · Unroll', 0, 100, 1, s.unroll)}<div class="h3-row pp-wide">${btn('play', '', '▶ / ❚❚ Quay · Spin', false)}${btn('look', '', 'Đặt lại góc nhìn · Reset view')}</div></div></section>
    <section class="h3-card"><h3>A·sin(Bx + C)</h3><div data-graph></div><div data-info></div><div class="pp-ctl">${slider('A', 'A', -3, 3, 0.5, s.A)}${slider('B', 'B', -4, 4, 0.5, s.B)}${slider('C', 'C', -12, 12, 1, s.C)}</div></section>`;
  const circle = shell.main.querySelector('[data-circle]'), ctl = shell.main, graph = shell.main.querySelector('[data-graph]'), info = shell.main.querySelector('[data-info]'), play = shell.main.querySelector('[data-act="play"]');
  // Kéo điểm trên vòng tròn (bắt vào góc đặc biệt); chạm vào góc phần tư để chọn 45°, 135°…
  let drag = null;
  const local = (e) => { const r = circle.getBoundingClientRect(), k = 380 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const angle = ([x, y]) => snap(norm(Math.atan2(CY - y, x - CX) / D));
  circle.addEventListener('pointerdown', (e) => {
    const p = local(e), v = values(s.deg);
    if (Math.hypot(p[0] - CX - R * v.cos, p[1] - CY + R * v.sin) < 34) { drag = e.pointerId; circle.setPointerCapture(drag); e.preventDefault(); return; }
    const quad = e.target.closest('[data-quad]'); if (quad) setDeg(Number(quad.dataset.quad) * 90 + 45);
  });
  circle.addEventListener('touchstart', (e) => { const p = local(e.touches[0]), v = values(s.deg); if (Math.hypot(p[0] - CX - R * v.cos, p[1] - CY + R * v.sin) < 34) e.preventDefault(); }, { passive: false });
  circle.addEventListener('pointermove', (e) => { if (e.pointerId === drag) setDeg(angle(local(e))); });
  ['pointerup', 'pointercancel'].forEach((n) => circle.addEventListener(n, () => { drag = null; }));
  circle.addEventListener('keydown', (e) => { const quad = e.target.closest('[data-quad]'); if (quad && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const i = quad.dataset.quad; setDeg(Number(i) * 90 + 45); circle.querySelector(`[data-quad="${i}"]`).focus(); } });
  gl = stage3d({ host: shell.main.querySelector('.h3-stage'), root, spec: () => ({ id: 'helix', load: () => import('./helix-scene.js') }), state: () => s, flat, label: () => 'Mô hình 3D: helix trải từ vòng tròn lượng giác, bóng chiếu sin và cos' });
  shell.render();
  return { root, refresh: () => page.paint(), state: () => s };
}
