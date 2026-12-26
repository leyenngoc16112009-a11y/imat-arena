// Tra nhanh: MỘT bộ dữ liệu (public/books/cheatsheet.json) cho ba nơi: thẻ Tra nhanh, ngăn kéo 📐 và tab Công thức.
import { fold, esc } from './text.js';
import { SUBJECTS } from './schema.js';
import { pins, weak } from './store.js';
import * as data from './data.js';
import { btn, line, prose, marks, empty, duo, heading } from './ui.js';
import { UNITS, convert, pretty } from './convert.js';
import { sheetMd, cheatCards, noteCards, download, downloadCards, printHtml } from './export.js';

const view = () => ({ filter: 'all', subject: '', q: '', recall: false, shown: new Set() });
export const V = { hub: view(), drawer: view(), chapter: view() };
let err = '', noteMem = new Map(), noteJob = '';
const main = () => document.getElementById('app-main');
const $ = (id) => document.getElementById(id);
export const drawerOpen = () => !$('imat-formula-drawer')?.classList.contains('hidden');

const hay = new WeakMap();
const text = (e) => { if (!hay.has(e)) hay.set(e, fold(`${e.title} ${e.group} ${SUBJECTS[e.subject].en} ${SUBJECTS[e.subject].vi} ${e.rows.flat().join(' ')} ${e.meaning || ''} ${e.units || ''} ${e.tip || ''}`)); return hay.get(e); };
export const match = (e, q) => fold(q).split(/\s+/).filter(Boolean).every((w) => text(e).includes(w));
export function select(v) {
  const set = v.filter === 'pin' ? pins() : v.filter === 'weak' ? weak() : null;
  return data.cheats().filter((e) => (!v.chapterId || e.chapterId === v.chapterId) && (!set || set.has(e.id)) && (!v.subject || e.subject === v.subject) && (!v.q || match(e, v.q)));
}

/** Mục lí thuyết, khuôn giải, bẫy đã ghim / hay quên: id là "<chương>#<mục>" */
const noteIds = (v) => (v.filter === 'pin' ? [...pins()] : v.filter === 'weak' ? [...weak()] : []).filter((id) => id.includes('#'));
const notesOf = (v) => noteIds(v).map((id) => noteMem.get(id)).filter((n) => n && (!v.subject || n.subject === v.subject) && (!v.q || fold(`${n.titleVi} ${n.titleEn} ${n.vi} ${n.en}`).includes(fold(v.q))));
async function loadNotes(v, done) {
  const need = noteIds(v).filter((id) => !noteMem.has(id)), key = need.join();
  if (!need.length || noteJob === key) return;
  noteJob = key;
  await Promise.all([...new Set(need.map((id) => id.split('#')[0]))].map(async (cid) => {
    const m = data.chapterMeta(cid), c = m && await data.loadChapter(m).catch(() => null);
    need.filter((id) => id.startsWith(`${cid}#`)).forEach((id) => {
      const key2 = id.split('#')[1], x = c && [...c.sections, ...c.patternsAndTraps.patterns, ...c.patternsAndTraps.traps].find((i) => i.id === key2);
      noteMem.set(id, x ? { ...x, id, subject: m.subject, code: m.code, chapterId: cid, trap: c.patternsAndTraps.traps.includes(x) } : null);
    });
  }));
  noteJob = '';
  done();
}
// Chương chưa tải được (ngoại tuyến) thì lần mở sau thử lại
const retryNotes = () => noteMem.forEach((n, id) => { if (!n) noteMem.delete(id); });

export function card(e, surface, full) {
  const v = V[surface] || {}, n = e.rows[0].length;
  const rows = e.rows.map((r, i) => {
    const id = `${e.id}~${i}`, hide = !full && v.recall && !v.shown.has(id);
    const right = hide ? `<td colspan="${n - 1}"><button type="button" class="bk-mask" data-bk="row" data-s="${surface}" data-id="${esc(id)}" aria-label="Hiện vế phải của dòng ${i + 1}">Nhớ lại rồi bấm</button></td>`
      : r.slice(1).map((c, j) => `<td>${line(c)}${!full && v.recall && j === n - 2 ? ` <button type="button" class="bk-rehide" data-bk="row" data-s="${surface}" data-id="${esc(id)}" aria-label="Che lại dòng ${i + 1}">che</button>` : ''}</td>`).join('');
    return `<tr><th scope="row">${line(r[0])}</th>${right}</tr>`;
  }).join('');
  return `<article class="bk-card bk-cheat" data-subject="${e.subject}" data-cheat="${esc(e.id)}"><header><div><span class="bk-tag">${SUBJECTS[e.subject].icon} ${esc(e.group || SUBJECTS[e.subject].vi)}</span><h3>${esc(e.title)}</h3></div>${full ? '' : marks(e.id, e.title)}</header>
    <div class="bk-scroll" tabindex="0" role="region" aria-label="${esc(e.title)}"><table>${e.columns ? `<thead><tr>${e.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows}</tbody></table></div>
    ${e.meaning ? `<p>${line(e.meaning)}</p>` : ''}${e.units ? `<p class="bk-dim"><b>Đơn vị / ngưỡng:</b> ${line(e.units)}</p>` : ''}${e.tip ? `<p class="bk-trap"><b>⚠️ Bẫy IMAT:</b> ${line(e.tip)}</p>` : ''}</article>`;
}
const noteCard = (n, full) => `<article class="bk-card bk-cheat${n.trap ? ' is-trap' : ''}" data-subject="${n.subject}"><header><div><span class="bk-tag">${esc(n.code)} · ${n.trap ? 'Bẫy đề thi' : 'Lý thuyết'}</span><h3>${heading(n)}</h3></div>${full ? '' : marks(n.id, n.titleVi || n.titleEn)}</header>${duo(n.vi, n.en, (t) => `<div class="bk-prose">${prose(t)}</div>`)}${full ? '' : `<div class="bk-row">${btn('open', 'Mở chương', `data-id="${esc(n.chapterId)}" data-tab="${n.trap ? 4 : 2}"`)}</div>`}</article>`;

export const recallBar = (s) => `<div class="bk-row"><button type="button" class="bk-btn" data-bk="recall" data-s="${s}" aria-pressed="${V[s].recall}">🙈 Che vế phải</button>${V[s].recall ? btn('rows', 'Hiện tất cả', `data-s="${s}" data-v="1"`) + btn('rows', 'Che lại', `data-s="${s}" data-v=""`) : ''}</div>`;
export const exportBar = (s) => `<div class="bk-row">${btn('x-md', '⬇️ Obsidian .md', `data-s="${s}"`)}${btn('x-tsv', '⬇️ Anki .tsv', `data-s="${s}"`)}${btn('x-print', '🖨️ In / Lưu PDF A4', `data-s="${s}"`)}</div>`;

function body(v, s) {
  if (err) return empty('Chưa tải được cheatsheet', esc(err), btn('cheat-retry', 'Thử lại', '', 'is-main'));
  if (!data.cheatsReady()) return '<p class="bk-dim" role="status">Đang tải cheatsheet…</p>';
  const items = select(v), notes = notesOf(v), waiting = noteIds(v).some((id) => !noteMem.has(id));
  if (!items.length && !notes.length) {
    if (waiting) return '<p class="bk-dim" role="status">Đang tải các mục đã đánh dấu…</p>';
    if (v.q) return empty('Không tìm thấy mục phù hợp', 'Thử từ khóa ngắn hơn như pH, Ohm, Bayes, hoặc bỏ bộ lọc môn.');
    return v.filter === 'weak' ? empty('Chưa có mục Hay quên', 'Bấm ⚠️ trên công thức, mục lý thuyết hoặc bẫy đề thi. Chúng sẽ gom thành một tờ ôn cấp tốc ở đây.') : empty('Chưa ghim mục nào', 'Bấm ⭐ trên các mục hay dùng để gom vào đây.');
  }
  return `<div class="bk-cheats">${notes.map((n) => noteCard(n)).join('')}${items.map((e) => card(e, s)).join('')}</div>`;
}

const pill = (s, k, val, label, on, n) => `<button type="button" class="bk-pill" data-bk="${k}" data-s="${s}" data-v="${val}" ${SUBJECTS[val] ? `data-subject="${val}"` : ''} aria-pressed="${on}">${label}${n === undefined ? '' : ` <b class="bk-num">${n}</b>`}</button>`;
const subjectPills = (s, v) => Object.entries(SUBJECTS).map(([k, x]) => pill(s, 'cheat-subject', k, `${x.icon} ${x.vi}`, v.subject === k)).join('');

export function renderHub(container) {
  const v = V.hub, all = data.cheats(), wasOpen = container.querySelector('.bk-hub .bk-helper')?.open;
  if (!wasOpen && !container.querySelector('.bk-hub')) retryNotes();
  container.innerHTML = `<div class="bk bk-hub"><section class="bk-card bk-head"><div class="bk-row bk-between"><div><h2>${v.filter === 'weak' ? 'Tờ ôn cấp tốc (Hay quên)' : 'Cheat Sheet Hub'}</h2><p class="bk-dim">Công thức, hằng số, bảng quyết định và bẫy của 5 môn.</p></div>${btn('palette', '🔎 Tìm mọi thứ <kbd>Ctrl K</kbd>')}</div>
    <div class="bk-row" role="group" aria-label="Bộ lọc">${pill('hub', 'cheat-filter', 'all', 'Tất cả', v.filter === 'all', all.length)}${pill('hub', 'cheat-filter', 'subject', 'Theo môn', v.filter === 'subject')}${pill('hub', 'cheat-filter', 'pin', 'Đã ghim ⭐', v.filter === 'pin', pins().size)}${pill('hub', 'cheat-filter', 'weak', 'Hay quên ⚠️', v.filter === 'weak', weak().size)}</div>
    ${v.filter === 'subject' ? `<div class="bk-row" role="group" aria-label="Môn">${subjectPills('hub', v)}</div>` : ''}
    <input type="search" id="bk-hub-q" class="bk-input" data-bk-input="cheat-q" data-s="hub" value="${esc(v.q)}" placeholder="Tìm công thức, hằng số, từ khóa…" aria-label="Tìm trong cheatsheet" autocomplete="off">
    <div class="bk-row bk-between">${recallBar('hub')}${exportBar('hub')}</div>${helper(wasOpen)}</section><div id="bk-hub-list">${body(v, 'hub')}</div></div>`;
  loadNotes(v, () => state.activeTab === 'formulas' && paintList('hub'));
}
export function renderDrawer() {
  const v = V.drawer, tabs = $('formula-drawer-tabs');
  if (!tabs) return;
  tabs.classList.add('bk', 'bk-row'); $('formula-drawer-body').classList.add('bk');
  tabs.innerHTML = `${pill('drawer', 'cheat-filter', 'all', 'Tất cả', v.filter === 'all' && !v.subject)}${subjectPills('drawer', v)}${pill('drawer', 'cheat-filter', 'pin', '⭐', v.filter === 'pin')}${pill('drawer', 'cheat-filter', 'weak', '⚠️', v.filter === 'weak')}`;
  const tools = $('formula-drawer-tools');
  const wasOpen = tools.querySelector('details')?.open;
  tools.classList.add('bk');
  tools.innerHTML = recallBar('drawer') + helper(wasOpen);
  const q = $('formula-drawer-search');
  if (q.value !== v.q) q.value = v.q;
  $('formula-drawer-search-clear').classList.toggle('hidden', !v.q);
  $('formula-drawer-body').innerHTML = body(v, 'drawer');
  loadNotes(v, () => drawerOpen() && paintList('drawer'));
}
export function paintList(s) {
  const el = $(s === 'hub' ? 'bk-hub-list' : 'formula-drawer-body');
  if (el) { el.innerHTML = body(V[s], s); loadNotes(V[s], () => paintList(s)); }
  if (s === 'drawer') $('formula-drawer-search-clear')?.classList.toggle('hidden', !V.drawer.q);
}
export function paintSurface(s) {
  if (s === 'hub') { if (state.activeTab === 'formulas' && main()) renderHub(main()); } else if (s === 'drawer') { if (drawerOpen()) renderDrawer(); } else window.IMAT_BOOKS.paint();
}
export async function ensure(s) {
  if (data.cheatsReady()) return;
  err = '';
  try { await data.loadCheats(); } catch (e) { err = e.message; }
  paintSurface(s);
}

let back = null;
export function openDrawer(hint) {
  const v = V.drawer, t = String(hint || '').toLowerCase();
  if (hint) { v.subject = /general|gk/.test(t) ? 'logic' : window.imatSubject(hint); v.filter = /pin|ghim/.test(t) ? 'pin' : 'all'; v.q = ''; }
  retryNotes();
  if (!drawerOpen()) back = document.activeElement;
  $('imat-formula-drawer').classList.remove('hidden');
  renderDrawer(); ensure('drawer');
  $('formula-drawer-close')?.focus({ preventScroll: true });
}
export function closeDrawer() {
  $('imat-formula-drawer').classList.add('hidden');
  if (back?.isConnected) back.focus({ preventScroll: true });
  back = null;
}
export function setQuery(s, q) { V[s].q = String(q || ''); paintList(s); }

const TITLES = { all: 'Cheat Sheet IMAT', subject: 'Cheat Sheet IMAT', pin: 'Các mục đã ghim', weak: 'Tờ ôn cấp tốc (Hay quên)' };
export function exportSheet(s, kind) {
  const v = V[s], items = select(v), notes = notesOf(v), title = `${v.chapterId ? `Tra nhanh · ${data.chapterMeta(v.chapterId)?.titleVi || ''}` : TITLES[v.filter]}${v.subject ? ` · ${SUBJECTS[v.subject].vi}` : ''}`;
  if (!items.length && !notes.length) return window.showToast('Không có mục nào trong bộ lọc này để xuất.', 'info');
  const file = `IMAT_cheatsheet_${v.chapterId || v.filter}${v.subject ? `_${v.subject}` : ''}`;
  if (kind === 'md') download(sheetMd(title, items, notes, v.subject), `${file}.md`, 'md');
  else if (kind === 'tsv') downloadCards([...noteCards(notes), ...cheatCards(items)], `${file}.tsv`);
  else printHtml(title, sheetHtml(items, notes));
}
export const sheetHtml = (items, notes = []) => `<div class="bk-cheats">${notes.map((n) => noteCard(n, true)).join('')}${items.map((e) => card(e, '', true)).join('')}</div>`;

// ---- Không máy tính: đổi đơn vị + bảng gần đúng lấy từ chính cheatsheet
export function helper(open) {
  const approx = data.cheats().filter((e) => ['math-approximations', 'phys-approximations'].includes(e.id));
  return `<details class="bk-helper" ${open ? 'open' : ''}><summary>✍️ Không máy tính: đổi đơn vị & số gần đúng</summary><div class="bk-helper-body">${Object.entries(UNITS).map(([k, u]) => `<div class="bk-conv" data-kind="${k}"><label>${u.label}<input type="text" inputmode="decimal" class="bk-input bk-num" data-bk-input="conv" placeholder="${k === 'temp' ? '37' : '1'}" aria-label="${u.label}: nhập số"></label><select class="bk-input" data-bk-change="conv" aria-label="${u.label}: đơn vị">${u.units.map((x) => `<option>${x}</option>`).join('')}</select><output class="bk-num" aria-live="polite">–</output></div>`).join('')}
    ${approx.map((e) => `<div class="bk-approx"><b>${esc(e.title)}</b><div>${e.rows.map((r) => `<span>${line(r[0])} ${line(r[1])}</span>`).join('')}</div></div>`).join('')}</div></details>`;
}
export function runConvert(el) {
  const box = el.closest('.bk-conv'), out = convert(box.dataset.kind, box.querySelector('input').value, box.querySelector('select').value);
  box.querySelector('output').textContent = out ? out.map(([u, x]) => `${pretty(x)} ${u}`).join('  ·  ') : '–';
}
export const toggleRow = (s, id) => { const x = V[s].shown; if (x.has(id)) x.delete(id); else x.add(id); };
export function setRows(s, on, items) { V[s].shown = new Set(on ? items.flatMap((e) => e.rows.map((_, i) => `${e.id}~${i}`)) : []); }
