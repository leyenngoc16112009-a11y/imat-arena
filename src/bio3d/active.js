// Ôn chủ động dùng chung cho mọi mô hình 3D: Ẩn nhãn / Tự đoán, Feynman 30 giây, xuất Anki .tsv (Front, Back, Tags).
import { seeded } from './engine-lite.js';

export const LANGS = [['both', 'Song ngữ', 'Bilingual'], ['vi', 'Tiếng Việt', 'Vietnamese'], ['en', 'English', 'English']];
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 2147483646 + 1;
// Tên bộ phận theo ngôn ngữ đã chọn
export const label = (p, lang) => (lang === 'vi' ? p.vi : lang === 'en' ? p.en : `${p.en} · ${p.vi}`);
// Bốn đáp án, cố định theo bộ phận để vòng tự đoán lặp lại được
export function choices(study, view, part) {
  const rnd = seeded(hash(part)), pool = view.parts.filter((p) => p !== part && study.parts[p]).sort(() => rnd() - 0.5).slice(0, 3), all = [...pool, part];
  return all.sort(() => rnd() - 0.5);
}
const cell = (s) => String(s ?? '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
export function ankiRows(study) {
  const code = study.code.replace(/[ .·]+/g, '_').replace(/^_|_$/g, ''), tag = (...t) => ['IMAT', code, '3D', study.id, ...t].join(' '), seen = new Set(), rows = [];
  for (const v of study.views) for (const id of v.parts) {
    if (seen.has(id)) continue; seen.add(id); const p = study.parts[id]; if (!p) continue;
    rows.push([`[${study.code}] ${p.en} (${p.vi}): chức năng và đặc điểm?<br><i>Function and key facts?</i>`, `${p.role}${p.roleEn ? `<br><i>${p.roleEn}</i>` : ''}<br><b>${p.metrics}</b>${p.lesion ? `<br><b>Tổn thương / Lesion:</b> ${[].concat(p.lesion).join(' | ')}` : ''}<br><b>⚠️ Bẫy IMAT:</b> ${p.trap}${p.trapEn ? `<br><i>${p.trapEn}</i>` : ''}`, tag(v.id)]);
    if (p.lesion) rows.push([`[${study.code}] Tổn thương gây: ${[].concat(p.lesion)[0]}<br><i>Which structure?</i>`, `${p.vi} (${p.en})`, tag(v.id, 'lesion')]);
  }
  for (const [vid, f] of Object.entries(study.feynman || {})) rows.push([`[${study.code}] Feynman: ${f.q[0]}<br><i>${f.q[1]}</i>`, `${f.a[0]}<br><i>${f.a[1]}</i>`, tag(vid, 'feynman')]);
  for (const r of study.anki || []) rows.push(r);
  return rows;
}
export const ankiTsv = (study) => `#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n#tags column:3\n${ankiRows(study).map((r) => r.map(cell).join('\t')).join('\n')}\n`;
// Tải trực tiếp trong trình duyệt, không cần máy chủ hay Python
export function save(name, text) {
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/tab-separated-values;charset=utf-8' })), a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
