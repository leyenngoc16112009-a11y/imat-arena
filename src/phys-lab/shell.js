// Khung dùng chung của Lý · Phòng Lab: ngôn ngữ, khung nhìn, điều khiển, vòng mô phỏng,
// vòng đời khung 3D (tạo khi hiện, dispose khi ẩn, SVG khi không có WebGL), công thức SI, drill, Feynman, Anki.
import { useLabStyle } from './style.js';
import { shown, watchShown } from '../bio3d/dispose.js';
import { save } from '../bio3d/active.js';
import { VIEWS, LABS } from '../data/phys/content.js';
import { sameUnit, pretty, baseForm } from './lib/units.js';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const shared = { lang: 'both' };
const cell = (s) => String(s).replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
export function ankiTsv(labId) {
  const rows = [];
  for (const id of LABS[labId].views) {
    const v = VIEWS[id], tag = (k) => `IMAT Physics PhysLab ${id} ${k}`;
    v.formulas.forEach(([t, vi, en, l, r]) => rows.push([`${vi} / ${en}: công thức?`, `\\(${t}\\)<br>SI: ${pretty(l)} = ${pretty(r)}`, tag('formula')]));
    rows.push([`Bẫy IMAT / Exam trap: ${v.title[0]} (${v.title[1]})`, `${v.trap[0]}<br><i>${v.trap[1]}</i>`, tag('trap')]);
    rows.push([`${v.feynman.q[0]}<br><i>${v.feynman.q[1]}</i>`, `${v.feynman.a[0]}<br><i>${v.feynman.a[1]}</i>`, tag('feynman')]);
    v.drill.forEach(([qv, qe, o, a, wv, we]) => rows.push([`${qv}<br><i>${qe}</i>`, `<b>${o[a]}</b><br>${wv}<br><i>${we}</i>`, tag('drill')]));
  }
  return `#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n#tags column:3\n${rows.map((r) => r.map(cell).join('\t')).join('\n')}\n`;
}

export function createLab(labId, views) {
  useLabStyle();
  const lab = LABS[labId], root = document.createElement('div'); root.className = 'h3 pp';
  root.innerHTML = `<div class="h3-row"><div class="h3-seg" role="group" aria-label="Ngôn ngữ | Language"><button type="button" data-lang="vi">VI</button><button type="button" data-lang="en">EN</button><button type="button" data-lang="both">Song ngữ</button></div>
    <button type="button" class="h3-btn" data-act="feyn" aria-pressed="false">Feynman 30s</button><button type="button" class="h3-btn" data-act="anki">⬇ Anki .tsv</button><button type="button" class="h3-btn anat-zoom-btn" data-act="zoom">⤢ Phóng to</button></div>
    <div class="h3-seg" data-tabs role="group" aria-label="Khung nhìn"></div>
    <section class="h3-card h3-feyn" hidden></section>
    <div class="h3-grid"><div class="h3-main">
      <div class="h3-stage"><div class="h3-wait" role="status">Đang tải mô hình 3D…</div></div>
      <section class="h3-card"><div class="pp-ctl"></div><div class="pp-say" aria-live="polite"></div></section>
      <section class="h3-card" data-panel></section>
    </div><div class="h3-side">
      <section class="h3-card"><h3>Số đo · Readouts</h3><dl class="pp-read"></dl></section>
      <section class="h3-card"><div class="h3-trap"></div></section>
      <section class="h3-card" data-drill></section>
      <section class="h3-card" data-formulas></section>
    </div></div>`;
  const $ = (s) => root.querySelector(s);
  const stageEl = $('.h3-stage'), wait = $('.h3-wait'), ctl = $('.pp-ctl'), sayEl = $('.pp-say'), panel = $('[data-panel]'), read = $('.pp-read');
  const t = (vi, en) => (shared.lang === 'vi' || !en || vi === en ? vi : shared.lang === 'en' ? en : `${vi}<small lang="en">${en}</small>`);
  const i = (vi, en) => (shared.lang === 'vi' || !en || vi === en ? vi : shared.lang === 'en' ? en : `${vi} · ${en}`);
  const states = {};
  let id = lab.views[0], view = views[id], s;
  const init = (k) => (states[k] = states[k] || { ...views[k].state(), t: 0, playing: !!views[k].animated && !calm.matches });
  s = init(id);

  // ---- Khung 3D
  let stage = null, opening = false, job = 0, built = '', broken = false;
  function close() { job++; opening = false; built = ''; if (stage) { stage.dispose(); stage = null; } wait.hidden = false; wait.textContent = 'Đang tải mô hình 3D…'; }
  function flat() {
    wait.hidden = false;
    wait.innerHTML = `<div class="h3-flat">${view.flat(s)}</div><span>Không dùng được 3D, đang xem hình 2D.</span><button type="button" class="h3-btn" data-act="retry">Thử lại 3D</button>`;
  }
  function fail(e) { console.error('[phys-lab]', e); close(); broken = true; flat(); }
  async function draw() {
    stageEl.hidden = !view.scene;
    if (!view.scene || !shown(root) || opening) return;
    if (broken) { flat(); return; }
    if (stage && built === id) return;
    const my = ++job, want = id; opening = true;
    try {
      const [mod, engine] = await Promise.all([views[want].scene(), import('../bio3d/engine.js')]); if (my !== job) return;
      if (!stage) { const made = await engine.createStage({ stage: stageEl, baseUrl: document.baseURI, dark: document.documentElement.classList.contains('dark'), onFrame: () => {}, onPick: () => {}, onLost: () => fail(new Error('webglcontextlost')) }); if (my !== job) { made.dispose(); return; } stage = made; stage.canvas.setAttribute('role', 'img'); }
      const ok = await stage.show({ build: mod.build }, states[want], () => {}); if (!ok || my !== job) return;
      // engine giữ state.playing cho vòng vẽ của nó; ở đây vòng mô phỏng nằm trong shell nên chỉ cần apply()
      built = want; wait.hidden = true; stage.canvas.setAttribute('aria-label', `Mô hình 3D: ${VIEWS[want].title[0]}`); stage.resume(); opening = false;
      if (id !== want) draw();
    } catch (e) { if (my === job) fail(e); }
  }
  // Kéo vật trong cảnh: chặn OrbitControls khi trúng vật kéo được
  stageEl.addEventListener('pointerdown', (e) => {
    const drag = stage?.view?.drag; if (!drag || e.target !== stage.canvas || !e.isPrimary) return;
    const ndc = (ev) => { const r = stage.canvas.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((ev.clientY - r.top) / r.height) * 2 }; };
    if (!drag.hit(ndc(e), stage.camera, s)) return;
    const held = stage; held.controls.enabled = false; s.held = true;
    const move = (ev) => { if (ev.pointerId !== e.pointerId || held !== stage) return; drag.move(ndc(ev), held.camera, s); paint(); kick(); };
    const up = (ev) => { if (ev.pointerId !== e.pointerId) return; held.controls.enabled = true; s.held = false; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); kick(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }, true);

  // ---- Vòng mô phỏng
  let frame = 0, last = 0, visible = true;
  function tick(now) {
    frame = 0; if (!shown(root) || !visible) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60; last = now;
    if (s.playing) { s.t += dt; view.step?.(s, dt); }
    paint();
    if (s.playing || s.held || view.busy?.(s)) kick(); else last = 0;
  }
  const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
  new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; if (visible) kick(); }).observe(root);

  // ---- Vẽ phần thay đổi theo thời gian
  const set = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } };
  function paint() {
    set(read, view.readouts(s).map(([vi, en, v]) => `<div><dt>${i(vi, en)}</dt><dd>${v}</dd></div>`).join(''));
    const msg = view.status?.(s); sayEl.hidden = !msg; if (msg) set(sayEl, t(...msg));
    set(panel, view.panel(s, i)); panel.hidden = !panel._html;
    for (const c of view.controls) {
      const box = ctl.querySelector(`[data-box="${c.k || c.act}"]`); if (!box) continue;
      box.hidden = !!c.hide?.(s);
      if (c.type === 'range') { const inp = box.querySelector('input'); if (document.activeElement !== inp) inp.value = s[c.k]; box.querySelector('output').textContent = c.fmt ? c.fmt(s[c.k], s) : num(s[c.k]); }
      if (c.type === 'toggle') box.querySelector('button').setAttribute('aria-pressed', String(!!s[c.k]));
      if (c.type === 'seg') box.querySelectorAll('[data-val]').forEach((b) => b.setAttribute('aria-pressed', String(String(s[c.k]) === b.dataset.val)));
    }
    const play = ctl.querySelector('[data-act=play]'); if (play) set(play, s.playing ? '❚❚ Tạm dừng' : '▶ Chạy');
    if (stage && built === id) stage.apply(); else if (broken && view.scene) { const el = wait.querySelector('.h3-flat'); if (el) set(el, view.flat(s)); }
  }
  const num = (x) => String(Math.round(x * 100) / 100).replace('.', ',');

  // ---- Phần tĩnh: dựng lại khi đổi khung nhìn hoặc ngôn ngữ
  function controls() {
    ctl.innerHTML = view.controls.map((c) => {
      if (c.type === 'range') return `<label class="pp-grp" data-box="${c.k}"><span>${i(...c.label)}<output></output></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${s[c.k]}"></label>`;
      if (c.type === 'seg') return `<div class="pp-grp${c.wide ? ' pp-wide' : ''}" data-box="${c.k}"><span>${i(...c.label)}</span><div class="h3-seg" role="group" aria-label="${c.label[0]}">${c.options.map(([v, vi, en]) => `<button type="button" data-k="${c.k}" data-val="${v}">${t(vi, en)}</button>`).join('')}</div></div>`;
      if (c.type === 'toggle') return `<div class="pp-grp" data-box="${c.k}"><button type="button" class="h3-btn" data-toggle="${c.k}">${t(...c.label)}</button></div>`;
      return `<div class="pp-grp" data-box="${c.act}"><button type="button" class="h3-btn" data-run="${c.act}">${t(...c.label)}</button></div>`;
    }).join('') + `<div class="h3-row pp-wide">${view.animated ? '<button type="button" class="h3-btn h3-play" data-act="play"></button>' : ''}${view.scene ? '<button type="button" class="h3-btn" data-act="look">Đặt lại góc nhìn</button>' : ''}</div>`;
  }
  let feynOn = false, feynShown = false, left = 30, timer = null;
  const stopTimer = () => { clearInterval(timer); timer = null; };
  function feyn() {
    const el = $('.h3-feyn'), f = VIEWS[id].feynman; el.hidden = !feynOn; if (!feynOn) return;
    el.innerHTML = `<h3>Feynman Check · 30 giây</h3><p>${t(...f.q)}</p><p class="h3-timer">${left}s</p><div class="h3-row"><button type="button" class="h3-btn" data-act="feyn-go">▶ Bắt đầu 30 giây</button><button type="button" class="h3-btn" data-act="feyn-show">Hiện câu mẫu</button></div>${feynShown ? `<div class="h3-trap"><b>Câu mẫu · Model answer</b>${t(...f.a)}</div>` : ''}`;
  }
  const quiz = {};
  function drill() {
    const list = VIEWS[id].drill, q = (quiz[id] = quiz[id] || { n: 0, pick: null }), [qv, qe, opts, a, wv, we] = list[q.n % list.length];
    const order = opts.map((_, k) => (k + q.n + 1) % opts.length);
    $('[data-drill]').innerHTML = `<h3>Quick Drill · không máy tính</h3><p>${t(qv, qe)}</p><div class="h3-guess">${order.map((k) => `<button type="button" data-pick="${k}" ${q.pick != null && q.pick !== k && k !== a ? 'disabled' : ''}>${opts[k]}</button>`).join('')}</div>${q.pick == null ? '' : `<p class="h3-fb">${q.pick === a ? '✓ Đúng · Correct' : '✗ Chưa đúng · Not quite'}</p><p>${t(wv, we)}</p>`}<button type="button" class="h3-btn" data-act="drill-next">Câu khác ›</button>`;
  }
  function formulas() {
    const v = VIEWS[id];
    $('[data-formulas]').innerHTML = `<h3>Công thức · Check đơn vị SI</h3><div class="pp-fx">${v.formulas.map(([tex, vi, en, l, r]) => {
      let m = tex; try { if (window.katex) m = window.katex.renderToString(tex, { throwOnError: false, strict: 'ignore' }); } catch (_) { /* giữ chuỗi LaTeX */ }
      const ok = sameUnit(l, r);
      return `<div><div class="pp-f">${m}</div><small>${i(vi, en)}</small><br><span class="pp-si" data-ok="${ok}">${ok ? '✓' : '✗'} SI: ${pretty(l)} = ${pretty(r)} [${baseForm(l)}]</span></div>`;
    }).join('')}</div><p><small>${v.note}</small></p>`;
  }
  function refresh() {
    view = views[id]; s = init(id);
    root.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === shared.lang)));
    $('[data-act=feyn]').setAttribute('aria-pressed', String(feynOn));
    const tabs = $('[data-tabs]'); tabs.hidden = lab.views.length < 2; tabs.innerHTML = lab.views.map((k) => `<button type="button" data-view="${k}" aria-pressed="${k === id}">${t(...VIEWS[k].title)}</button>`).join('');
    $('.h3-trap').innerHTML = `<b>⚠️ Bẫy đề thi IMAT · Exam trap</b>${t(...VIEWS[id].trap)}`;
    controls(); feyn(); drill(); formulas(); read._html = panel._html = sayEl._html = undefined; paint(); draw(); kick();
  }

  root.addEventListener('input', (e) => { const k = e.target.dataset?.k; if (!k || e.target.type !== 'range') return; s[k] = Number(e.target.value); view.set?.(s, k); paint(); kick(); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.lang) { shared.lang = d.lang; refresh(); return; }
    if (d.view) { if (d.view !== id) { id = d.view; feynShown = false; left = 30; stopTimer(); refresh(); } return; }
    if (d.pick != null) { quiz[id].pick = Number(d.pick); drill(); return; }
    if (d.val != null) { s[d.k] = isNaN(d.val) ? d.val : Number(d.val); view.set?.(s, d.k); }
    else if (d.toggle) { s[d.toggle] = !s[d.toggle]; view.set?.(s, d.toggle); }
    else if (d.run) { view.controls.find((c) => c.act === d.run).run(s); }
    else if (d.act === 'play') s.playing = !s.playing;
    else if (d.act === 'look') { stage?.look(); return; }
    else if (d.act === 'feyn') { feynOn = !feynOn; if (!feynOn) { stopTimer(); left = 30; feynShown = false; } b.setAttribute('aria-pressed', String(feynOn)); feyn(); return; }
    else if (d.act === 'feyn-go') { stopTimer(); left = 30; feynShown = false; feyn(); timer = setInterval(() => { left--; const el = $('.h3-timer'); if (el) el.textContent = `${left}s`; if (left <= 0) { stopTimer(); feynShown = true; feyn(); } }, 1000); return; }
    else if (d.act === 'feyn-show') { stopTimer(); feynShown = true; feyn(); return; }
    else if (d.act === 'drill-next') { quiz[id] = { n: quiz[id].n + 1, pick: null }; drill(); return; }
    else if (d.act === 'anki') { save(`imat-physlab-${labId}.tsv`, ankiTsv(labId)); return; }
    else if (d.act === 'zoom') { window.IMAT_ZOOM?.openNode({ node: root, title: `${lab.title[0]} · ${lab.title[1]}` }); return; }
    else if (d.act === 'retry') { broken = false; wait.textContent = 'Đang tải mô hình 3D…'; draw(); return; }
    else return;
    paint(); kick();
  });
  // đổi giao diện sáng/tối thì dựng lại cảnh để chữ đúng màu
  new MutationObserver(() => { if (stage) { close(); draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  watchShown(root, () => { close(); stopTimer(); }, () => { draw(); kick(); });
  return { root, refresh, show(k) { if (lab.views.includes(k)) { id = k; refresh(); } }, state: () => s, get view() { return id; } };
}
