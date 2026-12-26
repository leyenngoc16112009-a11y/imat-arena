// Kiểm tra IMAT: câu của chương + câu khớp trong kho đề, che đáp án 5 giây, chấm +1,5 / −0,4 / 0.
import { esc } from './text.js';
import { S, meta, saveMeta, setProgress, addToQueue, queue } from './store.js';
import { answerIndex, LETTERS } from './schema.js';
import { bankQuestions, errorsOf, logWrong } from './links.js';
import { btn, duo, prose, line, empty, toast } from './ui.js';
import { quizCard } from './export.js';

const BLIND = 5;
const own = (c) => (c?.quiz || []).map((q) => ({ ...q, answer: answerIndex(q.answer) }));
const fromBank = (q) => ({ id: q.id, stemEn: q.question || '', stemVi: '', passage: q.passage || q.stem || '', options: q.options.map((o) => window.cleanOptionLabelText(o)), answer: q.correctIndex, explanationVi: q.explanation || '', explanationEn: '', distractorNotes: [], trapTag: '', sourceTag: q.source || 'Kho đề', source: q.source, topic: q.topic, plain: true });
const fromError = (e) => (e.questionData?.options?.length > 1 && e.questionData.question ? fromBank({ ...e.questionData, id: e.qId || e.questionId || e.id, topic: e.topic, source: e.source }) : null);

export function pools(ch, c) {
  const mine = own(c), byId = new Map(mine.map((q) => [q.id, q])), seen = new Set(byId.keys());
  const bank = bankQuestions(ch).filter((q) => !seen.has(q.id)).map(fromBank);
  const wrong = errorsOf(ch).map((e) => byId.get(e.qId || e.questionId) || fromError(e)).filter(Boolean);
  return { all: [...mine, ...bank], own: mine, bank, wrong };
}
export function startQuiz(ch, c, src = 'all') {
  const items = pools(ch, c)[src];
  S.quiz = { id: ch.id, src, items, i: 0, picked: {}, saved: {}, shownAt: 0, done: false };
  arm();
}
let timer = 0;
/** Bật lại đếm ngược 5 giây cho câu hiện tại */
function arm() {
  clearInterval(timer);
  const z = S.quiz;
  z.shownAt = meta.blind ? Date.now() + BLIND * 1000 : 0;
  if (!meta.blind) return;
  timer = setInterval(() => {
    const el = document.getElementById('bk-blind');
    if (!el || S.quiz !== z) { clearInterval(timer); if (S.quiz === z) z.shownAt = 0; return; }
    const left = Math.ceil((z.shownAt - Date.now()) / 1000);
    if (left > 0) el.textContent = left; else { clearInterval(timer); z.shownAt = 0; window.IMAT_BOOKS.paint(); }
  }, 200);
}
export const hidden = () => S.quiz?.shownAt > Date.now();
export const reveal = () => { clearInterval(timer); if (S.quiz) S.quiz.shownAt = 0; };

export function pick(i) {
  const z = S.quiz, q = z?.items[z.i];
  if (!q || z.done || hidden() || z.picked[z.i] !== undefined || i >= q.options.length) return false;
  z.picked[z.i] = i;
  const right = i === q.answer;
  window.playBeep?.(right ? 820 : 240, right ? 0.1 : 0.16);
  if (right) { state.xp += 10; window.updateHeaderStats?.(); }
  window.recordDailyProgress?.(1);
  return true;
}
export function step(d) {
  const z = S.quiz;
  if (!z || z.done) return;
  if (d > 0 && z.i === z.items.length - 1) return finish();
  z.i = Math.max(0, z.i + d);
  if (z.picked[z.i] === undefined) arm(); else reveal();
}
export function finish() {
  const z = S.quiz, r = tally(z);
  reveal();
  z.done = true;
  if (r.right + r.wrong) setProgress(z.id, { quiz: { ok: r.right, n: r.right + r.wrong, at: Date.now() } });
}
const tally = (z) => { let right = 0, wrong = 0; z.items.forEach((q, i) => { if (z.picked[i] === undefined) return; if (z.picked[i] === q.answer) right++; else wrong++; }); return { right, wrong, blank: z.items.length - right - wrong, score: right * 1.5 - wrong * 0.4 }; };
const num = (x) => x.toFixed(1).replace('-', '−').replace('.', ',');

export function saveWrong(ch, all) {
  const z = S.quiz, idx = all ? z.items.map((_, i) => i) : [z.i];
  const list = idx.filter((i) => z.picked[i] !== undefined && z.picked[i] !== z.items[i].answer && !z.saved[i]);
  list.forEach((i) => { logWrong(z.items[i], ch); z.saved[i] = true; });
  toast(list.length ? `📓 Đã lưu ${list.length} câu sai vào Sổ lỗi.` : 'Không có câu sai nào chưa lưu.', list.length ? 'success' : 'info');
}
export function queueAnki(ch) {
  const n = addToQueue([quizCard(S.quiz.items[S.quiz.i], ch)]);
  if (n >= 0) toast(n ? '🗂️ Đã thêm vào danh sách thẻ Anki.' : 'Câu này đã có trong danh sách thẻ.', n ? 'success' : 'info');
}

export function quizView(ch, c) {
  if (!S.quiz || S.quiz.id !== ch.id) startQuiz(ch, c);
  const z = S.quiz, p = pools(ch, c), r = tally(z), q = z.items[z.i], cards = queue().length;
  const tools = `<div class="bk-row bk-between"><div class="bk-row">${[['all', 'Tất cả', p.all.length], ['own', 'Của chương', p.own.length], ['bank', 'Kho đề', p.bank.length], ['wrong', 'Câu từng sai', p.wrong.length]].map(([k, t, n]) => `<button type="button" class="bk-pill" data-bk="quiz-src" data-v="${k}" aria-pressed="${z.src === k}">${t} <b class="bk-num">${n}</b></button>`).join('')}</div>
    <div class="bk-row"><label class="bk-check"><input type="checkbox" data-bk-change="blind" ${meta.blind ? 'checked' : ''}> Che đáp án 5 giây</label><label class="bk-check"><input type="checkbox" data-bk-change="scoring" ${meta.scoring ? 'checked' : ''}> Chấm <span class="bk-num">+1,5 / −0,4 / 0</span></label>${cards ? btn('queue-tsv', `⬇️ Thẻ đã gom (${cards}) .tsv`) : ''}</div></div>`;
  if (!z.items.length) {
    return tools + empty(z.src === 'wrong' ? 'Chưa có câu sai nào của chương này' : 'Kho đề chưa có câu khớp chương này', z.src === 'wrong' ? 'Làm vài câu rồi lưu câu sai vào Sổ lỗi, chúng sẽ hiện ở đây.' : 'Nạp thêm câu ở Ngân hàng đề, ứng dụng sẽ tự lọc câu khớp chương.', btn('go', 'Mở Ngân hàng đề', 'data-v="bank"'));
  }
  if (z.done) {
    return `${tools}<section class="bk-card bk-result"><h3>Kết quả</h3>${meta.scoring ? `<p class="bk-score"><b class="bk-num">${num(r.score)}</b> / <span class="bk-num">${num(z.items.length * 1.5)}</span> điểm</p>` : ''}
      <p>Đúng <b class="bk-num">${r.right}</b>, sai <b class="bk-num">${r.wrong}</b>, bỏ trống <b class="bk-num">${r.blank}</b>.</p>
      <div class="bk-row">${btn('quiz-src', 'Làm lại', `data-v="${z.src}"`, 'is-main')}${r.wrong ? btn('quiz-save-all', '📓 Lưu câu sai vào Sổ lỗi') : ''}</div></section>${feynman(c)}`;
  }
  const mine = z.picked[z.i], shown = mine !== undefined, blind = !shown && hidden();
  const stem = (t) => (q.plain ? `<div class="bk-prose">${window.formatImatQuestionText(t)}</div>` : `<div class="bk-prose">${prose(t)}</div>`);
  return `${tools}<section class="bk-card">
    <div class="bk-row bk-between"><span class="bk-num">Câu ${z.i + 1}/${z.items.length}</span><span class="bk-dim">${[{ easy: 'Dễ', medium: 'Vừa', hard: 'Khó' }[q.difficulty], esc(q.sourceTag), meta.scoring && `Điểm <span class="bk-num">${num(r.score)}</span>`].filter(Boolean).join(' · ')}</span></div>
    ${q.passage ? `<div class="bk-passage">${stem(q.passage)}</div>` : ''}${duo(q.stemVi, q.stemEn, stem)}
    ${blind ? `<div class="bk-blind"><p>Tự trả lời trước khi xem lựa chọn. Còn <b class="bk-num" id="bk-blind">${Math.ceil((z.shownAt - Date.now()) / 1000)}</b> giây.</p>${btn('quiz-reveal', 'Hiện ngay')}</div>`
    : `<ol class="bk-options">${q.options.map((o, i) => {
      const cls = !shown ? '' : i === q.answer ? 'is-right' : i === mine ? 'is-wrong' : 'is-muted', note = shown && q.distractorNotes[i];
      return `<li><button type="button" class="${cls}" data-bk="pick" data-v="${i}" ${shown ? 'disabled' : ''}><b class="bk-num">${LETTERS[i]}</b><span>${line(o)}${shown && i === q.answer ? ' <em>✓ Đúng</em>' : shown && i === mine ? ' <em>✗ Bạn chọn</em>' : ''}</span></button>${note && i !== q.answer ? `<p class="bk-note">${line(note)}</p>` : ''}</li>`;
    }).join('')}</ol>`}
    ${shown ? `<div class="bk-explain"><b>Giải thích</b>${duo(q.explanationVi, q.explanationEn, (t) => `<div class="bk-prose">${q.plain ? window.renderScientificText(t, { preserveNewlines: true }) : prose(t)}</div>`)}</div>
      <div class="bk-row">${mine !== q.answer ? btn('quiz-save', z.saved[z.i] ? '✓ Đã vào Sổ lỗi' : '📓 Lưu câu sai vào Sổ lỗi', z.saved[z.i] ? 'disabled' : '') : ''}${btn('quiz-anki', '🗂️ Thêm vào Anki .tsv')}</div>` : ''}
    <div class="bk-row bk-between bk-quiznav">${btn('quiz-step', '← Câu trước', `data-v="-1" ${z.i ? '' : 'disabled'}`)}<div class="bk-row">${btn('quiz-finish', 'Nộp bài')}${btn('quiz-step', shown ? (z.i === z.items.length - 1 ? 'Xem kết quả' : 'Câu tiếp →') : 'Bỏ qua →', 'data-v="1"', shown ? 'is-main' : '')}</div></div>
    <p class="bk-dim bk-keys">Phím <kbd>A</kbd>–<kbd>E</kbd> chọn, <kbd>Enter</kbd> sang câu.</p></section>${feynman(c)}`;
}
export const feynman = (c) => (c?.feynman ? `<section class="bk-card bk-feynman"><h3>Feynman Check (30 giây)</h3>${duo(c.feynman.questionVi, c.feynman.questionEn, (t) => `<p>${line(t)}</p>`)}<button type="button" class="bk-btn" data-bk="feynman" aria-expanded="${S.feynman}">${S.feynman ? 'Ẩn câu trả lời mẫu' : 'Tôi đã nói xong, hiện câu mẫu'}</button>${S.feynman ? duo(c.feynman.answerVi, c.feynman.answerEn, (t) => `<p class="bk-answer">${line(t)}</p>`) : ''}</section>` : '');
export function setQuizOption(key, on) { meta[key] = on; saveMeta(false); if (key === 'blind' && S.quiz && !S.quiz.done && S.quiz.picked[S.quiz.i] === undefined) { if (on) arm(); else reveal(); } }
