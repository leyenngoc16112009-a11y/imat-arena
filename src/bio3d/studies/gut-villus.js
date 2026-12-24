// Bio 4.3 · 3D — Cảnh vi nhung mao (dựng minh họa): mao mạch máu và mạch bạch huyết; teo vi nhung mao.
import { THREE, V, clamp, smooth, mix, seeded, curve, tubeGeometry } from '../engine.js';
import { MACRO, NUTRIENT } from '../data/gut.js';
// ---- Vi nhung mao
export async function buildVillus(kit, s, { onProgress }) {
  onProgress && onProgress(1); const rnd = seeded(33), H = 7.4, R = 1.55, Y = -3.4, TAU = Math.PI * 2;
  const rad = (y) => { const t = clamp((y - Y) / H); return R * (0.86 + 0.14 * Math.sin(t * 5)) * Math.sqrt(Math.max(0, 1 - clamp((t - 0.72) / 0.28) ** 2.4)); }; // bán kính mặt ngoài theo độ cao
  const cellTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#EFA9A4'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j % 2) * 32, y = j * 64; g.strokeStyle = 'rgba(150,60,70,.55)'; g.lineWidth = 3; g.strokeRect(x, y, 64, 64); if (i === 7) g.strokeRect(x - 512, y, 64, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); return t; })();
  const profile = (off, a = 60) => Array.from({ length: a + 1 }, (_, i) => { const y = Y + H * Math.sin((i / a) * Math.PI / 2), r = Math.max(0.001, rad(y) - off); return new THREE.Vector2(r, i === a ? y - off : Math.min(y, Y + H - off)); });
  const tall = new THREE.Group(), around = new THREE.Group(); kit.root.add(tall, around);
  // thành mở một góc phía trước để thấy bên trong
  const OPEN = 1.9, phi0 = OPEN / 2, wedge = (off) => new THREE.LatheGeometry(profile(off), 72, phi0, TAU - OPEN);
  kit.add('epithelium', wedge(0), kit.mat('#FFFFFF', { map: cellTex, roughness: 0.45, clearcoat: 0.35 }), tall); kit.add('epithelium', wedge(0.34), kit.mat('#D98A8C', { roughness: 0.6 }), tall);
  // hai mép cắt: các tế bào trụ có nhân ở đáy
  for (const phi of [phi0, -phi0]) for (let i = 0; i < 27; i++) { const y = Y + 0.12 + i * 0.243, r = rad(y); if (r < 0.7) continue; const goblet = i % 7 === 3, m = kit.add(goblet ? 'goblet' : 'epithelium', new THREE.BoxGeometry(0.36, 0.225, 0.12), kit.mat(goblet ? '#9FD2EA' : i % 2 ? '#F2B3AD' : '#ECA39E', { roughness: 0.5 }), tall); const a = Math.PI / 2 - phi; m.position.set(Math.cos(a) * (r - 0.17), y, Math.sin(a) * (r - 0.17)); m.rotation.y = -a; const n = kit.add(goblet ? 'goblet' : 'epithelium', new THREE.SphereGeometry(0.065, 12, 9), kit.mat('#7C4A8C'), tall); n.position.set(Math.cos(a) * (r - 0.27), y, Math.sin(a) * (r - 0.27) + 0.07); }
  // diềm bàn chải
  const N = 2600, mv = kit.instanced('microvilli', new THREE.CylinderGeometry(0.014, 0.014, 0.13, 5).translate(0, 0.065, 0), kit.mat('#C9555F'), N, tall);
  { const O = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); for (let i = 0; i < N; i++) { const y = Y + 0.05 + Math.pow(rnd(), 0.9) * (H - 0.1), a = phi0 + rnd() * (TAU - OPEN), r = rad(y), dr = (rad(y + 0.02) - rad(y - 0.02)) / 0.04; d.set(Math.sin(a), clamp(-dr, -1, 8), Math.cos(a)).normalize(); O.position.set(Math.sin(a) * r, y, Math.cos(a) * r); O.quaternion.setFromUnitVectors(up, d); O.updateMatrix(); mv.setMatrixAt(i, O.matrix); } }
  // mạch bạch huyết trung tâm (lacteal): ống kín đầu
  kit.tube('lacteal', [[0, Y - 1.5, -0.15], [0, Y + 1, -0.15], [0.04, Y + 3.4, -0.15], [0, Y + 5.75, -0.15]], (u) => (u > 0.93 ? 0.3 * Math.sqrt(Math.max(0.001, 1 - ((u - 0.93) / 0.07) ** 2)) : 0.3), kit.mat('#EFE6A8', { roughness: 0.35, clearcoat: 0.5 }), { seg: 90, sides: 26, parent: tall });
  // động mạch lên, lưới mao mạch, tĩnh mạch xuống
  const art = '#D8433D', vei = '#4B6DB5'; kit.tube('arteriole', [[-0.62, Y - 1.5, 0.1], [-0.62, Y + 2, 0.15], [-0.55, Y + 5.6, 0.1], [-0.2, Y + 6.5, 0.05]], 0.1, kit.mat(art), { seg: 70, sides: 12, parent: tall }); kit.tube('venule', [[0.62, Y - 1.5, 0.1], [0.62, Y + 2, 0.15], [0.55, Y + 5.6, 0.1], [0.2, Y + 6.5, 0.05]], 0.13, kit.mat(vei), { seg: 70, sides: 12, parent: tall });
  const net = []; for (let k = 0; k < 11; k++) { const y0 = Y + 0.5 + k * 0.55, pts = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * 1.02 + (i / 16) * Math.PI * 0.98 * 1.0, y = y0 + 0.22 * Math.sin(i * 0.9 + k), r = Math.max(0.35, rad(y) - 0.48); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }); const c = curve([[-0.62, y0, 0.12], ...pts, [0.62, y0, 0.12]]); net.push(c); const g = tubeGeometry(c, 0.052, 90, 8), col = new Float32Array(g.attributes.position.count * 3), A = new THREE.Color(art), B = new THREE.Color(vei), q = new THREE.Color(); for (let i = 0; i <= 90; i++) for (let j = 0; j <= 8; j++) q.copy(A).lerp(B, smooth(0.15, 0.85, i / 90)).toArray(col, (i * 9 + j) * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); kit.add('capillary', g, kit.mat('#FFFFFF', { vertexColors: true }), tall); }
  for (let k = 0; k < 7; k++) { const a = Math.PI * (1.12 + 0.76 * (k / 6)); kit.tube('capillary', Array.from({ length: 14 }, (_, i) => { const y = Y + 0.4 + i * 0.44, r = Math.max(0.32, rad(y) - 0.5), b = a + 0.06 * Math.sin(i * 1.3 + k); return [Math.cos(b) * r, y, Math.sin(b) * r]; }), 0.04, kit.mat('#9A4A72'), { seg: 60, sides: 7, parent: tall }); }
  // nền: lớp đáy, hốc ruột và các vi nhung mao bên cạnh
  const base = kit.add('crypt', new THREE.CylinderGeometry(5.4, 5.4, 1.5, 80, 1), kit.mat('#C97F80', { roughness: 0.6 })); base.position.set(0, Y - 0.78, -0.9); base.scale.z = 0.62;
  const crypts = [];
  for (const [x, z] of [[-2.15, 0.7], [2.15, 0.7], [-1.2, 1.7], [1.2, 1.7]]) { const m = kit.add('crypt', new THREE.CylinderGeometry(0.34, 0.24, 0.12, 30), kit.mat('#5E2433')); m.position.set(x, Y - 0.01, z); const t = kit.add('crypt', new THREE.TorusGeometry(0.36, 0.1, 12, 36), kit.mat('#E9A6A2')); t.rotation.x = Math.PI / 2; t.position.set(x, Y, z); crypts.push(m, t); }
  const side = new THREE.LatheGeometry(profile(0, 40), 40), sm = kit.mat('#DE9B97', { map: cellTex, roughness: 0.5 }); [[-3.6, -1.2, 0.86], [3.6, -1.3, 0.9], [-2, -3, 0.95], [2.1, -3.1, 0.82], [0.1, -3.4, 1]].forEach(([x, z, k]) => { const m = kit.add('villi', side, sm, around); m.position.set(x, Y * (1 - k), z); m.scale.setScalar(k); });
  // chất dinh dưỡng: từ lòng ruột → tế bào → mao mạch hoặc mạch bạch huyết
  const NP = 150, all = {}; for (const k in NUTRIENT) all[k] = kit.dots(null, NP / 3, k === 'fat' ? 0.095 : 0.068, NUTRIENT[k]); const chylo = kit.dots(null, 26, 0.12, '#FFE27A'), W = Array.from({ length: NP / 3 }, () => ({ y: Y + 0.8 + rnd() * 5, side: rnd() > 0.5 ? 1 : -1, t: rnd(), k: rnd(), z: rnd() })), pt = new THREE.Vector3();
  const PA = V([0.62, Y - 1.4, 0.12]);
  return {
    cam: { eye: [0.1, 0.16, 1], at: [0, 0.1, 0], r: 5.1, rx: 4.6 },
    update(st, dt) {
      if (dt) st.absorb = (st.absorb + dt * 0.07) % 1;
      const celiac = st.patho === 'celiac', bile = st.patho === 'bile', H1 = celiac ? 0.38 : 1, up = (y) => (y > Y ? Y + (y - Y) * H1 : y), nut = st.macro === 'all' ? 'all' : MACRO[st.macro].nut;
      for (const g of [tall, around]) { g.scale.y = H1; g.position.y = Y * (1 - H1); }
      mv.count = celiac ? Math.round(N * 0.12) : N; crypts.forEach((m) => m.scale.setScalar(celiac ? 1.35 : 1));
      for (const k in NUTRIENT) { const on = nut === 'all' || nut === k; W.forEach((w, i) => { if (!on || (nut === 'all' && i % 2)) { all[k].set(i, 0, 0, 0, 0); return; }
        const shift = { glucose: 0, amino: 0.33, fat: 0.66 }[k], t = (w.t + shift + st.absorb) % 1, y = w.y + shift * 0.5, r = rad(y), a = Math.PI / 2 - w.side * (phi0 - 0.03), ox = Math.cos(a), oz = Math.sin(a) + 0.06; let x, yy = y, z, sc = 1;
        const lost = (celiac && w.k > 0.35) || (bile && k === 'fat' && w.k > 0.4); // không hấp thu được: trôi qua trong lòng ruột
        if (lost) { const d = r + 0.9 + w.z; all[k].set(i, ox * d, mix(Y + 7, Y, t), oz * d, (bile && k === 'fat' ? 2.6 : 1) * Math.min(1, t * 8, (1 - t) * 8)); return; }
        if (t < 0.4) { const q = t / 0.4, d = mix(r + 1.5 + w.k, r - 0.15, q); x = ox * d; z = oz * d; yy += 0.25 * Math.sin(q * 7 + w.k * 6) * (1 - q); sc = Math.min(1, t * 12); }
        else if (t < 0.55) { const q = (t - 0.4) / 0.15, d = mix(r - 0.15, r - 0.5, q); x = ox * d; z = oz * d; }
        else if (k === 'fat') { all[k].set(i, 0, 0, 0, 0); return; }
        else { const q = (t - 0.55) / 0.45; if (q < 0.3) { const e = q / 0.3, d = r - 0.5; x = mix(ox * d, PA.x, e); z = mix(oz * d, 0.28, e); } else { x = PA.x; z = 0.28; yy = mix(y, Y - 1.4, (q - 0.3) / 0.7); sc = 1 - smooth(0.9, 1, q); } if (w.side < 0 && q < 0.3) z += 0.25 * Math.sin((q / 0.3) * Math.PI); }
        all[k].set(i, x, up(yy), z, sc); }); }
      const fat = nut === 'all' || nut === 'fat', many = celiac || bile ? 9 : 26; for (let i = 0; i < 26; i++) { const w = W[i], t = (w.t + 0.66 + st.absorb) % 1; if (!fat || i >= many || t < 0.55) { chylo.set(i, 0, 0, 0, 0); continue; } const q = (t - 0.55) / 0.45, y = w.y + 0.33, r = rad(y) - 0.5, a = Math.PI / 2 - w.side * (phi0 - 0.03), e = smooth(0, 0.35, q); pt.set(mix(Math.cos(a) * r, (w.k - 0.5) * 0.2, e), q < 0.35 ? y : mix(y, Y - 1.4, (q - 0.35) / 0.65), mix(Math.sin(a) * r, 0.2, e)); chylo.set(i, pt.x, up(pt.y), pt.z, Math.min(1, q * 8) * (1 - smooth(0.92, 1, q))); }
    },
    anchors: Object.fromEntries(Object.entries({ epithelium: [-1.12, 0.4, 0.95], microvilli: [1.5, 1.6, 0.4], goblet: [1.12, Y + 0.12 + 10 * 0.243, 0.95], capillary: net[7].getPointAt(0.2).toArray(), lacteal: [0, -0.6, 0.15], arteriole: [-0.62, -1.9, 0.25], venule: [0.62, -2.2, 0.25], crypt: [2.15, Y, 0.8], villi: [-3.6, 2.2, -0.4] }).map(([id, p]) => [id, (st) => (st.patho === 'celiac' && p[1] > Y ? [p[0], Y + (p[1] - Y) * 0.38, p[2]] : p)]))
  };
}
