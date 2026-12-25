// Lý · Phòng Lab: điểm vào. Khung module nằm ở public/physics-lab.js; three.js chỉ tải khi mở khung 3D.
const labs = {};
const LOAD = {
  gas: () => [import('./views/gas.js')],
  em: () => [import('./views/dc.js'), import('./views/lenz.js'), import('./views/lorentz.js')],
  fluid: () => [import('./views/buoyancy.js'), import('./views/venturi.js')],
  mech: () => [import('./views/incline.js'), import('./views/projectile.js')]
};
async function mount(id) {
  const slot = document.getElementById(`physlab-${id}`); if (!slot || !LOAD[id]) return null;
  try {
    if (!labs[id]) {
      labs[id] = Promise.all([import('./shell.js'), ...LOAD[id]()]).then(([shell, ...mods]) => {
        const lab = shell.createLab(id, Object.fromEntries(mods.map((m) => [m.default.id, m.default])));
        lab.fresh = true; return lab;
      });
    }
    const lab = await labs[id], now = document.getElementById(`physlab-${id}`); if (!now) return lab;
    if (lab.root.parentNode !== now && !lab.root.closest('.dz')) { now.replaceChildren(lab.root); lab.refresh(); }
    return lab;
  } catch (e) { console.error('[phys-lab]', e); delete labs[id]; slot.textContent = 'Không tải được phòng này. Kiểm tra mạng rồi mở lại tab.'; return null; }
}
window.IMAT_PHYSLAB_APP = { mount };
document.querySelectorAll('[id^="physlab-"]').forEach((n) => mount(n.id.slice(8)));
