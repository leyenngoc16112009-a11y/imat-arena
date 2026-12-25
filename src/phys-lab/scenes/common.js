// Đồ dựng cảnh dùng chung: chữ, mũi tên vectơ, đường nét, mặt sàn và kéo–thả trong không gian.
import { THREE, V } from '../../bio3d/engine.js';
import { chemKit } from '../../chem3d/kit.js';

export { THREE, V };
export function tools(kit, dark) {
  const c = chemKit(kit, dark), ink = dark ? '#E8ECF2' : '#1B2430';
  return {
    ink,
    label: (str, h, color, parent) => c.text(str, h, { color: color || ink, pill: color || ink, top: true, parent }),
    // vectơ: set(gốc, hướng×độ dài)
    vector(color, r = 0.07, name, parent) {
      const a = c.arrow(null, r, color, parent); a.bar.visible = false;
      const tag = name ? c.text(name, 0.62, { color, pill: color, top: true, parent: parent || kit.root }) : null;
      return {
        set(from, d) {
          const p = V(from), q = p.clone().add(V(d)); a.point(p, q);
          if (tag) { tag.visible = a.g.visible; tag.position.copy(q).add(V(d).normalize().multiplyScalar(0.45)); }
        }
      };
    },
    line(points, color, { dashed = false, parent = kit.root, opacity = 1 } = {}) {
      const g = new THREE.BufferGeometry().setFromPoints(points.map(V)), m = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.35, gapSize: 0.25 }) : new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
      const line = new THREE.Line(g, m); if (dashed) line.computeLineDistances(); line.frustumCulled = false; parent.add(line);
      return line;
    },
    grid(size, step, y) { const g = new THREE.GridHelper(size, Math.round(size / step), dark ? '#46505F' : '#A9B4C2', dark ? '#2C333F' : '#D3DAE3'); g.position.y = y; kit.root.add(g); return g; },
    glass: (opacity = 0.14, color = '#9ED3F5') => kit.mat(color, { transparent: true, opacity, depthWrite: false, roughness: 0.08 })
  };
}
// Kéo một vật dọc trục thẳng đứng: chiếu chuyển động con trỏ lên hướng của trục trên màn hình.
// Nhìn thẳng từ trên xuống thì trục gần như thu về một điểm, nên có ngưỡng dưới để vật không nhảy.
export function dragger(object, onDrag) {
  const ray = new THREE.Raycaster(), ndcV = new THREE.Vector2(), from = new THREE.Vector3(), up = new THREE.Vector3();
  let px = 0, py = 0, ax = 0, ay = 1, aspect = 1;
  return {
    hit(ndc, camera) {
      camera.updateMatrixWorld(); ray.setFromCamera(ndcV.set(ndc.x, ndc.y), camera);
      if (!ray.intersectObject(object, true).some((x) => x.object.isMesh)) return false;
      from.copy(object.position); aspect = camera.aspect;
      const base = from.clone().project(camera); up.copy(from).y += 1; up.project(camera);
      ax = (up.x - base.x) * aspect; ay = up.y - base.y; px = ndc.x; py = ndc.y; return true;
    },
    move(ndc, camera, s) {
      const d = ((ndc.x - px) * aspect * ax + (ndc.y - py) * ay) / Math.max(ax * ax + ay * ay, 0.0036);
      onDrag(up.copy(from).setY(from.y + d), s);
    }
  };
}
