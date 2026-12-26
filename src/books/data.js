// Dữ liệu sách: manifest, chương tải khi cần, cheatsheet chung, gói tự nhập. Bộ nhớ -> IndexedDB -> mạng.
import { normCheat } from './schema.js';

// GitHub Pages phục vụ thẳng mã nguồn (file ở public/books/), bản Vite đặt ở books/. Vite viết lại
// tiền tố "public/" của thẻ script khi build, nên nhìn thẻ script là biết đang chạy bản nào.
export const ROOT = document.querySelector('script[src^="public/"]') ? 'public/books/' : 'books/';
const url = (p) => new URL(ROOT + p, document.baseURI).href;

const DB = 'imat_books_db_v1';
let dbP = null;
const open = () => dbP || (dbP = new Promise((ok, no) => {
  const q = indexedDB.open(DB, 1);
  q.onupgradeneeded = () => { ['files', 'packs', 'packChapters'].forEach((s) => q.result.createObjectStore(s, { keyPath: 'id' })); };
  q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); dbP = null; }; ok(q.result); };
  q.onerror = () => { dbP = null; no(q.error); };
  q.onblocked = () => { dbP = null; no(new Error('IndexedDB đang bị một tab khác giữ')); };
}));
/** run(stores…) trả về một request hoặc không trả gì; xong khi cả transaction xong */
async function tx(names, mode, run) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(names, mode), req = run(...names.map((n) => t.objectStore(n)));
    t.oncomplete = () => ok(req?.result); t.onerror = t.onabort = () => no(t.error || new Error('Không ghi được IndexedDB'));
  });
}
// cache hỏng, bị chặn hoặc treo (Safari chế độ riêng tư) thì vẫn đọc từ mạng
const soft = (p) => Promise.race([p.catch(() => undefined), new Promise((ok) => setTimeout(ok, 2500))]);

const mem = new Map(), pending = new Map();
async function file(path, rev) {
  if (mem.has(path)) return mem.get(path);
  if (pending.has(path)) return pending.get(path);
  const job = (async () => {
    const saved = await soft(tx(['files'], 'readonly', (s) => s.get(path)));
    if (saved && rev && saved.rev === rev) return saved.data;
    try {
      const r = await fetch(url(path));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      soft(tx(['files'], 'readwrite', (s) => { s.put({ id: path, rev: rev || '', data }); }));
      return data;
    } catch (e) {
      if (saved) return saved.data; // ngoại tuyến: dùng bản đã lưu dù cũ
      throw new Error(`Không tải được ${path} (${e.message}). Kiểm tra mạng rồi thử lại.`);
    }
  })();
  pending.set(path, job);
  try { const d = await job; mem.set(path, d); return d; } finally { pending.delete(path); }
}

export let manifest = null;
export let packs = []; // chỉ thông tin gói; nội dung chương ở kho packChapters
let master = [], packChapterMem = new Map();

export async function loadManifest() {
  if (manifest) return manifest;
  const [m, p] = await Promise.all([file('manifest.json'), soft(tx(['packs'], 'readonly', (s) => s.getAll()))]);
  packs = (p || []).sort((a, b) => b.createdAt - a.createdAt);
  return (manifest = m);
}
export async function loadCheats() {
  if (!master.length) { const m = await loadManifest(); master = (await file('cheatsheet.json', m.cheatsheet.rev)).entries; }
  return cheats();
}
/** Nguồn chung duy nhất cho Tra nhanh, ngăn kéo công thức và tab Công thức; gói tự nhập nối thêm vào sau */
export const cheats = () => [...master, ...packs.flatMap((p) => p.cheats || [])];
export const cheatsReady = () => master.length > 0;

const packMeta = (p) => p.chapters.map((c) => ({ ...c, pack: p.id }));
export const chapters = () => [...(manifest?.chapters || []), ...packs.flatMap(packMeta)];
export const chapterMeta = (id) => chapters().find((c) => c.id === id) || null;
/** Các chương cùng cuốn, để chuyển trước / sau */
export const siblings = (meta) => (meta.pack ? packs.find((p) => p.id === meta.pack).chapters.map((c) => ({ ...c, pack: meta.pack })) : manifest.chapters.filter((c) => c.subject === meta.subject));

export async function loadChapter(meta) {
  if (meta.status === 'planned') return null;
  if (!meta.pack) return file(`${meta.subject}/${meta.id}.json`, meta.rev);
  if (!packChapterMem.has(meta.id)) {
    const rec = await tx(['packChapters'], 'readonly', (s) => s.get(meta.id));
    if (!rec) throw new Error('Không tìm thấy nội dung chương này trong bộ nhớ trình duyệt.');
    packChapterMem.set(meta.id, rec.data);
  }
  return packChapterMem.get(meta.id);
}

const metaOf = (c) => ({ id: c.id, subject: c.subject, code: c.code, titleVi: c.titleVi, titleEn: c.titleEn, status: 'ready', labs: [], lessons: c.links.videoLessonId ? [c.links.videoLessonId] : [], match: [], quizCount: c.quiz.length, sections: c.sections.length,
  readMinutes: Math.max(3, Math.round(c.sections.reduce((n, s) => n + (s.vi || s.en).split(/\s+/).length, 0) / 130)), terms: c.glossary.map((g) => [g.termEn, g.termVi]) });

export async function savePack(pack) {
  const cheatsOf = pack.chapters.flatMap((c) => c.cheatsheet.map((x, i) => normCheat(x, `${c.id}--c${i + 1}`, c.subject, c.id)).filter(Boolean));
  const rec = { id: pack.id, title: pack.title, subject: pack.subject, source: pack.source, createdAt: pack.createdAt, chapters: pack.chapters.map(metaOf), cheats: cheatsOf };
  const old = packs.find((p) => p.id === pack.id);
  await tx(['packs', 'packChapters'], 'readwrite', (p, c) => {
    old?.chapters.forEach((x) => c.delete(x.id));
    p.put(rec); pack.chapters.forEach((x) => c.put({ id: x.id, data: x }));
  });
  pack.chapters.forEach((c) => packChapterMem.delete(c.id));
  packs = [rec, ...packs.filter((p) => p.id !== pack.id)];
  return rec;
}
export async function deletePack(id) {
  const p = packs.find((x) => x.id === id);
  if (!p) return;
  await tx(['packs', 'packChapters'], 'readwrite', (a, b) => { a.delete(id); p.chapters.forEach((c) => b.delete(c.id)); });
  p.chapters.forEach((c) => packChapterMem.delete(c.id));
  packs = packs.filter((x) => x.id !== id);
}
export async function fullPack(id) {
  const p = packs.find((x) => x.id === id);
  const body = await Promise.all(p.chapters.map((c) => loadChapter({ ...c, pack: id })));
  return { id: p.id, title: p.title, subject: p.subject, source: p.source, createdAt: p.createdAt, chapters: body };
}
