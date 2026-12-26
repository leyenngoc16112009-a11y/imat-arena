// Khuôn dữ liệu của một chương. Dùng cho gói nhập từ file và kết quả AI: ép kiểu, bỏ phần hỏng.
export const SUBJECTS = {
  bio: { vi: 'Sinh học', en: 'Biology', log: 'Biology', icon: '🧬' },
  chem: { vi: 'Hóa học', en: 'Chemistry', log: 'Chemistry', icon: '⚗️' },
  phys: { vi: 'Vật lí', en: 'Physics', log: 'Physics', icon: '⚡' },
  math: { vi: 'Toán học', en: 'Mathematics', log: 'Math', icon: '📐' },
  logic: { vi: 'Logic & Đọc hiểu', en: 'Logic & Reading', log: 'Logical Reasoning', icon: '🧠' }
};
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

const str = (v) => (v === null || v === undefined || typeof v === 'object' ? '' : String(v)).trim();
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
export const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'x';
/** Nhận 'C', 'c)', 2 (chỉ số từ 0) -> chỉ số; không hợp lệ -> -1 */
export function answerIndex(a) {
  if (Number.isInteger(a)) return a >= 0 && a < 5 ? a : -1;
  return LETTERS.indexOf(str(a).charAt(0).toUpperCase());
}
const both = (x, id) => ({ id, titleVi: str(x.titleVi) || str(x.title), titleEn: str(x.titleEn), vi: str(x.vi), en: str(x.en) });
const table = (t) => {
  const columns = (Array.isArray(t.columns) ? t.columns : []).map(str), rows = (Array.isArray(t.rows) ? t.rows : []).filter(Array.isArray).map((r) => r.map(str));
  return { titleVi: str(t.titleVi) || str(t.title), titleEn: str(t.titleEn), columns, rows };
};

export function normQuiz(q, id) {
  const options = (Array.isArray(q?.options) ? q.options : []).map((o) => str(o).replace(/^\(?[A-Ea-e][).:]\s+/, '')), a = answerIndex(q?.answer);
  if (options.length !== 5 || options.some((o) => !o) || a < 0 || !(str(q.stemEn) || str(q.stemVi))) return null;
  const notes = Array.isArray(q.distractorNotes) ? q.distractorNotes : [];
  return { id, difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium', stemEn: str(q.stemEn), stemVi: str(q.stemVi), options, answer: LETTERS[a],
    explanationVi: str(q.explanationVi), explanationEn: str(q.explanationEn), distractorNotes: options.map((_, i) => str(notes[i])), trapTag: str(q.trapTag), sourceTag: str(q.sourceTag) };
}

/** Một mục cheatsheet: rows[i][0] là vế trái, các ô còn lại là vế phải (bị che khi ôn chủ động) */
export function normCheat(c, id, subject, chapterId) {
  const rows = (Array.isArray(c?.rows) ? c.rows : []).filter((r) => Array.isArray(r) && r.length > 1).map((r) => r.map(str));
  if (!rows.length) return null;
  const columns = Array.isArray(c.columns) ? c.columns.map(str) : undefined;
  return { id, subject, chapterId, group: str(c.group), title: str(c.title) || str(c.titleVi) || 'Tra nhanh', columns, rows, meaning: str(c.meaning), units: str(c.units), tip: str(c.tip) };
}

export function normChapter(raw, { id, subject, index = 0 }) {
  const c = raw && typeof raw === 'object' ? raw : {}, p = c.patternsAndTraps && typeof c.patternsAndTraps === 'object' ? c.patternsAndTraps : {};
  const f = c.feynman && typeof c.feynman === 'object' ? c.feynman : null;
  return {
    schema: 1, id, subject, code: str(c.code) || `Ch.${index + 1}`, titleVi: str(c.titleVi) || str(c.title) || (str(c.titleEn) ? '' : `Chương ${index + 1}`), titleEn: str(c.titleEn),
    links: { labId: str(c.links?.labId) || null, videoLessonId: str(c.links?.videoLessonId) || null },
    mentalModels: list(c.mentalModels).map((m, i) => ({ ...both(m, `m${i + 1}`), chain: (Array.isArray(m.chain) ? m.chain : []).map(str).filter(Boolean) })),
    sections: list(c.sections).map((s, i) => ({ ...both(s, `s${i + 1}`), examples: list(s.examples).map((e) => Object.fromEntries(['titleVi', 'titleEn', 'promptVi', 'promptEn', 'solutionVi', 'solutionEn'].map((k) => [k, str(e[k])]))) })),
    glossary: list(c.glossary).map((g) => ({ termEn: str(g.termEn) || str(g.term), termVi: str(g.termVi), definitionVi: str(g.definitionVi), definitionEn: str(g.definitionEn), chapterRef: str(g.chapterRef), ankiTag: str(g.ankiTag) || `IMAT::${subject}::${id}` })).filter((g) => g.termEn || g.termVi),
    patternsAndTraps: { patterns: list(p.patterns).map((x, i) => both(x, `p${i + 1}`)), traps: list(p.traps).map((x, i) => both(x, `t${i + 1}`)), tables: list(p.tables).map(table).filter((t) => t.columns.length && t.rows.length) },
    cheatsheet: list(c.cheatsheet).map((x, i) => normCheat(x, `${id}--c${i + 1}`, subject, id)).filter(Boolean),
    feynman: f && (str(f.questionVi) || str(f.questionEn)) ? { questionVi: str(f.questionVi), questionEn: str(f.questionEn), answerVi: str(f.answerVi), answerEn: str(f.answerEn) } : null,
    quiz: list(c.quiz).map((q, i) => normQuiz(q, `${id}-q${i + 1}`)).filter(Boolean)
  };
}
