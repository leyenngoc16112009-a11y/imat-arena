// Interactive Books: kệ sách, trình đọc 6 thẻ, cheatsheet chung và tìm nhanh. Điểm nối với index.html là window.IMAT_BOOKS.
import STYLE from './style.js';
import { S, meta, saveMeta, progress, setProgress, togglePin, toggleWeak, exportMeta, mergeMeta, queue, clearQueue } from './store.js';
import * as data from './data.js';
import { SUBJECTS } from './schema.js';
import { parseSkillPack, parseJsonPack, buildPack, compilePrompt, offlinePrompt } from './import.js';
import { readerView, glossList, chapterPrint } from './reader.js';
import { shelfView, results } from './shelf.js';
import * as cheat from './cheat.js';
import * as quiz from './quiz.js';
import * as palette from './palette.js';
import { openLab, openLesson, showErrors } from './links.js';
import { chapterMd, glossCards, download, downloadCards, printHtml, tsv } from './export.js';
import { toast, year } from './ui.js';

document.head.append(Object.assign(document.createElement('style'), { id: 'bk-style', textContent: STYLE }));
const main = () => document.getElementById('app-main');
const legacy = () => state.bookMode === 'legacy' || state.emsPdfModalOpen;
const current = () => data.chapterMeta(S.id);
const onBooks = () => state.activeTab === 'books' && !legacy();

// ---- Vẽ
const FOCUS = ['bk', 'id', 'v', 's', 'bkChange', 'bkInput'];
const attr = (k) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
/** Vẽ lại mà không mất tiêu điểm bàn phím, vị trí cuộn, và các khối đang mở */
function keep(root, draw) {
  const a = document.activeElement, sel = root.contains(a) ? FOCUS.filter((k) => a.dataset[k] !== undefined).map((k) => `[${attr(k)}="${CSS.escape(a.dataset[k])}"]`).join('') : '';
  const y = window.scrollY, open = [...root.querySelectorAll('.bk details[open]')].map((d) => d.className), x = root.querySelector('.bk-tabs')?.scrollLeft;
  draw();
  root.querySelectorAll('.bk details').forEach((d) => { if (open.includes(d.className)) d.open = true; });
  const tabs = root.querySelector('.bk-tabs');
  if (tabs) {
    tabs.scrollLeft = x || 0;
    const t = tabs.querySelector('[aria-selected="true"]');
    if (t.offsetLeft < tabs.scrollLeft || t.offsetLeft + t.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = t.offsetLeft - 24;
  }
  if (sel) root.querySelector(sel)?.focus({ preventScroll: true });
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
}
function paint() {
  if (!onBooks() || !main()) return;
  // Thanh thẻ dính ngay dưới thanh trên cùng, nếu thanh đó cũng dính
  const head = document.getElementById('main-header');
  main().style.setProperty('--bk-sticky', head && getComputedStyle(head).position === 'sticky' ? `${head.offsetHeight}px` : '0px');
  main().style.setProperty('--bk-nav', `${document.getElementById('mobile-bottom-nav')?.offsetHeight || 0}px`);
  const m = S.view === 'reader' && current();
  keep(main(), () => { main().innerHTML = m ? readerView(m) : shelfView(); });
}
function render(container) {
  if (legacy()) {
    state.bookMode = 'legacy';
    window.renderInteractiveBooks(container);
    container.insertAdjacentHTML('afterbegin', '<div class="bk bk-back"><button type="button" class="bk-link" data-bk="shelf">← Kệ sách IMAT</button></div>');
    return;
  }
  paint();
  if (!data.manifest && !S.error) boot();
}
let booting = false;
async function boot() {
  if (booting) return;
  booting = true;
  try {
    await data.loadManifest();
    S.error = '';
    data.loadCheats().then(() => { palette.invalidate(); paint(); }).catch(() => {});
  } catch (e) { S.error = e.message; }
  booting = false;
  paint();
}

// ---- Mở chương, nhớ chỗ đang học
let ticket = 0;
async function open(id, tab = 1, { scroll = 0, glossQ = '' } = {}) {
  const mine = ++ticket;
  state.bookMode = 'reader'; state.emsPdfModalOpen = false;
  if (state.activeTab !== 'books') window.switchTab('books');
  try { await data.loadManifest(); } catch (e) { S.error = e.message; paint(); return; }
  if (mine !== ticket) return;
  const m = data.chapterMeta(id);
  if (!m) { S.view = 'shelf'; paint(); toast('Chương này không còn trên máy.', 'info'); return; }
  if (S.id !== id) { S.open.clear(); S.revealAll = false; S.feynman = false; S.quiz = null; Object.assign(cheat.V.chapter, { recall: false, chapterId: id }); cheat.V.chapter.shown.clear(); S.chapter = null; }
  Object.assign(S, { view: 'reader', id, tab: Math.min(6, Math.max(1, Number(tab) || 1)), glossQ, error: '', loading: m.status !== 'planned' && !S.chapter });
  remember(scroll, true);
  paint();
  toTop(scroll);
  if (!data.cheatsReady()) data.loadCheats().then(() => { palette.invalidate(); paint(); }).catch(() => {});
  if (!S.loading) return;
  let chapter = null, error = '';
  try { chapter = await data.loadChapter(m); } catch (e) { error = e.message; }
  if (mine !== ticket) return;
  Object.assign(S, { chapter, error, loading: false });
  paint();
  toTop(scroll);
}
// switchTab() cuộn mượt về đầu trang; đặt lại sau đó để về đúng chỗ
const toTop = (y) => { const go = () => state.activeTab === 'books' && window.scrollTo({ top: y, behavior: 'instant' }); go(); setTimeout(go, 60); };
function remember(scroll, push) {
  const m = current();
  if (!m || S.view !== 'reader') return;
  const patch = { tab: 'books', tabLabel: 'Interactive Books', bookMode: 'reader', bookTitle: `${m.code} · ${m.titleVi || m.titleEn}`, bookView: { chapterKey: m.id, tab: S.tab, scroll: Math.round(scroll), at: Date.now() } };
  if (push) { window.recordLastSession(patch); return; }
  // Cuộn trang: chỉ lưu tại máy, không đẩy lên đám mây mỗi lần cuộn
  state.lastSession = { ...state.lastSession, ...patch };
  try { localStorage.setItem('imat_last_session_v1', JSON.stringify(state.lastSession)); } catch (_) { /* bộ nhớ đầy: bỏ qua vị trí cuộn */ }
}
let scrollT = 0;
window.addEventListener('scroll', () => { clearTimeout(scrollT); if (onBooks() && S.view === 'reader' && !S.loading) scrollT = setTimeout(() => onBooks() && remember(window.scrollY, false), 400); }, { passive: true });
function resume() {
  const v = state.lastSession?.bookView;
  if (v?.chapterKey) open(v.chapterKey, v.tab, { scroll: v.scroll || 0 }); else { S.view = 'shelf'; state.bookMode = 'shelf'; window.switchTab('books'); }
}
function setTab(n) {
  S.tab = n; remember(0, true); paint();
  const t = document.querySelector('.bk-tabs');
  // Đang đọc giữa trang thì đưa về đầu nội dung thẻ mới
  const offset = parseInt(main().style.getPropertyValue('--bk-sticky'), 10) || 0, y = document.getElementById('bk-panel').getBoundingClientRect().top + window.scrollY - t.offsetHeight - offset;
  if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'instant' });
}
function goShelf() { ticket++; S.view = 'shelf'; S.error = ''; state.bookMode = 'shelf'; state.emsPdfModalOpen = false; window.renderActiveTab(); window.scrollTo({ top: 0, behavior: 'instant' }); }

// ---- Nhập gói
const val = (id) => document.getElementById(id)?.value.trim() || '';
async function busy(text, job) {
  S.importSubject = val('bk-imp-subject') || S.importSubject; S.importTitle = val('bk-imp-title'); S.importError = '';
  S.busy = text; paint();
  try {
    const rec = await data.savePack(await job());
    Object.assign(S, { panel: '', importTitle: '', shelfSubject: rec.id }); palette.invalidate();
    toast(`📚 Đã thêm "${rec.title}" (${rec.chapters.length} chương) vào kệ.`, 'success');
  } catch (e) { S.importError = e.message; }
  S.busy = ''; paint();
}
const newId = () => `pack-${Date.now().toString(36)}`;
function importFiles(files) {
  const list = [...files].filter((f) => /\.(md|markdown|json)$/i.test(f.name) && !/(^|\/)(\.|node_modules\/)/.test(f.webkitRelativePath || ''));
  busy('Đang đọc file…', async () => {
    if (!list.length) throw new Error('Không có file .md hoặc .json nào trong lựa chọn.');
    const read = await Promise.all(list.map(async (f) => ({ path: f.webkitRelativePath || f.name, text: await f.text() }))), opts = { title: S.importTitle, subject: S.importSubject || 'bio' };
    const md = read.some((f) => /\.(md|markdown)$/i.test(f.path)), json = read.filter((f) => /\.json$/i.test(f.path));
    let body = md ? parseSkillPack(read, opts) : null;
    if (!md) { const packs = json.map((f) => parseJsonPack(f.text, opts)); body = { ...packs[0], chapters: packs.flatMap((p) => p.chapters) }; }
    return buildPack(body, { id: newId(), now: Date.now(), source: md ? 'book-to-skill' : 'json' });
  });
}
function compile() {
  const file = document.getElementById('bk-imp-pdf')?.files[0], from = Number(val('bk-imp-from')), to = Number(val('bk-imp-to'));
  busy('Đang đọc PDF…', async () => {
    if (!file) throw new Error('Hãy chọn file PDF.');
    if (!(from >= 1 && to >= from && to - from < 15)) throw new Error('Chọn khoảng trang hợp lệ, tối đa 15 trang.');
    if (!navigator.onLine) throw new Error('Đang ngoại tuyến. Bạn vẫn có thể chép prompt book-to-skill và nhập gói .md sau.');
    await window.loadLib('pdf');
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('Chưa tải được PDF.js. Kiểm tra mạng rồi thử lại.');
    lib.GlobalWorkerOptions.workerSrc ||= 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise, last = Math.min(to, doc.numPages), pages = [];
    try {
      if (from > doc.numPages) throw new Error(`File chỉ có ${doc.numPages} trang.`);
      for (let p = from; p <= last; p++) { const c = await (await doc.getPage(p)).getTextContent(); pages.push(`[Trang ${p}] ${c.items.map((t) => t.str || '').join(' ').replace(/\s+/g, ' ').trim()}`); }
    } finally { doc.destroy(); }
    const text = pages.join('\n');
    if (text.length < 200 + pages.length * 12) throw new Error('Các trang này gần như không có chữ (có thể là bản scan). Hãy chọn trang khác hoặc dùng PDF có lớp chữ.');
    S.busy = 'AI đang biên soạn, thường mất một lúc…'; paint();
    const subject = S.importSubject || 'bio';
    let raw;
    try { raw = await window.callGeminiUnified(compilePrompt(text.slice(0, 60000), { subject, year: year(), pages: `${from}–${last}` }), 'Bạn là biên tập viên giáo trình IMAT. Chỉ trả về JSON hợp lệ.', true); } catch (e) { throw new Error(`Không gọi được AI: ${e.message}. Kiểm tra khóa Gemini trong Cài đặt, hoặc chép prompt book-to-skill để soạn bên ngoài rồi nhập vào.`); }
    const body = typeof raw === 'string' ? window.parseLooseJSON(raw) : raw, one = body?.chapters?.[0] || body;
    if (!one?.sections?.length) throw new Error('AI trả về nội dung không đúng khuôn. Thử lại hoặc chọn ít trang hơn.');
    return buildPack({ title: S.importTitle || file.name.replace(/\.pdf$/i, ''), subject, chapters: [one] }, { id: newId(), now: Date.now(), source: 'pdf-ai' });
  });
}
async function copyPrompt() {
  const text = offlinePrompt(year());
  try { await navigator.clipboard.writeText(text); toast('📋 Đã chép prompt.', 'success'); } catch (_) { download(text, 'book-to-skill-prompt.md', 'md'); }
}

// ---- Bấm
const chapterCheats = () => data.cheats().filter((e) => e.chapterId === S.id);
const ACT = {
  shelf: goShelf, resume, palette: () => palette.open(),
  open: (d) => open(d.id, d.tab || (S.view === 'reader' && state.activeTab === 'books' ? S.tab : data.chapterMeta(d.id)?.status === 'planned' ? 1 : 2)),
  book: (d) => { S.shelfSubject = S.shelfSubject === d.id ? '' : d.id; paint(); },
  subject: (d) => open(data.manifest.chapters.find((c) => c.subject === d.v && c.status !== 'planned')?.id || data.manifest.chapters.find((c) => c.subject === d.v).id, 1),
  tab: (d) => setTab(+d.v),
  lang: (d) => { meta.lang = d.v; saveMeta(false); paint(); if (cheat.drawerOpen()) cheat.renderDrawer(); },
  legacy: (d) => { state.bookMode = 'legacy'; if (d.id) window.selectInteractiveBookLocation(d.id, 0, 0); else window.renderActiveTab(); window.scrollTo({ top: 0, behavior: 'instant' }); },
  retry: () => { S.error = ''; if (S.view === 'reader') open(S.id, S.tab); else { paint(); boot(); } },
  hit: (d) => palette.hitAt(+d.v)?.run(),
  lab: (d) => openLab(d.id), lesson: (d) => openLesson(d.id), go: (d) => window.switchTab(d.v), errors: () => showErrors(current()),
  bank: () => { setTab(6); quiz.startQuiz(current(), S.chapter, 'bank'); paint(); },
  cloze: (d) => { if (S.open.has(d.id)) S.open.delete(d.id); else S.open.add(d.id); paint(); },
  'cloze-mode': () => { S.cloze = !S.cloze; paint(); }, 'cloze-all': () => { S.revealAll = !S.revealAll; if (!S.revealAll) S.open.clear(); paint(); },
  jump: (d) => { if (S.tab !== 2) setTab(2); const el = document.getElementById(`bk-sec-${d.v}`); el?.scrollIntoView({ block: 'start' }); },
  feynman: () => { S.feynman = !S.feynman; paint(); },
  pin: (d) => mark(togglePin(d.id), 'pin', d.id), weak: (d) => mark(toggleWeak(d.id), 'weak', d.id),
  'gloss-tsv': () => downloadCards(glossCards(S.chapter), `IMAT_${S.id}_thuat-ngu.tsv`),
  'ch-md': () => download(chapterMd(current(), S.chapter, chapterCheats()), `IMAT_${S.id}.md`, 'md'),
  'ch-print': () => printHtml(`${current().code} · ${current().titleVi || current().titleEn}`, chapterPrint(S.chapter, chapterCheats())),
  'all-cheats': () => { Object.assign(cheat.V.hub, { filter: 'all', subject: '', q: '' }); window.switchTab('formulas'); },
  'weak-sheet': () => { Object.assign(cheat.V.hub, { filter: 'weak', subject: '', q: '' }); window.switchTab('formulas'); },
  'quiz-src': (d) => { quiz.startQuiz(current(), S.chapter, d.v); paint(); }, pick: (d) => { if (quiz.pick(+d.v)) { paint(); document.querySelector('[data-bk="quiz-step"][data-v="1"]')?.focus({ preventScroll: true }); } },
  'quiz-step': (d) => { quiz.step(+d.v); paint(); }, 'quiz-finish': () => { quiz.finish(); paint(); }, 'quiz-reveal': () => { quiz.reveal(); paint(); },
  'quiz-save': () => { quiz.saveWrong(current()); paint(); }, 'quiz-save-all': () => { quiz.saveWrong(current(), true); paint(); }, 'quiz-anki': () => { quiz.queueAnki(current()); paint(); },
  'queue-tsv': () => { const q = queue(); download(tsv(q), 'IMAT_books_quiz.tsv', 'tsv'); toast(`📄 Đã xuất ${q.length} thẻ.`, 'success'); if (window.confirm('Xóa danh sách thẻ đã gom sau khi xuất?')) clearQueue(); paint(); },
  panel: (d) => { S.panel = d.v; S.importError = ''; paint(); if (d.v) document.getElementById('bk-import')?.scrollIntoView({ block: 'nearest' }); },
  'import-for': (d) => { const m = data.chapterMeta(d.id); Object.assign(S, { panel: 'pdf', importSubject: m.subject, importTitle: `${m.code} · ${m.titleVi}` }); goShelf(); document.getElementById('bk-import')?.scrollIntoView({ block: 'nearest' }); },
  compile, 'copy-prompt': copyPrompt,
  'pack-export': async (d) => { try { const pack = await data.fullPack(d.id); download(JSON.stringify({ type: 'imat-book-pack', version: 1, pack }, null, 1), `IMAT_${pack.title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 60)}.json`, 'json'); } catch (e) { toast(`❌ ${e.message}`, 'error'); } },
  'pack-delete': async (d) => { const p = data.packs.find((x) => x.id === d.id); if (!window.confirm(`Xóa "${p.title}" khỏi máy này? Hãy sao lưu .json trước nếu còn cần.`)) return; try { await data.deletePack(d.id); palette.invalidate(); if (S.shelfQ) S.shelfQ = ''; } catch (e) { toast(`❌ ${e.message}`, 'error'); } paint(); },
  // Cheatsheet: data-s là nơi đang hiện (hub | drawer | chapter)
  'cheat-filter': (d) => { Object.assign(cheat.V[d.s], { filter: d.v, subject: '' }); surface(d.s); },
  'cheat-subject': (d) => { const v = cheat.V[d.s]; v.subject = v.subject === d.v ? '' : d.v; if (d.s === 'drawer' && v.filter !== 'all') v.filter = 'all'; surface(d.s); },
  'cheat-retry': () => ['hub', 'drawer'].forEach((s) => cheat.ensure(s)),
  recall: (d) => { const v = cheat.V[d.s]; v.recall = !v.recall; v.shown.clear(); surface(d.s); },
  row: (d) => { cheat.toggleRow(d.s, d.id); surface(d.s); }, rows: (d) => { cheat.setRows(d.s, !!d.v, data.cheats()); surface(d.s); },
  'x-md': (d) => cheat.exportSheet(d.s, 'md'), 'x-tsv': (d) => cheat.exportSheet(d.s, 'tsv'), 'x-print': (d) => cheat.exportSheet(d.s, 'print')
};
const rootOf = (s) => (s === 'drawer' ? document.getElementById('imat-formula-drawer') : main());
const surface = (s) => { const b = document.getElementById('formula-drawer-body'), y = b?.scrollTop; keep(rootOf(s), () => cheat.paintSurface(s)); if (s === 'drawer' && b) b.scrollTop = y; };
function mark(on, kind, id) {
  toast(kind === 'pin' ? (on ? '⭐ Đã ghim.' : 'Đã bỏ ghim.') : on ? '⚠️ Đã thêm vào Hay quên.' : 'Đã bỏ khỏi Hay quên.', 'info');
  // Cùng một mục có thể đang hiện ở nhiều nơi: đổi nút tại chỗ, chỉ vẽ lại danh sách đang lọc theo cờ này
  document.querySelectorAll(`[data-bk="${kind}"][data-id="${CSS.escape(id)}"]`).forEach((b) => { b.setAttribute('aria-pressed', on); });
  if (state.activeTab === 'formulas') surface('hub');
  if (cheat.drawerOpen() && cheat.V.drawer.filter === kind) surface('drawer');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-bk]');
  if (b && !b.disabled) ACT[b.dataset.bk]?.({ ...b.dataset });
});
const CHANGE = {
  chapter: (el) => open(el.value, S.tab), files: (el) => importFiles(el.files), conv: (el) => cheat.runConvert(el),
  blind: (el) => { quiz.setQuizOption('blind', el.checked); paint(); }, scoring: (el) => { quiz.setQuizOption('scoring', el.checked); paint(); },
  read: (el) => { const s = new Set(progress(S.id).read); if (el.checked) s.add(el.dataset.id); else s.delete(el.dataset.id); setProgress(S.id, { read: [...s] }); paint(); }
};
document.addEventListener('change', (e) => CHANGE[e.target.dataset?.bkChange]?.(e.target));
const INPUT = {
  gloss: (el) => { S.glossQ = el.value; document.getElementById('bk-gloss-list').innerHTML = glossList(current(), S.chapter); },
  shelf: (el) => { S.shelfQ = el.value.trim(); document.getElementById('bk-shelf-results').innerHTML = S.shelfQ ? results(S.shelfQ) : ''; },
  'cheat-q': (el) => cheat.setQuery(el.dataset.s, el.value), conv: (el) => cheat.runConvert(el)
};
document.addEventListener('input', (e) => INPUT[e.target.dataset?.bkInput]?.(e.target));

// ---- Bàn phím: bắt trước mọi phím tắt khác của ứng dụng
const typing = (t) => t?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t?.tagName);
const modal = () => document.querySelector('[id$="-modal"]:not(.hidden), .dz');
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); if (palette.isOpen()) palette.close(); else palette.open(); return; }
  if (palette.isOpen()) { e.stopPropagation(); palette.key(e); return; }
  if (cheat.drawerOpen() && !modal()) {
    // Không để phím A–E, Enter… lọt xuống câu hỏi đang làm phía sau
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); cheat.closeDrawer(); } else if (e.key === 'Tab') trap(e, document.querySelector('.formula-drawer-panel'));
    return;
  }
  if (!onBooks() || S.view !== 'reader' || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || modal()) return;
  const done = () => { e.preventDefault(); e.stopPropagation(); }, t = e.target.closest?.('[role="tab"]');
  if (/^[1-6]$/.test(e.key)) { done(); setTab(+e.key); return; }
  if (t && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { done(); setTab(((S.tab - 1 + (e.key === 'ArrowRight' ? 1 : 5)) % 6) + 1); document.getElementById(`bk-tab-${S.tab}`).focus(); return; }
  if (S.tab !== 6 || !S.quiz || S.quiz.done || S.loading) return;
  const i = 'abcde'.indexOf(e.key.toLowerCase());
  if (e.key.length === 1 && i >= 0) { done(); ACT.pick({ v: i }); } else if (e.key === 'Enter' && !e.target.closest?.('button, a, summary') && S.quiz.picked[S.quiz.i] !== undefined) { done(); ACT['quiz-step']({ v: 1 }); }
}, true);
function trap(e, box) {
  const f = [...box.querySelectorAll('button, input, select, summary, [tabindex="0"]')].filter((x) => !x.disabled && x.getClientRects().length), a = f[0], z = f[f.length - 1];
  if (!box.contains(document.activeElement) || (e.shiftKey ? document.activeElement === a : document.activeElement === z)) { e.preventDefault(); (e.shiftKey ? z : a)?.focus(); }
}

// ---- Điểm nối với index.html
window.IMAT_BOOKS = {
  render, paint, open, resume, exportMeta, mergeMeta, search: () => palette.open(),
  /** switchTab('books') gọi: false nghĩa là để index.html ghi phiên học theo sách cũ */
  track() { if (legacy()) return false; if (S.view === 'reader') { const v = state.lastSession?.bookView, y = v?.chapterKey === S.id ? v.scroll || 0 : 0; remember(y, true); toTop(y); } return true; },
  renderHub(c) { cheat.renderHub(c); cheat.ensure('hub'); },
  openDrawer: cheat.openDrawer, closeDrawer: cheat.closeDrawer, setQuery: cheat.setQuery,
  async retry(chapterId) { await open(chapterId, 6); if (S.id !== chapterId || S.loading) return; quiz.startQuiz(current(), S.chapter, 'wrong'); paint(); },
  async dumpPacks() { await data.loadManifest(); return Promise.all(data.packs.map((p) => data.fullPack(p.id))); },
  /** Gói trong file Backup. Chuẩn hóa lại như khi nhập, giữ id để tiến độ và ghim còn khớp */
  async restorePacks(list) {
    await data.loadManifest();
    for (const p of Array.isArray(list) ? list : []) {
      if (!/^pack-[a-z0-9]+$/.test(p?.id) || !SUBJECTS[p.subject] || !Array.isArray(p.chapters)) continue;
      const pack = buildPack(p, { id: p.id, now: Number(p.createdAt) || Date.now(), source: String(p.source || 'json') });
      await data.savePack(pack);
    }
    palette.invalidate(); paint();
  }
};
if (window.__imatBooksPending) { mergeMeta(window.__imatBooksPending); delete window.__imatBooksPending; }
if (['books', 'formulas'].includes(state.activeTab)) window.renderActiveTab();
