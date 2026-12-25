// Tăng cường giao diện, không chứa logic học: theme-color, dừng SMIL, cloze bằng bàn phím, mũi tên cuộn tab.
(function () {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let smilPaused = false;

  function themeColor() {
    const c = root.classList.contains('dark') ? '#161A20' : '#FCF9F2';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { if (m.content !== c) m.content = c; });
  }

  // animation-duration của CSS không dừng được <animateMotion>, phải gọi trên từng <svg>
  function smil() {
    const pause = root.classList.contains('lite-mode') || reduce.matches;
    if (!pause && !smilPaused) return;
    document.querySelectorAll('svg').forEach((svg) => {
      if (typeof svg.pauseAnimations !== 'function' || !svg.querySelector('animate, animateMotion, animateTransform')) return;
      if (pause) svg.pauseAnimations(); else svg.unpauseAnimations();
    });
    smilPaused = pause;
  }

  function cloze() {
    const on = document.querySelector('#micro-editorial-note-root.micro-cloze-masked');
    if (!on) return;
    on.querySelectorAll('strong:not([tabindex]), .micro-en-term:not([tabindex])').forEach((el) => {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Từ khóa đang che, nhấn Enter để mở');
    });
    on.querySelectorAll('.is-cloze-revealed[aria-label]').forEach((el) => el.removeAttribute('aria-label'));
  }
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const el = ev.target.closest?.('.micro-cloze-masked strong, .micro-cloze-masked .micro-en-term');
    if (!el) return;
    ev.preventDefault();
    ev.stopPropagation();
    el.click();
    el.setAttribute('aria-pressed', String(el.classList.contains('is-cloze-revealed')));
    if (el.classList.contains('is-cloze-revealed')) el.removeAttribute('aria-label');
  }, true);

  function tabArrows() {
    const tabs = document.querySelector('#anat-sim-root .anat-system-tabs');
    if (!tabs || tabs.parentElement.classList.contains('anat-tabs-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'anat-tabs-wrap';
    const btn = (dir, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'anat-tabs-nav';
      b.textContent = dir < 0 ? '‹' : '›';
      b.setAttribute('aria-label', label);
      b.onclick = () => tabs.scrollBy({ left: dir * tabs.clientWidth * 0.7, behavior: reduce.matches ? 'auto' : 'smooth' });
      return b;
    };
    const prev = btn(-1, 'Cuộn về các bài trước'), next = btn(1, 'Xem thêm bài');
    const sync = () => {
      prev.disabled = tabs.scrollLeft < 2;
      next.disabled = tabs.scrollLeft + tabs.clientWidth > tabs.scrollWidth - 2;
    };
    tabs.before(wrap);
    wrap.append(prev, tabs, next);
    tabs.addEventListener('scroll', sync, { passive: true });
    new ResizeObserver(sync).observe(tabs);
  }

  let queued = false;
  function run() {
    queued = false;
    themeColor();
    smil();
    cloze();
    tabArrows();
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  new MutationObserver(queue).observe(root, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  reduce.addEventListener?.('change', queue);
  queue();
})();
