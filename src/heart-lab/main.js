// Bio 4.1 · 3D → "Trái tim sống". Khung module nằm ở public/heart-3d.js. three.js chỉ được tải khi mở tab.
import { PHASES, phaseAt } from './pose.js';
import { PARTS, PHASE_INFO } from './content.js';
import { useStyle } from '../bio3d/style.js';
import { shown, watchShown } from '../bio3d/dispose.js';

const CUTS = [['none', 'Intact', 'Nguyên vẹn'], ['four', 'Four-chamber', 'Bốn buồng'], ['front', 'Frontal', 'Mặt cắt trán'], ['lax', 'Long axis', 'Trục dọc trái']];
const LAYERS = [['all', 'Whole heart', 'Toàn tim'], ['chambers', 'Chambers', 'Buồng tim'], ['valves', 'Valves', 'Van & cơ nhú'], ['coronary', 'Coronaries', 'Mạch vành']];
const RATES = [[0.12, '×⅛'], [0.25, '×¼'], [1, '72/phút']];
const LABELS = {
  none: ['vena_cava', 'aorta', 'pulm_artery', 'ra', 'rv', 'lv', 'coronary'], four: ['ra', 'la', 'rv', 'lv', 'tricuspid', 'mitral', 'septum', 'lv_wall'],
  front: ['ra', 'rv', 'lv', 'aorta', 'aortic_valve', 'septum', 'lv_wall', 'vena_cava'], lax: ['la', 'lv', 'aorta', 'aortic_valve', 'mitral', 'papillary', 'lv_wall'],
  chambers: ['ra', 'rv', 'la', 'lv', 'aorta', 'pulm_artery'], valves: ['tricuspid', 'mitral', 'aortic_valve', 'pulm_valve', 'papillary'], coronary: ['coronary', 'cardiac_veins', 'aorta']
};
const seg = (key, list, label) => `<div class="h3-seg" role="group" aria-label="${label}">${list.map(([id, en, vi]) => `<button type="button" data-${key}="${id}">${vi || en}${vi ? `<small lang="en">${en}</small>` : ''}</button>`).join('')}</div>`;
// Thanh thời gian: pha ngắn được nới rộng để dễ bấm, con trượt và ô pha dùng chung thang này
const WIDE = PHASES.map((p) => Math.max(p.to - p.from, 0.085)), FULL = WIDE.reduce((a, b) => a + b, 0), START = WIDE.map((_, i) => WIDE.slice(0, i).reduce((a, b) => a + b, 0) / FULL);
const toBar = (m) => { const p = phaseAt(m), i = PHASES.indexOf(p); return Math.round(1000 * (START[i] + ((m - p.from) / (p.to - p.from)) * (WIDE[i] / FULL))); };
const fromBar = (v) => { const x = Math.min(0.9999, v / 1000); let i = PHASES.length - 1; while (i && x < START[i]) i--; const p = PHASES[i]; return p.from + ((x - START[i]) / (WIDE[i] / FULL)) * (p.to - p.from); };
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const ui = { part: 'lv', labels: true, resume: false, box: {}, phase: '' };
let root = null, heart = null, loading = null, stageEl = null, job = 0, keep = null;
const $ = (s) => root.querySelector(s), $$ = (s) => root.querySelectorAll(s);

function build() {
  useStyle();
  root = document.createElement('div'); root.className = 'h3';
  root.innerHTML = `<div class="h3-grid"><section class="h3-card h3-main" aria-label="Mô hình tim 3D">
    <div class="h3-stage"><canvas tabindex="0" role="img" aria-label="Trái tim người 3D. Kéo để xoay, chụm hai ngón để phóng, bấm vào từng phần để xem tên. Phím mũi tên để xoay."></canvas><svg class="h3-lines" aria-hidden="true"></svg><div class="h3-tags"></div>
      <div class="h3-credit">BodyParts3D, © The Database Center for Life Science, <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en" target="_blank" rel="noopener">CC BY-SA 2.1 JP</a></div><div class="h3-wait" role="status">Đang tải trái tim 3D…</div></div>
    <div class="h3-ctl">
      <div class="h3-row"><button type="button" class="h3-btn h3-play" data-act="play"></button><div class="h3-time"><input type="range" min="0" max="999" step="1" value="120" data-in="time" aria-label="Thời điểm trong chu kỳ tim"><div class="h3-marks">${PHASES.map((p, i) => `<button type="button" data-phase="${p.id}" style="flex:${(WIDE[i] * 100).toFixed(1)} 1 0" title="${p.en} · ${p.vi}" aria-label="Pha ${i + 1}: ${p.vi}">${i + 1}</button>`).join('')}</div></div>${seg('rate', RATES, 'Tốc độ')}</div>
      <div class="h3-row"><span class="h3-lab">Cắt mở</span>${seg('cut', CUTS, 'Mặt cắt')}<label class="h3-depth" hidden><span>Độ sâu</span><input type="range" min="0" max="100" value="50" data-in="depth"></label></div>
      <div class="h3-row"><span class="h3-lab">Lớp</span>${seg('layer', LAYERS, 'Lớp hiển thị')}<button type="button" class="h3-btn" data-act="labels">Nhãn</button><button type="button" class="h3-btn" data-act="view">Về góc nhìn</button><button type="button" class="h3-btn anat-zoom-btn" data-act="zoom">⤢ Phóng to</button></div>
      <div class="h3-key"><span><i style="background:#7F8FC0"></i>Tim phải: máu nghèo O₂</span><span><i style="background:#D9766A"></i>Tim trái: máu giàu O₂</span><span>Trái/phải là của người bệnh</span></div>
    </div></section>
    <aside class="h3-side"><section class="h3-card h3-phase" aria-label="Pha của chu trình tim"></section><section class="h3-card h3-part" aria-live="polite" aria-label="Bộ phận đang chọn"></section>
      <section class="h3-card"><h3>Các bộ phận <small lang="en">Structures</small></h3><div class="h3-parts">${Object.entries(PARTS).map(([id, p]) => `<button type="button" data-part="${id}" title="${p.en}">${p.vi}</button>`).join('')}</div></section>
      <details class="h3-card h3-src"><summary>Nguồn và giới hạn của mô hình</summary><p class="h3-src">Hình khối: <a href="https://github.com/Kevin-Mattheus-Moerman/BodyParts3D" target="_blank" rel="noopener">BodyParts3D</a> (một nam giới trưởng thành), đã giảm lưới, cắt bớt mạch ở xa và tô màu lại; tệp đã chỉnh dùng cùng giấy phép CC BY-SA 2.1 JP. Khoang của bốn buồng được suy ra từ lưới thành tim. BodyParts3D thiếu van động mạch chủ và một phần lá van nhĩ–thất, nên lá van và dây chằng là hình dựng, đặt đúng vòng van của lưới. Chuyển động là minh họa theo pha, không phải mô phỏng áp suất hay dòng máu, và không dùng để chẩn đoán. Tham khảo: <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle" target="_blank" rel="noopener">OpenStax A&amp;P 19.3</a>. Cảnh dựa trên The Living Heart của 3Dviz Pro Max (MIT).</p></details></aside></div>`;
  stageEl = $('.h3-stage');
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act === 'retry') { load(); return; } if (d.part) { choose(d.part); return; } if (!heart) return;
    if (d.act === 'play') { heart.play(!heart.state.playing); ui.resume = heart.state.playing; }
    else if (d.act === 'labels') { ui.labels = !ui.labels; heart.invalidate(); } else if (d.act === 'view') heart.resetView(); else if (d.act === 'zoom') zoom();
    else if (d.phase) { const p = PHASES.find((x) => x.id === d.phase); heart.play(false); heart.seek(p.id === 'atrial' ? 0.435 : p.id === 'eject' ? 0.66 : p.id === 'fill' ? 0.14 : (p.from + p.to) / 2); }
    else if (d.cut) { if (d.cut !== 'none' && heart.state.layer === 'chambers') heart.setLayer('all'); heart.setCut(d.cut); const r = heart.cuts[d.cut].range; if (r) $('[data-in=depth]').value = Math.round(((r[1] - 0) / (r[1] - r[0])) * 100); }
    else if (d.layer) { if (d.layer !== 'all' && heart.state.cut !== 'none') heart.setCut('none'); heart.setLayer(d.layer); }
    else if (d.rate) heart.setRate(Number(d.rate));
    sync();
  });
  root.addEventListener('input', (e) => {
    if (!heart) return; const k = e.target.dataset.in;
    if (k === 'time') { heart.play(false); heart.seek(fromBar(Number(e.target.value))); sync(); }
    if (k === 'depth') { const r = heart.cuts[heart.state.cut].range; if (r) heart.setDepth(r[1] + (r[0] - r[1]) * (Number(e.target.value) / 100)); }
  });
  let armed = false;
  // Cuộn chuột chỉ phóng khi đã bấm vào mô hình (hoặc đang phóng to), để không chặn cuộn trang
  document.addEventListener('pointerdown', (e) => { armed = stageEl.contains(e.target); });
  stageEl.addEventListener('wheel', (e) => { if (!armed && !e.ctrlKey && !root.closest('.dz')) e.stopPropagation(); }, { capture: true, passive: true });
  stageEl.addEventListener('keydown', (e) => {
    if (!heart || e.target.tagName !== 'CANVAS') return; const t = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!t) return; e.preventDefault(); e.stopPropagation();
    const o = heart.camera.position.clone().sub(heart.controls.target), l = o.length(), az = Math.atan2(o.x, o.z) + t[0] * 0.14, po = Math.min(3, Math.max(0.12, Math.acos(o.y / l) + t[1] * 0.14)); o.set(l * Math.sin(po) * Math.sin(az), l * Math.cos(po), l * Math.sin(po) * Math.cos(az)); heart.camera.position.copy(heart.controls.target).add(o); heart.invalidate();
  });
  ['gesturestart', 'gesturechange'].forEach((t) => stageEl.addEventListener(t, (e) => e.preventDefault()));
  part(); phase(PHASES[0], 84); sync(); watchShown(root, close, load);
}
function choose(id) { ui.part = id; if (heart) heart.select(id); part(); sync(); }
function part() { const p = PARTS[ui.part]; $('.h3-part').innerHTML = `<h3>${p.vi}<small lang="en">${p.en}</small></h3><p>${p.role}</p><span class="h3-metrics">${p.metrics}</span><div class="h3-trap"><b>⚠️ Bẫy đề thi IMAT</b>${p.trap}</div>`; }
function phase(p, volume) {
  const i = PHASE_INFO[p.id], el = $('.h3-phase');
  if (ui.phase !== p.id) {
    ui.phase = p.id; const v = (name, on) => `<div><dt>${name}</dt><dd data-open="${on}">${on ? 'MỞ' : 'ĐÓNG'}</dd></div>`;
    el.innerHTML = `<h3>Pha ${PHASES.indexOf(p) + 1}: ${p.vi}<small lang="en">${p.en}</small></h3><dl class="h3-valves">${v('Van ba lá', p.av)}${v('Van hai lá', p.av)}${v('Van ĐM phổi', p.semi)}${v('Van ĐM chủ', p.semi)}</dl><p>Thể tích thất trái: <span class="h3-num"></span></p><p>${i.why}</p><p lang="en">${i.why_en}</p><div class="h3-trap"><b>⚠️ Bẫy đề thi IMAT</b>${i.trap}</div>`;
    $$('[data-phase]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.phase === p.id)));
  }
  const n = $('.h3-num'), t = `${Math.round(volume)} mL`; if (n.textContent !== t) n.textContent = t;
}
function sync() {
  const s = heart ? heart.state : { playing: false, cut: 'none', layer: 'all', rate: 0.25 }, press = (k, v) => $$(`[data-${k}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[k] === String(v))));
  press('cut', s.cut); press('layer', s.layer); press('rate', s.rate); press('part', ui.part); $('[data-act=labels]').setAttribute('aria-pressed', String(ui.labels)); $('.h3-depth').hidden = s.cut === 'none';
  const b = $('.h3-play'); b.textContent = s.playing ? '❚❚ Tạm dừng' : '▶ Cho tim đập'; b.setAttribute('aria-pressed', String(s.playing));
}
// Nhãn: xếp hai cột, không chồng nhau, đường dẫn đi theo điểm thật trên mô hình
function labels() {
  const W = stageEl.clientWidth, H = stageEl.clientHeight, s = heart.state, tags = $('.h3-tags'), want = ui.labels ? [...new Set([...(s.layer === 'all' ? LABELS[s.cut] : LABELS[s.layer]), ...(s.layer === 'all' ? [ui.part] : [])])] : [];
  for (const id of want) if (!ui.box[id]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'h3-lbl'; b.dataset.part = id; b.innerHTML = `${PARTS[id].en}<small>${PARTS[id].vi}</small>`; tags.appendChild(b); ui.box[id] = b; }
  const live = [];
  for (const [id, b] of Object.entries(ui.box)) { const a = want.includes(id) ? heart.anchor(id) : null; b.hidden = !a; if (a) { b.setAttribute('aria-pressed', String(id === ui.part)); live.push({ id, b, x: a[0], y: a[1] }); } }
  for (const l of live) { l.w = l.b.offsetWidth; l.h = l.b.offsetHeight; }
  live.sort((a, b) => a.x - b.x); const half = Math.ceil(live.length / 2), lines = [];
  live.forEach((l, i) => { l.left = Math.abs(l.x - W / 2) > W * 0.1 ? l.x < W / 2 : i < half; });
  for (const side of [true, false]) {
    const col = live.filter((l) => l.left === side).sort((a, b) => a.y - b.y); let y = 8; const total = col.reduce((t, l) => t + l.h + 6, 0), end = H - 34;
    col.forEach((l, i) => { const rest = col.slice(i).reduce((t, k) => t + k.h + 6, 0); l.top = Math.max(y, Math.min(l.y - l.h / 2, Math.max(y, end - rest))); y = l.top + l.h + 6; if (total > end) l.b.hidden = l.top + l.h > end; const x = side ? 8 : W - 8 - l.w; l.b.style.transform = `translate(${Math.round(x)}px,${Math.round(l.top)}px)`; if (!l.b.hidden) lines.push(`<line x1="${side ? x + l.w : x}" y1="${(l.top + l.h / 2).toFixed(1)}" x2="${l.x.toFixed(1)}" y2="${l.y.toFixed(1)}"/><circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="3.5"/>`); });
  }
  $('.h3-lines').innerHTML = lines.join('');
}
function zoom() {
  if (!window.IMAT_ZOOM || !heart) return; const was = heart.state.playing;
  window.IMAT_ZOOM.openNode({ node: root, title: 'Trái tim sống 3D · The Living Heart', own: { zoomBy: (f) => heart && heart.zoomBy(f), reset: () => heart && heart.resetView(), percent: () => (heart ? heart.zoom : 1), hint: 'Kéo để xoay · chụm hoặc cuộn để phóng · bấm để chọn' }, onClose: back });
  back(); function back() { requestAnimationFrame(() => { if (!heart) return; heart.resume(); heart.play(was || heart.state.playing); sync(); }); }
}
// Rời tab: trả hết bộ nhớ GPU, giữ lại lựa chọn của người học. Canvas cũ đã mất ngữ cảnh nên thay canvas mới.
function close() {
  job++; loading = null; if (!heart) return; const s = heart.state; keep = { cut: s.cut, depth: s.depth, layer: s.layer, rate: s.rate, m: s.m }; heart.dispose(); heart = null; const c = $('canvas'); c.replaceWith(c.cloneNode(false)); $('.h3-lines').replaceChildren();
}
function load() {
  if (heart || loading || !shown(root)) return loading; const my = ++job, w = $('.h3-wait'); w.hidden = false; w.textContent = 'Đang tải trái tim 3D…';
  loading = (async () => {
    try {
      const { createHeart } = await import('./scene.js');
      if (my !== job) return; const canvas = $('canvas'); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (my !== job || !heart) return; close(); fail('Trình duyệt vừa thu hồi bộ nhớ đồ họa của mô hình.'); });
      const h = await createHeart({ stage: stageEl, canvas, url: new URL('models/heart/heart.glb', document.baseURI).href, onPick: choose, onProgress: (k) => { if (my === job) w.textContent = `Đang tải trái tim 3D… ${Math.round(k * 100)}%`; },
        onFrame: (c) => { if (!heart) return; labels(); phase(phaseAt(c.m), c.volume); const r = $('[data-in=time]'); if (document.activeElement !== r || heart.state.playing) r.value = toBar(c.m); if (window.IMAT_ZOOM && window.IMAT_ZOOM.sync) window.IMAT_ZOOM.sync(); } });
      if (my !== job) { h.dispose(); canvas.replaceWith(canvas.cloneNode(false)); return; } heart = h;
      if (keep) { h.setRate(keep.rate); h.setLayer(keep.layer); h.setCut(keep.cut); h.setDepth(keep.depth); h.seek(keep.m); } else ui.resume = !calm.matches;
      w.hidden = true; heart.play(ui.resume); heart.select(ui.part); heart.resume(); sync();
    } catch (e) { if (my !== job) return; console.error('[heart-3d]', e); fail('Không mở được mô hình 3D. Kiểm tra mạng, hoặc trình duyệt đang tắt WebGL.'); }
    finally { if (my === job) loading = null; }
  })();
  return loading;
}
function fail(t) { const w = $('.h3-wait'); w.hidden = false; w.innerHTML = `${t}<button type="button" class="h3-btn" data-act="retry">Thử lại</button>`; }
function mount() {
  const slot = document.getElementById('heart3d-mount'); if (!slot || (root && slot.contains(root))) return; if (!root) build();
  slot.replaceChildren(root); if (heart) { heart.resume(); heart.play(ui.resume); sync(); } else load();
}
window.IMAT_HEART3D = { mount, get heart() { return heart; }, choose };
mount();
