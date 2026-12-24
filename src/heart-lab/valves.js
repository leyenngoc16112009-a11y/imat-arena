// Tim 3D — bốn van tim, dựng theo vòng van đo được trên lưới BodyParts3D.
// BodyParts3D không có van động mạch chủ và chỉ có một phần lá van nhĩ–thất, nên lá van ở đây là hình dựng minh họa.
import * as THREE from 'three';
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
const COLS = 22, ROWS = 9;

// contour: 48 điểm quanh vòng van; normal: chiều máu chảy; toward: hướng tới giữa lá thứ nhất
export function buildValve({ ring, kind, spans, toward, bias = 0, tips = [] }) {
  const n = V(ring.normal).normalize(), c = V(ring.center), rim = ring.contour.map(V), R = Math.sqrt(ring.area / Math.PI), K = rim.length;
  const u = V(toward).sub(c); u.addScaledVector(n, -u.dot(n)).normalize(); const w = n.clone().cross(u);
  const byAngle = rim.map((p) => { const d = p.clone().sub(c); return { a: Math.atan2(d.dot(w), d.dot(u)), p }; }).sort((x, y) => x.a - y.a);
  const edge = (a) => { // điểm trên vòng van ở góc a
    const t = Math.atan2(Math.sin(a), Math.cos(a)); let i = byAngle.findIndex((q) => q.a > t); if (i < 0) i = 0;
    const q = byAngle[i], p = byAngle[(i + K - 1) % K], g = (q.a - p.a + 2 * Math.PI) % (2 * Math.PI) || 1, f = ((t - p.a + 2 * Math.PI) % (2 * Math.PI)) / g;
    return p.p.clone().lerp(q.p, Math.min(1, f));
  };
  const mid = c.clone().addScaledVector(u, bias * R), pos = [], open = [], index = [], chords = [];
  const semi = kind === 'semilunar', H = R * 0.95;
  let start = -spans[0] / 2;
  for (const span of spans) {
    const a0 = start, a1 = start + span; start = a1; const base = pos.length / 3, A = edge(a0), B = edge(a1);
    // bờ tự do khi đóng: mép van → tâm → mép van, hai lá kề nhau dùng chung đường này nên khít
    const seam = (t) => (spans.length === 2
      ? A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid.clone().multiplyScalar(2).addScaledVector(A.clone().add(B), -0.5), 2 * t * (1 - t)).addScaledVector(B, t * t)
      : t < 0.5 ? A.clone().lerp(mid, t * 2) : mid.clone().lerp(B, t * 2 - 1));
    for (let i = 0; i <= COLS; i++) {
      const t = i / COLS, bell = Math.sin(Math.PI * t), rimP = edge(a0 + span * t), E = seam(t), reach = rimP.distanceTo(E), inward = c.clone().sub(rimP).normalize();
      for (let j = 0; j <= ROWS; j++) {
        const s = j / ROWS, belly = Math.sin(Math.PI * s); let P, O;
        if (semi) { // túi hình tổ chim: mép bám hình vương miện, bụng túi chứa máu phía động mạch
          const root = rimP.clone().addScaledVector(n, H * (2 * t - 1) ** 2 * 0.74);
          P = root.clone().lerp(E.clone().addScaledVector(n, H * 0.72), s).addScaledVector(n, -belly * reach * 0.34);
          O = root.clone().lerp(rimP.clone().addScaledVector(inward, R * 0.13 * bell).addScaledVector(n, H * 0.98), s).addScaledVector(inward, belly * R * 0.05);
        } else { // van nhĩ–thất: đóng thì khum nhẹ về phía nhĩ, mở thì rủ vào thất
          P = rimP.clone().lerp(E.clone().addScaledVector(n, R * 0.3 * bell), s).addScaledVector(n, -belly * reach * 0.13);
          O = rimP.clone().addScaledVector(n, s * reach * 0.97).addScaledVector(inward, s * reach * 0.2 + belly * reach * 0.1);
        }
        pos.push(P.x, P.y, P.z); open.push(O.x, O.y, O.z);
        if (i < COLS && j < ROWS) { const q = base + i * (ROWS + 1) + j; index.push(q, q + 1, q + ROWS + 1, q + 1, q + ROWS + 2, q + ROWS + 1); }
      }
    }
    if (tips.length) for (const f of [0.16, 0.3, 0.42, 0.58, 0.7, 0.84]) {
      const k = (base + Math.round(f * COLS) * (ROWS + 1) + ROWS) * 3, shut = new THREE.Vector3().fromArray(pos, k), wide = new THREE.Vector3().fromArray(open, k);
      const tip = tips.map(V).sort((p, q) => p.distanceTo(shut) - q.distanceTo(shut))[0];
      chords.push({ shut, wide, tip });
    }
  }
  return { leaflets: { pos, open, index }, chords: chords.length ? tubes(chords, n) : null };
}

// Dây chằng: căng khi van đóng, hơi chùng khi van mở
function tubes(list, n) {
  const pos = [], open = [], index = [], SIDES = 5, SEG = 6, r = 0.03;
  for (const { shut, wide, tip } of list) {
    const base = pos.length / 3;
    [[shut, 0, pos], [wide, 0.12, open]].forEach(([top, slack, out]) => {
      const dir = tip.clone().sub(top).normalize(), x = dir.clone().cross(Math.abs(dir.y) < 0.8 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), y = dir.clone().cross(x);
      for (let k = 0; k <= SEG; k++) {
        const t = k / SEG, q = top.clone().lerp(tip, t).addScaledVector(x, slack * Math.sin(Math.PI * t));
        for (let s = 0; s < SIDES; s++) { const a = (s / SIDES) * Math.PI * 2, p = q.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); out.push(p.x, p.y, p.z); }
      }
    });
    for (let k = 0; k < SEG; k++) for (let s = 0; s < SIDES; s++) { const a = base + k * SIDES + s, b = base + k * SIDES + ((s + 1) % SIDES); index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
  }
  return { pos, open, index };
}
