// =============================================================================
// IMAT ARENA — Bio 4.3: HỆ TIÊU HÓA & ENZYME (giải phẫu thật)
// Hai khung nhìn: ống tiêu hóa (đầu cắt dọc giữa, bụng nhìn từ trước) · vi nhung mao.
// Viên thức ăn (tinh bột / protein / lipid) đi theo đúng đường, pH và enzyme theo vị trí.
// Thay module id 'digestive'; dùng lại nội dung chữ của module cũ.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit, A = window.AnatLive;
  if (!DATA || !KIT || !A) { if (window.console) console.warn('[ANATOMY_DATA] Thiếu anatomy-live.js — giữ module Tiêu hóa cũ.'); return; }
  const { clamp, n1, mix, smooth, offset, track, num, part, blend } = A;
  const CARB = '#22C55E', PROT = '#A855F7', FAT = '#FACC15', BILE = '#65A30D', PANC = '#0EA5E9', ACID = '#DC2626', API = 'IMAT_DIGEST';

  // ---------------------------------------------------------------------------
  // 1. ĐƯỜNG ĐI & MÔ HÌNH. s ∈ [0,6): đoạn + vị trí trong đoạn
  // ---------------------------------------------------------------------------
  const SI = [[338, 492], [354, 536], [350, 578], [396, 584], [430, 602], [408, 626], [350, 612], [290, 594], [226, 588], [196, 610], [226, 634], [290, 632], [350, 646], [412, 654], [428, 680], [384, 694], [316, 676], [262, 664], [214, 672], [176, 654], [154, 646]];
  const COL = [[150, 668], [144, 604], [140, 530], [146, 468], [170, 452], [200, 492], [250, 540], [312, 552], [376, 538], [424, 492], [452, 440], [474, 432], [486, 480], [488, 560], [482, 640], [462, 696], [414, 718], [362, 706], [322, 708], [304, 728], [302, 760]];
  const SEG = [
    { en: 'Mouth', vi: 'Miệng', t: track([[206, 93], [236, 85], [272, 81], [298, 96]]), v: 0.3 },
    { en: 'Oesophagus', vi: 'Thực quản', t: track([[298, 96], [307, 120], [308, 160], [305, 222], [304, 282], [328, 318]]), v: 0.42 },
    { en: 'Stomach', vi: 'Dạ dày', t: track([[328, 318], [386, 326], [410, 368], [390, 412], [340, 430], [294, 428]]), v: 0.17 },
    { en: 'Duodenum', vi: 'Tá tràng', t: track([[294, 428], [262, 419], [238, 432], [229, 464], [238, 500], [268, 516], [306, 510], [338, 492]]), v: 0.18 },
    { en: 'Jejunum & ileum', vi: 'Hỗng tràng, hồi tràng', t: track(SI), v: 0.1 },
    { en: 'Large intestine', vi: 'Ruột già', t: track(COL), v: 0.12 }
  ];
  const lin = (pts) => (x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };
  const pH = lin([[0, 6.8], [1.9, 6.8], [2.12, 2], [2.94, 2], [3.12, 6], [3.4, 8], [4, 7.8], [4.5, 7.4], [4.95, 7.6], [5.1, 6], [5.6, 6.6], [6, 7]]);
  // Phần đã thủy phân và đã hấp thu (sơ đồ hóa)
  const DIG = { carb: lin([[0, 0], [0.9, 0.3], [2.1, 0.35], [3.1, 0.35], [3.95, 0.8], [4.5, 1], [6, 1]]), prot: lin([[0, 0], [2, 0], [2.9, 0.25], [3.1, 0.25], [3.95, 0.78], [4.55, 1], [6, 1]]), fat: lin([[0, 0], [2, 0], [2.9, 0.08], [3.15, 0.1], [3.95, 0.86], [4.4, 1], [6, 1]]) };
  const ABS = { carb: lin([[0, 0], [4.05, 0], [4.7, 0.97], [6, 0.97]]), prot: lin([[0, 0], [4.05, 0], [4.7, 0.96], [6, 0.96]]), fat: lin([[0, 0], [4.05, 0], [4.8, 0.95], [6, 0.95]]) };
  const MACRO = {
    carb: { name: 'Carbohydrate · Tinh bột', color: CARB, forms: ['Starch · Tinh bột', 'Maltose', 'Glucose'], enz: ['Salivary amylase · Amylase nước bọt', 'Không có (chỉ nhu động)', 'Amylase bất hoạt (pH 2)', 'Pancreatic amylase · Amylase tụy', 'Maltase, sucrase, lactase (diềm bàn chải)', 'Không có · vi khuẩn lên men chất xơ'], abs: 'Glucose → mao mạch → tĩnh mạch cửa → gan' },
    prot: { name: 'Protein', color: PROT, forms: ['Protein', 'Peptide', 'Amino acid'], enz: ['Không có', 'Không có (chỉ nhu động)', 'Pepsin (từ pepsinogen + HCl)', 'Trypsin, chymotrypsin', 'Peptidase (diềm bàn chải)', 'Không có'], abs: 'Amino acid → mao mạch → tĩnh mạch cửa → gan' },
    fat: { name: 'Lipid · Chất béo', color: FAT, forms: ['Fat globule · Giọt mỡ lớn', 'Micelle · Giọt nhũ tương', 'Fatty acid + monoglyceride'], enz: ['Gần như không', 'Không có (chỉ nhu động)', 'Gastric lipase (rất ít)', 'Muối mật nhũ tương hóa + Lipase tụy', 'Lipase tụy (tiếp tục)', 'Không có'], abs: 'Chylomicron → mạch bạch huyết → ống ngực → máu' }
  };

  // ---------------------------------------------------------------------------
  // 2. HÌNH ỐNG TIÊU HÓA
  // ---------------------------------------------------------------------------
  const D = (t, k) => smooth(t.pts.filter((_, i) => i % (k || 3) === 0 || i === t.pts.length - 1));
  const STOM = [[318, 306], [334, 312], [350, 290], [390, 282], [430, 302], [448, 348], [440, 396], [408, 436], [356, 454], [314, 448], [284, 441], [283, 416], [312, 413], [342, 402], [358, 378], [354, 350], [336, 334], [312, 326]];
  function stomach(t, act) { // sóng nhu động chạy dọc bờ cong lớn về phía môn vị
    const c = [382, 372], pts = STOM.map((p, i) => { const w = i >= 5 && i <= 9 ? 9 * act * Math.max(0, Math.sin(t * 2.4 - i * 1.15)) : i >= 12 && i <= 15 ? 4 * act * Math.max(0, Math.sin(t * 2.4 - (20 - i) * 1.15)) : 0, l = Math.hypot(c[0] - p[0], c[1] - p[1]); return [p[0] + ((c[0] - p[0]) / l) * w, p[1] + ((c[1] - p[1]) / l) * w]; });
    const out = offset(pts, 1, true)[5][0] < pts[5][0] ? 1 : -1, inn = offset(pts, 9 * out, true);
    inn[0] = [321, 304]; inn[1] = [334, 318]; inn[17] = [314, 318]; inn[10] = [283, 434]; inn[11] = [283, 423];
    return { wall: smooth(pts, true), lumen: smooth(inn, true), pool: smooth([...inn.slice(5, 14), [366, 372], [404, 366]], true), rugae: [16, 27].map((k) => smooth(offset(pts, k * out, true).slice(3, 10))).join('') };
  }
  const HAUSTRA = Array.from({ length: Math.floor(SEG[5].t.total / 25) }, (_, i) => SEG[5].t.at((i * 25 + 8) / SEG[5].t.total));
  const lobes = (list, cls) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`).join('');
  const PAROTID = [[330, 74, 9], [342, 82, 10], [334, 92, 10], [346, 98, 9], [338, 108, 8], [328, 84, 8]], SUBM = [[272, 137, 7], [282, 141, 7], [276, 146, 6]], SUBL = [[238, 121, 5], [247, 125, 5.5], [257, 127, 5]];
  const SPLIT = (r) => `<path class="dg-hex" d="M0 ${-r}L${n1(r * 0.87)} ${-r / 2}V${r / 2}L0 ${r}L${n1(-r * 0.87)} ${r / 2}V${-r / 2}Z"/>`;
  const at = (x, y, inner, extra) => `<g transform="translate(${x} ${y})${extra || ''}">${inner}</g>`;
  // Ba dạng của mỗi chất: phân tử lớn → trung gian → đơn phân
  const AA = ['#A855F7', '#EC4899', '#6366F1', '#C084FC'], aa = (i) => `<circle r="4" fill="${AA[i % 4]}" class="dg-mol"/>`;
  const FORM = {
    carb: [[-10.5, -3.5, 3.5, 10.5].map((x) => at(x, 0, SPLIT(4.2))).join(''), at(-3.6, 0, SPLIT(4.2)) + at(3.6, 0, SPLIT(4.2)), SPLIT(4.6)],
    prot: [[[-13, 0], [-7, -4], [-1, 0], [5, 4], [11, 0]].map(([x, y], i) => at(x, y, aa(i))).join(''), at(-3.6, 0, aa(1)) + at(3.6, 0, aa(2)), aa(0)],
    fat: ['<circle r="9.5" class="dg-fat"/><circle cx="-3" cy="-3" r="2.4" fill="#fff" opacity=".6"/>', `<circle r="5" class="dg-fat"/>${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${n1(6.6 * Math.cos(a * 0.01745))}" cy="${n1(6.6 * Math.sin(a * 0.01745))}" r="1.7" class="dg-salt"/>`).join('')}`, '<circle cx="-5" r="3" class="dg-fat"/><path class="dg-tail" d="M-2 0q2 -4 4 0t4 0t3 0"/>']
  };
  const glyph = (m) => `<g>${FORM[m].map((f) => `<g>${f}</g>`).join('')}</g>`;
  const COUNT = 18, KINDS = ['carb', 'prot', 'fat'], R0 = A.rng(17), SEED = Array.from({ length: 60 }, () => ({ a: R0() * 6.28, r: Math.sqrt(R0()), h: R0(), k: R0() }));

  function tractSvg(quiz) {
    const kp = (k, c) => `<path data-k="${k}" class="${c}"/>`, sm = SEG[4].t, du = SEG[3].t, oe = 'M299 100C306 116 309 136 308 160C307 200 304 240 304 280C305 300 314 310 326 316';
    return `<path class="dg-skin" d="M236 -10C222 14 226 30 218 44C210 54 196 62 198 68C200 73 210 72 211 78C206 81 203 85 208 90C203 94 204 99 210 102C206 110 212 126 226 130C246 134 262 138 266 152C270 176 262 192 236 202C180 214 104 214 78 262C52 330 72 420 78 500C82 600 66 680 62 770H538C534 680 518 600 522 500C528 420 548 330 522 262C496 214 420 214 372 202C350 194 350 160 358 136C384 110 394 60 384 -10Z"/>
      <g pointer-events="none"><path class="dg-bone" d="M216 74C236 68 262 66 284 70L284 75C262 73 238 76 218 80Z"/><path class="dg-nasal" d="M210 62C232 50 272 44 296 56C300 62 300 68 298 72C270 62 236 64 212 71Z"/><path class="dg-trachea" d="M292 138C294 160 291 190 290 214"/></g>
      ${part('mouth', '<path class="dg-oral hlf" d="M208 90C226 80 258 74 290 76C304 82 306 104 302 118C290 122 262 122 240 116C226 112 214 104 210 100Z"/><path class="dg-tongue" d="M222 104C226 92 246 86 268 90C290 94 300 108 298 124C280 130 246 128 230 118C224 114 221 110 222 104Z"/><path class="dg-tooth" d="M212 81h7v9q-3.5 4 -7 0ZM213 98h7v8h-7Z"/><path class="dg-palate" d="M284 72C294 74 298 82 295 92"/>')}
      ${part('salivary', lobes(PAROTID, 'dg-gland hl') + lobes(SUBM, 'dg-gland hl') + lobes(SUBL, 'dg-gland hl') + '<path class="dg-duct" d="M326 82C306 70 268 76 246 82"/>')}
      <path class="dg-cavity" d="M88 306C150 268 240 262 300 280C360 264 450 268 512 306C500 400 508 560 502 700C440 760 160 760 100 700C92 560 100 400 88 306Z"/>
      ${part('esophagus', `<path class="dg-oew hl" d="${oe}"/><path class="dg-oel" d="${oe}"/>`)}
      ${part('epiglottis', '<path class="al-hit" stroke-width="16" d="M296 112C290 118 290 128 296 136"/><path class="dg-epi hl" d="M296 110C289 116 288 126 295 134"/>')}
      <path class="dg-dia" d="M88 306C150 268 240 262 298 280M312 280C360 264 450 268 512 306" pointer-events="none"/>
      ${part('bile_duct', '<path class="al-hit" stroke-width="18" d="M250 366C252 390 258 420 256 446C254 464 248 474 238 478"/><path class="dg-bdw hl" d="M250 366C252 390 258 420 256 446C254 464 248 474 238 478M216 398C228 392 240 396 253 408"/><path class="dg-bd" d="M250 366C252 390 258 420 256 446C254 464 248 474 238 478M216 398C228 392 240 396 253 408"/>')}
      ${part('pancreas', '<path class="dg-panc hl" d="M246 466C250 446 270 444 290 452C330 462 380 452 424 430C444 424 456 432 450 446C436 466 392 480 336 486C300 490 284 506 264 502C246 498 242 482 246 466Z"/><path class="dg-lob" d="M286 458q6 14 -4 32M318 461q8 12 0 24M350 460q8 10 2 24M382 452q8 10 4 24M414 440q8 10 4 24"/><path class="dg-pd" d="M440 438C390 464 320 472 270 478L240 479"/>')}
      ${part('small_int', `<path class="dg-siw hl" d="${D(sm)}"/><path class="dg-si" d="${D(sm)}"/><path class="dg-fold" d="${D(sm)}"/>`)}
      ${part('liver', '<path class="dg-liver hl" d="M108 344C108 306 140 288 190 284C250 280 316 288 360 306C360 322 330 332 300 346C272 360 250 382 214 392C170 404 128 408 114 390C106 376 106 360 108 344Z"/><path class="dg-falc" d="M272 286C266 312 262 340 262 366"/>')}
      ${part('gallbladder', '<g data-gb><path class="dg-gall hl" d="M216 380C230 386 232 408 224 424C216 438 200 436 196 422C192 404 200 380 216 380Z"/></g>')}
      ${part('duodenum', `<path class="dg-duw hl" d="${D(du)}"/><path class="dg-si" d="${D(du)}"/><path class="dg-fold" d="${D(du)}"/><circle cx="240" cy="479" r="4.6" class="dg-vater"/>`)}
      ${part('stomach', `${kp('wall', 'dg-stw hl')}${kp('lumen', 'dg-stl')}${kp('pool', 'dg-pool')}${kp('rugae', 'dg-rug')}`)}
      ${part('pylorus', '<path class="dg-pyl hl" d="M291 410C286 418 286 438 291 447"/><path class="al-hit" stroke-width="20" d="M291 410C286 418 286 438 291 447"/>')}
      ${part('colon', `${HAUSTRA.map((p) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="21" class="dg-hau hl"/>`).join('')}<path class="dg-colf" d="${D(SEG[5].t)}"/>${HAUSTRA.map((p) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="19.6" class="dg-hauf"/>`).join('')}<path class="dg-taenia" d="${D(SEG[5].t)}"/>`)}
      ${part('caecum', '<path class="dg-appw hl" d="M150 684C148 706 160 722 178 716"/><path class="dg-app" d="M150 684C148 706 160 722 178 716"/><circle cx="150" cy="670" r="22" class="dg-hau hl"/><circle cx="150" cy="670" r="20.6" class="dg-hauf"/><path class="dg-icv" d="M166 640C158 644 158 654 166 658"/>')}
      ${part('rectum', '<path class="dg-rectw hl" d="M306 722C300 736 302 750 302 770"/><path class="dg-rect" d="M306 722C300 736 302 750 302 770"/>')}
      <g data-juice pointer-events="none">${`<g class="dg-juice">${'<circle r="3.6"/>'.repeat(24)}</g>`}</g>
      <g data-chyme pointer-events="none">${'<ellipse rx="11" ry="8.5" class="dg-chyme"/>'.repeat(6)}</g>
      <g data-food pointer-events="none">${Array.from({ length: COUNT }, (_, i) => glyph(KINDS[i % 3])).join('')}</g>
      <circle data-mark r="21" class="dg-mark" pointer-events="none"/>
      ${quiz ? '' : `<g class="dg-zoom" role="button" tabindex="0" aria-label="Phóng to vi nhung mao" onclick="${API}.setView('villus')" onkeydown="if(event.key==='Enter')${API}.setView('villus')"><circle cx="292" cy="626" r="25"/><path d="M310 644L328 662"/></g>`}`;
  }

  // ---------------------------------------------------------------------------
  // 3. HÌNH VI NHUNG MAO
  // ---------------------------------------------------------------------------
  const VIL = [[206, 660], [204, 560], [206, 440], [202, 320], [206, 210], [226, 130], [266, 92], [300, 84], [334, 92], [374, 130], [394, 210], [398, 320], [394, 440], [396, 560], [394, 660]];
  const VT = track(VIL), LUM = offset(VIL, 1)[3][0] < VIL[3][0] ? 1 : -1; // phía lòng ruột
  const line = (d) => smooth(offset(VT.pts, d * LUM).filter((_, i) => i % 3 === 0 || i === VT.pts.length - 1));
  const vAt = (u, d) => { const p = VT.at(u), a = (p[2] * Math.PI) / 180; return [p[0] + Math.sin(a) * d * LUM, p[1] - Math.cos(a) * d * LUM, p[2]]; };
  const NEIGH = [[[-20, 200], [40, 214], [74, 270], [84, 360], [84, 470], [92, 560], [118, 612], [150, 612], [172, 560], [176, 480]], [[620, 200], [560, 214], [526, 270], [516, 360], [516, 470], [508, 560], [482, 612], [450, 612], [428, 560], [424, 480]]];
  const ART = track([[254, 670], [252, 560], [250, 440], [250, 320], [254, 220], [272, 160], [300, 142], [328, 160], [346, 220], [350, 320], [350, 440], [348, 560], [346, 670]]), LAC = track([[300, 210], [300, 330], [302, 460], [300, 670]]);
  const NET = [220, 280, 340, 400, 460, 520].map((y, i) => `M251 ${y}C262 ${y + (i % 2 ? 14 : -10)} 274 ${y + 4} 280 ${y - 6}M349 ${y}C338 ${y + (i % 2 ? -10 : 14)} 326 ${y - 4} 320 ${y + 6}M251 ${y}C240 ${y + 20} 240 ${y + 36} 251 ${y + 50}M349 ${y}C360 ${y + 20} 360 ${y + 36} 349 ${y + 50}`).join('');
  const goblet = (u) => { const p = vAt(u, 0); return `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(p[2] + (LUM > 0 ? 0 : 180))})"><path class="dg-gob hl" d="M-4 18C-13 6 -12 -10 -5 -17H5C12 -10 13 6 4 18Z"/><path class="dg-mucus" d="M-4 -17C-6 -24 6 -24 4 -17"/><rect x="-13" y="-20" width="26" height="42" class="al-hitf"/></g>`; };
  const FLUX = Array.from({ length: 30 }, (_, i) => ({ u: 0.12 + 0.76 * (((i * 0.618) + 0.05) % 1), ph: (i * 0.381) % 1, m: KINDS[i % 3] }));
  function villusSvg() {
    return `<g clip-path="url(#dg-lens)"><rect x="30" y="0" width="540" height="650" class="dg-lum"/>
      ${part('crypt', NEIGH.map((n) => `<path class="dg-core" d="${smooth(n)}L${n[0][0]} 700L${n[9][0]} 700Z" opacity=".001"/>`).join('') + '<path class="dg-core" d="M-20 212C40 220 64 280 70 380C72 500 80 600 120 632C150 640 176 616 186 560L206 660V700H-20ZM620 212C560 220 536 280 530 380C528 500 520 600 480 632C450 640 424 616 414 560L394 660V700H620Z"/>' + NEIGH.map((n) => `<path class="dg-epo hl" d="${smooth(n)}"/><path class="dg-ep" d="${smooth(n)}"/><path class="dg-epw" d="${smooth(n)}"/>`).join(''))}
      ${part('villus', `<path class="dg-core hlf" d="${smooth(VIL)}Z"/><g pointer-events="none"><path class="dg-smooth" d="M278 650C276 520 274 400 280 260M322 650C326 520 326 400 320 260"/></g>`)}
      ${part('epithelium', `<path class="dg-epo hl" d="${line(0)}"/><path class="dg-ep" d="${line(0)}"/><path class="dg-epw" d="${line(0)}"/><path class="dg-epn" d="${line(-7)}"/>`)}
      ${part('microvilli', `<path class="al-hit" stroke-width="16" d="${line(20)}"/><path class="dg-brush hl" d="${line(20)}"/>`)}
      ${part('goblet', [0.2, 0.36, 0.63, 0.78].map(goblet).join(''))}
      ${part('capillary', `<path class="al-hit" stroke-width="16" d="${D(ART)}"/><path class="dg-net" d="${NET}"/><path class="dg-cap hl" stroke="url(#dg-cg)" d="${D(ART)}"/>`)}
      ${part('lacteal', '<path class="dg-lac hl" d="M286 700V232C284 200 316 200 314 232V700Z"/><path class="dg-lacv" d="M286 420C294 426 298 432 300 440C302 432 306 426 314 420M286 560C294 566 298 572 300 580C302 572 306 566 314 560"/>')}
      <g data-vblood pointer-events="none">${'<ellipse rx="5" ry="3.4" class="dg-rbc"/>'.repeat(20)}</g>
      <g data-lymph pointer-events="none">${'<g><circle r="6" class="dg-fat"/><circle r="8" class="dg-chy"/></g>'.repeat(9)}</g>
      <g data-flux pointer-events="none">${FLUX.map((f) => glyph(f.m)).join('')}</g></g><rect x="30" y="2" width="540" height="646" rx="26" class="dg-frame"/>`;
  }

  const VIEWS = [['tract', 'GI tract', 'Ống tiêu hóa'], ['villus', 'Villus', 'Vi nhung mao (phóng to)']];
  const LABELS = {
    tract: [
      ['s', 60, 'Oral cavity & tongue', 'Khoang miệng, lưỡi', [226, 100]], ['s', 150, 'Epiglottis', 'Nắp thanh môn', [291, 124]], ['s', 250, 'Oesophagus', 'Thực quản', [300, 236]], ['s', 330, 'Liver', 'Gan', [130, 336]], ['s', 412, 'Gallbladder', 'Túi mật', [202, 414]], ['s', 492, 'Duodenum', 'Tá tràng', [226, 474]], ['s', 570, 'Ascending colon', 'Đại tràng lên', [128, 566]], ['s', 660, 'Caecum & appendix', 'Manh tràng, ruột thừa', [146, 690]],
      ['e', 80, 'Salivary glands', 'Tuyến nước bọt', [344, 92]], ['e', 270, 'Diaphragm', 'Cơ hoành', [430, 276]], ['e', 344, 'Stomach', 'Dạ dày', [440, 350]], ['e', 420, 'Pyloric sphincter', 'Cơ thắt môn vị', [290, 438]], ['e', 492, 'Pancreas', 'Tụy', [410, 456]], ['e', 566, 'Descending colon', 'Đại tràng xuống', [496, 560]], ['e', 640, 'Jejunum & ileum', 'Hỗng tràng, hồi tràng', [422, 656]], ['e', 726, 'Rectum', 'Trực tràng', [310, 740]]
    ],
    villus: [
      ['s', 70, 'Intestinal lumen', 'Lòng ruột', [110, 90]], ['s', 160, 'Microvilli', 'Diềm bàn chải', [204, 146]], ['s', 260, 'Enterocyte', 'Tế bào hấp thu', [204, 270]], ['s', 370, 'Goblet cell', 'Tế bào đài (tiết nhầy)', [206, 411]], ['s', 470, 'Arteriole', 'Tiểu động mạch', [250, 470]], ['s', 600, 'Crypt', 'Hốc ruột', [134, 612]],
      ['e', 160, 'Capillary network', 'Mạng mao mạch', [340, 200]], ['e', 260, 'Lacteal', 'Mạch bạch huyết', [310, 280]], ['e', 370, 'To hepatic portal vein', 'Về tĩnh mạch cửa gan', [350, 400]], ['e', 480, 'To thoracic duct', 'Về ống ngực', [306, 520]], ['e', 600, 'Neighbouring villus', 'Vi nhung mao kế bên', [540, 480]]
    ]
  };

  // ---------------------------------------------------------------------------
  // 4. TRẠNG THÁI, SÂN KHẤU, CHUYỂN ĐỘNG
  // ---------------------------------------------------------------------------
  const RANGE = [[0, 1.98], [2, 2.97], [3, 3.98], [4, 4.98], [5, 5.98]];
  const st = { s: 0.2, macro: 'all', trip: false, step: -1, view: 'tract', shown: '', sel: '', t: 0, el: null };
  const run = A.loop({ id: 'digestive', api: API, selector: '.dg-stage', bind, frame });
  const slot = (x) => ((x % 1) + 1) % 1, fade = (u) => clamp(Math.min(u / 0.1, (1 - u) / 0.12), 0, 1);
  const lead = () => (st.macro === 'all' ? ['carb', 'carb', 'prot', 'fat', 'carb', 'carb'][Math.floor(st.s)] : st.macro);

  function stage(ctx) {
    const sel = KIT.state.selectedPart, sp = ctx.module.parts[sel];
    if (ctx.stepIdx !== st.step) { st.step = ctx.stepIdx; st.view = st.step === 3 ? 'villus' : 'tract'; st.trip = false; const r = RANGE[st.step]; st.s = run.calm() ? r[0] + (r[1] - r[0]) * [0.18, 0.5, 0.55, 0.45, 0.4][st.step] : r[0]; }
    if (sel !== st.sel) { if (st.sel && sp && sp.view !== st.view) st.view = sp.view; st.sel = sel; }
    const quiz = ctx.isQuiz, view = quiz ? A.quizView(ctx.module) : st.view, tight = A.tight(), big = view === 'villus'; st.shown = view;
    Promise.resolve().then(run.attach);
    const L = LABELS[view].map(([s, y, en, vi, to]) => [s === 's' ? -140 : 740, y, s === 's' ? 'start' : 'end', en, vi, to]);
    return `${quiz ? '' : A.viewTabs(API, VIEWS, view)}
    <svg viewBox="${big ? (tight ? '26 0 548 650' : '-150 0 900 650') : tight ? '56 0 488 756' : '-150 0 900 756'}" class="anat-svg-canvas al-stage dg-stage w-full h-auto select-none" role="group" aria-label="${big ? 'Vi nhung mao cắt dọc: tế bào hấp thu có diềm bàn chải, mao mạch và mạch bạch huyết' : 'Ống tiêu hóa: miệng, thực quản, dạ dày, gan, túi mật, tụy, ruột non và ruột già'}">
      <defs><clipPath id="dg-lens"><rect x="30" y="2" width="540" height="646" rx="26"/></clipPath>
        <linearGradient id="dg-cg" gradientUnits="userSpaceOnUse" x1="252" y1="0" x2="348" y2="0"><stop offset="0" stop-color="#EF4444"/><stop offset="1" stop-color="#2563EB"/></linearGradient>
        <linearGradient id="dg-lg" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="var(--dg-l1)"/><stop offset="1" stop-color="var(--dg-l2)"/></linearGradient></defs>
      ${big ? villusSvg() : tractSvg(quiz)}
      ${tight ? '' : A.labels(L)}
      ${A.quizPins(ctx.module, view)}
    </svg>
    ${quiz ? '' : `<div class="dg-meter" aria-hidden="true"><span>pH</span><div class="dg-scale"><i data-ph></i></div><b data-al-out="ph"></b></div>
    <div class="al-hud">${[['where', 'Location · Vị trí'], ['enz', 'Active enzyme · Enzyme'], ['form', 'Form · Đang ở dạng'], ['absorb', 'Absorbed · Đã hấp thu']].map(([k, n]) => `<div><small>${n}</small><b data-al-out="${k}"></b></div>`).join('')}</div>
    <div class="al-panel"><div class="al-row">${run.button()}<button type="button" class="al-btn" data-dg-trip aria-pressed="${st.trip}" onclick="${API}.trip()">Đi hết ống tiêu hóa</button></div>
    <div class="al-row dg-macro" role="group" aria-label="Chọn chất dinh dưỡng">${[['all', 'All', 'Cả ba'], ['carb', 'Carbs', 'Tinh bột'], ['prot', 'Protein', 'Chất đạm'], ['fat', 'Lipid', 'Chất béo']].map(([id, en, vi]) => `<button type="button" class="al-btn" data-dg-macro="${id}" aria-pressed="${st.macro === id}" onclick="${API}.setMacro('${id}')"><span>${id === 'all' ? '' : `<i style="background:${MACRO[id].color}"></i>`}${en}</span><small>${vi}</small></button>`).join('')}</div>
    ${A.slider({ id: 'dg-pos', out: 'seg', label: 'Food position · Vị trí thức ăn', min: 0, max: 598, value: Math.round(st.s * 100), on: `${API}.scrub(this.value)`, lo: 'Miệng', hi: 'Trực tràng' })}</div>`}`;
  }
  function bind(root, host, set) {
    const kids = (q) => { const g = root.querySelector(q); return g ? Array.from(g.children) : []; };
    const mol = (g) => ({ g, f: Array.from(g.children) });
    st.el = { view: st.shown, root, set, k: Array.from(root.querySelectorAll('[data-k]')), food: kids('[data-food]').map(mol), chyme: kids('[data-chyme]'), juice: kids('.dg-juice'), mark: root.querySelector('[data-mark]'), gb: root.querySelector('[data-gb]'), flux: kids('[data-flux]').map(mol), blood: kids('[data-vblood]'), lymph: kids('[data-lymph]'), ph: host.querySelector('[data-ph]'), scrub: host.querySelector('#dg-pos'), chart: host.querySelector('.dg-chart') };
  }
  const move = (el, x, y, o, r, k) => { el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${r ? ` rotate(${Math.round(r)})` : ''}${k ? ` scale(${k})` : ''}`); el.style.opacity = o.toFixed(2); };
  const show = (m, i) => m.f.forEach((f, j) => { f.style.display = j === i ? '' : 'none'; });
  const pos = (s) => { const c = clamp(s, 0, 5.999), i = Math.floor(c); return SEG[i].t.at(c - i); };
  const wants = (m) => st.macro === 'all' || st.macro === m;

  const JUICE = { saliva: [track([[330, 82], [300, 74], [262, 77], [244, 84]]), track([[248, 124], [240, 116], [236, 106]])], bile: track([[212, 410], [220, 396], [244, 400], [256, 424], [255, 450], [248, 470], [234, 480]]), panc: track([[440, 438], [390, 462], [320, 472], [270, 478], [234, 482]]) };
  function frame(dt) {
    const e = st.el; if (!e || e.view !== st.shown) return false;
    const i = Math.floor(st.s), r = st.trip ? [0, 5.98] : RANGE[st.step];
    st.t += dt; st.s += dt * SEG[i].v * (st.trip ? 1.15 : 1); if (dt && (st.s >= r[1] || st.s < r[0])) st.s = r[0];
    const s = st.s, seg = Math.floor(s), t = st.t;
    if (st.shown === 'tract') {
      const g = stomach(t, seg === 2 ? 1 : 0.25); e.k.forEach((el) => el.setAttribute('d', g[el.dataset.k]));
      e.k.find((el) => el.dataset.k === 'pool').style.opacity = clamp(Math.min((s - 1.95) / 0.2, (3.1 - s) / 0.25), 0, 1).toFixed(2);
      const p = pos(s); move(e.mark, p[0], p[1], seg === 2 ? 0 : 1);
      e.food.forEach((m, j) => {
        const q = SEED[j], kind = KINDS[j % 3], loose = clamp((s - 1.95) / 0.15, 0, 1), base = pos(Math.max(0, s - (seg >= 3 ? q.h * 0.16 : 0))), rad = seg < 2 ? 7 * q.r : seg === 2 ? 6 + 15 * q.r * loose * clamp((2.98 - s) / 0.15, 0.2, 1) : seg === 5 ? 9 * q.r : 5 * q.r;
        const a = q.a + (seg === 2 ? t * (0.6 + q.k) : 0), d = DIG[kind](s) + (q.h - 0.5) * 0.24 * (DIG[kind](s) > 0.02 && DIG[kind](s) < 0.99 ? 1 : 0);
        show(m, d < 0.3 ? 0 : d < 0.93 ? 1 : 2);
        move(m.g, base[0] + Math.cos(a) * rad, base[1] + Math.sin(a) * rad, wants(kind) && ABS[kind](s) < 0.06 + q.k * 0.94 ? 1 : 0, (q.a * 57) + (seg === 2 ? t * 30 : 0), 0.82);
      });
      e.chyme.forEach((el, j) => { const c = pos(Math.max(0, s - (seg < 2 ? 0 : j * 0.03))); move(el, c[0], c[1], seg === 2 ? 0 : seg < 2 ? (j ? 0 : 1) : 0.8, c[2]); el.style.fill = seg < 2 ? '#C98B4A' : seg === 5 ? '#7A4A22' : '#D9A441'; });
      // Dịch tiết đúng nơi, đúng lúc
      const mode = s < 0.98 ? 'saliva' : seg === 2 ? 'acid' : s >= 3 && s < 4.05 ? 'duo' : '';
      e.juice.forEach((el, j) => {
        const u = slot(j / 12 + t * 0.4);
        if (mode === 'saliva') { const q = JUICE.saliva[j % 2].at(u); move(el, q[0], q[1], fade(u)); el.style.fill = '#7DD3FC'; }
        else if (mode === 'acid') { const w = [[436, 338], [440, 376], [420, 414], [380, 440], [344, 438], [364, 366], [360, 300], [402, 296]][j % 8], c = [388, 376]; const q = mix(w, c, u * 0.62); move(el, q[0], q[1], fade(u)); el.style.fill = j % 3 ? ACID : '#F0ABFC'; }
        else if (mode === 'duo') { const q = (j % 2 ? JUICE.bile : JUICE.panc).at(u); move(el, q[0], q[1], fade(u)); el.style.fill = j % 2 ? '#A3E635' : '#38BDF8'; }
        else el.style.opacity = 0;
      });
      const sq = mode === 'duo' ? 0.86 + 0.05 * Math.sin(t * 3) : 1; e.gb.setAttribute('transform', `translate(216 382) scale(${sq.toFixed(3)}) translate(-216 -382)`);
    } else {
      e.blood.forEach((el, j) => { const u = slot(j / 20 + t * 0.08), p = ART.at(u); move(el, p[0], p[1], fade(u), p[2]); });
      e.lymph.forEach((el, j) => { const u = slot(j / 9 + t * 0.07), p = LAC.at(u); move(el, p[0] + Math.sin(j * 2) * 5, p[1], wants('fat') ? fade(u) : 0, 0, 0.9); });
      e.flux.forEach((m, j) => {
        const f = FLUX[j], u = slot(f.ph + t * 0.13), fat = f.m === 'fat', top = vAt(f.u, 96 - 74 * Math.min(1, u / 0.35)), inn = vAt(f.u, -20);
        // Cắt lần cuối ở diềm bàn chải (u ≈ 0,35) rồi qua tế bào vào mao mạch hoặc mạch bạch huyết
        const side = VT.at(f.u)[0] < 300, goal = fat ? [300, clamp(VT.at(f.u)[1] + 40, 236, 600)] : (() => { let best = 0, bd = 1e9; for (let a = 0; a <= 1; a += 0.02) { const q = ART.at(a), dd = Math.hypot(q[0] - inn[0], q[1] - inn[1]); if (dd < bd) { bd = dd; best = q; } } return best; })();
        const p = u < 0.35 ? top : u < 0.7 ? mix(vAt(f.u, 22), inn, (u - 0.35) / 0.35) : mix(inn, goal, (u - 0.7) / 0.3);
        show(m, u < 0.35 ? 1 : fat && u > 0.55 ? 0 : 2); move(m.g, p[0], p[1], wants(f.m) ? fade(u) : 0, side ? 20 : -20, fat && u > 0.55 ? 0.7 : 1);
      });
    }
    readouts(e, s, seg);
    return false;
  }
  function readouts(e, s, seg) {
    const set = e.set, m = MACRO[lead()], d = DIG[lead()](s), ph = pH(s);
    set('ph', num(ph, 1)); if (e.ph) e.ph.style.left = `${n1((ph / 14) * 100)}%`;
    set('where', `${SEG[seg].en} · ${SEG[seg].vi}`); set('seg', SEG[seg].vi); set('enz', st.macro === 'all' ? ['Amylase nước bọt', 'Không có (nhu động)', 'Pepsin + HCl', 'Trypsin, lipase, amylase tụy + muối mật', 'Maltase, lactase, peptidase', 'Không có enzyme người'][seg] : m.enz[seg]);
    set('form', st.macro === 'all' ? ['Tinh bột bắt đầu bị cắt', 'Viên thức ăn (bolus)', 'Dưỡng chấp (chyme)', 'Dưỡng chấp + mật + dịch tụy', 'Đơn phân, đang hấp thu', 'Chất xơ, nước, vi khuẩn'][seg] : m.forms[d < 0.3 ? 0 : d < 0.93 ? 1 : 2]);
    set('absorb', st.macro === 'all' ? `${num((ABS.carb(s) + ABS.prot(s) + ABS.fat(s)) / 0.03)}%` : `${num(ABS[st.macro](s) * 100)}%`);
    KINDS.forEach((k) => { set(`d_${k}`, `${num(DIG[k](s) * 100)}%`); set(`e_${k}`, MACRO[k].enz[seg]); });
    if (e.scrub && document.activeElement !== e.scrub) e.scrub.value = String(Math.round(s * 100));
    if (e.chart) { const x = n1(cx(s)); const c = e.chart.querySelector('.al-cursor'); c.setAttribute('x1', x); c.setAttribute('x2', x); const o = e.chart.querySelector('.al-dot'); o.setAttribute('cx', x); o.setAttribute('cy', n1(py(ph))); }
  }

  // ---------------------------------------------------------------------------
  // 5. BIỂU ĐỒ & BẢNG
  // ---------------------------------------------------------------------------
  const cx = (s) => 44 + (s / 6) * 500, py = (p) => 112 - ((p - 1) / 8) * 92, dy = (d) => 204 - d * 66;
  const draw = (f, y) => Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${n1(cx(i / 30))} ${n1(y(f(i / 30)))}`).join('');
  function chart(ctx) {
    if (KIT.isQuiz()) return '';
    const band = [[0, 2], [2, 3], [3, 4], [4, 5], [5, 6]][ctx.stepIdx], g = (y, t) => `<line x1="44" x2="544" y1="${n1(y)}" y2="${n1(y)}" class="al-grid"/><text x="38" y="${n1(y + 4)}" text-anchor="end" class="al-axis">${t}</text>`;
    return `<div class="al-chart-head"><b>pH & digestion along the tract · pH và mức thủy phân</b><span class="al-key"><span><i style="background:${ACID}"></i>pH</span><span><i style="background:${CARB}"></i>Tinh bột</span><span><i style="background:${PROT}"></i>Protein</span><span><i style="background:#D4A106"></i>Lipid</span></span></div>
      <svg viewBox="0 0 560 238" class="dg-chart w-full h-auto" role="img" aria-label="pH và phần trăm tinh bột, protein, lipid đã thủy phân theo vị trí trong ống tiêu hóa"><rect x="${cx(band[0])}" y="12" width="${cx(band[1]) - cx(band[0])}" height="196" fill="var(--accent-soft)"/>
      ${[2, 4, 7, 8].map((p) => g(py(p), p)).join('')}${[0, 0.5, 1].map((d) => g(dy(d), `${d * 100}%`)).join('')}
      <path class="al-curve" stroke="${ACID}" d="${draw(pH, py)}"/><path class="al-curve" stroke="${CARB}" d="${draw(DIG.carb, dy)}"/><path class="al-curve" stroke="${PROT}" d="${draw(DIG.prot, dy)}"/><path class="al-curve" stroke="#D4A106" d="${draw(DIG.fat, dy)}"/>
      <line y1="12" y2="208" class="al-cursor"/><circle r="6" class="al-dot" fill="${ACID}"/>
      ${['Miệng', 'Th.quản', 'Dạ dày', 'Tá tràng', 'Ruột non', 'Ruột già'].map((t, i) => `<text x="${n1(cx(i + 0.5))}" y="226" text-anchor="middle" class="al-axis">${t}</text>`).join('')}</svg>`;
  }
  const controls = () => `<div class="anat-parts-card"><table class="dg-table"><thead><tr><th>Chất</th><th>Enzyme tại đây</th><th>Đã cắt</th></tr></thead><tbody>${KINDS.map((k) => `<tr><td><i style="background:${MACRO[k].color}"></i>${MACRO[k].name}</td><td data-al-out="e_${k}"></td><td data-al-out="d_${k}"></td></tr>`).join('')}</tbody></table>
    <p class="al-note">${KINDS.map((k) => `<b>${MACRO[k].name.split(' · ').pop()}:</b> ${MACRO[k].abs}.`).join(' ')}</p><p class="al-note">Phần trăm thủy phân là số sơ đồ hóa để so sánh các đoạn. Thời gian thật: thực quản ~10 giây, dạ dày 2–4 giờ, ruột non 3–5 giờ, ruột già 12–48 giờ.</p></div>`;

  const redraw = () => { if (window.IMAT_ANATOMY_SIM) window.IMAT_ANATOMY_SIM.refresh(); };
  const press = (attr, on) => document.querySelectorAll(`[${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(on(b))));
  window[API] = {
    toggle: run.toggle,
    setView(v) { st.view = v; const p = DATA.get('digestive').parts[KIT.state.selectedPart]; if (!p || p.view !== v) st.sel = KIT.state.selectedPart = { tract: 'small_int', villus: 'villus' }[v]; redraw(); },
    setMacro(m) { st.macro = m; press('data-dg-macro', (b) => b.dataset.dgMacro === m); frame(0); run.kick(); },
    trip() { st.trip = !st.trip; if (st.trip) st.s = 0; if (run.still()) run.toggle(); if (st.view !== 'tract') { this.setView('tract'); return; } press('data-dg-trip', () => st.trip); run.kick(); },
    scrub(v) { st.s = Number(v) / 100; st.trip = true; run.pause(); press('data-dg-trip', () => false); frame(0); },
    model: { pH, DIG, ABS }
  };

  const STYLES = A.CSS + `
  .dg-stage { --dg-skin:#F6D5BF; --dg-cav:#E9A79C; --dg-mus:#D9727A; --dg-muc:#F7B9B4; --dg-si:#F4A6A0; --dg-col:#D98C7A; --dg-l1:#A8503E; --dg-l2:#74291F; --dg-lum:#FBEFD9; --dg-core:#F8C9C4; --dg-ep:#F2A3A8; }
  html.dark .dg-stage { --dg-skin:#8C6552; --dg-cav:#6B3A36; --dg-mus:#B4525B; --dg-muc:#D48A87; --dg-si:#C97A75; --dg-col:#A7604F; --dg-l1:#8F4232; --dg-l2:#5C2018; --dg-lum:#3A3226; --dg-core:#8A4C4C; --dg-ep:#C3737B; }
  .dg-stage path { stroke-linecap:round; stroke-linejoin:round; } .dg-skin { fill:var(--dg-skin); stroke:var(--al-line); stroke-width:1.8; } .dg-cavity { fill:var(--dg-cav); stroke:var(--al-line); stroke-width:1.4; pointer-events:none; } .dg-dia { fill:none; stroke:#B5444E; stroke-width:7; }
  .dg-bone { fill:#F7EBD3; stroke:var(--al-line); stroke-width:1.2; } .dg-nasal { fill:#7A3B46; } .dg-trachea { fill:none; stroke:#E0F2FE; stroke-width:12; stroke-dasharray:5 3; opacity:.75; } .dg-oral { fill:#6B2430; } .dg-tongue { fill:#E8787F; stroke:var(--al-line); stroke-width:1.4; } .dg-tooth { fill:#fff; stroke:var(--al-line); stroke-width:1; } .dg-palate { fill:none; stroke:#E58A7B; stroke-width:6; }
  .dg-gland { fill:#FBCB8F; stroke:#92400E; stroke-width:1.4; } .dg-duct { fill:none; stroke:#92400E; stroke-width:2.4; pointer-events:none; } .dg-epi { fill:none; stroke:#F7EBD3; stroke-width:6; }
  .dg-oew { fill:none; stroke:var(--dg-mus); stroke-width:22; } .dg-oel { fill:none; stroke:#8C3B46; stroke-width:9; pointer-events:none; }
  .dg-liver { fill:url(#dg-lg); stroke:var(--al-line); stroke-width:2; } .dg-falc { fill:none; stroke:var(--al-line); stroke-width:2; opacity:.6; pointer-events:none; } .dg-gall { fill:#7CA82B; stroke:var(--al-line); stroke-width:1.8; } .dg-bdw { fill:none; stroke:#3F6212; stroke-width:8; } .dg-bd { fill:none; stroke:#A3E635; stroke-width:4.4; pointer-events:none; }
  .dg-panc { fill:#F3C77B; stroke:var(--al-line); stroke-width:1.8; } .dg-lob { fill:none; stroke:#B7791F; stroke-width:1.6; opacity:.7; pointer-events:none; } .dg-pd { fill:none; stroke:#0369A1; stroke-width:4; pointer-events:none; } .dg-vater { fill:#FDE68A; stroke:var(--al-line); stroke-width:1.4; pointer-events:none; }
  .dg-stw { fill:var(--dg-mus); stroke:var(--al-line); stroke-width:2; } .dg-stl { fill:var(--dg-muc); pointer-events:none; } .dg-pool { fill:#D9A441; opacity:0; pointer-events:none; } .dg-rug { fill:none; stroke:#B5444E; stroke-width:3; opacity:.5; stroke-dasharray:16 7; pointer-events:none; } .dg-pyl { fill:none; stroke:#8E2430; stroke-width:8; }
  .dg-siw,.dg-duw { fill:none; stroke:var(--al-line); stroke-width:27; } .dg-duw { stroke-width:29; } .dg-si { fill:none; stroke:var(--dg-si); stroke-width:23.5; pointer-events:none; } .dg-stage .dg-fold { fill:none; stroke:#A83E4A; stroke-width:15; stroke-dasharray:1.4 6; stroke-linecap:butt; opacity:.45; pointer-events:none; }
  .dg-hau { fill:var(--dg-col); stroke:var(--al-line); stroke-width:3.4; } .dg-hauf { fill:var(--dg-col); pointer-events:none; } .dg-colf { fill:none; stroke:var(--dg-col); stroke-width:30; pointer-events:none; } .dg-taenia { fill:none; stroke:#F8E1D0; stroke-width:3; opacity:.65; pointer-events:none; } .dg-appw { fill:none; stroke:var(--al-line); stroke-width:12; } .dg-app { fill:none; stroke:var(--dg-col); stroke-width:8.6; pointer-events:none; } .dg-icv { fill:none; stroke:#8E2430; stroke-width:4; pointer-events:none; } .dg-rectw { fill:none; stroke:var(--al-line); stroke-width:36; } .dg-rect { fill:none; stroke:#C0705F; stroke-width:32; pointer-events:none; }
  .dg-chyme { stroke:#5B3412; stroke-width:1.2; } .dg-juice circle { stroke:#1B2430; stroke-width:.8; } .dg-mark { fill:none; stroke:#FACC15; stroke-width:3.4; } .dg-hex { fill:${CARB}; stroke:#14532D; stroke-width:1; } .dg-mol { stroke:#3B0764; stroke-width:.9; } .dg-fat { fill:${FAT}; stroke:#854D0E; stroke-width:1.1; } .dg-salt { fill:#84CC16; stroke:#365314; stroke-width:.6; } .dg-tail { fill:none; stroke:#CA8A04; stroke-width:2; }
  .dg-zoom { cursor:pointer; } .dg-zoom circle { fill:#fff; fill-opacity:.12; stroke:#FACC15; stroke-width:4; } .dg-zoom path { stroke:#FACC15; stroke-width:7; } .dg-frame { fill:none; stroke:var(--text-primary); stroke-width:2.4; pointer-events:none; }
  .dg-lum { fill:var(--dg-lum); } .dg-core { fill:var(--dg-core); } .dg-smooth { fill:none; stroke:#B5444E; stroke-width:4; opacity:.4; stroke-dasharray:26 10; } .dg-epo { fill:none; stroke:var(--al-line); stroke-width:41; } .dg-ep { fill:none; stroke:var(--dg-ep); stroke-width:37.5; pointer-events:none; } .dg-stage .dg-epw { fill:none; stroke:var(--al-line); stroke-width:38; stroke-dasharray:1.4 14; stroke-linecap:butt; opacity:.4; pointer-events:none; } .dg-epn { fill:none; stroke:#7C3F6B; stroke-width:9; stroke-dasharray:0 15.4; stroke-dashoffset:-7.7; opacity:.9; pointer-events:none; } .dg-stage .dg-brush { fill:none; stroke:#8E2430; stroke-width:9; stroke-dasharray:1.5 2.2; stroke-linecap:butt; }
  .dg-gob { fill:#BAE6FD; stroke:#075985; stroke-width:1.6; } .dg-mucus { fill:#E0F2FE; stroke:#075985; stroke-width:1; } .dg-cap { fill:none; stroke-width:9; } .dg-net { fill:none; stroke:#C026A3; stroke-width:4; opacity:.8; pointer-events:none; } .dg-lac { fill:#FEF9C3; stroke:#A16207; stroke-width:2.4; } .dg-lacv { fill:none; stroke:#A16207; stroke-width:2.4; pointer-events:none; } .dg-chy { fill:none; stroke:#0D9488; stroke-width:2; stroke-dasharray:3 3; } .dg-rbc { fill:#F87171; stroke:#7F1D1D; stroke-width:1; }
  .dg-meter { display:flex; align-items:center; gap:10px; padding:10px 10px 2px; font:700 13px 'JetBrains Mono',monospace; color:var(--text-primary); } .dg-scale { position:relative; flex:1; height:16px; border:2px solid var(--text-primary); border-radius:9px; background:linear-gradient(90deg,#DC2626,#F97316 20%,#FACC15 38%,#22C55E 50%,#0EA5E9 66%,#3730A3); } .dg-scale i { position:absolute; top:-7px; width:8px; height:26px; margin-left:-4px; border:2px solid #1B2430; border-radius:5px; background:#fff; } .dg-meter b { min-width:34px; font-size:17px; }
  .al-hud:has([data-al-out="enz"]) { grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); } .al-hud:has([data-al-out="enz"]) b { font-family:'Be Vietnam Pro',sans-serif; font-size:13.5px; line-height:1.35; min-height:2.7em; display:block; }
  .dg-macro { margin-top:8px; } .dg-macro i,.dg-table i { display:inline-block; width:11px; height:11px; margin-right:7px; border:1.5px solid #1B2430; border-radius:4px; } .dg-table { width:100%; border-collapse:collapse; font-size:13px; color:var(--text-primary); } .dg-table th { text-align:left; font-size:12px; font-weight:600; color:var(--text-secondary); padding-bottom:4px; } .dg-table td { padding:8px 8px 8px 0; border-top:1px solid var(--border-color); vertical-align:top; } .dg-table td:last-child { font:700 13px 'JetBrains Mono',monospace; white-space:nowrap; }
  `;

  // ---------------------------------------------------------------------------
  // 6. NỘI DUNG
  // ---------------------------------------------------------------------------
  const old = DATA.get('digestive') || { parts: {}, steps: [] };
  const P = (view, x, y, dot, base, own, trap) => { const b = { ...(old.parts[base] || {}), ...(own || {}) }; return { vi: b.vi, en: b.en, metrics: b.metrics || '', role: `${b.role}${trap ? ` ⚠️ Bẫy IMAT: ${trap}` : ''}`, view, dot, pin: { x, y } }; };
  const parts = {
    mouth: P('tract', 256, 104, '#E8787F', 'mouth'), salivary: P('tract', 338, 90, '#FBCB8F', 'salivary', null, 'amylase nước bọt cắt tinh bột, KHÔNG cắt protein hay lipid.'),
    epiglottis: P('tract', 291, 122, '#F7EBD3', '', { vi: 'Nắp thanh môn', en: 'epiglottis', role: 'Nắp sụn đậy đường thở khi nuốt, đưa viên thức ăn vào thực quản.', metrics: 'Phản xạ nuốt do hành não điều khiển' }),
    esophagus: P('tract', 305, 220, '#D9727A', 'esophagus'), stomach: P('tract', 414, 340, '#D9727A', 'stomach', null, 'tế bào VIỀN tiết HCl + yếu tố nội; tế bào CHÍNH tiết pepsinogen.'), pylorus: P('tract', 288, 428, '#8E2430', 'pylorus'),
    liver: P('tract', 180, 340, '#A8503E', 'liver', null, 'gan SẢN XUẤT mật, túi mật chỉ DỰ TRỮ và cô đặc.'), gallbladder: P('tract', 210, 412, '#7CA82B', 'gallbladder'), bile_duct: P('tract', 256, 444, BILE, 'bile_duct'), pancreas: P('tract', 372, 468, '#F3C77B', 'pancreas'),
    duodenum: P('tract', 238, 500, '#F4A6A0', 'duodenum'), small_int: P('tract', 392, 584, '#F4A6A0', 'small_int', null, 'hấp thu chất dinh dưỡng ở RUỘT NON; dạ dày chỉ hấp thu ít nước, rượu, aspirin.'),
    caecum: P('tract', 150, 672, '#D98C7A', '', { vi: 'Manh tràng & ruột thừa', en: 'caecum & appendix', role: 'Đoạn đầu ruột già, nhận dịch từ hồi tràng qua van hồi manh tràng. Ruột thừa chứa mô bạch huyết.', metrics: 'Viêm ruột thừa: đau hố chậu phải' }),
    colon: P('tract', 487, 560, '#D98C7A', '', { vi: 'Đại tràng (lên, ngang, xuống, sigma)', en: 'colon', role: 'Hấp thu nước và ion còn lại, tạo phân. Vi khuẩn đường ruột lên men chất xơ và tạo vitamin K, một số vitamin B.', metrics: 'Dài ~1,5 m · có bướu ruột (haustra), không có vi nhung mao' }, 'phần lớn NƯỚC (~80–90%) đã được hấp thu ở ruột non, không phải ruột già.'),
    rectum: P('tract', 302, 742, '#C0705F', '', { vi: 'Trực tràng', en: 'rectum', role: 'Chứa phân trước khi đại tiện; cơ thắt trong là cơ trơn, cơ thắt ngoài là cơ vân điều khiển theo ý muốn.', metrics: 'Dài ~12–15 cm' }),
    villus: P('villus', 300, 180, '#F8C9C4', 'villus', null, 'vi nhung mao (villus) là nếp MÔ; vi mao (microvillus) là nếp MÀNG TẾ BÀO.'),
    epithelium: P('villus', 202, 310, '#F2A3A8', '', { vi: 'Tế bào hấp thu (tế bào ruột)', en: 'enterocyte', role: 'Tế bào trụ đơn. Glucose và amino acid vào cùng Na⁺ (đồng vận chuyển), rồi ra mao mạch. Acid béo và monoglyceride khuếch tán vào, được ghép lại thành triglyceride trong chylomicron.', metrics: 'Thay mới mỗi 3–5 ngày' }),
    microvilli: P('villus', 184, 270, '#8E2430', '', { vi: 'Vi mao (diềm bàn chải)', en: 'microvilli (brush border)', role: 'Nếp màng đỉnh tăng diện tích và mang enzyme maltase, sucrase, lactase, peptidase cắt lần cuối ngay tại màng.', metrics: 'Tăng diện tích ~20 lần' }, 'thiếu lactase gây không dung nạp lactose, không phải dị ứng sữa.'),
    goblet: P('villus', VIN(0.63)[0], VIN(0.63)[1], '#BAE6FD', '', { vi: 'Tế bào đài', en: 'goblet cell', role: 'Tiết chất nhầy bôi trơn và bảo vệ biểu mô.', metrics: 'Nhiều dần về phía ruột già' }),
    capillary: P('villus', 350, 330, '#C026A3', '', { vi: 'Mạng mao mạch', en: 'capillary network', role: 'Nhận glucose, amino acid, ion và vitamin tan trong nước, đưa về gan qua tĩnh mạch cửa.', metrics: 'Tĩnh mạch cửa: giàu dinh dưỡng, nghèo O₂' }, 'máu từ ruột đi qua GAN trước rồi mới về tim.'),
    lacteal: P('villus', 300, 330, '#FEF9C3', 'lacteal'),
    crypt: P('villus', 132, 610, '#F2A3A8', '', { vi: 'Hốc ruột (hốc Lieberkühn)', en: 'crypt of Lieberkühn', role: 'Khe giữa các vi nhung mao chứa tế bào gốc tạo biểu mô mới và tế bào Paneth tiết lysozyme.', metrics: 'Tiết dịch ruột' })
  };
  function VIN(u) { return vAt(u, 0); }
  const steps = [...old.steps.slice(0, 4), {
    short: 'Ruột già', title: 'Bước 5: Ruột già – Hấp thu nước & tạo phân (Large intestine)', tag: 'pH ~6–7 · Nước, ion · Vi khuẩn cộng sinh',
    mechanism: 'Phần không tiêu hóa qua <b>van hồi manh tràng (ileocaecal valve)</b> vào <b>manh tràng (caecum)</b> rồi <b>đại tràng (colon)</b>. Ruột già hấp thu nốt nước và Na⁺, cô đặc thành phân. <b>Hệ vi khuẩn (gut microbiota)</b> lên men chất xơ thành acid béo chuỗi ngắn, làm pH đoạn đầu giảm còn ~6, và tạo <b>vitamin K</b>, một số vitamin nhóm B. <b>Trực tràng (rectum)</b> giữ phân tới khi đại tiện.',
    physiology: [['pH', '~6 → 7'], ['Enzyme tiêu hóa của người', 'KHÔNG có', 'closed'], ['Nước tới ruột già', '~1,5 L/ngày'], ['Nước theo phân', '~0,1–0,2 L/ngày'], ['Vi khuẩn', 'vitamin K, B; acid béo chuỗi ngắn'], ['Thời gian', '~12–48 giờ']],
    clinical: '<b>Tiêu chảy (diarrhoea)</b>: dịch đi quá nhanh hoặc bị tiết thêm (như bệnh tả), nước không kịp hấp thu nên mất nước và ion. Dùng kháng sinh dài ngày làm giảm vi khuẩn tạo vitamin K.',
    trap: 'Bẫy: ruột già <b>không có vi nhung mao</b> và không tiết enzyme tiêu hóa. Con người <b>không có cellulase</b> nên không tiêu hóa được cellulose. Phần lớn nước được hấp thu ở <b>ruột non</b>.'
  }];
  DATA.register({
    id: 'digestive', subject: 'bio', code: 'Bio 4.3', shortTitle: 'Hệ Tiêu hóa', title: 'Hệ Tiêu hóa & Hoạt động Enzyme (Digestive System & Enzyme Action)',
    subtitle: 'Theo viên thức ăn từ miệng tới trực tràng: pH, enzyme và nơi hấp thu; bên phải người bệnh nằm bên trái hình', accentColor: '#C2410C', defaultPart: 'stomach',
    legend: [{ color: CARB, label: 'Carbohydrate' }, { color: PROT, label: 'Protein' }, { color: FAT, label: 'Lipid' }, { color: BILE, label: 'Mật' }, { color: PANC, label: 'Dịch tụy' }, { color: ACID, label: 'H⁺ (HCl)' }],
    parts, quizPins: ['mouth', 'salivary', 'epiglottis', 'esophagus', 'stomach', 'pylorus', 'liver', 'gallbladder', 'bile_duct', 'pancreas', 'duodenum', 'small_int', 'caecum', 'colon', 'rectum', 'epithelium', 'microvilli', 'goblet', 'capillary', 'lacteal', 'crypt'],
    steps, stage, chart, controls, styles: STYLES
  });
})();
