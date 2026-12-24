// Điện hóa thuần: xác định anode/cathode, E°cell, Nernst, đứt cầu muối, so sánh pin Galvani với điện phân.
import { METALS } from '../../data/chem/electrochem.js';

export const conc = (v) => 10 ** (v / 10); // thanh trượt theo thang log
export const halfPotential = (metal, c) => METALS[metal].E + (0.05916 / METALS[metal].n) * Math.log10(c);
const END = 0.985, VOL = 0.1; // 100 mL mỗi cốc

// s: { left, right, cl, cr (vị trí thanh trượt), mode: 'galvanic'|'electrolytic', br, on, p: 0..1 }
export function cellState(s) {
  const side = { left: { metal: s.left, c0: conc(s.cl) }, right: { metal: s.right, c0: conc(s.cr) } };
  // Cathode của PIN là nửa pin có thế khử cao hơn; điện phân ép phản ứng chạy ngược nên hai vai đổi chỗ
  const hi = halfPotential(s.right, side.right.c0) >= halfPotential(s.left, side.left.c0) ? 'right' : 'left', lo = hi === 'right' ? 'left' : 'right';
  const electrolytic = s.mode === 'electrolytic', anode = electrolytic ? hi : lo, cathode = electrolytic ? lo : hi;
  const A = METALS[side[anode].metal], C = METALS[side[cathode].metal], same = s.left === s.right;
  const water = electrolytic && side[cathode].metal === 'Mg'; // Mg²⁺ không bị khử trong nước: H₂O bị khử thay
  const E0 = METALS[side[hi].metal].E - METALS[side[lo].metal].E;
  // ξ: số mol electron đã chuyển trên mỗi lít
  let limit = water ? A.n * 1 : C.n * side[cathode].c0;
  if (same && !electrolytic) limit = (C.n * Math.max(0, side[cathode].c0 - side[anode].c0)) / 2;
  const xi = s.p * END * limit;
  const cA = side[anode].c0 + xi / A.n, cC = water ? side[cathode].c0 : Math.max(1e-6, side[cathode].c0 - xi / C.n);
  const Ea = halfPotential(side[anode].metal, cA), Ec = halfPotential(side[cathode].metal, cC);
  const E = electrolytic ? Ea - Ec : Ec - Ea; // pin: suất điện động; điện phân: điện áp nguồn tối thiểu (lí tưởng)
  const emf = Math.abs(E) < 5e-4 ? 0 : E;
  const run = s.on && s.br && s.p < 1 && (electrolytic || emf > 0);
  return {
    mode: s.mode, anode, cathode, anodeMetal: side[anode].metal, cathodeMetal: side[cathode].metal, E0, E: emf, water,
    read: s.br ? emf : 0, run, I: run ? 1 : 0,
    sign: electrolytic ? { [anode]: '+', [cathode]: '−' } : { [anode]: '−', [cathode]: '+' },
    conc: { [anode]: cA, [cathode]: cC },
    mass: { [anode]: -(xi * VOL * A.M) / A.n, [cathode]: water ? 0 : (xi * VOL * C.M) / C.n },
    anodeHalf: `${side[anode].metal} → ${A.ion} + ${A.n}e⁻`,
    cathodeHalf: water ? '2H₂O + 2e⁻ → H₂ + 2OH⁻' : `${C.ion} + ${C.n}e⁻ → ${side[cathode].metal}`
  };
}
