// Hàm thuần của Lộ trình (không đụng DOM/localStorage): điểm ước tính, gợi ý học tiếp, hạn ôn, TSV cho Anki.

export const OVERDUE_DAYS = 14;
const DAY = 86400000;
const BLANK = { s: 0, f: 0, n: '' };
const STATUS_WEIGHT = [1, 0.6, 0.1]; // chưa học, đã nắm lý thuyết, đã luyện đề
const PHASE_WEIGHT = { 1: { shared: 2, imat: 0.5 }, 2: { shared: 0.75, imat: 2 } };

export const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Lần ôn gần nhất; dữ liệu cũ chưa có lastReviewedAt thì lấy mốc đổi trạng thái */
export const reviewedAt = (p) => p?.lastReviewedAt || (p?.s ? p.st : 0) || 0;
export const isOverdue = (p, now) => !!p?.s && reviewedAt(p) > 0 && now - reviewedAt(p) > OVERDUE_DAYS * DAY;

/** Số câu tương đương đã phủ: 0% / 50% / 100% số câu ước tính của mỗi chủ đề */
export const coveredQuestions = (topics, map) => topics.reduce((n, t) => n + (t.questions * (map[t.id]?.s || 0)) / 2, 0);

/** Giai đoạn 2 bắt đầu sau tháng thi THPTQG */
export const autoPhase = (thptqgMonth, now) => (monthsUntil(thptqgMonth, now) < 0 ? 2 : 1);

export function monthsUntil(month, now) {
  const [y, m] = month.split('-').map(Number), d = new Date(now);
  return (y - d.getFullYear()) * 12 + (m - 1 - d.getMonth());
}

/** Đổi tháng của một ngày YYYY-MM-DD, giữ ngày nếu tháng mới có ngày đó */
export function withMonth(date, month) {
  const [y, m] = month.split('-').map(Number);
  const day = Math.min(Number(date.slice(8, 10)) || 1, new Date(y, m, 0).getDate());
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function score(t, p = BLANK, phase, now) {
  const overdue = isOverdue(p, now);
  if (p.s === 2 && !p.f && !overdue) return 0; // đã vững, không có gì cần làm
  return t.weightPct * PHASE_WEIGHT[phase][t.tag] * STATUS_WEIGHT[p.s] * (p.f ? 1.5 : 1) * (overdue ? 1.5 : 1);
}

/** Top 3 nên học tiếp. Giai đoạn 1 giữ một suất Riêng IMAT (light: true) bên cạnh hai chủ đề trùng THPTQG. */
export function recommend(topics, map, phase, now) {
  const ranked = topics.map((t) => ({ t, v: score(t, map[t.id], phase, now) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (phase !== 1) return ranked.slice(0, 3);
  const slot = ranked.find((x) => x.t.tag === 'imat');
  const main = ranked.filter((x) => x !== slot && x.t.tag === 'shared').slice(0, slot ? 2 : 3);
  const picks = slot ? [...main, { ...slot, light: true }] : main;
  for (const x of ranked) {
    if (picks.length >= 3) break;
    if (!picks.some((p) => p.t === x.t)) picks.push(x);
  }
  return picks;
}

const cell = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');

/** Thẻ cho chủ đề gắn ⚠️, mới nắm lý thuyết hoặc quá hạn ôn. 3 cột: Front, Back, Tags (không có dòng tiêu đề). */
export function ankiCards(topics, map, now) {
  return topics.flatMap((t) => {
    const p = map[t.id] || BLANK, overdue = isOverdue(p, now);
    if (!p.f && p.s !== 1 && !overdue) return [];
    const tags = ['IMAT', 'Lo_trinh', t.subject.en.replace(/\W+/g, '_'), t.id, p.f && 'Hay_bay', p.s === 1 && 'Can_luyen_de', overdue && 'Qua_han_on'].filter(Boolean).join(' ');
    const cards = t.terms.map(([en, vi]) => [`${en}<br><small>${cell(t.en)}</small>`, cell(vi), tags]);
    if (p.n.trim()) cards.push([`${cell(t.vi)} (${cell(t.en)}): lỗi / ghi chú cần nhớ?`, cell(p.n.trim()), tags]);
    return cards;
  });
}

export const toTSV = (rows) => rows.map((r) => r.join('\t')).join('\n');
