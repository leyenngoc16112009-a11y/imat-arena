// Nối chương với lab, bài học vi mô, kho đề và sổ lỗi có sẵn của ứng dụng.
import { fold } from './text.js';
import { SUBJECTS, answerIndex } from './schema.js';
import { toast } from './ui.js';

export function openLab(id) {
  const mod = window.ANATOMY_DATA?.allModules?.find((m) => m.id === id);
  if (!mod) { toast('Chưa tải được phòng mô phỏng này. Hãy tải lại trang.', 'error'); return; }
  window.IMAT_SCIENCE_LAB.setSubject(mod.subject || 'bio');
  window.switchTab('anatomy');
  window.IMAT_ANATOMY_SIM.selectSystem(id);
}
export function openLesson(id) {
  if (!window.getAllMicroLessons?.().some((l) => l.id === id)) { toast('Chưa có bài học vi mô cho chương này.', 'info'); return; }
  state.hocSubjectFilter = 'All';
  window.selectMicroLesson(id);
  window.switchTab('hoc');
}

const subjectOf = (label) => { const t = fold(label); return /general|gk/.test(t) ? 'logic' : window.imatSubject(label); };
const wordRe = new Map();
const hits = (hay, kws) => kws.some((k) => {
  if (!k) return false;
  if (!wordRe.has(k)) wordRe.set(k, new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  return wordRe.get(k).test(hay);
});
const about = (q, ch) => subjectOf(q.subject) === ch.subject && hits(fold(`${q.topic || ''} ${q.passage || ''} ${q.question || ''}`), ch.match || []);

/** Câu trong kho đề (dựng sẵn + riêng) khớp chương, dạng trắc nghiệm không cần hình */
export function bankQuestions(ch, max = 30) {
  if (!ch.match?.length) return [];
  return window.getAllQuestions().filter((q) => Array.isArray(q.options) && q.options.length > 1 && !q.figPages?.length && answerIndex(q.correctIndex) >= 0 && about(q, ch)).slice(0, max);
}
/** Lỗi đã ghi: đúng câu của chương, hoặc cùng môn và trúng từ khóa của chương */
export const errorsOf = (ch) => (state.errors || []).filter((e) => String(e.qId || e.questionId || '').startsWith(`${ch.id}-q`)
  || (ch.match?.length && about({ subject: e.subject, topic: `${e.topic} ${e.lessonName || ''}`, question: e.questionData?.question, passage: e.questionData?.passage }, ch)));

export function showErrors(ch) {
  state.errorLogFilter = { ids: errorsOf(ch).map((e) => e.id), label: `${ch.code} · ${ch.titleVi || ch.titleEn}`, chapterId: ch.id };
  state.trackerSubTab = 'errorlog';
  window.switchTab('errorlog');
}
export function logWrong(q, ch) {
  window.logErrorEntry({ id: q.id, question: q.stemEn || q.stemVi, passage: q.passage || '', options: q.options, correctIndex: q.answer, explanation: q.explanationVi || q.explanationEn, subject: SUBJECTS[ch.subject].log, topic: q.topic || ch.titleEn || ch.titleVi,
    source: q.source || `Interactive Books ${ch.code}`, lessonId: ch.lessons?.[0] || '', lessonName: q.topic ? '' : `${ch.code} · ${ch.titleVi || ch.titleEn}` }, 'Concept Gap', 'Low');
}
