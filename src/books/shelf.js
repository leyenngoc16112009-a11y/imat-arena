// Kệ sách: 5 cuốn theo môn, gói tự nhập, sách cũ (dựng sẵn + tải lên), tìm kiếm, học tiếp, bảng nhập gói.
import { esc } from './text.js';
import { SUBJECTS } from './schema.js';
import { S } from './store.js';
import * as data from './data.js';
import { btn, bar, empty, year } from './ui.js';
import { mastery, TABS } from './reader.js';
import { search } from './palette.js';

function stats(list) {
  const ready = list.filter((c) => c.status !== 'planned'), ms = list.map(mastery), quiz = ms.filter((m) => m.quiz !== null);
  return { ready: ready.length, read: ready.length ? Math.round(ready.reduce((n, c) => n + mastery(c).read, 0) / ready.length) : 0, quiz: quiz.length ? Math.round(quiz.reduce((n, m) => n + m.quiz, 0) / quiz.length) : null };
}
const chapterRow = (c) => { const m = mastery(c), off = c.status === 'planned'; return `<li><button type="button" data-bk="open" data-id="${esc(c.id)}"><span class="bk-code">${esc(c.code)}</span><span class="bk-grow"><b>${esc(c.titleVi || c.titleEn)}</b>${c.titleVi && c.titleEn ? `<small lang="en">${esc(c.titleEn)}</small>` : ''}</span>${c.yield?.priority === 'high' ? '<span title="Trọng tâm">🔥</span>' : ''}${off ? '<span class="bk-tag is-warn">Chưa nạp nội dung</span>' : `<span class="bk-num bk-dim">${m.total}%</span>`}</button></li>`; };

function book(id, title, sub, list, subject, extra = '') {
  const s = stats(list), open = S.shelfSubject === id, last = state.lastSession?.bookView, resume = last && list.some((c) => c.id === last.chapterKey);
  return `<section class="bk-card bk-book" data-subject="${subject}"><header><span class="bk-icon" aria-hidden="true">${SUBJECTS[subject].icon}</span><div class="bk-grow"><h3>${esc(title)}</h3><p class="bk-dim">${sub}</p></div></header>
    <div class="bk-mastery"><span>Đã đọc</span>${bar(s.read, `Đã đọc ${title}`)}<b class="bk-num">${s.read}%</b></div><p class="bk-dim">Có nội dung <span class="bk-num">${s.ready}/${list.length}</span> chương · Kiểm tra đúng <span class="bk-num">${s.quiz === null ? '–' : `${s.quiz}%`}</span></p>
    <div class="bk-row">${resume ? btn('resume', 'Học tiếp', '', 'is-main') : ''}<button type="button" class="bk-btn" data-bk="book" data-id="${esc(id)}" aria-expanded="${open}">${open ? 'Thu gọn' : 'Mục lục'}</button>${extra}</div>
    ${open ? `<ul class="bk-list">${list.map(chapterRow).join('')}</ul>` : ''}</section>`;
}

const subjectSelect = () => `<label class="bk-field">Môn<select class="bk-input" id="bk-imp-subject">${Object.entries(SUBJECTS).map(([k, s]) => `<option value="${k}" ${S.importSubject === k ? 'selected' : ''}>${s.vi}</option>`).join('')}</select></label>`;
function panel() {
  if (!S.panel) return '';
  const pdf = S.panel === 'pdf', busy = S.busy ? 'disabled' : '';
  return `<section class="bk-card bk-import" id="bk-import"><header><div class="bk-row">${[['pack', 'Nhập gói book-to-skill'], ['pdf', 'Biên soạn từ PDF (AI)']].map(([k, t]) => `<button type="button" class="bk-pill" data-bk="panel" data-v="${k}" aria-pressed="${S.panel === k}">${t}</button>`).join('')}</div>${btn('panel', 'Đóng', 'data-v=""')}</header>
    ${pdf ? `<p>Chọn 5–15 trang của một chương. Nội dung các trang đó được gửi tới Gemini bằng khóa của bạn để soạn thành 5 phần và 5–8 câu hỏi.</p>` : '<p>Chọn các file <code>.md</code> (SKILL, chapters, glossary, patterns, cheatsheet), cả thư mục, hoặc một gói <code>.json</code>. Mọi thứ chỉ lưu trên máy này.</p>'}
    <div class="bk-fields">${subjectSelect()}<label class="bk-field">Tên sách<input class="bk-input" id="bk-imp-title" maxlength="120" value="${esc(S.importTitle || '')}" placeholder="Lấy theo file nếu để trống"></label>
    ${pdf ? `<label class="bk-field">File PDF<input class="bk-input" type="file" id="bk-imp-pdf" accept="application/pdf,.pdf" ${busy}></label><label class="bk-field">Từ trang<input class="bk-input bk-num" type="number" inputmode="numeric" id="bk-imp-from" min="1" value="1"></label><label class="bk-field">Đến trang<input class="bk-input bk-num" type="number" inputmode="numeric" id="bk-imp-to" min="1" value="10"></label>`
    : `<label class="bk-field">Các file .md / .json<input class="bk-input" type="file" multiple accept=".md,.markdown,.json,text/markdown,application/json" data-bk-change="files" ${busy}></label><label class="bk-field">Hoặc cả thư mục<input class="bk-input" type="file" webkitdirectory multiple data-bk-change="files" ${busy}></label>`}</div>
    <div class="bk-row">${pdf ? btn('compile', S.busy || 'Biên soạn chương', busy, 'is-main') : ''}${btn('copy-prompt', '📋 Chép prompt book-to-skill')}</div>${S.busy ? `<p role="status">${esc(S.busy)}</p>` : ''}${S.importError ? `<p class="bk-trap" role="alert">${esc(S.importError)}</p>` : ''}</section>`;
}

export function results(q) {
  const hits = search(q, 30);
  return hits.length ? `<ul class="bk-list">${hits.map((h, i) => `<li><button type="button" data-bk="hit" data-v="${i}"><span class="bk-tag">${h.kind}</span><span class="bk-grow"><b>${esc(h.title)}</b><small>${esc(h.sub)}</small></span></button></li>`).join('')}</ul>` : empty('Không tìm thấy', 'Thử từ khóa ngắn hơn, bằng tiếng Anh hoặc tiếng Việt.');
}

export function shelfView() {
  if (S.error) return `<div class="bk">${empty('Chưa tải được kệ sách', esc(S.error), btn('retry', 'Thử lại', '', 'is-main') + btn('legacy', 'Mở sách cũ'))}</div>`;
  if (!data.manifest) return '<div class="bk"><p class="bk-dim" role="status">Đang tải kệ sách…</p></div>';
  const last = state.lastSession?.bookView, at = last && data.chapterMeta(last.chapterKey), old = window.getAllInteractiveBooks();
  return `<div class="bk bk-shelf"><section class="bk-card bk-head"><div class="bk-row bk-between"><div><h2>Thư viện lý thuyết & kiểm tra IMAT ${year()}</h2><p class="bk-dim">Đọc, che từ khóa, tra nhanh rồi kiểm tra ngay trong từng chương.</p></div><div class="bk-row">${btn('weak-sheet', '⚠️ Tờ ôn cấp tốc')}${btn('panel', '＋ Nhập sách', 'data-v="pack"')}</div></div>
    <input type="search" id="bk-shelf-q" class="bk-input" data-bk-input="shelf" value="${esc(S.shelfQ)}" placeholder="Tìm chương, thuật ngữ, công thức…" aria-label="Tìm trong thư viện" autocomplete="off"></section>
    ${at ? `<button type="button" class="bk-resume" data-subject="${at.subject}" data-bk="resume"><span aria-hidden="true">▶</span><span class="bk-grow"><b>Học tiếp chỗ dở</b><small>${esc(at.code)} · ${esc(at.titleVi || at.titleEn)} · ${esc(TABS[(last.tab || 1) - 1])}</small></span></button>` : ''}
    ${panel()}<div id="bk-shelf-results">${S.shelfQ ? results(S.shelfQ) : ''}</div>
    <div class="bk-books">${data.manifest.subjects.map((s) => { const list = data.manifest.chapters.filter((c) => c.subject === s.id); return book(s.id, SUBJECTS[s.id].vi, `${esc(s.en)} · ${list.length} chương · ${s.questions} câu trong đề`, list, s.id); }).join('')}
    ${data.packs.map((p) => book(p.id, p.title, `Gói tự nhập · ${p.chapters.length} chương`, p.chapters.map((c) => ({ ...c, pack: p.id })), p.subject, btn('pack-export', 'Sao lưu .json', `data-id="${esc(p.id)}"`) + btn('pack-delete', 'Xóa', `data-id="${esc(p.id)}"`))).join('')}</div>
    <section class="bk-card"><h3>Sách tương tác & PDF của bạn</h3><p class="bk-dim">Sách dựng sẵn và file đã tải lên, mở bằng trình đọc cũ.</p><ul class="bk-list">${old.map((b) => `<li><button type="button" data-bk="legacy" data-id="${esc(b.id)}"><span class="bk-grow"><b>${esc(b.title)}</b><small>${esc(b.subtitle || b.subject || '')}</small></span><span class="bk-dim">${b.isPdf ? 'PDF' : `<span class="bk-num">${(b.chapters || []).length}</span> chương`}</span></button></li>`).join('')}</ul><div class="bk-row">${btn('legacy', 'Tải PDF / file lên trình đọc cũ')}</div></section></div>`;
}
