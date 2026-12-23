// Hóa · Phòng Thí Nghiệm → "Trộn chất A + B". Khung module nằm ở public/galvanic-cell.js.
import { esc, formulaHTML } from './formula.js';
import { createBeaker } from './beaker.js';
import { moleculesHTML, bindMolecules, refreshTheme, closeMolecules } from './molecules.js';
import { lookup, askGemini, clean } from './engine.js';

const CSS = `
.cl { container-type:inline-size; color:var(--text-primary); } .cl-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:14px; align-items:start; }
@container (min-width:660px) { .cl-grid { grid-template-columns:250px minmax(0,1fr); } .cl-info { grid-column:1 / -1; } } @container (min-width:1040px) { .cl-grid { grid-template-columns:252px minmax(0,1fr) 352px; } .cl-info { grid-column:auto; } }
.cl-card { min-width:0; padding:12px; border:1px solid var(--border-color); border-radius:var(--radius-card,14px); background:var(--bg-card); } .cl h3 { margin:0 0 8px; font-size:13px; font-weight:700; letter-spacing:0; } .cl h3 small { font-size:12px; font-weight:500; letter-spacing:0; color:var(--text-secondary); }
.cl button { font:inherit; } .cl-seg { display:inline-flex; gap:3px; padding:3px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-subtle,var(--bg-card)); } .cl-seg button { min-height:44px; min-width:44px; padding:0 12px; border-radius:8px; font-size:13px; font-weight:700; color:var(--text-secondary); } .cl-seg button[aria-pressed="true"] { background:#FDE46B; color:#1B2430; }
.cl-shelf .cl-seg { display:flex; margin-bottom:8px; } .cl-shelf .cl-seg button { flex:1; } .cl-cats { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; } .cl-cats button { min-height:40px; padding:4px 11px; border:1px solid var(--border-color); border-radius:20px; font-size:12.5px; font-weight:600; color:var(--text-secondary); } .cl-cats button[aria-pressed="true"] { border-color:var(--accent); background:var(--accent-soft); color:var(--accent); }
.cl-list { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:6px; } .cl-r { display:flex; align-items:center; gap:10px; min-height:48px; padding:6px 10px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-subtle,var(--bg-card)); text-align:left; } .cl-r[aria-pressed="true"] { border:2px solid var(--accent); background:var(--accent-soft); }
.cl-dot { flex:none; width:20px; height:20px; border:1.5px solid var(--text-secondary); border-radius:6px; } .cl-dot.is-g { border-radius:50%; border-style:dashed; } .cl-dot.is-l { border-radius:3px 3px 10px 10px; } .cl-r b { display:block; font-size:14px; overflow-wrap:anywhere; } .cl-r small { display:block; font-size:11.5px; line-height:1.35; color:var(--text-secondary); }
.cl-slots { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:8px; align-items:center; } .cl-slot { min-height:56px; padding:6px 10px; border:2px dashed var(--border-color); border-radius:12px; font-size:13px; text-align:left; } .cl-slot.is-full { border-style:solid; border-color:var(--text-primary); } .cl-slot.is-next { border-color:var(--accent); } .cl-slot small { display:block; font-size:11.5px; color:var(--text-secondary); } .cl-slot b { font-size:15px; overflow-wrap:anywhere; }
.cl-conds { display:flex; flex-wrap:wrap; gap:6px; margin:10px 0; } .cl-cond { min-height:44px; padding:4px 12px; border:1.5px solid var(--border-color); border-radius:10px; font-size:13px; font-weight:600; line-height:1.25; } .cl-cond[aria-pressed="true"] { border-color:#1B2430; background:#FDE46B; color:#1B2430; } .cl-cond:disabled { opacity:.45; } .cl-cond small { display:block; font-size:11px; font-weight:500; }
.cl-stage { position:relative; aspect-ratio:8/7; max-height:min(64vh,560px); min-height:270px; width:100%; border:1px solid var(--border-color); border-radius:12px; background:var(--anat-stage-bg,var(--bg-card)); overflow:hidden; } .cl-stage canvas { display:block; width:100%; height:100%; } .cl-acts { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; } .cl-btn { min-height:46px; padding:0 16px; border:2px solid var(--text-primary); border-radius:12px; font-size:14px; font-weight:700; } .cl-go { flex:1; min-width:140px; background:var(--accent); border-color:var(--accent); color:#fff; } html.dark .cl-go { color:#0F172A; } .cl-go:disabled { opacity:.45; }
.cl-status { margin-top:10px; min-height:44px; padding:9px 12px; border-left:4px solid var(--border-color); border-radius:8px; background:var(--bg-subtle,var(--bg-card)); font-size:13.5px; line-height:1.5; } .cl-status.is-ok { border-color:#16A34A; } .cl-status.is-no { border-color:#F59E0B; } .cl-status.is-err { border-color:#DC2626; } .cl-status small { display:block; color:var(--text-secondary); font-size:12.5px; } .cl-status button { min-height:44px; margin:6px 8px 0 0; padding:0 14px; border:1.5px solid var(--text-primary); border-radius:10px; font-weight:700; }
.cl-chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; } .cl-chip { display:inline-flex; align-items:center; gap:7px; padding:5px 10px; border:1px solid var(--border-color); border-radius:9px; font-size:12.5px; } .cl-chip i { width:15px; height:15px; border:1px solid var(--text-secondary); border-radius:4px; }
.cl-info { display:grid; gap:12px; } .cl-eq { overflow-x:auto; padding:10px 12px; border-radius:10px; background:var(--bg-subtle,var(--bg-card)); font:600 15px/1.75 'Be Vietnam Pro',sans-serif; } .cl-eq + h3 { margin-top:12px; } .cl-state { font-size:.78em; color:var(--text-secondary); } .cl sub,.cl sup { font-size:.72em; line-height:0; } .cl-tag { display:inline-block; margin:0 6px 8px 0; padding:3px 9px; border-radius:8px; background:var(--accent-soft); color:var(--accent); font-size:12px; font-weight:700; } .cl-tag.is-ai { background:#FDE46B; color:#1B2430; } .cl-tag.is-warn { background:#DC2626; color:#fff; }
.cl-note p { margin:0; font-size:13.5px; line-height:1.6; } .cl-note p + p { margin-top:6px; color:var(--text-secondary); font-size:13px; } .cl-trap { border-color:#DC2626; border-left-width:5px; } .cl-trap h3 { color:#DC2626; } html.dark .cl-trap h3 { color:#FCA5A5; }
.cl-mols { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:10px; } .cl-mol { min-width:0; border:1px solid var(--border-color); border-radius:12px; overflow:hidden; } .cl-mol-head { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 8px 7px 11px; font-size:13px; } .cl-mol-head small { display:block; font-size:11.5px; color:var(--text-secondary); } .cl-mol-view { position:relative; display:flex; align-items:center; justify-content:center; height:180px; padding:0; background:var(--anat-stage-bg,var(--bg-card)); font-size:12.5px; color:var(--text-secondary); text-align:center; cursor:pointer; } .cl-mol-svg { width:100%; height:100%; } .cl-mol-3d { position:absolute; inset:0; touch-action:none; cursor:grab; } .cl-mol-f { padding:6px 11px; font-size:13px; font-weight:600; border-top:1px solid var(--border-color); }
.cl-empty { font-size:13.5px; line-height:1.65; color:var(--text-secondary); } .cl-tries { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; } .cl-tries button { min-height:44px; padding:4px 12px; border:1px solid var(--border-color); border-radius:10px; font-size:13px; font-weight:600; }
.cl button:focus-visible,.cl-mol-view:focus-visible { outline:3px solid var(--accent); outline-offset:1px; }
`;
document.head.appendChild(Object.assign(document.createElement('style'), { id: 'cl-style', textContent: CSS }));

const st = { a: null, b: null, family: 'inorganic', group: 'metal', heat: false, catalyst: false, excess: null, busy: false, out: null, token: 0 };
let db = null, root = null, beaker = null;
const $ = (s) => root.querySelector(s), R = (id) => db.reagents.find((r) => r.id === id), F = (r) => formulaHTML(r.formula) + (r.note ? ` <small style="display:inline">${esc(r.note)}</small>` : '');
const dot = (r) => `<span class="cl-dot is-${r.state === 's' ? 's' : r.state === 'g' ? 'g' : 'l'}" style="background:${r.color}"></span>`, STATE = { s: 'rắn', l: 'lỏng', aq: 'dung dịch', g: 'khí' };
const TRIES = [['CuSO4', 'NaOH'], ['ethanal', 'Tollens', { heat: true }], ['AlCl3', 'NaOH', { excess: 'NaOH' }], ['ethene', 'Br2'], ['Cu', 'HNO3c'], ['Cu', 'HCl']];

function build() {
  root = document.createElement('div'); root.className = 'cl';
  root.innerHTML = `<div class="cl-grid">
    <section class="cl-card cl-shelf" aria-label="Kệ hóa chất"><h3>Reagent shelf <small>· Kệ hóa chất</small></h3><div class="cl-seg" role="group" aria-label="Nhóm chất"><button type="button" data-fam="inorganic">Vô cơ</button><button type="button" data-fam="organic">Hữu cơ</button></div><div class="cl-cats"></div><div class="cl-list"></div></section>
    <section class="cl-card" aria-label="Cốc phản ứng"><div class="cl-slots"><button type="button" class="cl-slot" data-slot="a"></button><b aria-hidden="true">+</b><button type="button" class="cl-slot" data-slot="b"></button></div>
      <div class="cl-conds" role="group" aria-label="Điều kiện"><button type="button" class="cl-cond" data-cond="heat">Nhiệt độ t°<small>Heat</small></button><button type="button" class="cl-cond" data-cond="catalyst">Xúc tác<small>Catalyst / medium</small></button><button type="button" class="cl-cond" data-cond="xa"></button><button type="button" class="cl-cond" data-cond="xb"></button></div>
      <div class="cl-home"><div class="cl-stage"><canvas role="img" aria-label="Cốc phản ứng"></canvas></div></div>
      <div class="cl-acts"><button type="button" class="cl-btn cl-go">Trộn A + B</button><button type="button" class="cl-btn" data-act="reset">Làm lại</button><button type="button" class="cl-btn anat-zoom-btn" data-act="zoom">⤢ Phóng to</button></div>
      <div class="cl-status" role="status" aria-live="polite"></div><div class="cl-chips"></div></section>
    <section class="cl-info" aria-label="Phương trình và ghi chú"></section></div>`;
  beaker = createBeaker($('canvas')); $('.cl-stage').addEventListener('dz-scale', (e) => beaker.setScale(e.detail.scale));
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.fam) { st.family = d.fam; st.group = db.groups.find((g) => g.family === d.fam).id; shelf(); }
    else if (d.cat) { st.group = d.cat; shelf(); }
    else if (d.id) choose(d.id);
    else if (d.slot) { st[d.slot] = null; st.excess = null; clear(); }
    else if (d.cond) { if (d.cond === 'xa' || d.cond === 'xb') { const id = st[d.cond[1]]; st.excess = st.excess === id ? null : id; } else st[d.cond] = !st[d.cond]; clear(); }
    else if (d.fix) { d.fix.split(',').forEach((k) => { st[k] = true; }); mix(); }
    else if (d.try) { const t = TRIES[d.try]; Object.assign(st, { a: t[0], b: t[1], heat: false, catalyst: false, excess: null }, t[2] || {}); mix(); }
    else if (d.act === 'reset') { Object.assign(st, { a: null, b: null, heat: false, catalyst: false, excess: null }); clear(); }
    else if (d.act === 'zoom') window.IMAT_ZOOM.openNode({ node: $('.cl-stage'), title: `Cốc phản ứng${st.a && st.b ? `: ${R(st.a).vi} + ${R(st.b).vi}` : ''}` });
    else if (d.act === 'settings') { if (typeof window.openSettingsModal === 'function') window.openSettingsModal(); }
    else if (d.act === 'retry' || b.classList.contains('cl-go')) mix();
  });
  shelf(); clear(); new MutationObserver(() => { if (root.isConnected) refreshTheme(root); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
function choose(id) { if (st.a === id) st.a = null; else if (st.b === id) st.b = null; else if (!st.a) st.a = id; else st.b = id; st.excess = null; clear(); }
function shelf() {
  root.querySelectorAll('[data-fam]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fam === st.family)));
  $('.cl-cats').innerHTML = db.groups.filter((g) => g.family === st.family).map((g) => `<button type="button" data-cat="${g.id}" aria-pressed="${g.id === st.group}">${esc(g.vi)}</button>`).join('');
  $('.cl-list').innerHTML = db.reagents.filter((r) => r.group === st.group).map((r) => `<button type="button" class="cl-r" data-id="${esc(r.id)}" aria-pressed="${r.id === st.a || r.id === st.b}">${dot(r)}<span><b>${F(r)}</b><small>${esc(r.vi)} · ${esc(r.en)}</small></span></button>`).join('');
}
function top() {
  ['a', 'b'].forEach((k) => { const r = st[k] && R(st[k]), el = $(`[data-slot="${k}"]`), next = !r && (k === 'a' ? true : !!st.a); el.className = `cl-slot ${r ? 'is-full' : next ? 'is-next' : ''}`; el.innerHTML = r ? `<small>${k.toUpperCase()} · ${STATE[r.state]} · ✕ bỏ</small><b>${F(r)}</b> ${esc(r.vi)}` : `<small>Chất ${k.toUpperCase()}</small>${next ? 'Chọn ở kệ hóa chất' : '…'}`; const x = $(`[data-cond="x${k}"]`); x.disabled = !r; x.setAttribute('aria-pressed', String(!!r && st.excess === r.id)); x.innerHTML = `Dư ${r ? formulaHTML(r.formula) : `chất ${k.toUpperCase()}`}<small>Excess ${k.toUpperCase()}</small>`; });
  ['heat', 'catalyst'].forEach((c) => $(`[data-cond="${c}"]`).setAttribute('aria-pressed', String(st[c]))); const go = $('.cl-go'); go.disabled = !(st.a && st.b) || st.busy; go.textContent = st.busy ? 'Đang trộn…' : 'Trộn A + B';
}
function say(kind, html) { const s = $('.cl-status'); s.className = `cl-status ${kind ? `is-${kind}` : ''}`; s.innerHTML = html; }
function clear() { // đổi chất hoặc điều kiện thì kết quả cũ không còn đúng
  st.token++; st.busy = false; st.out = null; closeMolecules(); beaker.reset({ heat: st.heat }); shelf(); top(); $('.cl-chips').innerHTML = '';
  say('', st.a && st.b ? 'Sẵn sàng. Bấm <b>Trộn A + B</b>.' : 'Chọn chất A và chất B ở kệ hóa chất.');
  $('.cl-info').innerHTML = `<div class="cl-card cl-empty"><h3>Kết quả · Result</h3>Sau khi trộn, phương trình, công thức 2D/3D và bẫy đề thi hiện ở đây. Thử nhanh:<div class="cl-tries">${TRIES.map((t, i) => `<button type="button" data-try="${i}">${formulaHTML(R(t[0]).formula)}${R(t[0]).note ? ' đặc' : ''} + ${formulaHTML(R(t[1]).formula)}${R(t[1]).note ? ' đặc' : ''}${t[2] ? (t[2].heat ? ' · t°' : ' · dư') : ''}</button>`).join('')}</div></div>`;
}
const note = (t) => `<p>${esc(t.vi)}</p>${t.en && t.en !== t.vi ? `<p lang="en">${esc(t.en)}</p>` : ''}`;
function show(out) {
  st.out = out; const info = $('.cl-info'), trap = out.kind === 'none' ? out.trap : out.data.trap, trapHTML = trap && trap.vi ? `<div class="cl-card cl-note cl-trap"><h3>⚠ Exam Trap (IMAT) <small>· Bẫy đề thi</small></h3>${note(trap)}</div>` : '';
  const ai = out.source === 'ai' ? '<span class="cl-tag is-ai">Gemini tạo, hãy đối chiếu sách</span>' : '';
  if (out.kind === 'none') {
    say('no', `<b>Không phản ứng · No reaction</b>${esc(out.reason.vi)}<small lang="en">${esc(out.reason.en)}</small>${out.missing ? `<button type="button" data-fix="${out.missing.join(',')}">Bật điều kiện rồi trộn lại</button>` : ''}`.replace('</b>', '</b><br>'));
    info.innerHTML = `<div class="cl-card cl-note"><h3>Vì sao không phản ứng? <small>· Why no reaction?</small></h3>${ai}${note(out.reason)}</div>${trapHTML}`; return;
  }
  const d = out.data, e = d.effect, p = e.precipitate, g = e.gas; say('ok', `<b>${esc(d.observe.vi)}</b><small lang="en">${esc(d.observe.en)}</small>`);
  $('.cl-chips').innerHTML = [p && `<span class="cl-chip"><i style="background:${p.color}"></i>${p.redissolves ? '↓ rồi tan' : p.texture === 'metal' ? 'bám' : '↓'} <span>${formulaHTML(p.formula)} · ${esc(p.vi)}</span></span>`, g && `<span class="cl-chip"><i style="background:${g.color || g.later || 'transparent'}"></i><span>↑ ${formulaHTML(g.formula)} · ${esc(g.vi)}</span></span>`, e.layer && `<span class="cl-chip"><i style="background:${e.layer.color}"></i>${esc(e.layer.vi)}</span>`, e.mirror && '<span class="cl-chip"><i style="background:#C7CCD4"></i>Lớp gương Ag trên thành cốc</span>', `<span class="cl-chip"><i style="background:${e.solution}"></i>${e.solution.toUpperCase() === '#DCEFF8' ? 'Dung dịch không màu' : 'Màu dung dịch sau phản ứng'}</span>`, e.exothermic && '<span class="cl-chip">Tỏa nhiệt · Exothermic</span>'].filter(Boolean).join('');
  const needs = [d.needs.heat && 't°', d.needs.catalyst && formulaHTML(d.needs.catalyst)].filter(Boolean).join(', ');
  info.innerHTML = `<div class="cl-card"><span class="cl-tag">${esc(d.type.en)} · ${esc(d.type.vi)}</span>${ai}${d.unbalanced ? '<span class="cl-tag is-warn">Phương trình có thể chưa cân bằng</span>' : ''}<h3>Balanced equation <small>· Phương trình phân tử</small></h3><div class="cl-eq">${formulaHTML(d.equation)}</div>${d.ionic ? `<h3>Net ionic equation <small>· Phương trình ion rút gọn</small></h3><div class="cl-eq">${formulaHTML(d.ionic)}</div>` : ''}${needs ? `<p class="cl-empty" style="margin:8px 0 0">Điều kiện: <b>${needs}</b></p>` : ''}</div>
    ${d.organics.length ? `<div class="cl-card"><h3>Structures <small>· Chạm vào hình để xem 3D, kéo để xoay</small></h3><div class="cl-mols">${moleculesHTML(d.organics)}</div></div>` : ''}
    <div class="cl-card cl-note"><h3>Mechanism <small>· Vì sao xảy ra</small></h3>${note(d.mechanism)}</div>${trapHTML}`;
  bindMolecules(info);
}
async function mix() {
  if (!st.a || !st.b || st.busy) return; clear(); const token = ++st.token, A = st.a, B = st.b, c = { heat: st.heat, catalyst: st.catalyst, excess: st.excess }; st.busy = true; top();
  beaker.pour({ a: R(A), b: R(B), heat: st.heat }); say('', 'Đang rót hai chất vào cốc…'); let out = lookup(db, A, B, c); const t0 = performance.now();
  if (!out) {
    say('', 'Cặp này chưa có trong 40 phản ứng sẵn có. Đang hỏi Gemini…');
    try { out = await askGemini(db, A, B, c); } catch (e) {
      if (token !== st.token) return; st.busy = false; beaker.result({}); top(); say('err', `<b>Chưa có dữ liệu cho cặp này.</b> Gemini không trả lời được: ${esc(String(e.message || e).slice(0, 200))}<br><button type="button" data-act="retry">Thử lại</button><button type="button" data-act="settings">Mở Cài đặt Gemini</button>`); return;
    }
  }
  const wait = 3100 - (performance.now() - t0); if (token !== st.token) return;
  beaker.result({ fx: out.kind === 'reaction' ? out.data.effect : null, none: out.kind === 'none', excess: st.excess === A ? 'a' : st.excess === B ? 'b' : null });
  setTimeout(() => { if (token !== st.token) return; st.busy = false; top(); show(out); }, Math.max(0, wait));
}
async function mount() {
  const slot = document.getElementById('chemlab-mount'); if (!slot || (root && slot.contains(root))) return;
  try { if (!db) { const r = await fetch(new URL('../data/reactions.json', import.meta.url)); if (!r.ok) throw new Error(r.status); db = await r.json(); } } catch (_) { slot.textContent = 'Không tải được bộ dữ liệu phản ứng. Kiểm tra mạng rồi mở lại tab này.'; return; }
  const now = document.getElementById('chemlab-mount'); if (!now) return; if (!root) build(); now.replaceChildren(root); beaker.draw();
}
window.IMAT_CHEMLAB = { mount, async mix(a, b, o) { await mount(); Object.assign(st, { a, b, heat: false, catalyst: false, excess: null }, o || {}); return mix(); }, get state() { return st; }, get db() { return db; }, get beaker() { return beaker; }, clean };
mount();
