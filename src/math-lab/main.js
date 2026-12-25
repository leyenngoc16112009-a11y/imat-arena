// Toán · Phòng Lab: điểm vào. Khung module nằm ở public/math-lab.js; three.js chỉ tải khi mở khung 3D.
const labs = {};
const LOAD = {
  fn: () => import('./calc-view.js').then((m) => m.createCalcLab()),
  circle: () => import('./trig-view.js').then((m) => m.createTrigLab()),
  conic: () => import('./conic-view.js').then((m) => m.createConicLab()),
  prob: () => import('./prob-view.js').then((m) => m.createProbLab()),
  solid: () => import('./solid-view.js').then((m) => m.createSolidLab()),
  oxy: () => import('./oxy-view.js').then((m) => m.createOxyLab())
};
async function mount(id) {
  const slot = document.getElementById(`mathlab2-${id}`); if (!slot || !LOAD[id]) return null;
  try {
    if (!labs[id]) labs[id] = LOAD[id]();
    const lab = await labs[id], now = document.getElementById(`mathlab2-${id}`); if (!now) return lab;
    if (lab.root.parentNode !== now && !lab.root.closest('.dz')) { now.replaceChildren(lab.root); lab.refresh(); }
    return lab;
  } catch (e) { console.error('[math-lab]', e); delete labs[id]; slot.textContent = 'Không tải được phòng này. Kiểm tra mạng rồi mở lại tab.'; return null; }
}
window.IMAT_MATHLAB_APP = { mount };
document.querySelectorAll('[id^="mathlab2-"]').forEach((n) => mount(n.id.slice(9)));
