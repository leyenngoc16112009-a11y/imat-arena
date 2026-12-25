// Lab Hình học không gian: chọn khối, thanh trượt kích thước, khai triển, thiết diện, so sánh tỉ lệ k.
import { createShell, stage3d, t, tl, set, btn, slider } from './shell.js';
import { SOLIDS, NESTED, solidOf, defaults, setDim } from './lib/solids.js';
import { both, dec, ex } from './lib/exact.js';
import { model, flatSvg, calcOf, LINE_COLORS } from './solid-model.js';
import { FORMULAS, TRAP, TRAP_BY, FEYNMAN, DRILL } from '../data/math/solid-content.js';

const LINE_NAMES = { h: 'h · chiều cao', r: 'r · bán kính', l: 'l · đường sinh / trung đoạn', d: 'd · đường chéo', R: 'R · bán kính lớn', a: 'a', b: 'b', c: 'c' };

export function createSolidLab() {
  const s = { id: 'cone', p: defaults('cone'), unfold: 0, cut: 'off', u: 50, k: 1, aux: true, self: false, shown: false, playing: false };
  const memory = {};
  let gl, builtFor = '', fitted = 0, frame = 0;
  const info = () => solidOf(s.id);

  function pick(id) {
    memory[s.id] = s.p; s.id = id; s.p = memory[id] || defaults(id);
    Object.assign(s, { unfold: 0, cut: 'off', k: 1, shown: false });
  }

  const page = {
    title: ['Hình học không gian 3D', 'Solid geometry'],
    topicKey: () => 'solid',
    trap: () => TRAP_BY[s.id] || TRAP,
    feynman: () => FEYNMAN,
    drills: () => DRILL,
    formulas: () => (s.self && !s.shown ? '<h3>Công thức · Formulas</h3><p>Đang ẩn để bạn tự tính.</p>' : `<h3>Công thức · ${info().vi}</h3><ul class="ml2-fx">${FORMULAS[s.id].map(([f]) => `<li>${f}</li>`).join('')}</ul>`),
    anki() {
      const tag = (id, k) => `IMAT Math MathLab solid ${id} ${k}`, all = { ...SOLIDS, ...NESTED };
      return [
        ...Object.entries(FORMULAS).map(([id, list]) => [`${all[id].vi} / ${all[id].en}: công thức?`, list.map(([f]) => f).join('<br>'), tag(id, 'formula')]),
        ['Bẫy IMAT: Sxq vs Stp, l vs h', `${TRAP[0]}<br><i>${TRAP[1]}</i>`, tag('all', 'trap')],
        ...Object.entries(TRAP_BY).map(([id, v]) => [`Bẫy IMAT: ${all[id].vi}`, `${v[0]}<br><i>${v[1]}</i>`, tag(id, 'trap')]),
        [`${FEYNMAN.q[0]}<br><i>${FEYNMAN.q[1]}</i>`, `${FEYNMAN.a[0]}<br><i>${FEYNMAN.a[1]}</i>`, tag('all', 'feynman')],
        ...DRILL.map(([qv, qe, o, a, wv, we]) => [`${qv}<br><i>${qe}</i>`, `<b>${o[a]}</b><br>${wv}<br><i>${we}</i>`, tag('all', 'drill')])
      ];
    },
    zoom: { zoomBy: (f) => gl.zoomBy(f), reset: () => gl.look(), percent: () => gl.zoom, hint: 'Kéo để xoay · chụm hoặc cuộn trên hình để phóng' },
    render() {
      set(top, `<div class="ml2-pick" role="group" aria-label="Khối">${Object.entries(SOLIDS).map(([k, v]) => btn('solid', k, t(v.vi, v.en), s.id === k)).join('')}</div>
        <div class="ml2-pick" role="group" aria-label="Nội tiếp và ngoại tiếp">${Object.entries(NESTED).map(([k, v]) => btn('solid', k, t(v.vi, v.en), s.id === k)).join('')}</div>`);
      const nested = !!NESTED[s.id], def = SOLIDS[s.id], hasAxial = !nested && !!calcOf(s).axial;
      set(ctl, `<div class="pp-ctl">${info().dims.map(([k, label, min, max]) => slider(k, label, min, max, k === 'l' ? 0.1 : 0.5, s.p[k])).join('')}
        ${def?.net ? slider('unfold', tl('Khai triển lưới', 'Net / unfold'), 0, 100, 1, s.unfold) : ''}
        ${nested ? '' : slider('k', tl('So sánh tỉ lệ k', 'Scale factor k'), 0.5, 3, 0.5, s.k)}
        ${nested ? '' : `<div class="pp-grp pp-wide"><span>${tl('Mặt cắt', 'Cross-section')}</span><div class="h3-seg">${[['off', 'Tắt', 'Off'], ['flat', 'Ngang', 'Horizontal'], ...(hasAxial ? [['axial', 'Qua trục / chéo', 'Axial / diagonal']] : [])].map(([v, vi, en]) => `<button type="button" data-act="cut" data-val="${v}" aria-pressed="${s.cut === v}">${t(vi, en)}</button>`).join('')}</div></div>`}
        ${s.cut === 'flat' && !nested ? slider('u', tl('Độ cao mặt cắt', 'Plane height'), 0, 100, 1, s.u) : ''}
        <div class="h3-row pp-wide">${btn('aux', '', t('Đường phụ', 'Guide lines'), s.aux)}${btn('self', '', t('Ẩn công thức & Tự tính', 'Hide & solve'), s.self)}${s.self ? btn('reveal', '', t(s.shown ? 'Ẩn đáp số' : 'Hiện đáp số', s.shown ? 'Hide answers' : 'Reveal')) : ''}${btn('look', '', t('Đặt lại góc nhìn', 'Reset view'))}</div></div>`);
    },
    paint() {
      const d = calcOf(s), hide = s.self && !s.shown, nested = !!NESTED[s.id], val = (v) => (hide ? '?' : v == null ? '—' : both(v));
      ctl.querySelectorAll('[data-out]').forEach((o) => { const k = o.dataset.out; o.textContent = k === 'unfold' || k === 'u' ? `${s[k]}%` : k === 'k' ? `× ${dec(s.k)}` : dec(s.p[k]); });
      ctl.querySelectorAll('input[data-k]').forEach((i) => { const k = i.dataset.k; if (document.activeElement !== i) i.value = k in s.p ? s.p[k] : s[k]; });
      let rows;
      if (nested) rows = [[tl('Quan hệ', 'Relation'), d.rel], [`V ${d.names[0]} (trong)`, val(d.inner.V)], [`V ${d.names[1]} (ngoài)`, val(d.outer.V)], [`S ${d.names[0]}`, val(d.inner.Stp)], [`Stp ${d.names[1]}`, val(d.outer.Stp)], ['V trong : V ngoài', hide ? '?' : both(d.ratio)]];
      else rows = [[tl('Thể tích V', 'Volume'), val(d.V)], [tl('Sxq (không đáy)', 'Lateral area'), val(d.Sxq)], [tl('Stp (toàn phần)', 'Total area'), val(d.Stp)], ...d.extra.map(([k, label, v]) => [label, k === 'θ' ? (hide ? '?' : `${dec(v, 1)}°`) : val(v)])];
      let html = `<h3>${t(info().vi, info().en)}</h3><dl class="pp-read">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
      const m = model(s);
      if (m.cut) html += `<div class="pp-say">${tl('Thiết diện', 'Section')}: ${t(...m.cut.name)} · S = ${val(m.cut.area)}${m.cut.dist != null ? ` · d = ${dec(m.cut.dist)}` : ''}</div>`;
      set(side, html);
      const keys = [...new Set(m.lines.map((l) => l.k))];
      set(legend, keys.map((k) => `<span style="color:${LINE_COLORS[k]}"><i></i>${LINE_NAMES[k]}</span>`).join(''));
      set(scale, nested || s.k === 1 ? '' : `<h3>${tl('So sánh tỉ lệ', 'Scale factor')} k = ${dec(s.k)}</h3><div class="ml2-scroll"><table><tr><th></th><th>Gốc</th><th>Hệ số</th><th>Phóng k</th></tr>${[['L (độ dài)', ex(d.H), 1, 'k'], ['S toàn phần', d.Stp, 2, 'k²'], ['V', d.V, 3, 'k³']].map(([n, v, e, f]) => `<tr><td>${n}</td><td>${val(v)}</td><td>${f} = ${dec(s.k ** e, 3)}</td><td>${val(v.mul(ex(s.k ** e)))}</td></tr>`).join('')}</table></div>`);
      scale.hidden = !scale._html;
      // Dựng 3D tối đa một lần mỗi khung hình khi kéo thanh trượt
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(async () => {
        // Căn lại máy quay khi đổi khối / độ mở lưới / k, hoặc khi kích thước mới tràn khung hay quá nhỏ
        const view = `${s.id}|${s.unfold}|${s.k}`, size = model(s).radius;
        await gl.draw();
        if (view !== builtFor || size > fitted * 1.1 || size < fitted * 0.65) { builtFor = view; fitted = size; gl.look(); }
      });
    },
    input(k, v) {
      if (k === 'unfold' || k === 'u' || k === 'k') s[k] = v; else { setDim(s.id, s.p, k, v); s.shown = false; }
      if (k === 'unfold') { s.cut = 'off'; shell.render(true); }
    },
    act(act, val) {
      if (act === 'solid') pick(val);
      else if (act === 'cut') { s.cut = val; s.unfold = 0; }
      else if (act === 'aux') s.aux = !s.aux;
      else if (act === 'self') { s.self = !s.self; s.shown = false; }
      else if (act === 'reveal') s.shown = !s.shown;
      else if (act === 'look') { gl.look(); return; }
      else return;
      return 'render';
    }
  };
  const shell = createShell('solids', page), { root } = shell;
  const top = root.querySelector('[data-top]'), main = root.querySelector('[data-main]'), side = root.querySelector('[data-side]');
  main.innerHTML = '<div class="h3-stage"></div><section class="h3-card"><div class="ml2-key"></div><div data-ctl></div></section><section class="h3-card" data-scale hidden></section>';
  const ctl = main.querySelector('[data-ctl]'), legend = main.querySelector('.ml2-key'), scale = main.querySelector('[data-scale]');
  gl = stage3d({ host: main.querySelector('.h3-stage'), root, spec: () => ({ id: 'solid', load: () => import('./solid-scene.js') }), state: () => s, flat: () => flatSvg(s), label: () => `Mô hình 3D: ${info().vi}` });
  shell.render();
  return { root, refresh: () => { page.paint(); }, state: () => s, show: (id) => { if (solidOf(id)) { pick(id); shell.render(); } } };
}
