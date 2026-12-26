// Hàm thuần: chữ có đánh dấu (Markdown rút gọn + $LaTeX$ + {{cloze:…}} + {{trap:…}}) -> HTML / Markdown / chữ trơn.
// Mọi chữ đều được escape, nên nội dung nhập từ file hoặc AI không chèn được HTML.

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

const MATH = /\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$/g;
const MARK = /\{\{(cloze|trap):([\s\S]+?)\}\}/g;
const A = '\uE010', B = '\uE011';

/** opts: { tex(src, display), cloze?(html, n) } — không có cloze thì tô nổi từ khóa */
export function rich(src, opts) {
  const hold = [], keep = (html) => `${A}${hold.push(html) - 1}${B}`;
  let n = 0;
  let s = String(src ?? '').replace(/\r\n/g, '\n').replace(/[\uE010\uE011]/g, '');
  s = s.replace(MATH, (_, d, i) => keep(opts.tex((d ?? i).trim(), d !== undefined)));
  s = esc(s);
  s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>').replace(/`([^`\n]+)`/g, '<code>$1</code>');
  s = s.replace(MARK, (_, kind, body) => (kind === 'trap'
    ? keep(`<span class="bk-trap-inline"><b>Bẫy IMAT</b> ${body}</span>`)
    : keep(opts.cloze ? opts.cloze(body, n++) : `<mark>${body}</mark>`)));
  const html = blocks(s);
  const restore = (t) => t.replace(new RegExp(`${A}(\\d+)${B}`, 'g'), (_, i) => restore(hold[+i]));
  return restore(html);
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const isRule = (line) => /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(line) && line.includes('-') && line.includes('|');

function blocks(s) {
  const lines = s.split('\n'), out = [];
  let para = [], list = null;
  const flushP = () => { if (para.length) out.push(`<p>${para.join('<br>')}</p>`); para = []; };
  const flushL = () => { if (list) out.push(`<${list.tag}>${list.items.map((x) => `<li>${x}</li>`).join('')}</${list.tag}>`); list = null; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('|') && lines[i + 1] && isRule(lines[i + 1])) {
      flushP(); flushL();
      const head = cells(line), rows = [];
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) rows.push(cells(lines[i]));
      i--;
      out.push(tableHtml(head, rows));
      continue;
    }
    const li = line.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/);
    if (li) {
      flushP();
      const tag = li[1] ? 'ul' : 'ol';
      if (!list || list.tag !== tag) { flushL(); list = { tag, items: [] }; }
      list.items.push(li[3]);
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { flushP(); flushL(); out.push(`<h4>${h[2]}</h4>`); continue; }
    if (!line.trim()) { flushP(); flushL(); continue; }
    if (list && /^\s{2,}\S/.test(line)) { list.items[list.items.length - 1] += `<br>${line.trim()}`; continue; }
    flushL();
    para.push(line.replace(/^&gt;\s?/, ''));
  }
  flushP(); flushL();
  return out.join('');
}

/** Ô đã là HTML an toàn. Bảng rộng cuộn ngang, không xếp thành thẻ dọc */
export const tableHtml = (head, rows) => `<div class="bk-scroll" tabindex="0" role="region" aria-label="Bảng, cuộn ngang được"><table><thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/** Một dòng, không khối */
export const inline = (src, opts) => rich(String(src ?? '').replace(/\n+/g, ' '), opts).replace(/^<p>|<\/p>$/g, '');

// Tách "}}" nằm trong công thức để không nhầm với dấu đóng của {{cloze:…}}
const guard = (s) => String(s ?? '').replace(MATH, (m) => m.replace(/\}(?=\})/g, '}\uE012'));
/** Markdown cho Obsidian: giữ $…$ và $$…$$ */
export const toMd = (src) => guard(src).replace(/\{\{trap:([\s\S]+?)\}\}/g, '\n> [!warning] Bẫy IMAT\n> $1\n').replace(/\{\{cloze:([\s\S]+?)\}\}/g, '==$1==').replace(/\uE012/g, '');

/** Một ô TSV cho Anki: \( \) là cú pháp MathJax của Anki */
export const toAnki = (src) => esc(guard(src).replace(/\{\{(?:cloze|trap):([\s\S]+?)\}\}/g, '$1').replace(/\uE012/g, '').replace(/\*\*/g, ''))
  .replace(/\$\$([\s\S]+?)\$\$/g, '\\[$1\\]').replace(/\$([^$\n]+?)\$/g, '\\($1\\)').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>').trim();

export const words = (s) => String(s ?? '').split(/\s+/).filter(Boolean).length;
