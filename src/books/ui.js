// Mảnh giao diện dùng chung cho mọi màn hình của thư viện sách.
import { rich, inline, esc } from './text.js';
import { meta, pins, weak, S } from './store.js';

const texMem = new Map();
/** Nhớ kết quả KaTeX để vẽ lại nhanh; KaTeX chưa tải xong thì không nhớ */
export function tex(t, d) {
  const key = `${d ? 1 : 0}${t}`;
  if (texMem.has(key)) return texMem.get(key);
  const html = window.renderKaTeXSafe(t, d);
  if (window.katex) texMem.set(key, html);
  return html;
}
export const line = (s) => inline(s, { tex });
/** Chữ có ô che; key phân biệt ô của từng mục */
export const prose = (s, key) => rich(s, { tex, cloze: key && S.cloze ? (html, n) => {
  const id = `${key}~${n}`, on = S.revealAll || S.open.has(id);
  return `<button type="button" class="bk-cloze${on ? ' is-open' : ''}" data-bk="cloze" data-id="${esc(id)}" aria-expanded="${on}"${on ? '' : ' aria-label="Từ khóa đang che, nhấn để mở"'}>${on ? html : '<span aria-hidden="true">?</span>'}</button>`;
} : undefined });

/** Chọn ngôn ngữ đang bật; thiếu một bên thì lấy bên còn lại */
export function duo(vi, en, render) {
  const l = meta.lang, a = vi || en, b = en || vi;
  if (l === 'vi') return render(a, vi ? 'vi' : 'en');
  if (l === 'en') return render(b, en ? 'en' : 'vi');
  return vi && en ? `<div class="bk-duo"><div lang="vi">${render(vi, 'vi')}</div><div lang="en">${render(en, 'en')}</div></div>` : render(a, vi ? 'vi' : 'en');
}
export const heading = (x) => (meta.lang === 'en' ? esc(x.titleEn || x.titleVi) : meta.lang === 'vi' ? esc(x.titleVi || x.titleEn) : `${esc(x.titleVi || x.titleEn)}${x.titleVi && x.titleEn ? ` <span class="bk-en" lang="en">${esc(x.titleEn)}</span>` : ''}`);

export const btn = (act, label, attrs = '', cls = '') => `<button type="button" class="bk-btn ${cls}" data-bk="${act}" ${attrs}>${label}</button>`;
export const langToggle = () => `<div class="bk-seg" role="group" aria-label="Ngôn ngữ">${[['vi', 'VI'], ['en', 'EN'], ['both', 'Song ngữ']].map(([k, t]) => `<button type="button" data-bk="lang" data-v="${k}" aria-pressed="${meta.lang === k}">${t}</button>`).join('')}</div>`;

export function marks(id, label) {
  const p = pins().has(id), w = weak().has(id), i = esc(id), t = esc(label);
  return `<span class="bk-marks"><button type="button" data-bk="pin" data-id="${i}" aria-pressed="${p}" aria-label="Ghim: ${t}" title="${p ? 'Bỏ ghim' : 'Ghim'}">⭐</button><button type="button" data-bk="weak" data-id="${i}" aria-pressed="${w}" aria-label="Hay quên: ${t}" title="${w ? 'Bỏ khỏi Hay quên' : 'Đánh dấu Hay quên'}">⚠️</button></span>`;
}
export const bar = (pct, label) => `<span class="bk-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span>`;
export const empty = (title, body, actions = '') => `<div class="bk-empty"><b>${title}</b><p>${body}</p>${actions ? `<div class="bk-row">${actions}</div>` : ''}</div>`;
export const toast = (m, t) => window.showToast?.(m, t);
export const year = () => window.IMAT_CONFIG.EXAM_YEAR;
