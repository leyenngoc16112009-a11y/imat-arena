// Trạng thái giao diện và phần tiến độ nhỏ trong localStorage. Nội dung chương KHÔNG lưu ở đây.
const META = 'imat_books_meta_v1', WEAK = 'imat_weak_spots_v1', QUEUE = 'imat_books_anki_queue_v1';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { window.showToast?.('❌ Bộ nhớ trình duyệt đã đầy, chưa lưu được.', 'error'); return false; } };

/** ch[id] = { read: ['s1', …], quiz: { ok, n, at } } */
const clean = (m) => ({ lang: ['vi', 'en', 'both'].includes(m?.lang) ? m.lang : 'vi', scoring: m?.scoring !== false, blind: !!m?.blind, ch: m?.ch && typeof m.ch === 'object' ? m.ch : {} });
export let meta = clean(read(META, {}));
export function saveMeta(sync = true) { write(META, meta); if (sync) window.scheduleAutoCloudPush?.(2000); }

export const progress = (id) => ({ read: [], quiz: null, ...(meta.ch[id] || {}) });
export function setProgress(id, patch) { meta.ch[id] = { ...progress(id), ...patch }; saveMeta(); }

/** Ghim dùng chung khóa imat_pinned_formulas_v1 của tab Công thức cũ: id cheatsheet giữ nguyên, mục lí thuyết là "<chương>#<mục>" */
export const pins = () => new Set(window.getPinnedFormulaIds());
/** { id: mốc thời gian }, số âm = đã bỏ cờ. Mốc mới hơn thắng khi gộp giữa các máy */
const flags = () => { const m = read(WEAK, {}); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; };
export const weak = () => new Set(Object.entries(flags()).filter(([, t]) => t > 0).map(([id]) => id));
export function togglePin(id) { const s = pins(), on = !s.has(id); if (on) s.add(id); else s.delete(id); window.savePinnedFormulaIds([...s]); window.scheduleAutoCloudPush?.(2000); return on; }
export function toggleWeak(id) { const m = flags(), on = !(m[id] > 0); m[id] = on ? Date.now() : -Date.now(); write(WEAK, m); window.scheduleAutoCloudPush?.(2000); return on; }

export const queue = () => read(QUEUE, []);
export function addToQueue(cards) {
  const q = queue(), have = new Set(q.map((c) => c.id)), fresh = cards.filter((c) => !have.has(c.id));
  return fresh.length && !write(QUEUE, [...q, ...fresh]) ? -1 : fresh.length;
}
export const clearQueue = () => write(QUEUE, []);

/** Phần đi cùng Backup JSON và đồng bộ đám mây */
export const exportMeta = () => ({ booksMeta: { ch: meta.ch }, weakSpots: flags() });
export function mergeMeta(data) {
  const w = data?.weakSpots;
  if (w && typeof w === 'object' && !Array.isArray(w)) {
    const m = flags();
    Object.entries(w).forEach(([id, t]) => { if (Number.isFinite(t) && Math.abs(t) > Math.abs(m[id] || 0)) m[id] = t; });
    write(WEAK, m);
  }
  const ch = data?.booksMeta?.ch;
  if (ch && typeof ch === 'object') {
    Object.entries(ch).forEach(([id, r]) => {
      if (!r || typeof r !== 'object') return;
      const l = progress(id), quiz = Number(r.quiz?.at) > (l.quiz?.at || 0) ? { ok: Number(r.quiz.ok) || 0, n: Number(r.quiz.n) || 0, at: Number(r.quiz.at) } : l.quiz;
      meta.ch[id] = { ...l, read: [...new Set([...l.read, ...(Array.isArray(r.read) ? r.read.map(String) : [])])], quiz };
    });
    saveMeta(false);
  }
}

export const S = {
  view: 'shelf', id: '', tab: 1, chapter: null, error: '', loading: false,
  cloze: true, open: new Set(), feynman: false,
  shelfQ: '', shelfSubject: '', glossQ: '', panel: '', busy: '', quiz: null, revealAll: false
};
