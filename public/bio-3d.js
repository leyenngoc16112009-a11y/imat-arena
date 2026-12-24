// =============================================================================
// IMAT ARENA — khung module cho các mô hình 3D: Sinh học (phổi, tiêu hóa, thần kinh, thận, sarcomere) và Hóa 3D.
// Giao diện và cảnh 3D nằm ở src/bio3d/ và src/chem3d/ (Vite đóng gói; mỗi cảnh chỉ tải khi mở đúng tab).
// Nạp sau mọi module 2D; chỉ gọi ANATOMY_DATA.register.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA; if (!DATA || typeof DATA.register !== 'function') return;
  const LIST = [ // [id module, cảnh, đứng sau, mã, tên ngắn, tiêu đề, phụ đề, môn (mặc định bio)]
    ['lungs_3d', 'lungs', 'respiratory', 'Bio 4.2 · 3D', 'Phổi 3D · Lungs & Alveolus', 'Phổi và phế nang 3D (Lungs & Alveolus)', 'Cắt mở phổi, cơ hoành co giãn theo nhịp thở, khuếch tán O₂/CO₂ ở phế nang'],
    ['gut_3d', 'gut', 'digestive', 'Bio 4.3 · 3D', 'Tiêu hóa 3D · GI Tract & Villus', 'Ống tiêu hóa và vi nhung mao 3D (GI Tract & Villus)', 'Theo dõi viên thức ăn (tinh bột, protein, lipid), pH, hormone, vi nhung mao, tắc ống mật và celiac'],
    ['neuro_3d', 'neuro', 'neuron', 'Bio 4.4 · 3D', 'Não & Nơ-ron 3D · Brain & Neuron', 'Não, nơ-ron và synapse 3D (Brain, Neuron & Synapse)', 'Các thùy và cấu trúc sâu của não, dẫn truyền nhảy cóc, synapse hóa học'],
    ['kidney_3d', 'kidney', 'nephron', 'Bio 4.5 · 3D', 'Thận 3D · Kidney & Nephron', 'Thận và nephron 3D (Kidney & Nephron)', 'Cắt mở quả thận, nephron với thanh kéo ADH và GFR'],
    ['sarcomere_3d', 'sarcomere', 'sarcomere', 'Bio 4.6 · 3D', 'Sarcomere 3D · Sliding filaments', 'Bên trong sarcomere 3D (Inside a Sarcomere)', 'Sợi trượt actin và myosin, băng I/H ngắn lại và băng A giữ nguyên, rigor mortis và thiếu Ca²⁺'],
    ['chem_vsepr_3d', 'vsepr', '', 'Hóa 3D · 1', 'VSEPR & Lai hóa', 'Hình học phân tử VSEPR & Lai hóa 3D (VSEPR & Hybridization)', '14 phân tử, cặp electron tự do, góc liên kết, lưỡng cực, đếm σ/π và Quick Drill', 'chem3d'],
    ['chem_cell_3d', 'cell', '', 'Hóa 3D · 2', 'Pin & Điện phân 3D · Cells', 'Pin Galvani & Điện phân 3D (Galvanic vs Electrolytic)', 'Lắp nửa pin Mg, Zn, Fe, Pb, Cu, Ag: tìm anode/cathode, rút cầu muối, đổi nồng độ, so với điện phân', 'chem3d'],
    ['chem_stereo_3d', 'stereo', '', 'Hóa 3D · 3', 'Đồng phân 3D · Stereoisomers', 'Đồng phân quang học & hình học 3D (Chirality & Cis–Trans)', 'Cặp đối quang và hợp chất meso, thử chồng khít; cis/trans (E/Z) và thử xoay quanh C=C', 'chem3d']
  ];
  function mount(scene, tries) {
    const slot = document.getElementById('bio3d-' + scene); if (!slot) return;
    if (window.IMAT_BIO3D) { window.IMAT_BIO3D.mount(scene); return; }
    if (tries > 0) setTimeout(() => mount(scene, tries - 1), 150); else slot.textContent = 'Không tải được mô hình 3D. Kiểm tra mạng rồi tải lại trang.';
  }
  LIST.forEach(([id, scene, after, code, shortTitle, title, subtitle, subject = 'bio']) => {
    DATA.register({
      id, subject, code, shortTitle, title, subtitle,
      parts: { main: { vi: title, en: '', role: '', metrics: '', pin: null } }, quizPins: ['main'], defaultPart: 'main',
      steps: [{ short: '', title: '', tag: '', mechanism: '', physiology: [], clinical: '', trap: '' }], stage: () => '',
      workspace() { Promise.resolve().then(() => mount(scene, 60)); return `<div id="bio3d-${scene}" style="min-height:420px">Đang tải mô hình 3D…</div>`; }
    });
    [DATA.modules, DATA.allModules].forEach((list) => { // đứng ngay sau bản 2D
      if (!Array.isArray(list)) return; const from = list.findIndex((m) => m.id === id); if (from < 0 || !list.some((m) => m.id === after)) return;
      const [m] = list.splice(from, 1); list.splice(list.findIndex((x) => x.id === after) + 1, 0, m);
    });
  });
  window.IMAT_BIO3D_MODULE = true;
})();
