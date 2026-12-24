// Bộ máy lai: tra 40 phản ứng có sẵn trước, cặp lạ thì hỏi Gemini qua hàm callGeminiAI của app.
import { isBalanced } from './formula.js';
import { validSmiles } from './molecules.js';
import { canonColors } from './audit.js';
const KEY = 'imat_chemlab_ai_v1', HEX = /^#[0-9A-Fa-f]{6}$/;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
const save = (k, v) => { try { const all = load(); all[k] = v; const ks = Object.keys(all); if (ks.length > 80) delete all[ks[0]]; localStorage.setItem(KEY, JSON.stringify(all)); } catch (_) { /* hết chỗ thì thôi */ } };
const same = (x, a, b) => (x.a === a && x.b === b) || (x.a === b && x.b === a);

// c: { heat, catalyst, excess: id chất dư hoặc null }
export function lookup(db, a, b, c) {
  if (a === b) return { kind: 'none', reason: { vi: 'Hai ô đang chứa cùng một chất.', en: 'Both slots hold the same substance.' } };
  const no = db.noReaction.find((n) => same(n, a, b)); if (no && !(no.onlyCold && c.heat)) return { kind: 'none', reason: no.reason, trap: no.trap, passivation: !!no.passivation };
  const r = db.reactions.find((x) => same(x, a, b)); if (!r) return null;
  const miss = []; if (r.needs.heat && !c.heat) miss.push('heat'); if (r.needs.catalyst && !c.catalyst) miss.push('catalyst');
  if (miss.length) return { kind: 'none', missing: miss, needs: r.needs, reason: { vi: `Thiếu điều kiện: ${[miss.includes('heat') && 'đun nóng (t°)', miss.includes('catalyst') && r.needs.catalyst].filter(Boolean).join(' và ')}.`, en: `Missing condition: ${[miss.includes('heat') && 'heat', miss.includes('catalyst') && 'catalyst / medium'].filter(Boolean).join(' and ')}.` }, trap: r.trap };
  const v = (r.variants || []).find((x) => x.excess === c.excess);
  return { kind: 'reaction', source: 'local', data: v ? { ...r, ...v, effect: { ...r.effect, ...v.effect } } : r };
}

const str = (x, n = 600) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
const two = (x) => { const o = x && typeof x === 'object' ? x : {}; const vi = str(o.vi), en = str(o.en); return { vi: vi || en, en: en || vi }; };
const hex = (x, d) => (HEX.test(x || '') ? x : d);
const pick = (x, list, d) => (list.includes(x) ? x : d);
export function clean(raw) { // không tin dữ liệu AI: chỉ giữ đúng trường, đúng kiểu
  const r = Array.isArray(raw) ? raw[0] : raw; if (!r || typeof r !== 'object') throw new Error('Gemini trả về dữ liệu không đúng dạng.');
  if (r.noReaction === true) { const reason = two(r.reason); if (!reason.vi) throw new Error('Gemini trả về dữ liệu thiếu lý do.'); return { kind: 'none', source: 'ai', reason, trap: two(r.trap) }; }
  const equation = str(r.equation, 400), ionic = str(r.ionic, 400), e = r.effect && typeof r.effect === 'object' ? r.effect : {}; if (!/->|<=>/.test(equation)) throw new Error('Gemini không trả về phương trình hợp lệ.');
  const p = e.precipitate, g = e.gas, l = e.layer;
  return { kind: 'reaction', source: 'ai', data: {
    type: two(r.type), equation, ionic: /->|<=>/.test(ionic) ? ionic : '', needs: { heat: !!(r.needs && r.needs.heat), catalyst: str(r.needs && r.needs.catalyst, 80) || null },
    effect: { solution: hex(e.solution, '#DCEFF8'), mirror: e.mirror === true, exothermic: e.exothermic === true,
      precipitate: p && typeof p === 'object' && str(p.formula) ? { formula: str(p.formula, 60), color: hex(p.color, '#FFFFFF'), later: HEX.test(p.later || '') ? p.later : undefined, texture: pick(p.texture, ['powder', 'gel', 'curd', 'metal'], 'powder'), redissolves: p.redissolves === true, ...two(p) } : null,
      gas: g && typeof g === 'object' && str(g.formula) ? { formula: str(g.formula, 40), color: HEX.test(g.color || '') ? g.color : null, rate: pick(g.rate, ['gentle', 'medium', 'vigorous'], 'medium'), ...two(g) } : null,
      layer: l && typeof l === 'object' && HEX.test(l.color || '') ? { color: l.color, position: pick(l.position, ['top', 'bottom'], 'top'), ...two(l) } : null },
    observe: two(r.observe), mechanism: two(r.mechanism), trap: two(r.trap),
    organics: (Array.isArray(r.organics) ? r.organics : []).filter((m) => m && validSmiles(m.smiles)).slice(0, 4).map((m) => ({ smiles: m.smiles, formula: str(m.formula, 80), role: m.role === 'reactant' ? 'reactant' : 'product', ...two(m) })),
    unbalanced: isBalanced(equation) !== true || (!!ionic && isBalanced(ionic) !== true) } };
}
// màu hiện tượng đã biết thì lấy theo bảng chuẩn, không lấy theo AI
const checked = (out) => (out.kind === 'reaction' ? { ...out, data: { ...out.data, effect: canonColors(out.data.effect) } } : out);
export async function askGemini(db, a, b, c) {
  const key = [...[a, b].sort(), c.heat ? 'h' : '', c.catalyst ? 'c' : '', c.excess || ''].join('|'), hit = load()[key]; if (hit) { try { return checked(clean(hit)); } catch (_) { /* hỏi lại */ } }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('Bạn đang ngoại tuyến. Các phản ứng có sẵn trong máy vẫn chạy được.');
  const call = typeof window.callGeminiAI === 'function' ? window.callGeminiAI : null; if (!call) throw new Error('App chưa sẵn sàng gọi Gemini.');
  const name = (id) => { const r = db.reagents.find((x) => x.id === id); return `${r.en} (${r.formula}, ${r.state}${r.note ? ', concentrated' : ''})`; }, sample = { ...db.reactions.find((r) => r.id === 'ethene-kmno4') }; delete sample.variants;
  const prompt = `Mix A = ${name(a)} with B = ${name(b)} in a beaker.\nConditions: ${c.heat ? 'heated' : 'room temperature, not heated'}; ${c.catalyst ? 'a suitable common catalyst/acid medium is present' : 'no catalyst'}; ${c.excess ? `excess ${name(c.excess)}` : 'stoichiometric amounts'}.\nDecide what really happens at these exact conditions. If nothing observable happens, or a required condition is missing, return {"noReaction":true,"reason":{"vi":"","en":""},"trap":{"vi":"","en":""}}.\nOtherwise return ONE JSON object with exactly the keys of this example:\n${JSON.stringify(sample)}\nRules: equation and ionic must be balanced in atoms and charge; separate species with " + "; use "->" or "<=>"; charges like Fe^3+ or SO4^2-; state symbols (s),(l),(g),(aq). effect.solution is the final solution colour as #RRGGBB (colourless = #DCEFF8). effect.precipitate = {formula,color,texture: powder|gel|curd|metal,vi,en} or null. effect.gas = {formula,color (#RRGGBB only if the gas is coloured, else null),rate: gentle|medium|vigorous,vi,en} or null. effect.layer = {color,position: top|bottom,vi,en} or null. effect.mirror is true only for a silver mirror. Use real textbook colours. organics lists organic molecules only, with valid SMILES, else []. All vi texts in Vietnamese, all en texts in English, each under 220 characters. trap is one classic IMAT exam trap.`;
  const res = await Promise.race([call(prompt, 'You are a careful chemistry teacher for the IMAT exam. Return only valid JSON. Never invent a reaction: if unsure or if nothing happens, use noReaction.', true), new Promise((_, no) => setTimeout(() => no(new Error('Gemini phản hồi quá lâu (45 giây).')), 45000))]);
  let raw = res; if (typeof res === 'string') { try { raw = JSON.parse(res); } catch (_) { throw new Error('Gemini trả về dữ liệu không đọc được.'); } }
  const out = checked(clean(raw)); save(key, Array.isArray(raw) ? raw[0] : raw); return out;
}
