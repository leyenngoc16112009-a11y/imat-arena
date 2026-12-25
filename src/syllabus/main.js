// Lộ trình IMAT × THPTQG: bảng theo dõi các chủ đề. Dữ liệu chủ đề ở ../data/syllabus.json,
// tiến độ ở localStorage (KEY). index.html gộp KEY vào gói đồng bộ Apps Script (mergeSyllabusProgress).
import DATA from '../data/syllabus.json';

const KEY = 'imat_syllabus_progress_v1';
const STATUS = [['⬜', 'Chưa học'], ['🟨', 'Đã nắm lý thuyết'], ['✅', 'Đã luyện đề vững']];
const FILTERS = [['all', 'Tất cả'], ['high', '🔥 Trọng tâm (High-Yield)'], ['shared', 'Trùng THPTQG (B00)'], ['imat', 'Riêng IMAT'], ['todo', 'Chưa học'], ['flag', 'Cần ôn lại (⚠️)']];
const TOPICS = DATA.subjects.flatMap((s) => s.topics.map((t) => ({ ...t, subject: s })));
const byId = new Map(TOPICS.map((t) => [t.id, t]));
const TOTAL_Q = DATA.exam.totalQuestions, MAX_SCORE = TOTAL_Q * DATA.exam.pointsPerQuestion;
const BY_WEIGHT = [...TOPICS].sort((a, b) => b.questions - a.questions);
const HOC_SUBJECT = { bio: 'Biology', chem: 'Chemistry', phys: 'Physics', math: 'Mathematics', logic: 'Logic & GK' };

let filter = 'all', sort = 'subject', query = '', pendingImport = null;
const openNotes = new Set();
const touched = new Set(); // vừa bấm trong bộ lọc này: giữ hàng lại để còn bấm tiếp

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const toast = (msg, type) => window.showToast?.(msg, type);
const blank = () => ({ s: 0, st: 0, f: 0, ft: 0, n: '', nt: 0 });

// Bản đầu của lộ trình chia nhỏ hơn: chủ đề gộp (from) lấy tiến độ từ các chủ đề cũ nếu chưa có tiến độ riêng
function withLegacy(map) {
  TOPICS.forEach((t) => {
    const old = map[t.id] ? [] : (t.from || []).filter((id) => map[id]);
    if (!old.length) return;
    const s = t.from.map((id) => map[id]?.s || 0), max = (k) => Math.max(...old.map((id) => map[id][k]));
    map[t.id] = {
      s: s.every((v) => v === 2) ? 2 : s.some((v) => v) ? 1 : 0, st: max('st'),
      f: max('f'), ft: max('ft'), n: old.map((id) => map[id].n.trim()).filter(Boolean).join('\n'), nt: max('nt'),
    };
  });
  return map;
}
function load() {
  try { return withLegacy(window.mergeSyllabusProgress({}, JSON.parse(localStorage.getItem(KEY) || '{}'))); } catch (_) { return {}; }
}
function save(map) {
  try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (_) {
    toast('❌ Bộ nhớ trình duyệt đã đầy, chưa lưu được lộ trình. Hãy Xuất JSON để giữ lại.', 'error');
    return false;
  }
  window.scheduleAutoCloudPush?.(2000);
  return true;
}
function set(id, field, value) {
  const map = load(), p = map[id] || (map[id] = blank());
  p[field] = value;
  p[field + 't'] = Date.now();
  return save(map);
}

function css() {
  if (document.getElementById('syl-style')) return;
  const el = document.createElement('style');
  el.id = 'syl-style';
  el.textContent = `
  .syl { display:grid; gap:20px; color:var(--text-primary); }
  .syl [hidden] { display:none !important; }
  .syl-card { background:var(--bg-card); border:1px solid var(--border-color); border-radius:16px; padding:18px 20px; }
  .syl-head { display:flex; flex-wrap:wrap; gap:12px; align-items:flex-start; justify-content:space-between; }
  .syl h1 { font-size:22px; line-height:1.3; font-weight:700; margin:0; }
  .syl h2 { font-size:17px; font-weight:700; margin:0; }
  .syl-sub { font-size:14px; color:var(--text-secondary); margin:4px 0 0; }
  .syl-row-btns { display:flex; flex-wrap:wrap; gap:8px; }
  .syl-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:8px 14px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:var(--text-primary); font-size:14px; font-weight:600; white-space:nowrap; cursor:pointer; touch-action:manipulation; }
  .syl-btn:hover { background:var(--bg-subtle); }
  .syl-btn.is-main { background:var(--accent); border-color:var(--accent); color:var(--accent-contrast); }
  .syl button:focus-visible, .syl input:focus-visible, .syl textarea:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  #syl-root { container-type:inline-size; }
  .syl-total { display:flex; align-items:center; gap:24px; margin:16px 0; }
  .syl-total b { font-size:38px; line-height:1; font-weight:700; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .syl-total b small { font-size:16px; font-weight:600; color:var(--text-secondary); }
  .syl-total > span { font-size:13px; color:var(--text-secondary); } .syl-total > span b { display:block; margin-bottom:6px; color:var(--text-primary); }
  .syl-total div { flex:1; min-width:0; }
  .syl-total p { font-size:14px; color:var(--text-secondary); margin:0 0 8px; }
  .syl-bar { display:block; height:8px; border-radius:4px; background:var(--bg-hover); overflow:hidden; }
  .syl-bar i { display:block; height:100%; width:100%; background:var(--accent); transform-origin:left; transition:transform .25s ease; }
  .syl-subjects { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:8px 16px; }
  .syl-subject { min-height:44px; padding:8px 0; text-align:left; background:none; border:0; cursor:pointer; color:inherit; }
  .syl-subject span { display:flex; justify-content:space-between; gap:8px; font-size:14px; font-weight:600; }
  .syl-subject small { display:block; font-size:12px; color:var(--text-secondary); margin:2px 0 8px; }
  .syl-next h2 { margin-bottom:4px; }
  .syl-next ol { list-style:none; margin:10px 0 0; padding:0; }
  .syl-next li { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0; border-top:1px solid var(--border-color); }
  .syl-next li:last-child { padding-bottom:0; }
  .syl-next strong { display:block; font-size:15.5px; font-weight:600; line-height:1.45; }
  .syl-next small { font-size:13px; color:var(--text-secondary); }
  .syl-tools { display:flex; flex-wrap:wrap; gap:10px; }
  .syl-pills { display:flex; flex-wrap:wrap; gap:8px; }
  .syl-pills .syl-btn[aria-pressed=true] { background:var(--accent-soft); border-color:var(--accent); color:var(--accent); }
  .syl-search { flex:1 1 220px; min-width:0; min-height:44px; padding:8px 14px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-card); color:var(--text-primary); font-size:16px; }
  .syl-group { padding:0; overflow:hidden; scroll-margin-top:calc(var(--sticky-top, 64px) + 12px); }
  .syl-group > header { display:flex; align-items:baseline; justify-content:space-between; gap:12px; padding:14px 20px; background:var(--bg-subtle); }
  .syl-group > header span { font-size:13px; color:var(--text-secondary); font-variant-numeric:tabular-nums; }
  .syl-topic { border-top:1px solid var(--border-color); padding:12px 20px; display:flex; flex-wrap:wrap; align-items:center; gap:10px 16px; }
  .syl-name { flex:1 1 260px; min-width:0; }
  .syl-name strong { display:block; font-size:15.5px; font-weight:600; line-height:1.45; }
  .syl-name em { font-style:normal; font-size:13px; color:var(--text-secondary); margin-right:8px; }
  .syl-meta { font-size:13px; color:var(--text-secondary); margin-top:4px; display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; }
  .syl-meta b { color:var(--text-primary); font-weight:600; font-variant-numeric:tabular-nums; }
  .syl-group:not(.syl-flat) .syl-subj { display:none; }
  .syl-tag { display:inline-block; font-size:12px; font-weight:600; padding:1px 8px; border-radius:6px; white-space:nowrap; }
  .syl-tag.shared { background:var(--sem-note-soft); color:var(--sem-note-ink); }
  .syl-tag.imat { background:var(--sem-warn-soft); color:var(--sem-warn); }
  .syl-status { width:192px; justify-content:flex-start; }
  .syl-status[data-s="1"] { background:var(--sem-warn-soft); border-color:var(--sem-warn-border); }
  .syl-status[data-s="2"] { background:var(--sem-done-soft); border-color:var(--sem-done-border); }
  .syl-flag { width:44px; padding:0; }
  .syl-flag span { filter:grayscale(1); opacity:.5; }
  .syl-flag[aria-pressed=true] { background:var(--sem-trap-soft); border-color:var(--sem-trap-border); }
  .syl-flag[aria-pressed=true] span { filter:none; opacity:1; }
  .syl-notebtn.has-note { color:var(--accent); border-color:var(--accent); }
  .syl-learn, .syl-lab { color:var(--accent); padding-left:10px; padding-right:10px; } .syl-lab { min-width:112px; }
  .syl-note { flex:1 0 100%; }
  .syl-note textarea { display:block; width:100%; min-height:88px; resize:vertical; padding:10px 12px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-main); color:var(--text-primary); font-size:16px; line-height:1.6; }
  .syl-note small { display:block; min-height:18px; margin-top:4px; font-size:12px; color:var(--text-secondary); }
  .syl-empty { text-align:center; color:var(--text-secondary); font-size:15px; }
  @container (min-width:1001px) { .syl-topic:not(:has(.syl-lab)) .syl-row-btns { margin-right:120px; } }
  @container (max-width:1000px) { .syl-topic .syl-name { flex-basis:100%; } }
  @container (max-width:800px) { .syl-subjects { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @container (max-width:560px) {
    .syl-card { padding:16px; } .syl-group { padding:0; } .syl-topic, .syl-group > header { padding-left:14px; padding-right:14px; }
    .syl-topic .syl-row-btns { width:100%; } .syl-status { flex:1 1 calc(100% - 52px); }
    .syl-topic :is(.syl-notebtn, .syl-learn, .syl-lab) { flex:1 1 auto; width:auto; padding-left:6px; padding-right:6px; }
    .syl-total { flex-wrap:wrap; gap:16px 24px; } .syl-total div { flex-basis:100%; } .syl-total b { font-size:32px; }
  }
  @media (prefers-reduced-motion:reduce) { .syl-bar i { transition:none; } }`;
  document.head.appendChild(el);
}

// Nội dung chèn vào HTML chỉ lấy từ syllabus.json; ghi chú của người học luôn gán qua .value
const learnBtn = (t) => `<button type="button" class="syl-btn syl-learn" data-act="learn" data-topic="${t.id}" aria-label="Học Vi Mô: ${t.vi}">📖 Học Vi Mô</button>`;
const topicHTML = (t) => `
  <li class="syl-topic" data-id="${t.id}">
    <div class="syl-name"><strong>${t.vi}</strong><em lang="en">${t.en}</em>
      <div class="syl-meta"><b>~${t.weightPct}% · ${t.typical}</b><span>${DATA.priorities[t.priority].join(' ')}</span><span class="syl-tag ${t.tag}">${DATA.tags[t.tag]}</span><span class="syl-subj">${t.subject.vi}</span></div></div>
    <div class="syl-row-btns">
      <button type="button" class="syl-btn syl-status" data-act="status"></button>
      <button type="button" class="syl-btn syl-flag" data-act="flag" title="Đánh dấu cần ôn lại" aria-label="Cần ôn lại: ${t.vi}"><span>⚠️</span></button>
      <button type="button" class="syl-btn syl-notebtn" data-act="note" aria-controls="syl-note-${t.id}">Ghi chú</button>
      ${learnBtn(t)}
      ${t.lab ? `<button type="button" class="syl-btn syl-lab" data-act="lab" aria-label="Mở Lab: ${t.vi}">🔬 Mở Lab</button>` : ''}
      ${t.extraLab ? `<button type="button" class="syl-btn syl-lab" data-act="extralab" aria-label="Mở ${t.extraLab.label.slice(3)}: ${t.vi}">${t.extraLab.label}</button>` : ''}
      ${t.lab3d ? `<button type="button" class="syl-btn syl-lab" data-act="lab3d" aria-label="Mở Lab 3D: ${t.vi}">🧊 Lab 3D</button>` : ''}
    </div>
    <div class="syl-note" id="syl-note-${t.id}" hidden>
      <textarea aria-label="Ghi chú: ${t.vi}" placeholder="Lỗi hay mắc, tên bộ thẻ Anki..."></textarea><small aria-live="polite"></small>
    </div>
  </li>`;

function render(main) {
  css();
  if (!main.querySelector('#syl-root')) {
    main.innerHTML = `
    <div id="syl-root"><div class="syl">
      <section class="syl-card">
        <div class="syl-head">
          <div><h1>Lộ trình IMAT × THPTQG</h1><p class="syl-sub">Điểm ước tính theo phần syllabus đã học, chưa trừ điểm câu sai. Số câu mỗi chủ đề là ước tính.</p></div>
          <div class="syl-row-btns">
            <button type="button" class="syl-btn" data-act="export">Xuất JSON</button>
            <button type="button" class="syl-btn" data-act="import">Nhập JSON</button>
            <input type="file" accept=".json,application/json" hidden>
          </div>
        </div>
        <div class="syl-confirm" hidden><p class="syl-sub" style="margin:12px 0 8px"></p>
          <div class="syl-row-btns"><button type="button" class="syl-btn is-main" data-act="import-ok">Thay bằng bản này</button><button type="button" class="syl-btn" data-act="import-no">Hủy</button></div>
        </div>
        <div class="syl-total"><span><b class="syl-score"></b>Mức sẵn sàng</span><span><b class="syl-done"></b>Hoàn thành</span><div><p></p><span class="syl-bar" role="progressbar" aria-label="Mức sẵn sàng" aria-valuemin="0" aria-valuemax="100"><i></i></span></div></div>
        <div class="syl-subjects">${DATA.subjects.map((s) => `
          <button type="button" class="syl-subject" data-act="goto" data-subject="${s.id}">
            <span>${s.vi}<b></b></span><small>${s.questions} câu · ${((s.questions / TOTAL_Q) * 100).toFixed(1)}%</small>
            <span class="syl-bar"><i></i></span>
          </button>`).join('')}</div>
      </section>
      <section class="syl-card syl-next"><h2>Gợi ý học tiếp (High-Yield Next-Up)</h2><p class="syl-sub">Chủ đề chưa học hoặc có cờ ⚠️, tỷ trọng đề cao nhất trước.</p><ol></ol></section>
      <div class="syl-tools">
        <div class="syl-pills" role="group" aria-label="Lọc chủ đề">${FILTERS.map(([id, label]) => `<button type="button" class="syl-btn" data-act="filter" data-filter="${id}">${label}</button>`).join('')}</div>
        <div class="syl-pills" role="group" aria-label="Sắp xếp">${[['subject', 'Theo môn'], ['weight', '🔥 % Đề cao nhất trước']].map(([id, label]) => `<button type="button" class="syl-btn" data-act="sort" data-sort="${id}">${label}</button>`).join('')}</div>
        <input type="search" class="syl-search" placeholder="Tìm chủ đề (VI/EN) hoặc ghi chú" aria-label="Tìm chủ đề" autocomplete="off">
      </div>
      ${DATA.subjects.map((s) => `
      <section class="syl-card syl-group" data-group="${s.id}"><header><h2>${s.vi} <span lang="en">${s.en}</span></h2><span class="syl-count"></span></header>
        <ul style="list-style:none;margin:0;padding:0">${TOPICS.filter((t) => t.subject === s).map(topicHTML).join('')}</ul></section>`).join('')}
      <section class="syl-card syl-group syl-flat" hidden><header><h2>% Đề cao nhất trước</h2></header><ul style="list-style:none;margin:0;padding:0"></ul></section>
      <p class="syl-card syl-empty" hidden>Không có chủ đề nào khớp. Thử bộ lọc "Tất cả" hoặc xóa từ khóa.</p>
    </div></div>`;
    const root = main.querySelector('#syl-root');
    root.querySelector('.syl-search').value = query;
    placeRows(root);
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.querySelector('input[type=file]').addEventListener('change', onFile);
  }
  refresh();
}

function placeRows(root) {
  const flat = root.querySelector('.syl-flat ul');
  (sort === 'weight' ? BY_WEIGHT : TOPICS).forEach((t) => {
    (sort === 'weight' ? flat : root.querySelector(`[data-group="${t.subject.id}"] ul`)).append(root.querySelector(`.syl-topic[data-id="${t.id}"]`));
  });
}

// Cập nhật tại chỗ, không dựng lại danh sách: ô ghi chú đang gõ (và bộ gõ tiếng Việt) không bị ngắt khi đồng bộ về
function refresh() {
  const root = document.getElementById('syl-root');
  if (!root) return;
  const map = load(), q = fold(query.trim());
  let shown = 0, flags = 0;
  const count = [0, 0, 0];
  root.querySelectorAll('.syl-topic').forEach((row) => {
    const t = byId.get(row.dataset.id), p = map[t.id] || blank();
    count[p.s]++;
    flags += p.f;
    const st = row.querySelector('.syl-status');
    st.dataset.s = p.s;
    st.textContent = STATUS[p.s].join(' ');
    st.setAttribute('aria-label', `${t.vi}: ${STATUS[p.s][1]}. Bấm để chuyển sang ${STATUS[(p.s + 1) % 3][1]}`);
    row.querySelector('.syl-flag').setAttribute('aria-pressed', String(!!p.f));
    const nb = row.querySelector('.syl-notebtn'), open = openNotes.has(t.id), area = row.querySelector('textarea');
    nb.classList.toggle('has-note', !!p.n.trim());
    nb.textContent = p.n.trim() ? 'Ghi chú ✎' : 'Ghi chú';
    nb.setAttribute('aria-expanded', String(open));
    row.querySelector('.syl-note').hidden = !open;
    if (area !== document.activeElement && area.value !== p.n) area.value = p.n;
    const inFilter = filter === 'all' || filter === t.tag || (filter === 'high' && t.priority === 'high') || (filter === 'todo' && p.s === 0) || (filter === 'flag' && p.f) || touched.has(t.id);
    row.hidden = !(inFilter && (!q || fold(`${t.vi} ${t.en} ${p.n}`).includes(q) || area === document.activeElement));
    if (!row.hidden) shown++;
  });

  let ready = 0; // số câu tương đương đã nắm
  DATA.subjects.forEach((s) => {
    const got = s.topics.reduce((n, t) => n + t.questions * (map[t.id]?.s || 0) / 2, 0), pct = got / s.questions;
    ready += got;
    const card = root.querySelector(`.syl-subject[data-subject="${s.id}"]`), group = root.querySelector(`[data-group="${s.id}"]`);
    card.querySelector('b').textContent = `${Math.round(pct * 100)}%`;
    card.querySelector('i').style.transform = `scaleX(${pct})`;
    group.querySelector('.syl-count').textContent = `${s.topics.filter((t) => map[t.id]?.s === 2).length}/${s.topics.length} đã luyện đề vững`;
    group.hidden = !group.querySelector('.syl-topic:not([hidden])');
  });
  root.querySelector('.syl-flat').hidden = sort !== 'weight' || !shown;
  const pct = ready / TOTAL_Q, box = root.querySelector('.syl-total');
  box.querySelector('.syl-score').innerHTML = `${(pct * MAX_SCORE).toFixed(1)}<small> / ${MAX_SCORE}</small>`;
  box.querySelector('.syl-done').textContent = `${Math.round((count[2] + count[1] / 2) / TOPICS.length * 100)}%`;
  box.querySelector('p').textContent = `${count[2]} đã luyện đề vững, ${count[1]} đã nắm lý thuyết, ${count[0]} chưa học, ${flags} cần ôn lại`;
  box.querySelector('i').style.transform = `scaleX(${pct})`;
  box.querySelector('.syl-bar').setAttribute('aria-valuenow', Math.round(pct * 100));

  const next = BY_WEIGHT.filter((t) => !map[t.id]?.s || map[t.id].f).slice(0, 3);
  const html = next.map((t) => `<li><div><strong>${t.vi}</strong><small>${t.subject.vi} · ~${t.weightPct}% · ${t.typical} · ${map[t.id]?.f ? '⚠️ Cần ôn lại' : 'Chưa học'}</small></div>${learnBtn(t)}</li>`).join('')
    || '<li><small>Không còn chủ đề nào chưa học hoặc cần ôn lại.</small></li>';
  const list = root.querySelector('.syl-next ol');
  if (list.sylHtml !== html) { list.innerHTML = html; list.sylHtml = html; }
  root.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === sort)));
  root.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  root.querySelector('.syl-empty').hidden = shown > 0;
  const confirm = root.querySelector('.syl-confirm');
  confirm.hidden = !pendingImport;
  if (pendingImport) confirm.querySelector('p').textContent = `File có tiến độ của ${Object.keys(pendingImport).length} chủ đề. Toàn bộ trạng thái, cờ và ghi chú hiện tại sẽ được thay bằng bản này.`;
}

function openLab(moduleId) {
  const mod = window.ANATOMY_DATA?.allModules?.find((m) => m.id === moduleId);
  if (!mod) { toast('Chưa tải được phòng mô phỏng này. Hãy tải lại trang.', 'error'); return; }
  window.IMAT_SCIENCE_LAB.setSubject(mod.subject || 'bio');
  window.switchTab('anatomy');
  window.IMAT_ANATOMY_SIM.selectSystem(moduleId);
}

// Mở bài đầu tiên chưa hoàn thành của chủ đề; không có bài nào thì mở khung soạn bài AI đã điền sẵn chủ đề
function openLesson(t) {
  const all = window.getAllMicroLessons(), ids = t.lessons.filter((id) => all.some((l) => l.id === id));
  const id = ids.find((x) => !window.isMicroLessonCompleted(x)) || ids[0];
  state.hocSubjectFilter = HOC_SUBJECT[t.subject.id];
  if (id) {
    state.hocLessonId = id;
    window.switchTab('hoc');
    window.selectMicroLesson(id);
    return;
  }
  state.hocDraft = { topic: t.en, subject: HOC_SUBJECT[t.subject.id] };
  state.hocPanelOpen = true;
  window.switchTab('hoc');
  document.getElementById('hoc-ai-topic')?.scrollIntoView({ block: 'center' });
  toast('Chủ đề này chưa có bài sẵn. Bấm "Soạn bài mới" để AI soạn.', 'info');
}

function onClick(e) {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const id = btn.closest('.syl-topic')?.dataset.id, root = e.currentTarget;
  switch (btn.dataset.act) {
    case 'status': touched.add(id); set(id, 's', ((load()[id]?.s || 0) + 1) % 3); break;
    case 'flag': touched.add(id); set(id, 'f', load()[id]?.f ? 0 : 1); break;
    case 'note':
      if (!openNotes.delete(id)) openNotes.add(id);
      refresh();
      if (openNotes.has(id)) btn.closest('.syl-topic').querySelector('textarea').focus();
      return;
    case 'lab': openLab(byId.get(id).lab); return;
    case 'extralab': openLab(byId.get(id).extraLab.id); return;
    case 'lab3d': openLab(byId.get(id).lab3d); return;
    case 'learn': openLesson(byId.get(btn.dataset.topic)); return;
    case 'sort': sort = btn.dataset.sort; placeRows(root); break;
    case 'filter': filter = btn.dataset.filter; touched.clear(); break;
    case 'goto':
      filter = 'all'; sort = 'subject'; placeRows(root); query = ''; touched.clear(); root.querySelector('.syl-search').value = '';
      refresh();
      root.querySelector(`[data-group="${btn.dataset.subject}"]`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      return;
    case 'export': exportJSON(); return;
    case 'import': root.querySelector('input[type=file]').click(); return;
    case 'import-ok': applyImport(); break;
    case 'import-no': pendingImport = null; break;
  }
  refresh();
}

function onInput(e) {
  if (e.target.matches('.syl-search')) { query = e.target.value; touched.clear(); refresh(); return; }
  if (!e.target.matches('textarea')) return;
  const row = e.target.closest('.syl-topic');
  const ok = set(row.dataset.id, 'n', e.target.value);
  row.querySelector('.syl-note small').textContent = ok ? 'Đã lưu trên máy này' : 'Chưa lưu được';
  refresh();
}

function exportJSON() {
  const body = { app: 'imat-arena', type: 'syllabus-progress', version: 1, exportedAt: new Date().toISOString(), syllabusProgress: load() };
  window.saveFileDownload(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }), `IMAT_Lo_trinh_${body.exportedAt.slice(0, 10)}.json`);
  toast('Đã xuất file lộ trình.', 'success');
}

async function onFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const src = JSON.parse(await file.text()).syllabusProgress; // nhận cả file Backup toàn bộ của ứng dụng
    if (!src || typeof src !== 'object') throw new Error('format');
    const clean = withLegacy(window.mergeSyllabusProgress({}, src));
    pendingImport = Object.fromEntries(Object.entries(clean).filter(([id]) => byId.has(id)));
    if (!Object.keys(pendingImport).length) { pendingImport = null; throw new Error('empty'); }
  } catch (_) {
    toast('File này không có tiến độ lộ trình. Hãy chọn file đã xuất từ nút Xuất JSON.', 'error');
  }
  refresh();
}

function applyImport() {
  const now = Date.now(), map = load();
  TOPICS.forEach(({ id }) => {
    const p = pendingImport[id];
    if (p || map[id]) map[id] = { s: p?.s || 0, st: now, f: p?.f || 0, ft: now, n: p?.n || '', nt: now }; // mốc mới để bản khôi phục thắng khi đồng bộ
  });
  if (!save(map)) return;
  pendingImport = null;
  document.activeElement?.blur?.();
  toast('Đã khôi phục lộ trình từ file.', 'success');
}

window.IMAT_SYLLABUS = { render };
const main = document.getElementById('app-main');
if (main && typeof state !== 'undefined' && state.activeTab === 'syllabus') render(main); // `state` là biến toàn cục của index.html
