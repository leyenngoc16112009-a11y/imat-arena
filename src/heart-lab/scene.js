// Tim 3D — cảnh three.js. Hệ trục (cm): +X bên trái người bệnh, +Y lên trên, +Z ra trước.
import { disposeScene } from '../bio3d/dispose.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cycleAt, makePose, clamp, smooth, wrap, T } from './pose.js';
import { buildValve } from './valves.js';

const V = (p) => new THREE.Vector3(p[0], p[1], p[2]), DEG = Math.PI / 180;
// Khối → bộ phận bấm được
const PART = {
  aorta_asc: 'aorta', aorta_arch: 'aorta', aorta_desc: 'aorta', pulm_artery: 'pulm_artery', pulm_veins: 'pulm_veins', svc: 'vena_cava', ivc: 'vena_cava',
  coronary_rca: 'coronary', coronary_marginal: 'coronary', coronary_lad: 'coronary', coronary_lcx: 'coronary', coronary_lms: 'coronary', coronary_pda: 'coronary',
  coronary_sinus: 'cardiac_veins', cardiac_vein_great: 'cardiac_veins', cardiac_vein_middle: 'cardiac_veins',
  pap_rv_ant: 'papillary', pap_rv_post: 'papillary', pap_rv_sept: 'papillary', pap_lv_post: 'papillary', pap_lv_ant: 'papillary',
  cavity_ra: 'ra', cavity_rv: 'rv', cavity_la: 'la', cavity_lv: 'lv'
};
const LOOK = {
  aorta: ['#C4453F', 0.42], pulm_artery: ['#4C78B4', 0.42], pulm_veins: ['#C65A50', 0.45], vena_cava: ['#44699F', 0.45], coronary: ['#E0503C', 0.34], cardiac_veins: ['#4F74AE', 0.4], papillary: ['#B4574E', 0.6],
  ra: ['#4E7FD0', 0.5], rv: ['#3864BC', 0.5], la: ['#E8705F', 0.5], lv: ['#D2413A', 0.5], valve: ['#F3E3C3', 0.5]
};
const CHAMBERS = ['ra', 'rv', 'la', 'lv'];

function grain(cut) { // vân cơ: đường mảnh, lệch pha nhẹ
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256); let s = 77;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const f = Math.sin((y + 7 * Math.sin((x / 256) * Math.PI * 4)) * (Math.PI / 8)) * 0.5 + Math.sin((y + 5 * Math.sin((x / 256) * Math.PI * 2)) * (Math.PI / 3.2)) * 0.3, v = (cut ? 226 : 214) + f * (cut ? 12 : 11) + (rnd() - 0.5) * 14;
    im.data.set([v, v, v, 255], (y * 256 + x) * 4);
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export async function createHeart({ stage, canvas, url, onFrame, onPick, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  let gltf;
  try { gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url, (e) => onProgress && e.total && onProgress(e.loaded / e.total)); }
  catch (e) { renderer.dispose(); throw e; }
  const meta = gltf.scene.userData, scene = new THREE.Scene(), heart = new THREE.Group(); scene.add(heart);
  const pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); const envRT = pm.fromScene(env, 0.04); scene.environment = envRT.texture; scene.environmentIntensity = 0.42; env.dispose(); pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 120); scene.add(camera);
  // Đèn gắn vào máy quay để mặt cắt luôn đủ sáng ở mọi góc
  [['#FFF1E2', 2.5, -6, 9, 5], ['#BFD4FF', 0.7, 9, -2, 4]].forEach(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.target.position.set(0, 0, -20); camera.add(l, l.target); });

  // ---- Lưới + biến dạng -------------------------------------------------------
  const src = {}; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return; const g = o.geometry, p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3);
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.BufferAttribute(a, 3)); n.setIndex(g.index); if (g.attributes._region) n.setAttribute('region', g.attributes._region); g.dispose();
    src[o.name || o.parent.name] = n;
  });
  const lvPos = src.cavity_lv.attributes.position, mitral = V(meta.rings.mitral.center), apex = new THREE.Vector3(), q = new THREE.Vector3(); let far = 0;
  for (let i = 0; i < lvPos.count; i++) { q.fromBufferAttribute(lvPos, i); const d = q.distanceToSquared(mitral); if (d > far) { far = d; apex.copy(q); } }
  const at = (k) => meta.chambers[k].center, pose = makePose({ apex: apex.toArray(), mitral: meta.rings.mitral.center, rv: at('rv'), ra: at('ra'), la: at('la') });
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e3), clip = [plane], groups = { heart: [0, 0], av: [0, 0, 0], semi: [0, 0, 0] };

  // Hình đích dạng độ lệch: [thất co, nhĩ co, (van mở)] nên cộng dồn được
  function deform(g, open) {
    const p = g.attributes.position, n = p.count; g.computeVertexNormals(); const base = g.attributes.normal, P = [], N = [], tmp = new THREE.BufferGeometry(); if (g.index) tmp.setIndex(g.index);
    const push = (d) => {
      const m = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) m[i] = p.array[i] + d[i];
      tmp.setAttribute('position', new THREE.BufferAttribute(m, 3)); tmp.deleteAttribute('normal'); tmp.computeVertexNormals(); const t = tmp.attributes.normal.array, o = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) o[i] = t[i] - base.array[i];
      P.push(new THREE.BufferAttribute(d, 3)); N.push(new THREE.BufferAttribute(o, 3));
    };
    for (const k of ['ventricular', 'atrial']) { const d = new Float32Array(n * 3); for (let i = 0; i < n; i++) d.set(pose[k]([p.getX(i), p.getY(i), p.getZ(i)]), i * 3); push(d); }
    if (open) push(Float32Array.from(open, (x, i) => x - p.array[i]));
    g.morphAttributes.position = P; g.morphAttributes.normal = N; g.morphTargetsRelative = true; g.computeBoundingSphere(); g.boundingSphere.radius += 3; return g;
  }
  const meshes = [], fibre = grain(false);
  function add(name, g, mat, part, infl = groups.heart) {
    const m = new THREE.Mesh(g, mat); m.name = name; m.morphTargetInfluences = infl; m.frustumCulled = false; m.renderOrder = 3; m.userData = { part, color: mat.color.clone(), rough: mat.roughness };
    heart.add(m); meshes.push(m); return m;
  }
  const material = (key, extra) => new THREE.MeshStandardMaterial({ color: LOOK[key][0], roughness: LOOK[key][1], side: THREE.DoubleSide, clippingPlanes: clip, ...extra });

  // Cơ tim: màu theo mặt trong (phải/trái) và mỡ thượng tâm mạc dọc mạch vành
  const wallG = src.wall, reg = wallG.attributes.region, wp = wallG.attributes.position, tint = new Float32Array(wp.count * 3), uv = new Float32Array(wp.count * 2);
  const nearRim = (x, y, z) => ['mitral', 'tricuspid'].some((k) => meta.rings[k].contour.some((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2 < 0.2));
  { const epi = new THREE.Color('#A8443C'), atr = new THREE.Color('#B65A50'), fat = new THREE.Color('#E3BE7C'), right = new THREE.Color('#7F8FC0'), left = new THREE.Color('#D9766A'), c = new THREE.Color();
    for (let i = 0; i < wp.count; i++) {
      const w = reg.getX(i), rim = nearRim(wp.getX(i), wp.getY(i), wp.getZ(i)), x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i);
      if (reg.getY(i) || rim) c.copy(w <= 2 ? right : left); else { c.copy(w % 2 ? atr : epi); const wob = 0.55 + 0.45 * Math.sin(x * 5.1 + Math.sin(y * 4.3) * 1.7) * Math.sin(z * 4.7 + y * 2.9); c.lerp(fat, 0.72 * (1 - smooth(0.04, 0.16 + 0.26 * wob, reg.getW(i) / 100))); }
      c.toArray(tint, i * 3); const ang = Math.atan2(z - pose.apex[2], x - pose.apex[0]); uv[i * 2] = x * 0.22 + z * 0.12; uv[i * 2 + 1] = y * 0.32 + x * 0.2 + ang * 0.02;
    } }
  wallG.setAttribute('color', new THREE.BufferAttribute(tint, 3)); wallG.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); wallG.deleteAttribute('region');
  const wallMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, map: fibre, bumpMap: fibre, bumpScale: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.45, side: THREE.DoubleSide, clippingPlanes: clip });
  const wall = add('wall', deform(wallG), wallMat, 'wall');
  // Mặt cắt đặc: đếm mặt trước/sau bằng stencil rồi tô kín phần cơ
  function stencil(g) {
    for (const [side, op] of [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]]) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, clippingPlanes: clip, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op }));
      m.morphTargetInfluences = groups.heart; m.frustumCulled = false; m.renderOrder = 1; caps.add(m);
    }
  }
  const caps = new THREE.Group(); heart.add(caps); stencil(wallG);
  const cutTex = grain(true); cutTex.repeat.set(9, 9);
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#B0483F', map: cutTex, roughness: 0.72, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp }));
  cap.renderOrder = 2; caps.add(cap);

  const cavity = {};
  for (const [name, part] of Object.entries(PART)) {
    if (!src[name]) continue; const g = deform(src[name]);
    if (name.startsWith('cavity_')) cavity[part] = add(name, g, material(part, { transparent: true, opacity: 0.4, depthWrite: false }), part);
    else { add(name, g, material(part), part); if (part === 'papillary') stencil(g); }
  }
  // ---- Van --------------------------------------------------------------------
  const tipOf = (name, c) => { const p = src[name].attributes.position, o = new THREE.Vector3(), b = V(c); let d = 1e9; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const e = q.distanceToSquared(b); if (e < d) { d = e; o.copy(q); } } return o.toArray(); };
  const R = meta.rings, third = [120, 120, 120].map((d) => d * DEG);
  const VALVES = {
    mitral: { ring: R.mitral, kind: 'av', spans: [130 * DEG, 230 * DEG], toward: R.aortic.center, bias: -0.42, tips: ['pap_lv_post', 'pap_lv_ant'] },
    tricuspid: { ring: R.tricuspid, kind: 'av', spans: third, toward: at('lv'), tips: ['pap_rv_ant', 'pap_rv_post', 'pap_rv_sept'] },
    aortic_valve: { ring: R.aortic, kind: 'semilunar', spans: third, toward: R.pulmonary.center },
    pulm_valve: { ring: R.pulmonary, kind: 'semilunar', spans: third, toward: R.aortic.center }
  };
  for (const [id, d] of Object.entries(VALVES)) {
    const b = buildValve({ ...d, tips: (d.tips || []).map((t) => tipOf(t, d.ring.center)) }), infl = d.kind === 'av' ? groups.av : groups.semi;
    for (const [k, s] of [['leaflets', b.leaflets], ['chords', b.chords]]) {
      if (!s) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3)); g.setIndex(s.index);
      const m = add(`${id}_${k}`, deform(g, s.open), material('valve', k === 'chords' ? { color: '#EFE6D2' } : {}), k === 'chords' ? 'papillary' : id, infl); m.userData.valve = id;
    }
  }

  // ---- Trạng thái ------------------------------------------------------------
  const four = meta.fourChamber, laxN = (() => { const a = mitral.clone().sub(apex), b = V(R.aortic.center).sub(apex), n = a.cross(b).normalize(); return n.dot(V(at('rv')).sub(apex)) < 0 ? n.negate() : n; })();
  // n: phía bị cắt bỏ (hướng về người xem)
  const CUTS = {
    none: { n: new THREE.Vector3(0, 0, 1), p: new THREE.Vector3(), eye: [0.16, 0.1, 1], at: [0.1, 0.9, 0] },
    front: { n: new THREE.Vector3(-0.08, 0.3, 1).normalize(), p: new THREE.Vector3(-0.8, -0.3, 0.55), eye: [0.02, 0.2, 1], at: [0, 0.6, 0], range: [-2.6, 3.2] },
    four: { n: V(four.normal).normalize(), p: V(four.point), eye: [0.22, 0.9, 0.42], at: [-0.2, -0.9, -0.2], range: [-1.6, 3] },
    lax: { n: laxN, p: apex.clone(), eye: laxN.toArray(), at: [0.2, 0.3, -0.8], range: [-1.4, 2.4] }
  };
  const st = { m: 0.12, playing: false, rate: 0.25, cut: 'none', depth: 0, layer: 'all', selected: null, visible: true };
  let tween = null, dirty = true, frame = 0, last = 0, W = 1, H = 1, own = 1;
  const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: 7, maxDistance: 60, rotateSpeed: 0.8, zoomSpeed: 0.9 });
  controls.addEventListener('change', () => { dirty = true; kick(); }); controls.addEventListener('start', () => { tween = null; });
  const fit = () => 30 * Math.max(1, 0.98 / camera.aspect);

  function look(id, now) {
    const c = CUTS[id], to = V(c.at), eye = V(c.eye).normalize().multiplyScalar(fit()).add(to);
    if (now) { controls.target.copy(to); camera.position.copy(eye); controls.update(); }
    else tween = { t: 0, a: camera.position.clone(), b: eye, c: controls.target.clone(), d: to };
    invalidate();
  }
  function applyCut() {
    const c = CUTS[st.cut], on = st.cut !== 'none';
    if (on) { const p = c.p.clone().addScaledVector(c.n, st.depth); plane.setFromNormalAndCoplanarPoint(c.n.clone().negate(), p); cap.position.copy(p); cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.n); }
    else { plane.normal.set(0, 0, -1); plane.constant = 1e3; }
    cutAnchors(); styleLayers();
  }
  const ghost = (m, a) => { const mat = m.material, on = a < 1; if (mat.transparent !== on) { mat.transparent = on; mat.needsUpdate = true; } mat.opacity = a; mat.depthWrite = !on; m.renderOrder = on ? 6 : 3; m.userData.ghost = on; };
  function styleLayers() {
    const L = st.layer, sel = st.selected;
    for (const m of meshes) {
      const part = m.userData.part, isValve = !!m.userData.valve || part === 'papillary', cor = part === 'coronary' || part === 'cardiac_veins'; let show = true, alpha = 1;
      if (m.name.startsWith('cavity_')) { show = L === 'chambers' || (part === sel && L === 'all'); alpha = L === 'chambers' ? 1 : 0.38; }
      else if (L === 'chambers') { if (m === wall) alpha = 0.13; else show = !isValve && !cor; if (show && m !== wall) alpha = 0.3; }
      else if (L === 'valves') { if (!isValve) alpha = m === wall ? 0.12 : 0.1; if (cor) show = false; }
      else if (L === 'coronary') { if (m === wall) alpha = 0.32; else if (!cor) { show = !isValve; alpha = 0.16; } }
      m.visible = show; if (show) ghost(m, alpha);
      if (m.material.emissive) { const lit = part === sel && m !== wall && (L === 'chambers' || !m.name.startsWith('cavity_')); m.material.emissive.set(!lit ? '#000000' : L === 'chambers' ? m.userData.color : '#FFD84D'); m.material.emissiveIntensity = lit ? (L === 'chambers' ? 0.55 : 0.42) : 0; }
    }
    caps.visible = st.cut !== 'none' && L === 'all'; invalidate();
  }

  // ---- Chọn bộ phận -----------------------------------------------------------
  const ray = new THREE.Raycaster(), live = (p, c) => { const a = pose.ventricular(p), b = pose.atrial(p); return new THREE.Vector3(...p.map((v, i) => v + a[i] * c.ventricular + b[i] * c.atrial)); };
  function gaps(pt) { // khoảng cách từ một điểm tới từng buồng (cm)
    const o = {}; const c = cycleAt(st.m), e = new THREE.Vector3();
    for (const k of CHAMBERS) { const g = cavity[k].geometry, p = g.attributes.position, [a, b] = g.morphAttributes.position; let d = 1e9; for (let i = 0; i < p.count; i++) { e.set(p.getX(i) + a.getX(i) * c.ventricular + b.getX(i) * c.atrial, p.getY(i) + a.getY(i) * c.ventricular + b.getY(i) * c.atrial, p.getZ(i) + a.getZ(i) * c.ventricular + b.getZ(i) * c.atrial); d = Math.min(d, e.distanceToSquared(pt)); } o[k] = Math.sqrt(d); }
    return o;
  }
  function pick(x, y) {
    ray.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera);
    const list = ray.intersectObjects(meshes.filter((m) => m.visible && !m.userData.ghost), false).concat(st.layer === 'chambers' ? ray.intersectObjects(CHAMBERS.map((k) => cavity[k]), false) : []).filter((h) => plane.distanceToPoint(h.point) >= -1e-4).sort((a, b) => a.distance - b.distance);
    let h = list[0]; if (!h) return null; const firstWall = list.find((k) => k.object === wall), out = (k) => k && k.face.normal.dot(ray.ray.direction) > 0;
    const inside = out(firstWall); if (inside && caps.visible) h = firstWall; // mặt cắt nằm trước mọi thứ phía sau nó
    if (h.object !== wall) return h.object.userData.part; let pt = h.point; // gặp mặt sau trước = đang bấm vào mặt cắt của cơ
    if (inside && caps.visible) { const c = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, c)) pt = c; const g = gaps(pt); if (g.lv < 1.5 && g.rv < 1.5) return 'septum'; if (Math.min(g.lv, g.rv) < 1.6) return g.lv < g.rv ? 'lv_wall' : 'rv'; return g.la < g.ra ? 'la' : 'ra'; }
    const g = gaps(pt), k = CHAMBERS.reduce((a, b) => (g[b] < g[a] ? b : a)); return g[k] > 0.55 && k === 'lv' ? 'lv_wall' : k;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = down ? { multi: true } : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerup', (e) => { const d = down; down = null; if (!d || d.multi || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 600) return; const r = canvas.getBoundingClientRect(), id = pick(e.clientX - r.left, e.clientY - r.top); if (id) onPick(id); });

  // ---- Neo nhãn: điểm thật trên mô hình, đi theo nhịp đập -----------------------
  const box = (n) => { src[n].computeBoundingBox(); return src[n].boundingBox.getCenter(new THREE.Vector3()).toArray(); };
  const mixP = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), lvw = (() => { const c = at('lv'), r = V(c).sub(V(at('rv'))).normalize(); ray.set(V(c), r); const h = ray.intersectObject(wall, false); return h.length > 1 ? h[0].point.lerp(h[1].point, 0.5).toArray() : c; })();
  const sept = (() => { const a = V(at('lv')), d = V(at('rv')).sub(a).normalize(); ray.set(a, d); const h = ray.intersectObject(wall, false); return h.length > 1 ? h[0].point.lerp(h[1].point, 0.5).toArray() : mixP(at('lv'), at('rv'), 0.5); })();
  const nearest = (name, dir) => { const p = src[name].attributes.position; let b = -1e9, o = 0; for (let i = 0; i < p.count; i++) { const s = p.getX(i) * dir[0] + p.getY(i) * dir[1] + p.getZ(i) * dir[2]; if (s > b) { b = s; o = i; } } return [p.getX(o), p.getY(o), p.getZ(o)]; };
  const surf = (k, dir) => { const c = at(k); ray.set(V(c), V(dir).normalize()); const h = ray.intersectObject(wall, false); return h.length ? h[h.length - 1].point.toArray() : c; };
  const OUT = { ra: surf('ra', [-0.5, 0.1, 1]), rv: surf('rv', [0, 0, 1]), la: surf('la', [0, 0.1, -1]), lv: surf('lv', [0.8, 0, 0.6]) };
  const ANCHOR = { aorta: nearest('aorta_arch', [-0.3, 0.8, 0.5]), pulm_artery: nearest('pulm_artery', [0.1, 0.35, 1]), pulm_veins: box('pulm_veins'), vena_cava: nearest('svc', [-0.2, 0.2, 1]), coronary: nearest('coronary_lad', [-0.1, 0, 1]), cardiac_veins: box('coronary_sinus'), papillary: box('pap_lv_ant'), mitral: R.mitral.center, tricuspid: R.tricuspid.center, aortic_valve: R.aortic.center, pulm_valve: R.pulmonary.center, lv_wall: lvw, septum: sept, ra: at('ra'), rv: at('rv'), la: at('la'), lv: at('lv') };
  // Khi cắt: neo của buồng tim nằm giữa phần buồng trên mặt cắt, neo của cơ nằm giữa bề dày thành
  let CUTAT = {};
  function cutAnchors() {
    CUTAT = {}; if (st.cut === 'none') return; const v = new THREE.Vector3(); groups.heart[0] = groups.heart[1] = 0;
    for (const k of CHAMBERS) { const p = cavity[k].geometry.attributes.position, s = new THREE.Vector3(); let n = 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (Math.abs(plane.distanceToPoint(v)) < 0.3) { s.add(v); n++; } } if (n > 12) { s.multiplyScalar(1 / n); s.addScaledVector(plane.normal, -plane.distanceToPoint(s)); CUTAT[k] = s.toArray(); } }
    if (!CUTAT.lv) return; const c = V(CUTAT.lv), rv = V(at('rv')).sub(V(at('lv'))); rv.addScaledVector(plane.normal, -rv.dot(plane.normal)).normalize();
    for (const [id, s] of [['septum', 1], ['lv_wall', -1]]) { ray.set(c, rv.clone().multiplyScalar(s)); const h = ray.intersectObject(wall, false); if (h.length > 1 && h[1].distance - h[0].distance < 3) CUTAT[id] = h[0].point.clone().lerp(h[1].point, 0.5).toArray(); }
  }
  const onPlane = new Set(['lv_wall', 'septum', ...CHAMBERS]);
  function anchor(id) { // toạ độ màn hình của nhãn; null nếu đã bị cắt bỏ
    const cut = st.cut !== 'none'; if (cut && onPlane.has(id) && !CUTAT[id]) return null;
    const solid = !cut && st.layer !== 'chambers', c = cycleAt(st.m), p = live(cut && CUTAT[id] ? CUTAT[id] : solid && OUT[id] ? OUT[id] : ANCHOR[id], c);
    if (cut) { const d = plane.distanceToPoint(p); if (onPlane.has(id)) p.addScaledVector(plane.normal, -d); else if (d < -0.35) return null; }
    p.project(camera); return Math.abs(p.x) > 1 || Math.abs(p.y) > 1 ? null : [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
  }

  // ---- Vòng vẽ ---------------------------------------------------------------
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === W && h === H)) return; const k = fit(); W = w; H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.sub(controls.target).multiplyScalar(fit() / k).add(controls.target); invalidate(true);
  }
  function draw() {
    const c = cycleAt(st.m); groups.heart[0] = groups.av[0] = groups.semi[0] = c.ventricular; groups.heart[1] = groups.av[1] = groups.semi[1] = c.atrial; groups.av[2] = c.av; groups.semi[2] = c.semi;
    camera.updateMatrixWorld(); renderer.render(scene, camera); onFrame(c);
  }
  function tick(now) {
    frame = 0; if (!canvas.isConnected || !st.visible) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60; last = now;
    if (st.playing) { st.m = wrap(st.m + dt * st.rate); dirty = true; }
    if (tween) { tween.t = Math.min(1, tween.t + dt / 0.7); const e = smooth(0, 1, tween.t), r = tween.a.clone().sub(tween.c), s = tween.b.clone().sub(tween.d), l = r.length() + (s.length() - r.length()) * e; controls.target.lerpVectors(tween.c, tween.d, e); camera.position.copy(r.normalize().lerp(s.normalize(), e).normalize().multiplyScalar(l)).add(controls.target); if (tween.t >= 1) tween = null; dirty = true; }
    const moving = controls.update(); if (dirty) { dirty = false; draw(); }
    if (st.playing || tween || moving || dirty) kick(); else last = 0;
  }
  let dead = false; const kick = () => { if (!frame && !dead) frame = requestAnimationFrame(tick); };
  const invalidate = (sync) => { dirty = true; if (sync === true) { dirty = false; draw(); } kick(); };
  const ro = new ResizeObserver(resize), io = new IntersectionObserver((l) => { st.visible = l[l.length - 1].isIntersecting; if (st.visible) invalidate(); }); ro.observe(stage); io.observe(stage);

  applyCut(); resize(); look('none', true);
  return {
    state: st, meta, cuts: CUTS, anchor, pick, invalidate, renderer, camera, controls,
    play(on) { st.playing = on; kick(); }, seek(m) { st.m = clamp(m, 0, T - 1e-4); invalidate(); }, setRate(r) { st.rate = r; },
    setCut(id) { st.cut = id; st.depth = 0; applyCut(); look(id); }, setDepth(d) { st.depth = d; applyCut(); },
    setLayer(l) { st.layer = l; styleLayers(); }, select(id) { st.selected = id; styleLayers(); },
    zoomBy(f) { tween = null; const o = camera.position.clone().sub(controls.target); o.setLength(clamp(o.length() / f, controls.minDistance, controls.maxDistance)); camera.position.copy(controls.target).add(o); invalidate(); },
    get zoom() { return fit() / camera.position.distanceTo(controls.target); },
    resetView() { look(st.cut); }, resume: () => { last = 0; resize(); invalidate(); },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); controls.dispose(); disposeScene(scene); Object.values(src).forEach((g) => g.dispose()); envRT.dispose(); renderer.renderLists.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  };
}
