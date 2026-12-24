// Hình obitan và phương án 2D (SVG) khi WebGL không chạy. Không import three.js.
export const PHASE = ['#2F7FE0', '#E8862E']; // hai pha của hàm sóng
const R = Math.SQRT1_2, four = (a, b) => [[a(1, 1), 0], [a(-1, -1), 0], [a(-1, 1), 1], [a(1, -1), 1]];
export const LOBES = {
  '1s': { sphere: [[1.1, 0]] },
  s: { sphere: [[0.7, 1], [1.5, 0]] }, // ns (n ≥ 2): vẽ một nút cầu làm đại diện
  px: { wide: 0.5, lobes: [[[1, 0, 0], 0], [[-1, 0, 0], 1]] },
  py: { wide: 0.5, lobes: [[[0, 1, 0], 0], [[0, -1, 0], 1]] },
  pz: { wide: 0.5, lobes: [[[0, 0, 1], 0], [[0, 0, -1], 1]] },
  dxy: { wide: 0.36, lobes: four((i, j) => [i * R, j * R, 0]) },
  dxz: { wide: 0.36, lobes: four((i, j) => [i * R, 0, j * R]) },
  dyz: { wide: 0.36, lobes: four((i, j) => [0, i * R, j * R]) },
  'dx²−y²': { wide: 0.36, lobes: [[[1, 0, 0], 0], [[-1, 0, 0], 0], [[0, 1, 0], 1], [[0, -1, 0], 1]] },
  'dz²': { wide: 0.44, lobes: [[[0, 0, 1], 0], [[0, 0, -1], 0]], ring: true }
};
const svg = (box, body, label) => `<svg viewBox="${box}" role="img" aria-label="${label}">${body}</svg>`;

export function flatBohr(shells, label) {
  const max = 30 + shells.length * 22 + 12;
  const body = shells.map((n, i) => { const r = 30 + i * 22; return `<circle r="${r}" fill="none" stroke="currentColor" stroke-opacity=".45"/>${Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="4" fill="#3E8BE8"/>`; }).join('')}<text x="0" y="${-r - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${'KLMNO'[i]} ${n}</text>`; }).join('');
  return svg(`${-max} ${-max} ${2 * max} ${2 * max}`, `${body}<circle r="18" fill="#D9480F"/><text y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${label}</text>`, `Bohr: ${shells.join(', ')}`);
}
export function flatOrbital(key) {
  const o = LOBES[key], P = ([x, y, z]) => [x - 0.45 * y, -z + 0.35 * y]; // chiếu xiên: x phải, z lên, y vào trong
  const axes = [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]].map(([n, d]) => { const [u, v] = P(d.map((k) => k * 90)), [a, b] = P(d.map((k) => -k * 90)); return `<line x1="${a}" y1="${b}" x2="${u}" y2="${v}" stroke="currentColor" stroke-opacity=".4"/><text x="${u * 1.1}" y="${v * 1.1}" font-size="11" fill="currentColor" text-anchor="middle">${n}</text>`; }).join('');
  const spheres = [...(o.sphere || [])].reverse().map(([r, p]) => `<circle r="${r * 46}" fill="${PHASE[p]}" fill-opacity=".45"/>`).join('');
  const lobes = (o.lobes || []).map(([d, p]) => { const [u, v] = P(d.map((k) => k * 68)), len = Math.hypot(u, v) || 1, ang = (Math.atan2(v, u) * 180) / Math.PI; return `<ellipse cx="${len / 2}" cy="0" rx="${len / 2}" ry="${len * o.wide * 0.55}" transform="rotate(${ang})" fill="${PHASE[p]}" fill-opacity=".6"/>`; }).join('');
  return svg('-105 -105 210 210', `${axes}${spheres}${o.ring ? `<ellipse rx="42" ry="14" fill="none" stroke="${PHASE[1]}" stroke-width="9" stroke-opacity=".7"/>` : ''}${lobes}`, `Obitan ${key}`);
}
export function flatSpheres(items) {
  const step = 76;
  const body = items.map((it, i) => `<circle cx="${i * step}" cy="0" r="${it.size * 30}" fill="${it.color}"/><text x="${i * step}" y="-44" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">${it.label}</text><text x="${i * step}" y="52" text-anchor="middle" font-size="11" fill="currentColor">${it.value}</text>`).join('');
  return svg(`-40 -62 ${items.length * step + 4} 124`, body, items.map((i) => `${i.label} ${i.value}`).join(', '));
}
