// =============================================================================
// IMAT ARENA — Toán · Phòng Lab (Math Lab): đăng ký các khung module.
// Giao diện và toán học ở src/math-lab/ (Vite đóng gói); three.js chỉ tải khi mở khung 3D.
// Nạp sau anatomy-simulator.js.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA;
  if (!DATA) return;
  // script module nạp sau nên chờ một chút nếu chưa sẵn sàng
  function mount(key, tries) {
    const slot = document.getElementById(`mathlab2-${key}`); if (!slot) return;
    if (window.IMAT_MATHLAB_APP) window.IMAT_MATHLAB_APP.mount(key);
    else if (tries > 0) setTimeout(() => mount(key, tries - 1), 150);
    else slot.textContent = 'Không tải được phòng này. Kiểm tra mạng rồi tải lại trang.';
  }
  [['fn', 'mathlab_fn', 'Hàm số & Giải tích', 'Hàm số, Đạo hàm & Tích phân (Calculus & Asymptote Explorer)', 'Kéo x₀ xem tiếp tuyến, tiệm cận, miền xác định, tích phân và diện tích'],
    ['circle', 'mathlab_circle', 'Lượng giác & Helix 3D', 'Vòng tròn Lượng giác & Sóng Helix 3D (Unit Circle & Helix)', 'Góc đặc biệt, dấu ASTC, chiếu sin cos tan, chu kì A·sin(Bx + C)'],
    ['conic', 'mathlab_conic', 'Mặt nón & Conic 3D', 'Mặt nón & Đường Conic 3D (Double Cone Slicer)', 'Nghiêng mặt phẳng cắt: tròn, elip, parabol, hyperbol và phương trình chính tắc'],
    ['prob', 'mathlab_prob', 'Xác suất & Tổ hợp', 'Xác suất Venn, Cây Bayes & Tổ hợp (Probability & Counting)', 'Venn đúng tỉ lệ, xét nghiệm trên 1.000 người, liệt kê nPr và nCr'],
    ['solid', 'mathlab_solid', 'Hình không gian 3D', 'Hình học không gian: Thể tích, Diện tích & Hình nội/ngoại tiếp (Solid Geometry)', 'Khối 3D, khai triển lưới, thiết diện, tỉ lệ k, hình lồng nhau, nhẩm 30 giây'],
    ['oxy', 'mathlab_oxy', 'Oxy ↔ Oxyz', 'Hệ toạ độ Oxy Thực chiến & Cầu nối Oxyz (Coordinate Geometry)', 'Kéo đường thẳng, đường tròn, vectơ; kéo đúng phương trình; vectơ Oxyz 3D']
  ].forEach(([key, id, shortTitle, title, subtitle], i) => DATA.register({
    id, subject: 'mathlab', code: `Lab ${i + 1}`, shortTitle, title, subtitle, accentColor: '#0EA5E9', defaultPart: 'main', legend: [],
    parts: { main: { vi: title, en: '', role: '', metrics: '', pin: null } }, quizPins: ['main'], steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }], stage: () => '',
    workspace() { Promise.resolve().then(() => mount(key, 60)); return `<div id="mathlab2-${key}" style="min-height:420px">Đang tải phòng thí nghiệm…</div>`; }
  }));
})();
