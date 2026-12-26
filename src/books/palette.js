// Tìm mọi thứ (Ctrl/Cmd + K): chương, thuật ngữ, cheatsheet, lab, bài học. Chỉ mục dựng khi mở, không lưu.
import { esc, fold } from './text.js';
import { SUBJECTS } from './schema.js';
import * as data from './data.js';
import { openLab, openLesson } from './links.js';
import { openDrawer, V } from './cheat.js';

const go = (id, tab, extra) => window.IMAT_BOOKS.open(id, tab, extra);
let index = null;
export const invalidate = () => { index = null; };
function build() {
  const out = [], add = (kind, title, sub, more, run) => title && out.push({ kind, title, sub, run, t: fold(title), h: fold(`${title} ${sub} ${more}`) });
  data.chapters().forEach((c) => {
    const at = `${SUBJECTS[c.subject].vi} · ${c.code}`;
    add('Chương', c.titleVi || c.titleEn, `${at}${c.titleVi ? ` · ${c.titleEn}` : ''}`, c.match.join(' '), () => go(c.id, c.status === 'planned' ? 1 : 2));
    c.terms.forEach(([en, vi]) => add('Thuật ngữ', en || vi, `${en ? vi : ''} · ${c.titleVi || c.titleEn}`, '', () => go(c.id, c.status === 'planned' ? 1 : 3, { glossQ: en || vi })));
  });
  data.cheats().forEach((e) => add('Tra nhanh', e.title, `${SUBJECTS[e.subject].vi} · ${e.group || ''}`, e.rows.flat().join(' '), () => { Object.assign(V.drawer, { filter: 'all', subject: '', q: e.title }); openDrawer(); }));
  (window.ANATOMY_DATA?.allModules || []).forEach((m) => add('Lab', m.title || m.name || m.label || m.id, SUBJECTS[m.subject || 'bio']?.vi || '', `${m.id} ${m.titleEn || ''} ${m.subtitle || ''}`, () => openLab(m.id)));
  (window.getAllMicroLessons?.() || []).forEach((l) => add('Bài học', l.title, `${l.code ? `${l.code} · ` : ''}${l.subject || ''}`, l.titleVi || '', () => openLesson(l.id)));
  return out;
}
let lastHits = [];
export const hitAt = (i) => lastHits[i];
export function find(q, max) {
  if (!index) { index = build(); if (!data.cheatsReady() || !data.manifest) { const r = rank(index, q, max); index = null; return r; } }
  return rank(index, q, max);
}
export const search = (q, max) => (lastHits = find(q, max));
function rank(list, q, max) {
  const f = fold(q).trim(), ws = f.split(/\s+/).filter(Boolean);
  if (!ws.length) return list.filter((x) => x.kind === 'Chương').slice(0, max);
  return list.filter((x) => ws.every((w) => x.h.includes(w))).map((x) => [x.t === f ? 0 : x.t.startsWith(f) ? 1 : ws.every((w) => x.t.includes(w)) ? 2 : 3, x]).sort((a, b) => a[0] - b[0]).slice(0, max).map(([, x]) => x);
}

let el = null, hits = [], at = 0, back = null;
export const isOpen = () => !!el;
export function open() {
  if (el) return;
  back = document.activeElement;
  el = document.createElement('div');
  el.className = 'bk bk-pal';
  el.innerHTML = `<div class="bk-pal-box" role="dialog" aria-modal="true" aria-label="Tìm mọi thứ"><div class="bk-pal-top"><input type="search" class="bk-input" role="combobox" aria-expanded="true" aria-controls="bk-pal-list" aria-autocomplete="list" placeholder="Tìm chương, thuật ngữ, công thức, lab, bài học…" aria-label="Từ khóa" autocomplete="off" spellcheck="false"><button type="button" class="bk-btn">Đóng</button></div><ul id="bk-pal-list" class="bk-list" role="listbox" aria-label="Kết quả"></ul></div>`;
  document.body.append(el);
  const input = el.querySelector('input');
  input.addEventListener('input', () => { at = 0; draw(); });
  el.addEventListener('click', (e) => { const li = e.target.closest('[data-hit]'); if (li) run(+li.dataset.hit); else if (e.target === el || e.target.closest('.bk-pal-top button')) close(); });
  at = 0; draw(); input.focus();
  Promise.all([data.loadManifest(), data.loadCheats()]).then(() => el && draw()).catch(() => {});
}
export function close(refocus = true) {
  el?.remove(); el = null;
  if (refocus && back?.isConnected) back.focus({ preventScroll: true });
}
function draw() {
  hits = find(el.querySelector('input').value, 40);
  el.querySelector('ul').innerHTML = hits.map((h, i) => `<li role="option" id="bk-hit-${i}" data-hit="${i}" aria-selected="${i === at}"><span class="bk-tag">${h.kind}</span><span class="bk-grow"><b>${esc(h.title)}</b><small>${esc(h.sub)}</small></span></li>`).join('') || '<li class="bk-dim">Không tìm thấy. Thử từ khóa ngắn hơn.</li>';
  el.querySelector('input').setAttribute('aria-activedescendant', hits.length ? `bk-hit-${at}` : '');
}
const run = (i) => { const h = hits[i]; if (!h) return; close(false); h.run(); };
/** Phím khi bảng tìm đang mở */
export function key(e) {
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!hits.length) return;
    at = (at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length;
    draw(); el.querySelector(`#bk-hit-${at}`).scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT') { e.preventDefault(); run(at); } else if (e.key === 'Tab') {
    e.preventDefault(); el.querySelector(e.target.tagName === 'INPUT' ? '.bk-pal-top button' : 'input').focus();
  }
}
