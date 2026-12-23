// Công thức 2D (smiles-drawer) và mô hình 3D xoay được (3Dmol). Chỉ tải thư viện khi cần.
// Bản GitHub Pages chạy file gốc, chưa qua Vite, nên có đường tải dự phòng từ CDN đúng phiên bản.
import { esc, formulaHTML } from './formula.js';
const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Không tải được thư viện')); document.head.appendChild(s); });
const once = (f) => { let p; return () => (p = p || f().catch((e) => { p = null; throw e; })); };
const drawer = once(async () => { let m; try { m = await import('smiles-drawer'); } catch (_) { const url = 'https://cdn.jsdelivr.net/npm/smiles-drawer@2.4.2/dist/smiles-drawer.min.mjs'; m = await import(/* @vite-ignore */ url); } return m.default || m; });
const mol3d = once(async () => { try { const m = await import('3dmol/build/3Dmol-min.js'); const lib = m.createViewer ? m : m.default && m.default.createViewer ? m.default : window.$3Dmol; if (lib) return lib; } catch (_) { /* dùng CDN */ } await script('https://cdn.jsdelivr.net/npm/3dmol@3.0.0/build/3Dmol-min.js'); return window.$3Dmol; });
const shapes = once(async () => (await fetch(new URL('../data/molecules3d.json', import.meta.url))).json());
const found = new Map();
async function sdfOf(smiles) { // có sẵn trong máy; chất mới do Gemini trả về thì hỏi PubChem
  const lib = await shapes(); if (lib[smiles]) return lib[smiles]; if (found.has(smiles)) return found.get(smiles);
  const res = await fetch('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/SDF?record_type=3d', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `smiles=${encodeURIComponent(smiles)}`, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error('PubChem chưa có mô hình 3D của chất này.'); const t = await res.text(); found.set(smiles, t); return t;
}
let live = null; // chỉ giữ một khung WebGL để iPad không quá tải
const drop = () => { if (!live) return; const { viewer, card } = live; live = null; try { viewer.spin(false); viewer.removeAllModels(); const gl = card.querySelector('canvas'), c = gl && (gl.getContext('webgl2') || gl.getContext('webgl')); const x = c && c.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (_) { /* đã đóng */ } if (card.isConnected) show2D(card); };
const isDark = () => document.documentElement.classList.contains('dark');
const mark = (card, m) => card.querySelectorAll('[data-dim]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dim === m)));

async function show2D(card) {
  const box = card.querySelector('.cl-mol-view'); if (live && live.card === card) { drop(); return; } mark(card, '2d'); card.dataset.mode = '2d'; box.replaceChildren();
  try {
    const SD = await drawer(); if (card.dataset.mode !== '2d') return; const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'cl-mol-svg'); box.replaceChildren(svg);
    SD.parse(card.dataset.smiles, (tree) => { new SD.SvgDrawer({ width: 260, height: 170, padding: 22, bondThickness: 1.6, bondLength: 24, fontSizeLarge: 9, fontSizeSmall: 6, terminalCarbons: true, explicitHydrogens: true, compactDrawing: false }).draw(tree, svg, isDark() ? 'dark' : 'light', null, false); }, () => { box.textContent = 'Không vẽ được công thức này.'; });
  } catch (_) { box.textContent = 'Chưa tải được bộ vẽ công thức. Kiểm tra mạng rồi bấm 2D.'; }
}
async function show3D(card) {
  drop(); mark(card, '3d'); card.dataset.mode = '3d'; const box = card.querySelector('.cl-mol-view'); box.textContent = 'Đang dựng mô hình 3D…';
  try {
    const [lib, sdf] = await Promise.all([mol3d(), sdfOf(card.dataset.smiles)]); if (card.dataset.mode !== '3d' || !card.isConnected) return;
    const stage = document.createElement('div'); stage.className = 'cl-mol-3d'; box.replaceChildren(stage);
    const viewer = lib.createViewer(stage, { backgroundColor: isDark() ? '#13161C' : '#FAF9F6' }); viewer.addModel(sdf, 'sdf'); viewer.setStyle({}, { stick: { radius: 0.13 }, sphere: { scale: 0.29 } }); viewer.zoomTo(); viewer.render(); viewer.zoom(1.15);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { viewer.spin('y', 0.5); stage.addEventListener('pointerdown', () => viewer.spin(false), { once: true }); }
    live = { viewer, card };
  } catch (e) { if (card.dataset.mode === '3d') { box.textContent = /PubChem/.test(e.message) ? e.message : 'Không dựng được mô hình 3D. Kiểm tra mạng hoặc WebGL.'; } }
}
export const validSmiles = (s) => typeof s === 'string' && s.length > 0 && s.length < 120 && /^[A-Za-z0-9@+\-[\]()=#$/\\%.:*]+$/.test(s);
export function moleculesHTML(list) {
  return list.map((m) => `<div class="cl-mol" data-smiles="${esc(m.smiles)}" data-mode="2d"><div class="cl-mol-head"><span><b>${esc(m.en)}</b><small>${esc(m.vi)} · ${m.role === 'reactant' ? 'chất tham gia' : 'sản phẩm'}</small></span><span class="cl-seg" role="group" aria-label="Chọn 2D hoặc 3D"><button type="button" data-dim="2d" aria-pressed="true">2D</button><button type="button" data-dim="3d" aria-pressed="false">3D</button></span></div><div class="cl-mol-view" role="button" tabindex="0" aria-label="Chạm để đổi giữa 2D và 3D"></div><div class="cl-mol-f">${formulaHTML(m.formula)}</div></div>`).join('');
}
export function bindMolecules(root) {
  drop(); root.querySelectorAll('.cl-mol').forEach((card) => {
    card.querySelectorAll('[data-dim]').forEach((b) => b.addEventListener('click', () => (b.dataset.dim === '3d' ? show3D(card) : (card.dataset.mode = '2d', show2D(card)))));
    const v = card.querySelector('.cl-mol-view'), flip = () => { if (card.dataset.mode === '2d') show3D(card); }; v.addEventListener('click', flip); v.addEventListener('keydown', (e) => { if (e.key === 'Enter') flip(); });
    show2D(card);
  });
}
export const refreshTheme = (root) => root.querySelectorAll('.cl-mol').forEach((c) => (c.dataset.mode === '3d' ? show3D(c) : show2D(c)));
export const closeMolecules = drop;
