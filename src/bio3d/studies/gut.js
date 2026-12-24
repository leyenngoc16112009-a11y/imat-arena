// Bio 4.3 · 3D — Ống tiêu hóa (BodyParts3D) và vi nhung mao ruột (dựng minh họa).
import { THREE, V, clamp, smooth, mix, seeded, curve, tubeGeometry, texture, crevice, inset } from '../engine.js';
const P = (en, vi, role, metrics, trap) => ({ en, vi, role, metrics, trap });
const ORGAN = { // [màu, rãnh, màu niêm mạc, bề dày thành cm; 0 = tạng đặc]
  esophagus: ['#D08B7C', '#7E4238', '#E7B3A6', 0.22], stomach: ['#D98877', '#843D34', '#E9A99B', 0.32], duodenum: ['#E0A24F', '#8A5716', '#F0C98C', 0.18], jejunum: ['#DE9A8C', '#8B4940', '#F0C0B4', 0.14], ileum: ['#CF8494', '#7A3A4B', '#EDB4BF', 0.14],
  appendix: ['#B8694F', '#6B3222', '#D89A84', 0.1], colon: ['#B9836A', '#663D2C', '#DDB09A', 0.2], rectum: ['#A9695A', '#5E3027', '#D3998B', 0.25], liver: ['#8F3B30', '#4B1915', '', 0], gallbladder: ['#5E9E58', '#2A5526', '#8FC77D', 0.12], pancreas: ['#E3C27A', '#9A7A34', '', 0]
};
const GLAND = ['liver', 'gallbladder', 'pancreas'];
async function buildTract(kit, s, { onProgress }) {
  const { geo } = await kit.load('models/gut/gut.glb', onProgress), cut = kit.plane([0, 0, 1], [0, 0, 0]), items = [], lob = texture((u, v, r) => { const n = 0.86 + 0.14 * r(); return [n, n, n]; }, { repeat: [12, 12] });
  for (const [id, [c, d, inner, wall]] of Object.entries(ORGAN)) {
    const g = geo[id], m = kit.add(id, crevice(g, c, d, 0.9), kit.mat('#FFFFFF', { vertexColors: true, roughness: 0.42, clearcoat: 0.35, clippingPlanes: [cut] })), it = { id, m };
    if (wall) { const ig = inset(g, wall); it.lining = kit.add(id, ig, kit.mat(inner, { roughness: 0.5, clearcoat: 0.4, clippingPlanes: [cut] })); it.cap = kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: d, roughness: 0.8 }), { shell: ig, size: 60 }); } else it.cap = kit.cap(m, cut, new THREE.MeshStandardMaterial({ color: c, map: lob, roughness: 0.8 }), { size: 60 });
    items.push(it);
  }
  const front = (id, d = [0, 0, 1], y = null) => { const p = geo[id].attributes.position, v = V(d).normalize(), t = new THREE.Vector3(), o = new THREE.Vector3(); let b = -1e9; for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); if (y !== null && Math.abs(t.y - y) > 1) continue; const k = t.dot(v); if (k > b) { b = k; o.copy(t); } } return o; };
  const A = { esophagus: front('esophagus', [0, 0, 1], 22), stomach: front('stomach', [0.6, 0.1, 1]), duodenum: front('duodenum', [-0.8, 0, 0.7]), jejunum: front('jejunum', [0.7, 0.2, 1]), ileum: front('ileum', [0.1, -0.3, 1]), appendix: front('appendix', [-0.2, -1, 0.6]), colon: front('colon', [-1, 0, 0.5]), rectum: front('rectum', [0.2, -0.4, 1]), liver: front('liver', [-0.8, 0.2, 0.8]), gallbladder: front('gallbladder', [0, -0.4, 1]), pancreas: front('pancreas', [0.9, 0.3, 0.4]) };
  const near = {}, GONE = { all: [], tube: GLAND, deep: ['liver', 'stomach', 'jejunum', 'ileum', 'colon'] };
  return {
    cam: (st) => (st.organs === 'deep' ? { eye: [0.05, 0.12, 1], at: [0, -0.6, 0], r: 9.5, rx: 9.5 } : { eye: [0.08, 0.06, 1], at: [0, 0.6, 0], r: 34, rx: 13 }),
    update(st) { const on = st.gcut < 9.5; cut.constant = on ? st.gcut : 1e3; for (const { id, m, lining, cap } of items) { const gone = GONE[st.organs].includes(id), ghost = gone && st.organs === 'tube', t = m.material; m.visible = !gone || ghost; if (t.transparent !== ghost) { t.transparent = ghost; t.needsUpdate = true; } t.opacity = ghost ? 0.14 : 1; t.depthWrite = !ghost; m.renderOrder = ghost ? 80 : 0; if (lining) lining.visible = on && !gone; cap.group.visible = on && !gone; } },
    anchors: Object.fromEntries(Object.entries(A).map(([id, p]) => [id, (st) => { if (GONE[st.organs].includes(id)) return null; if (st.gcut >= 9.5 || p.z <= st.gcut) return p; // bị cắt mất: dời tới điểm còn lại gần nhất trên mặt cắt
      const k = near[id]; if (k && k.z === st.gcut) return k.p; const a = geo[id].attributes.position, o = new THREE.Vector3(); let b = 1e9; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (z > st.gcut) continue; const d = (a.getX(i) - p.x) ** 2 + (a.getY(i) - p.y) ** 2 + 4 * (z - st.gcut) ** 2; if (d < b) { b = d; o.fromBufferAttribute(a, i); } } near[id] = { z: st.gcut, p: b < 1e9 ? o : null }; return near[id].p; }]))
  };
}

// ---- Vi nhung mao
const NUTRIENT = { glucose: '#F2F0E4', amino: '#C07BE0', fat: '#F6C432' };
async function buildVillus(kit, s, { onProgress }) {
  onProgress && onProgress(1); const rnd = seeded(33), H = 7.4, R = 1.55, Y = -3.4, TAU = Math.PI * 2;
  const rad = (y) => { const t = clamp((y - Y) / H); return R * (0.86 + 0.14 * Math.sin(t * 5)) * Math.sqrt(Math.max(0, 1 - clamp((t - 0.72) / 0.28) ** 2.4)); }; // bán kính mặt ngoài theo độ cao
  const cellTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#EFA9A4'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j % 2) * 32, y = j * 64; g.strokeStyle = 'rgba(150,60,70,.55)'; g.lineWidth = 3; g.strokeRect(x, y, 64, 64); if (i === 7) g.strokeRect(x - 512, y, 64, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); return t; })();
  const profile = (off, a = 60) => Array.from({ length: a + 1 }, (_, i) => { const y = Y + H * Math.sin((i / a) * Math.PI / 2), r = Math.max(0.001, rad(y) - off); return new THREE.Vector2(r, i === a ? y - off : Math.min(y, Y + H - off)); });
  // thành mở một góc phía trước để thấy bên trong
  const OPEN = 1.9, phi0 = OPEN / 2, wedge = (off) => new THREE.LatheGeometry(profile(off), 72, phi0, TAU - OPEN);
  kit.add('epithelium', wedge(0), kit.mat('#FFFFFF', { map: cellTex, roughness: 0.45, clearcoat: 0.35 })); const inn = kit.add('epithelium', wedge(0.34), kit.mat('#D98A8C', { roughness: 0.6 })); inn.renderOrder = 0;
  // hai mép cắt: các tế bào trụ có nhân ở đáy
  for (const phi of [phi0, -phi0]) for (let i = 0; i < 27; i++) { const y = Y + 0.12 + i * 0.243, r = rad(y); if (r < 0.7) continue; const goblet = i % 7 === 3, m = kit.add(goblet ? 'goblet' : 'epithelium', new THREE.BoxGeometry(0.36, 0.225, 0.12), kit.mat(goblet ? '#9FD2EA' : i % 2 ? '#F2B3AD' : '#ECA39E', { roughness: 0.5 })); const a = Math.PI / 2 - phi; m.position.set(Math.cos(a) * (r - 0.17), y, Math.sin(a) * (r - 0.17)); m.rotation.y = -a; const n = kit.add(goblet ? 'goblet' : 'epithelium', new THREE.SphereGeometry(0.065, 12, 9), kit.mat('#7C4A8C')); n.position.set(Math.cos(a) * (r - 0.27), y, Math.sin(a) * (r - 0.27) + 0.07); }
  // diềm bàn chải
  { const N = 2600, mv = kit.instanced('microvilli', new THREE.CylinderGeometry(0.014, 0.014, 0.13, 5).translate(0, 0.065, 0), kit.mat('#C9555F'), N), O = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); for (let i = 0; i < N; i++) { const y = Y + 0.05 + Math.pow(rnd(), 0.9) * (H - 0.1), a = phi0 + rnd() * (TAU - OPEN), r = rad(y), dr = (rad(y + 0.02) - rad(y - 0.02)) / 0.04; d.set(Math.sin(a), clamp(-dr, -1, 8), Math.cos(a)).normalize(); O.position.set(Math.sin(a) * r, y, Math.cos(a) * r); O.quaternion.setFromUnitVectors(up, d); O.updateMatrix(); mv.setMatrixAt(i, O.matrix); } }
  // mạch bạch huyết trung tâm (lacteal): ống kín đầu
  kit.tube('lacteal', [[0, Y - 1.5, -0.15], [0, Y + 1, -0.15], [0.04, Y + 3.4, -0.15], [0, Y + 5.75, -0.15]], (u) => (u > 0.93 ? 0.3 * Math.sqrt(Math.max(0.001, 1 - ((u - 0.93) / 0.07) ** 2)) : 0.3), kit.mat('#EFE6A8', { roughness: 0.35, clearcoat: 0.5 }), { seg: 90, sides: 26 });
  // động mạch lên, lưới mao mạch, tĩnh mạch xuống
  const art = '#D8433D', vei = '#4B6DB5'; kit.tube('arteriole', [[-0.62, Y - 1.5, 0.1], [-0.62, Y + 2, 0.15], [-0.55, Y + 5.6, 0.1], [-0.2, Y + 6.5, 0.05]], 0.1, kit.mat(art), { seg: 70, sides: 12 }); kit.tube('venule', [[0.62, Y - 1.5, 0.1], [0.62, Y + 2, 0.15], [0.55, Y + 5.6, 0.1], [0.2, Y + 6.5, 0.05]], 0.13, kit.mat(vei), { seg: 70, sides: 12 });
  const net = []; for (let k = 0; k < 11; k++) { const y0 = Y + 0.5 + k * 0.55, pts = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * 1.02 + (i / 16) * Math.PI * 0.98 * 1.0, y = y0 + 0.22 * Math.sin(i * 0.9 + k), r = Math.max(0.35, rad(y) - 0.48); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }); const c = curve([[-0.62, y0, 0.12], ...pts, [0.62, y0, 0.12]]); net.push(c); const g = tubeGeometry(c, 0.052, 90, 8), col = new Float32Array(g.attributes.position.count * 3), A = new THREE.Color(art), B = new THREE.Color(vei), q = new THREE.Color(); for (let i = 0; i <= 90; i++) for (let j = 0; j <= 8; j++) q.copy(A).lerp(B, smooth(0.15, 0.85, i / 90)).toArray(col, (i * 9 + j) * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); kit.add('capillary', g, kit.mat('#FFFFFF', { vertexColors: true })); }
  for (let k = 0; k < 7; k++) { const a = Math.PI * (1.12 + 0.76 * (k / 6)); kit.tube('capillary', Array.from({ length: 14 }, (_, i) => { const y = Y + 0.4 + i * 0.44, r = Math.max(0.32, rad(y) - 0.5), b = a + 0.06 * Math.sin(i * 1.3 + k); return [Math.cos(b) * r, y, Math.sin(b) * r]; }), 0.04, kit.mat('#9A4A72'), { seg: 60, sides: 7 }); }
  // nền: lớp đáy, hốc ruột và các vi nhung mao bên cạnh
  const base = kit.add('crypt', new THREE.CylinderGeometry(5.4, 5.4, 1.5, 80, 1), kit.mat('#C97F80', { roughness: 0.6 })); base.position.set(0, Y - 0.78, -0.9); base.scale.z = 0.62;
  for (const [x, z] of [[-2.15, 0.7], [2.15, 0.7], [-1.2, 1.7], [1.2, 1.7]]) { const m = kit.add('crypt', new THREE.CylinderGeometry(0.34, 0.24, 0.12, 30), kit.mat('#5E2433')); m.position.set(x, Y - 0.01, z); const t = kit.add('crypt', new THREE.TorusGeometry(0.36, 0.1, 12, 36), kit.mat('#E9A6A2')); t.rotation.x = Math.PI / 2; t.position.set(x, Y, z); }
  const side = new THREE.LatheGeometry(profile(0, 40), 40), sm = kit.mat('#DE9B97', { map: cellTex, roughness: 0.5 }); [[-3.6, -1.2, 0.86], [3.6, -1.3, 0.9], [-2, -3, 0.95], [2.1, -3.1, 0.82], [0.1, -3.4, 1]].forEach(([x, z, k]) => { const m = kit.add('villi', side, sm); m.position.set(x, Y * (1 - k), z); m.scale.setScalar(k); });
  // chất dinh dưỡng: từ lòng ruột → tế bào → mao mạch hoặc mạch bạch huyết
  const NP = 150, all = {}; for (const k in NUTRIENT) all[k] = kit.dots(null, NP / 3, k === 'fat' ? 0.095 : 0.068, NUTRIENT[k]); const chylo = kit.dots(null, 26, 0.12, '#FFE27A'), W = Array.from({ length: NP / 3 }, () => ({ y: Y + 0.8 + rnd() * 5, side: rnd() > 0.5 ? 1 : -1, t: rnd(), k: rnd(), z: rnd() })), pt = new THREE.Vector3();
  const PA = V([0.62, Y - 1.4, 0.12]);
  return {
    cam: { eye: [0.1, 0.16, 1], at: [0, 0.1, 0], r: 5.1, rx: 4.6 },
    update(st, dt) {
      if (dt) st.absorb = (st.absorb + dt * 0.07) % 1;
      for (const k in NUTRIENT) { const on = st.nut === 'all' || st.nut === k; W.forEach((w, i) => { if (!on || (st.nut === 'all' && i % 2)) { all[k].set(i, 0, 0, 0, 0); return; }
        const shift = { glucose: 0, amino: 0.33, fat: 0.66 }[k], t = (w.t + shift + st.absorb) % 1, y = w.y + shift * 0.5, r = rad(y), a = Math.PI / 2 - w.side * (phi0 - 0.03), ox = Math.cos(a), oz = Math.sin(a) + 0.06; let x, yy = y, z, sc = 1;
        if (t < 0.4) { const q = t / 0.4, d = mix(r + 1.5 + w.k, r - 0.15, q); x = ox * d; z = oz * d; yy += 0.25 * Math.sin(q * 7 + w.k * 6) * (1 - q); sc = Math.min(1, t * 12); }
        else if (t < 0.55) { const q = (t - 0.4) / 0.15, d = mix(r - 0.15, r - 0.5, q); x = ox * d; z = oz * d; }
        else if (k === 'fat') { all[k].set(i, 0, 0, 0, 0); return; }
        else { const q = (t - 0.55) / 0.45; if (q < 0.3) { const e = q / 0.3, d = r - 0.5; x = mix(ox * d, PA.x, e); z = mix(oz * d, 0.28, e); } else { x = PA.x; z = 0.28; yy = mix(y, Y - 1.4, (q - 0.3) / 0.7); sc = 1 - smooth(0.9, 1, q); } if (w.side < 0 && q < 0.3) z += 0.25 * Math.sin((q / 0.3) * Math.PI); }
        all[k].set(i, x, yy, z, sc); }); }
      const fat = st.nut === 'all' || st.nut === 'fat'; for (let i = 0; i < 26; i++) { const w = W[i], t = (w.t + 0.66 + st.absorb) % 1; if (!fat || t < 0.55) { chylo.set(i, 0, 0, 0, 0); continue; } const q = (t - 0.55) / 0.45, y = w.y + 0.33, r = rad(y) - 0.5, a = Math.PI / 2 - w.side * (phi0 - 0.03), e = smooth(0, 0.35, q); pt.set(mix(Math.cos(a) * r, (w.k - 0.5) * 0.2, e), q < 0.35 ? y : mix(y, Y - 1.4, (q - 0.35) / 0.65), mix(Math.sin(a) * r, 0.2, e)); chylo.set(i, pt.x, pt.y, pt.z, Math.min(1, q * 8) * (1 - smooth(0.92, 1, q))); }
    },
    anchors: { epithelium: [-1.12, 0.4, 0.95], microvilli: [1.5, 1.6, 0.4], goblet: [1.12, Y + 0.12 + 10 * 0.243, 0.95], capillary: net[7].getPointAt(0.2), lacteal: [0, -0.6, 0.15], arteriole: [-0.62, -1.9, 0.25], venule: [0.62, -2.2, 0.25], crypt: [2.15, Y, 0.8], villi: [-3.6, 2.2, -0.4] }
  };
}

const BADGE = { esophagus: 'pH ~7 · không enzyme', stomach: 'pH 1,5–3,5 · pepsin', duodenum: 'pH ~6 · enzyme tụy + mật', jejunum: 'pH 7–8 · enzyme diềm bàn chải', ileum: 'pH ~7,5 · hấp thu B₁₂, muối mật', colon: 'pH 5,5–7 · vi khuẩn', liver: 'tạo mật (không có enzyme)', pancreas: 'pH ~8 · amylase, lipase, trypsinogen', gallbladder: 'dự trữ, cô đặc mật' };
export default {
  id: 'gut', title: 'Ống tiêu hóa & Vi nhung mao 3D', en: 'GI Tract & Villus', source: ['tract'],
  defaults: { gcut: 10, organs: 'all', nut: 'all', absorb: 0 },
  views: [
    { id: 'tract', vi: 'Ống tiêu hóa', en: 'GI tract', build: buildTract, part: 'stomach', parts: ['esophagus', 'stomach', 'duodenum', 'jejunum', 'ileum', 'appendix', 'colon', 'rectum', 'liver', 'gallbladder', 'pancreas'], labels: (s) => (s.organs === 'deep' ? ['duodenum', 'pancreas', 'gallbladder'] : s.organs === 'tube' ? ['esophagus', 'stomach', 'duodenum', 'jejunum', 'ileum', 'appendix', 'colon', 'rectum'] : ['esophagus', 'stomach', 'liver', 'gallbladder', 'colon', 'jejunum', 'ileum', 'rectum']) },
    { id: 'villus', vi: 'Vi nhung mao', en: 'Intestinal villus', build: buildVillus, part: 'lacteal', play: ['▶ Cho hấp thu', '❚❚ Dừng'], parts: ['epithelium', 'microvilli', 'goblet', 'capillary', 'lacteal', 'arteriole', 'venule', 'crypt', 'villi'], labels: () => ['epithelium', 'microvilli', 'goblet', 'capillary', 'lacteal', 'arteriole', 'venule', 'crypt'] }
  ],
  controls: [
    { view: 'tract', type: 'seg', id: 'organs', vi: 'Hiển thị', recam: true, options: [['all', 'Tất cả', 'All organs'], ['tube', 'Chỉ ống', 'Tube only'], ['deep', 'Tá tràng & tụy', 'Duodenum & pancreas']] },
    { view: 'tract', type: 'range', id: 'gcut', vi: 'Độ sâu cắt', min: -3, max: 10, step: 0.1, flip: true, fmt: (v) => (v >= 9.5 ? 'Chưa cắt' : 'Đang cắt') },
    { view: 'villus', type: 'seg', id: 'nut', vi: 'Chất dinh dưỡng', options: [['all', 'Tất cả', 'All'], ['glucose', 'Glucose', 'Glucose'], ['amino', 'Amino acid', 'Amino acids'], ['fat', 'Chất béo', 'Lipids']] }
  ],
  legend: { villus: [[NUTRIENT.glucose, 'Glucose'], [NUTRIENT.amino, 'Amino acid'], [NUTRIENT.fat, 'Acid béo, monoglyceride'], ['#FFE27A', 'Chylomicron']] },
  badges: Object.fromEntries(Object.entries(BADGE).map(([k, v]) => [k, () => v])),
  status(view, s) {
    if (view === 'tract') return { vi: 'pH và enzyme theo từng đoạn', en: 'Regional pH & enzymes', rows: [['Miệng', 'pH ~6,8 · amylase'], ['Dạ dày', 'pH 1,5–3,5 · pepsin'], ['Tá tràng', 'pH ~6 · enzyme tụy'], ['Hồi tràng', 'pH ~7,5']], text: 'Mỗi enzyme chỉ chạy tốt ở pH của nơi nó làm việc. Pepsin cần môi trường acid; enzyme tụy cần HCO₃⁻ trung hòa acid ở tá tràng.', trap: 'Mật KHÔNG chứa enzyme. Muối mật NHŨ TƯƠNG HÓA chất béo để lipase tụy có nhiều bề mặt hơn.' };
    return { all: { vi: 'Hai đường hấp thu', en: 'Two absorption routes', rows: [['Glucose, amino acid', 'Mao mạch → gan'], ['Chất béo', 'Mạch bạch huyết']], text: 'Chất tan trong nước vào mao mạch, theo tĩnh mạch cửa về gan. Chất béo được gói thành chylomicron, đi vào mạch bạch huyết trung tâm rồi đổ vào máu gần tim.', trap: 'Chất béo chuỗi dài KHÔNG về gan trước: chúng đi đường BẠCH HUYẾT.' }, glucose: { vi: 'Hấp thu glucose', en: 'Glucose absorption', rows: [['Vào tế bào', 'SGLT1, cùng Na⁺'], ['Ra máu', 'GLUT2'], ['Đường đi', 'Mao mạch → tĩnh mạch cửa']], text: 'Glucose vào tế bào ruột cùng Na⁺, nhờ gradient Na⁺ do bơm Na⁺/K⁺ tạo ra. Ra khỏi tế bào bằng khuếch tán có hỗ trợ.', trap: 'SGLT1 là vận chuyển chủ động THỨ CẤP. Insulin không điều khiển bước này. Fructose vào qua GLUT5.' }, amino: { vi: 'Hấp thu amino acid', en: 'Amino acid absorption', rows: [['Vào tế bào', 'Đồng vận chuyển Na⁺'], ['Di-, tripeptide', 'Đồng vận chuyển H⁺'], ['Đường đi', 'Mao mạch → tĩnh mạch cửa']], text: 'Protein phải được cắt thành amino acid hoặc peptide rất ngắn mới vào được tế bào ruột. Phần lớn ra máu dưới dạng amino acid.', trap: 'Trypsinogen được ENTEROKINASE của tá tràng hoạt hóa thành trypsin, rồi trypsin hoạt hóa các enzyme còn lại.' }, fat: { vi: 'Hấp thu chất béo', en: 'Lipid absorption', rows: [['Vào tế bào', 'Khuếch tán từ micelle'], ['Trong tế bào', 'Ghép lại triglyceride'], ['Rời đi', 'Chylomicron → bạch huyết']], text: 'Acid béo và monoglyceride khuếch tán qua màng, được ghép lại thành triglyceride, bọc protein thành chylomicron rồi xuất bào vào mạch bạch huyết.', trap: 'MICELLE ở lòng ruột (muối mật); CHYLOMICRON được tạo trong tế bào ruột. Vitamin A, D, E, K đi cùng chất béo.' } }[s.nut];
  },
  parts: {
    esophagus: P('Oesophagus', 'Thực quản', 'Ống cơ đẩy thức ăn xuống dạ dày bằng nhu động. Biểu mô lát tầng chống mài mòn.', '~25 cm · pH ~7', 'Không có tiêu hóa hóa học hay hấp thu ở đây. 1/3 trên là cơ vân, 1/3 dưới là cơ trơn.'),
    stomach: P('Stomach', 'Dạ dày', 'Nhào trộn thức ăn với acid và pepsin, biến tính protein, tạo dưỡng trấp.', 'pH 1,5–3,5 · 1–1,5 L', 'Tế bào VIỀN tiết HCl và yếu tố nội tại; tế bào CHÍNH tiết pepsinogen; tế bào G tiết gastrin.'),
    duodenum: P('Duodenum', 'Tá tràng', 'Đoạn đầu ruột non, nhận mật và dịch tụy. Phần lớn tiêu hóa hóa học diễn ra ở đây.', '~25 cm · pH ~6', 'CCK gọi mật và enzyme tụy; SECRETIN gọi HCO₃⁻ từ tụy.'),
    jejunum: P('Jejunum', 'Hỗng tràng', 'Đoạn giữa ruột non, hấp thu phần lớn chất dinh dưỡng nhờ nếp vòng và vi nhung mao dày.', '~2,5 m · pH 7–8', 'Ruột non là nơi hấp thu CHÍNH, kể cả phần lớn nước.'),
    ileum: P('Ileum', 'Hồi tràng', 'Đoạn cuối ruột non, hấp thu vitamin B₁₂ và muối mật. Có mảng Peyer (mô bạch huyết).', '~3,5 m · pH ~7,5', 'B₁₂ cần YẾU TỐ NỘI TẠI từ dạ dày nhưng được hấp thu ở HỒI TRÀNG cuối.'),
    appendix: P('Appendix', 'Ruột thừa', 'Túi nhỏ từ manh tràng, chứa mô bạch huyết.', 'Hố chậu phải', 'Bên phải của người bệnh là bên TRÁI màn hình.'),
    colon: P('Colon', 'Đại tràng', 'Hấp thu nước và ion còn lại, tạo phân. Vi khuẩn lên men chất xơ, tạo vitamin K.', '~1,5 m · pH 5,5–7', 'Ruột già KHÔNG có vi nhung mao và không tiết enzyme tiêu hóa.'),
    rectum: P('Rectum', 'Trực tràng', 'Chứa phân trước khi đại tiện.', '~12–15 cm', 'Cơ thắt trong là cơ TRƠN (tự động), cơ thắt ngoài là cơ VÂN (theo ý muốn).'),
    liver: P('Liver', 'Gan', 'Tạo mật, dự trữ glycogen, tổng hợp albumin và urea, khử độc.', '~1,5 kg · tạo 0,6–1 L mật/ngày', 'Gan nhận máu từ HAI nguồn: động mạch gan (giàu O₂) và tĩnh mạch cửa (giàu dinh dưỡng).'),
    gallbladder: P('Gallbladder', 'Túi mật', 'Dự trữ và cô đặc mật, co bóp khi có CCK.', '~50 mL', 'Mật do GAN tạo ra, túi mật chỉ DỰ TRỮ.'),
    pancreas: P('Pancreas', 'Tụy', 'Ngoại tiết: amylase, lipase, protease và HCO₃⁻. Nội tiết: insulin (tế bào β), glucagon (tế bào α).', 'Dịch tụy pH ~8', 'Protease tụy được tiết dạng BẤT HOẠT (trypsinogen) để không tự tiêu hóa tụy.'),
    epithelium: P('Enterocytes', 'Tế bào ruột', 'Một lớp tế bào trụ đơn hấp thu chất dinh dưỡng. Nối kín giữa các tế bào buộc chất phải đi xuyên qua tế bào.', 'Thay mới mỗi 3–5 ngày', 'Chỉ dày MỘT lớp tế bào để quãng đường khuếch tán ngắn.'),
    microvilli: P('Microvilli (brush border)', 'Vi mao (diềm bàn chải)', 'Nếp màng của từng tế bào, mang enzyme maltase, sucrase, lactase, peptidase.', 'Tăng diện tích ~20 lần', 'VILLI là nếp của niêm mạc (nhiều tế bào); MICROVILLI là nếp màng của một tế bào.'),
    goblet: P('Goblet cell', 'Tế bào đài', 'Tiết chất nhầy bôi trơn và bảo vệ biểu mô.', 'Nhiều dần về phía ruột già', 'Tiết chất nhầy, KHÔNG tiết enzyme.'),
    capillary: P('Capillary network', 'Mạng mao mạch', 'Nhận glucose, amino acid, ion và vitamin tan trong nước.', '→ tĩnh mạch cửa → gan', 'Máu từ ruột qua GAN trước rồi mới về tim.'),
    lacteal: P('Lacteal', 'Mạch bạch huyết trung tâm', 'Mao mạch bạch huyết kín đầu ở giữa vi nhung mao, nhận chylomicron.', '→ ống ngực → tĩnh mạch dưới đòn trái', 'Chylomicron quá to để lọt vào mao mạch máu nên phải đi bạch huyết.'),
    arteriole: P('Arteriole', 'Tiểu động mạch', 'Đưa máu giàu O₂ lên vi nhung mao.', 'Từ động mạch mạc treo', 'Máu tới ruột giàu O₂, máu rời ruột giàu DINH DƯỠNG.'),
    venule: P('Venule', 'Tiểu tĩnh mạch', 'Gom máu giàu dinh dưỡng đưa về tĩnh mạch cửa.', 'Đổ vào hệ cửa', 'Tĩnh mạch cửa nối HAI lưới mao mạch: ruột và gan.'),
    crypt: P('Crypts of Lieberkühn', 'Hốc ruột', 'Khe giữa các vi nhung mao, chứa tế bào gốc tạo biểu mô mới và tế bào Paneth tiết lysozyme.', 'Tiết dịch ruột', 'Hóa trị và xạ trị hại tế bào chia nhanh ở đây, nên hay gây tiêu chảy.'),
    villi: P('Neighbouring villi', 'Các vi nhung mao bên cạnh', 'Hàng triệu nếp hình ngón tay làm tăng diện tích hấp thu.', 'Cao ~0,5–1 mm', 'Bệnh celiac làm TEO vi nhung mao, gây kém hấp thu.')
  },
  note: 'Các tạng là hình BodyParts3D, đã giảm lưới và tô màu lại. Nguồn chỉ có mặt ngoài, nên bề dày thành và mặt trong của các tạng rỗng được dựng thêm khi cắt mở. Miệng, hầu và tuyến nước bọt không có trong mô hình này. Vi nhung mao là hình dựng, không đúng tỉ lệ. pH là khoảng điển hình.'
};
