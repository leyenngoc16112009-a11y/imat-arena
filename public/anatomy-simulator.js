// =============================================================================
// IMAT ARENA — ANATOMY & PHYSIOLOGY SIMULATOR
// Kiến trúc tách rời:
//   • ANATOMY_DATA  — kho dữ liệu giải phẫu (mỗi hệ cơ quan là 1 module độc lập)
//   • AnatomyPlayer — bộ điều khiển giao diện dùng chung cho mọi module
// Cắm thêm hệ cơ quan mới (từ file khác, nạp SAU file này):
//   window.ANATOMY_DATA.register({ id, code, shortTitle, title, subtitle, legend,
//     defaultPart, parts, quizPins, steps, stage(ctx), chart?(ctx), controls?(ctx), styles? });
//   AnatomyPlayer tự hiển thị module mới trong thanh chọn hệ cơ quan.
// Tương thích ngược: window.IMAT_ANATOMY_SIM === window.AnatomyPlayer
// (index.html gọi IMAT_ANATOMY_SIM.render / stopTimers / getMasteryStats).
// =============================================================================
(function () {
  'use strict';

  // ===========================================================================
  // 0. TIỆN ÍCH DÙNG CHUNG
  // ===========================================================================
  const STORAGE_KEY = 'imat_anatomy_mastery_v1';

  const PALETTE = {
    arterial: '#E11D48',
    venous: '#2563EB',
    nerve: '#EAB308',
    muscle: '#F43F5E',
    renal: '#92400E',
    accent: '#1D4E89',
    emerald: '#16A34A'
  };

  function safeLoad(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSave(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===========================================================================
  // 1. ANATOMY_DATA — KHO DỮ LIỆU GIẢI PHẪU (REGISTRY)
  // ===========================================================================
  const ANATOMY_DATA = (window.ANATOMY_DATA && Array.isArray(window.ANATOMY_DATA.modules))
    ? window.ANATOMY_DATA
    : { modules: [] };

  ANATOMY_DATA.register = function register(mod) {
    if (!mod || !mod.id || !mod.parts || !Array.isArray(mod.steps) || typeof mod.stage !== 'function') {
      if (window.console) console.warn('[ANATOMY_DATA] Module không hợp lệ, cần id, parts, steps, stage():', mod && mod.id);
      return false;
    }
    if (!Array.isArray(mod.quizPins)) mod.quizPins = Object.keys(mod.parts);
    if (!mod.defaultPart) mod.defaultPart = Object.keys(mod.parts)[0];
    const idx = ANATOMY_DATA.modules.findIndex((m) => m.id === mod.id);
    if (idx >= 0) ANATOMY_DATA.modules[idx] = mod;
    else ANATOMY_DATA.modules.push(mod);
    if (window.AnatomyPlayer && typeof window.AnatomyPlayer.refresh === 'function') {
      window.AnatomyPlayer.refresh();
    }
    return true;
  };

  ANATOMY_DATA.get = function get(id) {
    return ANATOMY_DATA.modules.find((m) => m.id === id) || null;
  };

  window.ANATOMY_DATA = ANATOMY_DATA;

  // ===========================================================================
  // 2. TRẠNG THÁI PLAYER (dùng chung cho mọi module)
  // ===========================================================================
  const simState = {
    systemId: 'heart',
    stepIdx: 0,
    lastRenderedStep: null,
    lastRenderedSystem: null,
    playing: false,
    timerId: null,
    selectedPart: 'lv',
    hoveredPart: null,
    mode: 'explore', // 'explore' | 'quiz'
    quizActivePinIdx: 0,
    quizAnswers: {}, // { pinIdx: { chosenId, correct } }
    quizFeedback: null,
    // Tham số sinh lý tương tác của từng module (thận, nơ-ron…)
    adhLevel: 1,
    aldoLevel: 1,
    stimMv: -48,
    stageZoom: false,
    mastery: safeLoad(STORAGE_KEY, {}) // { [systemId]: { bestScore, total, completed } }
  };

  // ===========================================================================
  // 3. ANATOMY KIT — HELPER SVG MÀ MỌI MODULE ĐỀU DÙNG ĐƯỢC
  // ===========================================================================
  function isQuizMode() {
    return simState.mode === 'quiz';
  }

  function partAttrs(partId, extraClass) {
    const isQuiz = isQuizMode();
    const isSel = !isQuiz && simState.selectedPart === partId;
    const cls = `anat-part ${isSel ? 'is-selected' : ''} ${extraClass || ''}`.trim();
    if (isQuiz) {
      return `class="${cls}"`;
    }
    return `class="${cls}" data-part="${partId}" tabindex="0" role="button" aria-label="${escHtml(partLabelFor(partId))}" onmouseenter="IMAT_ANATOMY_SIM.hoverPart('${partId}')" onmouseleave="IMAT_ANATOMY_SIM.leavePart()" onfocus="IMAT_ANATOMY_SIM.hoverPart('${partId}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();IMAT_ANATOMY_SIM.selectPart('${partId}')}" onclick="IMAT_ANATOMY_SIM.selectPart('${partId}')"`;
  }

  function partLabelFor(partId) {
    const mod = getSystem();
    const p = mod && mod.parts ? mod.parts[partId] : null;
    return p ? `${p.vi} (${p.en})` : partId;
  }

  function renderQuizPinsOverlay(sys) {
    if (!isQuizMode()) return '';
    return sys.quizPins
      .map((partId, idx) => {
        const part = sys.parts[partId];
        if (!part || !part.pin) return '';
        const { x, y } = part.pin;
        const ans = simState.quizAnswers[idx];
        const isActive = simState.quizActivePinIdx === idx;
        let fill = '#1E293B';
        const stroke = '#FFFFFF';
        let text = String(idx + 1);
        if (ans) {
          fill = ans.correct ? '#16A34A' : '#E11D48';
          text = ans.correct ? '✓' : '✕';
        } else if (isActive) {
          fill = '#1D4E89';
        }
        return `
          <g class="anat-quiz-pin ${isActive ? 'is-active' : ''}"
             onclick="IMAT_ANATOMY_SIM.selectQuizPin(${idx})"
             ondragover="IMAT_ANATOMY_SIM.handleDragOver(event)"
             ondrop="IMAT_ANATOMY_SIM.handleDrop(event, ${idx})"
             style="cursor:pointer;">
            ${isActive && !ans ? `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#1D4E89" stroke-width="2.2" stroke-dasharray="4 3" class="anat-pin-ring"/>` : ''}
            <circle cx="${x}" cy="${y}" r="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
            <text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF" font-family="JetBrains Mono, monospace">${text}</text>
          </g>
        `;
      })
      .join('');
  }

  function svgLabel(x, y, text, opts) {
    if (isQuizMode()) return '';
    const o = opts || {};
    const anchor = o.anchor || 'middle';
    const size = o.size || 10.5;
    const fill = o.fill || 'currentColor';
    const weight = o.weight || 700;
    const extra = o.cls ? `class="${o.cls}"` : '';
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra} pointer-events="none">${text}</text>`;
  }

  // Bộ công cụ truyền vào stage(ctx) của từng module
  const AnatomyKit = {
    PALETTE,
    escHtml,
    partAttrs,
    svgLabel,
    quizPins: renderQuizPinsOverlay,
    isQuiz: isQuizMode,
    state: simState
  };
  window.AnatomyKit = AnatomyKit;

  function getSystem(id) {
    const mods = ANATOMY_DATA.modules;
    return mods.find((s) => s.id === (id || simState.systemId)) || mods[0];
  }

  // ===========================================================================
  // 4. MODULE MẪU SỐ 1 — BIOLOGY 4.1: TIM & CHU TRÌNH TIM (HEART & CARDIAC CYCLE)
  // ===========================================================================
  (function registerHeartModule() {
    const OXY = '#E11D48';
    const DEOXY = '#2563EB';
    const NERVE = '#EAB308';

    // Góc xoay lá van (độ). Van nhĩ thất mở = lá van rủ vào thất; van bán nguyệt mở = lá van bật lên động mạch.
    const AV_OPEN = 62;
    const SEMI_OPEN = 72;

    // Trạng thái sân khấu của từng bước (dùng cho SVG, dòng chảy, van, dẫn truyền)
    const STAGE_STATES = [
      { av: 'open', semi: 'closed', squeeze: null, flows: ['svc', 'ivc', 'pv1', 'pv2', 'ra_rv', 'la_lv'], speed: 'slow', conduction: null, sound: null },
      { av: 'open', semi: 'closed', squeeze: 'atria', flows: ['ra_rv', 'la_lv', 'svc', 'ivc', 'pv1', 'pv2'], speed: 'fast', conduction: 'sa', sound: null },
      { av: 'closed', semi: 'open', squeeze: 'ventricles', flows: ['rv_pa', 'pa_r', 'pa_l', 'lv_ao', 'svc', 'ivc', 'pv1', 'pv2'], speed: 'fast', conduction: 'his', sound: 'S1' },
      { av: 'closed', semi: 'closed', squeeze: null, flows: ['svc', 'ivc', 'pv1', 'pv2'], speed: 'slow', conduction: null, sound: 'S2' }
    ];

    const HEART_STYLES = `
      .hv-heart .hv-flow { fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-dasharray: 7 9; opacity: 0.95; animation: hvFlow 1.6s linear infinite; }
      .hv-heart .hv-flow-fast { animation-duration: 0.7s; stroke-width: 3.1; }
      @keyframes hvFlow { to { stroke-dashoffset: -32; } }
      .hv-heart .hv-leaflet { transform-box: view-box; transform-origin: var(--hx) var(--hy); transform: rotate(var(--to)); animation: hvSwing 0.55s cubic-bezier(0.3, 0.7, 0.2, 1) both; }
      @keyframes hvSwing { from { transform: rotate(var(--from)); } to { transform: rotate(var(--to)); } }
      .hv-heart .hv-chamber { transform-box: fill-box; transform-origin: 50% 50%; }
      .hv-heart .hv-chamber.hv-squeeze { animation: hvSqueeze 0.9s ease-in-out infinite alternate; }
      .hv-heart .hv-chamber.hv-squeeze-strong { animation-duration: 0.7s; }
      @keyframes hvSqueeze { from { transform: scale(1); } to { transform: scale(0.93); } }
      .hv-heart .hv-cond-line { fill: none; stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 3 5; opacity: 0.35; }
      .hv-heart .hv-cond-line.is-live { opacity: 1; stroke-width: 2.8; animation: hvFlow 0.6s linear infinite; }
      .hv-heart .hv-node-ring { transform-box: fill-box; transform-origin: 50% 50%; animation: hvRing 1s ease-out infinite; }
      @keyframes hvRing { from { transform: scale(0.8); opacity: 1; } to { transform: scale(1.9); opacity: 0; } }
      .hv-heart .hv-lbl { font: 700 17px 'Be Vietnam Pro', sans-serif; fill: var(--text-primary); paint-order: stroke; stroke: var(--anat-stage-bg); stroke-width: 5px; stroke-linejoin: round; }
      .hv-heart .hv-lbl-in { font: 700 18px 'Be Vietnam Pro', sans-serif; fill: #FFFFFF; paint-order: stroke; stroke: rgba(15, 23, 42, 0.45); stroke-width: 4px; stroke-linejoin: round; }
      .hv-heart .hv-lbl-sm { font: 700 14px 'Be Vietnam Pro', sans-serif; fill: #0F172A; }
      .hv-heart .hv-lbl-sm-bg { fill: #FFFFFF; stroke: #94A3B8; stroke-width: 1; }
      .hv-heart .hv-lbl-nerve { font: 700 12.5px 'JetBrains Mono', monospace; fill: #713F12; }
      .hv-heart .hv-lbl-nerve-bg { fill: #FEF9C3; stroke: #CA8A04; stroke-width: 1; }
      .hv-heart .hv-sound-box { fill: var(--bg-card); stroke: var(--sem-trap, #E11D48); stroke-width: 2; animation: hvPulse 0.9s ease-out 1; }
      .hv-heart .hv-sound-big { font: 600 17px 'JetBrains Mono', monospace; fill: var(--text-primary); }
      .hv-heart .hv-sound-sub { font: 500 12px 'Be Vietnam Pro', sans-serif; fill: var(--text-secondary); }
      @keyframes hvPulse { 0% { stroke-width: 7; } 100% { stroke-width: 2; } }
      .hv-heart .anat-part.is-selected > path:not([stroke="transparent"]),
      .hv-heart .anat-part.is-selected .hv-leaflet path { stroke: var(--accent) !important; stroke-width: 3.2px; }
      .hv-heart .anat-part.is-selected.hv-valve .hv-leaflet path { stroke-width: 5px; }
      .hv-heart .anat-part:focus-visible { outline: none; }
      .hv-heart .anat-part:focus-visible > path { stroke: var(--accent); stroke-width: 3px; }
      .hv-wiggers { color: var(--text-primary); }
      .hv-wiggers-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 14px; margin-bottom: 4px; }
      .hv-wiggers-title { font-size: 12.5px; font-weight: 600; }
      .hv-wiggers-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11px; color: var(--text-secondary); }
      .hv-wiggers-legend b { font-weight: 600; color: var(--text-primary); }
      .hv-wiggers-legend i { display: inline-block; width: 14px; height: 3px; border-radius: 2px; margin-right: 5px; vertical-align: middle; }
      .hv-wiggers-legend i.is-dash { height: 0; border-top: 2px dashed; background: none !important; }
      .hv-wiggers .hv-band { fill: transparent; cursor: pointer; }
      .hv-wiggers .hv-band:hover { fill: var(--bg-subtle); }
      .hv-wiggers .hv-band.is-active { fill: var(--accent-soft); }
      .hv-wiggers .hv-band-num { font: 600 12px 'JetBrains Mono', monospace; fill: var(--text-tertiary, #94A3B8); pointer-events: none; }
      .hv-wiggers .hv-band-num.is-active { fill: var(--accent); }
      .hv-wiggers .hv-grid { stroke: var(--border-color); stroke-width: 1; }
      .hv-wiggers .hv-axis { font: 500 11px 'JetBrains Mono', monospace; fill: var(--text-secondary); }
      .hv-wiggers .hv-curve { fill: none; stroke-width: 2.2; stroke-linejoin: round; pointer-events: none; }
      .hv-wiggers .hv-curve-lv { stroke-width: 2.6; }
      .hv-wiggers .hv-curve-ao { stroke: var(--text-secondary); stroke-dasharray: 5 4; }
      .hv-wiggers .hv-sound-line { stroke: var(--text-tertiary, #94A3B8); stroke-width: 1; stroke-dasharray: 2 3; }
      .hv-wiggers .hv-sound-line.is-active { stroke: var(--sem-trap, #E11D48); stroke-width: 1.6; stroke-dasharray: none; }
      .hv-wiggers .hv-sound-tag { font: 600 12px 'JetBrains Mono', monospace; fill: var(--text-secondary); }
      .hv-wiggers .hv-sound-tag.is-active { fill: var(--sem-trap, #E11D48); }
      .hv-wiggers .hv-sweep { stroke: var(--accent); stroke-width: 1.5; opacity: 0.8; pointer-events: none; }
      @media (prefers-reduced-motion: reduce) {
        .hv-heart .hv-flow, .hv-heart .hv-chamber.hv-squeeze, .hv-heart .hv-cond-line.is-live, .hv-heart .hv-node-ring { animation: none !important; }
        .hv-heart .hv-leaflet { animation: none !important; }
      }
    `;

    // Khoảng thời gian của từng bước trên Wiggers (giây, chu kỳ 0,83 s ≈ 72 nhịp/phút)
    const BANDS = [[0, 0.35], [0.35, 0.45], [0.45, 0.75], [0.75, 0.83]];
    const T_CYCLE = 0.83;

    const FLOW_PATHS = {
      svc: 'M 188 44 L 190 196',
      ivc: 'M 167 534 L 172 306',
      pv1: 'M 546 193 C 514 197 486 204 458 212',
      pv2: 'M 546 283 C 514 279 486 272 458 264',
      ra_rv: 'M 204 236 C 214 286 222 322 232 362 C 242 398 262 428 288 450',
      la_lv: 'M 420 230 C 416 280 412 320 406 360 C 400 400 386 428 372 444',
      rv_pa: 'M 290 430 C 291 350 290 270 292 214 C 294 168 300 140 304 128',
      pa_r: 'M 296 134 C 252 133 196 136 146 142',
      pa_l: 'M 312 128 C 364 120 432 118 494 124',
      lv_ao: 'M 380 426 C 362 378 350 320 344 244 C 340 186 340 128 350 96 C 366 64 414 58 440 84 C 448 104 446 200 446 292'
    };
    const FLOW_COLOR = {
      svc: DEOXY, ivc: DEOXY, ra_rv: DEOXY, rv_pa: DEOXY, pa_r: DEOXY, pa_l: DEOXY,
      pv1: OXY, pv2: OXY, la_lv: OXY, lv_ao: OXY
    };

    function leaflet(hx, hy, tx, ty, from, to, color, width) {
      return `<g class="hv-leaflet" style="--hx:${hx}px;--hy:${hy}px;--from:${from}deg;--to:${to}deg;">
          <path d="M ${hx} ${hy} Q ${(hx + tx) / 2} ${(hy + ty) / 2 + 3} ${tx} ${ty}" stroke="${color}" stroke-width="${width || 4.2}" stroke-linecap="round" fill="none"/>
        </g>`;
    }

    // Cặp lá van: hinge trái → đầu lá hướng phải; hinge phải → đầu lá hướng trái
    function valvePair(id, a, b, openAngle, isOpen, wasOpen, opts) {
      const o = opts || {};
      const midX = (a[0] + b[0]) / 2;
      const midY = (a[1] + b[1]) / 2;
      const sign = o.semilunar ? -1 : 1; // AV mở xuống (thất); bán nguyệt mở lên (động mạch)
      const toL = isOpen ? sign * openAngle : 0;
      const toR = isOpen ? -sign * openAngle : 0;
      const fromL = wasOpen ? sign * openAngle : 0;
      const fromR = wasOpen ? -sign * openAngle : 0;
      const color = o.color || '#FFF7ED';
      return `
        <g ${partAttrs(id, 'hv-valve')}>
          <path d="M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}" stroke="transparent" stroke-width="22" stroke-linecap="round" fill="none"/>
          <circle cx="${a[0]}" cy="${a[1]}" r="3.4" fill="#7F1D1D"/>
          <circle cx="${b[0]}" cy="${b[1]}" r="3.4" fill="#7F1D1D"/>
          ${leaflet(a[0], a[1], midX - 1, midY, fromL, toL, color, o.width)}
          ${leaflet(b[0], b[1], midX + 1, midY, fromR, toR, color, o.width)}
        </g>`;
    }

    function flowLine(key, speed) {
      return `<path d="${FLOW_PATHS[key]}" class="hv-flow hv-flow-${speed}" stroke="${FLOW_COLOR[key] === OXY ? '#FFE4E6' : '#DBEAFE'}" marker-end="url(#hv-arrow-${FLOW_COLOR[key] === OXY ? 'o' : 'd'})"/>`;
    }

    function stage(ctx) {
      const { module: sys, stepIdx, prevStepIdx } = ctx;
      const st = STAGE_STATES[stepIdx] || STAGE_STATES[0];
      const prev = STAGE_STATES[prevStepIdx == null ? stepIdx : prevStepIdx] || st;
      const quiz = AnatomyKit.isQuiz();
      const sqA = st.squeeze === 'atria' ? 'hv-squeeze' : '';
      const sqV = st.squeeze === 'ventricles' ? 'hv-squeeze hv-squeeze-strong' : '';
      const condSA = st.conduction === 'sa';
      const condHis = st.conduction === 'his';

      // Nhãn chú thích: chữ lớn; nhãn van & nút dẫn truyền có nền dạng thẻ để dễ đọc trên nền màu
      const L = (x, y, t, cls, anchor) => {
        if (quiz) return '';
        const a = anchor || 'middle';
        const pill = cls === 'hv-lbl-sm' || cls === 'hv-lbl-nerve';
        if (!pill) return `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}" pointer-events="none">${t}</text>`;
        const fs = cls === 'hv-lbl-sm' ? 14 : 12.5;
        const w = Math.round(t.length * fs * 0.66 + 20);
        const h = Math.round(fs + 10);
        const x0 = a === 'end' ? x - w : a === 'start' ? x : x - w / 2;
        const tx = x0 + w / 2;
        return `<g pointer-events="none" class="${cls}-wrap"><rect x="${x0}" y="${y - fs - 2}" width="${w}" height="${h}" rx="${h / 2}" class="${cls}-bg"/><text x="${tx}" y="${y + 1}" text-anchor="middle" class="${cls}">${t}</text></g>`;
      };

      return `
      <svg viewBox="116 2 478 558" class="anat-svg-canvas hv-heart w-full h-auto select-none" role="img" aria-label="Sơ đồ giải phẫu tim bốn ngăn và chu trình tim, bước ${stepIdx + 1}">
        <defs>
          <linearGradient id="hv-oxy" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FB7185"/>
            <stop offset="55%" stop-color="${OXY}"/>
            <stop offset="100%" stop-color="#9F1239"/>
          </linearGradient>
          <linearGradient id="hv-deoxy" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#60A5FA"/>
            <stop offset="55%" stop-color="${DEOXY}"/>
            <stop offset="100%" stop-color="#1E3A8A"/>
          </linearGradient>
          <linearGradient id="hv-oxy-v" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#BE123C"/>
            <stop offset="45%" stop-color="#FB7185"/>
            <stop offset="100%" stop-color="#9F1239"/>
          </linearGradient>
          <linearGradient id="hv-deoxy-v" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1D4ED8"/>
            <stop offset="45%" stop-color="#60A5FA"/>
            <stop offset="100%" stop-color="#1E3A8A"/>
          </linearGradient>
          <linearGradient id="hv-muscle" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stop-color="#F6C7C3"/>
            <stop offset="60%" stop-color="#E79A97"/>
            <stop offset="100%" stop-color="#C96F6F"/>
          </linearGradient>
          <radialGradient id="hv-sheen" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
          </radialGradient>
          <marker id="hv-arrow-o" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 9 5 L 0 9 z" fill="#FFE4E6"/></marker>
          <marker id="hv-arrow-d" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 1 L 9 5 L 0 9 z" fill="#DBEAFE"/></marker>
        </defs>

        <!-- LỚP SAU: tĩnh mạch phổi, động mạch chủ, động mạch phổi phải, tĩnh mạch chủ dưới -->
        <g ${partAttrs('pulm_veins')}>
          <path d="M 460 200 C 490 196 520 190 550 186 L 550 201 C 520 205 490 211 462 215 Z" fill="url(#hv-oxy-v)"/>
          <path d="M 460 262 C 490 266 520 272 550 276 L 550 291 C 520 287 490 281 460 277 Z" fill="url(#hv-oxy-v)"/>
        </g>

        <g ${partAttrs('aorta')}>
          <path d="M 366 50 C 364 38 362 26 360 14 L 374 14 C 376 26 378 38 379 49 Z" fill="url(#hv-oxy-v)"/>
          <path d="M 388 46 C 389 34 390 24 391 12 L 405 12 C 404 24 403 34 401 46 Z" fill="url(#hv-oxy-v)"/>
          <path d="M 412 48 C 416 38 420 28 424 18 L 437 22 C 433 32 428 42 424 52 Z" fill="url(#hv-oxy-v)"/>
          <path d="M 328 246 L 326 132 C 324 80 352 46 392 46 C 434 46 458 78 458 122 L 458 312 L 434 312 L 434 124 C 434 92 416 72 392 72 C 368 72 352 92 354 130 L 356 246 Z" fill="url(#hv-oxy)"/>
          <path d="M 336 230 L 334 136 C 333 96 352 62 384 56" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>

        <g ${partAttrs('vena_cava')}>
          <path d="M 150 548 C 152 470 154 380 158 294 L 190 298 C 188 380 186 470 184 548 Z" fill="url(#hv-deoxy-v)"/>
        </g>

        <!-- CƠ TIM (MYOCARDIUM) -->
        <path d="M 172 168 C 140 176 126 218 133 258 C 139 300 156 330 172 350 C 202 410 262 472 332 508 C 392 482 452 420 474 345 C 490 290 488 228 468 192 C 452 164 414 150 378 158 C 350 150 318 148 290 152 C 255 148 205 150 172 168 Z" fill="url(#hv-muscle)" stroke="#B45B5B" stroke-width="1.4"/>
        <path d="M 172 168 C 140 176 126 218 133 258 C 139 300 156 330 172 350 C 202 410 262 472 332 508 C 392 482 452 420 474 345 C 490 290 488 228 468 192 C 452 164 414 150 378 158 C 350 150 318 148 290 152 C 255 148 205 150 172 168 Z" fill="url(#hv-sheen)" pointer-events="none"/>
        <!-- Rãnh liên thất trước (động mạch vành) -->
        <path d="M 318 162 C 326 250 330 360 334 500" stroke="#B45B5B" stroke-opacity="0.35" stroke-width="2" fill="none" stroke-dasharray="2 5" pointer-events="none"/>

        <!-- TĨNH MẠCH CHỦ TRÊN (đổ vào nhĩ phải từ trên) -->
        <g ${partAttrs('vena_cava')}>
          <path d="M 168 36 C 170 90 171 140 173 200 L 208 196 C 206 140 205 90 204 36 Z" fill="url(#hv-deoxy-v)"/>
        </g>

        <!-- BUỒNG TIM -->
        <g class="hv-chamber ${sqA}" ${partAttrs('ra')}>
          <path d="M 180 190 C 160 200 151 230 157 260 C 163 290 190 306 226 302 C 246 298 254 276 251 250 C 248 220 238 196 214 187 C 200 183 189 185 180 190 Z" fill="url(#hv-deoxy)"/>
        </g>
        <g class="hv-chamber ${sqA}" ${partAttrs('la')}>
          <path d="M 378 196 C 400 176 440 176 460 199 C 476 219 475 256 458 279 C 440 299 405 301 388 291 C 374 281 370 251 372 226 Z" fill="url(#hv-oxy)"/>
        </g>
        <g class="hv-chamber ${sqV}" ${partAttrs('rv')}>
          <path d="M 192 330 C 208 386 254 440 306 470 C 312 440 302 400 300 360 C 298 300 302 250 306 208 L 278 204 C 272 240 266 288 254 314 C 236 326 212 326 192 330 Z" fill="url(#hv-deoxy)"/>
        </g>
        <g class="hv-chamber ${sqV}" ${partAttrs('lv')}>
          <path d="M 330 234 L 356 234 C 358 262 362 290 372 312 L 430 312 C 445 318 444 330 440 340 C 432 380 400 420 366 454 C 356 464 346 458 347 442 C 349 400 344 330 330 234 Z" fill="url(#hv-oxy)"/>
        </g>

        <!-- DÒNG MÁU (nét đứt chuyển động) -->
        <g class="hv-flows" pointer-events="none">
          ${st.flows.map((k) => flowLine(k, st.speed)).join('')}
        </g>

        <!-- ĐỘNG MẠCH PHỔI (thân + nhánh phải/trái, nằm phía trước) -->
        <g ${partAttrs('pulm_artery')}>
          <path d="M 296 124 C 252 122 196 124 140 132 L 140 150 C 196 143 252 141 300 143 Z" fill="url(#hv-deoxy-v)"/>
          <path d="M 310 120 C 352 110 424 106 500 115 L 500 134 C 424 127 356 131 316 142 Z" fill="url(#hv-deoxy-v)"/>
          <path d="M 276 208 C 272 172 276 142 292 120 L 320 120 C 316 150 310 180 308 210 Z" fill="url(#hv-deoxy)"/>
          <path d="M 284 196 C 283 168 288 142 300 126" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>
        ${st.flows.includes('rv_pa') ? `<g class="hv-flows" pointer-events="none">${flowLine('pa_r', st.speed)}${flowLine('pa_l', st.speed)}</g>` : ''}

        <!-- VAN TIM (lá van xoay đóng/mở theo pha) -->
        ${valvePair('tricuspid', [196, 318], [248, 312], AV_OPEN, st.av === 'open', prev.av === 'open')}
        ${valvePair('mitral', [384, 306], [436, 306], AV_OPEN, st.av === 'open', prev.av === 'open')}
        ${valvePair('pulm_valve', [279, 204], [306, 208], SEMI_OPEN, st.semi === 'open', prev.semi === 'open', { semilunar: true, width: 3.6 })}
        ${valvePair('aortic_valve', [330, 234], [356, 234], SEMI_OPEN, st.semi === 'open', prev.semi === 'open', { semilunar: true, width: 3.6 })}

        <!-- HỆ DẪN TRUYỀN ĐIỆN TIM -->
        <g class="hv-conduction ${condSA || condHis ? 'is-on' : ''}" pointer-events="none">
          <path d="M 206 198 C 262 182 330 176 404 204" class="hv-cond-line ${condSA ? 'is-live' : ''}" stroke="${NERVE}"/>
          <path d="M 262 306 L 304 332 L 318 420 L 330 482" class="hv-cond-line ${condHis ? 'is-live' : ''}" stroke="${NERVE}"/>
          <path d="M 318 420 C 292 444 252 424 222 382" class="hv-cond-line ${condHis ? 'is-live' : ''}" stroke="${NERVE}"/>
          <path d="M 322 444 C 362 462 412 432 440 380" class="hv-cond-line ${condHis ? 'is-live' : ''}" stroke="${NERVE}"/>
          <circle cx="206" cy="198" r="6" fill="${NERVE}" stroke="#713F12" stroke-width="1.2"/>
          ${condSA ? '<circle cx="206" cy="198" r="10" fill="none" stroke="#EAB308" stroke-width="2" class="hv-node-ring"/>' : ''}
          <circle cx="262" cy="306" r="5" fill="${NERVE}" stroke="#713F12" stroke-width="1.2"/>
          ${condHis ? '<circle cx="262" cy="306" r="9" fill="none" stroke="#EAB308" stroke-width="2" class="hv-node-ring"/>' : ''}
        </g>

        <!-- NHÃN (ẩn trong chế độ tự kiểm tra) -->
        ${L(186, 26, 'TM chủ trên', 'hv-lbl')}
        ${L(124, 556, 'TM chủ dưới', 'hv-lbl', 'start')}
        ${L(466, 96, 'ĐM chủ', 'hv-lbl', 'start')}
        ${L(504, 156, 'ĐM phổi', 'hv-lbl', 'start')}
        ${L(588, 246, 'TM phổi', 'hv-lbl', 'end')}
        ${L(204, 252, 'Nhĩ phải', 'hv-lbl-in')}
        ${L(250, 392, 'Thất phải', 'hv-lbl-in')}
        ${L(446, 262, 'Nhĩ trái', 'hv-lbl-in')}
        ${L(394, 396, 'Thất trái', 'hv-lbl-in')}
        ${L(212, 352, 'Van ba lá', 'hv-lbl-sm')}
        ${L(412, 340, 'Van hai lá', 'hv-lbl-sm')}
        ${L(272, 190, 'Van ĐMP', 'hv-lbl-sm', 'end')}
        ${L(352, 224, 'Van ĐMC', 'hv-lbl-sm', 'start')}
        ${L(196, 226, 'Nút SA', 'hv-lbl-nerve', 'end')}
        ${L(296, 296, 'Nút AV', 'hv-lbl-nerve', 'start')}
        ${st.sound ? `<g class="hv-sound" pointer-events="none">
            <rect x="456" y="480" width="132" height="52" rx="9" class="hv-sound-box"/>
            <text x="522" y="502" text-anchor="middle" class="hv-sound-big">${st.sound === 'S1' ? 'S1 · "Lubb"' : 'S2 · "Dupp"'}</text>
            <text x="522" y="521" text-anchor="middle" class="hv-sound-sub">${st.sound === 'S1' ? 'van nhĩ thất đóng' : 'van bán nguyệt đóng'}</text>
          </g>` : ''}

        ${renderQuizPinsOverlay(sys)}
      </svg>`;
    }

    // ---------------- Wiggers diagram thu gọn ----------------
    function smoothPath(pts) {
      if (pts.length < 2) return '';
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      }
      return d;
    }

    function chart(ctx) {
      const X0 = 46, X1 = 548, Y0 = 150, YT = 22, PMAX = 130;
      const tx = (t) => X0 + (t / T_CYCLE) * (X1 - X0);
      const py = (p) => Y0 - (p / PMAX) * (Y0 - YT);
      const map = (arr) => arr.map(([t, p]) => [tx(t), py(p)]);
      const LV = [[0, 4], [0.12, 5], [0.24, 6], [0.35, 7], [0.4, 11], [0.45, 9], [0.475, 34], [0.5, 82], [0.55, 112], [0.6, 120], [0.67, 115], [0.75, 98], [0.78, 40], [0.81, 9], [0.83, 4]];
      const AO = [[0, 96], [0.15, 90], [0.3, 85], [0.45, 80], [0.5, 82], [0.55, 112], [0.6, 120], [0.67, 116], [0.75, 100], [0.762, 94], [0.78, 99], [0.83, 96]];
      const LA = [[0, 6], [0.2, 7], [0.35, 8], [0.4, 12], [0.45, 7], [0.475, 10], [0.5, 5], [0.62, 9], [0.75, 15], [0.79, 12], [0.83, 6]];
      const band = BANDS[ctx.stepIdx] || BANDS[0];
      const bx0 = tx(band[0]), bx1 = tx(band[1]);
      const s1 = tx(0.46), s2 = tx(0.755);
      const names = ['1', '2', '3', '4'];
      return `
        <div class="hv-wiggers">
          <div class="hv-wiggers-head">
            <span class="hv-wiggers-title">Wiggers diagram thu gọn</span>
            <span class="hv-wiggers-legend">
              <span><i style="background:${OXY}"></i>Thất trái (<b>left ventricle</b>)</span>
              <span><i class="is-dash" style="border-color:var(--text-secondary)"></i>Động mạch chủ (<b>aorta</b>)</span>
              <span><i style="background:${DEOXY}"></i>Nhĩ trái (<b>left atrium</b>)</span>
            </span>
          </div>
          <svg viewBox="0 0 560 196" class="w-full h-auto" role="img" aria-label="Biểu đồ Wiggers: áp suất thất trái, động mạch chủ, nhĩ trái và thời điểm tiếng tim S1, S2">
            ${BANDS.map((b, i) => `<rect x="${tx(b[0]).toFixed(1)}" y="${YT - 8}" width="${(tx(b[1]) - tx(b[0])).toFixed(1)}" height="${Y0 - YT + 8}" class="${i === ctx.stepIdx ? 'hv-band is-active' : 'hv-band'}" onclick="IMAT_ANATOMY_SIM.goStep(${i})"/>
              <text x="${((tx(b[0]) + tx(b[1])) / 2).toFixed(1)}" y="${YT - 0}" text-anchor="middle" class="hv-band-num ${i === ctx.stepIdx ? 'is-active' : ''}">${names[i]}</text>`).join('')}
            ${[0, 40, 80, 120].map((p) => `<line x1="${X0}" x2="${X1}" y1="${py(p).toFixed(1)}" y2="${py(p).toFixed(1)}" class="hv-grid"/><text x="${X0 - 6}" y="${(py(p) + 3.5).toFixed(1)}" text-anchor="end" class="hv-axis">${p}</text>`).join('')}
            <text x="12" y="${((Y0 + YT) / 2).toFixed(1)}" transform="rotate(-90 12 ${((Y0 + YT) / 2).toFixed(1)})" text-anchor="middle" class="hv-axis">mmHg</text>
            <path d="${smoothPath(map(AO))}" class="hv-curve hv-curve-ao"/>
            <path d="${smoothPath(map(LA))}" class="hv-curve" stroke="${DEOXY}"/>
            <path d="${smoothPath(map(LV))}" class="hv-curve hv-curve-lv" stroke="${OXY}"/>
            <line x1="${s1.toFixed(1)}" x2="${s1.toFixed(1)}" y1="${YT - 8}" y2="${Y0 + 6}" class="hv-sound-line ${ctx.stepIdx === 2 ? 'is-active' : ''}"/>
            <line x1="${s2.toFixed(1)}" x2="${s2.toFixed(1)}" y1="${YT - 8}" y2="${Y0 + 6}" class="hv-sound-line ${ctx.stepIdx === 3 ? 'is-active' : ''}"/>
            <text x="${s1.toFixed(1)}" y="${Y0 + 22}" text-anchor="middle" class="hv-sound-tag ${ctx.stepIdx === 2 ? 'is-active' : ''}">S1 Lubb</text>
            <text x="${s2.toFixed(1)}" y="${Y0 + 22}" text-anchor="middle" class="hv-sound-tag ${ctx.stepIdx === 3 ? 'is-active' : ''}">S2 Dupp</text>
            <line x1="${bx0.toFixed(1)}" x2="${bx0.toFixed(1)}" y1="${YT - 8}" y2="${Y0}" class="hv-sweep">
              <animate attributeName="x1" from="${bx0.toFixed(1)}" to="${bx1.toFixed(1)}" dur="2.6s" repeatCount="indefinite"/>
              <animate attributeName="x2" from="${bx0.toFixed(1)}" to="${bx1.toFixed(1)}" dur="2.6s" repeatCount="indefinite"/>
            </line>
            <text x="${X0}" y="192" class="hv-axis">0 s</text>
            <text x="${X1}" y="192" text-anchor="end" class="hv-axis">0,83 s · 1 chu kỳ ≈ 72 nhịp/phút</text>
          </svg>
        </div>`;
    }

    ANATOMY_DATA.register({
      id: 'heart',
      code: 'Bio 4.1',
      shortTitle: 'Hệ Tuần hoàn',
      title: 'Tim & Chu trình tim (Heart & Cardiac Cycle)',
      subtitle: 'Tim bốn ngăn, van tim đóng/mở theo áp suất, dòng máu và tiếng tim Lubb – Dupp',
      accentColor: OXY,
      defaultPart: 'lv',
      legend: [
        { color: OXY, label: 'Máu giàu O₂' },
        { color: DEOXY, label: 'Máu nghèo O₂' },
        { color: NERVE, label: 'Hệ dẫn truyền điện tim' }
      ],
      parts: {
        vena_cava: {
          vi: 'Tĩnh mạch chủ trên & dưới', en: 'superior & inferior vena cava',
          role: 'Đưa máu nghèo O₂ từ nửa trên và nửa dưới cơ thể đổ thẳng vào tâm nhĩ phải. Chỗ đổ vào nhĩ không có van thật sự.',
          metrics: 'Áp suất ~2–6 mmHg · SpO₂ ~75%', pin: { x: 188, y: 80 }
        },
        ra: {
          vi: 'Tâm nhĩ phải', en: 'right atrium',
          role: 'Nhận máu nghèo O₂ từ tĩnh mạch chủ. Thành mỏng, chứa nút xoang nhĩ (SA node) – máy tạo nhịp tự nhiên của tim.',
          metrics: 'Áp suất 0–8 mmHg', pin: { x: 204, y: 262 }
        },
        tricuspid: {
          vi: 'Van ba lá', en: 'tricuspid valve',
          role: 'Van nhĩ thất bên phải gồm 3 lá, được giữ bởi dây chằng (chordae tendineae) và cơ nhú. Mở trong tâm trương, đóng khi tâm thất co.',
          metrics: 'Đóng ➔ góp phần tạo S1 "Lubb"', pin: { x: 222, y: 316 }
        },
        rv: {
          vi: 'Tâm thất phải', en: 'right ventricle',
          role: 'Bơm máu nghèo O₂ lên phổi qua động mạch phổi (tuần hoàn phổi). Thành mỏng vì chỉ cần thắng sức cản thấp của phổi.',
          metrics: 'Áp suất ~25/4 mmHg · Thành ~3–5 mm', pin: { x: 250, y: 404 }
        },
        pulm_valve: {
          vi: 'Van động mạch phổi', en: 'pulmonary valve',
          role: 'Van bán nguyệt 3 lá giữa tâm thất phải và động mạch phổi. Mở khi thất phải co, đóng khi thất giãn để chặn máu trào ngược.',
          metrics: 'Đóng ➔ góp phần tạo S2 "Dupp"', pin: { x: 292, y: 206 }
        },
        pulm_artery: {
          vi: 'Động mạch phổi', en: 'pulmonary artery',
          role: 'Đưa máu NGHÈO O₂ từ tâm thất phải lên hai phổi. Ở người trưởng thành, đây là động mạch duy nhất mang máu nghèo O₂.',
          metrics: 'Áp suất ~25/10 mmHg · SpO₂ ~75%', pin: { x: 226, y: 137 }
        },
        pulm_veins: {
          vi: 'Tĩnh mạch phổi', en: 'pulmonary veins',
          role: 'Bốn tĩnh mạch đưa máu GIÀU O₂ từ phổi về tâm nhĩ trái.',
          metrics: 'SpO₂ ~98% · Áp suất ~8 mmHg', pin: { x: 520, y: 238 }
        },
        la: {
          vi: 'Tâm nhĩ trái', en: 'left atrium',
          role: 'Nhận máu giàu O₂ từ tĩnh mạch phổi rồi chuyển xuống tâm thất trái qua van hai lá.',
          metrics: 'Áp suất 4–12 mmHg', pin: { x: 422, y: 256 }
        },
        mitral: {
          vi: 'Van hai lá', en: 'bicuspid / mitral valve',
          role: 'Van nhĩ thất bên trái, chỉ có 2 lá van. Ngăn máu trào ngược lên nhĩ trái khi tâm thất trái co mạnh.',
          metrics: 'Đóng ➔ tạo S1 "Lubb" (nghe rõ nhất ở mỏm tim)', pin: { x: 410, y: 306 }
        },
        lv: {
          vi: 'Tâm thất trái', en: 'left ventricle',
          role: 'Buồng có thành cơ dày nhất (~3 lần thất phải), tống máu giàu O₂ vào động mạch chủ để nuôi toàn cơ thể (tuần hoàn hệ thống).',
          metrics: 'Áp suất ~120/8 mmHg · Thành ~10–15 mm', pin: { x: 392, y: 410 }
        },
        aortic_valve: {
          vi: 'Van động mạch chủ', en: 'aortic valve',
          role: 'Van bán nguyệt giữa tâm thất trái và động mạch chủ. Ngay phía trên van là lỗ xuất phát của hai động mạch vành.',
          metrics: 'Mở khi P thất trái > ~80 mmHg · Đóng ➔ S2', pin: { x: 343, y: 236 }
        },
        aorta: {
          vi: 'Động mạch chủ', en: 'aorta',
          role: 'Động mạch lớn và đàn hồi nhất. Nhận máu giàu O₂ từ thất trái và phân nhánh đi khắp cơ thể; thành đàn hồi giữ huyết áp trong tâm trương.',
          metrics: 'Áp suất ~120/80 mmHg', pin: { x: 392, y: 59 }
        }
      },
      quizPins: ['vena_cava', 'ra', 'tricuspid', 'rv', 'pulm_valve', 'pulm_artery', 'pulm_veins', 'la', 'mitral', 'lv', 'aortic_valve', 'aorta'],
      steps: [
        {
          short: 'Tâm trương toàn bộ',
          title: 'Bước 1: Tâm trương toàn bộ (ventricular diastole – passive filling)',
          tag: 'Van nhĩ thất MỞ · Van bán nguyệt ĐÓNG',
          mechanism: 'Cả bốn buồng tim đang giãn. Máu nghèo O₂ từ <b>tĩnh mạch chủ trên và dưới (superior &amp; inferior vena cava)</b> đổ về <b>tâm nhĩ phải (right atrium)</b>; máu giàu O₂ từ <b>tĩnh mạch phổi (pulmonary veins)</b> đổ về <b>tâm nhĩ trái (left atrium)</b>. Vì áp suất tâm nhĩ cao hơn tâm thất đang giãn, <b>van nhĩ thất (atrioventricular valves)</b> gồm <b>van ba lá (tricuspid valve)</b> và <b>van hai lá (bicuspid / mitral valve)</b> mở ra, còn <b>van bán nguyệt (semilunar valves)</b> đóng vì áp suất động mạch cao hơn tâm thất. Khoảng <b>70%</b> lượng máu chảy thụ động từ nhĩ xuống thất.',
          physiology: [
            ['Áp suất nhĩ trái', '~5–8 mmHg'],
            ['Áp suất thất trái', '~2–8 mmHg (thấp hơn nhĩ)'],
            ['Áp suất động mạch chủ', 'giảm dần ~95 → 80 mmHg'],
            ['Van nhĩ thất', 'MỞ', 'open'],
            ['Van bán nguyệt', 'ĐÓNG', 'closed'],
            ['Thể tích thất trái', '~50 → 85 mL (đổ đầy nhanh)'],
            ['ECG', 'đoạn TP đẳng điện']
          ],
          clinical: '<b>Động mạch vành (coronary arteries)</b> nhận phần lớn lưu lượng máu trong tâm trương, khi cơ tim giãn và không chèn ép mạch. Nhịp tim quá nhanh rút ngắn tâm trương nên làm giảm tưới máu cơ tim.',
          trap: 'Bẫy: cho rằng phần lớn máu xuống thất là nhờ tâm nhĩ co. Thực tế ~70% máu xuống thất <b>thụ động</b> ngay trong tâm trương; nhĩ co chỉ bổ sung ~30%. Ngoài ra, van tim đóng/mở hoàn toàn <b>thụ động theo chênh lệch áp suất (pressure gradient)</b>, không có cơ nào kéo van.'
        },
        {
          short: 'Tâm thu nhĩ',
          title: 'Bước 2: Tâm thu nhĩ (atrial systole)',
          tag: 'Nút SA phát xung · Sóng P · Đạt EDV',
          mechanism: '<b>Nút xoang nhĩ (sinoatrial node, SA node)</b> nằm ở thành tâm nhĩ phải, gần chỗ đổ của tĩnh mạch chủ trên, tự phát xung theo tính <b>tự động của cơ tim (myogenic)</b>. Sóng khử cực lan khắp hai tâm nhĩ (<b>sóng P (P wave)</b> trên ECG) làm hai tâm nhĩ co, đẩy nốt khoảng <b>30%</b> máu còn lại xuống tâm thất qua van nhĩ thất đang mở. Cuối pha này, tâm thất đạt <b>thể tích cuối tâm trương (end-diastolic volume, EDV)</b> ≈ 120 mL. Xung điện bị giữ chậm ~0,1 giây tại <b>nút nhĩ thất (atrioventricular node, AV node)</b>.',
          physiology: [
            ['Áp suất nhĩ trái', 'tăng lên ~10–12 mmHg (sóng a)'],
            ['Áp suất thất trái', '~10 mmHg'],
            ['Van nhĩ thất', 'MỞ', 'open'],
            ['Van bán nguyệt', 'ĐÓNG', 'closed'],
            ['Thể tích thất trái', '~120 mL (EDV)'],
            ['ECG', 'sóng P → đoạn PR'],
            ['Nhịp nút xoang', '60–100 lần/phút']
          ],
          clinical: 'Trong <b>rung nhĩ (atrial fibrillation)</b>, sóng P biến mất và mất phần ~30% máu do nhĩ co; máu ứ trong tâm nhĩ dễ tạo huyết khối gây đột quỵ.',
          trap: 'Bẫy: nghĩ rằng não ra lệnh cho tim đập. Tim có tính <b>tự động (myogenic)</b>, hệ thần kinh tự chủ chỉ điều chỉnh tần số. Đề cũng hay hỏi vai trò của sự chậm trễ tại <b>nút AV (AV node)</b>: giúp tâm nhĩ co xong trước khi tâm thất co.'
        },
        {
          short: 'Tâm thu thất & tống máu',
          title: 'Bước 3: Tâm thu thất đẳng tích & tống máu (ventricular systole)',
          tag: 'QRS · Van nhĩ thất đóng sập: S1 "Lubb" · Van bán nguyệt mở',
          mechanism: 'Xung đi từ nút AV qua <b>bó His (bundle of His)</b>, hai nhánh bó và <b>mạng Purkinje (Purkinje fibres)</b>, làm tâm thất co từ mỏm tim lên đáy tim (<b>phức bộ QRS (QRS complex)</b>). Áp suất thất vượt áp suất nhĩ ➔ <b>van nhĩ thất đóng sập</b>, tạo <b>tiếng tim thứ nhất (first heart sound, S1 – "Lubb")</b>. Trong pha <b>co đẳng tích (isovolumetric contraction)</b> mọi van đều đóng, thể tích không đổi còn áp suất tăng vọt. Khi áp suất thất trái vượt ~80 mmHg (thất phải vượt ~10 mmHg), <b>van bán nguyệt mở</b> và máu được tống vào <b>động mạch chủ (aorta)</b> và <b>động mạch phổi (pulmonary artery)</b>.',
          physiology: [
            ['Áp suất thất trái', '10 → đỉnh ~120 mmHg'],
            ['Áp suất thất phải', 'đỉnh ~25 mmHg'],
            ['Áp suất động mạch chủ', '80 → 120 mmHg'],
            ['Van nhĩ thất', 'ĐÓNG (S1)', 'closed'],
            ['Van bán nguyệt', 'MỞ khi P thất > P động mạch', 'open'],
            ['Thể tích nhát bóp', '~70 mL (EDV 120 − ESV 50)'],
            ['ECG', 'phức bộ QRS → đoạn ST']
          ],
          clinical: '<b>Hở van hai lá (mitral regurgitation)</b> làm máu phụt ngược lên nhĩ trái trong tâm thu thất, gây âm thổi toàn tâm thu. <b>Hẹp van động mạch chủ (aortic stenosis)</b> buộc thất trái tạo áp suất cao hơn, lâu dần gây phì đại thất trái.',
          trap: 'Bẫy kinh điển: tiếng tim sinh ra do <b>ĐÓNG van</b>, không phải mở van; S1 là lúc van nhĩ thất đóng. Bẫy thứ hai: hai tâm thất tống <b>cùng một thể tích nhát bóp</b> (~70 mL) dù áp suất <b>tâm thất trái (left ventricle)</b> cao gấp ~5 lần và thành dày gấp ~3 lần thất phải.'
        },
        {
          short: 'Giãn đẳng tích',
          title: 'Bước 4: Giãn đẳng tích (isovolumetric relaxation)',
          tag: 'Sóng T · Van bán nguyệt đóng sập: S2 "Dupp"',
          mechanism: 'Cơ thất tái cực (<b>sóng T (T wave)</b>) và bắt đầu giãn, áp suất trong thất tụt nhanh xuống dưới áp suất động mạch. Máu trong động mạch có xu hướng trào ngược về thất, đẩy <b>van bán nguyệt (semilunar valves)</b> gồm <b>van động mạch chủ (aortic valve)</b> và <b>van động mạch phổi (pulmonary valve)</b> <b>đóng sập</b>, tạo <b>tiếng tim thứ hai (second heart sound, S2 – "Dupp")</b> và khuyết <b>dicrotic notch</b> trên đường áp suất động mạch chủ. Van nhĩ thất vẫn đóng nên thể tích thất giữ nguyên ở <b>thể tích cuối tâm thu (end-systolic volume, ESV)</b> ≈ 50 mL. Khi áp suất thất tụt dưới áp suất nhĩ, van nhĩ thất mở và chu kỳ mới bắt đầu.',
          physiology: [
            ['Áp suất thất trái', '~100 → ~5 mmHg (tụt nhanh)'],
            ['Áp suất động mạch chủ', '~100 mmHg, có khuyết dicrotic'],
            ['Áp suất nhĩ trái', 'tăng dần (sóng v) do máu tĩnh mạch phổi đổ về'],
            ['Van nhĩ thất', 'ĐÓNG', 'closed'],
            ['Van bán nguyệt', 'ĐÓNG (S2)', 'closed'],
            ['Thể tích thất trái', '~50 mL (ESV)'],
            ['ECG', 'sóng T']
          ],
          clinical: 'Huyết áp <b>120/80 mmHg</b>: 120 là áp suất đỉnh tâm thu, 80 là áp suất tâm trương được duy trì nhờ <b>tính đàn hồi của động mạch chủ (aortic elasticity)</b> sau khi van động mạch chủ đóng.',
          trap: 'Bẫy: <b>động mạch phổi (pulmonary artery)</b> mang máu <b>nghèo O₂</b>, còn <b>tĩnh mạch phổi (pulmonary veins)</b> mang máu <b>giàu O₂</b>; động/tĩnh mạch được định nghĩa theo hướng máu rời/về tim, không theo nồng độ O₂. Nhớ thêm: S2 là lúc van bán nguyệt đóng, đánh dấu kết thúc tâm thu và bắt đầu tâm trương.'
        }
      ],
      stage,
      chart,
      styles: HEART_STYLES
    });

    // Chấm màu cho nút bộ phận: đỏ = máu giàu O₂, xanh = máu nghèo O₂
    const DOTS = {
      vena_cava: DEOXY, ra: DEOXY, tricuspid: DEOXY, rv: DEOXY, pulm_valve: DEOXY, pulm_artery: DEOXY,
      pulm_veins: OXY, la: OXY, mitral: OXY, lv: OXY, aortic_valve: OXY, aorta: OXY
    };
    const heartModule = ANATOMY_DATA.get('heart');
    if (heartModule) Object.keys(DOTS).forEach((k) => { if (heartModule.parts[k]) heartModule.parts[k].dot = DOTS[k]; });
  })();

  // ===========================================================================
  // 5. CÁC MODULE HỆ CƠ QUAN KHÁC (Bio 4.2 → hệ vận động) — dữ liệu + sân khấu SVG
  //    Mỗi module tự đăng ký vào ANATOMY_DATA; AnatomyPlayer không cần sửa.
  // ===========================================================================
  (function registerOrganSystemModules() {
    const LEGACY_SYSTEMS = [
    // -------------------------------------------------------------------------
    // 2) BIOLOGY 4.2 — RESPIRATORY SYSTEM (BREATHING & ALVEOLAR GAS EXCHANGE)
    // -------------------------------------------------------------------------
    {
      id: 'respiratory',
      code: 'Bio 4.2',
      shortTitle: 'Hệ Hô hấp',
      title: 'Thông khí phổi & Trao đổi khí Phế nang (Alveoli & Gas Exchange)',
      subtitle: 'Cơ chế hít vào/thở ra theo định luật Boyle và khuếch tán O₂/CO₂ qua màng hô hấp',
      accentColor: PALETTE.venous,
      defaultPart: 'alveolus',
      legend: [
        { color: PALETTE.arterial, label: 'Máu giàu O₂ (pO₂ ~100 mmHg)' },
        { color: PALETTE.venous, label: 'Máu giàu CO₂ (pCO₂ ~45 mmHg)' },
        { color: PALETTE.muscle, label: 'Cơ hoành & Cơ liên sườn' }
      ],
      parts: {
        trachea: {
          vi: 'Khí quản',
          en: 'Trachea',
          role: 'Ống dẫn khí chính được nâng đỡ bởi các vòng sụn chữ C (C-shaped hyaline cartilage) và biểu mô trụ giả tầng có lông chuyển.',
          metrics: 'Đường kính ~1.8–2 cm · Vòng sụn chữ C',
          pin: { x: 145, y: 82 }
        },
        bronchi: {
          vi: 'Phế quản & Tiểu phế quản',
          en: 'Bronchi & Bronchioles',
          role: 'Phân nhánh dẫn khí vào hai phổi; tiểu phế quản không còn sụn mà có cơ trơn điều chỉnh khẩu kính đường thở.',
          metrics: '23 thế hệ phân nhánh · Cơ trơn nhạy Adrenaline',
          pin: { x: 112, y: 150 }
        },
        intercostals: {
          vi: 'Cơ liên sườn ngoài',
          en: 'External Intercostal Muscles',
          role: 'Co khi hít vào giúp kéo khung xương sườn lên trên và ra ngoài, mở rộng lồng ngực theo chiều trước–sau.',
          metrics: 'Hít vào: CO chủ động · Thở ra nghỉ: GIÃN',
          pin: { x: 64, y: 182 }
        },
        diaphragm: {
          vi: 'Cơ hoành',
          en: 'Diaphragm',
          role: 'Cơ vân hình vòm ngăn khoang ngực và khoang bụng; đảm nhận ~75% thể tích khí hít vào khi nghỉ.',
          metrics: 'Co → Hạ phẳng · Giãn → Vòm cong lên',
          pin: { x: 145, y: 274 }
        },
        pleura: {
          vi: 'Khoang màng phổi',
          en: 'Pleural Cavity (Intrapleural Space)',
          role: 'Chứa dịch màng phổi tạo áp suất âm giúp phổi luôn dính sát thành ngực và nở theo lồng ngực.',
          metrics: 'Áp suất màng phổi luôn ÂM (~ −4 mmHg)',
          pin: { x: 214, y: 224 }
        },
        alveolus: {
          vi: 'Phế nang & Chất hoạt diện',
          en: 'Alveolus & Surfactant (Type II Cells)',
          role: 'Đơn vị trao đổi khí (~300 triệu phế nang); tế bào phế nang loại II tiết Surfactant giảm sức căng bề mặt chống xẹp phổi.',
          metrics: 'Diện tích ~70 m² · pO₂ ~104 mmHg',
          pin: { x: 422, y: 148 }
        },
        resp_membrane: {
          vi: 'Màng khuếch tán hô hấp',
          en: 'Respiratory Membrane',
          role: 'Gồm biểu mô lát đơn phế nang (Type I) + màng đáy dung hợp + nội mô mao mạch — siêu mỏng giúp khuếch tán khí tức thời.',
          metrics: 'Độ dày ~0.5 µm · Khuếch tán thụ động',
          pin: { x: 422, y: 232 }
        },
        capillary: {
          vi: 'Mao mạch quanh phế nang',
          en: 'Pulmonary Capillary Network',
          role: 'Đưa máu tĩnh mạch nghèo O₂ từ ĐM phổi tới nhận O₂ (gắn Hemoglobin) và thải CO₂ (từ ion HCO₃⁻).',
          metrics: 'O₂ gắn Hb (~98%) · CO₂ dạng HCO₃⁻ (~70%)',
          pin: { x: 472, y: 282 }
        }
      },
      quizPins: ['trachea', 'bronchi', 'diaphragm', 'alveolus', 'resp_membrane', 'capillary'],
      steps: [
        {
          short: 'Hít vào (Boyle)',
          title: 'Bước 1: Động tác Hít vào chủ động (Active Inspiration)',
          tag: 'Thể tích tăng ↑ → Áp suất giảm ↓',
          mechanism: '<b>Cơ hoành (Diaphragm)</b> co và <b>hạ phẳng xuống</b>; <b>Cơ liên sườn ngoài (External Intercostals)</b> co kéo lồng ngực lên và ra ngoài. Theo <b>Định luật Boyle (P₁V₁ = P₂V₂)</b>, thể tích khoang ngực tăng làm áp suất phế nang tụt xuống ~758 mmHg (thấp hơn khí quyển 760 mmHg), hút không khí tràn vào phổi.',
          clinical: 'Trong <b>Tràn khí màng phổi (Pneumothorax)</b>, không khí lọt vào khoang màng phổi làm mất áp suất âm, khiến lá phổi bên tổn thương lập tức xẹp lại (atelectasis).',
          trap: 'Bẫy IMAT rất hay gặp: Cơ hoành khi <b>CO</b> sẽ trở nên <b>PHẲNG (hạ xuống)</b> chứ KHÔNG cong lên! Ngược lại khi <b>GIÃN</b> cơ hoành mới vòm cong lên trên.'
        },
        {
          short: 'Dẫn khí & Surfactant',
          title: 'Bước 2: Dẫn khí tới Phế nang & Vai trò Surfactant',
          tag: 'pO₂ phế nang ~104 mmHg · pCO₂ ~40 mmHg',
          mechanism: 'Không khí đi qua <b>Khí quản (Trachea)</b> → <b>Phế quản (Bronchi)</b> → <b>Tiểu phế quản (Bronchioles)</b> đến <b>Phế nang (Alveoli)</b>. Lớp <b>Surfactant</b> (lipoprotein do tế bào phế nang loại II tiết) phá vỡ sức căng bề mặt nước giữ các phế nang nhỏ không bị xẹp dính.',
          clinical: 'Trẻ sinh non thiếu Surfactant mắc <b>Hội chứng suy hô hấp cấp ở trẻ sơ sinh (NRDS)</b> do phế nang xẹp sau mỗi lần thở ra.',
          trap: '<b>Tiểu phế quản tận (Bronchioles)</b> KHÔNG có vòng sụn mà chỉ có cơ trơn. Trong cơn hen suyễn (Asthma), cơ trơn này co thắt gây khò khè và khó thở ra.'
        },
        {
          short: 'Khuếch tán O₂',
          title: 'Bước 3: Khuếch tán O₂ qua Màng hô hấp & Gắn Hemoglobin',
          tag: 'O₂: 104 mmHg → 40 mmHg (Thụ động)',
          mechanism: 'Do chênh lệch phân áp lớn (pO₂ phế nang ~104 mmHg vs máu tĩnh mạch ~40 mmHg), phân tử <b>O₂</b> khuếch tán thụ động qua <b>Màng hô hấp (Respiratory Membrane ~0.5 µm)</b> vào huyết tương rồi đi vào hồng cầu, gắn thuận nghịch với nhân Heme (Fe²⁺) của <b>Hemoglobin (Hb + 4O₂ ⇌ HbO₈)</b>.',
          clinical: 'Trong bệnh <b>Xơ phổi (Pulmonary Fibrosis)</b>, màng hô hấp bị dày lên bởi mô sợi làm giảm mạnh tốc độ khuếch tán O₂ theo định luật Fick.',
          trap: 'Tại mô đang vận động mạnh (pH giảm, CO₂ tăng, nhiệt độ tăng), đường cong phân ly Hb–O₂ dịch sang <b>PHẢI (Hiệu ứng Bohr — Bohr Effect)</b> giúp Hb nhả nhiều O₂ hơn cho mô!'
        },
        {
          short: 'Thải CO₂ (HCO₃⁻)',
          title: 'Bước 4: Chuyển hóa Bicarbonate & Thải CO₂ ra Phế nang',
          tag: 'CO₂: 45 mmHg → 40 mmHg',
          mechanism: 'Khoảng <b>70% CO₂</b> trong máu được vận chuyển dưới dạng ion <b>Bicarbonate (HCO₃⁻)</b> trong huyết tương. Tại mao mạch phổi, HCO₃⁻ đi vào hồng cầu kết hợp H⁺ nhờ enzyme <b>Carbonic Anhydrase</b> tạo H₂CO₃ → H₂O + <b>CO₂</b>, rồi CO₂ khuếch tán vào lòng phế nang.',
          clinical: 'Tăng thông khí (thở nhanh sâu) thải quá nhiều CO₂ làm giảm [H⁺] máu gây <b>Kiềm hô hấp (Respiratory Alkalosis)</b>; ngược lại ứ CO₂ gây <b>Toan hô hấp</b>.',
          trap: 'Bẫy số liệu IMAT: CO₂ chủ yếu vận chuyển dạng <b>HCO₃⁻ (~70%)</b>, gắn Hemoglobin tạo Carbaminohemoglobin (~23%), hòa tan huyết tương (~7%) — KHÔNG gắn vào nhân Fe²⁺ (chỉ gắn vào nhóm amin của chuỗi globin)!'
        },
        {
          short: 'Thở ra (Expiration)',
          title: 'Bước 5: Động tác Thở ra bình thường (Passive Expiration)',
          tag: 'Thụ động nhờ lực đàn hồi phổi',
          mechanism: 'Khi thở ra lúc nghỉ, <b>Cơ hoành</b> và <b>Cơ liên sườn ngoài</b> cùng <b>GIÃN</b>. Cơ hoành đẩy vòm lên cao, lồng ngực hạ xuống nhờ độ đàn hồi (elastic recoil) của mô phổi. Thể tích giảm làm áp suất phế nang tăng (~762 mmHg > 760 mmHg), đẩy khí giàu CO₂ ra ngoài.',
          clinical: 'Trong bệnh <b>Khí phế thũng (Emphysema)</b>, các vách phế nang và sợi đàn hồi bị phá hủy làm mất diện tích trao đổi khí và bệnh nhân phải gắng sức mới thở ra được.',
          trap: 'Thở ra lúc nghỉ là quá trình <b>THỤ ĐỘNG</b> (không cần co cơ). Chỉ khi <b>thở ra gắng sức (Forced expiration)</b> mới huy động <b>Cơ liên sườn trong (Internal intercostals)</b> và cơ thành bụng.'
        }
      ]
    },

    // -------------------------------------------------------------------------
    // 3) BIOLOGY 4.3 — DIGESTIVE SYSTEM (GI TRACT, PERISTALSIS & ENZYMES)
    // -------------------------------------------------------------------------
    {
      id: 'digestive',
      code: 'Bio 4.3',
      shortTitle: 'Hệ Tiêu hóa',
      title: 'Ống Tiêu hóa, Nhu động & Bản đồ Enzyme – pH (Digestive System)',
      subtitle: 'Vị trí tiết Amylase, Pepsin, Trypsin, Lipase, muối mật & pH tối ưu chuẩn IMAT',
      accentColor: PALETTE.renal,
      defaultPart: 'stomach',
      legend: [
        { color: PALETTE.renal, label: 'Gan & Mật (Nhũ tương lipid)' },
        { color: PALETTE.nerve, label: 'Tụy (HCO₃⁻ & Enzyme tiêu hóa)' },
        { color: PALETTE.muscle, label: 'Ống tiêu hóa & Nhu động' }
      ],
      parts: {
        mouth: {
          vi: 'Khoang miệng & Tuyến nước bọt',
          en: 'Oral Cavity & Salivary Glands',
          role: 'Nghiền cơ học và khởi đầu tiêu hóa tinh bột bằng Salivary Amylase (Ptyalin) cắt liên kết α-1,4 tạo Maltose.',
          metrics: 'pH ~6.8–7.0 · Enzyme: Amylase',
          pin: { x: 162, y: 58 }
        },
        esophagus: {
          vi: 'Thực quản',
          en: 'Esophagus (Peristalsis)',
          role: 'Dẫn viên thức ăn (Bolus) xuống dạ dày bằng sóng nhu động co cơ trơn nhịp nhàng; không tiết enzyme tiêu hóa.',
          metrics: 'pH ~7.0 · Nhu động 1 chiều',
          pin: { x: 186, y: 112 }
        },
        stomach: {
          vi: 'Dạ dày',
          en: 'Stomach (Gastric Glands)',
          role: 'Tế bào viền tiết HCl & Yếu tố nội; tế bào chính tiết Pepsinogen hoạt hóa thành Pepsin phân giải Protein.',
          metrics: 'pH 1.5–2.0 · Enzyme: Pepsin',
          pin: { x: 244, y: 174 }
        },
        liver: {
          vi: 'Gan',
          en: 'Liver',
          role: 'Sản xuất Dịch mật (Bile salts — KHÔNG chứa enzyme!), giải độc, điều hòa đường huyết (Glycogenesis) và tổng hợp Urea.',
          metrics: 'Sản xuất ~0.8 L mật/ngày · pH mật ~7.8',
          pin: { x: 124, y: 170 }
        },
        gallbladder: {
          vi: 'Túi mật',
          en: 'Gallbladder',
          role: 'Dự trữ và cô đặc dịch mật do Gan tạo ra; co bóp đổ mật vào tá tràng nhờ hormone CCK khi ăn chất béo.',
          metrics: 'Kích thích bởi CCK · Nhũ tương hóa Lipid',
          pin: { x: 148, y: 204 }
        },
        pancreas: {
          vi: 'Tuyến tụy ngoại tiết',
          en: 'Exocrine Pancreas',
          role: 'Tiết dịch giàu HCO₃⁻ trung hòa acid dạ dày và bộ enzyme mạnh nhất: Trypsinogen, Pancreatic Amylase, Lipase, Nuclease.',
          metrics: 'pH ~8.0–8.2 · Secretin & CCK',
          pin: { x: 254, y: 222 }
        },
        small_intestine: {
          vi: 'Tá tràng & Ruột non',
          en: 'Duodenum & Small Intestine (Villi)',
          role: 'Hoàn tất tiêu hóa hóa học (enzyme tụy + diềm bàn chải) và hấp thu ~90% dinh dưỡng qua nhung mao & vi nhung mao.',
          metrics: 'pH ~7.5–8.0 · Diện tích ~250 m²',
          pin: { x: 204, y: 292 }
        },
        large_intestine: {
          vi: 'Ruột già (Đại tràng)',
          en: 'Large Intestine (Colon)',
          role: 'Tái hấp thu phần lớn nước, điện giải (Na⁺, Cl⁻) tạo phân rắn; hệ vi sinh tổng hợp Vitamin K & nhóm B.',
          metrics: 'pH ~6.5–7.5 · Hấp thu nước & Vit K',
          pin: { x: 112, y: 292 }
        }
      },
      quizPins: ['mouth', 'esophagus', 'liver', 'stomach', 'pancreas', 'small_intestine'],
      steps: [
        {
          short: 'Miệng (pH 7)',
          title: 'Bước 1: Khoang miệng — Tiêu hóa Tinh bột (Amylase · pH ~7.0)',
          tag: 'Amylase nước bọt · Tinh bột → Maltose',
          mechanism: 'Răng nghiền thức ăn tăng diện tích tiếp xúc. Tuyến nước bọt tiết <b>Salivary Amylase</b> hoạt động tối ưu ở <b>pH ~6.8–7.0</b>, thủy phân sơ bộ tinh bột (Polysaccharide) thành đường đôi <b>Maltose</b> và Dextrin. Thức ăn được nhào trộn thành viên <b>Bolus</b>.',
          clinical: 'Khi nuốt, nắp thanh quản (<b>Epiglottis</b>) gập xuống đậy kín khí quản để thức ăn không lọt vào đường thở gây sặc.',
          trap: 'Bẫy IMAT: Salivary Amylase bị <b>biến tính và ngừng hoạt động</b> ngay khi xuống môi trường acid mạnh (pH ~2) của dạ dày!'
        },
        {
          short: 'Thực quản (Nhu động)',
          title: 'Bước 2: Thực quản — Sóng Nhu động đẩy thức ăn (Peristalsis)',
          tag: 'Cơ trơn vòng co sau · Giãn trước',
          mechanism: '<b>Thực quản (Esophagus)</b> vận chuyển viên thức ăn xuống dạ dày nhờ <b>Nhu động (Peristalsis)</b>: lớp cơ vòng phía sau viên thức ăn co chặt trong khi lớp cơ phía trước giãn ra, đẩy Bolus đi 1 chiều qua <b>Cơ vòng tâm vị (Lower Esophageal Sphincter)</b>.',
          clinical: 'Cơ vòng tâm vị đóng không kín khiến acid HCl trào ngược lên thực quản gây <b>GERD (Trào ngược dạ dày–thực quản)</b> và tổn thương niêm mạc.',
          trap: 'Nhu động là co bóp cơ học chủ động nên thức ăn vẫn xuống được dạ dày ngay cả khi bạn <b>trồng cây chuối</b> (không chỉ phụ thuộc trọng lực).'
        },
        {
          short: 'Dạ dày (pH 1.5–2)',
          title: 'Bước 3: Dạ dày — HCl & Pepsin phân giải Protein (pH 1.5–2.0)',
          tag: 'Pepsinogen → Pepsin · Protein → Polypeptide',
          mechanism: '<b>Tế bào viền (Parietal cells)</b> tiết <b>HCl</b> (pH 1.5–2.0, diệt khuẩn và biến tính protein) cùng Yếu tố nội (hấp thu Vitamin B₁₂). <b>Tế bào chính (Chief cells)</b> tiết tiền enzyme bất hoạt <b>Pepsinogen</b>; HCl cắt hoạt hóa thành <b>Pepsin</b> thủy phân Protein thành chuỗi Polypeptide ngắn.',
          clinical: 'Lớp chất nhầy giàu HCO₃⁻ bảo vệ thành dạ dày khỏi bị Pepsin tự tiêu hóa. Vi khuẩn <i>Helicobacter pylori</i> phá lớp nhầy này gây loét dạ dày.',
          trap: 'Bẫy IMAT cực phổ biến: Dạ dày <b>KHÔNG hấp thu</b> đa số chất dinh dưỡng (chỉ hấp thu rất ít nước, cồn, aspirin) và Pepsin <b>chỉ cắt thành Polypeptide</b>, chưa tạo Amino acid tự do!'
        },
        {
          short: 'Tá tràng (pH ~8)',
          title: 'Bước 4: Tá tràng — Dịch mật (Gan) & Dịch tụy (pH ~7.8–8.2)',
          tag: 'Trypsin · Lipase · Amylase tụy · Muối mật',
          mechanism: 'Vị trấp (Chyme) acid xuống Tá tràng kích thích tiết <b>Secretin</b> (bảo Tụy tiết <b>HCO₃⁻</b> trung hòa pH lên ~8.0) và <b>CCK</b> (bảo Túi mật tống <b>Muối mật</b> nhũ tương hóa giọt mỡ lớn thành hạt nhỏ và Tụy tiết enzyme). Enzyme <b>Enterokinase</b> ở ruột hoạt hóa <b>Trypsinogen → Trypsin</b>; <b>Pancreatic Lipase</b> thủy phân Triglyceride → Acid béo + Monoglyceride.',
          clinical: 'Sỏi mật làm tắc ống mật chủ khiến chất béo không được nhũ tương hóa, gây phân mỡ (steatorrhea) và vàng da tắc mật.',
          trap: 'Bẫy kinh điển IMAT: <b>Dịch mật (Bile)</b> được <b>GAN sản xuất</b> (Túi mật chỉ dự trữ!) và <b>KHÔNG chứa bất kỳ enzyme tiêu hóa nào</b> — nó chỉ thực hiện nhũ tương hóa cơ học.'
        },
        {
          short: 'Hấp thu & Ruột già',
          title: 'Bước 5: Hấp thu qua Nhung mao Ruột non & Cô đặc tại Ruột già',
          tag: 'Mao mạch máu (Đường/AA) · Mạch dưỡng chấp (Lipid)',
          mechanism: 'Enzyme diềm bàn chải (Maltase, Lactase, Peptidase) cắt nốt thành đơn phân. Tại <b>Nhung mao ruột non (Villi)</b>: <b>Glucose & Amino acid</b> hấp thu vào mao mạch máu đi qua <b>Tĩnh mạch cửa gan</b>; còn <b>Acid béo & Monoglyceride</b> đóng gói thành Chylomicron đi vào <b>Mạch bạch huyết dưỡng chấp (Lacteal)</b>. <b>Ruột già (Colon)</b> tái hấp thu nước và Vitamin K.',
          clinical: 'Bệnh Celiac gây teo nhung mao ruột non làm giảm diện tích hấp thu, dẫn tới suy dinh dưỡng và thiếu máu.',
          trap: 'Nhớ đường đi hấp thu: <b>Glucose & Amino acid → Mao mạch máu → Tĩnh mạch cửa gan</b>; còn <b>Lipid (Chylomicron) → Mạch dưỡng chấp (Lacteal — hệ bạch huyết)</b> rồi mới đổ vào tĩnh mạch dưới đòn!'
        }
      ]
    },

    // -------------------------------------------------------------------------
    // 4) BIOLOGY 4.4 — NERVOUS SYSTEM, SYNAPSE & ACTION POTENTIAL
    // -------------------------------------------------------------------------
    {
      id: 'neuron',
      code: 'Bio 4.4',
      shortTitle: 'Hệ Thần kinh',
      title: 'Neuron, Synapse hóa học & Điện thế Hoạt động (Action Potential)',
      subtitle: '5 bước dẫn truyền xung điện, kênh Na⁺/K⁺/Ca²⁺, túi ACh & Đồ thị điện thế màng',
      accentColor: PALETTE.nerve,
      defaultPart: 'synapse_cleft',
      hasNeuronSlider: true,
      legend: [
        { color: PALETTE.nerve, label: 'Xung điện & Ca²⁺ / Túi ACh' },
        { color: PALETTE.arterial, label: 'Kênh Na⁺ (Khử cực vào)' },
        { color: PALETTE.venous, label: 'Kênh K⁺ (Tái cực ra)' }
      ],
      parts: {
        soma: {
          vi: 'Thân Neuron & Sợi nhánh',
          en: 'Cell Body (Soma) & Dendrites',
          role: 'Tiếp nhận tín hiệu từ các neuron khác, tổng hợp tại Gò sợi trục (Axon Hillock) để quyết định có vượt ngưỡng −55 mV hay không.',
          metrics: 'Điện thế nghỉ −70 mV · Ngưỡng −55 mV',
          pin: { x: 76, y: 84 }
        },
        myelin: {
          vi: 'Bao Myelin & Eo Ranvier',
          en: 'Myelin Sheath & Node of Ranvier',
          role: 'Tế bào Schwann (PNS) hoặc Oligodendrocyte (CNS) quấn cách điện, giúp xung nhảy cóc (Saltatory conduction) nhanh gấp 50×.',
          metrics: 'Tốc độ tới 120 m/s · Kênh Na⁺ tập trung tại eo',
          pin: { x: 186, y: 84 }
        },
        presynaptic: {
          vi: 'Cúc tận cùng & Kênh Ca²⁺',
          en: 'Presynaptic Terminal & Ca²⁺ Channels',
          role: 'Khi điện thế hoạt động tới nơi, kênh Ca²⁺ phụ thuộc điện thế mở cho Ca²⁺ tràn vào kích hoạt túi chất truyền tin hòa màng.',
          metrics: 'Ca²⁺ ngoại bào tràn vào → Xuất bào (Exocytosis)',
          pin: { x: 356, y: 78 }
        },
        vesicles: {
          vi: 'Túi chứa chất dẫn truyền thần kinh',
          en: 'Synaptic Vesicles (ACh / Noradrenaline)',
          role: 'Chứa hàng nghìn phân tử Acetylcholine (ACh) hoặc Noradrenaline; giải phóng vào khe synapse khi nồng độ Ca²⁺ tăng.',
          metrics: 'ACh tại khớp thần kinh–cơ · Xuất bào tốn ATP',
          pin: { x: 392, y: 122 }
        },
        synapse_cleft: {
          vi: 'Khe Synapse',
          en: 'Synaptic Cleft',
          role: 'Khoảng trống siêu hẹp (~20–30 nm) nơi chất truyền tin khuếch tán 1 chiều từ màng trước sang màng sau.',
          metrics: 'Rộng ~20 nm · Trễ synapse ~0.5 ms',
          pin: { x: 430, y: 128 }
        },
        postsynaptic: {
          vi: 'Thụ thể màng sau Synapse',
          en: 'Postsynaptic Ligand-Gated Receptors',
          role: 'Gắn đặc hiệu với ACh làm mở kênh Na⁺ phụ thuộc phối tử → gây khử cực màng sau (EPSP). Enzyme AChE sau đó phân giải ACh.',
          metrics: 'Mở kênh Na⁺ → EPSP · Mở Cl⁻/K⁺ → IPSP',
          pin: { x: 478, y: 128 }
        },
        ap_graph: {
          vi: 'Đồ thị Điện thế Hoạt động',
          en: 'Action Potential Waveform (mV vs ms)',
          role: 'Biểu diễn biến thiên điện thế màng theo thời gian: Nghỉ (−70) → Ngưỡng (−55) → Đảo cực (+35) → Tái cực → Quá phân cực (−80 mV).',
          metrics: 'Định luật Tất cả hoặc Không (All-or-None)',
          pin: { x: 274, y: 278 }
        }
      },
      quizPins: ['soma', 'myelin', 'presynaptic', 'vesicles', 'synapse_cleft', 'postsynaptic'],
      steps: [
        {
          short: 'Nghỉ (−70 mV)',
          title: 'Bước 1: Điện thế nghỉ (−70 mV) & Đạt ngưỡng (−55 mV)',
          tag: 'Bơm Na⁺/K⁺ ATPase: 3 Na⁺ ra / 2 K⁺ vào',
          mechanism: 'Ở trạng thái nghỉ, mặt trong màng âm hơn mặt ngoài (<b>−70 mV</b>) nhờ <b>Bơm Na⁺/K⁺ ATPase</b> bơm chủ động <b>3 Na⁺ ra ngoài / 2 K⁺ vào trong</b> (tốn ATP) và kênh rò K⁺. Khi kích thích tại Gò sợi trục vượt ngưỡng <b>−55 mV (Threshold)</b>, điện thế hoạt động chắc chắn bùng phát.',
          clinical: 'Tăng Kali máu nặng (Hyperkalemia) làm điện thế nghỉ kém âm hơn (gần ngưỡng), dễ gây loạn nhịp tim đe dọa tính mạng.',
          trap: 'Bẫy IMAT: Tuân theo <b>Định luật Tất cả hoặc Không (All-or-None Law)</b> — kích thích mạnh hơn ngưỡng KHÔNG làm đỉnh điện thế cao hơn (+35 mV luôn không đổi), mà chỉ làm tăng <b>TẦN SỐ</b> phát xung!'
        },
        {
          short: 'Khử cực (+35 mV)',
          title: 'Bước 2: Khử cực & Đảo cực (Depolarization → +35 mV)',
          tag: 'Kênh Na⁺ điện thế MỞ ồ ạt · Na⁺ tràn vào',
          mechanism: 'Chạm ngưỡng −55 mV kích hoạt phản hồi dương làm hàng loạt <b>Kênh Na⁺ phụ thuộc điện thế (Voltage-gated Na⁺ channels)</b> bật mở. Ion <b>Na⁺</b> tràn ồ ạt từ ngoài vào trong sợi trục theo gradient điện hóa, đảo ngược điện thế màng vọt lên đỉnh <b>+35 mV</b>.',
          clinical: 'Thuốc tê cục bộ (Lidocaine) và độc tố cá nóc (<b>Tetrodotoxin — TTX</b>) khóa chặt kênh Na⁺ điện thế, chặn hoàn toàn dẫn truyền cảm giác đau.',
          trap: 'Trên sợi trục có <b>Bao Myelin</b>, quá trình khử cực chỉ xảy ra tại các <b>Eo Ranvier (Nodes of Ranvier)</b> theo kiểu dẫn truyền nhảy cóc (Saltatory conduction) giúp tiết kiệm ATP và tăng tốc độ.'
        },
        {
          short: 'Tái cực & Quá phân cực',
          title: 'Bước 3: Tái cực & Quá phân cực (Repolarization & Hyperpolarization)',
          tag: 'Na⁺ bất hoạt · Kênh K⁺ MỞ → K⁺ thoát ra',
          mechanism: 'Tại đỉnh +35 mV, <b>Kênh Na⁺ đóng bất hoạt</b> và <b>Kênh K⁺ phụ thuộc điện thế</b> mở rộng cho <b>K⁺</b> thoát mạnh ra ngoài, kéo điện thế màng tụt nhanh về âm (<b>Tái cực</b>). Kênh K⁺ đóng chậm gây tụt quá đà xuống <b>−80 mV (Quá phân cực — Hyperpolarization)</b> tạo <b>Thời kỳ trơ (Refractory Period)</b>.',
          clinical: 'Bệnh <b>Đa xơ cứng (Multiple Sclerosis)</b> phá hủy bao Myelin ở hệ thần kinh trung ương (tế bào Oligodendrocyte) làm xung thần kinh chậm hoặc tắc nghẽn.',
          trap: 'Bẫy IMAT: Chính <b>Thời kỳ trơ tuyệt đối</b> (khi kênh Na⁺ đang ở trạng thái bất hoạt) đảm bảo xung thần kinh chỉ truyền <b>MỘT CHIỀU</b> dọc theo sợi trục!'
        },
        {
          short: 'Synapse: Ca²⁺ & ACh',
          title: 'Bước 4: Cúc tận cùng — Kênh Ca²⁺ mở & Xuất bào chất truyền tin',
          tag: 'Ca²⁺ tràn vào → Túi ACh hòa màng',
          mechanism: 'Khi xung điện lan đến <b>Cúc tận cùng trước synapse (Presynaptic Knob)</b>, <b>Kênh Ca²⁺ phụ thuộc điện thế</b> mở ra cho <b>Ca²⁺</b> tràn vào bào tương. Ca²⁺ thúc đẩy các <b>Túi synapse (Synaptic Vesicles)</b> chứa <b>Acetylcholine (ACh)</b> hoặc <b>Noradrenaline</b> tiến sát màng và <b>Xuất bào (Exocytosis)</b> vào <b>Khe synapse</b>.',
          clinical: 'Độc tố <b>Botulinum (Botox)</b> cắt đứt protein SNARE ngăn túi ACh xuất bào tại khớp thần kinh–cơ, gây liệt mềm cơ.',
          trap: 'Chú ý loại ion! Dọc sợi trục là <b>Na⁺ & K⁺</b>, nhưng tại đầu tận cùng Synapse bắt buộc phải có <b>Ion Ca²⁺</b> đi vào mới giải phóng được chất dẫn truyền thần kinh!'
        },
        {
          short: 'Thụ thể & AChE',
          title: 'Bước 5: Gắn Thụ thể màng sau & Dọn sạch Khe Synapse',
          tag: 'Mở kênh Na⁺ phối tử → EPSP · Enzyme AChE',
          mechanism: 'ACh khuếch tán qua khe synapse và gắn đặc hiệu vào <b>Thụ thể kênh ion (Ligand-gated Na⁺ channels)</b> trên màng sau, cho Na⁺ vào gây <b>Điện thế kích thích sau synapse (EPSP)</b>. Ngay sau đó, enzyme <b>Acetylcholinesterase (AChE)</b> thủy phân ACh thành Choline + Acetate để chấm dứt tín hiệu và tái hấp thu Choline.',
          clinical: 'Thuốc trừ sâu phospho hữu cơ và khí độc thần kinh <b>ức chế enzyme AChE</b>, khiến ACh ứ đọng ở khe synapse gây co giật cơ liên tục và suy hô hấp.',
          trap: 'Vì chỉ màng trước có túi ACh và chỉ màng sau có thụ thể đặc hiệu, nên <b>Synapse hóa học chỉ truyền tín hiệu MỘT CHIỀU</b> từ màng trước → màng sau!'
        }
      ]
    },

    // -------------------------------------------------------------------------
    // 5) BIOLOGY 4.5 — EXCRETORY SYSTEM (NEPHRON & COUNTERCURRENT MULTIPLIER)
    // -------------------------------------------------------------------------
    {
      id: 'nephron',
      code: 'Bio 4.5',
      shortTitle: 'Hệ Bài tiết',
      title: 'Cấu trúc Nephron, 3 Bước lọc & Cơ chế Ngược dòng (Nephron)',
      subtitle: 'Siêu lọc cầu thận, tái hấp thu PCT, nhân ngược dòng Quai Henle & điều hòa ADH/Aldosterone',
      accentColor: PALETTE.renal,
      defaultPart: 'glomerulus',
      hasNephronSliders: true,
      legend: [
        { color: PALETTE.arterial, label: 'Tiểu ĐM cầu thận (Siêu lọc)' },
        { color: PALETTE.venous, label: 'Thấm nước (H₂O tái hấp thu)' },
        { color: PALETTE.renal, label: 'Tủy thận ưu trương (→ 1200 mOsm/L)' }
      ],
      parts: {
        arterioles: {
          vi: 'Tiểu ĐM đến & Tiểu ĐM đi',
          en: 'Afferent & Efferent Arterioles',
          role: 'Tiểu ĐM đến rộng hơn Tiểu ĐM đi tạo sức cản dòng chảy, duy trì áp suất thủy tĩnh cao (~55 mmHg) trong búi mao mạch cầu thận.',
          metrics: 'GFR chuẩn ~125 mL/phút (~180 L/ngày)',
          pin: { x: 64, y: 66 }
        },
        glomerulus: {
          vi: 'Cầu thận & Bao Bowman',
          en: 'Glomerulus & Bowman’s Capsule',
          role: 'Thực hiện siêu lọc thụ động theo kích thước & điện tích: cho nước, glucose, amino acid, ion, urea đi qua; GIỮ LẠI hồng cầu & protein.',
          metrics: 'Dịch lọc đẳng trương ~300 mOsm/L',
          pin: { x: 102, y: 112 }
        },
        pct: {
          vi: 'Ống lượn gần (PCT)',
          en: 'Proximal Convoluted Tubule (PCT)',
          role: 'Tái hấp thu mạnh nhất: 100% Glucose & Amino acid (đồng vận chuyển Na⁺), ~65% Nước & NaCl; nhiều vi nhung mao & ty thể.',
          metrics: 'Tái hấp thu 100% Glucose · ~65% H₂O',
          pin: { x: 204, y: 88 }
        },
        henle_desc: {
          vi: 'Quai Henle — Nhánh xuống',
          en: 'Descending Limb of Loop of Henle',
          role: 'THẤM NƯỚC mạnh (nhiều kênh Aquaporin-1) nhưng KHÔNG thấm muối NaCl → nước thoát ra tủy thận ưu trương làm dịch lọc cô đặc.',
          metrics: 'Áp suất thẩm thấu tăng 300 → 1200 mOsm/L',
          pin: { x: 224, y: 274 }
        },
        henle_asc: {
          vi: 'Quai Henle — Nhánh lên',
          en: 'Ascending Limb of Loop of Henle',
          role: 'KHÔNG THẤM NƯỚC; bơm chủ động Na⁺, K⁺, Cl⁻ ra dịch kẽ tủy thận tạo gradient thẩm thấu ngược dòng và làm loãng dịch lọc.',
          metrics: 'Không thấm H₂O · Dịch ra ~100 mOsm/L',
          pin: { x: 306, y: 260 }
        },
        dct: {
          vi: 'Ống lượn xa (DCT)',
          en: 'Distal Convoluted Tubule (DCT)',
          role: 'Tinh chỉnh tái hấp thu Na⁺, Ca²⁺ (nhờ PTH) và bài tiết K⁺, H⁺ dưới sự điều khiển của Aldosterone từ vỏ thượng thận.',
          metrics: 'Đích của Aldosterone & PTH',
          pin: { x: 382, y: 92 }
        },
        collecting_duct: {
          vi: 'Ống góp (Collecting Duct)',
          en: 'Collecting Duct (ADH Target)',
          role: 'Quyết định cuối cùng độ cô đặc nước tiểu: hormone ADH gắn thêm kênh Aquaporin-2 giúp tái hấp thu nước theo gradient tủy thận.',
          metrics: 'Nước tiểu cuối: 50 → 1200 mOsm/L',
          pin: { x: 468, y: 236 }
        }
      },
      quizPins: ['glomerulus', 'pct', 'henle_desc', 'henle_asc', 'dct', 'collecting_duct'],
      steps: [
        {
          short: '1. Siêu lọc cầu thận',
          title: 'Bước 1: Siêu lọc cầu thận (Glomerular Ultrafiltration)',
          tag: 'Vỏ thận · 300 mOsm/L · 180 L/ngày',
          mechanism: 'Vì <b>Tiểu ĐM đến (Afferent)</b> có khẩu kính rộng hơn <b>Tiểu ĐM đi (Efferent)</b>, áp suất thủy tĩnh trong <b>Cầu thận (Glomerulus)</b> rất cao, đẩy nước và các chất tan nhỏ (Glucose, Amino acid, Na⁺, Cl⁻, Urea, HCO₃⁻) qua tế bào có chân (Podocytes) vào <b>Bao Bowman</b>. Hồng cầu và Protein lớn (Albumin) bị giữ lại trong máu.',
          clinical: 'Xuất hiện Protein (<b>Proteinuria</b>) hoặc Hồng cầu (<b>Hematuria</b>) trong nước tiểu là dấu hiệu tổn thương màng lọc cầu thận (Viêm cầu thận).',
          trap: 'Siêu lọc cầu thận là quá trình <b>THỤ ĐỘNG</b> dựa vào chênh lệch áp suất thủy tĩnh (từ lực bơm của tim), KHÔNG tiêu tốn trực tiếp ATP của tế bào cầu thận!'
        },
        {
          short: '2. Tái hấp thu PCT',
          title: 'Bước 2: Tái hấp thu chọn lọc tại Ống lượn gần (PCT)',
          tag: '100% Glucose & Amino acid · ~65% H₂O',
          mechanism: 'Tại <b>Ống lượn gần (PCT)</b>, tế bào biểu mô có bờ bàn chải (Microvilli) và dày đặc ty thể vận hành bơm Na⁺/K⁺ ATPase. Toàn bộ <b>100% Glucose và Amino acid</b> được tái hấp thu qua đồng vận chuyển thứ cấp với Na⁺; ~65% nước đi theo bằng thẩm thấu; đồng thời ống bài tiết chủ động H⁺, NH₃ và thuốc.',
          clinical: 'Ở người <b>Đái tháo đường (Diabetes Mellitus)</b>, đường huyết vượt ngưỡng thận (~180 mg/dL) làm bão hòa chất mang ở PCT → Glucose thoát ra nước tiểu (Glycosuria) kéo theo nước gây tiểu nhiều.',
          trap: 'Bẫy IMAT: Dịch lọc rời khỏi PCT vẫn là <b>đẳng trương (~300 mOsm/L)</b> vì cả chất tan và nước đều được tái hấp thu theo tỷ lệ tương đương nhau!'
        },
        {
          short: '3. Quai Henle (Ngược dòng)',
          title: 'Bước 3: Cơ chế Nhân ngược dòng tại Quai Henle (Countercurrent Multiplier)',
          tag: 'Nhánh xuống: H₂O ra · Nhánh lên: NaCl ra',
          mechanism: '<b>Nhánh xuống (Descending Limb)</b> chỉ thấm <b>Nước (H₂O)</b> đi ra vùng tủy ưu trương, cô đặc dịch lọc tới <b>1200 mOsm/L</b> ở đáy quai. Ngược lại, <b>Nhánh lên (Ascending Limb)</b> tuyệt đối <b>KHÔNG thấm nước</b> nhưng bơm chủ động <b>Na⁺, K⁺, Cl⁻</b> ra dịch kẽ tủy thận, tạo và duy trì gradient thẩm thấu tủy thận.',
          clinical: 'Thuốc lợi tiểu quai (<b>Furosemide</b>) ức chế kênh đồng vận chuyển Na⁺–K⁺–2Cl⁻ ở nhánh lên dày Quai Henle, phá vỡ gradient tủy thận giúp thải nước mạnh ở bệnh nhân phù phổi/suy tim.',
          trap: 'Bẫy đảo ngược kinh điển của IMAT: <b>Nhánh xuống = Thấm NƯỚC (không thấm muối)</b>; <b>Nhánh lên = Bơm MUỐI (KHÔNG thấm nước)</b>. Dịch lọc đi ra khỏi đỉnh nhánh lên là <b>NHƯỢC TRƯƠNG (~100 mOsm/L)</b>!'
        },
        {
          short: '4. Ống lượn xa (DCT)',
          title: 'Bước 4: Tinh chỉnh Điện giải & Bài tiết tại Ống lượn xa (DCT)',
          tag: 'Aldosterone: Giữ Na⁺ (kéo H₂O) · Thải K⁺',
          mechanism: 'Tại <b>Ống lượn xa (DCT)</b>, hormone steroid <b>Aldosterone</b> (từ vỏ thượng thận, kích hoạt bởi hệ RAAS khi tụt huyết áp) kích thích tế bào tăng tái hấp thu <b>Na⁺</b> (nước đi theo làm tăng thể tích máu & huyết áp) và tăng bài tiết <b>K⁺</b>, H⁺ vào lòng ống.',
          clinical: 'Bệnh suy vỏ thượng thận (<b>Addison’s disease</b>) thiếu Aldosterone gây mất Na⁺, hạ huyết áp và tăng K⁺ máu nguy hiểm.',
          trap: 'Phân biệt rõ: <b>Aldosterone</b> tác động lên <b>DCT</b> điều hòa <b>Na⁺/K⁺</b> (thể tích & huyết áp), còn <b>ADH</b> tác động chủ yếu lên <b>Ống góp</b> chỉ điều hòa <b>NƯỚC tinh khiết</b> (áp suất thẩm thấu)!'
        },
        {
          short: '5. Ống góp (ADH)',
          title: 'Bước 5: Cô đặc Nước tiểu tại Ống góp (Collecting Duct & ADH)',
          tag: 'ADH gắn Aquaporin-2 · Nước tiểu ~1.5 L/ngày',
          mechanism: 'Khi máu ưu trương (mất nước), vùng hạ đồi kích thích thùy sau tuyến yên tiết <b>ADH (Vasopressin)</b>. ADH gắn thụ thể làm chèn các kênh nước <b>Aquaporin-2</b> lên màng tế bào <b>Ống góp (Collecting Duct)</b>, cho nước thẩm thấu mạnh vào vùng tủy ưu trương (1200 mOsm/L) tạo nước tiểu cô đặc, thể tích ít.',
          clinical: 'Thiếu ADH hoặc thận kháng ADH gây <b>Đái tháo nhạt (Diabetes Insipidus)</b>: đi tiểu rất nhiều nước tiểu cực loãng (không có đường) và khát dữ dội. Cồn (rượu bia) ức chế tiết ADH.',
          trap: 'Bẫy nguồn gốc: <b>ADH được TỔNG HỢP tại Vùng hạ đồi (Hypothalamus)</b> và chỉ được <b>dự trữ/giải phóng tại Thùy sau tuyến yên (Posterior Pituitary)</b>!'
        }
      ]
    },

    // -------------------------------------------------------------------------
    // 6) ENDOCRINE SYSTEM — HYPOTHALAMUS–PITUITARY–TARGET AXIS
    // -------------------------------------------------------------------------
    {
      id: 'endocrine',
      code: 'Bio 4 · Nội tiết',
      shortTitle: 'Hệ Nội tiết',
      title: 'Trục Hạ đồi – Tuyến yên – Tuyến đích (Hypothalamus–Pituitary Axis)',
      subtitle: 'Hormone giải phóng, Thùy trước vs Thùy sau tuyến yên & Cơ chế điều hòa ngược âm tính',
      accentColor: PALETTE.accent,
      defaultPart: 'anterior_pit',
      legend: [
        { color: PALETTE.accent, label: 'Kích thích hướng tuyến (+)' },
        { color: PALETTE.arterial, label: 'Điều hòa ngược âm tính (−)' },
        { color: PALETTE.nerve, label: 'Trục thần kinh Thùy sau (ADH/Oxy)' }
      ],
      parts: {
        hypothalamus: {
          vi: 'Vùng hạ đồi',
          en: 'Hypothalamus',
          role: 'Trung tâm kết nối Thần kinh – Nội tiết; tiết Releasing Hormones (TRH, CRH, GnRH) và tổng hợp ADH, Oxytocin.',
          metrics: 'Tiết TRH, CRH, GnRH, GHRH · Cảm biến nội môi',
          pin: { x: 256, y: 66 }
        },
        portal: {
          vi: 'Hệ mạch cửa tuyến yên',
          en: 'Hypophyseal Portal System',
          role: 'Mạng mao mạch đặc biệt dẫn trực tiếp hormone giải phóng từ Hạ đồi xuống Thùy trước tuyến yên không pha loãng vào tuần hoàn chung.',
          metrics: '2 giường mao mạch nối tiếp · Tác động nhanh',
          pin: { x: 202, y: 124 }
        },
        anterior_pit: {
          vi: 'Thùy trước tuyến yên',
          en: 'Anterior Pituitary (Adenohypophysis)',
          role: 'Mô tuyến nội tiết thực sự; tự tổng hợp và tiết 6 hormone: TSH, ACTH, FSH, LH, GH (Somatotropin), Prolactin.',
          metrics: 'FLAT PiG (FSH, LH, ACTH, TSH, Prolactin, GH)',
          pin: { x: 186, y: 182 }
        },
        posterior_pit: {
          vi: 'Thùy sau tuyến yên',
          en: 'Posterior Pituitary (Neurohypophysis)',
          role: 'Mô thần kinh gồm đầu tận cùng sợi trục từ Hạ đồi; KHÔNG tự tổng hợp hormone mà chỉ dự trữ & giải phóng ADH và Oxytocin.',
          metrics: 'Giải phóng: ADH (Thận) & Oxytocin (Tử cung)',
          pin: { x: 332, y: 182 }
        },
        thyroid: {
          vi: 'Tuyến giáp',
          en: 'Thyroid Gland (T₃, T₄ & Calcitonin)',
          role: 'Dưới kích thích TSH, tiết T₃/T₄ (chứa Iodine) tăng chuyển hóa cơ bản; tế bào C tiết Calcitonin hạ Ca²⁺ máu.',
          metrics: 'T₃/T₄ tăng BMR · Calcitonin hạ Ca²⁺ máu',
          pin: { x: 108, y: 318 }
        },
        adrenal: {
          vi: 'Tuyến vỏ thượng thận',
          en: 'Adrenal Cortex (Cortisol & Aldosterone)',
          role: 'Dưới kích thích ACTH, tiết Cortisol (Glucocorticoid) chống stress, tăng đường huyết; lớp cầu tiết Aldosterone giữ Na⁺.',
          metrics: 'Hormone Steroid (gắn thụ thể nội bào)',
          pin: { x: 244, y: 318 }
        },
        gonads: {
          vi: 'Tuyến sinh dục & Tụy nội tiết',
          en: 'Gonads (FSH/LH) & Pancreas (Insulin/Glucagon)',
          role: 'FSH/LH kích thích buồng trứng/tinh hoàn tiết Estrogen, Progesterone, Testosterone; tụy tiết cặp đối kháng Insulin/Glucagon độc lập tuyến yên.',
          metrics: 'Insulin hạ Glucose · Glucagon tăng Glucose',
          pin: { x: 382, y: 318 }
        },
        feedback_loop: {
          vi: 'Vòng điều hòa ngược âm tính',
          en: 'Negative Feedback Loop',
          role: 'Khi nồng độ hormone tuyến đích (T₃/T₄, Cortisol) đủ cao, chúng ức chế ngược Hạ đồi và Thùy trước tuyến yên để duy trì cân bằng nội môi.',
          metrics: 'Cơ chế tự ổn định (Homeostasis)',
          pin: { x: 58, y: 168 }
        }
      },
      quizPins: ['hypothalamus', 'anterior_pit', 'posterior_pit', 'thyroid', 'adrenal', 'feedback_loop'],
      steps: [
        {
          short: '1. Hạ đồi phát lệnh',
          title: 'Bước 1: Vùng hạ đồi tiết Hormone giải phóng (Releasing Hormones)',
          tag: 'TRH · CRH · GnRH qua Hệ mạch cửa yên',
          mechanism: 'Khi nhận tín hiệu thần kinh hoặc nồng độ hormone máu thấp (ví dụ lạnh, stress, hạ T₃/T₄), <b>Vùng hạ đồi (Hypothalamus)</b> tiết các hormone giải phóng như <b>TRH, CRH, GnRH</b> vào <b>Hệ mạch cửa tuyến yên (Hypophyseal Portal System)</b> dẫn thẳng xuống Thùy trước.',
          clinical: 'Chấn thương vùng hạ đồi làm gián đoạn đồng loạt nhiều trục nội tiết (suy tuyến yên thứ phát) kèm rối loạn thân nhiệt và nhịp sinh học.',
          trap: 'Bẫy IMAT: Vùng hạ đồi tiết cả <b>Releasing</b> (kích thích) lẫn <b>Inhibiting</b> hormone (ví dụ <b>Dopamine</b> ức chế tiết Prolactin; <b>Somatostatin</b> ức chế GH).'
        },
        {
          short: '2. Thùy trước tuyến yên',
          title: 'Bước 2: Thùy trước tuyến yên tiết Hormone hướng tuyến (Tropic Hormones)',
          tag: 'TSH · ACTH · FSH/LH · GH · Prolactin',
          mechanism: '<b>Thùy trước tuyến yên (Anterior Pituitary)</b> tổng hợp và giải phóng vào máu các hormone peptide: <b>TSH</b> (tới Tuyến giáp), <b>ACTH</b> (tới Vỏ thượng thận), <b>FSH & LH</b> (tới Tuyến sinh dục), cùng <b>GH</b> và <b>Prolactin</b>.',
          clinical: 'U tuyến yên tiết quá mức <b>GH</b> trước tuổi dậy thì gây bệnh khổng lồ (<b>Gigantism</b>), còn sau khi sụn tiếp hợp đóng gây bệnh to đầu chi (<b>Acromegaly</b>).',
          trap: 'Tất cả 6 hormone của Thùy trước tuyến yên đều là <b>Peptide/Glycoprotein</b> (tan trong nước → gắn <b>thụ thể màng tế bào</b>, dùng chất truyền tin thứ hai như cAMP)!'
        },
        {
          short: '3. Tuyến đích đáp ứng',
          title: 'Bước 3: Tuyến đích tiết Hormone sinh học (Target Glands)',
          tag: 'T₃/T₄ · Cortisol · Estrogen/Testosterone',
          mechanism: 'Hormone hướng tuyến gắn thụ thể tại tuyến đích: <b>Tuyến giáp</b> tiết <b>T₃/T₄</b> (tăng chuyển hóa tế bào); <b>Vỏ thượng thận</b> tiết <b>Cortisol</b> (tăng đường huyết, kháng viêm); <b>Buồng trứng/Tinh hoàn</b> tiết steroid sinh dục. Các hormone steroid & T₃/T₄ đi xuyên màng lipid gắn trực tiếp <b>thụ thể nội bào/nhân</b> điều hòa phiên mã gen.',
          clinical: 'Thiếu Iodine khiến tuyến giáp không tổng hợp được T₃/T₄ → mất ức chế ngược → TSH tăng rất cao kích thích tuyến giáp phì đại gây <b>Bướu cổ đơn thuần (Goiter)</b>.',
          trap: 'Bẫy phân loại IMAT: <b>Steroid (Cortisol, Aldosterone, Estrogen, Testosterone)</b> và <b>Thyroxine (T₄)</b> tan trong lipid → đi qua màng tế bào gắn thụ thể nội bào; còn <b>Insulin, Glucagon, Adrenaline, ADH, TSH</b> tan trong nước → gắn thụ thể màng!'
        },
        {
          short: '4. Điều hòa ngược âm',
          title: 'Bước 4: Cơ chế Điều hòa ngược âm tính (Negative Feedback)',
          tag: 'T₃/T₄ & Cortisol cao → Ức chế (−) Hạ đồi & Yên',
          mechanism: 'Khi nồng độ <b>T₃/T₄</b> hoặc <b>Cortisol</b> trong máu tăng đạt mức sinh lý, chính chúng quay lại <b>ức chế (−)</b> cả <b>Vùng hạ đồi</b> (giảm TRH/CRH) và <b>Thùy trước tuyến yên</b> (giảm TSH/ACTH). Nhờ đó nồng độ hormone luôn dao động ổn định quanh điểm chuẩn.',
          clinical: 'Dùng thuốc Corticoid kéo dài rồi ngừng đột ngột gây suy thượng thận cấp vì Corticoid ngoại sinh đã ức chế ngược làm teo trục Hạ đồi–Yên–Thượng thận.',
          trap: 'Trong các đề IMAT, hầu hết trục nội tiết là <b>Điều hòa ngược âm</b>. Hai ngoại lệ kinh điển của <b>Điều hòa ngược DƯƠNG (Positive Feedback)</b> là: <b>Oxytocin</b> khi chuyển dạ sinh con và đỉnh <b>Estrogen → bùng nổ LH</b> gây rụng trứng!'
        },
        {
          short: '5. Thùy sau & Đối kháng',
          title: 'Bước 5: Trục Thần kinh Thùy sau (ADH & Oxytocin) & Cặp Đối kháng',
          tag: 'Tổng hợp ở Hạ đồi · Giải phóng ở Thùy sau',
          mechanism: 'Khác hoàn toàn Thùy trước, các tế bào thần kinh tiết ở Hạ đồi kéo sợi trục thẳng xuống <b>Thùy sau tuyến yên (Posterior Pituitary)</b> để dự trữ và giải phóng <b>ADH</b> (giữ nước ở ống góp thận) và <b>Oxytocin</b> (co cơ trơn tử cung & phóng sữa). Riêng <b>Tụy (Insulin vs Glucagon)</b> và <b>Cận giáp/Giáp (PTH vs Calcitonin)</b> điều hòa trực tiếp theo nồng độ Glucose/Ca²⁺ máu.',
          clinical: 'Tuyến cận giáp tiết <b>PTH</b> làm TĂNG Ca²⁺ máu (hủy xương, tăng hấp thu ruột & thận), đối kháng với <b>Calcitonin</b> (hạ Ca²⁺ máu).',
          trap: 'Bẫy kinh điển IMAT: <b>Thùy sau tuyến yên KHÔNG tự tổng hợp bất kỳ hormone nào!</b> ADH và Oxytocin đều được sản xuất tại thân neuron ở <b>Vùng hạ đồi</b> rồi vận chuyển dọc sợi trục xuống dự trữ.'
        }
      ]
    },

    // -------------------------------------------------------------------------
    // 7) MUSCULOSKELETAL SYSTEM — SARCOMERE & SLIDING FILAMENT THEORY
    // -------------------------------------------------------------------------
    {
      id: 'sarcomere',
      code: 'Bio 4 · Vận động',
      shortTitle: 'Hệ Vận động',
      title: 'Cấu trúc Sarcomere & Thuyết Sợi trượt (Sliding Filament Theory)',
      subtitle: 'Tương tác Actin – Myosin, vai trò Ca²⁺, Troponin/Tropomyosin, ATP & biến đổi dải A/I/H',
      accentColor: PALETTE.muscle,
      defaultPart: 'myosin',
      legend: [
        { color: PALETTE.muscle, label: 'Sợi dày Myosin (Dải A không đổi)' },
        { color: PALETTE.venous, label: 'Sợi mảnh Actin (Trượt về vạch M)' },
        { color: PALETTE.nerve, label: 'Ion Ca²⁺ & Năng lượng ATP' }
      ],
      parts: {
        z_disc: {
          vi: 'Vạch Z (Z-Disc / Z-Line)',
          en: 'Z-Disc (Sarcomere Boundary)',
          role: 'Ranh giới hai đầu của 1 đơn vị co cơ Sarcomere, là nơi neo giữ các sợi mảnh Actin; xích lại gần nhau khi cơ co.',
          metrics: 'Chiều dài Sarcomere: ~2.6 µm → ~1.7 µm',
          pin: { x: 64, y: 186 }
        },
        actin: {
          vi: 'Sợi mảnh Actin',
          en: 'Thin Filament (Actin)',
          role: 'Chuỗi protein xoắn kép neo vào vạch Z, mang các vị trí hoạt động để đầu Myosin bám kéo trượt về phía vạch M.',
          metrics: 'Chiều dài sợi KHÔNG đổi khi co cơ',
          pin: { x: 144, y: 158 }
        },
        myosin: {
          vi: 'Sợi dày Myosin & Cầu nối ngang',
          en: 'Thick Filament (Myosin Heads)',
          role: 'Có các đầu hình cầu hoạt tính ATPase thủy phân ATP tạo lực gập kéo sợi Actin (Power Stroke).',
          metrics: 'Xác định chiều rộng Dải A (không đổi)',
          pin: { x: 280, y: 212 }
        },
        troponin: {
          vi: 'Phức hợp Troponin – Tropomyosin',
          en: 'Troponin & Tropomyosin Complex',
          role: 'Khi nghỉ, Tropomyosin che kín vị trí gắn trên Actin. Khi Ca²⁺ gắn vào Troponin, phức hợp đổi cấu hình kéo mở vị trí gắn.',
          metrics: 'Công tắc phân tử phụ thuộc Ca²⁺',
          pin: { x: 204, y: 158 }
        },
        sr_ca: {
          vi: 'Lưới nội chất cơ (SR) & Ion Ca²⁺',
          en: 'Sarcoplasmic Reticulum & Ca²⁺ Ions',
          role: 'Kho dự trữ Ca²⁺ bao quanh tơ cơ; giải phóng ồ ạt Ca²⁺ khi có xung từ ống T, và bơm chủ động Ca²⁺ về kho để giãn cơ.',
          metrics: 'Bơm Ca²⁺-ATPase (SERCA) khi giãn cơ',
          pin: { x: 280, y: 66 }
        },
        m_line: {
          vi: 'Vạch M (M-Line)',
          en: 'M-Line (Center of Sarcomere)',
          role: 'Protein cấu trúc nằm chính giữa Sarcomere giúp cố định vị trí các sợi dày Myosin thẳng hàng.',
          metrics: 'Tâm đối xứng của Vùng H & Dải A',
          pin: { x: 280, y: 280 }
        },
        bands: {
          vi: 'Dải A, Dải I & Vùng H',
          en: 'A-Band, I-Band & H-Zone',
          role: 'Dải A = toàn bộ chiều dài Myosin (KHÔNG đổi); Dải I = chỉ có Actin (NGẮN lại); Vùng H = chỉ có Myosin ở giữa (NGẮN/biến mất).',
          metrics: 'A: Giữ nguyên · I & H: Ngắn lại',
          pin: { x: 280, y: 344 }
        }
      },
      quizPins: ['z_disc', 'actin', 'myosin', 'troponin', 'sr_ca', 'm_line'],
      steps: [
        {
          short: '1. Giải phóng Ca²⁺',
          title: 'Bước 1: Kích thích Thần kinh–Cơ & Giải phóng Ca²⁺ từ SR',
          tag: 'ACh → Ống T → Lưới nội chất cơ (SR) phóng Ca²⁺',
          mechanism: 'Xung điện từ neuron vận động giải phóng ACh làm khử cực màng sợi cơ (Sarcolemma), truyền sâu vào <b>Ống T (T-tubules)</b> kích thích <b>Lưới nội chất cơ (Sarcoplasmic Reticulum — SR)</b> mở kênh giải phóng ồ ạt ion <b>Ca²⁺</b> tràn vào bào tương cơ.',
          clinical: 'Trong bệnh <b>Nhược cơ (Myasthenia Gravis)</b>, tự kháng thể tấn công thụ thể ACh ở màng cơ vân khiến tín hiệu không kích hoạt được co cơ, gây sụp mi và yếu cơ.',
          trap: 'Bẫy IMAT: Khi cơ nghỉ, đầu Myosin vẫn chưa bám được vào Actin vì <b>Tropomyosin</b> đang nằm chắn ngang che kín các vị trí hoạt động trên sợi Actin.'
        },
        {
          short: '2. Ca²⁺ gắn Troponin',
          title: 'Bước 2: Ca²⁺ gắn Troponin → Dịch chuyển Tropomyosin',
          tag: 'Bộc lộ vị trí gắn Myosin trên Actin',
          mechanism: 'Ion <b>Ca²⁺</b> gắn đặc hiệu vào protein <b>Troponin</b> nằm dọc sợi mảnh. Sự gắn này làm Troponin biến đổi cấu hình không gian, kéo dây <b>Tropomyosin</b> dịch sang một bên và bộc lộ hàng loạt vị trí gắn Myosin trên chuỗi <b>Actin</b>.',
          clinical: 'Xét nghiệm <b>Troponin tim (cTnI / cTnT)</b> tăng cao trong máu là tiêu chuẩn vàng chẩn đoán <b>Nhồi máu cơ tim cấp</b> do tế bào cơ tim hoại tử giải phóng protein này.',
          trap: 'Nhớ chính xác tên protein trong đề IMAT: <b>Ca²⁺ gắn vào TROPONIN</b> (KHÔNG gắn trực tiếp vào Tropomyosin hay Actin!), từ đó mới kéo dịch chuyển Tropomyosin.'
        },
        {
          short: '3. Tạo cầu nối ngang',
          title: 'Bước 3: Hình thành Cầu nối ngang Actin–Myosin (Cross-Bridge)',
          tag: 'Đầu Myosin (đang nạp ADP + Pi) bám vào Actin',
          mechanism: 'Trước đó, đầu <b>Myosin</b> đã thủy phân sẵn 1 phân tử ATP thành <b>ADP + Pi</b> để nạp năng lượng ở tư thế "lên cò" (cocked position). Ngay khi vị trí trên Actin lộ ra, đầu Myosin lập tức bám chặt vào Actin tạo thành <b>Cầu nối ngang (Cross-Bridge)</b>.',
          clinical: 'Cơ vân (Skeletal) và Cơ tim (Cardiac) đều có vân ngang do sắp xếp đều đặn thành các Sarcomere, trong khi Cơ trơn (Smooth muscle) KHÔNG có Sarcomere và KHÔNG có Troponin.',
          trap: 'Cả sợi Actin lẫn sợi Myosin đều <b>KHÔNG hề bị co ngắn chiều dài</b>! Chúng chỉ <b>trượt lồng lên nhau</b> như các ngón tay đan xen.'
        },
        {
          short: '4. Nhát kéo (Power Stroke)',
          title: 'Bước 4: Nhát kéo trượt sợi (Power Stroke) — Biến đổi Dải A, I, H',
          tag: 'Thải ADP + Pi · Dải I & Vùng H NGẮN · Dải A GIỮ NGUYÊN',
          mechanism: 'Đầu Myosin giải phóng <b>ADP + Pi</b> và gập mạnh góc 45° kéo sợi mảnh <b>Actin trượt về phía Vạch M</b> ở tâm Sarcomere. Hai <b>Vạch Z</b> bị kéo xích lại gần nhau: chiều dài Sarcomere ngắn lại, <b>Dải I (I-band)</b> và <b>Vùng H (H-zone)</b> thu hẹp rõ rệt, trong khi <b>Dải A (A-band) GIỮ NGUYÊN 100%</b>.',
          clinical: 'Chuột rút cơ xảy ra khi kích thích lặp lại quá nhanh (co cứng uốn ván sinh lý — Tetanus) khiến các đơn vị vận động không kịp giãn.',
          trap: 'CÂU HỎI TỦ IMAT 100% PHẢI THUỘC: Khi Sarcomere co: <b>Z–Z ngắn lại, I-band ngắn lại, H-zone ngắn lại (hoặc biến mất)</b>; nhưng <b>A-band KHÔNG ĐỔI</b> (bằng đúng chiều dài sợi Myosin)!'
        },
        {
          short: '5. ATP tách & Giãn cơ',
          title: 'Bước 5: Gắn ATP mới để Tách cầu nối & Bơm Ca²⁺ hồi lưu (Relaxation)',
          tag: 'Cần ATP MỚI để tách Myosin · Thiếu ATP → Cứng tử thi',
          mechanism: 'Một phân tử <b>ATP MỚI</b> gắn vào đầu Myosin làm giảm ái lực với Actin, giúp đầu Myosin <b>tách rời khỏi Actin</b> (sau đó thủy phân ATP để lên cò lại). Khi ngừng xung thần kinh, bơm chủ động <b>Ca²⁺-ATPase</b> tốn ATP bơm Ca²⁺ trở lại Lưới nội chất cơ (SR), Tropomyosin che lại Actin và cơ giãn ra.',
          clinical: 'Hiện tượng <b>Cứng tử thi (Rigor Mortis)</b> xảy ra sau khi chết vài giờ vì tế bào hết hoàn toàn ATP: đầu Myosin bị khóa cứng dính chặt vào Actin không thể tách ra được!',
          trap: 'Bẫy tư duy IMAT: ATP vừa cần để <b>lên cò co cơ</b>, vừa bắt buộc để <b>TÁCH cầu nối ngang và GIÃN cơ</b> (bơm Ca²⁺ về SR). Không có ATP mới → cơ KHÔNG thể giãn!'
        }
      ]
    }
    ];

  // --- 4.2 RESPIRATORY SYSTEM (AIRWAYS, DIAPHRAGM & ALVEOLAR GAS EXCHANGE) ---
  function buildRespiratorySVG(sys, step) {
    const hide = simState.mode === 'quiz';
    const isInspire = step === 0 || step === 1;
    const isExpire = step === 4;
    const isO2Diff = step === 2;
    const isCO2Diff = step === 3;
    const lungScale = isInspire ? 1.05 : isExpire ? 0.95 : 1.0;
    const diaphY = isInspire ? 286 : isExpire ? 248 : 266;
    const palvText = isInspire ? 'P_phế nang = 758 mmHg (Hút khí vào)' : isExpire ? 'P_phế nang = 762 mmHg (Đẩy khí ra)' : 'Trao đổi khí thụ động (Fick’s Law)';

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Hệ Hô hấp và Phế nang">
        <defs>
          <marker id="resp-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="${PALETTE.venous}"/>
          </marker>
          <marker id="resp-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="${PALETTE.arterial}"/>
          </marker>
          <linearGradient id="cap-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${PALETTE.venous}"/>
            <stop offset="52%" stop-color="#8B5CF6"/>
            <stop offset="100%" stop-color="${PALETTE.arterial}"/>
          </linearGradient>
        </defs>

        <!-- Left Zone: Thoracic Cavity & Lungs -->
        <rect x="10" y="10" width="268" height="340" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="24" y="30" font-size="10.5" font-weight="700" fill="var(--text-secondary)">1. Cơ học Hô hấp (Lồng ngực & Phổi)</text>` : ''}

        <!-- Trachea with C-rings -->
        <g ${partAttrs('trachea')}>
          <rect x="134" y="42" width="22" height="84" rx="6" fill="#E0F2FE" stroke="${PALETTE.venous}" stroke-width="2"/>
          <path d="M 136 56 L 154 56 M 136 68 L 154 68 M 136 80 L 154 80 M 136 92 L 154 92 M 136 104 L 154 104" stroke="${PALETTE.venous}" stroke-width="2" opacity="0.65"/>
          ${svgLabel(202, 72, 'Khí quản', { fill: PALETTE.venous, size: 10 })}
        </g>

        <!-- Pleural Cavity & Lungs -->
        <g transform="translate(145, 190) scale(${lungScale}) translate(-145, -190)" style="transition: transform 0.45s cubic-bezier(0.16,1,0.3,1);">
          <g ${partAttrs('pleura')}>
            <!-- Right lung (viewer left) -->
            <path d="M 132 126 C 92 126 66 168 62 238 C 62 254 126 250 132 238 Z" fill="#FFE4E6" stroke="${PALETTE.muscle}" stroke-width="2.2"/>
            <!-- Left lung (viewer right) -->
            <path d="M 158 126 C 198 126 224 168 228 238 C 228 254 164 250 158 238 Z" fill="#FFE4E6" stroke="${PALETTE.muscle}" stroke-width="2.2"/>
          </g>

          <!-- Bronchi & Bronchioles -->
          <g ${partAttrs('bronchi')}>
            <path d="M 145 124 L 108 156 M 108 156 L 84 184 M 108 156 L 114 202 M 145 124 L 182 156 M 182 156 L 204 184 M 182 156 L 176 202"
                  fill="none" stroke="${PALETTE.venous}" stroke-width="4.5" stroke-linecap="round"/>
            ${svgLabel(98, 224, 'Phế quản', { fill: '#1E3A8A', size: 9.5 })}
          </g>
        </g>

        <!-- External Intercostal Rib Bars -->
        <g ${partAttrs('intercostals')}>
          <path d="M 50 144 Q 40 166 48 188 M 46 196 Q 38 218 48 236" fill="none" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
          <path d="M 240 144 Q 250 166 242 188 M 244 196 Q 252 218 242 236" fill="none" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
          ${svgLabel(46, 134, 'Cơ liên sườn', { fill: PALETTE.muscle, size: 8.5, anchor: 'start' })}
        </g>

        <!-- Moving Diaphragm -->
        <g ${partAttrs('diaphragm')}>
          <path d="M 54 294 Q 145 ${diaphY - 34} 236 294" fill="none" stroke="${PALETTE.muscle}" stroke-width="9" stroke-linecap="round" style="transition: all 0.45s ease;"/>
          ${svgLabel(145, 316, isInspire ? 'Cơ hoành CO (Hạ phẳng ↓)' : isExpire ? 'Cơ hoành GIÃN (Vòm lên ↑)' : 'Cơ hoành (Diaphragm)', { fill: PALETTE.muscle, size: 10 })}
        </g>

        <!-- Airflow arrow in Trachea -->
        ${isInspire ? `<path d="M 145 40 L 145 118" fill="none" stroke="${PALETTE.accent}" stroke-width="3.5" stroke-dasharray="6 5" class="anat-flow-line" marker-end="url(#resp-blue)"/>` : ''}
        ${isExpire ? `<path d="M 145 118 L 145 40" fill="none" stroke="${PALETTE.arterial}" stroke-width="3.5" stroke-dasharray="6 5" class="anat-flow-line" marker-end="url(#resp-red)"/>` : ''}

        <!-- Connector Zoom Line to Alveolus -->
        <path d="M 206 184 L 294 128" stroke="var(--border-color)" stroke-width="1.5" stroke-dasharray="4 4"/>
        <circle cx="206" cy="184" r="6" fill="none" stroke="${PALETTE.accent}" stroke-width="2"/>

        <!-- Right Zone: Magnified Alveolus & Capillary Gas Exchange -->
        <rect x="290" y="10" width="260" height="340" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="304" y="30" font-size="10.5" font-weight="700" fill="var(--text-secondary)">2. Phóng đại Phế nang & Mao mạch phổi</text>` : ''}

        <!-- Alveolar Sac -->
        <g ${partAttrs('alveolus')}>
          <path d="M 398 54 L 398 92 C 350 96 332 140 342 182 C 350 218 384 234 422 234 C 460 234 494 216 502 180 C 512 138 490 96 446 92 L 446 54"
                fill="#FEFCE8" stroke="#CA8A04" stroke-width="3"/>
          <!-- Surfactant inner film -->
          <path d="M 356 176 C 362 206 388 220 422 220 C 456 220 482 206 488 176" fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-dasharray="4 3"/>
          ${svgLabel(422, 128, 'Phế nang (Alveolus)', { fill: '#854D0E', size: 11.5 })}
          ${svgLabel(422, 146, 'pO₂ = 104 · pCO₂ = 40 mmHg', { fill: '#A16207', size: 9.5, weight: 600 })}
          ${svgLabel(422, 206, 'Lớp Surfactant (Tế bào loại II)', { fill: '#0284C7', size: 9 })}
        </g>

        <!-- Respiratory Membrane Highlight Bar -->
        <g ${partAttrs('resp_membrane')}>
          <rect x="358" y="232" width="128" height="12" rx="4" fill="#FEF08A" stroke="#CA8A04" stroke-width="1.5"/>
          ${svgLabel(422, 241, 'Màng hô hấp (~0.5 µm)', { fill: '#713F12', size: 8.5 })}
        </g>

        <!-- Pulmonary Capillary wrapping below Alveolus -->
        <g ${partAttrs('capillary')}>
          <path d="M 304 274 C 344 252 496 252 536 274 L 536 306 C 496 286 344 286 304 306 Z"
                fill="url(#cap-grad)" opacity="0.22" stroke="url(#cap-grad)" stroke-width="3"/>
          <!-- Flowing RBCs -->
          <ellipse cx="334" cy="284" rx="10" ry="6" fill="${PALETTE.venous}"/>
          <ellipse cx="420" cy="274" rx="10" ry="6" fill="#9333EA"/>
          <ellipse cx="504" cy="284" rx="10" ry="6" fill="${PALETTE.arterial}"/>
          <path d="M 312 288 Q 420 264 526 288" fill="none" stroke="url(#cap-grad)" stroke-width="3" stroke-dasharray="7 6" class="anat-flow-line"/>
          ${svgLabel(340, 322, 'Từ ĐM Phổi (CO₂↑)', { fill: PALETTE.venous, size: 9 })}
          ${svgLabel(502, 322, 'Về TM Phổi (O₂↑)', { fill: PALETTE.arterial, size: 9 })}
        </g>

        <!-- O2 & CO2 Diffusion Arrows -->
        <g opacity="${isO2Diff ? 1 : 0.45}">
          <path d="M 392 162 L 392 268" fill="none" stroke="${PALETTE.arterial}" stroke-width="${isO2Diff ? 4 : 2.2}" stroke-dasharray="6 4" class="${isO2Diff ? 'anat-flow-line' : ''}" marker-end="url(#resp-red)"/>
          ${svgLabel(372, 184, 'O₂ ↓', { fill: PALETTE.arterial, size: 11 })}
        </g>
        <g opacity="${isCO2Diff ? 1 : 0.45}">
          <path d="M 454 268 L 454 162" fill="none" stroke="${PALETTE.venous}" stroke-width="${isCO2Diff ? 4 : 2.2}" stroke-dasharray="6 4" class="${isCO2Diff ? 'anat-flow-line' : ''}" marker-end="url(#resp-blue)"/>
          ${svgLabel(478, 184, 'CO₂ ↑', { fill: PALETTE.venous, size: 11 })}
        </g>

        <!-- Status Footer Bar -->
        <rect x="10" y="358" width="540" height="32" rx="8" fill="var(--bg-card)" stroke="var(--border-color)"/>
        <text x="280" y="378" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)" font-family="JetBrains Mono, monospace">${palvText}</text>

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }

  // --- 4.3 DIGESTIVE SYSTEM (GI TRACT, PERISTALSIS & ENZYME/pH MAP) ---
  function buildDigestiveSVG(sys, step) {
    const hide = simState.mode === 'quiz';
    const bolusPos = [
      { x: 162, y: 58 },
      { x: 186, y: 116 },
      { x: 244, y: 174 },
      { x: 214, y: 238 },
      { x: 194, y: 294 }
    ][step] || { x: 162, y: 58 };

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Hệ Tiêu hóa và Enzyme">
        <rect x="10" y="10" width="330" height="380" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        <rect x="352" y="10" width="198" height="380" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="366" y="32" font-size="11" font-weight="700" fill="var(--text-primary)">Bản đồ Enzyme & pH IMAT</text>` : ''}

        <!-- Oral Cavity & Salivary Glands -->
        <g ${partAttrs('mouth')}>
          <path d="M 122 44 C 122 30 198 30 198 54 L 198 76 L 146 76 C 128 76 122 64 122 44 Z" fill="${step === 0 ? '#FDE68A' : '#FFE4E6'}" stroke="${PALETTE.muscle}" stroke-width="2.2"/>
          <circle cx="136" cy="54" r="6" fill="#FBBF24" stroke="#B45309" stroke-width="1.4"/>
          ${svgLabel(82, 56, 'Miệng (pH 7)', { fill: 'var(--text-primary)', size: 9.5 })}
        </g>

        <!-- Esophagus -->
        <g ${partAttrs('esophagus')}>
          <path d="M 176 74 L 196 74 L 196 146 L 176 146 Z" fill="${step === 1 ? '#FDE68A' : '#FECDD3'}" stroke="${PALETTE.muscle}" stroke-width="2"/>
          ${step === 1 ? `<path d="M 186 78 L 186 140" stroke="${PALETTE.accent}" stroke-width="3" stroke-dasharray="5 4" class="anat-flow-line"/>` : ''}
          ${svgLabel(238, 112, 'Thực quản', { fill: 'var(--text-secondary)', size: 9.5 })}
        </g>

        <!-- Liver -->
        <g ${partAttrs('liver')}>
          <path d="M 62 152 C 74 134 156 132 172 154 C 176 172 146 198 112 200 C 76 202 54 176 62 152 Z"
                fill="${step === 3 ? '#B45309' : '#D97706'}" fill-opacity="0.32" stroke="${PALETTE.renal}" stroke-width="2.4"/>
          ${svgLabel(116, 170, 'Gan (Tạo Mật)', { fill: '#78350F', size: 10 })}
        </g>

        <!-- Gallbladder -->
        <g ${partAttrs('gallbladder')}>
          <ellipse cx="148" cy="204" rx="16" ry="10" fill="#A7F3D0" stroke="#059669" stroke-width="2"/>
          ${svgLabel(104, 218, 'Túi mật', { fill: '#047857', size: 9 })}
        </g>

        <!-- Stomach -->
        <g ${partAttrs('stomach')}>
          <path d="M 186 144 C 220 132 288 144 284 188 C 280 220 232 232 204 214 C 194 206 184 184 186 144 Z"
                fill="${step === 2 ? '#FDA4AF' : '#FFE4E6'}" stroke="${PALETTE.arterial}" stroke-width="${step === 2 ? 3 : 2.2}"/>
          ${svgLabel(240, 178, 'Dạ dày', { fill: '#881337', size: 11 })}
          ${svgLabel(240, 192, 'pH 1.5–2.0', { fill: '#9F1239', size: 9 })}
        </g>

        <!-- Pancreas -->
        <g ${partAttrs('pancreas')}>
          <path d="M 192 224 C 218 212 276 210 296 226 C 296 238 250 246 196 238 Z"
                fill="${step === 3 ? '#FDE047' : '#FEF08A'}" stroke="#CA8A04" stroke-width="2.2"/>
          ${svgLabel(256, 232, 'Tụy (pH 8)', { fill: '#713F12', size: 9.5 })}
        </g>

        <!-- Large Intestine Frame -->
        <g ${partAttrs('large_intestine')}>
          <path d="M 96 346 L 96 256 C 96 244 114 242 132 242 L 266 242 C 286 242 296 252 296 266 L 296 344 C 296 356 268 358 240 358 L 194 358 L 194 378"
                fill="none" stroke="${step === 4 ? '#92400E' : '#B45309'}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"/>
          <path d="M 96 346 L 96 256 C 96 244 114 242 132 242 L 266 242 C 286 242 296 252 296 266 L 296 344 C 296 356 268 358 240 358 L 194 358 L 194 378"
                fill="none" stroke="${PALETTE.renal}" stroke-width="2" stroke-dasharray="5 5"/>
          ${svgLabel(86, 368, 'Ruột già', { fill: PALETTE.renal, size: 9.5 })}
        </g>

        <!-- Coiled Small Intestine & Duodenum -->
        <g ${partAttrs('small_intestine')}>
          <path d="M 206 218 C 194 238 148 258 146 272 C 144 284 252 272 254 288 C 256 304 146 296 146 312 C 146 328 246 322 246 336"
                fill="none" stroke="${step === 3 || step === 4 ? PALETTE.muscle : '#FB7185'}" stroke-width="14" stroke-linecap="round"/>
          ${svgLabel(198, 304, 'Ruột non (Villi)', { fill: '#FFFFFF', size: 9.5 })}
        </g>

        <!-- Active Moving Bolus / Chyme Marker -->
        <circle cx="${bolusPos.x}" cy="${bolusPos.y}" r="9" fill="${PALETTE.accent}" stroke="#FFFFFF" stroke-width="2.5" style="transition: all 0.4s ease;"/>

        <!-- Right Panel: Live pH & Enzyme Reference Table inside SVG -->
        ${[
          { y: 50, active: step === 0, region: 'Khoang miệng', ph: 'pH 6.8–7.0', enz: 'Salivary Amylase', sub: 'Tinh bột → Maltose' },
          { y: 126, active: step === 2, region: 'Dạ dày', ph: 'pH 1.5–2.0', enz: 'Pepsin (+ HCl)', sub: 'Protein → Polypeptide' },
          { y: 202, active: step === 3, region: 'Tá tràng (Tụy + Mật)', ph: 'pH 7.8–8.2', enz: 'Trypsin · Lipase · Amylase', sub: 'Nhũ tương Lipid + Cắt đa phân' },
          { y: 288, active: step === 4, region: 'Ruột non & Ruột già', ph: 'pH 7.5 / 7.0', enz: 'Maltase · Peptidase', sub: 'Hấp thu Glucose, AA, Acid béo, H₂O' }
        ]
          .map(
            (row) => `
          <g transform="translate(364, ${row.y})">
            <rect x="0" y="0" width="174" height="${row.y === 202 ? 74 : 66}" rx="8"
                  fill="${row.active ? 'var(--accent-soft)' : 'var(--bg-card)'}"
                  stroke="${row.active ? 'var(--accent)' : 'var(--border-color)'}" stroke-width="${row.active ? 2 : 1}"/>
            <text x="10" y="18" font-size="10.5" font-weight="700" fill="var(--text-primary)">${row.region}</text>
            <text x="164" y="18" text-anchor="end" font-size="9.5" font-weight="700" fill="var(--accent)" font-family="JetBrains Mono, monospace">${row.ph}</text>
            <text x="10" y="36" font-size="10" font-weight="700" fill="${PALETTE.arterial}">${row.enz}</text>
            <text x="10" y="52" font-size="9.2" fill="var(--text-secondary)">${row.sub}</text>
          </g>
        `
          )
          .join('')}

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }

  // --- 4.4 NEURON, CHEMICAL SYNAPSE & ACTION POTENTIAL ---
  function buildNeuronSVG(sys, step) {
    const hide = simState.mode === 'quiz';
    const stim = simState.stimMv;
    const fired = stim >= -55;
    // Map step 0..4 to key ms along AP curve
    const stepTimes = [0.6, 1.85, 3.3, 4.6, 5.4];
    const tMs = stepTimes[step] || 0.6;

    function apVoltage(t) {
      if (!fired) {
        if (t >= 0.7 && t <= 2.3) {
          return -70 + (stim - -70) * Math.sin(((t - 0.7) / 1.6) * Math.PI);
        }
        return -70;
      }
      if (t < 0.7) return -70;
      if (t < 1.15) return -70 + 15 * ((t - 0.7) / 0.45);
      if (t < 1.95) return -55 + 90 * ((t - 1.15) / 0.8);
      if (t < 3.1) return 35 - 105 * ((t - 1.95) / 1.15);
      if (t < 4.5) return -70 - 12 * Math.sin(((t - 3.1) / 1.4) * Math.PI);
      return -70;
    }

    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const tt = i * 0.1;
      const v = apVoltage(tt);
      const x = 62 + (tt / 6) * 462;
      const y = 216 + ((45 - v) / 145) * 144;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    const curV = Math.round(apVoltage(tMs));
    const curX = 62 + (tMs / 6) * 462;
    const curY = 216 + ((45 - curV) / 145) * 144;
    const threshY = 216 + ((45 - -55) / 145) * 144;
    const restY = 216 + ((45 - -70) / 145) * 144;

    const caActive = step >= 3 && fired;
    const achReleased = step >= 3 && fired;
    const postOpen = step === 4 && fired;

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Neuron, Synapse hóa học và Điện thế hoạt động">
        <!-- TOP HALF: Neuron & Magnified Chemical Synapse -->
        <rect x="10" y="10" width="540" height="178" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="24" y="28" font-size="10.5" font-weight="700" fill="var(--text-secondary)">1. Cấu tạo Neuron & Synapse hóa học (ACh / Noradrenaline)</text>` : ''}

        <!-- Soma & Dendrites -->
        <g ${partAttrs('soma')}>
          <path d="M 38 60 L 58 78 M 34 86 L 56 88 M 40 116 L 60 98 M 58 50 L 70 72 M 62 126 L 72 104" stroke="${PALETTE.nerve}" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="76" cy="88" r="24" fill="#FEF08A" stroke="#CA8A04" stroke-width="2.4"/>
          <circle cx="76" cy="88" r="8" fill="#CA8A04" opacity="0.5"/>
          ${svgLabel(76, 128, 'Thân & Sợi nhánh', { fill: 'var(--text-primary)', size: 9.5 })}
        </g>

        <!-- Axon & Myelin Sheath -->
        <g ${partAttrs('myelin')}>
          <line x1="100" y1="88" x2="294" y2="88" stroke="#CA8A04" stroke-width="5"/>
          <rect x="116" y="76" width="44" height="24" rx="10" fill="#DBEAFE" stroke="${PALETTE.venous}" stroke-width="2"/>
          <rect x="172" y="76" width="44" height="24" rx="10" fill="#DBEAFE" stroke="${PALETTE.venous}" stroke-width="2"/>
          <rect x="228" y="76" width="44" height="24" rx="10" fill="#DBEAFE" stroke="${PALETTE.venous}" stroke-width="2"/>
          ${step === 1 || step === 2 ? `<path d="M 106 72 Q 166 44 222 72 Q 254 52 288 76" fill="none" stroke="${PALETTE.nerve}" stroke-width="3" stroke-dasharray="6 4" class="anat-flow-line"/>` : ''}
          ${svgLabel(194, 120, 'Bao Myelin & Eo Ranvier', { fill: PALETTE.venous, size: 9.5 })}
        </g>

        <!-- Magnified Chemical Synapse Box -->
        <rect x="304" y="34" width="234" height="142" rx="10" fill="var(--bg-card)" stroke="var(--border-color)"/>

        <!-- Presynaptic Knob -->
        <g ${partAttrs('presynaptic')}>
          <path d="M 314 82 L 352 82 C 384 54 416 64 418 106 C 416 146 384 156 352 128 L 314 128"
                fill="#FEF9C3" stroke="#CA8A04" stroke-width="2.4"/>
          <!-- Voltage-gated Ca2+ channel -->
          <rect x="368" y="54" width="18" height="10" rx="3" fill="${caActive ? PALETTE.nerve : '#CBD5E1'}" stroke="#854D0E" stroke-width="1.5"/>
          ${caActive ? `<text x="377" y="49" text-anchor="middle" font-size="9" font-weight="800" fill="#B45309">Ca²⁺ ↓</text>` : ''}
          ${svgLabel(356, 166, 'Màng trước & Ca²⁺', { fill: '#854D0E', size: 8.8 })}
        </g>

        <!-- Synaptic Vesicles -->
        <g ${partAttrs('vesicles')}>
          <circle cx="${achReleased ? 404 : 382}" cy="88" r="9" fill="#FDE047" stroke="#A16207" stroke-width="1.8" style="transition: all 0.35s ease;"/>
          <circle cx="${achReleased ? 406 : 386}" cy="118" r="9" fill="#FDE047" stroke="#A16207" stroke-width="1.8" style="transition: all 0.35s ease;"/>
          <circle cx="364" cy="104" r="8" fill="#FDE047" stroke="#A16207" stroke-width="1.6"/>
        </g>

        <!-- Synaptic Cleft & Diffusing Neurotransmitters -->
        <g ${partAttrs('synapse_cleft')}>
          <rect x="420" y="52" width="32" height="106" fill="rgba(42,111,104,0.06)"/>
          ${achReleased ? `
            <circle cx="430" cy="84" r="3.5" fill="${PALETTE.arterial}"/>
            <circle cx="442" cy="98" r="3.5" fill="${PALETTE.arterial}"/>
            <circle cx="434" cy="112" r="3.5" fill="${PALETTE.arterial}"/>
            <circle cx="444" cy="126" r="3.5" fill="${PALETTE.arterial}"/>
          ` : ''}
          ${svgLabel(436, 46, 'Khe Synapse', { fill: 'var(--text-secondary)', size: 8.5 })}
        </g>

        <!-- Postsynaptic Membrane & Receptors -->
        <g ${partAttrs('postsynaptic')}>
          <path d="M 460 56 C 452 84 452 128 460 156 L 528 156 L 528 56 Z" fill="${postOpen ? '#FFE4E6' : '#F1F5F9'}" stroke="${postOpen ? PALETTE.arterial : '#64748B'}" stroke-width="2.2"/>
          <!-- Ligand-gated Na+ receptors -->
          <rect x="452" y="76" width="16" height="14" rx="3" fill="${postOpen ? PALETTE.arterial : '#94A3B8'}"/>
          <rect x="452" y="116" width="16" height="14" rx="3" fill="${postOpen ? PALETTE.arterial : '#94A3B8'}"/>
          ${postOpen ? `<text x="496" y="96" text-anchor="middle" font-size="9.5" font-weight="800" fill="${PALETTE.arterial}">Na⁺ → EPSP</text>` : ''}
          ${svgLabel(494, 166, 'Thụ thể màng sau', { fill: 'var(--text-primary)', size: 8.8 })}
        </g>

        <!-- BOTTOM HALF: Live Action Potential Graph -->
        <g ${partAttrs('ap_graph')}>
          <rect x="10" y="196" width="540" height="194" rx="12" fill="#0F172A" stroke="var(--border-color)"/>
          <text x="24" y="214" font-size="10.5" font-weight="700" fill="#E2E8F0">2. Đồ thị Điện thế hoạt động (Action Potential)</text>
          <text x="536" y="214" text-anchor="end" font-size="10.5" font-weight="700" fill="${fired ? '#34D399' : '#FBBF24'}" font-family="JetBrains Mono, monospace">
            Vm = ${curV > 0 ? '+' + curV : curV} mV · Kích thích ${stim} mV (${fired ? 'Đạt ngưỡng' : 'Dưới ngưỡng'})
          </text>

          <!-- Axes -->
          <line x1="62" y1="224" x2="62" y2="366" stroke="#475569" stroke-width="1.4"/>
          <line x1="62" y1="366" x2="528" y2="366" stroke="#475569" stroke-width="1.4"/>

          <!-- Threshold & Resting lines -->
          <line x1="62" y1="${threshY.toFixed(1)}" x2="526" y2="${threshY.toFixed(1)}" stroke="${PALETTE.nerve}" stroke-dasharray="5 4" stroke-width="1.3"/>
          <text x="524" y="${(threshY - 5).toFixed(1)}" text-anchor="end" font-size="9" fill="#FDE047" font-family="JetBrains Mono, monospace">Ngưỡng −55 mV</text>

          <line x1="62" y1="${restY.toFixed(1)}" x2="526" y2="${restY.toFixed(1)}" stroke="#38BDF8" stroke-dasharray="3 4" stroke-width="1.2"/>
          <text x="524" y="${(restY + 11).toFixed(1)}" text-anchor="end" font-size="9" fill="#7DD3FC" font-family="JetBrains Mono, monospace">Nghỉ −70 mV</text>

          <!-- Y Axis Values -->
          <text x="55" y="232" text-anchor="end" font-size="9" fill="#CBD5E1" font-family="JetBrains Mono, monospace">+35</text>
          <text x="55" y="266" text-anchor="end" font-size="9" fill="#CBD5E1" font-family="JetBrains Mono, monospace">0</text>
          <text x="55" y="${(threshY + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#FDE047" font-family="JetBrains Mono, monospace">-55</text>
          <text x="55" y="${(restY + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#7DD3FC" font-family="JetBrains Mono, monospace">-70</text>
          <text x="55" y="362" text-anchor="end" font-size="9" fill="#94A3B8" font-family="JetBrains Mono, monospace">-90</text>

          <!-- Curve -->
          <polyline points="${pts.join(' ')}" fill="none" stroke="${fired ? PALETTE.arterial : '#94A3B8'}" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Active cursor -->
          <line x1="${curX.toFixed(1)}" y1="224" x2="${curX.toFixed(1)}" y2="366" stroke="rgba(255,255,255,0.28)" stroke-dasharray="3 3"/>
          <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="6.5" fill="${PALETTE.nerve}" stroke="#FFFFFF" stroke-width="2"/>
          <text x="295" y="382" text-anchor="middle" font-size="9.5" fill="#94A3B8">Thời gian (0 → 6.0 ms) · Khử cực (Na⁺ vào) → Tái cực (K⁺ ra) → Quá phân cực</text>
        </g>

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }

  // --- 4.5 NEPHRON & COUNTERCURRENT MULTIPLIER ---
  function buildNephronSVG(sys, step) {
    const hide = simState.mode === 'quiz';
    const adh = simState.adhLevel;
    const osm = adh === 2 ? 1150 : adh === 1 ? 620 : 120;
    const aqCount = adh === 2 ? 5 : adh === 1 ? 3 : 1;

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Nephron và Cơ chế ngược dòng">
        <defs>
          <linearGradient id="medulla-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#92400E" stop-opacity="0.06"/>
            <stop offset="100%" stop-color="#92400E" stop-opacity="0.24"/>
          </linearGradient>
        </defs>

        <!-- Cortex & Medulla Layers -->
        <rect x="10" y="10" width="540" height="156" rx="10" fill="var(--bg-subtle)" fill-opacity="0.55" stroke="var(--border-color)"/>
        <rect x="10" y="166" width="540" height="186" rx="10" fill="url(#medulla-grad)" stroke="var(--border-color)"/>
        <line x1="10" y1="166" x2="550" y2="166" stroke="${PALETTE.renal}" stroke-dasharray="6 4" stroke-width="1.4"/>

        ${!hide ? `
          <text x="24" y="30" font-size="10.5" font-weight="700" fill="var(--text-secondary)">VỎ THẬN (Cortex · ~300 mOsm/L)</text>
          <text x="24" y="186" font-size="10" font-weight="700" fill="${PALETTE.renal}">TỦY NGOÀI (600 mOsm/L)</text>
          <text x="24" y="338" font-size="10" font-weight="700" fill="${PALETTE.renal}">TỦY SÂU (Tới 1200 mOsm/L — Ưu trương)</text>
        ` : ''}

        <!-- Afferent (WIDE) & Efferent (NARROW) Arterioles -->
        <g ${partAttrs('arterioles')}>
          <path d="M 28 74 L 88 94" stroke="${PALETTE.arterial}" stroke-width="9" stroke-linecap="round"/>
          <path d="M 114 96 L 154 64" stroke="${PALETTE.arterial}" stroke-width="4.5" stroke-linecap="round"/>
          ${svgLabel(54, 58, 'ĐM đến (Rộng)', { fill: PALETTE.arterial, size: 8.8 })}
          ${svgLabel(146, 54, 'ĐM đi (Hẹp)', { fill: PALETTE.arterial, size: 8.8 })}
        </g>

        <!-- Glomerulus & Bowman's Capsule -->
        <g ${partAttrs('glomerulus')}>
          <circle cx="102" cy="112" r="34" fill="#FEF3C7" stroke="${PALETTE.renal}" stroke-width="${step === 0 ? 3.6 : 2.5}"/>
          <circle cx="102" cy="112" r="19" fill="${PALETTE.arterial}" opacity="0.88" stroke="#881337" stroke-width="2"/>
          ${step === 0 ? `<circle cx="102" cy="112" r="27" fill="none" stroke="${PALETTE.arterial}" stroke-width="2.5" stroke-dasharray="4 4" class="anat-flow-line"/>` : ''}
          ${svgLabel(102, 158, 'Cầu thận & Bao Bowman', { fill: PALETTE.renal, size: 9.5 })}
        </g>

        <!-- Proximal Convoluted Tubule (PCT) -->
        <g ${partAttrs('pct')}>
          <path d="M 136 112 C 154 64 176 144 198 92 C 212 66 226 88 228 148"
                fill="none" stroke="${step === 1 ? PALETTE.arterial : '#FB7185'}" stroke-width="15" stroke-linecap="round"/>
          ${step === 1 ? `<path d="M 140 110 C 154 66 176 142 198 92 C 212 68 226 88 228 146" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="6 6" class="anat-flow-line"/>` : ''}
          ${svgLabel(192, 62, 'Ống lượn gần (PCT · 100% Glu)', { fill: PALETTE.arterial, size: 9.5 })}
        </g>

        <!-- Descending Limb of Loop of Henle (Water Permeable) -->
        <g ${partAttrs('henle_desc')}>
          <path d="M 228 148 L 228 310 C 228 334 258 338 270 332"
                fill="none" stroke="${step === 2 ? PALETTE.venous : '#38BDF8'}" stroke-width="13" stroke-linecap="round"/>
          ${svgLabel(172, 238, 'Nhánh xuống', { fill: PALETTE.venous, size: 9.5 })}
          ${svgLabel(172, 252, 'H₂O ra ← (Thấm nước)', { fill: PALETTE.venous, size: 9, weight: 600 })}
          <!-- Water exit arrows -->
          <path d="M 220 210 L 196 210 M 220 250 L 196 250 M 220 290 L 196 290" stroke="${PALETTE.venous}" stroke-width="${step === 2 ? 3 : 1.8}" stroke-linecap="round"/>
        </g>

        <!-- Ascending Limb of Loop of Henle (NaCl Active Pump, Water Impermeable) -->
        <g ${partAttrs('henle_asc')}>
          <path d="M 270 332 C 292 334 306 322 306 300 L 306 138"
                fill="none" stroke="${step === 2 ? '#92400E' : '#B45309'}" stroke-width="15" stroke-linecap="round"/>
          ${svgLabel(364, 238, 'Nhánh lên', { fill: PALETTE.renal, size: 9.5 })}
          ${svgLabel(364, 252, '→ NaCl ra (Kín nước!)', { fill: PALETTE.renal, size: 9, weight: 600 })}
          <!-- Salt exit arrows -->
          <path d="M 314 210 L 338 210 M 314 250 L 338 250 M 314 290 L 338 290" stroke="${PALETTE.nerve}" stroke-width="${step === 2 ? 3.2 : 2}" stroke-linecap="round"/>
        </g>

        <!-- Distal Convoluted Tubule (DCT) -->
        <g ${partAttrs('dct')}>
          <path d="M 306 138 C 324 72 362 132 396 86 C 418 66 444 82 466 96"
                fill="none" stroke="${step === 3 ? PALETTE.accent : '#10B981'}" stroke-width="15" stroke-linecap="round"/>
          ${svgLabel(382, 60, 'Ống lượn xa (DCT · Aldosterone)', { fill: PALETTE.accent, size: 9.5 })}
        </g>

        <!-- Collecting Duct (ADH Aquaporin-2 Responsive) -->
        <g ${partAttrs('collecting_duct')}>
          <path d="M 466 86 L 466 340" fill="none" stroke="${adh === 2 ? '#92400E' : adh === 1 ? '#D97706' : '#FBBF24'}" stroke-width="20" stroke-linecap="round"/>
          ${Array.from({ length: aqCount })
            .map((_, i) => {
              const py = 160 + i * 36;
              return `<line x1="476" y1="${py}" x2="508" y2="${py}" stroke="${PALETTE.venous}" stroke-width="3" stroke-dasharray="4 3" class="${step === 4 || adh === 2 ? 'anat-flow-line' : ''}"/>`;
            })
            .join('')}
          ${svgLabel(518, 226, 'Ống góp', { fill: PALETTE.renal, size: 10 })}
          ${svgLabel(518, 240, '(ADH → AQP2)', { fill: PALETTE.venous, size: 8.8 })}
        </g>

        <!-- Footer Osmolarity Strip -->
        <rect x="10" y="360" width="540" height="30" rx="8" fill="var(--bg-card)" stroke="var(--border-color)"/>
        <text x="280" y="379" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)" font-family="JetBrains Mono, monospace">
          Nước tiểu cuối: ${osm} mOsm/L · Kênh Aquaporin-2: ${adh === 2 ? 'Mở tối đa' : adh === 1 ? 'Trung bình' : 'Rất ít (Loãng)'}
        </text>

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }

  // --- 4.6 ENDOCRINE SYSTEM (HYPOTHALAMUS – PITUITARY – TARGET AXIS) ---
  function buildEndocrineSVG(sys, step) {
    const hide = simState.mode === 'quiz';
    const fbActive = step === 3;
    const postActive = step === 4;

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Trục Hạ đồi - Tuyến yên - Tuyến đích">
        <defs>
          <marker id="endo-teal" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="${PALETTE.accent}"/>
          </marker>
          <marker id="endo-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="${PALETTE.arterial}"/>
          </marker>
          <marker id="endo-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="${PALETTE.nerve}"/>
          </marker>
        </defs>

        <rect x="10" y="10" width="540" height="380" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="24" y="30" font-size="10.5" font-weight="700" fill="var(--text-secondary)">Trục Điều hòa Nội tiết & Phản hồi ngược âm tính (Negative Feedback)</text>` : ''}

        <!-- Hypothalamus -->
        <g ${partAttrs('hypothalamus')}>
          <rect x="156" y="42" width="210" height="50" rx="12" fill="${step === 0 ? '#CCFBF1' : 'var(--bg-card)'}" stroke="${PALETTE.accent}" stroke-width="${step === 0 ? 3 : 2.2}"/>
          ${svgLabel(261, 64, 'Vùng Hạ đồi (Hypothalamus)', { fill: 'var(--text-primary)', size: 11.5 })}
          ${svgLabel(261, 80, 'Tiết TRH · CRH · GnRH · Tổng hợp ADH/Oxy', { fill: 'var(--accent)', size: 9, weight: 600 })}
        </g>

        <!-- Portal Vessels (Left path to Anterior) -->
        <g ${partAttrs('portal')}>
          <path d="M 206 92 L 206 148" fill="none" stroke="${PALETTE.accent}" stroke-width="${step === 0 ? 4 : 2.5}" stroke-dasharray="6 4" class="${step === 0 ? 'anat-flow-line' : ''}" marker-end="url(#endo-teal)"/>
          ${svgLabel(144, 124, 'Hệ mạch cửa yên', { fill: 'var(--accent)', size: 9 })}
        </g>

        <!-- Neurosecretory Axons (Right path to Posterior) -->
        <path d="M 326 92 L 326 148" fill="none" stroke="${PALETTE.nerve}" stroke-width="${postActive ? 4 : 2.5}" stroke-dasharray="5 4" class="${postActive ? 'anat-flow-line' : ''}" marker-end="url(#endo-gold)"/>
        ${svgLabel(394, 124, 'Sợi trục thần kinh', { fill: '#B45309', size: 9 })}

        <!-- Anterior Pituitary -->
        <g ${partAttrs('anterior_pit')}>
          <rect x="118" y="154" width="144" height="58" rx="12" fill="${step === 1 ? '#CCFBF1' : 'var(--bg-card)'}" stroke="${PALETTE.accent}" stroke-width="${step === 1 ? 3 : 2.2}"/>
          ${svgLabel(190, 178, 'Thùy trước Tuyến yên', { fill: 'var(--text-primary)', size: 11 })}
          ${svgLabel(190, 196, 'TSH · ACTH · FSH/LH · GH', { fill: 'var(--accent)', size: 9.2, weight: 600 })}
        </g>

        <!-- Posterior Pituitary -->
        <g ${partAttrs('posterior_pit')}>
          <rect x="278" y="154" width="152" height="58" rx="12" fill="${postActive ? '#FEF9C3' : 'var(--bg-card)'}" stroke="${PALETTE.nerve}" stroke-width="${postActive ? 3 : 2.2}"/>
          ${svgLabel(354, 178, 'Thùy sau Tuyến yên', { fill: 'var(--text-primary)', size: 11 })}
          ${svgLabel(354, 196, 'Dự trữ ADH & Oxytocin', { fill: '#A16207', size: 9.2, weight: 600 })}
        </g>

        <!-- Tropic Hormone Arrows Down -->
        <path d="M 152 212 L 114 274" fill="none" stroke="${PALETTE.accent}" stroke-width="${step === 1 || step === 2 ? 3.2 : 2}" stroke-dasharray="6 4" class="${step === 1 || step === 2 ? 'anat-flow-line' : ''}" marker-end="url(#endo-teal)"/>
        <path d="M 190 212 L 244 274" fill="none" stroke="${PALETTE.accent}" stroke-width="${step === 1 || step === 2 ? 3.2 : 2}" stroke-dasharray="6 4" class="${step === 1 || step === 2 ? 'anat-flow-line' : ''}" marker-end="url(#endo-teal)"/>
        <path d="M 226 212 L 368 274" fill="none" stroke="${PALETTE.accent}" stroke-width="${step === 1 || step === 2 ? 3.2 : 2}" stroke-dasharray="6 4" class="${step === 1 || step === 2 ? 'anat-flow-line' : ''}" marker-end="url(#endo-teal)"/>
        ${svgLabel(116, 248, 'TSH', { fill: 'var(--accent)', size: 9.5 })}
        ${svgLabel(232, 248, 'ACTH', { fill: 'var(--accent)', size: 9.5 })}
        ${svgLabel(314, 244, 'FSH / LH', { fill: 'var(--accent)', size: 9.5 })}

        <!-- Posterior Pituitary Direct Target Arrow -->
        <path d="M 404 212 L 486 274" fill="none" stroke="${PALETTE.nerve}" stroke-width="${postActive ? 3.5 : 2}" stroke-dasharray="6 4" class="${postActive ? 'anat-flow-line' : ''}" marker-end="url(#endo-gold)"/>
        <rect x="448" y="280" width="90" height="72" rx="10" fill="${postActive ? '#FEF9C3' : 'var(--bg-card)'}" stroke="${PALETTE.nerve}" stroke-width="${postActive ? 2.8 : 1.8}"/>
        ${svgLabel(493, 306, 'Thận & Tử cung', { fill: 'var(--text-primary)', size: 9.5 })}
        ${svgLabel(493, 324, 'ADH (Nước)', { fill: '#A16207', size: 8.8 })}
        ${svgLabel(493, 338, 'Oxytocin', { fill: '#A16207', size: 8.8 })}

        <!-- Target Gland 1: Thyroid -->
        <g ${partAttrs('thyroid')}>
          <rect x="56" y="280" width="114" height="72" rx="10" fill="${step === 2 ? '#FFE4E6' : 'var(--bg-card)'}" stroke="${PALETTE.arterial}" stroke-width="${step === 2 ? 2.8 : 2}"/>
          ${svgLabel(113, 304, 'Tuyến Giáp', { fill: 'var(--text-primary)', size: 10.5 })}
          ${svgLabel(113, 322, 'T₃ / T₄ (Chuyển hóa)', { fill: PALETTE.arterial, size: 9 })}
          ${svgLabel(113, 338, 'Calcitonin (↓ Ca²⁺)', { fill: 'var(--text-secondary)', size: 8.6 })}
        </g>

        <!-- Target Gland 2: Adrenal Cortex -->
        <g ${partAttrs('adrenal')}>
          <rect x="184" y="280" width="122" height="72" rx="10" fill="${step === 2 ? '#FEF3C7' : 'var(--bg-card)'}" stroke="${PALETTE.renal}" stroke-width="${step === 2 ? 2.8 : 2}"/>
          ${svgLabel(245, 304, 'Vỏ Thượng thận', { fill: 'var(--text-primary)', size: 10.5 })}
          ${svgLabel(245, 322, 'Cortisol (Stress)', { fill: PALETTE.renal, size: 9 })}
          ${svgLabel(245, 338, 'Aldosterone (Na⁺)', { fill: 'var(--text-secondary)', size: 8.6 })}
        </g>

        <!-- Target Gland 3: Gonads / Pancreas -->
        <g ${partAttrs('gonads')}>
          <rect x="320" y="280" width="116" height="72" rx="10" fill="${step === 2 ? '#DBEAFE' : 'var(--bg-card)'}" stroke="${PALETTE.venous}" stroke-width="${step === 2 ? 2.8 : 2}"/>
          ${svgLabel(378, 304, 'Sinh dục & Tụy', { fill: 'var(--text-primary)', size: 10.5 })}
          ${svgLabel(378, 322, 'Estrogen / Testo', { fill: PALETTE.venous, size: 9 })}
          ${svgLabel(378, 338, 'Insulin ⇄ Glucagon', { fill: 'var(--text-secondary)', size: 8.6 })}
        </g>

        <!-- Negative Feedback Loop Arc (Left Side) -->
        <g ${partAttrs('feedback_loop')}>
          <path d="M 56 316 C 24 316 24 68 148 68" fill="none" stroke="${PALETTE.arterial}" stroke-width="${fbActive ? 3.8 : 2.2}" stroke-dasharray="7 5" class="${fbActive ? 'anat-flow-line' : ''}" marker-end="url(#endo-red)"/>
          <path d="M 32 184 L 112 184" fill="none" stroke="${PALETTE.arterial}" stroke-width="${fbActive ? 3.2 : 1.8}" stroke-dasharray="5 4" marker-end="url(#endo-red)"/>
          <rect x="20" y="152" width="76" height="24" rx="6" fill="var(--bg-card)" stroke="${PALETTE.arterial}" stroke-width="1.5"/>
          ${svgLabel(58, 168, 'Ức chế (−)', { fill: PALETTE.arterial, size: 9.5 })}
        </g>

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }

  // --- 4.7 MUSCULOSKELETAL SYSTEM (SARCOMERE & SLIDING FILAMENT THEORY) ---
  function buildSarcomereSVG(sys, step) {
    const hide = simState.mode === 'quiz';
    // Slide distance increases smoothly at Power Stroke (step 3) and relaxes at step 4
    const slide = step === 3 ? 44 : step === 2 ? 12 : step === 4 ? 14 : 0;
    const zLeft = 64 + slide;
    const zRight = 496 - slide;
    const actinLen = 176;
    const headAngle = step === 3 ? -12 : step === 2 ? 0 : 10;
    const caReleased = step >= 0 && step <= 3;
    const bridgeBound = step === 2 || step === 3;

    const aLeft = 174;
    const aRight = 386;
    const hLeft = zLeft + actinLen;
    const hRight = zRight - actinLen;

    return `
      <svg viewBox="0 0 560 400" class="anat-svg-canvas w-full h-auto select-none" role="img" aria-label="Sơ đồ Co cơ Sarcomere và Sợi trượt Actin Myosin">
        <rect x="10" y="10" width="540" height="380" rx="12" fill="var(--bg-subtle)" fill-opacity="0.45" stroke="var(--border-color)"/>
        ${!hide ? `<text x="24" y="30" font-size="10.5" font-weight="700" fill="var(--text-secondary)">Mô phỏng Sarcomere — Thuyết Sợi trượt (Actin & Myosin)</text>` : ''}

        <!-- Sarcoplasmic Reticulum & Ca2+ Cloud -->
        <g ${partAttrs('sr_ca')}>
          <rect x="130" y="42" width="300" height="36" rx="10" fill="${caReleased ? '#FEF9C3' : 'var(--bg-card)'}" stroke="${PALETTE.nerve}" stroke-width="2"/>
          ${svgLabel(280, 64, caReleased ? 'Lưới nội chất cơ (SR) — Phóng Ca²⁺ ↓' : 'Lưới nội chất cơ (SR) — Bơm Ca²⁺ hồi lưu ↑', { fill: '#854D0E', size: 10 })}
          ${caReleased ? `
            <circle cx="188" cy="96" r="4.5" fill="${PALETTE.nerve}" stroke="#854D0E" stroke-width="1"/>
            <circle cx="240" cy="102" r="4.5" fill="${PALETTE.nerve}" stroke="#854D0E" stroke-width="1"/>
            <circle cx="322" cy="102" r="4.5" fill="${PALETTE.nerve}" stroke="#854D0E" stroke-width="1"/>
            <circle cx="374" cy="96" r="4.5" fill="${PALETTE.nerve}" stroke="#854D0E" stroke-width="1"/>
          ` : ''}
        </g>

        <!-- M-Line Center -->
        <g ${partAttrs('m_line')}>
          <line x1="280" y1="118" x2="280" y2="294" stroke="${PALETTE.muscle}" stroke-width="3.5" stroke-dasharray="5 4" opacity="0.65"/>
          ${svgLabel(280, 308, 'Vạch M (M-Line)', { fill: PALETTE.muscle, size: 9.5 })}
        </g>

        <!-- Z-Discs (Slide inward!) -->
        <g ${partAttrs('z_disc')} style="transition: all 0.45s cubic-bezier(0.16,1,0.3,1);">
          <path d="M ${zLeft} 118 L ${zLeft - 6} 134 L ${zLeft + 6} 150 L ${zLeft - 6} 166 L ${zLeft + 6} 182 L ${zLeft - 6} 198 L ${zLeft + 6} 214 L ${zLeft - 6} 230 L ${zLeft + 6} 246 L ${zLeft - 6} 262 L ${zLeft} 284"
                fill="none" stroke="${PALETTE.venous}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M ${zRight} 118 L ${zRight + 6} 134 L ${zRight - 6} 150 L ${zRight + 6} 166 L ${zRight - 6} 182 L ${zRight + 6} 198 L ${zRight - 6} 214 L ${zRight + 6} 230 L ${zRight - 6} 246 L ${zRight + 6} 262 L ${zRight} 284"
                fill="none" stroke="${PALETTE.venous}" stroke-width="5" stroke-linejoin="round"/>
          ${svgLabel(zLeft, 304, 'Vạch Z', { fill: PALETTE.venous, size: 10 })}
          ${svgLabel(zRight, 304, 'Vạch Z', { fill: PALETTE.venous, size: 10 })}
        </g>

        <!-- Thin Actin Filaments (3 rows, anchored to Z-discs) -->
        <g ${partAttrs('actin')}>
          ${[138, 200, 262]
            .map(
              (y) => `
            <line x1="${zLeft + 2}" y1="${y}" x2="${zLeft + actinLen}" y2="${y}" stroke="${PALETTE.venous}" stroke-width="7" stroke-linecap="round"/>
            <line x1="${zRight - 2}" y1="${y}" x2="${zRight - actinLen}" y2="${y}" stroke="${PALETTE.venous}" stroke-width="7" stroke-linecap="round"/>
          `
            )
            .join('')}
        </g>

        <!-- Troponin-Tropomyosin markers along Actin -->
        <g ${partAttrs('troponin')}>
          ${[138, 200, 262]
            .map(
              (y) => `
            <circle cx="${zLeft + 110}" cy="${y}" r="4.5" fill="${step >= 1 && step <= 3 ? PALETTE.nerve : '#94A3B8'}" stroke="#1E293B" stroke-width="1"/>
            <circle cx="${zRight - 110}" cy="${y}" r="4.5" fill="${step >= 1 && step <= 3 ? PALETTE.nerve : '#94A3B8'}" stroke="#1E293B" stroke-width="1"/>
          `
            )
            .join('')}
          ${svgLabel(zLeft + 92, 126, 'Actin + Troponin', { fill: PALETTE.venous, size: 9.2 })}
        </g>

        <!-- Thick Myosin Filaments (Fixed Length = A-Band!) + Articulated Cross-Bridge Heads -->
        <g ${partAttrs('myosin')}>
          ${[169, 231]
            .map(
              (y) => `
            <line x1="${aLeft}" y1="${y}" x2="${aRight}" y2="${y}" stroke="${PALETTE.muscle}" stroke-width="13" stroke-linecap="round"/>
            <!-- Left side myosin heads pulling inward -->
            <line x1="198" y1="${y - 6}" x2="${198 + headAngle}" y2="${y - (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="226" y1="${y - 6}" x2="${226 + headAngle}" y2="${y - (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="198" y1="${y + 6}" x2="${198 + headAngle}" y2="${y + (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="226" y1="${y + 6}" x2="${226 + headAngle}" y2="${y + (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <!-- Right side myosin heads pulling inward -->
            <line x1="362" y1="${y - 6}" x2="${362 - headAngle}" y2="${y - (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="334" y1="${y - 6}" x2="${334 - headAngle}" y2="${y - (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="362" y1="${y + 6}" x2="${362 - headAngle}" y2="${y + (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
            <line x1="334" y1="${y + 6}" x2="${334 - headAngle}" y2="${y + (bridgeBound ? 26 : 19)}" stroke="${PALETTE.muscle}" stroke-width="4" stroke-linecap="round"/>
          `
            )
            .join('')}
          ${svgLabel(280, 173, 'Myosin (Sợi dày)', { fill: '#FFFFFF', size: 9 })}
        </g>

        <!-- Dynamic Band Measurement Brackets (A-Band, I-Band, H-Zone) -->
        <g ${partAttrs('bands')}>
          <!-- A-Band Bracket (Constant) -->
          <path d="M ${aLeft} 326 L ${aLeft} 336 L ${aRight} 336 L ${aRight} 326" fill="none" stroke="${PALETTE.muscle}" stroke-width="2.2"/>
          <text x="280" y="352" text-anchor="middle" font-size="10" font-weight="700" fill="${PALETTE.muscle}">Dải A (KHÔNG ĐỔI)</text>

          <!-- H-Zone Bracket (Shrinks!) -->
          ${hRight - hLeft > 10 ? `
            <path d="M ${hLeft} 316 L ${hLeft} 322 L ${hRight} 322 L ${hRight} 316" fill="none" stroke="${PALETTE.accent}" stroke-width="2"/>
            <text x="280" y="370" text-anchor="middle" font-size="9.5" font-weight="700" fill="${PALETTE.accent}">Vùng H: ${step === 3 ? 'Thu hẹp tối đa!' : 'Rộng bình thường'}</text>
          ` : `
            <text x="280" y="370" text-anchor="middle" font-size="9.5" font-weight="700" fill="${PALETTE.accent}">Vùng H: Biến mất hoàn toàn khi co cực đại!</text>
          `}

          <!-- Left I-Band Bracket (Shrinks!) -->
          <path d="M ${zLeft} 326 L ${zLeft} 336 L ${aLeft} 336 L ${aLeft} 326" fill="none" stroke="${PALETTE.venous}" stroke-width="2"/>
          <text x="${(zLeft + aLeft) / 2}" y="352" text-anchor="middle" font-size="9.5" font-weight="700" fill="${PALETTE.venous}">½ Dải I ${step === 3 ? '↓' : ''}</text>

          <!-- Right I-Band Bracket -->
          <path d="M ${aRight} 326 L ${aRight} 336 L ${zRight} 336 L ${zRight} 326" fill="none" stroke="${PALETTE.venous}" stroke-width="2"/>
          <text x="${(aRight + zRight) / 2}" y="352" text-anchor="middle" font-size="9.5" font-weight="700" fill="${PALETTE.venous}">½ Dải I ${step === 3 ? '↓' : ''}</text>
        </g>

        ${renderQuizPinsOverlay(sys)}
      </svg>
    `;
  }


    const STAGE_BUILDERS = {
      respiratory: buildRespiratorySVG,
      digestive: buildDigestiveSVG,
      neuron: buildNeuronSVG,
      nephron: buildNephronSVG,
      endocrine: buildEndocrineSVG,
      sarcomere: buildSarcomereSVG
    };

    function nephronControls() {
      const lvlNames = ['Thấp', 'Bình thường', 'Cao'];
      return `
        <div class="anat-subpanel grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div class="space-y-1">
            <div class="flex justify-between text-xs font-semibold">
              <label for="anat-slider-adh" class="text-[var(--text-primary)]">ADH (Vasopressin · Ống góp)</label>
              <span class="font-mono text-[var(--accent)] tabular-nums">${lvlNames[simState.adhLevel]}</span>
            </div>
            <input id="anat-slider-adh" type="range" min="0" max="2" step="1" value="${simState.adhLevel}"
                   oninput="IMAT_ANATOMY_SIM.setParam('adhLevel', Number(this.value))"
                   class="w-full accent-[#1D4E89] cursor-pointer" />
            <div class="flex justify-between text-[11px] text-[var(--text-secondary)]"><span>Thấp (Loãng)</span><span>Chuẩn</span><span>Cao (Cô đặc)</span></div>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between text-xs font-semibold">
              <label for="anat-slider-aldo" class="text-[var(--text-primary)]">Aldosterone (DCT · Na⁺/K⁺)</label>
              <span class="font-mono text-[var(--accent)] tabular-nums">${lvlNames[simState.aldoLevel]}</span>
            </div>
            <input id="anat-slider-aldo" type="range" min="0" max="2" step="1" value="${simState.aldoLevel}"
                   oninput="IMAT_ANATOMY_SIM.setParam('aldoLevel', Number(this.value))"
                   class="w-full accent-[#1D4E89] cursor-pointer" />
            <div class="flex justify-between text-[11px] text-[var(--text-secondary)]"><span>Mất Na⁺</span><span>Cân bằng</span><span>Giữ Na⁺ tối đa</span></div>
          </div>
        </div>
      `;
    }

    function neuronControls() {
      const fired = simState.stimMv >= -55;
      return `
        <div class="anat-subpanel p-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] space-y-1.5">
          <div class="flex flex-wrap justify-between gap-2 text-xs font-semibold">
            <label for="anat-slider-stim" class="text-[var(--text-primary)]">Thử nghiệm Định luật Tất cả hoặc Không (Cường độ kích thích)</label>
            <span class="font-mono tabular-nums ${fired ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}">
              ${simState.stimMv} mV · ${fired ? 'Vượt ngưỡng (≥ −55 mV)' : 'Dưới ngưỡng (Không phát xung)'}
            </span>
          </div>
          <input id="anat-slider-stim" type="range" min="-70" max="-35" step="1" value="${simState.stimMv}"
                 oninput="IMAT_ANATOMY_SIM.setParam('stimMv', Number(this.value))"
                 class="w-full accent-[#1D4E89] cursor-pointer" />
          <div class="flex justify-between text-[11px] text-[var(--text-secondary)] font-mono"><span>−70 mV (Nghỉ)</span><span>−55 mV (Ngưỡng)</span><span>−35 mV (Mạnh)</span></div>
        </div>
      `;
    }

    LEGACY_SYSTEMS.forEach((sys) => {
      const builder = STAGE_BUILDERS[sys.id];
      if (!builder) return;
      sys.stage = (ctx) => builder(ctx.module, ctx.stepIdx);
      if (sys.hasNephronSliders) sys.controls = nephronControls;
      else if (sys.hasNeuronSlider) sys.controls = neuronControls;
      ANATOMY_DATA.register(sys);
    });
  })();

  // ===========================================================================
  // 6. ANATOMYPLAYER — BỘ ĐIỀU KHIỂN GIAO DIỆN DÙNG CHUNG
  // ===========================================================================
  const injectedStyles = {};
  function ensureModuleStyles(mod) {
    if (!mod || !mod.styles || injectedStyles[mod.id]) return;
    try {
      const el = document.createElement('style');
      el.id = `anat-module-style-${mod.id}`;
      el.textContent = mod.styles;
      document.head.appendChild(el);
      injectedStyles[mod.id] = true;
    } catch (_) {}
  }

  function stopTimers() {
    if (simState.timerId) {
      clearInterval(simState.timerId);
      simState.timerId = null;
    }
    simState.playing = false;
    if (window.state && window.state.anatInterval) {
      clearInterval(window.state.anatInterval);
      window.state.anatInterval = null;
      window.state.anatHeartPlaying = false;
      window.state.anatNeuronPlaying = false;
    }
  }

  function getMasteryStats() {
    const mods = ANATOMY_DATA.modules.filter((m) => !m.workspace); // khung không có tự kiểm tra thì không tính
    let completed = 0;
    mods.forEach((s) => {
      if (simState.mastery[s.id] && simState.mastery[s.id].completed) completed++;
    });
    return {
      completed,
      total: mods.length,
      pct: mods.length ? Math.round((completed / mods.length) * 100) : 0
    };
  }

  function rerender() {
    const host = document.getElementById('anat-sim-root');
    if (host && host.parentElement) {
      renderInto(host.parentElement);
    } else if (typeof window.renderActiveTab === 'function') {
      window.renderActiveTab();
    }
  }

  function updateTooltipDOM(partId) {
    const box = document.getElementById('anat-live-tooltip');
    if (!box) return;
    const sys = getSystem();
    const id = partId || simState.selectedPart || sys.defaultPart;
    const part = sys.parts[id];
    if (!part) return;
    box.innerHTML = partDetailHTML(part);
  }

  function partDetailHTML(part) {
    return `
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div class="text-sm font-semibold text-[var(--text-primary)]">
          ${escHtml(part.vi)} <b class="text-[var(--accent)]">(${escHtml(part.en)})</b>
        </div>
        <div class="font-mono text-xs font-medium text-[var(--text-secondary)] tabular-nums">${escHtml(part.metrics)}</div>
      </div>
      <p class="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">${escHtml(part.role)}</p>
    `;
  }

  // Thanh điều khiển của các module có thanh trượt sinh lý
  function legacyControlsHTML(sys) {
    if (simState.mode === 'quiz') return '';
    if (typeof sys.controls === 'function') return sys.controls(buildCtx(sys)) || '';
    return '';
  }

  function buildCtx(sys) {
    const stepIdx = simState.stepIdx;
    const sameSystem = simState.lastRenderedSystem === sys.id;
    const prevStepIdx = sameSystem && simState.lastRenderedStep != null ? simState.lastRenderedStep : stepIdx;
    return {
      module: sys,
      step: sys.steps[stepIdx] || sys.steps[0],
      stepIdx,
      prevStepIdx,
      isQuiz: simState.mode === 'quiz',
      kit: AnatomyKit,
      state: simState
    };
  }

  function quizPanelHTML(sys) {
    const totalPins = sys.quizPins.length;
    const answeredCount = Object.keys(simState.quizAnswers).length;
    const correctCount = Object.values(simState.quizAnswers).filter((a) => a.correct).length;
    const allDone = answeredCount >= totalPins;
    const activePinIdx = simState.quizActivePinIdx;
    const usedCorrectIds = new Set(
      Object.values(simState.quizAnswers)
        .filter((a) => a.correct)
        .map((a) => a.chosenId)
    );
    // Trộn cố định theo từng hệ để nhãn không xếp đúng thứ tự số
    const choiceIds = [...sys.quizPins].sort((a, b) => {
      const ha = a.split('').reduce((acc, c) => acc + c.charCodeAt(0) * 17, 0);
      const hb = b.split('').reduce((acc, c) => acc + c.charCodeAt(0) * 17, 0);
      return ha - hb;
    });

    return `
      <div class="anat-panel-card space-y-4">
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
          <div>
            <div class="text-xs font-semibold text-[var(--accent)]">Chế độ tự kiểm tra dán nhãn</div>
            <h3 class="text-base font-bold text-[var(--text-primary)] mt-0.5">${escHtml(sys.shortTitle)} · ${totalPins} vị trí</h3>
          </div>
          <div class="text-right font-mono tabular-nums">
            <div class="text-sm font-semibold text-[var(--text-primary)]">${correctCount}/${totalPins} đúng</div>
            <div class="text-[11px] text-[var(--text-secondary)]">Đã làm ${answeredCount}/${totalPins}</div>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="text-xs text-[var(--text-secondary)]">
            Tên bộ phận đang được ẩn. Chọn số trên sơ đồ rồi bấm nhãn đúng bên dưới, hoặc <b>kéo thả</b> nhãn vào số trên sơ đồ.
          </div>
          <div class="anat-pin-grid">
            ${sys.quizPins
              .map((_, idx) => {
                const ans = simState.quizAnswers[idx];
                const isAct = activePinIdx === idx;
                let cls = 'anat-pin-btn';
                if (ans) cls += ans.correct ? ' is-correct' : ' is-wrong';
                else if (isAct) cls += ' is-active';
                return `<button type="button" onclick="IMAT_ANATOMY_SIM.selectQuizPin(${idx})" class="${cls}">#${idx + 1}</button>`;
              })
              .join('')}
          </div>
        </div>

        ${simState.quizFeedback ? `
          <div class="anat-quiz-feedback ${simState.quizFeedback.correct ? 'is-correct' : 'is-wrong'}">
            <div class="font-semibold mb-1">${simState.quizFeedback.correct ? '✓ Chính xác' : '✕ Chưa đúng. Giải thích:'}</div>
            <div>${simState.quizFeedback.message}</div>
          </div>
        ` : ''}

        ${!allDone ? `
          <div class="space-y-2">
            <div class="text-xs font-semibold text-[var(--text-primary)]">
              Vị trí <span class="font-mono text-[var(--accent)]">#${activePinIdx + 1}</span> là cấu trúc nào?
            </div>
            <div class="anat-quiz-choices">
              ${choiceIds
                .map((cid) => {
                  const p = sys.parts[cid];
                  const alreadyMatched = usedCorrectIds.has(cid);
                  return `
                    <button type="button"
                            draggable="${alreadyMatched ? 'false' : 'true'}"
                            ondragstart="IMAT_ANATOMY_SIM.handleDragStart(event, '${cid}')"
                            onclick="IMAT_ANATOMY_SIM.answerQuiz('${cid}')"
                            ${alreadyMatched ? 'disabled' : ''}
                            class="anat-quiz-option ${alreadyMatched ? 'is-matched' : ''}">
                      <span class="font-semibold text-[var(--text-primary)]">${escHtml(p.vi)}</span>
                      <span class="text-xs text-[var(--text-secondary)]">${escHtml(p.en)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        ` : `
          <div class="p-4 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-3 text-center">
            <div class="text-base font-bold text-[var(--text-primary)]">
              Hoàn thành: ${correctCount}/${totalPins} vị trí đúng (${Math.round((correctCount / totalPins) * 100)}%)
            </div>
            <p class="text-xs text-[var(--text-secondary)]">
              ${correctCount === totalPins
                ? 'Bạn đã nắm vững toàn bộ mốc giải phẫu trọng tâm IMAT của hệ này.'
                : 'Xem lại các vị trí đánh dấu đỏ rồi làm lại để đạt 100%.'}
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              <button type="button" onclick="IMAT_ANATOMY_SIM.restartQuiz()" class="anat-ctrl-btn is-primary">↺ Làm lại</button>
              <button type="button" onclick="IMAT_ANATOMY_SIM.toggleQuizMode(false)" class="anat-ctrl-btn">Hiện lại tên bộ phận</button>
            </div>
          </div>
        `}

        <div class="pt-2 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-xs">
          <button type="button" onclick="IMAT_ANATOMY_SIM.restartQuiz()" class="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium">↺ Làm mới</button>
          <button type="button" onclick="IMAT_ANATOMY_SIM.toggleQuizMode(false)" class="text-[var(--accent)] hover:underline font-semibold">Thoát tự kiểm tra</button>
        </div>
      </div>
    `;
  }

  function processPanelHTML(sys, step) {
    const n = sys.steps.length;
    const valveCls = (k) => (k === 'open' ? 'is-open' : k === 'closed' ? 'is-closed' : '');
    return `
      <div class="anat-panel-card anat-process space-y-4">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-semibold text-[var(--text-secondary)]">Quy trình hoạt động · ${n} bước</div>
            <span class="font-mono text-xs text-[var(--text-secondary)]">${escHtml(sys.code)}</span>
          </div>
          <ol class="anat-step-list" aria-label="Các bước của quy trình">
            ${sys.steps.map((st, i) => `
              <li>
                <button type="button" onclick="IMAT_ANATOMY_SIM.goStep(${i})" aria-current="${simState.stepIdx === i ? 'step' : 'false'}"
                        class="anat-step-row ${simState.stepIdx === i ? 'is-active' : i < simState.stepIdx ? 'is-passed' : ''}">
                  <span class="anat-step-num">${i + 1}</span>
                  <span class="anat-step-label">${escHtml(st.short)}</span>
                </button>
              </li>
            `).join('')}
          </ol>
          <div class="anat-player-controls">
            <button type="button" onclick="IMAT_ANATOMY_SIM.prevStep()" class="anat-ctrl-btn" title="Bước trước">◀ Trước</button>
            <button type="button" onclick="IMAT_ANATOMY_SIM.togglePlay()" class="anat-ctrl-btn is-primary" aria-pressed="${simState.playing}">
              ${simState.playing ? '❚❚ Tạm dừng' : '▶ Chạy tự động'}
            </button>
            <button type="button" onclick="IMAT_ANATOMY_SIM.nextStep()" class="anat-ctrl-btn" title="Bước tiếp theo">Tiếp theo ▶</button>
            <button type="button" onclick="IMAT_ANATOMY_SIM.resetStep()" class="anat-ctrl-btn anat-ctrl-icon" title="Về bước 1" aria-label="Về bước 1">↺</button>
          </div>
        </div>

        <div class="anat-step-body space-y-3.5">
          <div>
            <div class="text-xs font-mono font-medium text-[var(--accent)]">Bước ${simState.stepIdx + 1}/${n} · ${escHtml(step.tag || '')}</div>
            <h3 class="mt-1 text-base sm:text-[17px] font-bold leading-snug text-[var(--text-primary)]">${escHtml(step.title)}</h3>
            ${statePillsHTML(step)}
          </div>

          <section class="anat-explain-block">
            <div class="anat-explain-heading">Cơ chế hoạt động</div>
            <p class="anat-explain-body">${step.mechanism}</p>
          </section>

          ${Array.isArray(step.physiology) && step.physiology.length ? `
            <section class="anat-explain-block anat-physio">
              <div class="anat-explain-heading">${/lab$/.test(sys.subject) ? 'Số liệu chính' : 'Chức năng &amp; thông số sinh lý'}</div>
              <dl class="anat-physio-grid">
                ${step.physiology.map((row) => `
                  <dt>${escHtml(row[0])}</dt>
                  <dd class="${valveCls(row[2])}">${escHtml(row[1])}</dd>
                `).join('')}
              </dl>
            </section>
          ` : ''}

          ${step.clinical ? `
            <section class="anat-explain-block anat-explain-clinical">
              <div class="anat-explain-heading">${/lab$/.test(sys.subject) ? 'Ứng dụng thực tế' : 'Ghi chú lâm sàng'}</div>
              <p class="anat-explain-body">${step.clinical}</p>
            </section>
          ` : ''}

          ${recallFooterHTML(sys, step)}

          <button type="button" onclick="IMAT_ANATOMY_SIM.toggleQuizMode(true)" class="anat-selftest-btn">
            🧠 Chế độ tự kiểm tra dán nhãn (Ẩn tên bộ phận)
          </button>
        </div>
      </div>
    `;
  }

  // Nhãn trạng thái sống: van mở/đóng, tiếng tim, dấu ΔG lấy từ chính số liệu của bước
  function statePillsHTML(step) {
    const pills = (step.physiology || []).map((row) => {
      const text = `${row[0]}: ${row[1]}`;
      const tone = /ĐÓNG/.test(row[1]) ? 'is-closed' : /MỞ/.test(row[1]) ? 'is-open' : /ΔG|\bS[12]\b|Lubb|Dupp/.test(text) ? 'is-event' : '';
      return tone ? `<span class="anat-pill ${tone}">${escHtml(text)}</span>` : '';
    }).join('');
    return pills ? `<div class="anat-pills">${pills}</div>` : '';
  }

  // Ôn chủ động ngay dưới lời giải thích: bẫy đề, Feynman 30 giây, thẻ Anki
  function recallFooterHTML(sys, step) {
    return `
      <div class="anat-recall">
        ${step.trap ? `
          <details class="anat-recall-box is-trap">
            <summary>Bẫy đề IMAT</summary>
            <p class="anat-explain-body">${step.trap}</p>
          </details>` : ''}
        <details class="anat-recall-box">
          <summary>Feynman 30s</summary>
          <p class="anat-explain-body">Che phần giải thích và nói trong một câu, như giảng cho bạn cùng lớp: ở bước “${escHtml(step.title)}”, điều gì xảy ra và <b>vì sao</b>?</p>
        </details>
        <button type="button" class="anat-recall-anki" onclick="IMAT_ANATOMY_SIM.exportAnki()" title="Tải thẻ của tất cả các bước trong bài này">Lưu Anki (.tsv)</button>
      </div>`;
  }

  // Dải thành thạo theo môn + tỉ trọng đề (số câu lấy từ syllabus.json)
  function masteryStripHTML(sys, gradable, mastered) {
    const share = (window.IMAT_EXAM_SHARE || {})[String(sys.subject || 'bio').replace(/(lab|3d)$/, '')];
    const pct = gradable.length ? Math.round((mastered / gradable.length) * 100) : 0;
    if (!share && !gradable.length) return '';
    return `
      <div class="anat-mastery">
        ${gradable.length ? `<span class="anat-mastery-bar" role="progressbar" aria-label="Số bài đã thành thạo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span>` : ''}
        ${share ? `<span class="anat-share">${escHtml(share.vi)}: ${share.questions}/${share.total} câu đề IMAT</span>` : ''}
      </div>`;
  }

  function exportAnkiTSV() {
    const sys = ANATOMY_DATA.modules.find((m) => m.id === simState.systemId) || ANATOMY_DATA.modules[0];
    if (!sys) return;
    const clean = (html) => { const el = document.createElement('div'); el.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, ' '); return el.textContent.replace(/[\t\r\n]+/g, ' ').trim(); };
    const tag = `IMAT::${String(sys.code || sys.id).replace(/[^\p{L}\p{N}.]+/gu, '_')}`;
    const rows = [];
    sys.steps.forEach((st) => {
      rows.push([`${sys.shortTitle}: ${st.title} — cơ chế?`, st.mechanism, tag]);
      if (st.trap) rows.push([`${sys.shortTitle}: ${st.title} — bẫy đề?`, st.trap, `${tag} IMAT::Trap`]);
    });
    const tsv = rows.map((r) => r.map(clean).join('\t')).join('\n');
    const url = URL.createObjectURL(new Blob([tsv], { type: 'text/tab-separated-values;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `imat-${sys.id}-anki.tsv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    window.showToast?.(`Đã tải ${rows.length} thẻ Anki`, 'success');
  }

  function partButtonsHTML(sys) {
    const isQuiz = simState.mode === 'quiz';
    const ids = Object.keys(sys.parts);
    return `
      <div class="anat-parts-card">
        <div class="flex items-center justify-between gap-2 mb-2">
          <div class="text-xs font-semibold text-[var(--text-secondary)]">${isQuiz ? 'Tên bộ phận đang ẩn' : `Bộ phận có thể bấm · ${ids.length}`}</div>
          ${isQuiz ? '' : '<div class="text-[11px] text-[var(--text-tertiary)]">Chạm trên sơ đồ hoặc chọn ở đây</div>'}
        </div>
        <div class="anat-parts-grid">
          ${ids.map((pid, i) => {
            const p = sys.parts[pid];
            if (isQuiz) {
              return `<span class="anat-part-btn is-hidden" aria-hidden="true"><span class="anat-part-dot"></span>???</span>`;
            }
            return `
              <button type="button" onclick="IMAT_ANATOMY_SIM.selectPart('${pid}')"
                      onmouseenter="IMAT_ANATOMY_SIM.hoverPart('${pid}')" onmouseleave="IMAT_ANATOMY_SIM.leavePart()"
                      aria-pressed="${simState.selectedPart === pid}"
                      class="anat-part-btn ${simState.selectedPart === pid ? 'is-active' : ''}">
                <span class="anat-part-dot" style="--dot:${p.dot || 'var(--accent)'}"></span>${escHtml(p.vi)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderInto(container) {
    if (!container) return;
    const sys = getSystem();
    if (!sys) {
      container.innerHTML = '<div class="anat-panel-card text-sm text-[var(--text-secondary)]">Chưa có module giải phẫu nào trong ANATOMY_DATA.</div>';
      return;
    }
    ensureModuleStyles(sys);
    if (!sys.parts[simState.selectedPart]) simState.selectedPart = sys.defaultPart;
    const ctx = buildCtx(sys);
    const step = ctx.step;
    const activePart = sys.parts[simState.selectedPart] || sys.parts[sys.defaultPart] || Object.values(sys.parts)[0];
    // Tiến độ tính trên môn đang xem; khung workspace không có tự kiểm tra nên không tính
    const isBio = (sys.subject || 'bio') === 'bio';
    const gradable = ANATOMY_DATA.modules.filter((m) => !m.workspace);
    const mastered = gradable.filter((m) => simState.mastery[m.id] && simState.mastery[m.id].completed).length;
    // Tiêu đề: tiếng Việt làm H1, cụm tiếng Anh trong ngoặc thành nhãn phụ
    const titleParts = /^(.*?)\s*\(([A-Za-z][^()]{5,})\)\s*$/.exec(sys.title) || [null, sys.title, ''];
    const isQuiz = ctx.isQuiz;
    const stageSVG = sys.stage(ctx);
    const chartHTML = typeof sys.chart === 'function' ? sys.chart(ctx) : '';

    container.innerHTML = `
      <div id="anat-sim-root" class="anat-player space-y-4 ${simState.stageZoom ? 'is-zoomed' : ''}" data-module="${escHtml(sys.id)}">
        <div class="anat-shell-header">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <button type="button" onclick="switchTab('hub')" class="text-[var(--accent)] font-semibold hover:underline">← Bảng Module</button>
                <span aria-hidden="true">·</span>
                <span class="tabular-nums">${gradable.length ? `Đã chinh phục ${mastered}/${gradable.length} ${isBio ? 'hệ' : 'bài'}` : `${ANATOMY_DATA.modules.length} bài thực hành`}</span>
              </div>
              <h2 class="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-1">${escHtml(titleParts[1])}${titleParts[2] ? ` <span class="anat-title-en">${escHtml(titleParts[2])}</span>` : ''}</h2>
              <p class="text-[13px] text-[var(--text-secondary)] mt-0.5">${escHtml(sys.subtitle || '')}</p>
            </div>
            <div class="anat-mode-switch" ${sys.workspace ? 'hidden style="display:none"' : ''} role="tablist" aria-label="Chế độ học">
              <button type="button" role="tab" aria-selected="${!isQuiz}" onclick="IMAT_ANATOMY_SIM.toggleQuizMode(false)" class="anat-mode-btn ${!isQuiz ? 'is-active' : ''}">Khám phá cơ chế</button>
              <button type="button" role="tab" aria-selected="${isQuiz}" onclick="IMAT_ANATOMY_SIM.toggleQuizMode(true)" class="anat-mode-btn ${isQuiz ? 'is-active' : ''}">Tự kiểm tra nhanh</button>
            </div>
          </div>
          ${masteryStripHTML(sys, gradable, mastered)}
          <div class="anat-system-tabs mt-3" role="tablist" aria-label="Chọn bài mô phỏng">
            ${ANATOMY_DATA.modules.map((s) => {
              const active = s.id === sys.id;
              const done = simState.mastery[s.id] && simState.mastery[s.id].completed;
              return `
                <button type="button" role="tab" aria-selected="${active}" onclick="IMAT_ANATOMY_SIM.selectSystem('${s.id}')" class="anat-sys-tab ${active ? 'is-active' : ''}">
                  <span class="font-mono text-[11px] opacity-75">${escHtml(String(s.code).replace(/\s*·\s*[23]D$/, ''))}</span>
                  <span>${escHtml(String(s.shortTitle).replace(/\s+[23]D\b/, ''))}</span>${/\b[23]D\b/.test(`${s.code} ${s.shortTitle}`) ? `<span class="anat-dim">${/3D/.test(`${s.code} ${s.shortTitle}`) ? '3D' : '2D'}</span>` : ''}
                  ${done ? '<span class="anat-done-mark" title="Đã hoàn thành tự kiểm tra">✓</span>' : ''}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        ${typeof sys.workspace === 'function' ? sys.workspace(ctx) : `<div class="anat-workspace">
          <section class="anat-stage-col" aria-label="Sân khấu sơ đồ">
            <div class="anat-stage-card">
              <div class="anat-stage-head">
                <span class="text-xs font-semibold text-[var(--text-primary)]">
                  ${isQuiz ? 'Bấm số trên sơ đồ, rồi chọn nhãn ở bảng bên phải' : isBio ? 'Bấm vào từng bộ phận để xem chức năng' : 'Bấm vào từng thành phần để xem giải thích'}
                </span>
                <span class="anat-legend">
                  ${(sys.legend || []).map((l) => `<span><i style="background:${l.color}"></i>${escHtml(l.label)}</span>`).join('')}
                </span>
                <button type="button" onclick="IMAT_ANATOMY_SIM.toggleStageZoom()" class="anat-zoom-btn" aria-pressed="${simState.stageZoom ? 'true' : 'false'}">
                  <svg class="ic16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${simState.stageZoom ? 'M18 6 6 18M6 6l12 12' : 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'}"/></svg>${simState.stageZoom ? 'Thu nhỏ' : 'Phóng to'}
                </button>
              </div>
              <div class="anat-svg-frame">${stageSVG}</div>
              ${!isQuiz ? `<div id="anat-live-tooltip" class="anat-tooltip-bar mt-3" aria-live="polite">${partDetailHTML(activePart)}</div>` : ''}
            </div>
            ${partButtonsHTML(sys)}
            ${chartHTML ? `<div class="anat-chart-card">${chartHTML}</div>` : ''}
            ${legacyControlsHTML(sys)}
          </section>

          <aside class="anat-panel-col" aria-label="Bảng điều khiển quy trình">
            ${isQuiz ? quizPanelHTML(sys) : processPanelHTML(sys, step)}
          </aside>
        </div>`}
      </div>
    `;
    simState.lastRenderedStep = simState.stepIdx;
    simState.lastRenderedSystem = sys.id;
  }

  // ===========================================================================
  // 7. API CÔNG KHAI (AnatomyPlayer === IMAT_ANATOMY_SIM)
  // ===========================================================================
  const API = {
    render(container) {
      renderInto(container);
    },

    refresh() {
      if (document.getElementById('anat-sim-root')) rerender();
    },

    selectSystem(id) {
      stopTimers();
      const sys = getSystem(id);
      simState.systemId = sys.id;
      simState.stepIdx = 0;
      simState.lastRenderedStep = null;
      simState.selectedPart = sys.defaultPart;
      simState.hoveredPart = null;
      simState.stageZoom = false;
      simState.quizActivePinIdx = 0;
      simState.quizAnswers = {};
      simState.quizFeedback = null;
      if (window.state) window.state.anatTab = sys.id;
      rerender();
    },

    goStep(idx) {
      stopTimers();
      const sys = getSystem();
      simState.stepIdx = Math.max(0, Math.min(sys.steps.length - 1, idx));
      rerender();
    },

    prevStep() {
      stopTimers();
      const sys = getSystem();
      simState.stepIdx = (simState.stepIdx - 1 + sys.steps.length) % sys.steps.length;
      rerender();
    },

    nextStep() {
      stopTimers();
      const sys = getSystem();
      simState.stepIdx = (simState.stepIdx + 1) % sys.steps.length;
      rerender();
    },

    resetStep() {
      stopTimers();
      simState.stepIdx = 0;
      rerender();
    },

    togglePlay() {
      if (simState.playing) {
        stopTimers();
        rerender();
        return;
      }
      stopTimers();
      simState.playing = true;
      simState.timerId = setInterval(() => {
        if ((window.state && window.state.activeTab !== 'anatomy') || !document.getElementById('anat-sim-root')) {
          stopTimers();
          return;
        }
        const sys = getSystem();
        simState.stepIdx = (simState.stepIdx + 1) % sys.steps.length;
        rerender();
      }, 2800);
      rerender();
    },

    hoverPart(partId) {
      if (simState.mode === 'quiz') return;
      simState.hoveredPart = partId;
      updateTooltipDOM(partId);
    },

    leavePart() {
      if (simState.mode === 'quiz') return;
      simState.hoveredPart = null;
      updateTooltipDOM(simState.selectedPart);
    },

    selectPart(partId) {
      if (simState.mode === 'quiz') return;
      simState.selectedPart = partId;
      rerender();
    },

    setParam(key, value) {
      simState[key] = value;
      rerender();
    },

    toggleQuizMode(forceQuiz) {
      stopTimers();
      const next = typeof forceQuiz === 'boolean' ? forceQuiz : simState.mode !== 'quiz';
      simState.mode = next ? 'quiz' : 'explore';
      simState.quizActivePinIdx = 0;
      simState.quizAnswers = {};
      simState.quizFeedback = null;
      rerender();
    },

    selectQuizPin(pinIdx) {
      simState.quizActivePinIdx = pinIdx;
      rerender();
    },

    handleDragStart(ev, partId) {
      if (ev && ev.dataTransfer) {
        ev.dataTransfer.setData('text/plain', partId);
        ev.dataTransfer.effectAllowed = 'move';
      }
    },

    handleDragOver(ev) {
      if (ev) {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
      }
    },

    handleDrop(ev, pinIdx) {
      if (ev) ev.preventDefault();
      const partId = ev && ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : '';
      if (!partId) return;
      simState.quizActivePinIdx = pinIdx;
      this.answerQuiz(partId);
    },

    answerQuiz(chosenPartId) {
      const sys = getSystem();
      const pinIdx = simState.quizActivePinIdx;
      const expectedId = sys.quizPins[pinIdx];
      if (!expectedId) return;
      const expectedPart = sys.parts[expectedId];
      const chosenPart = sys.parts[chosenPartId];
      const correct = chosenPartId === expectedId;

      simState.quizAnswers[pinIdx] = { chosenId: chosenPartId, correct };

      if (correct) {
        simState.quizFeedback = {
          correct: true,
          message: `<b>#${pinIdx + 1}: ${escHtml(expectedPart.vi)} (${escHtml(expectedPart.en)})</b>. ${escHtml(expectedPart.role)} <span class="font-mono">[${escHtml(expectedPart.metrics)}]</span>`
        };
      } else {
        simState.quizFeedback = {
          correct: false,
          message: `Bạn chọn <b>${escHtml(chosenPart ? chosenPart.vi : chosenPartId)}</b>, nhưng vị trí <b>#${pinIdx + 1}</b> là <b>${escHtml(expectedPart.vi)} (${escHtml(expectedPart.en)})</b>. ${escHtml(expectedPart.role)}`
        };
      }

      const nextUnanswered = sys.quizPins.findIndex((_, i) => !simState.quizAnswers[i]);
      if (nextUnanswered !== -1) {
        simState.quizActivePinIdx = nextUnanswered;
      } else {
        const total = sys.quizPins.length;
        const score = Object.values(simState.quizAnswers).filter((a) => a.correct).length;
        const prev = simState.mastery[sys.id] || { bestScore: 0, total, completed: false };
        simState.mastery[sys.id] = {
          bestScore: Math.max(prev.bestScore || 0, score),
          total,
          completed: prev.completed || score >= Math.ceil(total * 0.67)
        };
        safeSave(STORAGE_KEY, simState.mastery);
      }

      rerender();
    },

    toggleStageZoom(force) {
      // Lớp phủ riêng gắn vào <body> (diagram-zoom.js); cách cũ chỉ là dự phòng
      if (window.IMAT_ZOOM) {
        const open = typeof force === 'boolean' ? force : !window.IMAT_ZOOM.isOpen;
        if (open) window.IMAT_ZOOM.openStage(); else window.IMAT_ZOOM.close();
        return;
      }
      simState.stageZoom = typeof force === 'boolean' ? force : !simState.stageZoom;
      rerender();
    },

    restartQuiz() {
      simState.quizActivePinIdx = 0;
      simState.quizAnswers = {};
      simState.quizFeedback = null;
      rerender();
    },

    stopTimers,
    getMasteryStats,
    exportAnki: exportAnkiTSV,
    get SYSTEMS() {
      return ANATOMY_DATA.modules;
    },
    ANATOMY_DATA,
    kit: AnatomyKit
  };

  // Esc để thoát chế độ phóng to sơ đồ
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && simState.stageZoom && document.getElementById('anat-sim-root')) {
      API.toggleStageZoom(false);
    }
  });

  window.AnatomyPlayer = API;
  window.IMAT_ANATOMY_SIM = API;
})();
