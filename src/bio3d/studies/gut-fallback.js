// Sơ đồ 2D dự phòng khi không có WebGL: đường đi và pH, hoặc hai đường hấp thu.
import { PH, STAGE_VI, stageOf } from './gut-physio.js';

const tx = (x, y, t, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" font-weight="700" fill="currentColor">${t}</text>`;
const box = (x, y, w, t, on) => `<rect x="${x}" y="${y}" width="${w}" height="28" rx="7" fill="${on ? '#F2C14E' : 'none'}" fill-opacity=".35" stroke="currentColor"/>${tx(x + w / 2, y + 18, t)}`;
export function gutSvg(s, view) {
  if (view === 'villus') return `<svg viewBox="0 0 400 190" role="img" aria-label="Hai đường hấp thu">${box(120, 8, 160, 'Tế bào ruột (vi nhung mao)', true)}<path d="M160,36L90,84M240,36L310,84M90,112v30M310,112v30" stroke="currentColor" fill="none" stroke-width="2"/>${box(10, 84, 160, 'Mao mạch máu')}${box(230, 84, 160, 'Mạch bạch huyết')}${tx(90, 62, 'glucose, amino acid')}${tx(310, 62, 'chylomicron')}${box(10, 142, 160, 'Tĩnh mạch cửa → gan')}${box(230, 142, 160, 'Ống ngực → máu')}</svg>`;
  const i = stageOf(s.pos);
  return `<svg viewBox="0 0 400 230" role="img" aria-label="Đường đi của thức ăn và pH">${STAGE_VI.map((n, k) => box(80, 4 + k * 37, 240, `${n} · pH ${PH[k]}`, k === i) + (k < 5 ? tx(200, 41 + k * 37, '↓') : '')).join('')}</svg>`;
}
