// Vòng đời GPU dùng chung cho tim 3D và các mô hình Sinh học khác.
// Dọn hình khối, vật liệu và texture của một nhánh cảnh three.js.
export function disposeScene(root) {
  const seen = new Set(), drop = (x) => { if (x && typeof x.dispose === 'function' && !seen.has(x)) { seen.add(x); x.dispose(); } };
  root.traverse((o) => {
    if (o.isInstancedMesh) drop(o); drop(o.geometry);
    for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture) drop(m[k]); drop(m); }
  });
}
export const shown = (node) => node.isConnected && node.getClientRects().length > 0;
// Báo khi node biến mất (đổi mô phỏng, hoặc tab chính bị ẩn bằng display:none) và khi nó hiện lại.
// ResizeObserver chạy sau bước dàn trang nên việc chuyển node sang lớp Phóng to không bị tính là biến mất.
export function watchShown(node, onHide, onShow) {
  const ro = new ResizeObserver(() => (shown(node) ? onShow() : onHide())); ro.observe(node); return () => ro.disconnect();
}
