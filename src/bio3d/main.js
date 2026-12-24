// Khung giao diện 3D chung: Sinh học (phổi, thận, thần kinh, cơ, tiêu hóa) và Hóa 3D (src/chem3d).
// Khung module nằm ở public/bio-3d.js. three.js và từng cảnh chỉ được tải khi mở đúng tab đó.
import { useStyle } from './style.js';
import { shown, watchShown } from './dispose.js';
import { label, choices, ankiTsv, save } from './active.js';

const LOAD = { lungs: () => import('./studies/lungs.js'), kidney: () => import('./studies/kidney.js'), neuro: () => import('./studies/neuro.js'), sarcomere: () => import('./studies/sarcomere.js'), gut: () => import('./studies/gut.js'),
  vsepr: () => import('../chem3d/vsepr.js'), cell: () => import('../chem3d/cell.js'), stereo: () => import('../chem3d/stereo.js') };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), labs = {};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const TRAP = '<b>⚠️ Bẫy đề thi IMAT</b>';

function createLab(id) {
  const root = document.createElement('div'); root.className = 'h3'; root.dataset.study = id;
  root.innerHTML = `<div class="h3-grid"><section class="h3-card h3-main"><div class="h3-views" hidden></div>
      <div class="h3-stage"><svg class="h3-lines" aria-hidden="true"></svg><div class="h3-tags"></div><div class="h3-credit"></div><div class="h3-wait" role="status">Đang tải mô hình 3D…</div></div>
      <div class="h3-ctl" hidden></div></section>
    <aside class="h3-side" hidden><section class="h3-card h3-status" aria-label="Trạng thái đang xem"></section><section class="h3-card h3-part" aria-live="polite" aria-label="Bộ phận đang chọn"></section>
      <section class="h3-card h3-feyn" hidden></section><section class="h3-card h3-drill" hidden></section>
      <section class="h3-card"><h3>Các bộ phận <small lang="en">Structures</small></h3><div class="h3-parts"></div></section><details class="h3-card h3-src"><summary>Nguồn và giới hạn của mô hình</summary><p class="h3-src h3-note"></p></details></aside></div>`;
  const $ = (s) => root.querySelector(s), $$ = (s) => root.querySelectorAll(s), stageEl = $('.h3-stage'), wait = $('.h3-wait');
  let study = null, view = null, state = null, stage = null, opening = null, job = 0, part = '', withLabels = true, resume = !calm.matches, box = {}, sig = '', armed = false;
  let lang = 'both', drillN = 0, drillPick = -1, drillScore = [0, 0], quiz = false, solved = new Set(), missed = new Set(), said = '', feynOn = false, feynT = null, feynLeft = 30, feynShown = false;
  const N = (vi, en) => (lang === 'vi' || !en ? vi : lang === 'en' ? en : `${vi}<small lang="en">${en}</small>`), hide = (p) => quiz && !solved.has(p);

  // ---- Giao diện dựng từ cấu hình của từng mô hình
  const seg = (key, list, label) => `<div class="h3-seg" role="group" aria-label="${label}">${list.map(([v, vi, en]) => `<button type="button" data-${key}="${v}">${N(vi, en)}</button>`).join('')}</div>`;
  const controls = () => study.controls.filter((c) => [].concat(c.view).includes(view.id));
  function control(c) {
    if (c.label) c = { ...c, ...c.label(state) }; // nhãn phụ thuộc trạng thái (ví dụ ion của nửa pin đang chọn)
    if (c.type === 'chart') return `<figure class="h3-chart" data-box="${c.id}"><figcaption>${N(c.vi, c.en)}</figcaption><div class="h3-svg"></div></figure>`;
    if (c.type === 'seg') return `<div class="h3-row" data-box="${c.id}"><span class="h3-lab">${N(c.vi, c.en)}</span>${seg(`set="${c.id}" data-value`, c.options, c.vi)}</div>`;
    if (c.type === 'toggle') return `<button type="button" class="h3-btn" data-toggle="${c.id}" data-box="${c.id}">${N(c.vi, c.en)}</button>`;
    return `<label class="h3-range" data-box="${c.id}"><span><span>${N(c.vi, c.en)}</span>${c.fmt ? '<output></output>' : ''}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" data-in="${c.id}" aria-label="${c.vi}"></label>`;
  }
  function renderView() {
    const list = controls(), of = (t) => list.filter((c) => c.type === t).map(control).join('');
    $('.h3-ctl').innerHTML = `${view.play || of('range') ? `<div class="h3-row">${view.play ? '<button type="button" class="h3-btn h3-play" data-act="play"></button>' : ''}${of('range')}</div>` : ''}${of('seg')}
      <div class="h3-row">${of('toggle')}<button type="button" class="h3-btn" data-act="labels">Nhãn</button><button type="button" class="h3-btn" data-act="view">Về góc nhìn</button><button type="button" class="h3-btn anat-zoom-btn" data-act="zoom">⤢ Phóng to</button></div>
      ${of('chart') ? `<div class="h3-charts">${of('chart')}</div>` : ''}${study.feynman ? `<div class="h3-row h3-act"><div class="h3-seg" role="group" aria-label="Ngôn ngữ | Language"><button type="button" data-lang="vi">VI</button><button type="button" data-lang="en">EN</button><button type="button" data-lang="both">Song ngữ</button></div><button type="button" class="h3-btn" data-act="quiz">Chế độ Ẩn nhãn / Tự đoán<small lang="en">Blind Quiz</small></button><button type="button" class="h3-btn" data-act="feyn">Feynman 30s</button><button type="button" class="h3-btn" data-act="anki">⬇ Anki .tsv</button></div>` : ''}
      ${!quiz && study.legend[view.id] ? `<div class="h3-key">${study.legend[view.id].map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>` : ''}`;
    $('.h3-parts').innerHTML = view.parts.map((p, i) => hide(p) ? `<button type="button" data-part="${p}">? ${i + 1}</button>` : `<button type="button" data-part="${p}" title="${esc(study.parts[p].en)}">${lang === 'en' ? study.parts[p].en : study.parts[p].vi}</button>`).join('');
    $('.h3-credit').innerHTML = study.source.includes(view.id) ? 'BodyParts3D, © The Database Center for Life Science, <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en" target="_blank" rel="noopener">CC BY-SA 2.1 JP</a>' : study.credit || 'Hình dựng minh họa, không đúng tỉ lệ';
    $('.h3-tags').replaceChildren(); $('.h3-lines').replaceChildren(); box = {}; sig = '';
  }
  function renderStudy() {
    if (study.views.length > 1) { $('.h3-views').innerHTML = seg('view', study.views.map((v) => [v.id, v.vi, v.en]), 'Góc xem'); $('.h3-views').hidden = false; }
    $('.h3-main').setAttribute('aria-label', study.title); $('.h3-note').innerHTML = `${study.note}${study.source.length ? ' Hình khối nguồn: <a href="https://github.com/Kevin-Mattheus-Moerman/BodyParts3D" target="_blank" rel="noopener">BodyParts3D</a>, © The Database Center for Life Science; tệp đã chỉnh dùng cùng giấy phép CC BY-SA 2.1 JP.' : ''}${study.tail ?? ' Dùng để học, không dùng để chẩn đoán.'}`;
    $('.h3-ctl').hidden = false; $('.h3-side').hidden = false;
  }
  // Đoạn văn theo ngôn ngữ đã chọn; thiếu bản tiếng Anh thì giữ tiếng Việt
  const both = (vi, en, tag = 'p') => (!en || lang === 'vi' ? `<${tag}>${vi}</${tag}>` : lang === 'en' ? `<${tag} lang="en">${en}</${tag}>` : `<${tag}>${vi}</${tag}>${tag === 'p' ? '' : '<br>'}<${tag} lang="en">${en}</${tag}>`);
  // Quick Drill: study.drill(n) → { q: [vi, en], options: [[vi, en]], answer, why: [vi, en] }
  function drill() {
    const el = $('.h3-drill'); el.hidden = !study.drill; if (el.hidden) return;
    const d = study.drill(drillN), pick = (x) => (lang === 'vi' ? x[0] : lang === 'en' ? x[1] : x[0] === x[1] ? x[0] : `${x[0]}<small lang="en">${x[1]}</small>`), done = drillPick >= 0;
    el.innerHTML = `<h3>Quick Drill · ${drillScore[0]}/${drillScore[1]}<small lang="en">No calculator</small></h3><p>${pick(d.q)}</p><div class="h3-guess">${d.options.map((o, i) => `<button type="button" data-drill="${i}" ${done ? 'disabled' : ''}>${done && i === d.answer ? '✓ ' : done && i === drillPick ? '✗ ' : ''}${pick(o)}</button>`).join('')}</div>${done ? `<p class="h3-fb" role="status">${drillPick === d.answer ? '✓ Đúng · Correct' : '✗ Chưa đúng · Not quite'}</p><p>${pick(d.why)}</p><button type="button" class="h3-btn" data-act="drill-next">Câu tiếp <small lang="en">Next</small></button>` : ''}`;
  }
  function showPart() {
    const p = study.parts[part]; if (hide(part)) { quizCard(); return; }
    const les = p.lesion && [].concat(p.lesion), lt = les && (lang === 'en' && les[1] ? les[1] : les[0]);
    $('.h3-part').innerHTML = `${said ? `<p class="h3-fb" role="status">${said}</p>` : ''}<h3>${N(p.vi, esc(p.en))}</h3>${both(p.role, p.roleEn)}<span class="h3-metrics">${p.metrics}</span>${les ? `<div class="h3-lesion"><b>Tổn thương · Lesion effect</b>${lt}${lang === 'both' && les[1] ? `<small lang="en">${les[1]}</small>` : ''}</div>` : ''}<div class="h3-trap">${TRAP}${both(p.trap, p.trapEn, 'span')}</div>`; said = '';
  }
  function quizCard() {
    const list = view.parts, n = list.filter((x) => solved.has(x)).length;
    $('.h3-part').innerHTML = `${said ? `<p class="h3-fb" role="status">${said}</p>` : ''}<h3>Đoán tên bộ phận<small lang="en">Name this structure</small></h3><p>Bộ phận đang sáng trên mô hình là gì? Đã đoán đúng ${n}/${list.length}.</p><div class="h3-guess">${choices(study, view, part).map((id) => `<button type="button" data-guess="${id}" ${missed.has(part + ':' + id) ? 'disabled' : ''}>${label(study.parts[id], lang)}</button>`).join('')}</div><button type="button" class="h3-btn" data-act="reveal">Hiện đáp án <small lang="en">Reveal</small></button>`; said = '';
  }
  function relabel() { $('.h3-tags').replaceChildren(); $('.h3-lines').replaceChildren(); box = {}; sig = ''; if (stage) stage.invalidate(); }
  // Feynman 30 giây: nghĩ một câu rồi so với câu mẫu
  function feyn() {
    const el = $('.h3-feyn'), f = study.feynman && study.feynman[view.id]; el.hidden = !feynOn || !f; if (el.hidden) return;
    const pick = (x) => (lang === 'vi' ? x[0] : lang === 'en' ? x[1] : `${x[0]}<small lang="en">${x[1]}</small>`);
    el.innerHTML = `<h3>Feynman Check · 30 giây<small lang="en">Explain it in one sentence</small></h3><p>${pick(f.q)}</p><p class="h3-timer" aria-live="off">${feynLeft}s</p><div class="h3-row"><button type="button" class="h3-btn" data-act="feyn-go">▶ Bắt đầu 30 giây</button><button type="button" class="h3-btn" data-act="feyn-show">Hiện câu mẫu</button></div>${feynShown ? `<div class="h3-trap"><b>Câu mẫu · Model answer</b>${pick(f.a)}</div>` : ''}`;
  }
  const feynStop = () => { clearInterval(feynT); feynT = null; };
  const feynReset = () => { feynStop(); feynLeft = 30; feynShown = false; };
  function status() {
    const s = study.status(view.id, state, lang), key = [lang, s.vi, s.text, s.trap, ...s.rows.map((r) => r[0])].join('|'), el = $('.h3-status');
    if (key !== sig) { sig = key; el.innerHTML = `<h3>${N(s.vi, s.en)}</h3><dl class="h3-facts">${s.rows.map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join('')}</dl>${s.textEn ? both(s.text, s.textEn) : `<p>${s.text}</p>`}<div class="h3-trap">${TRAP}${s.trapEn ? both(s.trap, s.trapEn, 'span') : s.trap}</div>`; }
    el.querySelectorAll('dd').forEach((d, i) => { if (d.textContent !== s.rows[i][1]) d.textContent = s.rows[i][1]; });
  }
  function sync() {
    if (!study) return; const press = (sel, on) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', String(on(b))));
    press('[data-view]', (b) => b.dataset.view === view.id); press('[data-lang]', (b) => b.dataset.lang === lang); press('[data-act=quiz]', () => quiz); press('[data-act=feyn]', () => feynOn); press('[data-part]', (b) => b.dataset.part === part); press('[data-act=labels]', () => withLabels);
    for (const c of controls()) {
      const el = $(`[data-box="${c.id}"]`); el.hidden = !!(c.when && !c.when(state)); if (c.type === 'chart') { const h = el.hidden ? '' : c.draw(state); if (el._h !== h) { el._h = h; el.querySelector('.h3-svg').innerHTML = h; } continue; } if (c.type === 'seg') press(`[data-set="${c.id}"]`, (b) => b.dataset.value === state[c.id]); if (c.type === 'toggle') press(`[data-toggle="${c.id}"]`, () => state[c.id]);
      if (c.type === 'range') { const i = el.querySelector('input'), v = c.flip ? c.max + c.min - state[c.id] : state[c.id]; i.disabled = !!(c.locked && c.locked(state)); if (document.activeElement !== i || state.playing || i.disabled) i.value = v; if (c.fmt) { const o = el.querySelector('output'), t = c.fmt(state[c.id]); if (o.textContent !== t) o.textContent = t; i.setAttribute('aria-valuetext', t); } }
    }
    const b = $('.h3-play'); if (b) { b.textContent = view.play[state.playing ? 1 : 0]; b.setAttribute('aria-pressed', String(state.playing)); }
  }
  // Nhãn hai cột, không chồng nhau; nhãn có thể kèm số đo (pH, độ dài băng, độ thẩm thấu)
  function labels() {
    const W = stageEl.clientWidth, H = stageEl.clientHeight, tags = $('.h3-tags'), narrow = W < 560, band = narrow && (stage.wide || !!study.band), want = withLabels ? [...new Set([part, ...view.labels(state)])].slice(0, narrow && (!band || study.band) ? 6 : 99) : []; // màn hẹp: bớt nhãn để không che mô hình
    for (const p of want) if (!box[p]) { const b = document.createElement('button'), i = study.parts[p]; b.type = 'button'; b.className = 'h3-lbl'; b.dataset.part = p; b.innerHTML = `${hide(p) ? '<b>?</b><small>Bấm để đoán</small>' : lang === 'vi' ? i.vi : lang === 'en' ? i.en : `${i.en}<small>${i.vi}</small>`}${study.badges && study.badges[p] && !hide(p) ? '<small class="h3-badge"></small>' : ''}`; tags.appendChild(b); box[p] = b; }
    const live = [];
    for (const [p, b] of Object.entries(box)) { const a = want.includes(p) ? stage.anchor(p) : null; b.hidden = !a; if (!a) continue; b.setAttribute('aria-pressed', String(p === part)); if (study.badges && study.badges[p] && !hide(p)) { const t = study.badges[p](state), n = b.querySelector('.h3-badge'); if (n.textContent !== t) n.textContent = t; } live.push({ b, x: a[0], y: a[1] }); }
    for (const l of live) { l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; }
    live.sort((a, b) => a.x - b.x); const half = Math.ceil(live.length / 2), lines = []; live.forEach((l, i) => { l.left = Math.abs(l.x - W / 2) > W * 0.1 ? l.x < W / 2 : i < half; });
    for (const side of [true, false]) {
      const col = live.filter((l) => l.left === side).sort((a, b) => a.y - b.y), end = H - 34, total = col.reduce((t, l) => t + l.h + 6, 0); let y = band && !side ? Math.max(8, end - total) : 8; // cảnh nằm ngang trên màn hẹp: nhãn trái lên trên, nhãn phải xuống dưới
      col.forEach((l, i) => { const rest = col.slice(i).reduce((t, k) => t + k.h + 6, 0); l.top = band ? y : Math.max(y, Math.min(l.y - l.h / 2, Math.max(y, end - rest))); y = l.top + l.h + 6; if (total > end) l.b.hidden = l.top + l.h > end; const x = side ? 8 : W - 8 - l.w; l.b.style.transform = `translate(${Math.round(x)}px,${Math.round(l.top)}px)`; if (!l.b.hidden) lines.push(`<line x1="${side ? x + l.w : x}" y1="${(l.top + l.h / 2).toFixed(1)}" x2="${l.x.toFixed(1)}" y2="${l.y.toFixed(1)}"/><circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="3.5"/>`); });
    }
    $('.h3-lines').innerHTML = lines.join('');
  }
  function frame() { if (!stage || !stage.view || opening) return; labels(); status(); sync(); if (window.IMAT_ZOOM && window.IMAT_ZOOM.sync) window.IMAT_ZOOM.sync(); }

  // ---- Vòng đời: mở khi tab hiện, trả hết bộ nhớ GPU khi tab ẩn
  const say = (t, retry) => { wait.hidden = false; wait.innerHTML = (retry && study && study.fallback ? `<div class="h3-flat">${study.fallback(state, view.id)}</div>` : '') + t + (retry ? '<button type="button" class="h3-btn" data-act="retry">Thử lại</button>' : ''); };
  function close() { job++; opening = null; feynStop(); if (stage) { stage.dispose(); stage = null; } $('.h3-tags').replaceChildren(); $('.h3-lines').replaceChildren(); box = {}; }
  function open() {
    if (stage || opening || !shown(root)) return opening; const my = ++job; say('Đang tải mô hình 3D…');
    opening = (async () => {
      try {
        const [mod, engine] = await Promise.all([LOAD[id](), import('./engine.js')]); if (my !== job) return;
        if (!study) { study = mod.default; state = { ...study.defaults, playing: false }; view = study.views[0]; part = view.part; renderStudy(); renderView(); showPart(); drill(); sync(); }
        const s = await engine.createStage({ stage: stageEl, baseUrl: document.baseURI, dark: document.documentElement.classList.contains('dark'), onFrame: frame, onPick: choose, onLost: () => { close(); say('Trình duyệt vừa thu hồi bộ nhớ đồ họa của mô hình.', true); } });
        if (my !== job) { s.dispose(); return; } stage = s; s.canvas.setAttribute('role', 'img'); s.canvas.setAttribute('aria-label', `${study.title}. Kéo để xoay, chụm hai ngón để phóng, bấm vào từng phần để xem tên. Phím mũi tên để xoay.`); await fill(my);
      } catch (e) { if (my !== job) return; console.error('[bio-3d]', e); close(); say('Không mở được mô hình 3D. Kiểm tra mạng, hoặc trình duyệt đang tắt WebGL.', true); }
    })();
    return opening;
  }
  async function fill(my) {
    state.playing = false; const ok = await stage.show(view, state, (k) => { if (my === job) say(`Đang tải mô hình 3D… ${Math.round(k * 100)}%`); }); if (!ok || my !== job) return;
    opening = null; wait.hidden = true; state.playing = !!view.play && resume; stage.select(part); stage.resume(); status(); sync();
  }
  function setView(v) {
    if (!stage || v === view.id) return; const my = ++job; view = study.views.find((x) => x.id === v); part = view.part; state.playing = false; feynReset(); renderView(); showPart(); feyn(); sync(); say('Đang dựng cảnh…');
    opening = fill(my).catch((e) => { if (my !== job) return; console.error('[bio-3d]', e); close(); say('Không mở được cảnh này.', true); });
  }
  function choose(p) { if (!study.parts[p]) return; part = p; if (stage) stage.select(p); showPart(); sync(); }
  function change(c, v) { state[c.id] = v; if (c.reset) Object.assign(state, typeof c.reset === 'function' ? c.reset(v, state) : c.reset); if (c.rebuild) { rebuild(); return; } stage.apply(); if (c.recam) stage.look(); status(); sync(); }
  // Đổi cấu hình (kim loại, chế độ): dựng lại cảnh để nhãn và phần được chọn đúng với vai mới
  function rebuild() {
    const my = ++job; say('Đang dựng cảnh…');
    opening = fill(my).then(() => { if (my === job) { renderView(); showPart(); sync(); } }).catch((e) => { if (my !== job) return; console.error('[bio-3d]', e); close(); say('Không mở được cảnh này.', true); });
  }
  function play(on) { state.playing = on; resume = on; stage.invalidate(); sync(); }
  function zoom() {
    if (!window.IMAT_ZOOM || !stage) return; const back = () => requestAnimationFrame(() => { if (stage) stage.resume(); });
    window.IMAT_ZOOM.openNode({ node: root, title: `${study.title} · ${study.en}`, own: { zoomBy: (f) => stage && stage.zoomBy(f), reset: () => stage && stage.look(), percent: () => (stage ? stage.zoom : 1), hint: 'Kéo để xoay · chụm hoặc cuộn để phóng · bấm để chọn' }, onClose: back }); back();
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.act === 'retry') { open(); return; } if (!study) return; if (d.part) { choose(d.part); return; }
    if (d.lang) { lang = d.lang; renderView(); showPart(); feyn(); drill(); relabel(); sync(); return; }
    if (d.drill) { drillPick = Number(d.drill); drillScore[1]++; if (drillPick === study.drill(drillN).answer) drillScore[0]++; drill(); return; }
    if (d.act === 'drill-next') { drillN++; drillPick = -1; drill(); return; }
    if (d.guess) { if (d.guess === part) { solved.add(part); said = '✓ Chính xác · Correct'; relabel(); renderView(); } else { missed.add(part + ':' + d.guess); said = '✗ Chưa đúng, thử lại · Try again'; } showPart(); sync(); return; }
    if (d.act === 'reveal') { solved.add(part); said = 'Đã hiện đáp án · Revealed'; relabel(); renderView(); showPart(); sync(); return; }
    if (d.act === 'quiz') { quiz = !quiz; solved = new Set(); missed = new Set(); said = ''; relabel(); renderView(); showPart(); sync(); return; }
    if (d.act === 'feyn') { feynOn = !feynOn; if (!feynOn) feynReset(); feyn(); sync(); return; }
    if (d.act === 'feyn-go') { feynReset(); feynT = setInterval(() => { feynLeft--; const t = $('.h3-timer'); if (t) t.textContent = feynLeft + 's'; if (feynLeft <= 0) { feynStop(); feynShown = true; feyn(); } }, 1000); const t = $('.h3-timer'); if (t) t.textContent = '30s'; return; }
    if (d.act === 'feyn-show') { feynStop(); feynShown = true; feyn(); return; }
    if (d.act === 'anki') { save(`imat-${study.code.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${study.id}-3d.tsv`, ankiTsv(study)); return; } if (!stage || opening && !d.view) return;
    if (d.view) setView(d.view); else if (d.act === 'play') play(!state.playing); else if (d.act === 'labels') { withLabels = !withLabels; stage.invalidate(); sync(); } else if (d.act === 'view') stage.look(); else if (d.act === 'zoom') zoom();
    else if (d.set) { const c = controls().find((x) => x.id === d.set); if (c.anim) play(true); change(c, d.value); }
    else if (d.toggle) { const c = controls().find((x) => x.id === d.toggle); if (!c.plain) play(true); change(c, !state[c.id]); }
  });
  root.addEventListener('input', (e) => { const c = stage && !opening && controls().find((x) => x.id === e.target.dataset.in); if (!c) return; const v = Number(e.target.value); if (c.stops) { state.playing = false; resume = false; } change(c, c.flip ? c.max + c.min - v : v); });
  // Cuộn chuột chỉ phóng khi đã bấm vào mô hình (hoặc đang phóng to), để không chặn cuộn trang
  document.addEventListener('pointerdown', (e) => { armed = stageEl.contains(e.target); });
  stageEl.addEventListener('wheel', (e) => { if (!armed && !e.ctrlKey && !root.closest('.dz')) e.stopPropagation(); }, { capture: true, passive: true });
  stageEl.addEventListener('keydown', (e) => { const t = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!t || !stage || e.target !== stage.canvas) return; e.preventDefault(); e.stopPropagation(); stage.orbit(...t); });
  ['gesturestart', 'gesturechange'].forEach((t) => stageEl.addEventListener(t, (e) => e.preventDefault()));
  watchShown(root, close, open);
  return { root, open, get stage() { return stage; }, get state() { return state; }, get view() { return view && view.id; }, get part() { return part; }, get ready() { return !!stage && !opening; }, study: () => study };
}
function mount(id) { const slot = document.getElementById(`bio3d-${id}`); if (!slot || !LOAD[id]) return; useStyle(); const lab = labs[id] || (labs[id] = createLab(id)); if (lab.root.parentNode !== slot && !lab.root.closest('.dz')) slot.replaceChildren(lab.root); lab.open(); }
window.IMAT_BIO3D = { mount, labs };
document.querySelectorAll('[id^="bio3d-"]').forEach((n) => mount(n.id.slice(6)));
