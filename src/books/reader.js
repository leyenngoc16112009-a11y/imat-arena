// Trình đọc một chương: 6 thẻ, thanh trên dính, chân trang chương trước / sau.
import { esc, fold } from './text.js';
import { SUBJECTS } from './schema.js';
import { S, meta, progress, queue } from './store.js';
import * as data from './data.js';
import { btn, duo, heading, line, prose, langToggle, marks, bar, empty } from './ui.js';
import { V, select, card, recallBar, exportBar, helper } from './cheat.js';
import { errorsOf } from './links.js';
import { quizView, feynman } from './quiz.js';
import { tableHtml } from './text.js';

export const TABS = ['Mô hình tư duy', 'Lý thuyết', 'Thuật ngữ A–Z', 'Cơ chế & Bẫy', 'Tra nhanh', 'Kiểm tra IMAT'];

/** Mức nắm chương: nửa từ số mục đã đọc, nửa từ độ chính xác lần kiểm tra gần nhất */
export function mastery(m) {
  const p = progress(m.id), read = m.sections ? Math.min(1, p.read.length / m.sections) : 0, acc = p.quiz?.n ? p.quiz.ok / p.quiz.n : 0;
  return { read: Math.round(read * 100), quiz: p.quiz?.n ? Math.round(acc * 100) : null, total: Math.round((read + acc) * 50) };
}

export function planned(m) {
  return empty('Chưa nạp nội dung', `Chương này đã có trong mục lục nhưng chưa có bài đọc đầy đủ.${m.yield?.typical ? ` Đề thường ra ${esc(m.yield.typical)}.` : ''} Trong lúc chờ, bạn có thể:`,
    `${m.lessons.length ? btn('lesson', 'Đọc tóm tắt từ Lộ trình / Học Vi Mô', `data-id="${esc(m.lessons[0])}"`, 'is-main') : btn('go', 'Đọc tóm tắt từ Lộ trình / Học Vi Mô', 'data-v="syllabus"', 'is-main')}${btn('import-for', 'Nạp từ PDF / book-to-skill', `data-id="${esc(m.id)}"`)}${btn('bank', 'Làm câu từ kho đề')}`);
}

function models(m, c) {
  const list = data.siblings(m), mine = mastery(m);
  const picker = `<section class="bk-card bk-pick"><div class="bk-row">${m.pack ? '' : Object.entries(SUBJECTS).map(([k, s]) => `<button type="button" class="bk-pill" data-subject="${k}" data-bk="subject" data-v="${k}" aria-pressed="${m.subject === k}">${s.icon} ${s.vi}</button>`).join('')}</div>
    <label class="bk-field">Chương<select class="bk-input" data-bk-change="chapter">${list.map((x) => `<option value="${esc(x.id)}" ${x.id === m.id ? 'selected' : ''}>${esc(x.code)} · ${esc(x.titleVi || x.titleEn)}${x.status === 'planned' ? ' (chưa nạp nội dung)' : ''}</option>`).join('')}</select></label>
    <div class="bk-mastery"><span>Mức nắm chương</span>${bar(mine.total, 'Mức nắm chương')}<b class="bk-num">${mine.total}%</b></div><p class="bk-dim">Đã đọc <span class="bk-num">${mine.read}%</span> · Kiểm tra gần nhất <span class="bk-num">${mine.quiz === null ? '–' : `${mine.quiz}%`}</span></p></section>`;
  if (!c) return picker + planned(m);
  return picker + (c.mentalModels.length ? c.mentalModels.map((x) => `<section class="bk-card"><h3>${heading(x)}</h3>${duo(x.vi, x.en, (t) => `<div class="bk-prose">${prose(t)}</div>`)}${x.chain?.length ? `<ol class="bk-chain">${x.chain.map((s) => `<li>${line(s)}</li>`).join('')}</ol>` : ''}</section>`).join('') : empty('Chương này chưa có mô hình tư duy', 'Mở thẻ Lý thuyết để đọc bài.')) + feynman(c);
}

function theory(m, c) {
  const read = new Set(progress(m.id).read);
  if (!c.sections.length) return empty('Chưa có mục lý thuyết', 'Gói này không có bài đọc cho chương.');
  return `<div class="bk-row bk-between"><div class="bk-row"><button type="button" class="bk-btn" data-bk="cloze-mode" aria-pressed="${S.cloze}">Che từ khóa</button>${S.cloze ? `<button type="button" class="bk-btn" data-bk="cloze-all">${S.revealAll ? 'Che lại tất cả' : 'Mở tất cả'}</button>` : ''}</div><span class="bk-dim">Khoảng <span class="bk-num">${m.readMinutes}</span> phút đọc</span></div>
  ${c.sections.length > 2 ? `<nav class="bk-toc" aria-label="Mục trong chương">${c.sections.map((s, i) => `<button type="button" data-bk="jump" data-v="${esc(s.id)}">${i + 1}. ${esc(meta.lang === 'en' ? s.titleEn || s.titleVi : s.titleVi || s.titleEn)}${read.has(s.id) ? ' ✓' : ''}</button>`).join('')}</nav>` : ''}
  ${c.sections.map((s) => `<article class="bk-card bk-section" id="bk-sec-${esc(s.id)}"><header><h3>${heading(s)}</h3>${marks(`${m.id}#${s.id}`, s.titleVi || s.titleEn)}</header>
    ${duo(s.vi, s.en, (t, l) => `<div class="bk-prose">${prose(t, `${s.id}${l}`)}</div>`)}
    ${(s.examples || []).map((e, i) => { const k = `${s.id}ex${i}`, on = S.open.has(k); return `<div class="bk-example"><b>${heading(e) || 'Ví dụ có lời giải'}</b>${duo(e.promptVi, e.promptEn, (t) => `<div class="bk-prose">${prose(t)}</div>`)}<button type="button" class="bk-btn" data-bk="cloze" data-id="${esc(k)}" aria-expanded="${on}">${on ? 'Ẩn lời giải' : 'Tự làm xong, xem lời giải'}</button>${on ? duo(e.solutionVi, e.solutionEn, (t) => `<div class="bk-prose bk-solution">${prose(t)}</div>`) : ''}</div>`; }).join('')}
    <label class="bk-check bk-read"><input type="checkbox" data-bk-change="read" data-id="${esc(s.id)}" ${read.has(s.id) ? 'checked' : ''}> Đã đọc và nhớ lại được</label></article>`).join('')}`;
}

export function glossList(m, c) {
  const q = fold(S.glossQ), titles = new Map(c.sections.map((s) => [s.id, s]));
  const items = c.glossary.filter((g) => !q || fold(`${g.termEn} ${g.termVi} ${g.definitionVi} ${g.definitionEn}`).includes(q)).sort((a, b) => (a.termEn || a.termVi).localeCompare(b.termEn || b.termVi, 'en'));
  if (!items.length) return empty(q ? 'Không có thuật ngữ khớp' : 'Chương này chưa có thuật ngữ', q ? 'Thử gõ ngắn hơn, bằng tiếng Anh hoặc tiếng Việt.' : 'Xem thẻ Lý thuyết để đọc bài.');
  return `<dl class="bk-gloss">${items.map((g) => { const s = titles.get(String(g.chapterRef || '').split('#')[1]); return `<div><dt><b lang="en">${line(g.termEn)}</b>${g.termVi ? ` <span>${line(g.termVi)}</span>` : ''}</dt>${duo(g.definitionVi, g.definitionEn, (t) => `<dd>${line(t)}</dd>`)}${s ? `<dd><button type="button" class="bk-link" data-bk="jump" data-v="${esc(s.id)}">↩ ${esc(s.titleVi || s.titleEn)}</button></dd>` : ''}</div>`; }).join('')}</dl>`;
}
const glossary = (m, c) => `<div class="bk-row bk-between"><input type="search" id="bk-gloss-q" class="bk-input" data-bk-input="gloss" value="${esc(S.glossQ)}" placeholder="Tìm thuật ngữ Anh hoặc Việt…" aria-label="Tìm thuật ngữ" autocomplete="off">${btn('gloss-tsv', '⬇️ Xuất Anki .tsv', '', 'is-main')}</div><div id="bk-gloss-list">${glossList(m, c)}</div>`;

const block = (m, x, trap) => `<article class="bk-card${trap ? ' is-trap' : ''}" id="bk-sec-${esc(x.id)}"><header><h3>${trap ? '⚠️ ' : ''}${heading(x)}</h3>${marks(`${m.id}#${x.id}`, x.titleVi || x.titleEn)}</header>${duo(x.vi, x.en, (t) => `<div class="bk-prose">${prose(t)}</div>`)}</article>`;
export const tables = (p) => p.tables.map((t) => `<section class="bk-card"><h3>${heading(t)}</h3>${tableHtml(t.columns.map(line), t.rows.map((r) => r.map(line)))}</section>`).join('');
function patterns(m, c) {
  const p = c.patternsAndTraps;
  if (!p.patterns.length && !p.traps.length && !p.tables.length) return empty('Chưa có cơ chế hoặc bẫy', 'Gói này không có phần patterns.');
  return `${p.patterns.map((x) => block(m, x)).join('')}${tables(p)}${p.traps.length ? `<h3 class="bk-sub">Bẫy đề thi IMAT</h3>${p.traps.map((x) => block(m, x, true)).join('')}` : ''}`;
}

function quick(m) {
  V.chapter.chapterId = m.id;
  if (!data.cheatsReady()) return '<p class="bk-dim" role="status">Đang tải cheatsheet…</p>';
  const items = select(V.chapter), all = btn('all-cheats', 'Xem toàn bộ Cheat Sheet 5 môn →', '', 'is-main');
  return `<div class="bk-row bk-between">${items.length ? recallBar('chapter') : ''}${all}</div>${items.length ? exportBar('chapter') + `<div class="bk-cheats">${items.map((e) => card(e, 'chapter')).join('')}</div>` : empty('Chương này chưa có mục tra nhanh', 'Cheat Sheet chung vẫn có công thức của cả 5 môn.')}`;
}

export function readerView(m) {
  const c = S.chapter, errs = errorsOf(m).length, list = data.siblings(m), i = list.findIndex((x) => x.id === m.id), prev = list[i - 1], next = list[i + 1];
  const body = S.error ? empty('Chưa mở được chương', esc(S.error), btn('retry', 'Thử lại', '', 'is-main'))
    : S.loading ? '<p class="bk-dim" role="status">Đang tải chương…</p>'
      : S.tab === 1 ? models(m, c) : S.tab === 5 ? quick(m) : S.tab === 6 ? quizView(m, c)
        : !c ? planned(m) : S.tab === 2 ? theory(m, c) : S.tab === 3 ? glossary(m, c) : patterns(m, c);
  const nav = (x, act, label) => btn('open', label, x ? `data-id="${esc(x.id)}" title="${esc(x.titleVi || x.titleEn)}"` : 'disabled', act);
  return `<div class="bk book-studio-shell bk-reader" data-subject="${m.subject}">
    <header class="bk-top"><div class="bk-row bk-between"><button type="button" class="bk-link" data-bk="shelf">← Kệ sách</button>${langToggle()}</div>
      <h2><span class="bk-code">${esc(m.code)}</span> ${heading(m)}</h2>
      <div class="bk-row bk-chips">${m.yield?.priority === 'high' ? '<span class="bk-tag">🔥 Trọng tâm</span>' : ''}${m.yield?.typical ? `<span class="bk-tag">Thường ra ${esc(m.yield.typical)}</span>` : ''}${m.status === 'planned' ? '<span class="bk-tag is-warn">Chưa nạp nội dung</span>' : ''}
        ${m.labs.map((l) => btn('lab', `🔬 Mở Lab: ${esc(l.label)}`, `data-id="${esc(l.id)}"`)).join('')}${m.lessons.length ? btn('lesson', '🎬 Học Vi Mô', `data-id="${esc(m.lessons[0])}"`) : ''}${errs ? btn('errors', `📓 <b class="bk-num">${errs}</b> lỗi đã ghi`, 'title="Lọc Sổ lỗi theo chương này"', 'is-warn') : ''}${queue().length ? btn('queue-tsv', `🗂️ Thẻ đã gom (${queue().length}) .tsv`) : ''}</div>
      <div class="bk-tools">${c ? `<details class="bk-menu"><summary>⬇️ Xuất chương</summary><div class="bk-row">${btn('ch-md', 'Obsidian .md')}${btn('gloss-tsv', 'Anki .tsv (thuật ngữ)')}${btn('ch-print', '🖨️ In / Lưu PDF A4')}</div></details>` : ''}${helper()}</div></header>
    <div class="bk-tabs" role="tablist" aria-label="Phần của chương">${TABS.map((t, n) => `<button type="button" role="tab" id="bk-tab-${n + 1}" data-bk="tab" data-v="${n + 1}" aria-selected="${S.tab === n + 1}" aria-controls="bk-panel" tabindex="${S.tab === n + 1 ? 0 : -1}">${t}</button>`).join('')}</div>
    <div id="bk-panel" class="bk-panel" role="tabpanel" aria-labelledby="bk-tab-${S.tab}">${body}</div>
    <footer class="bk-foot">${nav(prev, '', '← Chương trước')}<span class="bk-dim bk-keys">Phím <kbd>1</kbd>–<kbd>6</kbd> đổi thẻ</span>${nav(next, '', 'Chương sau →')}</footer></div>`;
}

/** Bản in của một chương: mở hết từ khóa, không có câu hỏi */
export const chapterPrint = (c, cheats) => {
  const both = (x) => duo(x.vi, x.en, (t) => `<div class="bk-prose">${prose(t)}</div>`), art = (x, k = '') => `<article class="bk-card ${k}"><h3>${heading(x)}</h3>${both(x)}</article>`;
  return `<div class="bk-cheats">${c.mentalModels.map((x) => art(x)).join('')}${c.sections.map((x) => art(x)).join('')}${c.patternsAndTraps.patterns.map((x) => art(x)).join('')}${tables(c.patternsAndTraps)}${c.patternsAndTraps.traps.map((x) => art(x, 'is-trap')).join('')}
    ${c.glossary.length ? `<article class="bk-card"><h3>Thuật ngữ</h3>${c.glossary.map((g) => `<p><b>${line(g.termEn)}</b> ${line(g.termVi)}: ${line(g.definitionVi || g.definitionEn)}</p>`).join('')}</article>` : ''}${cheats.map((e) => card(e, '', true)).join('')}</div>`;
};
