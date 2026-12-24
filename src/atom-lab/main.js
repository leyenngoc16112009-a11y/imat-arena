// Hóa · Phòng Thí Nghiệm → Nguyên tử & Obitan, Bảng tuần hoàn. Khung module nằm ở public/galvanic-cell.js.
const modes = {};
async function mount(id) {
  const slot = document.getElementById(`atomlab-${id}`); if (!slot) return null;
  try {
    if (!modes[id]) modes[id] = id === 'atom' ? import('./atom.js').then((x) => x.atomMode()) : import('./table.js').then((x) => x.tableMode(openAtom));
    const m = await modes[id], now = document.getElementById(`atomlab-${id}`); if (!now) return m;
    if (m.root.parentNode !== now && !m.root.closest('.dz')) now.replaceChildren(m.root);
    m.refresh(); return m;
  } catch (e) { console.error('[atom-lab]', e); delete modes[id]; slot.textContent = 'Không tải được phòng này. Kiểm tra mạng rồi mở lại tab.'; return null; }
}
async function openAtom(z) {
  window.IMAT_ANATOMY_SIM?.selectSystem('chemlab_atom');
  const m = await mount('atom'); if (m) m.show(z);
}
window.IMAT_ATOMLAB = { mount };
document.querySelectorAll('[id^="atomlab-"]').forEach((n) => mount(n.id.slice(8)));
