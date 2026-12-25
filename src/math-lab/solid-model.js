// Trạng thái → hình cần vẽ. Dùng chung cho cảnh 3D và hình SVG dự phòng (không phụ thuộc three.js).
import { SOLIDS, NESTED, solidOf } from './lib/solids.js';

export const LINE_COLORS = { h: '#EF4444', r: '#3B82F6', l: '#F59E0B', d: '#A855F7', R: '#14B8A6', a: '#22C55E', b: '#EC4899', c: '#64748B' };
export const calcOf = (s) => solidOf(s.id).calc(s.p);
const shift = (mesh, dx, dy, k) => {
  const at = ([x, y, z]) => [x * k + dx, y * k + dy, z * k];
  return { faces: mesh.faces.map((f) => f.map(at)), edges: mesh.edges.map((e) => e.map(at)) };
};
const bounds = (meshes) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of meshes) for (const f of m.faces) for (const p of f) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const center = lo.map((v, i) => (v + hi[i]) / 2);
  let far = 0;
  for (const m of meshes) for (const f of m.faces) for (const p of f) far = Math.max(far, Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]));
  return { lo, hi, center, radius: Math.max(1.2, far) * 1.08 };
};

export function model(s) {
  const d = calcOf(s), nested = !!NESTED[s.id], t = SOLIDS[s.id]?.net ? s.unfold / 100 : 0;
  const mesh = (nested ? d.outer : d).mesh(t);
  const out = { mesh, lines: s.aux && !t ? d.lines : [], inner: nested ? d.inner.mesh(0) : null, ghost: null, cut: null };
  if (!nested && !t && s.cut !== 'off') out.cut = s.cut === 'axial' ? d.axial?.() || null : d.section(s.u / 100);
  if (!nested && !t && s.k !== 1) {
    // Bản phóng tỉ lệ k đặt cạnh bên phải, chung mặt đáy
    const b = bounds([mesh]), w = b.hi[0] - b.lo[0], dx = b.hi[0] + 1 - b.lo[0] * s.k, dy = b.lo[1] * (1 - s.k);
    out.ghost = { ...shift(mesh, dx, dy, s.k), tag: [dx, b.hi[1] * s.k + dy + w * 0.12, 0] };
  }
  const all = bounds([mesh, ...(out.ghost ? [out.ghost] : [])]);
  return { ...out, center: all.center, radius: all.radius };
}

// Hình chiếu trục đo cho dự phòng 2D
export function flatSvg(s) {
  const m = model(s), c = Math.cos(0.5), sn = Math.sin(0.5), tilt = s.unfold ? 0 : 0.35;
  const yaw = s.unfold ? 0 : 1;
  const raw = ([x, y, z]) => { const X = yaw ? x * c - z * sn : x, Z = yaw ? x * sn + z * c : z; return [X, -(y - Z * tilt)]; };
  const pts = [m.mesh, m.ghost].filter(Boolean).flatMap((g) => g.faces.flat()).map(raw);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), k = Math.min(380 / (Math.max(...xs) - Math.min(...xs) || 1), 260 / (Math.max(...ys) - Math.min(...ys) || 1));
  const P = (p) => { const [x, y] = raw(p); return `${(20 + (x - Math.min(...xs)) * k).toFixed(1)} ${(20 + (y - Math.min(...ys)) * k).toFixed(1)}`; };
  const edges = (g, color, w) => (g ? `<path d="${g.edges.map(([a, b]) => `M${P(a)}L${P(b)}`).join('')}" fill="none" stroke="${color}" stroke-width="${w}"/>` : '');
  const cut = m.cut ? `<path d="M${m.cut.pts.map(P).join('L')}Z" fill="#F6D33C" fill-opacity=".45" stroke="#B7791F"/>` : '';
  const aux = m.lines.map((l) => `<path d="M${P(l.a)}L${P(l.b)}" stroke="${LINE_COLORS[l.k]}" stroke-width="2.4" stroke-dasharray="7 5"/><text x="${P(l.a.map((v, i) => (v + l.b[i]) / 2)).split(' ')[0]}" y="${P(l.a.map((v, i) => (v + l.b[i]) / 2)).split(' ')[1]}" fill="${LINE_COLORS[l.k]}" font-size="15" font-weight="800">${l.k}</text>`).join('');
  return `<svg viewBox="0 0 420 300" role="img" aria-label="Hình 2D của khối">${cut}${edges(m.mesh, 'currentColor', 1.4)}${edges(m.inner, '#E0A93B', 1.4)}${edges(m.ghost, '#8B7FD0', 1.2)}${aux}</svg>`;
}
