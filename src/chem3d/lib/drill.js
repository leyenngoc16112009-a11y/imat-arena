// Quick Drill: câu hỏi số vùng electron / hình dạng / phân cực sinh từ dữ liệu phân tử. Không cần máy tính.
import { domains, shapeOf, isPolar, SHAPES, ELECTRON_GEOMETRY } from './vsepr-math.js';

const KINDS = ['sn', 'shape', 'polar'];
// n tăng dần: mỗi lượt đổi loại câu, sau một vòng thì đổi phân tử. Cố định theo n để kiểm tra được.
export function drill(mols, n) {
  const kind = KINDS[n % 3], single = mols.filter((m) => !m.shape), pool = kind === 'polar' ? mols : single, m = pool[(n * 5 + Math.floor(n / pool.length)) % pool.length];
  const d = domains(m), eg = ELECTRON_GEOMETRY[d.sn], why = [`${m.f}: ${d.bp} vùng liên kết + ${d.lp} cặp tự do = ${d.sn} (${eg[0]}).`, `${m.f}: ${d.bp} bonding domains + ${d.lp} lone pairs = ${d.sn} (${eg[1]}).`];
  if (kind === 'sn') {
    const options = [2, 3, 4, 5, 6].map((k) => [String(k), String(k)]);
    return { mol: m.id, q: [`Số vùng electron (steric number) quanh nguyên tử trung tâm của ${m.f}?`, `Steric number of the central atom in ${m.f}?`], options, answer: d.sn - 2, why };
  }
  if (kind === 'shape') {
    const right = shapeOf(m), others = [...new Map(Object.values(SHAPES).map((s) => [s[1], s])).values()].filter((s) => s[1] !== right[1]);
    const options = [0, 1, 2].map((i) => others[(n + i * 2) % others.length]); const answer = n % 4; options.splice(answer, 0, right);
    return { mol: m.id, q: [`Hình dạng PHÂN TỬ của ${m.f}?`, `Molecular shape of ${m.f}?`], options, answer, why };
  }
  const polar = isPolar(m);
  return { mol: m.id, q: [`${m.f} có phân cực không?`, `Is ${m.f} polar?`], options: [['Phân cực', 'Polar'], ['Không phân cực', 'Non-polar']], answer: polar ? 0 : 1, why: [`${m.ring || m.shape ? m.f : why[0]} ${polar ? 'Lưỡng cực không triệt tiêu.' : 'Lưỡng cực triệt tiêu hoặc không đáng kể.'}`, `${m.ring || m.shape ? m.f : why[1]} ${polar ? 'The bond dipoles do not cancel.' : 'The bond dipoles cancel or are negligible.'}`] };
}
