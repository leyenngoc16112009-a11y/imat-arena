// Đồ dùng chung cho bốn lab Giải tích / Lượng giác / Conic / Xác suất: nội dung ôn thi, Anki, khung phóng to, vòng chạy.
import { createShell, t } from './shell.js';
import { shown } from '../bio3d/dispose.js';

const CSS = `
.ml2 .ma-svg { display:block; width:100%; max-width:min(100%,640px); height:auto; margin:0 auto; touch-action:pan-y; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
.ml2 .ma-svg text { font:700 14px 'Be Vietnam Pro',system-ui,sans-serif; fill:var(--text-primary); } .ml2 .ma-svg .ox-tick { font:600 13px 'JetBrains Mono',monospace; fill:var(--text-secondary); } .ml2 .ma-svg .ox-lbl { font:700 16px 'JetBrains Mono',monospace; }
.ox-grid { stroke:var(--border-color); stroke-width:1; fill:none; } .ox-axis { stroke:var(--text-primary); stroke-width:1.8; fill:none; }
.ml2 .ma-chip small { display:block; font:600 11px 'JetBrains Mono',monospace; }
.dz .ml2 .ma-svg { max-width:min(100%, calc((100dvh - 150px) * var(--zoom, 1))); }
`;

// Thẻ Anki chung: công thức, bẫy, Feynman, nhẩm nhanh
export function cards(C, id, vi, en) {
  const tag = (k) => `IMAT Math MathLab ${id} ${k}`;
  return [
    ...C.formulas.map(([f, name]) => [`${vi} / ${en}: ${name}?`, f, tag('formula')]),
    [`Bẫy IMAT / Exam trap: ${vi}`, `${C.trap[0]}<br><i>${C.trap[1]}</i>`, tag('trap')],
    [`${C.feynman.q[0]}<br><i>${C.feynman.q[1]}</i>`, `${C.feynman.a[0]}<br><i>${C.feynman.a[1]}</i>`, tag('feynman')],
    ...C.drills.map(([qv, qe, o, a, wv, we]) => [`${qv}<br><i>${qe}</i>`, `<b>${o[a]}</b><br>${wv}<br><i>${we}</i>`, tag('drill')])
  ];
}

export function mathShell(id, C, page) {
  if (!document.getElementById('ma-style')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ma-style', textContent: CSS }));
  let scale = 1, shell;
  const apply = () => shell.root.style.setProperty('--zoom', scale);
  shell = createShell(id, {
    topicKey: () => id,
    trap: () => C.trap,
    feynman: () => C.feynman,
    drills: () => C.drills,
    formulas: () => `<h3>${t('Công thức', 'Formulas')}</h3><ul class="ml2-fx">${C.formulas.map(([f, name]) => `<li>${f}<small>${name}</small></li>`).join('')}</ul>`,
    anki: () => [...cards(C, id, ...page.title), ...(page.extraCards?.() || [])],
    // Lớp phóng to: hình SVG tự co theo chiều cao màn hình, nút +− đổi bề rộng tối đa
    zoom: { zoomBy: (f) => { scale = Math.max(0.6, Math.min(2.5, scale * f)); apply(); }, reset: () => { scale = 1; apply(); }, percent: () => scale, hint: 'Kéo trên hình như bình thường · nút +− đổi cỡ hình' },
    ...page
  });
  const q = (s) => shell.root.querySelector(s);
  return { ...shell, top: q('[data-top]'), main: q('[data-main]'), side: q('[data-side]') };
}

// Vòng chạy hoạt hình: tự dừng khi khung bị ẩn hoặc gỡ khỏi trang
export function player(node, step, stopped) {
  let raf = 0, last = 0;
  const stop = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; last = 0; stopped?.(); };
  const tick = (now) => { if (!shown(node)) { stop(); return; } step(last ? Math.min((now - last) / 1000, 0.05) : 0); last = now; raf = requestAnimationFrame(tick); };
  return { get on() { return !!raf; }, toggle() { if (raf) stop(); else raf = requestAnimationFrame(tick); }, stop };
}
