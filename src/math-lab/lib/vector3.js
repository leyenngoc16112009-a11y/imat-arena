// Tích có hướng (thuần toán), dùng chung cho bảng số đo và cảnh Oxyz mà không kéo theo three.js.
export const cross3 = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
// Hình chiếu xiên của hệ Oxyz cho dự phòng khi không có WebGL: x hướng ra trước-trái, y sang phải, z lên trên.
export function vectorsSvg({ u, v, sum, cross }) {
  const P = ([x, y, z]) => [y - 0.5 * x, 0.4 * x - z];
  const list = [['x', [6, 0, 0], 'currentColor'], ['y', [0, 6, 0], 'currentColor'], ['z', [0, 0, 6], 'currentColor'], ['u', u, '#0EA5E9'], ['v', v, '#F43F5E'],
    ...(sum ? [['u+v', u.map((a, i) => a + v[i]), '#A855F7']] : []), ...(cross ? [['u×v', cross3(u, v), '#22C55E']] : [])];
  // u×v có thể rất dài: co khung nhìn cho vừa mọi mũi tên
  const reach = Math.max(7, ...list.flatMap(([, w]) => P(w).map(Math.abs))), k = 130 / reach;
  const body = list.map(([name, w, color]) => {
    const [a, b] = P(w), x = 210 + a * k, y = 150 + b * k;
    return `<path d="M210 150L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${color}" stroke-width="${name.length > 1 || 'uv'.includes(name) ? 3 : 1.2}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${color}"/><text x="${(x + 6).toFixed(1)}" y="${(y - 6).toFixed(1)}" fill="${color}" font-size="14" font-weight="800">${name}</text>`;
  }).join('');
  return `<svg viewBox="0 0 420 300" role="img" aria-label="Hình chiếu 2D của các vectơ trong Oxyz">${body}</svg>`;
}
