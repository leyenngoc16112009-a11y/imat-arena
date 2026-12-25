// Tab Đường tròn: kéo tâm I và bán kính, hai dạng phương trình, vị trí với đường thẳng / đường tròn, tiếp tuyến.
import * as G from './lib/plane.js';
import { dec } from './lib/exact.js';
import { tl, t, btn } from './shell.js';

const BLUE = '#0EA5E9', AMB = '#F59E0B', VIO = '#A855F7', GREEN = '#22C55E', RED = '#F43F5E';
const pt = (p) => `(${dec(p[0])}; ${dec(p[1])})`;
const REL = { out: 'Không cắt (d > r) · no intersection', tangent: 'Tiếp xúc (d = r) · tangent', cut: 'Cắt tại 2 điểm (d < r) · two points' };
const PAIR = { apart: 'Rời nhau · separate', touchOut: 'Tiếp xúc ngoài · externally tangent', cut: 'Cắt nhau · intersecting', touchIn: 'Tiếp xúc trong · internally tangent', inside: 'Đựng nhau · one inside the other', same: 'Trùng nhau · identical' };

export function circlesTab(ui) {
  let s = { h: 1, k: 1, r2: 25, M: [4, 5], E: [-6, 6], F: [6, 6], line: true, tan: false, two: false, J: [8, -2], s: 3, drill: null };
  const I = () => [s.h, s.k];
  const real = () => s.r2 > 1e-9;
  const r = () => Math.sqrt(Math.max(0, s.r2));
  const snapped = (p) => p.map((v) => G.snap(v, ui.snap()));
  const radius = (p, c) => Math.max(ui.snap() || 0.1, G.snap(G.len(G.sub(p, c)), ui.snap()));
  // M luôn nằm trên đường tròn: ưu tiên điểm lưới nếu nó thuộc đường tròn (ví dụ bộ 3-4-5)
  const onCircle = (p) => { const q = snapped(p); if (Math.abs(G.len(G.sub(q, I())) - r()) < 0.02) return q; const d = G.sub(p, I()), n = G.len(d) || 1; return G.plus(I(), G.times(d, r() / n)).map((v) => Number(v.toFixed(4))); };
  const touch = () => { if (s.drill) s.drill.result = null; };

  function handles() {
    const list = [
      { p: I(), set: (p) => { const off = G.sub(s.M, I()); [s.h, s.k] = snapped(p); s.M = G.plus(I(), off); touch(); } },
      ...(real() ? [{ p: [s.h + r(), s.k], set: (p) => { const nr = radius(p, I()); s.r2 = nr * nr; s.M = onCircle(s.M); touch(); } }] : [])
    ];
    if (s.drill) return list;
    if (s.tan && real()) list.unshift({ p: onCircle(s.M), set: (p) => { s.M = onCircle(p); } });
    if (s.line) for (const k of ['E', 'F']) list.push({ p: s[k], set: (p) => { const q = snapped(p), o = s[k === 'E' ? 'F' : 'E']; if (q[0] !== o[0] || q[1] !== o[1]) s[k] = q; } });
    if (s.two) list.push({ p: s.J, set: (p) => { s.J = snapped(p); } }, { p: [s.J[0] + s.s, s.J[1]], set: (p) => { s.s = radius(p, s.J); } });
    return list;
  }

  return {
    id: 'circles',
    handles,
    draw(f) {
      let out = '';
      if (s.drill) {
        if (s.drill.result != null) out += f.circle([s.drill.target.h, s.drill.target.k], Math.sqrt(s.drill.target.r2), GREEN, { dash: true });
      }
      if (real()) out += f.circle(I(), r(), BLUE) + f.seg(I(), [s.h + r(), s.k], AMB, { dash: true }) + f.label([s.h + r() / 2, s.k], 'r', AMB, -4, -6);
      if (!s.drill) {
        if (s.line) {
          const l = G.lineThrough(s.E, s.F);
          out += f.line(l, VIO);
          if (real()) { const x = G.lineCircle(l, I(), r()); out += f.seg(I(), x.H, RED, { dash: true }) + f.label(G.times(G.plus(I(), x.H), 0.5), 'd', RED) + x.pts.map((p) => f.dot(p, VIO, '', 6)).join(''); }
          out += f.handle(s.E, VIO, 'E') + f.handle(s.F, VIO, 'F');
        }
        if (s.two) out += f.circle(s.J, s.s, GREEN) + f.seg(I(), s.J, GREEN, { dash: true }) + f.handle(s.J, GREEN, 'I′') + f.handle([s.J[0] + s.s, s.J[1]], GREEN, 'r′');
        if (s.tan && real()) { const M = onCircle(s.M); out += f.line(G.tangentAt(I(), M), GREEN, { w: 2.6 }) + f.seg(I(), M, AMB) + f.handle(M, AMB, 'M'); }
      }
      return out + f.handle(I(), BLUE, 'I') + (real() ? f.handle([s.h + r(), s.k], AMB, '') : '');
    },
    controls() {
      if (s.drill) return `<p class="ml2-eq">${tl('Kéo tâm I và bán kính để khớp', 'Drag the centre and radius to match')}: ${s.drill.text}</p><div class="h3-row">${btn('check', '', t('Kiểm tra', 'Check'))}${btn('drill', 'new', t('Đề khác', 'New target'))}${btn('drill', 'off', t('Thoát', 'Exit'))}</div>`;
      const num = (k, label) => `<label class="ml2-num">${label}<input type="number" step="any" data-k="${k}" aria-label="${label}"></label>`;
      return `<div class="h3-row">${num('h', 'h')}${num('k', 'k')}${num('r', 'r')}</div><div class="h3-row">${num('D', 'D')}${num('E', 'E')}${num('F', 'F')}</div>
        <div class="h3-row">${btn('flag', 'line', t('Đường thẳng EF', 'Line EF'), s.line)}${btn('flag', 'tan', t('Tiếp tuyến tại M', 'Tangent at M'), s.tan)}${btn('flag', 'two', t('Đường tròn thứ hai', 'Second circle'), s.two)}${btn('drill', 'new', t('Kéo đúng phương trình', 'Blind-match drill'))}</div>`;
    },
    values() {
      const g = G.general(s.h, s.k, s.r2), n = (x) => Number(x.toFixed(4));
      return { h: s.h, k: s.k, r: n(r()), D: n(g.D), E: n(g.E), F: n(g.F) };
    },
    read() {
      if (s.drill) {
        const res = s.drill.result;
        if (res == null) return `<p>${tl('Phương trình của đường đang kéo được ẩn cho tới khi bạn bấm Kiểm tra.', 'Your circle’s equation stays hidden until you press Check.')}</p>`;
        return `<p class="h3-fb">${res ? '✓ Khớp chính xác · Exact match' : '✗ Chưa khớp · Not yet'}</p><p class="ml2-eq">Đề: ${s.drill.text}<br>Đáp án: I = ${pt([s.drill.target.h, s.drill.target.k])}, r = ${dec(Math.sqrt(s.drill.target.r2))}<br>Bạn: ${G.circleText(s.h, s.k, s.r2)}</p>`;
      }
      const check = s.h * s.h + s.k * s.k - G.general(s.h, s.k, s.r2).F;
      const rows = [G.circleText(s.h, s.k, s.r2), G.circleGeneralText(s.h, s.k, s.r2), `h² + k² − F = ${dec(check, 3)}${real() ? ` > 0 → r = ${dec(r(), 3)}` : ''}`];
      let warn = '';
      if (!real()) warn = `<div class="ml2-warn">⚠️ ${Math.abs(s.r2) <= 1e-9 ? 'h² + k² − F = 0: chỉ là MỘT ĐIỂM (the graph is a single point).' : 'h² + k² − F < 0: KHÔNG phải đường tròn (no real circle).'}</div>`;
      else {
        if (s.line) { const l = G.lineThrough(s.E, s.F), x = G.lineCircle(l, I(), r()); rows.push(`EF: ${G.lineText(l)}`, `d(I, EF) = ${dec(x.d, 3)} · r = ${dec(r(), 3)}`, REL[x.rel]); if (x.pts.length) rows.push(x.pts.map(pt).join(' , ') + (x.chord ? ` · dây cung = ${dec(x.chord)}` : '')); }
        if (s.tan) { const M = onCircle(s.M); rows.push(`M = ${pt(M)}`, `Tiếp tuyến: ${G.lineText(G.tangentAt(I(), M))}`); }
        if (s.two) { const c = G.circleCircle(I(), r(), s.J, s.s); rows.push(`II′ = ${dec(c.d, 3)} · r + r′ = ${dec(r() + s.s)} · |r − r′| = ${dec(Math.abs(r() - s.s))}`, `${PAIR[c.rel]}${Number.isFinite(c.tangents) ? ` · ${c.tangents} tiếp tuyến chung` : ''}`); }
      }
      return `<p class="ml2-eq">${rows.join('<br>')}</p>${warn}`;
    },
    input(key, v) {
      const cur = this.values();
      if (key === 'h' || key === 'k') s[key] = v;
      else if (key === 'r') { if (v > 0) s.r2 = v * v; }
      else { const c = G.fromGeneral(key === 'D' ? v : cur.D, key === 'E' ? v : cur.E, key === 'F' ? v : cur.F); s.h = c.h; s.k = c.k; s.r2 = c.r2; }
      if (real()) s.M = onCircle(s.M);
    },
    act(act, val) {
      if (act === 'flag') { s[val] = !s[val]; if (val === 'tan' && s.tan && real()) s.M = onCircle(G.plus(I(), [0.6 * r(), 0.8 * r()])); /* điểm 3-4-5 */ return 'render'; }
      if (act === 'check') { s.drill.result = G.sameCircle(s, s.drill.target); return 'render'; }
      if (act === 'drill') {
        if (val === 'off') s.drill = null;
        else {
          const target = G.circleTarget();
          Object.assign(s, { h: 0, k: 0, r2: 1 });
          s.drill = { target, result: null, text: Math.random() < 0.5 ? G.circleText(target.h, target.k, target.r2) : G.circleGeneralText(target.h, target.k, target.r2) };
        }
        return 'render';
      }
      return null;
    }
  };
}
