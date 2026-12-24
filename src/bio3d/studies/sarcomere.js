// Bio 4.6 · 3D — Sarcomere. Chiều dài tính bằng µm; sợi không đổi chiều dài, mọi băng suy ra từ khoảng cách hai vạch Z.
import { THREE, clamp, smooth, mix } from '../engine.js';
import { THICK, THIN, L0, bands, regime, pathoOf, PATHO } from './sarcomere-physio.js';
import { bandChart } from './sarcomere-charts.js';
import { sarcomereSvg } from './sarcomere-fallback.js';
import { PARTS, MODE, FEYNMAN, ANKI } from '../data/sarcomere.js';
const U = 5; // đơn vị vẽ trên 1 µm

async function build(kit, s, { onProgress }) {
  onProgress && onProgress(1); const D = 1.02, thick = [[0, 0]], thin = [], TAU = Math.PI * 2; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; thick.push([Math.cos(a) * D, Math.sin(a) * D]); }
  // lưới lục giác: sợi mảnh nằm giữa ba sợi dày
  const key = new Set(); for (const [y, z] of thick) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, r = D / Math.sqrt(3), p = [y + Math.cos(a) * r, z + Math.sin(a) * r], k = p.map((v) => v.toFixed(2)).join(); if (!key.has(k) && Math.hypot(...p) < 1.75) { key.add(k); thin.push(p); } }
  const ROLL = 0.2, rot = ([y, z]) => [y * Math.cos(ROLL) - z * Math.sin(ROLL), y * Math.sin(ROLL) + z * Math.cos(ROLL)], TK = thick.map(rot), TN = thin.map(rot), O = new THREE.Object3D(), q = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Yv = new THREE.Vector3(0, 1, 0);
  // sợi dày: thân + bó xoắn
  const mg = new THREE.CylinderGeometry(0.13, 0.13, THICK * U, 24, 1).rotateZ(Math.PI / 2), mm = kit.mat('#B8475C', { roughness: 0.42 }); TK.forEach(([y, z]) => { kit.add('myosin', mg, mm).position.set(0, y, z); for (const e of [-1, 1]) { const t = kit.add('myosin', new THREE.ConeGeometry(0.13, 0.32, 24).rotateZ((-e * Math.PI) / 2), mm); t.position.set(e * (THICK * U * 0.5 + 0.16), y, z); } });
  // sợi mảnh: hai chuỗi hạt actin xoắn, tropomyosin và troponin. Mỗi nửa gắn với một vạch Z
  const half = [new THREE.Group(), new THREE.Group()]; kit.root.add(...half); const NB = 38, ag = new THREE.IcosahedronGeometry(0.09, 1), am = kit.mat('#4FA9C9', { roughness: 0.45 }), tropo = [], tn = [];
  half.forEach((g, h) => { const dir = h ? -1 : 1; // dir: hướng từ vạch Z vào giữa
    const beads = kit.instanced('actin', ag, am, TN.length * NB * 2 * 2, g); let n = 0;
    TN.forEach(([y, z]) => { for (const side of [1, -0.42]) for (let i = 0; i < NB * (side > 0 ? 1 : 0.42); i++) for (const st of [0, Math.PI]) { const x = (i / (NB - 1)) * THIN * U * dir * Math.sign(side), a = i * 0.48 + st; O.position.set(x, y + Math.cos(a) * 0.062, z + Math.sin(a) * 0.062); O.scale.setScalar(1); O.updateMatrix(); beads.setMatrixAt(n++, O.matrix); } }); beads.count = n;
    TN.forEach(([y, z]) => { const pts = Array.from({ length: 40 }, (_, i) => { const a = i * (NB / 39) * 0.48 + 1.1; return new THREE.Vector3((i / 39) * THIN * U * dir, y + Math.cos(a) * 0.145, z + Math.sin(a) * 0.145); }), c = new THREE.CatmullRomCurve3(pts), t = kit.tube('tropomyosin', c, 0.02, kit.mat('#F0C95A'), { seg: 60, sides: 5, parent: g }); tropo.push({ t, y, z }); });
    const T = kit.instanced('troponin', new THREE.SphereGeometry(0.075, 14, 10), kit.mat('#7FD069'), TN.length * 7, g); let k = 0; TN.forEach(([y, z]) => { for (let i = 1; i <= 7; i++) { const x = (i / 7.3) * THIN * U, a = (x / (THIN * U)) * NB * 0.48 + 1.1; O.position.set(x * dir, y + Math.cos(a) * 0.17, z + Math.sin(a) * 0.17); O.updateMatrix(); T.setMatrixAt(k++, O.matrix); } }); tn.push(T);
    // vạch Z: lưới zích zắc
    const zm = kit.mat('#E7DCC2', { roughness: 0.5 }); const disc = kit.add('zdisc', new THREE.CylinderGeometry(1.85, 1.85, 0.07, 6, 1).rotateZ(Math.PI / 2), kit.mat('#CDBE9C', { transparent: true, opacity: 0.55, roughness: 0.6 }), g); disc.rotation.x = ROLL + Math.PI / 6; TN.forEach((a, i) => TN.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.62) { const c = kit.add('zdisc', new THREE.CylinderGeometry(0.04, 0.04, Math.hypot(a[0] - b[0], a[1] - b[1]), 8), zm, g); c.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.quaternion.setFromUnitVectors(Yv, q.set(0, b[0] - a[0], b[1] - a[1]).normalize()); } })); });
  // vạch M
  { const m = kit.mat('#9C6BC0'); TK.forEach((a, i) => TK.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < D * 1.05) { const c = kit.add('mline', new THREE.CylinderGeometry(0.035, 0.035, Math.hypot(a[0] - b[0], a[1] - b[1]), 8), m); c.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.quaternion.setFromUnitVectors(Yv, q.set(0, b[0] - a[0], b[1] - a[1]).normalize()); } })); }
  // titin: lò xo từ vạch Z tới đầu sợi dày
  const coil = (() => { const n = 90, pts = Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = u * TAU * 7, r = 0.055 * Math.sin(Math.PI * Math.min(1, Math.min(u, 1 - u) * 8) * 0.5); return new THREE.Vector3(u, Math.cos(a) * r, Math.sin(a) * r); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.014, 5); })(), tit = []; for (const e of [-1, 1]) TK.forEach(([y, z]) => { const m = kit.add('titin', coil, kit.mat('#8FC07A')); m.position.set(0, y, z); tit.push([m, e]); });
  // đầu myosin: cổ + đầu, hướng về sợi mảnh gần nhất, không có ở vùng trần giữa sợi
  const HD = []; TK.forEach(([y, z]) => { TN.filter((a) => Math.hypot(a[0] - y, a[1] - z) < 0.62).forEach((a, k) => { for (const e of [-1, 1]) for (let i = 0; i < 7; i++) HD.push({ x: e * (0.55 + (i + (k % 3) / 3) * 0.47), e, y, z, dy: a[0] - y, dz: a[1] - z, ph: (i * 0.37 + k * 0.23 + (e > 0 ? 0.5 : 0)) % 1 }); }); });
  const neck = kit.instanced('head', new THREE.CylinderGeometry(0.022, 0.028, 1, 7).translate(0, 0.5, 0), kit.mat('#E08A5A'), HD.length), knob = kit.instanced('head', new THREE.IcosahedronGeometry(0.075, 1), kit.mat('#FFFFFF', { roughness: 0.4 }), HD.length), up = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), qt = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), c = new THREE.Color();
  const NCa = 60, ca = kit.dots('calcium', NCa, 0.06, '#F5D13B'), CA = Array.from({ length: NCa }, (_, i) => { const h = i % 2, t = TN[i % TN.length], k = 1 + (Math.floor(i / 2) % 7), x = (k / 7.3) * THIN * U, a = (x / (THIN * U)) * NB * 0.48 + 1.1; return { h, x, y: t[0] + Math.cos(a) * 0.27, z: t[1] + Math.sin(a) * 0.27, far: 2.6 + ((i * 0.618) % 1) * 0.7, a: i * 2.4 }; });
  // vị trí gắn myosin trên actin: nằm đúng dưới tropomyosin lúc nghỉ, lộ ra khi tropomyosin xoay đi
  const sites = half.map((g, h) => { const dir = h ? -1 : 1, m = kit.instanced('site', new THREE.SphereGeometry(0.052, 10, 8), kit.mat('#FFFFFF', { roughness: 0.4 }), TN.length * 9, g); let k = 0; TN.forEach(([y, z]) => { for (let i = 0; i < 9; i++) { const x = ((i + 0.5) / 9.3) * THIN * U, a = (x / (THIN * U)) * NB * 0.48 + 1.1; O.position.set(x * dir, y + Math.cos(a) * 0.125, z + Math.sin(a) * 0.125); O.updateMatrix(); m.setMatrixAt(k++, O.matrix); } }); return m; });
  const siteOff = new THREE.Color('#D23B3B'), siteOn = new THREE.Color('#5CF08A'), siteNow = new THREE.Color();
  // tô băng: cam = NGẮN LẠI (I, H), xanh lá = KHÔNG ĐỔI (A)
  const sleeve = (color, r, opacity = 0.24) => { const m = kit.add(null, new THREE.CylinderGeometry(r, r, 1, 6, 1, true).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = ROLL + Math.PI / 6; m.renderOrder = 20; return m; };
  const sA = sleeve('#35D07F', 2.02), sH = sleeve('#FF9F1C', 1.72, 0.34), sI = [sleeve('#FF9F1C', 2.02), sleeve('#FF9F1C', 2.02)];
  // bóng mờ vị trí vạch Z lúc giãn, để thấy quãng đường đã trượt
  const ghosts = [-1, 1].map((e) => { const m = kit.add(null, new THREE.TorusGeometry(1.86, 0.018, 6, 6).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#E7DCC2', transparent: true, opacity: 0.45 })); m.position.x = (e * L0 * U) / 2; m.rotation.x = ROLL + Math.PI / 6; return m; });
  // thước đo băng ở phía dưới
  const bar = (part, color, y) => { const m = kit.add(part, new THREE.BoxGeometry(1, 0.13, 0.13), new THREE.MeshStandardMaterial({ color, roughness: 0.5 })); m.position.set(0, y, 0.6); return m; }, bA = bar('aband', '#B8475C', -2.45), bH = bar('hzone', '#9C6BC0', -2.75), bI = [bar('iband', '#4FA9C9', -2.45), bar('iband', '#4FA9C9', -2.45)];
  const okA = new THREE.Color('#F7C23C'), off = new THREE.Color('#C98C6B'), stiff = new THREE.Color('#E8453A');
  // neo nhãn cận cảnh: điểm thật gần ô nhìn nhất, đọc thẳng từ ma trận của từng vật
  const mm4 = new THREE.Matrix4(), nearest = (mesh, x, y, z) => { let b = 1e9; const o = new THREE.Vector3(), p = new THREE.Vector3(); mesh.parent.updateWorldMatrix(true, false); for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mm4); p.setFromMatrixPosition(mm4).applyMatrix4(mesh.parent.matrixWorld); const d = (p.x - x) ** 2 + (p.y - y) ** 2 + 0.4 * (p.z - z) ** 2; if (d < b) { b = d; o.copy(p); } } return o; };
  const thr = kit.parts.get('actin')[0], tropAt = (x) => { const t = tropo.reduce((a, b) => (a.z + a.y * 0.3 > b.z + b.y * 0.3 ? a : b)), i = Math.round(((x + half[0].position.x * -1) / (THIN * U)) * 39), a = i * (NB / 39) * 0.48 + 1.1; return new THREE.Vector3(x, t.y + Math.cos(a) * 0.145, t.z + Math.sin(a) * 0.145); };
  return {
    cam: (st) => (st.close ? { eye: [0.15, 0.22, 1], at: [-2.3, 0.45, 0.6], r: 1.15, rx: 1.9 } : { eye: [0.28, 0.26, 1], at: [0, -0.35, 0], r: 3.2, rx: 9.2 }),
    update(st, dt) {
      const mode = regime(st); if (dt) { const v = mode === 'contract' ? 0.16 : mode === 'relax' ? -0.22 : 0; st.c = clamp(st.c + v * dt); if (mode !== 'rigor') st.cyc = (st.cyc + dt * 0.7) % 1000; st.bound = clamp(st.bound + (st.ca ? 1 : -1) * dt * 1.6); } else if (!st.playing) st.bound = st.ca ? 1 : 0;
      const b = bands(st.c), hz = (b.L * U) / 2; half[0].position.x = -hz; half[1].position.x = hz; const edge = (THICK * U) / 2;
      tit.forEach(([m, e]) => { const len = hz - edge; m.position.x = e < 0 ? -hz : edge; m.scale.x = len; });
      bA.scale.x = b.A * U; bH.scale.x = Math.max(0.0001, b.H * U); bH.visible = b.H > 0.005; bI.forEach((m, i) => { const w = (b.I / 2) * U; m.scale.x = w; m.position.x = (i ? 1 : -1) * (edge + w / 2); });
      const show = (k) => st.hi === 'both' || st.hi === k;
      sA.visible = show('same'); sA.scale.x = b.A * U; sH.visible = show('short') && b.H > 0.005; sH.scale.x = Math.max(0.0001, b.H * U); sI.forEach((m, i) => { const w = (b.I / 2) * U; m.visible = show('short'); m.scale.x = w; m.position.x = (i ? 1 : -1) * (edge + w / 2); });
      ghosts.forEach((m) => { m.visible = st.c > 0.04; });
      siteNow.copy(siteOff).lerp(siteOn, st.bound); sites.forEach((m) => { for (let i = 0; i < m.count; i++) m.setColorAt(i, siteNow); m.instanceColor.needsUpdate = true; });
      tropo.forEach(({ t, y, z }) => { const a = -0.95 * st.bound; t.rotation.x = a; const cs = Math.cos(a), sn = Math.sin(a); t.position.set(0, y - (y * cs - z * sn), z - (y * sn + z * cs)); });
      HD.forEach((h, i) => { const inner = hz - THIN * U, over = Math.abs(h.x) >= inner + 0.05, can = over && (mode === 'rigor' || (mode === 'contract' && st.bound > 0.6)); let reach = 0.45, tilt = 0.2, col = off;
        if (can && mode === 'rigor') { reach = 0.8; tilt = -0.24; col = stiff; } else if (can) { const p = (st.cyc + h.ph) % 1; const on = p < 0.55; reach = on ? 0.8 : 0.52; tilt = on ? mix(0.22, -0.24, smooth(0.12, 0.5, p)) : mix(-0.24, 0.22, smooth(0.6, 0.95, p)); col = on ? okA : off; }
        const l = Math.hypot(h.dy, h.dz); A.set(h.x, h.y + (h.dy / l) * 0.12, h.z + (h.dz / l) * 0.12); B.set(h.x + h.e * tilt * 0.9, h.y + h.dy * reach, h.z + h.dz * reach); q.copy(B).sub(A); const len = q.length(); qt.setFromUnitVectors(up, q.normalize()); neck.setMatrixAt(i, M.compose(A, qt, S.set(1, len, 1))); knob.setMatrixAt(i, M.compose(B, qt, S.set(1, 1.25, 1))); knob.setColorAt(i, c.copy(col)); });
      neck.instanceMatrix.needsUpdate = knob.instanceMatrix.needsUpdate = true; knob.instanceColor.needsUpdate = true;
      CA.forEach((k, i) => { const x = (k.h ? 1 : -1) * (hz - k.x), t = st.bound; ca.set(i, x, mix(Math.cos(k.a) * k.far, k.y, t), mix(Math.sin(k.a) * k.far, k.z, t), 1); });
    },
    anchors: { zdisc: (st) => [-(bands(st.c).L * U) / 2, 1.7, 0], mline: [0, 0.95, 0.4], myosin: [1.1, TK[2][0], TK[2][1] + 0.1], actin: (st) => (st.close ? nearest(thr, -1.4, 0.9, 1.6) : [(bands(st.c).L * U) / 2 - 1.3, 1.15, 0.6]), titin: (st) => [-(bands(st.c).L * U) / 2 + 0.5 * bands(st.c).I * U * 0.5, -0.3, 0.9], aband: [2.6, -2.45, 0.66], iband: (st) => [(THICK * U) / 2 + (bands(st.c).I * U) / 4, -2.45, 0.66], hzone: (st) => (bands(st.c).H > 0.01 ? [0, -2.75, 0.66] : null), head: (st) => nearest(knob, st.close ? -1.6 : -2.2, 0.2, 1.4), tropomyosin: (st) => (st.close ? tropAt(-3) : null), troponin: (st) => (st.close ? nearest(tn[0], -3, 0, 1.6) : null), calcium: (st) => (st.close && st.ca ? nearest(ca.mesh, -1.7, 0.9, 1.4) : null), site: (st) => (st.close ? nearest(sites[0], -2.2, 0.6, 1.6) : null) }
  };
}

const um = (v) => `${v.toFixed(2)} µm`;
export default {
  id: 'sarcomere', code: 'Bio 4.6', title: 'Bên trong Sarcomere 3D', en: 'Inside a Sarcomere', source: [], feynman: FEYNMAN, anki: ANKI, fallback: sarcomereSvg,
  defaults: { c: 0.1, ca: true, atp: true, patho: 'normal', hi: 'both', bound: 1, cyc: 0, close: false },
  views: [{ id: 'sarcomere', vi: 'Sarcomere', en: 'Sarcomere', build, part: 'aband', play: ['▶ Chạy', '❚❚ Dừng'], parts: ['zdisc', 'mline', 'aband', 'iband', 'hzone', 'myosin', 'head', 'actin', 'site', 'tropomyosin', 'troponin', 'calcium', 'titin'], labels: (s) => (s.close ? ['head', 'actin', 'site', 'myosin', 'tropomyosin', 'troponin', 'calcium'] : ['zdisc', 'mline', 'myosin', 'actin', 'head', 'aband', 'iband', 'hzone', 'titin']) }],
  controls: [
    { view: 'sarcomere', type: 'range', id: 'c', vi: 'Mức co', en: 'Contraction', min: 0, max: 1, step: 0.005, stops: true, locked: (s) => !s.atp, fmt: (v) => `Z–Z ${um(bands(v).L)}` },
    { view: 'sarcomere', type: 'seg', id: 'patho', vi: 'Bệnh lý', en: 'Pathology', anim: true, reset: (v) => PATHO[v], options: [['normal', 'Bình thường', 'Normal'], ['rigor', 'Cứng tử thi · ATP = 0', 'Rigor mortis'], ['noca', 'Không có Ca²⁺', 'No Ca²⁺']] },
    { view: 'sarcomere', type: 'seg', id: 'hi', vi: 'Tô băng', en: 'Highlight bands', options: [['both', 'Cả hai', 'Both'], ['short', 'Ngắn lại: I, H', 'Shorten'], ['same', 'Không đổi: A', 'Constant'], ['off', 'Tắt', 'Off']] },
    { view: 'sarcomere', type: 'toggle', id: 'ca', vi: 'Ca²⁺', reset: (v, s) => (v || s.atp ? { patho: pathoOf(s) } : { ...PATHO.noca, patho: 'noca' }) }, { view: 'sarcomere', type: 'toggle', id: 'atp', vi: 'ATP', reset: (v, s) => (v ? { patho: pathoOf(s) } : { ...PATHO.rigor, patho: 'rigor' }) },
    { view: 'sarcomere', type: 'toggle', id: 'close', vi: 'Cận cảnh cầu ngang', recam: true, plain: true },
    { view: 'sarcomere', type: 'chart', id: 'bandc', vi: 'Chiều dài các băng', en: 'Band lengths', draw: bandChart }
  ],
  legend: { sarcomere: [['#B8475C', 'Myosin'], ['#4FA9C9', 'Actin'], ['#9C6BC0', 'Vạch M'], ['#F5D13B', 'Ca²⁺'], ['#FF9F1C', 'Vùng tô cam: NGẮN LẠI'], ['#35D07F', 'Vùng tô xanh: KHÔNG ĐỔI'], ['#D23B3B', 'Vị trí gắn bị che'], ['#5CF08A', 'Vị trí gắn đã lộ']] },
  badges: { aband: () => `= ${um(THICK)} không đổi`, iband: (s) => `▼ ngắn lại · ${um(bands(s.c).I)}`, hzone: (s) => `▼ ngắn lại · ${um(bands(s.c).H)}` },
  status(view, s) {
    const b = bands(s.c), r = regime(s), m = MODE[r];
    return { vi: m[0], en: m[1], rows: [['ATP', s.atp ? 'Có' : '0'], ['Ca²⁺ bào tương', s.ca ? 'Cao' : 'Rất thấp'], ['Vị trí gắn', s.ca ? 'Đã lộ' : 'Bị che'], ['Cầu ngang', { contract: 'Gắn, gập, tách', relax: 'Không hình thành', rigor: 'BỊ KHÓA' }[r]], ['Sarcomere (Z–Z) ▼', um(b.L)], ['Băng A (không đổi)', um(b.A)], ['Băng I ▼', um(b.I)], ['Vùng H ▼', um(b.H)]], text: m[2], trap: m[3] };
  },
  parts: PARTS,
  note: 'Hình dựng minh họa. Chiều dài theo trục đúng theo tỉ lệ (myosin 1,6 µm, actin 1,0 µm, sarcomere 2,5 → 2,0 µm); bề ngang, số đầu myosin và tốc độ được phóng đại hoặc giản lược để dễ nhìn. Nhịp của từng đầu myosin không phải động học thật.'
};
