// =============================================================================
// IMAT ARENA — diagram-zoom.js: lớp phủ phóng to dùng chung (IMAT_ZOOM)
// Khung hình được đưa hẳn ra <body> (position: fixed, z-index: 99999) nên luôn nằm trên
// thanh bên, thanh trên và các nút nổi, kể cả khi hình gốc nằm trong cột sticky.
//   IMAT_ZOOM.openStage()                       hình đang mở trong Phòng Mô Phỏng
//   IMAT_ZOOM.openNode({ node, title })         một khối HTML bất kỳ, đóng thì trả về chỗ cũ
//     own: { zoomBy, reset, percent, hint }    khối tự lo phóng/xoay (3D): nút +− gọi vào đây, không phóng bằng CSS
//   IMAT_ZOOM.openContent({ html, title, pages }) ảnh sơ đồ, trang sách
// Chụm 2 ngón / cuộn chuột / nút +− để phóng; kéo để di chuyển; Esc hoặc ✕ để đóng.
// =============================================================================
(function () {
  'use strict';
  if (window.IMAT_ZOOM) return;
  const MAX = 8, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const Z = { mode: '', el: null, view: null, target: null, k: 1, x: 0, y: 0, pages: false, back: null, focus: null, watch: null, resize: null, inert: [], onClose: null, own: null };

  const CSS = `
  .dz { position:fixed; inset:0; z-index:99999; display:flex; flex-direction:column; height:100vh; height:100dvh; background:var(--bg-primary, var(--bg-card)); background-color:var(--bg-card); color:var(--text-primary); overscroll-behavior:contain; -webkit-user-select:none; user-select:none; }
  .dz-bar { flex:none; display:flex; align-items:center; gap:8px; padding:max(8px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) 8px max(14px,env(safe-area-inset-left)); border-bottom:1px solid var(--border-color); }
  .dz-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; font-weight:700; }
  .dz-btn { min-width:44px; min-height:44px; padding:0 12px; border:1px solid var(--border-color); border-radius:10px; background:var(--bg-subtle, var(--bg-card)); color:var(--text-primary); font-size:18px; font-weight:700; line-height:1; } .dz-btn:focus-visible { outline:3px solid var(--accent); outline-offset:1px; }
  .dz-pct { min-width:62px; font:700 13px 'JetBrains Mono',monospace; } .dz-close { border-color:#DC2626; background:#DC2626; color:#fff; font-size:15px; white-space:nowrap; }
  .dz-body { flex:1; min-height:0; overflow:auto; -webkit-overflow-scrolling:touch; display:grid; grid-template-columns:minmax(0,1fr); align-content:start; gap:10px; padding:10px max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left)); }
  .dz-view { position:relative; overflow:hidden; border:1px solid var(--border-color); border-radius:12px; background:var(--anat-stage-bg, var(--bg-card)); touch-action:none; cursor:grab; height:100%; min-height:0; } .dz-view.is-drag { cursor:grabbing; }
  .dz-view.dz-own { touch-action:auto; cursor:default; }
  .dz-split { grid-auto-rows:max-content; }
  .dz-solo { align-content:stretch; grid-template-rows:minmax(0,1fr); overflow:hidden; }
  .dz .dz-target { display:block; width:100% !important; height:100% !important; max-width:none !important; max-height:none !important; min-height:0 !important; margin:0 !important; transform-origin:0 0; } .dz-smooth .dz-target { transition:transform .2s ease-out; }
  .dz-view.dz-paper { background:#fff; } .dz-pages .dz-target { height:auto !important; }
  .dz-fit { display:flex; align-items:center; justify-content:center; } .dz-fit img,.dz-fit svg { width:100%; height:100%; max-width:none; max-height:none; object-fit:contain; -webkit-user-drag:none; } .dz-pages .dz-target img { display:block; width:min(100%,920px); height:auto; margin:0 auto 12px; -webkit-user-drag:none; }
  .dz .anat-stage-card,.dz .anat-svg-frame { display:contents; } .dz .anat-zoom-btn { display:none; } .dz .anat-stage-head { margin:0; padding-bottom:6px; } .dz .anat-tooltip-bar { margin-top:0 !important; }
  .dz-split .dz-view { height:62vh; height:62dvh; order:-1; }
  @media (min-width:900px) { .dz-split { grid-template-columns:minmax(0,1fr) minmax(300px,360px); column-gap:16px; } .dz-split > .dz-host { display:contents; } .dz-split .dz-view { grid-column:1; grid-row:1 / span 40; position:sticky; top:0; height:calc(100vh - 86px); height:calc(100dvh - 86px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); } .dz-split .anat-stage-card > :not(.anat-svg-frame),.dz-split .anat-svg-frame > :not(.dz-view) { grid-column:2; min-width:0; } }
  .dz-host { display:contents; } .dz-hint { font-size:12px; color:var(--text-secondary); white-space:nowrap; } @media (max-width:899px) { .dz-hint { display:none; } .dz-bar { gap:6px; } .dz-pct { display:none; } }
  html.dz-open,html.dz-open body { overflow:hidden !important; }
  @media (prefers-reduced-motion:reduce) { .dz-smooth .dz-target { transition:none; } }
  `;
  const style = document.createElement('style'); style.id = 'dz-style'; style.textContent = CSS; document.head.appendChild(style);

  // ---------------------------------------------------------------------------
  // Phóng / di chuyển
  // ---------------------------------------------------------------------------
  function apply(smooth) {
    const { view, target } = Z; if (!view || !target) return;
    const w = view.clientWidth, h = view.clientHeight, ch = Z.pages ? Math.max(h, target.offsetHeight * Z.k) : h * Z.k;
    Z.x = clamp(Z.x, w - w * Z.k, 0); Z.y = clamp(Z.y, h - ch, 0);
    view.classList.toggle('dz-smooth', !!smooth);
    target.style.transform = `translate(${Z.x.toFixed(1)}px,${Z.y.toFixed(1)}px) scale(${Z.k.toFixed(4)})`;
    const pct = Z.el && Z.el.querySelector('.dz-pct'); if (pct) pct.textContent = `${Math.round(Z.k * 100)}%`;
    target.dispatchEvent(new CustomEvent('dz-scale', { detail: { scale: Z.k } }));
  }
  function zoomAt(k, px, py, smooth) { // giữ nguyên điểm dưới ngón tay / con trỏ
    const n = clamp(k, 1, MAX), r = n / Z.k; Z.x = px - (px - Z.x) * r; Z.y = py - (py - Z.y) * r; Z.k = n; apply(smooth);
  }
  const showOwn = () => { const p = Z.own && Z.el && Z.el.querySelector('.dz-pct'), t = p && `${Math.round(Z.own.percent() * 100)}%`; if (p && p.textContent !== t) p.textContent = t; };
  const zoomBy = (f) => { if (Z.own) Z.own.zoomBy(f); else zoomAt(Z.k * f, Z.view.clientWidth / 2, Z.view.clientHeight / 2, true); };
  const reset = (smooth) => { if (Z.own) { Z.own.reset(); return; } Z.k = 1; Z.x = 0; Z.y = 0; apply(smooth); };

  function gestures(view) {
    const pts = new Map(); let moved = false, from = null, pinch = null;
    const local = (e) => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const startPinch = () => { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: Z.k, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], x: Z.x, y: Z.y }; moved = true; };
    view.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!pts.size) moved = false;
      pts.set(e.pointerId, local(e)); from = [...local(e), Z.x, Z.y]; if (pts.size === 2) startPinch();
    });
    view.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return; const p = local(e); pts.set(e.pointerId, p);
      if (pts.size >= 2 && pinch) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = clamp((pinch.k * d) / pinch.d, 1, MAX), r = k / pinch.k;
        Z.k = k; Z.x = m[0] - (pinch.m[0] - pinch.x) * r; Z.y = m[1] - (pinch.m[1] - pinch.y) * r; apply(); return;
      }
      if (Z.k <= 1.001 && !Z.pages) return; // ở 100% nhường thao tác kéo cho chính mô phỏng
      if (!moved && Math.hypot(p[0] - from[0], p[1] - from[1]) < 7) return;
      if (!moved) { moved = true; try { view.setPointerCapture(e.pointerId); } catch (_) {} view.classList.add('is-drag'); }
      Z.x = from[2] + p[0] - from[0]; Z.y = from[3] + p[1] - from[1]; apply();
    });
    const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 1) { const p = [...pts.values()][0]; from = [p[0], p[1], Z.x, Z.y]; } if (!pts.size) view.classList.remove('is-drag'); };
    ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, end)); view.dzOff = () => ['pointerup', 'pointercancel'].forEach((t) => window.removeEventListener(t, end));
    view.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // kéo xong không tính là bấm
    view.addEventListener('dblclick', (e) => { const p = local(e); if (Z.k > 1.05) reset(true); else zoomAt(2.5, p[0], p[1], true); });
    view.addEventListener('wheel', (e) => { e.preventDefault(); if (Z.pages && !e.ctrlKey) { Z.x -= e.deltaX; Z.y -= e.deltaY; apply(); return; } const p = local(e); zoomAt(Z.k * Math.exp(-clamp(e.deltaY, -80, 80) * (e.ctrlKey ? 0.01 : 0.0025)), p[0], p[1]); }, { passive: false });
    ['gesturestart', 'gesturechange'].forEach((t) => view.addEventListener(t, (e) => e.preventDefault())); // Safari: chặn phóng cả trang
  }
  function setTarget(target, wrapInto) { // bọc hình vào khung nhìn có thể phóng
    if (Z.view && Z.view.dzOff) Z.view.dzOff(); if (Z.resize) Z.resize.disconnect();
    const view = document.createElement('div'); view.className = 'dz-view';
    if (wrapInto) wrapInto.appendChild(view); else target.replaceWith(view);
    view.appendChild(target); target.classList.add('dz-target'); Z.view = view; Z.target = target;
    if (Z.own) { view.classList.add('dz-own'); Z.resize = null; showOwn(); return; }
    gestures(view);
    Z.resize = new ResizeObserver(() => apply()); Z.resize.observe(view); apply();
  }

  // ---------------------------------------------------------------------------
  // Khung phủ
  // ---------------------------------------------------------------------------
  function keys(e) {
    if (!Z.el) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (e.key === 'Tab') { const f = [...Z.el.querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter((n) => n.getClientRects().length), a = document.activeElement, i = f.indexOf(a); if (f.length && (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
    if (!typing && (e.key === '+' || e.key === '=')) zoomBy(1.4); else if (!typing && e.key === '-') zoomBy(1 / 1.4); else if (!typing && e.key === '0') reset(true);
    if (!Z.el.contains(e.target)) e.stopImmediatePropagation(); // phím tắt của trang phía sau không chạy
  }
  function shell(title, split) {
    if (Z.el) close();
    const el = document.createElement('div'); el.className = 'dz anat-player'; el.id = 'diagram-zoom-overlay'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Phóng to: ${title}`);
    el.innerHTML = `<div class="dz-bar"><span class="dz-title"></span><span class="dz-hint">Chụm hoặc cuộn để phóng · kéo để di chuyển</span><button type="button" class="dz-btn" data-dz="out" aria-label="Thu nhỏ">−</button><button type="button" class="dz-btn dz-pct" data-dz="fit" aria-label="Về vừa khung">100%</button><button type="button" class="dz-btn" data-dz="in" aria-label="Phóng to">+</button><button type="button" class="dz-btn dz-close" data-dz="close" aria-label="Đóng (Esc)">✕ Đóng</button></div><div class="dz-body ${split ? 'dz-split' : 'dz-solo'}"><div class="dz-host"></div></div>`;
    el.querySelector('.dz-title').textContent = title;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-dz]'); if (b) ({ in: () => zoomBy(1.4), out: () => zoomBy(1 / 1.4), fit: () => reset(true), close })[b.dataset.dz](); });
    el.addEventListener('keydown', (e) => e.stopPropagation());
    Z.focus = document.activeElement; Z.el = el; Z.k = 1; Z.x = 0; Z.y = 0; Z.pages = false;
    Z.inert = [...document.body.children].filter((n) => !n.inert && !/^(SCRIPT|STYLE)$/.test(n.tagName)); Z.inert.forEach((n) => { n.inert = true; });
    document.body.appendChild(el); document.documentElement.classList.add('dz-open'); window.addEventListener('keydown', keys, true);
    el.querySelector('.dz-close').focus({ preventScroll: true });
    return el.querySelector('.dz-host');
  }
  function close() {
    if (!Z.el) return;
    const { el, mode, back, onClose } = Z; if (Z.watch) Z.watch.disconnect(); if (Z.resize) Z.resize.disconnect(); if (Z.view && Z.view.dzOff) Z.view.dzOff();
    window.removeEventListener('keydown', keys, true); document.documentElement.classList.remove('dz-open'); Z.inert.forEach((n) => { n.inert = false; });
    if (mode === 'node' && back) { const { node, mark } = back; node.classList.remove('dz-target'); node.style.transform = ''; if (mark.isConnected) mark.replaceWith(node); node.dispatchEvent(new CustomEvent('dz-scale', { detail: { scale: 1 } })); }
    const focus = Z.focus; Object.assign(Z, { mode: '', el: null, view: null, target: null, back: null, watch: null, resize: null, inert: [], onClose: null, own: null, focus: null });
    el.remove();
    if (mode === 'stage' && window.IMAT_ANATOMY_SIM) window.IMAT_ANATOMY_SIM.refresh(); // dựng lại hình ở chỗ cũ
    if (onClose) onClose();
    const f = focus && focus.isConnected ? focus : document.querySelector('.anat-zoom-btn'); if (f) f.focus({ preventScroll: true });
  }

  // Mô phỏng dựng lại HTML sau mỗi thao tác: mỗi lần có khung mới thì đưa khung đó vào lớp phủ
  function adopt() {
    const root = document.getElementById('anat-sim-root'); if (!root) { close(); return; }
    const card = root.querySelector('.anat-stage-card'); if (!card) return;
    const host = Z.el.querySelector('.dz-host'), body = Z.el.querySelector('.dz-body'), top = body.scrollTop;
    const svg = card.querySelector('.anat-svg-frame svg.anat-svg-canvas') || card.querySelector('.anat-svg-frame svg'); if (!svg) return;
    host.replaceChildren(card); setTarget(svg); body.scrollTop = top;
  }
  window.IMAT_ZOOM = {
    get isOpen() { return !!Z.el; },
    openStage() {
      const root = document.getElementById('anat-sim-root'); if (!root || !root.querySelector('.anat-stage-card svg')) return;
      const h = root.querySelector('h2'); shell(h ? h.textContent : 'Sơ đồ', true); Z.mode = 'stage'; adopt();
      if (Z.el) { Z.watch = new MutationObserver(() => { if (Z.mode === 'stage') adopt(); }); Z.watch.observe(document.body, { childList: true, subtree: true }); }
    },
    openNode({ node, title, onClose, own }) {
      const mark = document.createComment('dz'), host = shell(title || 'Sơ đồ', false);
      node.replaceWith(mark); Z.mode = 'node'; Z.back = { node, mark }; Z.onClose = onClose || null; Z.own = own || null; if (own && own.hint) Z.el.querySelector('.dz-hint').textContent = own.hint; setTarget(node, host);
    },
    openContent({ html, title, pages, onClose }) {
      const host = shell(title || 'Sơ đồ khoa học', false); Z.mode = 'content'; Z.pages = !!pages; Z.onClose = onClose || null;
      const box = document.createElement('div'); box.className = pages ? '' : 'dz-fit'; box.innerHTML = html; setTarget(box, host); Z.view.classList.add('dz-paper'); if (pages) Z.view.classList.add('dz-pages');
    },
    close, zoomBy, reset, sync: showOwn
  };
})();
