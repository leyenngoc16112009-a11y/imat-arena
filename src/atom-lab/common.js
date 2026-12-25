// Phần dùng chung của hai chế độ: ngôn ngữ, bẫy đề, Feynman 30s, Anki, Phóng to và vòng đời khung 3D.
import { useStyle } from '../bio3d/style.js';
import { shown, watchShown } from '../bio3d/dispose.js';
import { save } from '../bio3d/active.js';
import { esc } from '../chem-lab/formula.js';

export { esc };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const CSS = `
.al.h3 { height:auto; display:grid; gap:12px; } .al .h3-card { padding:12px 14px; } .al .h3-stage { border-radius:12px; height:min(52vh,460px); min-height:320px; border:1px solid var(--border-color); margin-top:10px; }
.al-cols { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; align-items:start; } .al-cols > div { display:grid; gap:12px; min-width:0; } @container (min-width:860px) { .al-cols { grid-template-columns:minmax(0,1fr) minmax(0,1fr); } }
.al p { margin:8px 0 0; font-size:14px; line-height:1.6; } .al p small,.al h3 small,.al button small { font-weight:500; color:var(--text-secondary); } .al p small,.al .h3-trap small { display:block; font-size:13px; } .al button small { margin-left:5px; } .al .h3-seg button small { margin-left:0; }
.al-chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; align-items:center; } .al-chips button,.al select { min-height:44px; min-width:44px; padding:0 10px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:var(--text-primary); font-weight:700; font-size:13.5px; } .al-chips button[aria-pressed="true"] { background:#FDE46B; color:#1B2430; border-color:#1B2430; } .al-chips button[aria-pressed="true"] small { color:#4B5866; } .al-chips button:disabled { opacity:.35; }
.al-config { font:700 17px/1.7 'JetBrains Mono',monospace; overflow-wrap:anywhere; } .al-badge { display:inline-block; margin:8px 6px 0 0; padding:5px 10px; border-radius:8px; background:var(--accent-soft); font-size:12.5px; font-weight:700; line-height:1.45; } .al-badge.is-warn { border:1.5px solid var(--sem-trap); }
.al-boxes { display:flex; flex-wrap:wrap; gap:8px 14px; margin-top:8px; } .al-sub { display:grid; gap:3px; justify-items:center; font:700 12px 'JetBrains Mono',monospace; color:var(--text-secondary); } .al-sub > div { display:flex; } .al-sub button { width:44px; height:44px; border:1.5px solid var(--text-secondary); margin-left:-1.5px; font:700 19px 'JetBrains Mono',monospace; color:var(--text-primary); background:var(--bg-subtle); } .al-sub button[aria-pressed="true"] { background:#FDE46B; color:#1B2430; }
.al-scroll { overflow-x:auto; -webkit-overflow-scrolling:touch; touch-action:pan-x pan-y; margin-top:10px; padding-bottom:6px; }
.al-table { display:grid; grid-template-columns:repeat(18,minmax(46px,1fr)); gap:3px; min-width:880px; } .al-table span { font:700 11px 'JetBrains Mono',monospace; text-align:center; color:var(--text-secondary); align-self:end; }
.al-table button { min-height:46px; padding:2px 0; border:1px solid var(--border-color); border-radius:7px; font:700 14px/1.1 inherit; color:var(--text-primary); } .al-table button small { display:block; font-size:10px; font-weight:600; color:var(--text-secondary); } .al-table button[aria-pressed="true"] { outline:3px solid var(--text-primary); outline-offset:-1px; } .al-table button.is-dim { opacity:.3; } .al-table button.is-odd { border:2.5px dashed var(--sem-trap); }
.al-s { background:rgba(236,72,153,.22); } .al-p { background:rgba(234,179,8,.24); } .al-d { background:rgba(59,130,246,.22); } .al-f { background:rgba(34,197,94,.22); }
.al-flames { display:flex; flex-wrap:wrap; gap:14px; margin-top:10px; } .al-flame { display:grid; justify-items:center; gap:4px; font-size:12.5px; text-align:center; } .al-flame i { width:30px; height:44px; border-radius:50% 50% 50% 50%/65% 65% 35% 35%; box-shadow:0 0 16px currentColor; background:currentColor; }
.al-oxides { display:grid; grid-template-columns:repeat(7,minmax(92px,1fr)); gap:4px; min-width:670px; } .al-oxides button { min-height:64px; padding:4px; border:1px solid var(--border-color); border-radius:9px; font-size:13px; font-weight:700; color:var(--text-primary); } .al-oxides button small { display:block; font-size:11.5px; } .al-base { background:rgba(59,130,246,.24); } .al-amph { background:rgba(168,85,247,.24); } .al-acid { background:rgba(239,68,68,.22); } .al-oxides button[aria-pressed="true"] { outline:3px solid var(--text-primary); outline-offset:-2px; }
.al-eq { margin-top:8px; padding:8px 10px; border-radius:9px; background:var(--bg-subtle); font-weight:600; font-size:14px; overflow-x:auto; white-space:nowrap; } .al sub,.al sup { font-size:.72em; line-height:0; } .al .cl-state { font-size:.78em; color:var(--text-secondary); }
.al-ie svg { display:block; width:100%; height:auto; max-width:520px; margin-top:8px; } .al-ie text { font:600 11px 'JetBrains Mono',monospace; fill:var(--text-secondary); }
`;
const style = () => { useStyle(); if (!document.getElementById('al-style')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'al-style', textContent: CSS })); };
export const tsv = (rows) => `#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n#tags column:3\n${rows.map((r) => r.map((s) => String(s).replace(/\t/g, ' ').replace(/\r?\n/g, '<br>')).join('\t')).join('\n')}\n`;

// Khung một chế độ. body: HTML riêng; render(): vẽ lại phần riêng; scene(): { key, make(scenes), flat() }
export function createMode({ title, en, body, trap, feynman, anki, ankiName, scene, render, onClick, onChange }) {
  style();
  const root = document.createElement('div'); root.className = 'h3 al';
  root.innerHTML = `<div class="h3-row"><div class="h3-seg" role="group" aria-label="Ngôn ngữ | Language"><button type="button" data-lang="vi">VI</button><button type="button" data-lang="en">EN</button><button type="button" data-lang="both">Song ngữ</button></div>
    <button type="button" class="h3-btn" data-act="feyn" aria-pressed="false">Feynman 30s</button><button type="button" class="h3-btn" data-act="anki">⬇ Anki .tsv</button><button type="button" class="h3-btn anat-zoom-btn" data-act="zoom">⤢ Phóng to</button></div>
    <section class="h3-card h3-feyn" hidden></section>${body}<section class="h3-card"><div class="h3-trap"></div></section>`;
  const $ = (s) => root.querySelector(s);
  const m = { root, $, lang: 'both' };
  m.t = (vi, enText) => (m.lang === 'vi' || !enText || vi === enText ? vi : m.lang === 'en' ? enText : `${vi}<small lang="en">${enText}</small>`);

  // nhãn ngắn trên một dòng
  m.i = (vi, enText) => (m.lang === 'vi' ? vi : m.lang === 'en' ? enText : `${vi} · ${enText}`);

  // ---- Khung 3D: tạo khi tab hiện, trả bộ nhớ GPU khi tab ẩn, SVG khi không có WebGL
  const stageEl = $('.h3-stage'), wait = stageEl.querySelector('.h3-wait');
  let stage = null, opening = false, job = 0, key = '', broken = false;
  const flat = (msg) => { wait.hidden = false; wait.innerHTML = `<div class="h3-flat">${scene().flat()}</div>${msg ? `${msg}<button type="button" class="h3-btn" data-act="retry">Thử lại 3D</button>` : ''}`; };
  function close() { job++; opening = false; key = ''; if (stage) { stage.dispose(); stage = null; } }
  function fail(e) { console.error('[atom-lab]', e); close(); broken = true; flat('Không dùng được 3D, đang xem hình 2D.'); }
  async function draw() {
    if (!shown(root) || opening) return;
    if (broken) { flat('Không dùng được 3D, đang xem hình 2D.'); return; }
    const spec = scene(); if (stage && spec.key === key) return;
    const my = ++job; opening = true;
    try {
      const [scenes, engine] = await Promise.all([import('./scenes.js'), import('../bio3d/engine.js')]); if (my !== job) return;
      if (!stage) { const s = await engine.createStage({ stage: stageEl, baseUrl: document.baseURI, dark: document.documentElement.classList.contains('dark'), onFrame: () => {}, onPick: () => {}, onLost: () => fail(new Error('webglcontextlost')) }); if (my !== job) { s.dispose(); return; } stage = s; s.canvas.setAttribute('role', 'img'); }
      const next = scene(), ok = await stage.show(next.make(scenes), { playing: !calm.matches }); if (!ok || my !== job) return;
      key = next.key; wait.hidden = true; stage.canvas.setAttribute('aria-label', `${title}: ${next.key}`); stage.resume(); opening = false;
      if (scene().key !== key) draw(); // người dùng đã đổi lựa chọn trong lúc dựng
    } catch (e) { if (my === job) fail(e); }
  }
  // đổi giao diện sáng/tối thì dựng lại để chữ trong cảnh đúng màu
  new MutationObserver(() => { if (stage) { close(); draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---- Feynman
  let feynOn = false, feynShown = false, left = 30, timer = null;
  const stop = () => { clearInterval(timer); timer = null; };
  function feyn() {
    const el = $('.h3-feyn'); el.hidden = !feynOn; if (!feynOn) return;
    el.innerHTML = `<h3>Feynman Check · 30 giây</h3><p>${m.t(...feynman.q)}</p><p class="h3-timer">${left}s</p><div class="h3-row"><button type="button" class="h3-btn" data-act="feyn-go">▶ Bắt đầu 30 giây</button><button type="button" class="h3-btn" data-act="feyn-show">Hiện câu mẫu</button></div>${feynShown ? `<div class="h3-trap"><b>Câu mẫu · Model answer</b>${m.t(...feynman.a)}</div>` : ''}`;
  }

  m.refresh = () => {
    root.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === m.lang)));
    $('[data-act=feyn]').setAttribute('aria-pressed', String(feynOn));
    $('.h3-trap').innerHTML = `<b>⚠️ Bẫy đề thi IMAT · Exam trap</b>${m.t(...trap)}`;
    render(m); feyn(); draw();
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.lang) { m.lang = d.lang; m.refresh(); }
    else if (d.act === 'feyn') { feynOn = !feynOn; if (!feynOn) { stop(); left = 30; feynShown = false; } m.refresh(); }
    else if (d.act === 'feyn-go') { stop(); left = 30; feynShown = false; feyn(); timer = setInterval(() => { left--; const t = $('.h3-timer'); if (t) t.textContent = `${left}s`; if (left <= 0) { stop(); feynShown = true; feyn(); } }, 1000); }
    else if (d.act === 'feyn-show') { stop(); feynShown = true; feyn(); }
    else if (d.act === 'anki') save(ankiName, tsv(anki()));
    else if (d.act === 'retry') { broken = false; wait.innerHTML = 'Đang tải mô hình 3D…'; draw(); }
    else if (d.act === 'zoom') { if (window.IMAT_ZOOM) window.IMAT_ZOOM.openNode({ node: root, title: `${title} · ${en}` }); }
    else onClick(d, m);
  });
  root.addEventListener('change', (e) => { if (onChange) onChange(e.target, m); });
  root.addEventListener('input', (e) => { if (onChange && e.target.type === 'range') onChange(e.target, m); });
  watchShown(root, () => { close(); stop(); }, draw);
  return m;
}
export const STAGE = '<div class="h3-stage"><div class="h3-wait" role="status">Đang tải mô hình 3D…</div></div>';
