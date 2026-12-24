// Chế độ 1: Cấu tạo nguyên tử, Ion & Obitan 3D.
import { element, bySym, QUICK, ELEMENTS } from '../data/chem/elements.js';
import { TRAPS, FEYNMAN } from '../data/chem/periodic.js';
import { configure, shorthand, fillingText, shells, boxes, unpaired, checkQuantum, massNumberAverage, bigJump, chargeText, L, ORDER } from './lib/econfig.js';
import { createMode, STAGE } from './common.js';
import { LOBES, PHASE, flatBohr, flatOrbital } from './flat.js';

const st = { z: 26, q: 0, view: 'bohr', orb: 'dxy', box: null, heavy: null, quantum: { n: 2, l: 2, ml: 0, ms: 0.5 } };
const ML = { 1: ['px', 'pz', 'py'], 2: ['dxy', 'dyz', 'dz²', 'dxz', 'dx²−y²'] }; // quy ước minh họa ml → hình dạng
const name = () => element(st.z).sym + chargeText(st.q);
const conf = () => configure(st.z, st.q);
const half = (x) => (x > 0 ? '+½' : '−½');

function quantumHTML(m) {
  const q = st.quantum, r = checkQuantum(q.n, q.l, q.ml, q.ms);
  const pick = (k, list, fmt = String) => `<label>${k === 'ms' ? 'm<sub>s</sub>' : k === 'ml' ? 'm<sub>l</sub>' : k} <select data-q="${k}" aria-label="${k}">${list.map((v) => `<option value="${v}" ${q[k] === v ? 'selected' : ''}>${fmt(v)}</option>`).join('')}</select></label>`;
  return `<h3>${m.t('Bẫy bộ 4 số lượng tử', 'Quantum-number trap')}</h3><div class="al-chips">${pick('n', [1, 2, 3, 4])}${pick('l', [0, 1, 2, 3])}${pick('ml', [-3, -2, -1, 0, 1, 2, 3])}${pick('ms', [0.5, -0.5, 0, 1], (v) => (Math.abs(v) === 0.5 ? half(v) : String(v)))}</div>
    <p role="status"><span class="al-badge ${r.ok ? '' : 'is-warn'}">${r.ok ? '✓ Hợp lệ · Valid' : '✗ Không tồn tại · Invalid'}</span></p><p>${m.t(r.vi, r.en)}</p>`;
}
function ieHTML(m) {
  const e = element(st.z), ie = e.ie, main = e.z <= 2 || e.z <= 20 || e.z >= 31;
  const k = e.z > 2 && main ? bigJump(ie) : 0, W = 480, H = 190, step = (W - 10) / ie.length, max = Math.log10(Math.max(...ie)), min = Math.log10(300);
  const bars = ie.map((v, i) => { const h = ((Math.log10(v) - min) / (max - min)) * (H - 52) + 6, x = 5 + i * step, gone = st.q > i; return `<rect x="${x + 4}" y="${H - 30 - h}" width="${step - 8}" height="${h}" rx="4" fill="${k && i < k ? '#E8862E' : '#3E8BE8'}" fill-opacity="${gone ? 0.35 : 1}"/><text x="${x + step / 2}" y="${H - 34 - h}" text-anchor="middle">${v >= 10000 ? `${Math.round(v / 1000)}k` : v}</text><text x="${x + step / 2}" y="${H - 16}" text-anchor="middle">IE${i + 1}</text>`; }).join('');
  const jump = k ? `<line x1="${5 + k * step}" x2="${5 + k * step}" y1="6" y2="${H - 30}" stroke="#DC2626" stroke-width="2" stroke-dasharray="5 4"/>` : '';
  const text = k ? m.t(`Bước nhảy lớn sau IE${k} (×${(ie[k] / ie[k - 1]).toFixed(1)}): ${k} electron lớp ngoài cùng, electron thứ ${k + 1} thuộc lớp trong.`, `Big jump after IE${k} (×${(ie[k] / ie[k - 1]).toFixed(1)}): ${k} outer-shell electron(s); number ${k + 1} comes from an inner shell.`)
    : e.z <= 2 ? m.t('Chỉ có một lớp electron nên không có bước nhảy giữa các lớp.', 'Only one shell, so there is no inter-shell jump.')
      : m.t('Kim loại chuyển tiếp: 4s và 3d gần năng lượng nên IE tăng khá đều, không đọc số electron hóa trị từ một bước nhảy.', 'Transition metal: 4s and 3d are close in energy, so IEs rise smoothly with no single diagnostic jump.');
  return `<h3>${m.t(`Năng lượng ion hóa liên tiếp của ${e.sym}`, `Successive ionisation energies of ${e.sym}`)} <small>kJ/mol · thang log</small></h3><div class="al-ie"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="IE của ${e.sym}: ${ie.join(', ')}">${bars}${jump}</svg></div><p>${text}</p>${st.q > 0 ? `<p><small>Cột mờ: các electron đã bị tách để tạo ${name()} · faded bars are already removed.</small></p>` : ''}`;
}
function isotopeHTML(m) {
  const e = element(st.z), main = e.iso.filter(([, p]) => p >= 0.5), two = main.length === 2;
  let iso = e.iso;
  if (two) { const heavy = st.heavy ?? Math.round(main[1][1]); iso = [[main[0][0], 100 - heavy], [main[1][0], heavy]]; }
  const avg = massNumberAverage(iso), base = iso.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const terms = iso.filter(([a, p]) => a !== base && p >= 0.5).map(([a, p]) => `${a > base ? '+' : '−'} ${Math.abs(a - base)} × ${+(p / 100).toFixed(3)}`).join(' ');
  return `<h3>${m.t('Đồng vị và A<sub>r</sub> trung bình', 'Isotopes and relative atomic mass')}</h3><div class="al-chips">${e.iso.map(([a, p]) => `<span class="al-badge"><sup>${a}</sup>${e.sym} · ${p ? `${p}%` : 'vết · trace'}</span>`).join('')}</div>
    ${two ? `<label class="h3-range" style="display:block"><span><span>% <sup>${main[1][0]}</sup>${e.sym}</span><output>${iso[1][1]}%</output></span><input type="range" min="0" max="100" step="1" value="${iso[1][1]}" data-heavy aria-label="Phần trăm đồng vị nặng"></label>` : ''}
    <p class="al-config">A<sub>r</sub> ≈ ${terms ? `${base} ${terms} = ${avg.toFixed(2)}` : base}</p><p>${m.t(`Nhẩm: lấy đồng vị phổ biến nhất làm mốc rồi cộng (hiệu số khối × tỉ lệ). Giá trị bảng tuần hoàn: ${e.ar} (lệch nhẹ vì số khối chỉ xấp xỉ khối lượng đồng vị).`, `Mental method: start from the commonest isotope, add (mass difference × fraction). Table value: ${e.ar} (small gaps arise because mass numbers only approximate isotopic masses).`)}</p>`;
}
function orbitalChips() {
  const occ = conf().occ;
  return [['1s', '1s'], ['s', '2s+'], ['px', 'pₓ'], ['py', 'p_y'], ['pz', 'p_z'], ['dxy', 'd_xy'], ['dxz', 'd_xz'], ['dyz', 'd_yz'], ['dx²−y²', 'd x²−y²'], ['dz²', 'd z²']]
    .map(([k, t]) => { const used = Object.keys(occ).some((s) => (k === '1s' ? s === '1s' : k === 's' ? s[1] === 's' && s !== '1s' : s[1] === k[0])); return `<button type="button" data-orb="${k}" aria-pressed="${st.orb === k}">${t}${used ? ' ●' : ''}</button>`; }).join('');
}
function render(m) {
  const e = element(st.z), c = conf(), occ = c.occ, transition = e.z >= 21 && e.z <= 30;
  m.$('[data-slot=pick]').innerHTML = `<div class="al-chips">${QUICK.map((s) => `<button type="button" data-z="${bySym(s).z}" aria-pressed="${e.sym === s}">${s}</button>`).join('')}<select data-zsel aria-label="Chọn nguyên tố Z 1 đến 36">${ELEMENTS.map((x) => `<option value="${x.z}" ${x.z === st.z ? 'selected' : ''}>${x.z} · ${x.sym} · ${m.lang === 'en' ? x.en : x.vi}</option>`).join('')}</select></div>
    <div class="al-chips" role="group" aria-label="Điện tích ion"><span>${m.i('Điện tích', 'Charge')}</span>${[-3, -2, -1, 0, 1, 2, 3].map((q) => `<button type="button" data-charge="${q}" aria-pressed="${q === st.q}" ${e.z - q < 0 ? 'disabled' : ''}>${q > 0 ? `+${q}` : q}</button>`).join('')}</div>`;
  const badges = [];
  if (c.dBlockCation) badges.push(`<span class="al-badge is-warn">${m.t('Cation kim loại chuyển tiếp: mất 4s TRƯỚC 3d', 'Transition-metal cation: 4s is removed BEFORE 3d')}</span>`);
  if (c.exception) badges.push(`<span class="al-badge is-warn">${m.t(`Ngoại lệ ${e.sym}: 3d ${e.z === 24 ? 'bán bão hòa' : 'bão hòa'} bền hơn 4s²`, `${e.sym} exception: ${e.z === 24 ? 'half-filled' : 'full'} 3d beats 4s²`)}</span>`);
  if (st.q && !e.common.includes(st.q)) badges.push(`<span class="al-badge">${m.t('Ion giả định: không phải ion bền thường gặp, chỉ để luyện quy tắc', 'Hypothetical ion: not a common stable ion, for practice only')}</span>`);
  m.$('[data-slot=config]').innerHTML = `<h3>${name()} · ${m.lang === 'en' ? e.en : e.vi} <small>Z = ${e.z} · p = ${e.z} · e⁻ = ${c.electrons} · ${m.i('e độc thân', 'unpaired')} = ${unpaired(occ)}</small></h3>
    <p class="al-config">${shorthand(occ, !!st.q)}</p><p>Aufbau: <span class="al-config" style="font-size:14px">${fillingText(occ)}</span></p><p>${m.i('Lớp', 'Shells')}: ${shells(occ).map((n, i) => `${'KLMNO'[i]} ${n}`).join(' · ') || '—'}</p>${badges.join('')}`;
  const sel = st.box;
  m.$('[data-slot=boxes]').innerHTML = `<h3>${m.t('Sơ đồ ô obitan (Hund, Pauli)', 'Orbital box diagram (Hund, Pauli)')}</h3><div class="al-boxes">${ORDER.filter((s) => occ[s]).map((s) => `<div class="al-sub"><div>${boxes(s, occ[s]).map((b) => `<button type="button" data-box="${s}:${b.ml}" aria-pressed="${!!sel && sel.sub === s && sel.ml === b.ml}" aria-label="${s} ml ${b.ml}: ${b.spins.length} electron">${b.spins.map((x) => (x > 0 ? '↑' : '↓')).join('')}</button>`).join('')}</div>${s}</div>`).join('') || '<p>0 electron</p>'}</div>
    <p role="status">${sel && occ[sel.sub] ? boxes(sel.sub, occ[sel.sub]).filter((b) => b.ml === sel.ml).map((b) => (b.spins.length ? b.spins.map((s) => `<span class="al-badge">${s > 0 ? '↑' : '↓'} n = ${b.n}, l = ${b.l}, m<sub>l</sub> = ${b.ml}, m<sub>s</sub> = ${half(s)}</span>`).join('') : m.t('Ô trống: obitan tồn tại nhưng chưa có electron.', 'Empty box: the orbital exists but holds no electron.'))).join('') : m.t('Bấm một ô để xem 4 số lượng tử.', 'Tap a box to read its four quantum numbers.')}</p>`;
  m.$('[data-slot=quantum]').innerHTML = quantumHTML(m);
  m.$('[data-slot=ie]').innerHTML = ieHTML(m);
  m.$('[data-slot=iso]').innerHTML = isotopeHTML(m);
  m.$('[data-slot=views]').innerHTML = `<div class="h3-seg" role="group" aria-label="Kiểu mô hình"><button type="button" data-view="bohr" aria-pressed="${st.view === 'bohr'}">${m.t('Mô hình Bohr', 'Bohr shells')}</button><button type="button" data-view="orbital" aria-pressed="${st.view === 'orbital'}">${m.t('Obitan 3D', 'Orbital lobes')}</button></div>${st.view === 'orbital' ? `<div class="al-chips">${orbitalChips()}</div>` : ''}`;
  m.$('[data-slot=note]').innerHTML = st.view === 'bohr' ? m.t('Bohr chỉ cho biết số electron mỗi lớp; electron không chạy trên quỹ đạo tròn thật.', 'The Bohr picture only counts electrons per shell; electrons do not orbit in circles.')
    : `<span style="color:${PHASE[0]}">●</span> / <span style="color:${PHASE[1]}">●</span> ${m.t('hai màu là hai pha của hàm sóng, không phải điện tích. ● trên nút: phân lớp loại này có electron. Hình minh họa, bỏ bớt nút xuyên tâm; ml = ±1, ±2 thực ra là tổ hợp của các obitan này.', 'colours are wavefunction phases, not charges. ● marks an occupied type. Schematic shapes, radial nodes simplified; ml = ±1, ±2 are really combinations of these.')}`;
}
function anki() {
  const tag = (t) => `IMAT Chemistry Atom ${t}`, rows = [];
  for (const [s, q] of [['Cr', 0], ['Cu', 0], ['Fe', 2], ['Fe', 3], ['Cu', 1], ['Cu', 2], ['Mn', 2], ['Zn', 2], ['Cl', -1], ['O', -2]]) {
    const e = bySym(s), c = configure(e.z, q);
    rows.push([`Cấu hình electron của ${s}${chargeText(q)} (Z = ${e.z})?<br><i>Electron configuration?</i>`, `${shorthand(c.occ, !!q)}<br>${unpaired(c.occ)} e độc thân / unpaired`, tag('config')]);
  }
  for (const s of ['B', 'C', 'Cl', 'Cu']) { const e = bySym(s), main = e.iso.filter(([, p]) => p >= 0.5); rows.push([`A_r của ${s} với ${main.map(([a, p]) => `<sup>${a}</sup>${s} ${p}%`).join(', ')}?`, `≈ ${massNumberAverage(main).toFixed(2)}`, tag('isotope')]); }
  const e = element(st.z);
  rows.push([`IE liên tiếp của ${e.sym}: ${e.ie.join(' · ')} kJ/mol. Bước nhảy lớn nói gì?`, e.z > 2 && !(e.z >= 21 && e.z <= 30) ? `Sau IE${bigJump(e.ie)} → ${bigJump(e.ie)} electron lớp ngoài cùng` : 'Không có bước nhảy lớp đặc trưng', tag('ie')]);
  rows.push(['Bộ (n=2, l=2, ml=0, ms=+½) có hợp lệ không?<br><i>Is it a valid quantum set?</i>', 'Không / No: l ≤ n − 1.', tag('quantum')]);
  rows.push([`⚠️ ${TRAPS.atom[1]}`, TRAPS.atom[0], tag('trap')]);
  rows.push([FEYNMAN.atom.q.join('<br>'), FEYNMAN.atom.a.join('<br>'), tag('feynman')]);
  return rows;
}
function set(z, q) {
  if (z !== st.z) st.heavy = null;
  st.z = z; st.q = Math.min(q, z); st.box = null;
}
function onClick(d, m) {
  if (d.z) set(Number(d.z), st.q);
  else if (d.charge) set(st.z, Number(d.charge));
  else if (d.view) st.view = d.view;
  else if (d.orb) st.orb = d.orb;
  else if (d.box) { const [sub, ml] = d.box.split(':'); st.box = { sub, ml: Number(ml) }; const l = L.indexOf(sub[1]); st.orb = l === 0 ? (sub === '1s' ? '1s' : 's') : ML[l][Number(ml) + l]; st.view = 'orbital'; }
  else return;
  m.refresh();
}
function onChange(el, m) {
  if (el.dataset.q) st.quantum[el.dataset.q] = Number(el.value);
  else if (el.hasAttribute('data-zsel')) set(Number(el.value), st.q);
  else if (el.hasAttribute('data-heavy')) st.heavy = Number(el.value);
  else return;
  const kind = el.type === 'range';
  m.refresh();
  if (kind) m.root.querySelector('[data-heavy]')?.focus({ preventScroll: true });
}
export function atomMode() {
  const m = createMode({
    title: 'Cấu tạo nguyên tử, Ion & Obitan 3D', en: 'Atoms, Ions & Orbitals', trap: TRAPS.atom, feynman: FEYNMAN.atom, anki, ankiName: 'imat-atom-orbitals.tsv', render, onClick, onChange,
    scene: () => {
      const e = element(st.z), sh = shells(conf().occ);
      return st.view === 'bohr' ? { key: `bohr ${name()}`, make: (s) => s.bohr(sh.length ? sh : [], name()), flat: () => flatBohr(sh, name()) }
        : { key: `orbital ${st.orb in LOBES ? st.orb : e.sym}`, make: (s) => s.orbital(st.orb), flat: () => flatOrbital(st.orb) };
    },
    body: `<section class="h3-card" data-slot="pick"></section><div class="al-cols"><div><section class="h3-card"><div data-slot="views"></div>${STAGE}<p data-slot="note"></p></section><section class="h3-card" data-slot="iso"></section><section class="h3-card" data-slot="quantum"></section></div>
      <div><section class="h3-card" data-slot="config"></section><section class="h3-card" data-slot="boxes"></section><section class="h3-card al-ie-card" data-slot="ie"></section></div></div>`
  });
  m.show = (z) => { set(z, 0); m.refresh(); };
  m.state = st;
  return m;
}
