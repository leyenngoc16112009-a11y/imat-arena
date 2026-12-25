// Lộ trình IMAT × THPTQG: bảng theo dõi các chủ đề. Dữ liệu chủ đề ở ../data/syllabus.json,
// tiến độ ở localStorage (KEY). index.html gộp KEY vào gói đồng bộ Apps Script (mergeSyllabusProgress).
import DATA from '../data/syllabus.json';
import STYLE from './style.js';
import { fold, isOverdue, coveredQuestions, autoPhase, monthsUntil, withMonth, recommend, ankiCards, toTSV } from './logic.js';

// Tỉ trọng đề theo môn cho các phòng lab
window.IMAT_EXAM_SHARE = Object.fromEntries(DATA.subjects.map((s) => [s.id, { vi: s.vi, questions: s.questions, total: DATA.exam.totalQuestions }]));

const KEY = 'imat_syllabus_progress_v1';
const STATUS = [['⬜', 'Chưa học'], ['🟨', 'Đã nắm lý thuyết'], ['✅', 'Đã luyện đề vững']];
const FILTERS = [['all', 'Tất cả'], ['high', '🔥 Trọng tâm'], ['shared', 'Trùng THPTQG (B00)'], ['imat', 'Riêng IMAT'], ['todo', 'Chưa học'], ['flag', '⚠️ Hay bẫy'], ['stale', '🔄 Quá 14 ngày']];
const TOPICS = DATA.subjects.flatMap((s) => s.topics.map((t) => ({ ...t, subject: s })));
const byId = new Map(TOPICS.map((t) => [t.id, t]));
const TOTAL_Q = DATA.exam.totalQuestions, MAX_SCORE = TOTAL_Q * DATA.exam.pointsPerQuestion;
const BY_WEIGHT = [...TOPICS].sort((a, b) => b.questions - a.questions);
const HOC_SUBJECT = { bio: 'Biology', chem: 'Chemistry', phys: 'Physics', math: 'Mathematics', logic: 'Logic & GK' };

let filter = 'all', sort = 'subject', query = '', pendingImport = null, pendingSettings = null, settingsOpen = false;
const openNotes = new Set();
const touched = new Set(); // vừa bấm trong bộ lọc này: giữ hàng lại để còn bấm tiếp

const toast = (msg, type) => window.showToast?.(msg, type);
const blank = () => ({ s: 0, st: 0, f: 0, ft: 0, n: '', nt: 0 });
const EXAM_KEY = 'imat_exam_dates_v1'; // dùng chung với Cài đặt & đồng bộ (state.examConfig)
const EXAM_DATE = { imat: 'imatDate', thptqg: 'thptDate' };
const PHASES = [[1, 'Giai đoạn 1 (→ 06/2027)'], [2, 'Giai đoạn 2 (07–09/2027)']];
const config = () => (typeof state !== 'undefined' && state.examConfig) || {};
const examMonth = (e) => config()[EXAM_DATE[e.id] || 'vsatMonth']?.slice(0, 7) || e.month;
const activePhase = () => config().studyPhase || autoPhase(examMonth(DATA.exams.find((e) => e.id === 'thptqg')), Date.now());
function saveConfig(patch) {
  state.examConfig = { ...state.examConfig, ...patch };
  try { localStorage.setItem(EXAM_KEY, JSON.stringify(state.examConfig)); } catch (_) {
    toast('❌ Bộ nhớ trình duyệt đã đầy, chưa lưu được cài đặt.', 'error');
  }
  window.scheduleAutoCloudPush?.(2000);
}
function setExamMonth(id, month) {
  const exam = DATA.exams.find((e) => e.id === id);
  if (!exam || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
  const key = EXAM_DATE[id];
  saveConfig(key ? { [key]: withMonth(config()[key] || `${exam.month}-01`, month) } : { vsatMonth: month });
}

// Bản đầu của lộ trình chia nhỏ hơn: chủ đề gộp (from) lấy tiến độ từ các chủ đề cũ nếu chưa có tiến độ riêng
function withLegacy(map) {
  TOPICS.forEach((t) => {
    const old = map[t.id] ? [] : (t.from || []).filter((id) => map[id]);
    if (!old.length) return;
    const s = t.from.map((id) => map[id]?.s || 0), max = (k) => Math.max(...old.map((id) => map[id][k]));
    map[t.id] = {
      s: s.every((v) => v === 2) ? 2 : s.some((v) => v) ? 1 : 0, st: max('st'),
      f: max('f'), ft: max('ft'), lastReviewedAt: Math.max(...old.map((id) => map[id].lastReviewedAt || 0)), n: old.map((id) => map[id].n.trim()).filter(Boolean).join('\n'), nt: max('nt'),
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
  if (field === 's') p.lastReviewedAt = p.st;
  return save(map);
}
function markReviewed(id) {
  const map = load(), p = map[id] || (map[id] = blank());
  p.lastReviewedAt = Date.now();
  return save(map);
}

function css() {
  if (document.getElementById('syl-style')) return;
  const el = document.createElement('style');
  el.id = 'syl-style';
  el.textContent = STYLE;
  document.head.appendChild(el);
}

// Nội dung chèn vào HTML chỉ lấy từ syllabus.json; ghi chú của người học luôn gán qua .value
const learnBtn = (t) => `<button type="button" class="syl-btn syl-learn" data-act="learn" data-topic="${t.id}" aria-label="Học Vi Mô: ${t.vi}">📖 Học Vi Mô</button>`;
const labBtn = (t, lab, label) => `<button type="button" class="syl-btn syl-lab" data-act="lab" data-lab="${lab}" aria-label="Mở Lab ${DATA.labs[lab]}: ${t.vi}">${label}</button>`;
const topicHTML = (t) => `
  <li class="syl-topic" data-id="${t.id}">
    <div class="syl-name"><strong>${t.vi}</strong><em lang="en">${t.en}</em>
      <div class="syl-terms">${t.terms.map(([en, vi]) => `<span lang="en">${en}</span> ↔ ${vi}`).join(' · ')}</div>
      <div class="syl-meta"><b>~${t.weightPct}% · ${t.typical}</b><span>${DATA.priorities[t.priority].join(' ')}</span><span class="syl-tag ${t.tag}">${DATA.tags[t.tag]}</span><span class="syl-subj">${t.subject.vi}</span>
        <button type="button" class="syl-stale" data-act="reviewed" title="Bấm nếu vừa ôn lại chủ đề này" hidden>🔄 &gt;14 ngày · Đã ôn?</button></div></div>
    <div class="syl-row-btns">
      <button type="button" class="syl-btn syl-status" data-act="status"></button>
      <button type="button" class="syl-btn syl-flag" data-act="flag" title="Hay bẫy" aria-label="Hay bẫy: ${t.vi}"><span>⚠️</span></button>
      <button type="button" class="syl-btn syl-notebtn" data-act="note" aria-controls="syl-note-${t.id}">Ghi chú</button>
      ${learnBtn(t)}
      <span class="syl-labs">${t.labs.map((lab) => labBtn(t, lab, `🔬 ${DATA.labs[lab]}`)).join('')}</span>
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
          <div><h1>Lộ trình IMAT × THPTQG</h1><p class="syl-sub">Ước tính độ phủ syllabus (syllabus-coverage estimate): không phải dự đoán điểm thi, chưa tính câu sai. Số câu mỗi chủ đề là ước tính.</p></div>
          <div class="syl-row-btns">
            <button type="button" class="syl-btn" data-act="export">Xuất JSON</button>
            <button type="button" class="syl-btn" data-act="import">Nhập JSON</button>
            <button type="button" class="syl-btn" data-act="anki">Xuất Anki (.tsv)</button>
            <input type="file" accept=".json,application/json" hidden>
          </div>
        </div>
        <div class="syl-countdown">${DATA.exams.map((e) => `<div class="syl-exam" data-exam="${e.id}"><span>${e.label}</span><b></b><small></small></div>`).join('')}
          <button type="button" class="syl-btn" data-act="settings" aria-expanded="false" aria-controls="syl-settings">⚙️ Sửa tháng thi</button>
        </div>
        <div class="syl-settings" id="syl-settings" hidden>${DATA.exams.map((e) => `<label>${e.label}<input type="month" data-month="${e.id}"></label>`).join('')}</div>
        <div class="syl-confirm" hidden><p class="syl-sub" style="margin:12px 0 8px"></p>
          <div class="syl-row-btns"><button type="button" class="syl-btn is-main" data-act="import-ok">Thay bằng bản này</button><button type="button" class="syl-btn" data-act="import-no">Hủy</button></div>
        </div>
        <div class="syl-total"><span><b class="syl-score"></b>Mức sẵn sàng (ước tính)</span><span><b class="syl-done"></b>Hoàn thành</span><div><p></p><span class="syl-bar" role="progressbar" aria-label="Độ phủ syllabus ước tính" aria-valuemin="0" aria-valuemax="100"><i></i></span></div></div>
        <div class="syl-subjects">${DATA.subjects.map((s) => `
          <button type="button" class="syl-subject" data-act="goto" data-subject="${s.id}">
            <span>${s.vi}<b></b></span><small>${s.questions}c · ${((s.questions / TOTAL_Q) * 100).toFixed(1)}%</small>
            <span class="syl-bar"><i></i></span>
          </button>`).join('')}</div>
      </section>
      <section class="syl-card syl-next"><h2>Học gì tiếp?</h2>
        <div class="syl-pills syl-phase" role="group" aria-label="Giai đoạn đang học">${PHASES.map(([n, label]) => `<button type="button" class="syl-btn" data-act="phase" data-phase="${n}">${label}</button>`).join('')}</div>
        <p class="syl-sub"></p><ol></ol></section>
      <div class="syl-tools">
        <div class="syl-pills" role="group" aria-label="Lọc chủ đề">${FILTERS.map(([id, label]) => `<button type="button" class="syl-btn" data-act="filter" data-filter="${id}">${label}</button>`).join('')}</div>
        <div class="syl-pills" role="group" aria-label="Sắp xếp">${[['subject', 'Theo môn'], ['weight', '🔥 % Đề cao nhất trước']].map(([id, label]) => `<button type="button" class="syl-btn" data-act="sort" data-sort="${id}">${label}</button>`).join('')}</div>
        <input type="search" class="syl-search" placeholder="Tìm chủ đề, thuật ngữ (VI/EN) hoặc ghi chú" aria-label="Tìm chủ đề" autocomplete="off">
      </div>
      ${DATA.subjects.map((s) => `
      <section class="syl-card syl-group" data-group="${s.id}" data-subject="${s.id}"><header><h2>${s.vi} <span lang="en">${s.en}</span></h2><span class="syl-count"></span></header>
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
    root.addEventListener('change', (e) => { if (e.target.dataset.month) { setExamMonth(e.target.dataset.month, e.target.value); refresh(); } });
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !settingsOpen) return;
      settingsOpen = false;
      refresh();
      root.querySelector('[data-act=settings]').focus();
    });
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
  const now = Date.now();
  let shown = 0, flags = 0, stale = 0;
  const count = [0, 0, 0];
  root.querySelectorAll('.syl-topic').forEach((row) => {
    const t = byId.get(row.dataset.id), p = map[t.id] || blank();
    count[p.s]++;
    flags += p.f;
    const overdue = isOverdue(p, now);
    stale += overdue;
    row.querySelector('.syl-stale').hidden = !overdue;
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
    const inFilter = filter === 'all' || filter === t.tag || (filter === 'high' && t.priority === 'high') || (filter === 'todo' && p.s === 0) || (filter === 'flag' && p.f) || (filter === 'stale' && overdue) || touched.has(t.id);
    row.hidden = !(inFilter && (!q || fold(`${t.vi} ${t.en} ${t.terms.flat().join(' ')} ${p.n}`).includes(q) || area === document.activeElement));
    if (!row.hidden) shown++;
  });

  DATA.subjects.forEach((s) => {
    const pct = coveredQuestions(s.topics, map) / s.questions;
    const card = root.querySelector(`.syl-subject[data-subject="${s.id}"]`), group = root.querySelector(`[data-group="${s.id}"]`);
    card.querySelector('b').textContent = `${Math.round(pct * 100)}%`;
    card.querySelector('i').style.transform = `scaleX(${pct})`;
    group.querySelector('.syl-count').textContent = `${s.topics.filter((t) => map[t.id]?.s === 2).length}/${s.topics.length} đã luyện đề vững`;
    group.hidden = !group.querySelector('.syl-topic:not([hidden])');
  });
  root.querySelector('.syl-flat').hidden = sort !== 'weight' || !shown;
  const pct = coveredQuestions(TOPICS, map) / TOTAL_Q, box = root.querySelector('.syl-total');
  box.querySelector('.syl-score').innerHTML = `${(pct * MAX_SCORE).toFixed(1)}<small> / ${MAX_SCORE}</small>`;
  box.querySelector('.syl-done').textContent = `${Math.round((count[2] + count[1] / 2) / TOPICS.length * 100)}%`;
  box.querySelector('p').textContent = `${count[2]} đã luyện đề vững, ${count[1]} đã nắm lý thuyết, ${count[0]} chưa học, ${flags} hay bẫy, ${stale} quá 14 ngày`;
  box.querySelector('i').style.transform = `scaleX(${pct})`;
  box.querySelector('.syl-bar').setAttribute('aria-valuenow', Math.round(pct * 100));

  DATA.exams.forEach((e) => {
    const month = examMonth(e), left = monthsUntil(month, now), card = root.querySelector(`[data-exam="${e.id}"]`);
    card.querySelector('b').textContent = `${month.slice(5)}/${month.slice(0, 4)}`;
    card.querySelector('small').textContent = left > 0 ? `còn ${left} tháng` : left === 0 ? 'thi trong tháng này' : 'đã qua';
    const input = root.querySelector(`[data-month="${e.id}"]`);
    if (input !== document.activeElement) input.value = month;
  });
  root.querySelector('.syl-settings').hidden = !settingsOpen;
  root.querySelector('[data-act=settings]').setAttribute('aria-expanded', String(settingsOpen));

  const phase = activePhase();
  root.querySelectorAll('[data-phase]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.phase) === phase)));
  root.querySelector('.syl-next .syl-sub').textContent = phase === 1
    ? 'Ưu tiên chủ đề Trùng THPTQG (B00), kèm một suất Riêng IMAT nhẹ mỗi tuần.'
    : 'Ưu tiên chủ đề Riêng IMAT tỷ trọng cao còn yếu hoặc chưa học.';
  const html = recommend(TOPICS, map, phase, now).map(({ t, light }) => {
    const p = map[t.id] || blank();
    const why = [p.f && '⚠️ Hay bẫy', isOverdue(p, now) && '🔄 Quá 14 ngày', STATUS[p.s][1], light && 'Suất Riêng IMAT trong tuần'].filter(Boolean).join(' · ');
    return `<li><div><strong>${t.vi}</strong><small>${t.subject.vi} · ~${t.weightPct}% · ${t.typical} · ${why}</small></div><div class="syl-row-btns">${learnBtn(t)}${t.labs.length ? labBtn(t, t.labs[0], '🔬 Mở Lab') : ''}</div></li>`;
  }).join('') || '<li><small>Không còn chủ đề nào cần học hay ôn lại.</small></li>';
  const list = root.querySelector('.syl-next ol');
  if (list.sylHtml !== html) { list.innerHTML = html; list.sylHtml = html; }
  root.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === sort)));
  root.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  root.querySelector('.syl-empty').hidden = shown > 0;
  const confirm = root.querySelector('.syl-confirm');
  confirm.hidden = !pendingImport;
  if (pendingImport) confirm.querySelector('p').textContent = `File có tiến độ của ${Object.keys(pendingImport).length} chủ đề. Toàn bộ trạng thái, cờ, ghi chú (và tháng thi nếu file có) sẽ được thay bằng bản này.`;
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
    case 'lab': openLab(btn.dataset.lab); return;
    case 'learn': openLesson(byId.get(btn.dataset.topic)); return;
    case 'reviewed': touched.add(id); markReviewed(id); break;
    case 'phase': saveConfig({ studyPhase: Number(btn.dataset.phase) }); break;
    case 'settings': settingsOpen = !settingsOpen; break;
    case 'anki': exportAnki(); return;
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
  const body = { app: 'imat-arena', type: 'syllabus-progress', version: 2, exportedAt: new Date().toISOString(), syllabusProgress: load(), examMonths: Object.fromEntries(DATA.exams.map((e) => [e.id, examMonth(e)])), studyPhase: config().studyPhase };
  window.saveFileDownload(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }), `IMAT_Lo_trinh_${body.exportedAt.slice(0, 10)}.json`);
  toast('Đã xuất file lộ trình.', 'success');
}

function exportAnki() {
  const rows = ankiCards(TOPICS, load(), Date.now());
  if (!rows.length) { toast('Chưa có chủ đề nào gắn ⚠️, mới nắm lý thuyết (🟨) hoặc quá 14 ngày để xuất thẻ.', 'info'); return; }
  window.saveFileDownload(new Blob(['\uFEFF' + toTSV(rows)], { type: 'text/tab-separated-values;charset=utf-8' }), `IMAT_Lo_trinh_Anki_${new Date().toISOString().slice(0, 10)}.tsv`);
  toast(`Đã xuất ${rows.length} thẻ Anki (.tsv).`, 'success');
}

async function onFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const body = JSON.parse(await file.text()), src = body.syllabusProgress; // nhận cả file Backup toàn bộ của ứng dụng
    if (!src || typeof src !== 'object') throw new Error('format');
    const clean = withLegacy(window.mergeSyllabusProgress({}, src));
    pendingImport = Object.fromEntries(Object.entries(clean).filter(([id]) => byId.has(id)));
    pendingSettings = { months: body.examMonths || {}, phase: body.studyPhase };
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
    if (p || map[id]) map[id] = { s: p?.s || 0, st: now, f: p?.f || 0, ft: now, n: p?.n || '', nt: now, lastReviewedAt: p?.lastReviewedAt || (p?.s ? p.st : 0) || 0 }; // mốc mới để bản khôi phục thắng khi đồng bộ
  });
  if (!save(map)) return;
  Object.entries(pendingSettings?.months || {}).forEach(([id, month]) => setExamMonth(id, String(month)));
  if (pendingSettings?.phase === 1 || pendingSettings?.phase === 2) saveConfig({ studyPhase: pendingSettings.phase });
  pendingImport = null;
  document.activeElement?.blur?.();
  toast('Đã khôi phục lộ trình từ file.', 'success');
}

window.IMAT_SYLLABUS = { render };
const main = document.getElementById('app-main');
if (main && typeof state !== 'undefined' && state.activeTab === 'syllabus') render(main); // `state` là biến toàn cục của index.html
