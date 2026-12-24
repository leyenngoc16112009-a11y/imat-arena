// Đồ nghề hóa học dùng chung cho ba cảnh Hóa 3D: nguyên tử, liên kết, thùy obitan, mũi tên lưỡng cực, chữ trong cảnh.
import { THREE, V } from '../bio3d/engine.js';

export const EL = { // màu quy ước CPK, bán kính vẽ (Å)
  H: ['#F4F1EA', 0.26, '#1B2430'], C: ['#4A5260', 0.36, '#FFFFFF'], N: ['#3E6FD0', 0.35, '#FFFFFF'], O: ['#D64541', 0.34, '#FFFFFF'],
  F: ['#8FD6A0', 0.33, '#12351F'], Cl: ['#3C9A4E', 0.42, '#FFFFFF'], Br: ['#8F3B26', 0.45, '#FFFFFF'], B: ['#E8A78F', 0.36, '#3A1B10'],
  Be: ['#B7D66B', 0.34, '#20300A'], P: ['#E8862E', 0.4, '#2A1500'], S: ['#E6C229', 0.42, '#2E2500']
};
export const HUE = { lone: '#B25BD0', bond: '#4B6FD6', net: '#D9480F', pi: '#E8A33D', pi2: '#2FA79B', hyb: '#7C8FB0', angle: '#2F8F63' };
export const P = (en, vi, role, metrics, trap, roleEn, trapEn) => ({ en, vi, role, metrics, trap, roleEn, trapEn });
export const vn = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const UP = new THREE.Vector3(0, 1, 0);

export function chemKit(kit, dark) {
  const mats = new Map();
  const c = {
    // Chữ luôn quay về người xem. lift: nhích về phía máy quay để nằm trên mặt cầu, vẫn bị vật phía trước che
    text(str, h, { color = '#FFFFFF', pill = '', lift = 0, top = false, parent = kit.root } = {}) {
      const key = [str, color, pill, lift, top].join('|'); let e = mats.get(key);
      if (!e) {
        const cv = document.createElement('canvas'), g = cv.getContext('2d'), font = "800 72px 'Be Vietnam Pro', system-ui, sans-serif"; g.font = font; const w = Math.ceil(g.measureText(str).width) + (pill ? 56 : 16); cv.width = w; cv.height = 112; g.font = font;
        if (pill) { g.fillStyle = dark ? '#1D222A' : '#FFFFFF'; g.strokeStyle = pill; g.lineWidth = 6; g.beginPath(); g.roundRect(4, 4, w - 8, 104, 30); g.fill(); g.stroke(); }
        g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w / 2, 60);
        const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: !top, toneMapped: false, alphaTest: 0.02 }), uLift = { value: lift };
        m.onBeforeCompile = (s) => { s.uniforms.uLift = uLift; s.vertexShader = 'uniform float uLift;\n' + s.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'mvPosition.xyz -= normalize(mvPosition.xyz) * uLift;\n\tgl_Position = projectionMatrix * mvPosition;'); };
        e = { m, k: w / 112 }; mats.set(key, e);
      }
      const s = new THREE.Sprite(e.m); s.scale.set(h * e.k, h, 1); s.renderOrder = 6; parent.add(s); return s;
    },
    atom(part, el, at, { r = EL[el][1], parent = kit.root, mat, letter = true } = {}) {
      const m = kit.add(part, new THREE.SphereGeometry(r, 36, 24), mat || kit.mat(dark && el === 'C' ? '#6B7585' : EL[el][0], { roughness: 0.38, clearcoat: 0.35, side: THREE.FrontSide }), parent); m.position.copy(V(at));
      if (letter) m.userData.letter = c.text(el, r * 1.25, { color: EL[el][2], lift: r * 1.22, parent: m }); return m;
    },
    rod(part, a, b, r, mat, parent = kit.root) { a = V(a); b = V(b); const m = kit.add(part, new THREE.CylinderGeometry(r, r, a.distanceTo(b), 18), mat, parent); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); return m; },
    // Thùy obitan hình giọt nước, gốc ở tâm nguyên tử
    lobe(part, dir, len, wide, mat, parent = kit.root) {
      const pts = Array.from({ length: 25 }, (_, i) => { const u = i / 24; return new THREE.Vector2(wide * 2 * u * Math.sqrt(1 - u * u), u * len); });
      const m = kit.add(part, new THREE.LatheGeometry(pts, 30), mat, parent); m.quaternion.setFromUnitVectors(UP, V(dir).normalize()); return m;
    },
    cloud: (color, opacity = 0.5) => kit.mat(color, { transparent: true, opacity, depthWrite: false, side: THREE.FrontSide, roughness: 0.6 }),
    // Mũi tên lưỡng cực: gạch chéo ở đầu δ+, mũi nhọn ở đầu δ−. Dựng dài 1 đơn vị rồi đặt bằng point()
    arrow(part, r, color, parent = kit.root) {
      const g = new THREE.Group(), mat = kit.mat(color, { roughness: 0.5 }); parent.add(g); const shaft = kit.add(part, new THREE.CylinderGeometry(r, r, 1, 14).translate(0, 0.5, 0), mat, g), head = kit.add(part, new THREE.ConeGeometry(r * 2.9, r * 7, 20).translate(0, -r * 3.5, 0), mat, g), bar = kit.add(part, new THREE.CylinderGeometry(r, r, r * 7, 12).rotateZ(Math.PI / 2).translate(0, r * 4, 0), mat, g);
      return { g, bar, point(a, b) { a = V(a); const d = V(b).sub(a), l = d.length(); g.visible = l > r * 9; if (!g.visible) return; g.position.copy(a); g.quaternion.setFromUnitVectors(UP, d.normalize()); shaft.scale.y = l - r * 6.5; head.position.y = l; } };
    }
  };
  return c;
}
