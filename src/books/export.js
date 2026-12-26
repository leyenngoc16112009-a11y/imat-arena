// Xuất Markdown (Obsidian), TSV 3 cột (Anki) và trang in A4.
import { toMd, toAnki, esc } from './text.js';
import { SUBJECTS, LETTERS } from './schema.js';
import { year, toast } from './ui.js';

const yaml = (s) => `"${String(s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`;
const front = (o) => ['---', ...Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(', ')}]` : yaml(v)}`), '---', ''].join('\n');
const cell = (s) => toMd(s).replace(/\|/g, '\\|').replace(/\n+/g, ' ');
// Trong bảng Markdown, dấu | của công thức phải là \vert để không cắt cột
const mathCell = (s) => cell(String(s).replace(/\$([^$]+)\$/g, (_, m) => `$${m.replace(/\|/g, '\\vert ')}$`));
const mdTable = (cols, rows) => [`| ${cols.map(mathCell).join(' | ')} |`, `|${cols.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(mathCell).join(' | ')} |`)].join('\n');
const pair = (vi, en) => [vi && toMd(vi), en && `*EN*\n\n${toMd(en)}`].filter(Boolean).join('\n\n');
const name = (x) => [x.titleVi, x.titleEn].filter(Boolean).join(' / ');

export const cheatMd = (e) => [`### ${e.title}`, mdTable(e.columns || ['Vế trái', 'Vế phải'], e.rows), e.meaning && toMd(e.meaning), e.units && `**Đơn vị / ngưỡng:** ${toMd(e.units)}`, e.tip && `> [!warning] Bẫy IMAT\n> ${toMd(e.tip)}`].filter(Boolean).join('\n\n');

export function chapterMd(meta, c, cheats) {
  const p = c?.patternsAndTraps || { patterns: [], traps: [], tables: [] }, out = [front({ title: name(meta), exam: `IMAT-${year()}`, subject: meta.subject, code: meta.code, tags: [`IMAT/${meta.subject}`, 'interactive-books'] }), `# ${meta.code} · ${name(meta)}`];
  const sec = (t, items) => items.length && out.push(`## ${t}`, ...items);
  sec('Mô hình tư duy', (c?.mentalModels || []).map((m) => `### ${name(m)}\n\n${pair(m.vi, m.en)}${m.chain?.length ? `\n\n${m.chain.map(toMd).join(' → ')}` : ''}`));
  sec('Lý thuyết', (c?.sections || []).map((s) => `### ${name(s)}\n\n${pair(s.vi, s.en)}${(s.examples || []).map((e) => `\n\n> [!example] ${name(e) || 'Ví dụ'}\n${`${toMd(e.promptVi || e.promptEn)}\n\n**Giải.** ${toMd(e.solutionVi || e.solutionEn)}`.split('\n').map((l) => `> ${l}`).join('\n')}`).join('')}`));
  if (c?.glossary?.length) out.push('## Thuật ngữ', mdTable(['Term', 'Thuật ngữ', 'Định nghĩa'], c.glossary.map((g) => [g.termEn, g.termVi, g.definitionVi || g.definitionEn])));
  sec('Cơ chế & Bẫy', [...p.patterns.map((x) => `### ${name(x)}\n\n${pair(x.vi, x.en)}`), ...p.tables.map((t) => `### ${name(t)}\n\n${mdTable(t.columns, t.rows)}`), ...p.traps.map((x) => `> [!warning] ${name(x)}\n${toMd(x.vi || x.en).split('\n').map((l) => `> ${l}`).join('\n')}`)]);
  sec('Tra nhanh', cheats.map(cheatMd));
  sec('Câu hỏi', (c?.quiz || []).map((q, i) => `**${i + 1}.** ${toMd(q.stemEn || q.stemVi)}\n\n${q.options.map((o, j) => `- ${LETTERS[j]}. ${toMd(o)}`).join('\n')}\n\n> [!success]- Đáp án\n> **${q.answer}.** ${toMd(q.explanationVi || q.explanationEn)}`));
  return `${out.join('\n\n')}\n`;
}
/** items: mục cheatsheet; notes: { title, vi, en } của mục lí thuyết / bẫy */
export const sheetMd = (title, items, notes, subject) => `${[front({ title, exam: `IMAT-${year()}`, subject: subject || 'all', tags: ['IMAT/cheatsheet'] }), `# ${title}`, ...notes.map((n) => `### ${name(n)}\n\n${pair(n.vi, n.en)}`), ...items.map(cheatMd)].join('\n\n')}\n`;

// ---- Anki: Front \t Back \t Tags, UTF-8, không dòng tiêu đề (dòng # là chỉ dẫn cho Anki)
const tag = (s) => String(s || '').trim().replace(/\s+/g, '_');
const tags = (subject, more) => tag(`IMAT::${SUBJECTS[subject]?.en.replace(/\W+/g, '_') || 'IMAT'}`) + (more ? ` ${more.split(/\s+/).map(tag).join(' ')}` : '');
export const glossCards = (c) => (c?.glossary || []).map((g) => ({ f: g.termEn || g.termVi, b: [g.termVi && `**${g.termVi}**`, g.definitionVi, g.definitionEn].filter(Boolean).join('\n'), t: tags(c.subject, g.ankiTag) }));
export const cheatCards = (items) => items.flatMap((e) => e.rows.map((r) => ({ f: `${e.title}: ${r[0]}${e.columns ? ` → ${e.columns.slice(1).join(', ')}?` : ' = ?'}`, b: (e.columns ? r.slice(1).map((x, i) => `${e.columns[i + 1]}: ${x}`) : r.slice(1)).join('\n') + (e.tip ? `\n⚠️ ${e.tip}` : ''), t: tags(e.subject, `cheatsheet ${e.chapterId}`) })));
export const noteCards = (notes) => notes.map((n) => ({ f: name(n), b: [n.vi, n.en].filter(Boolean).join('\n\n'), t: tags(n.subject, 'hay_quen') }));
export const quizCard = (q, ch) => ({ id: q.id, f: `${q.stemEn || q.stemVi}\n${q.options.map((o, i) => `${LETTERS[i]}. ${o}`).join('\n')}`, b: `**${LETTERS[q.answer]}. ${q.options[q.answer]}**\n${q.explanationVi || q.explanationEn}`, t: tags(ch.subject, `quiz ${ch.id}`) });
export const tsv = (cards) => `#separator:tab\n#html:true\n#tags column:3\n${cards.map((c) => [toAnki(c.f), toAnki(c.b), c.t].join('\t')).join('\n')}\n`;

export function download(text, file, type) {
  window.saveFileDownload(new Blob([type === 'tsv' ? `\uFEFF${text}` : text], { type: { tsv: 'text/tab-separated-values', md: 'text/markdown', json: 'application/json' }[type] + ';charset=utf-8' }), file);
}
export function downloadCards(cards, file) {
  if (!cards.length) { toast('Chưa có thẻ nào để xuất.', 'info'); return; }
  download(tsv(cards), file, 'tsv');
  toast(`📄 Đã xuất ${cards.length} thẻ Anki.`, 'success');
}

/** In từ một khối riêng ở cuối <body>; mọi thứ khác ẩn bằng CSS nên không đụng tới màn hình đang học */
export function printHtml(title, html) {
  document.getElementById('bk-print')?.remove();
  const el = document.createElement('div');
  el.id = 'bk-print'; el.className = 'bk';
  el.innerHTML = `<header><h1>${esc(title)}</h1><p>IMAT ${year()}</p></header>${html}`;
  document.body.append(el);
  document.body.classList.add('bk-printing');
  const done = () => { document.body.classList.remove('bk-printing'); el.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => window.print()));
}
