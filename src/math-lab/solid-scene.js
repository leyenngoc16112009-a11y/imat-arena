// Cảnh 3D hình khối: chỉ đọc hình học từ lib/solids.js qua model(state). Tải trễ cùng three.js.
import { THREE, V } from '../bio3d/engine.js';
import { chemKit } from '../chem3d/kit.js';
import { model, LINE_COLORS } from './solid-model.js';

const tris = (faces) => faces.flatMap((f) => f.slice(1, -1).flatMap((_, i) => [f[0], f[i + 1], f[i + 2]])).flat();
const geo = (flatPoints) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(flatPoints, 3)); g.computeVertexNormals(); return g; };
const swap = (mesh, g) => { mesh.geometry.dispose(); mesh.geometry = g; };

// Mở lưới càng nhiều thì máy quay càng nhìn thẳng vào mặt phẳng lưới (lưới nón nghiêng một góc bằng nửa góc ở đỉnh, tan = r/h)
const netEye = (s) => { const t = s.unfold / 100; return [0.05 * (1 - t), 0.12 * (1 - t) + (s.id === 'cone' ? (s.p.r / s.p.h) * t : 0), 1]; };

export function build(kit, s, { dark }) {
  const ink = dark ? '#E8ECF2' : '#1B2430', text = chemKit(kit, dark).text;
  const face = (color, opacity) => kit.mat(color, { transparent: opacity < 1, opacity, depthWrite: opacity > 0.9, roughness: 0.5 });
  const mk = (material, order = 0) => { const m = kit.add(null, new THREE.BufferGeometry(), material); m.renderOrder = order; m.frustumCulled = false; return m; };
  const lines = (color) => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; kit.root.add(l); return l; };
  const body = mk(face('#4C8FBF', 0.26), 2), inner = mk(face('#E0A93B', 1)), ghost = mk(face('#8B7FD0', 0.2), 3), cut = mk(face('#F6D33C', 0.72), 4);
  const edges = lines(ink), innerEdges = lines(dark ? '#FFF1C2' : '#6B4A00'), ghostEdges = lines('#8B7FD0'), cutEdge = lines('#B7791F');
  // Mỗi loại đường phụ: một đường đứt + một nhãn, tạo sẵn rồi chỉ cập nhật
  const aux = Object.fromEntries(Object.entries(LINE_COLORS).map(([k, color]) => {
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color, dashSize: 0.3, gapSize: 0.18, depthTest: false }));
    line.renderOrder = 5; line.frustumCulled = false; kit.root.add(line);
    return [k, { line, tag: text(k, 0.7, { color, pill: color, top: true }) }];
  }));
  const kTag = text('× k', 0.8, { color: '#8B7FD0', pill: '#8B7FD0', top: true });
  const segs = (list) => new THREE.BufferGeometry().setFromPoints(list.flat().map(V));
  return {
    cam: (s) => { const m = model(s); return { eye: s.unfold ? netEye(s) : [0.55, 0.42, 1], at: m.center, r: m.radius, rx: m.radius }; },
    anchors: {},
    update(s) {
      const m = model(s), size = m.radius / 7;
      swap(body, geo(tris(m.mesh.faces))); swap(edges, segs(m.mesh.edges));
      inner.visible = innerEdges.visible = !!m.inner; if (m.inner) { swap(inner, geo(tris(m.inner.faces))); swap(innerEdges, segs(m.inner.edges)); }
      ghost.visible = ghostEdges.visible = kTag.visible = !!m.ghost; if (m.ghost) { swap(ghost, geo(tris(m.ghost.faces))); swap(ghostEdges, segs(m.ghost.edges)); kTag.position.set(...m.ghost.tag); kTag.scale.setScalar(size).multiply(V([kTag.material.map.image.width / 112, 1, 1])); }
      cut.visible = cutEdge.visible = !!m.cut; if (m.cut) { swap(cut, geo(tris([m.cut.pts]))); swap(cutEdge, segs(m.cut.pts.map((p, i) => [p, m.cut.pts[(i + 1) % m.cut.pts.length]]))); }
      for (const [k, { line, tag }] of Object.entries(aux)) {
        const seg = m.lines.find((l) => l.k === k); line.visible = tag.visible = !!seg; if (!seg) continue;
        swap(line, segs([[seg.a, seg.b]])); line.computeLineDistances(); line.material.scale = 1 / size;
        tag.position.copy(V(seg.a).lerp(V(seg.b), k === 'd' ? 0.68 : 0.5)); tag.scale.set((size * tag.material.map.image.width) / 112, size, 1);
      }
    }
  };
}
