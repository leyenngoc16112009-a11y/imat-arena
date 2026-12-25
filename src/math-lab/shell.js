// Khung chung của hai lab hình học: VI | EN | Song ngữ, bẫy đề thi, Feynman 30 giây, nhẩm nhanh,
// xuất Anki .tsv, phóng to (IMAT_ZOOM), và vòng đời khung 3D (tải trễ, mất WebGL thì dùng SVG, dispose khi ẩn).
import { useLabStyle } from '../phys-lab/style.js';
import { shown, watchShown } from '../bio3d/dispose.js';
import { save } from '../bio3d/active.js';

const CSS = `
.ml2 .ml2-pick { display:flex; flex-wrap:wrap; gap:6px; } .ml2 .ml2-pick + .ml2-pick { margin-top:6px; }
.ml2 .ml2-val { font:700 14px 'JetBrains Mono',monospace; overflow-wrap:anywhere; } .ml2 .ml2-eq { display:grid; gap:4px; margin:0; font:700 14.5px/1.5 'JetBrains Mono',monospace; overflow-wrap:anywhere; }
.ml2 .ml2-warn { margin-top:8px; padding:8px 12px; border-left:3px solid var(--sem-trap); background:var(--bg-subtle); font-size:13.5px; font-weight:700; color:var(--sem-trap); }
.ml2 .ml2-badge { display:inline-block; margin-right:6px; padding:2px 10px; border-radius:8px; background:#FDE46B; color:#1B2430; font-weight:700; }
.ml2 .ml2-num { display:inline-flex; align-items:center; gap:4px; font:700 13px 'JetBrains Mono',monospace; } .ml2 .ml2-num input { width:96px; min-height:44px; padding:4px 8px; border:1px solid var(--border-color); border-radius:9px; background:var(--bg-main); color:var(--text-primary); font-size:16px; }
.ml2 .ml2-fx { display:grid; gap:6px; margin:8px 0 0; padding:0; list-style:none; font:600 13.5px/1.5 'JetBrains Mono',monospace; } .ml2 .ml2-fx small { display:block; font-family:'Be Vietnam Pro',sans-serif; }
.ml2 .ml2-key { display:flex; flex-wrap:wrap; gap:4px 14px; margin-top:8px; font-size:13px; font-weight:700; } .ml2 .ml2-key i { display:inline-block; width:16px; border-top:3px dashed; margin-right:5px; vertical-align:middle; }
.ml2 table { width:100%; border-collapse:collapse; font-size:13px; } .ml2 th,.ml2 td { padding:5px 6px; border-bottom:1px solid var(--border-color); text-align:left; vertical-align:top; }
.ml2 .ml2-scroll { overflow-x:auto; }
`;
const cell = (s) => String(s).replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
export const tsv = (rows) => `#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n#tags column:3\n${rows.map((r) => r.map(cell).join('\t')).join('\n')}\n`;
const shared = { lang: 'both' };
export const t = (vi, en) => (shared.lang === 'vi' || !en || vi === en ? vi : shared.lang === 'en' ? en : `${vi}<small lang="en">${en}</small>`);
export const tl = (vi, en) => (shared.lang === 'vi' || !en || vi === en ? vi : shared.lang === 'en' ? en : `${vi} · ${en}`);
export const set = (el, html) => { if (el && el._html !== html) { el._html = html; el.innerHTML = html; } };
export const btn = (act, val, label, on) => `<button type="button" class="h3-btn" data-act="${act}" data-val="${val}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${label}</button>`;
export const slider = (k, label, min, max, step, value) => `<label class="pp-grp"><span>${label}<output data-out="${k}"></output></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${k}"></label>`;

// page: { key, title:[vi,en], main: html, side: html, trap(), feynman(), drills(), formulas(), anki(), zoom, paint(), act(act,val,el), input(k,v,el), render() }
export function createShell(labId, page) {
  useLabStyle();
  if (!document.getElementById('ml2-style')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'ml2-style', textContent: CSS }));
  const root = document.createElement('div'); root.className = 'h3 pp ml2';
  root.innerHTML = `<div class="h3-row"><div class="h3-seg" role="group" aria-label="Ngôn ngữ | Language"><button type="button" data-lang="vi">VI</button><button type="button" data-lang="en">EN</button><button type="button" data-lang="both">Song ngữ</button></div>
    <button type="button" class="h3-btn" data-act="feyn" aria-pressed="false">Feynman 30s</button><button type="button" class="h3-btn" data-act="anki">⬇ Anki .tsv</button><button type="button" class="h3-btn" data-act="zoom">⤢ Phóng to</button></div>
    <div data-top></div><section class="h3-card h3-feyn" hidden></section>
    <div class="h3-grid"><div class="h3-main" data-main></div><div class="h3-side"><section class="h3-card" data-side></section><section class="h3-card"><div class="h3-trap"></div></section><section class="h3-card" data-drill></section><section class="h3-card" data-formulas></section></div></div>`;
  const $ = (s) => root.querySelector(s);
  let feynOn = false, feynShown = false, left = 30, timer = null, key = '';
  const stop = () => { clearInterval(timer); timer = null; };
  function feyn() {
    const el = $('.h3-feyn'), f = page.feynman(); el.hidden = !feynOn; if (!feynOn) return;
    el.innerHTML = `<h3>Feynman Check · 30 giây</h3><p>${t(...f.q)}</p><p class="h3-timer">${left}s</p><div class="h3-row"><button type="button" class="h3-btn" data-act="feyn-go">▶ Bắt đầu 30 giây</button><button type="button" class="h3-btn" data-act="feyn-show">Hiện câu mẫu</button></div>${feynShown ? `<div class="h3-trap"><b>Câu mẫu · Model answer</b>${t(...f.a)}</div>` : ''}`;
  }
  // Nhẩm nhanh có đồng hồ 30 giây; hết giờ thì lộ đáp án
  const quiz = { n: 0, pick: null, left: 0, timer: null };
  function drill() {
    const list = page.drills(), [qv, qe, opts, a, wv, we] = list[quiz.n % list.length], done = quiz.pick != null;
    const order = opts.map((_, k) => (k + quiz.n + 1) % opts.length);
    $('[data-drill]').innerHTML = `<h3>Nhẩm 30 giây · Mental math</h3><p>${t(qv, qe)}</p><div class="h3-guess">${order.map((k) => `<button type="button" data-pick="${k}" ${done && quiz.pick !== k && k !== a ? 'disabled' : ''}>${opts[k]}</button>`).join('')}</div>${done ? `<p class="h3-fb">${quiz.pick === a ? '✓ Đúng · Correct' : quiz.pick < 0 ? '⏱ Hết giờ · Time up' : '✗ Chưa đúng · Not quite'}: ${opts[a]}</p><p>${t(wv, we)}</p>` : ''}<div class="h3-row">${done ? '' : `<button type="button" class="h3-btn" data-act="drill-timer">${quiz.timer ? `⏱ ${quiz.left}s` : '⏱ Bấm giờ 30s'}</button>`}<button type="button" class="h3-btn" data-act="drill-next">Câu khác ›</button></div>`;
  }
  const stopDrill = () => { clearInterval(quiz.timer); quiz.timer = null; };
  function side() {
    set($('.h3-trap'), `<b>⚠️ Bẫy đề thi IMAT · Exam trap</b>${t(...page.trap())}`);
    set($('[data-formulas]'), page.formulas());
  }
  // Vẽ lại phần tĩnh khi đổi ngôn ngữ / đổi khối / đổi tab
  function render(focusBack) {
    const a = document.activeElement, mark = focusBack && root.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"][data-val="${a.dataset.val ?? ''}"]` : '';
    const k = page.topicKey();
    if (k !== key) { key = k; quiz.n = 0; quiz.pick = null; feynShown = false; left = 30; stop(); stopDrill(); }
    root.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === shared.lang)));
    root.querySelectorAll('[data-top],[data-main],[data-side],.h3-trap,[data-formulas]').forEach((n) => { n._html = undefined; });
    page.render(); side(); feyn(); drill(); page.paint();
    if (mark) root.querySelector(mark)?.focus({ preventScroll: true });
  }
  root.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k && e.target.type === 'range') { page.input(k, Number(e.target.value)); page.paint(); } });
  root.addEventListener('change', (e) => { const k = e.target.dataset.k; if (k && e.target.type === 'number' && e.target.value !== '') { page.input(k, Number(e.target.value)); page.paint(); } });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return; const d = b.dataset;
    if (d.lang) { shared.lang = d.lang; render(); return; }
    if (d.pick != null) { if (quiz.pick == null) { quiz.pick = Number(d.pick); stopDrill(); drill(); } return; }
    if (d.act === 'feyn') { feynOn = !feynOn; if (!feynOn) { stop(); left = 30; feynShown = false; } b.setAttribute('aria-pressed', String(feynOn)); feyn(); }
    else if (d.act === 'feyn-go') { stop(); left = 30; feynShown = false; feyn(); timer = setInterval(() => { left--; const el = $('.h3-timer'); if (el) el.textContent = `${left}s`; if (left <= 0) { stop(); feynShown = true; feyn(); } }, 1000); }
    else if (d.act === 'feyn-show') { stop(); feynShown = true; feyn(); }
    else if (d.act === 'drill-next') { stopDrill(); quiz.n++; quiz.pick = null; drill(); }
    else if (d.act === 'drill-timer') { stopDrill(); quiz.left = 30; quiz.timer = setInterval(() => { if (--quiz.left <= 0) { stopDrill(); quiz.pick = -1; } drill(); }, 1000); drill(); }
    else if (d.act === 'anki') save(`imat-mathlab-${labId}.tsv`, tsv(page.anki()));
    else if (d.act === 'zoom') { window.IMAT_ZOOM?.openNode({ node: root, title: `${page.title[0]} · ${page.title[1]}`, own: page.zoom }); }
    else if (d.act) { if (page.act(d.act, d.val, b) === 'render') render(true); else page.paint(); }
  });
  watchShown(root, () => { stop(); stopDrill(); page.hide?.(); }, () => { drill(); page.paint(); });
  return { root, render };
}

// Khung 3D dùng chung. spec() → { id, build } của cảnh, state() → dữ liệu cảnh, flat() → SVG dự phòng.
export function stage3d({ host, root, spec, state, flat, label }) {
  const wait = document.createElement('div'); wait.className = 'h3-wait'; wait.setAttribute('role', 'status'); host.append(wait);
  let stage = null, built = '', broken = false, opening = false, job = 0;
  const loading = () => { wait.hidden = false; wait.textContent = 'Đang tải mô hình 3D…'; };
  function close() { job++; opening = false; built = ''; if (stage) { stage.dispose(); stage = null; } loading(); }
  function svg() {
    wait.hidden = false;
    if (!wait.querySelector('.h3-flat')) wait.innerHTML = '<div class="h3-flat"></div><span>Không dùng được 3D, đang xem hình 2D.</span><button type="button" class="h3-btn" data-act="retry3d">Thử lại 3D</button>';
    set(wait.querySelector('.h3-flat'), flat());
  }
  async function draw() {
    if (broken) { svg(); return; }
    if (opening || !shown(host)) return;
    const want = spec();
    if (stage && built === want.id) { stage.apply(); return; }
    const my = ++job; opening = true;
    try {
      const [mod, engine] = await Promise.all([want.load(), import('../bio3d/engine.js')]); if (my !== job) return;
      if (!stage) {
        const made = await engine.createStage({ stage: host, baseUrl: document.baseURI, dark: document.documentElement.classList.contains('dark'), onFrame: () => {}, onPick: () => {}, onLost: () => { close(); broken = true; svg(); } });
        if (my !== job) { made.dispose(); return; }
        stage = made; stage.canvas.setAttribute('role', 'img');
      }
      const ok = await stage.show({ build: mod.build }, state(), () => {}); if (!ok || my !== job) return;
      built = want.id; opening = false; wait.hidden = true; stage.canvas.setAttribute('aria-label', label()); stage.resume();
      if (spec().id !== built) draw(); else stage.apply();
    } catch (e) { if (my === job) { console.error('[math-lab]', e); close(); broken = true; svg(); } }
  }
  host.addEventListener('click', (e) => { if (e.target.closest('[data-act="retry3d"]')) { e.stopPropagation(); broken = false; loading(); draw(); } });
  loading();
  new MutationObserver(() => { if (stage) { close(); draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  watchShown(root, close, () => draw());
  return {
    draw, close,
    look: () => stage?.look(),
    zoomBy: (f) => stage?.zoomBy(f),
    get zoom() { return stage ? stage.zoom : 1; }
  };
}
