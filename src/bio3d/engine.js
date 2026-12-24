// Động cơ 3D dùng chung cho các mô hình Sinh học (phổi, thận, thần kinh, cơ, tiêu hóa).
// Mỗi lần mở tab tạo một renderer mới; dispose() trả lại toàn bộ bộ nhớ GPU cho iPad.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeScene } from './dispose.js';

export { THREE };
export const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2]));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map(V), closed);

const DIM = new THREE.Color('#000000'), LIT = new THREE.Color('#FFD84D');

// Bộ đồ nghề dựng hình cho từng cảnh; mọi thứ gắn vào kit.root nên được dọn cùng lúc
function makeKit(baseUrl, renderer) {
  const root = new THREE.Group(), clips = [], parts = new Map(), caps = [];
  let capOrder = 10;
  const kit = {
    root, parts, caps, THREE,
    plane(normal, point) { const p = new THREE.Plane().setFromNormalAndCoplanarPoint(V(normal).normalize().negate(), V(point)); clips.push(p); return p; }, // normal: hướng phía bị cắt bỏ
    mat(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.5, side: THREE.DoubleSide, ...o }); },
    add(part, geometry, material, parent = root) {
      const m = new THREE.Mesh(geometry, material); m.userData.part = part; parent.add(m);
      if (part) { if (!parts.has(part)) parts.set(part, []); parts.get(part).push(m); }
      return m;
    },
    instanced(part, geometry, material, n, parent = root) {
      const m = new THREE.InstancedMesh(geometry, material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.userData.part = part; parent.add(m);
      if (part) { if (!parts.has(part)) parts.set(part, []); parts.get(part).push(m); }
      return m;
    },
    tube(part, pts, r, material, { seg = 64, sides = 14, parent = root, closed = false } = {}) {
      const c = pts.getPointAt ? pts : curve(pts, closed); return kit.add(part, tubeGeometry(c, r, seg, sides, closed), material, parent);
    },
    // Hạt chạy: at(i, t) → [x, y, z, tỉ lệ, màu?]
    dots(part, n, r, color, parent = root) {
      const m = kit.instanced(part, new THREE.SphereGeometry(r, 10, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.35 }), n, parent), M = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
      m.userData.noPick = true;
      return { mesh: m, set(i, x, y, z, k = 1) { p.set(x, y, z); s.setScalar(k); m.setMatrixAt(i, M.compose(p, q, s)); m.instanceMatrix.needsUpdate = true; }, color(i, c) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } };
    },
    // Mặt cắt đặc bằng stencil. shell: bề dày thành (cm) hoặc hình mặt trong, nếu là tạng rỗng
    cap(mesh, plane, material, { shell = 0, holes = [], size = 60 } = {}) {
      const order = capOrder; capOrder += 2; const g = new THREE.Group(); mesh.parent.add(g); const solids = [[mesh.geometry, 1]];
      if (shell) solids.push([shell.isBufferGeometry ? shell : inset(mesh.geometry, shell), -1]); holes.forEach((h) => solids.push([h, -1]));
      solids.forEach(([geo, sign]) => {
        for (const [side, up] of [[THREE.BackSide, sign > 0], [THREE.FrontSide, sign < 0]]) {
          const op = up ? THREE.IncrementWrapStencilOp : THREE.DecrementWrapStencilOp;
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: [plane], stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op }));
          m.renderOrder = order; m.morphTargetInfluences = mesh.morphTargetInfluences; m.frustumCulled = false; g.add(m);
        }
      });
      // chỉ tô nơi đúng một lớp đặc: lỗ rỗng nhô ra ngoài tạng không bị tô nhầm
      Object.assign(material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp, side: THREE.DoubleSide });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material); face.renderOrder = order + 1; face.userData = { noPick: true }; g.add(face);
      const c = { group: g, face, plane, mesh }; caps.push(c); placeCap(c); return c;
    },
    async load(file, onProgress) {
      const url = new URL(file, baseUrl).href, gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, (e) => onProgress && e.total && onProgress(e.loaded / e.total));
      const out = {}; gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return; const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(o.geometry.index.array.slice(), 1)); g.computeVertexNormals(); o.geometry.dispose(); o.material.dispose();
        out[o.name || o.parent.name] = g;
      });
      return { geo: out, meta: gltf.scene.userData };
    }
  };
  kit.placeCaps = () => caps.forEach(placeCap);
  kit.capsVisible = (f) => caps.forEach((c) => { c.group.visible = f(c); });
  return kit;
}
function placeCap(c) { const p = new THREE.Vector3(); c.plane.coplanarPoint(p); const at = c.mesh.geometry.boundingSphere || (c.mesh.geometry.computeBoundingSphere(), c.mesh.geometry.boundingSphere); c.plane.projectPoint(at.center, p); c.face.position.copy(p); c.face.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.plane.normal.clone().negate()); }

// Lớp trong của tạng rỗng: lùi mỗi đỉnh vào theo pháp tuyến
export function inset(g, d) {
  if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) - n.getX(i) * d; a[i * 3 + 1] = p.getY(i) - n.getY(i) * d; a[i * 3 + 2] = p.getZ(i) - n.getZ(i) * d; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(a, 3)); o.setIndex(g.index); o.computeVertexNormals(); return o;
}
// Ống có bán kính thay đổi: r là số hoặc hàm của u ∈ [0,1]
export function tubeGeometry(c, r, seg = 64, sides = 14, closed = false) {
  const f = c.computeFrenetFrames(seg, closed), pos = [], uv = [], ix = [], p = new THREE.Vector3(), rad = typeof r === 'function' ? r : () => r;
  for (let i = 0; i <= seg; i++) { const u = i / seg, k = closed && i === seg ? 0 : i; c.getPointAt(closed ? u % 1 : u, p); const R = rad(u); for (let j = 0; j <= sides; j++) { const a = (j / sides) * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R, N = f.normals[k], B = f.binormals[k]; pos.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); uv.push(u, j / sides); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal, t = new THREE.Vector3(), q = new THREE.Vector3(); // liền mạch ở đường nối
  for (let i = 0; i <= seg; i++) { const a = i * (sides + 1), b = a + sides; t.fromBufferAttribute(n, a).add(q.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, t.x, t.y, t.z); n.setXYZ(b, t.x, t.y, t.z); }
  return g;
}
// Tô rãnh tối, gờ sáng theo độ lõm bề mặt (vân não, bề mặt tạng)
export function crevice(g, color, dark, gain = 1) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, s = new Float32Array(N * 3), k = new Float32Array(N), ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { const a = ix[i + e], b = ix[i + ((e + 1) % 3)]; for (const [x, y] of [[a, b], [b, a]]) { s[x * 3] += p.getX(y); s[x * 3 + 1] += p.getY(y); s[x * 3 + 2] += p.getZ(y); k[x]++; } }
  let c = new Float32Array(N); for (let i = 0; i < N; i++) { const m = k[i] || 1, dx = s[i * 3] / m - p.getX(i), dy = s[i * 3 + 1] / m - p.getY(i), dz = s[i * 3 + 2] / m - p.getZ(i); c[i] = (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / (Math.hypot(dx, dy, dz) + 0.02); }
  for (let r = 0; r < 3; r++) { const o = new Float32Array(N), w = new Float32Array(N); for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) { const a = ix[i + e], b = ix[i + ((e + 1) % 3)]; o[a] += c[b]; w[a]++; o[b] += c[a]; w[b]++; } c = o.map((v, i) => (v / (w[i] || 1) + c[i]) / 2); }
  const A = new THREE.Color(color), B = new THREE.Color(dark), q = new THREE.Color(), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) q.copy(A).lerp(B, clamp(c[i] * 1.8 * gain)).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// Vân bề mặt: hàm (u,v,rnd) → độ sáng 0..1
export function texture(fn, { size = 256, repeat = [1, 1], seed = 7 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size), rnd = seeded(seed);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = fn(x / size, y / size, rnd), o = (y * size + x) * 4, a = Array.isArray(v) ? v : [v, v, v]; for (let k = 0; k < 3; k++) im.data[o + k] = clamp(a[k]) * 255; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}
// Đích biến dạng: field([x,y,z]) → độ lệch
export function morph(g, field) {
  const p = g.attributes.position, n = p.count, d = new Float32Array(n * 3), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = field(p.getX(i), p.getY(i), p.getZ(i)); d.set(v, i * 3); m[i * 3] = p.getX(i) + v[0]; m[i * 3 + 1] = p.getY(i) + v[1]; m[i * 3 + 2] = p.getZ(i) + v[2]; }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(m, 3)); t.setIndex(g.index); t.computeVertexNormals(); const a = t.attributes.normal.array, b = g.attributes.normal.array, o = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) o[i] = a[i] - b[i];
  g.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(o, 3)]; g.morphTargetsRelative = true; return g;
}

export async function createStage({ stage, baseUrl, dark, onFrame, onPick, onLost }) {
  const canvas = document.createElement('canvas'); canvas.tabIndex = 0; stage.prepend(canvas);
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' }); } catch (e) { canvas.remove(); throw e; }
  renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.82; renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(), envRT = pm.fromScene(env, 0.04); scene.environment = envRT.texture; scene.environmentIntensity = 0.42; env.dispose(); pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400); scene.add(camera);
  [['#FFF3E6', 2.2, -7, 9, 5], ['#C9DAFF', 0.7, 9, -2, 4]].forEach(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.target.position.set(0, 0, -20); camera.add(l, l.target); });
  const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, rotateSpeed: 0.8, zoomSpeed: 0.9 });

  let view = null, kit = null, state = null, selected = null, dead = false, visible = true, dirty = true, frame = 0, last = 0, time = 0, W = 1, H = 1, tween = null, turn = 0;
  controls.addEventListener('change', () => { dirty = true; kick(); }); controls.addEventListener('start', () => { tween = null; });
  const cam = () => (view && view.cam && (typeof view.cam === 'function' ? view.cam(state) : view.cam)) || { eye: [0, 0, 1], at: [0, 0, 0], r: 10 };
  // r: bán kính cần thấy trọn; co giãn theo tỉ lệ khung
  const fit = () => { const c = cam(), rx = c.rx || c.r, t = Math.tan((camera.fov * Math.PI) / 360); return Math.max(c.r / t, rx / (t * camera.aspect)); };
  function look(now) {
    const c = cam(), to = V(c.at), eye = V(c.eye).normalize().multiplyScalar(fit()).add(to); controls.minDistance = fit() * 0.12; controls.maxDistance = fit() * 2.2; camera.near = fit() / 100; camera.far = fit() * 6; camera.updateProjectionMatrix();
    if (now) { tween = null; controls.target.copy(to); camera.position.copy(eye); controls.update(); } else tween = { t: 0, a: camera.position.clone(), b: eye, c: controls.target.clone(), d: to };
    invalidate();
  }
  function highlight() {
    if (!kit) return; for (const [id, list] of kit.parts) for (const m of list) { const e = m.material.emissive; if (!e || m.userData.noPick) continue; if (!m.userData.glow) m.userData.glow = { c: e.clone(), i: m.material.emissiveIntensity }; const on = id === selected; e.copy(on ? LIT : m.userData.glow.c || DIM); m.material.emissiveIntensity = on ? 0.13 : m.userData.glow.i; }
    invalidate();
  }
  // ---- Chọn bằng chạm
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), hidden = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return true; return false; };
  function pick(x, y) {
    if (!kit) return null; v2.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(v2, camera); const list = []; for (const l of kit.parts.values()) for (const m of l) if (!m.userData.noPick && !hidden(m) && !(m.material.transparent && m.material.opacity < 0.5)) list.push(m);
    const hits = ray.intersectObjects(list, false).filter((h) => (h.object.material.clippingPlanes || []).every((p) => p.distanceToPoint(h.point) >= -1e-4)); if (!hits.length) return null;
    // tia đi vào vật qua mặt cắt đặc (gặp mặt sau trước): tính khoảng cách tới mặt cắt, để vật nằm sâu bên trong không giành lượt chọn
    const p = new THREE.Vector3(); for (const c of kit.caps) { if (!c.group.visible) continue; const i = hits.findIndex((h) => h.object === c.mesh); if (i < 0 || hits[i].face.normal.dot(ray.ray.direction) <= 0 || !ray.ray.intersectPlane(c.plane, p)) continue; hits.push({ object: c.mesh, point: p.clone(), distance: p.distanceTo(ray.ray.origin), cut: true }); }
    hits.sort((a, b) => a.distance - b.distance);
    const id = hits[0].object.userData.part; return view.refine ? view.refine(id, hits[0].point, hits) || id : id;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = down ? { multi: true } : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerup', (e) => { const d = down; down = null; if (!d || d.multi || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 600) return; const r = canvas.getBoundingClientRect(), id = pick(e.clientX - r.left, e.clientY - r.top); if (id) onPick(id); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) onLost(); });

  // ---- Vòng vẽ: chỉ vẽ khi có gì thay đổi
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === W && h === H)) return; const k = fit(); W = w; H = h; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); camera.position.sub(controls.target).multiplyScalar(fit() / k).add(controls.target); if (view) draw(); }
  function draw() { dirty = false; camera.updateMatrixWorld(); renderer.render(scene, camera); onFrame(); }
  function tick(now) {
    frame = 0; if (dead || !visible || !canvas.isConnected) { last = 0; return; } const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60; last = now; turn++;
    const run = view && state.playing; if (run) { time += dt; const again = view.update(state, dt, time); if (again === false) state.playing = false; dirty = true; }
    if (tween) { tween.t = Math.min(1, tween.t + dt / 0.7); const e = smooth(0, 1, tween.t), r = tween.a.clone().sub(tween.c), s = tween.b.clone().sub(tween.d), l = mix(r.length(), s.length(), e); controls.target.lerpVectors(tween.c, tween.d, e); camera.position.copy(r.normalize().lerp(s.normalize(), e).normalize().multiplyScalar(l)).add(controls.target); if (tween.t >= 1) tween = null; dirty = true; }
    const moving = controls.update(); if (dirty) draw(); if (run || tween || moving || dirty) kick(); else last = 0;
  }
  const kick = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); }, invalidate = () => { dirty = true; kick(); };
  const ro = new ResizeObserver(resize), io = new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; if (visible) invalidate(); }); ro.observe(stage); io.observe(stage);
  const q = new THREE.Vector3();
  function clearView() { if (kit) { disposeScene(kit.root); scene.remove(kit.root); } kit = null; view = null; }

  return {
    canvas, renderer, camera, controls, invalidate, pick,
    get info() { return { ...renderer.info.memory, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames: turn }; }, get dead() { return dead; }, get view() { return view; }, get kit() { return kit; },
    async show(spec, s, onProgress) {
      const k = makeKit(baseUrl, renderer), v = await spec.build(k, s, { onProgress, dark }); if (dead) { disposeScene(k.root); return false; }
      clearView(); kit = k; view = v; state = s; scene.add(k.root); time = 0; view.update(state, 0, 0); k.placeCaps(); highlight(); resize(); look(true); return true;
    },
    apply() { if (!view) return; view.update(state, 0, time); kit.placeCaps(); invalidate(); },
    select(id) { selected = id; highlight(); },
    anchor(id) { const a = view && view.anchors[id]; if (!a) return null; const p = typeof a === 'function' ? a(state) : a; if (!p) return null; q.copy(p.isVector3 ? p : V(p)).project(camera); return Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1 ? null : [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H]; },
    get wide() { const c = cam(); return (c.rx || c.r) / c.r > 1.8; },
    look, resume() { last = 0; resize(); invalidate(); },
    zoomBy(f) { tween = null; const o = camera.position.clone().sub(controls.target); o.setLength(clamp(o.length() / f, controls.minDistance, controls.maxDistance)); camera.position.copy(controls.target).add(o); invalidate(); },
    get zoom() { return fit() / camera.position.distanceTo(controls.target); },
    orbit(dx, dy) { const o = camera.position.clone().sub(controls.target), l = o.length(), az = Math.atan2(o.x, o.z) + dx * 0.14, po = clamp(Math.acos(o.y / l) + dy * 0.14, 0.12, 3); o.set(l * Math.sin(po) * Math.sin(az), l * Math.cos(po), l * Math.sin(po) * Math.cos(az)); camera.position.copy(controls.target).add(o); invalidate(); },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); controls.dispose(); clearView(); disposeScene(scene); envRT.dispose(); renderer.renderLists.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); }
  };
}
