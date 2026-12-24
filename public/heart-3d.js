// =============================================================================
// IMAT ARENA — Bio 4.1 · 3D: khung module "Trái tim sống" (The Living Heart).
// Giao diện và cảnh 3D nằm ở src/heart-lab/ (Vite đóng gói, chỉ tải three.js khi mở tab này).
// Nạp sau heart-anatomy.js; chỉ gọi ANATOMY_DATA.register.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA; if (!DATA || typeof DATA.register !== 'function') return;
  const ID = 'heart_3d';
  function mount(tries) {
    const slot = document.getElementById('heart3d-mount'); if (!slot) return;
    if (window.IMAT_HEART3D) { window.IMAT_HEART3D.mount(); return; }
    if (tries > 0) setTimeout(() => mount(tries - 1), 150); else slot.textContent = 'Không tải được mô hình 3D. Kiểm tra mạng rồi tải lại trang.';
  }
  DATA.register({
    id: ID, subject: 'bio', code: 'Bio 4.1 · 3D', shortTitle: 'Tim 3D · The Living Heart',
    title: 'Trái tim sống 3D (The Living Heart)', subtitle: 'Giải phẫu BodyParts3D, cắt được theo ba mặt phẳng, chu trình tim điều khiển từng pha',
    parts: { lv: { vi: 'Tâm thất trái', en: 'left ventricle', role: '', metrics: '', pin: null } }, quizPins: ['lv'], defaultPart: 'lv',
    steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }],
    stage: () => '',
    workspace() { Promise.resolve().then(() => mount(60)); return '<div id="heart3d-mount" style="min-height:420px">Đang tải trái tim 3D…</div>'; }
  });
  [DATA.modules, DATA.allModules].forEach((list) => { // đứng ngay sau tim 2D
    if (!Array.isArray(list)) return; const from = list.findIndex((m) => m.id === ID), to = list.findIndex((m) => m.id === 'heart_anatomy');
    if (from >= 0 && to >= 0 && from !== to + 1) list.splice(to + 1, 0, list.splice(from, 1)[0]);
  });
  window.IMAT_HEART3D_MODULE = true;
})();
