// =============================================================================
// IMAT ARENA — Bio 4.1: TIM NGƯỜI, GIẢI PHẪU & CHU TRÌNH TIM
// Mặt cắt trán (coronal) nhìn từ phía trước: bên phải người bệnh ở bên TRÁI hình.
// Thành cơ, buồng tim, lá van và dòng máu đều chạy từ cùng một mô hình.
// Nạp sau anatomy-simulator.js; chỉ gọi ANATOMY_DATA.register.
// =============================================================================
(function () {
  'use strict';
  const DATA = window.ANATOMY_DATA, KIT = window.AnatomyKit;
  if (!DATA || typeof DATA.register !== 'function' || !KIT) {
    if (window.console) console.warn('[ANATOMY_DATA] Chưa nạp anatomy-simulator.js — bỏ qua Tim người.');
    return;
  }
  const ID = 'heart_anatomy', OXY = '#EF4444', DEOXY = '#3B82F6', NERVE = '#FACC15';

  // ---------------------------------------------------------------------------
  // 1. MÔ HÌNH (mmHg, mL). m = thời gian chuẩn ở 72 nhịp/phút, chu kỳ 0,83 s.
  // ---------------------------------------------------------------------------
  const T = 0.83, BANDS = [[0, 0.35], [0.35, 0.45], [0.45, 0.75], [0.75, 0.83]];
  const EDV = 120, ESV = 50, SV = EDV - ESV, VENOUS = SV / T;
  const TABLE = {
    lv: [[0, 9], [0.06, 3], [0.12, 4.5], [0.24, 6], [0.35, 6.5], [0.4, 10.5], [0.45, 8.5], [0.475, 34], [0.5, 80], [0.55, 114], [0.6, 121], [0.67, 116], [0.75, 98], [0.78, 40], [0.8, 20], [0.83, 9]],
    ao: [[0, 96], [0.15, 91], [0.3, 86], [0.45, 81.5], [0.5, 80], [0.55, 112], [0.6, 119.5], [0.67, 115], [0.75, 98], [0.762, 95], [0.78, 99], [0.83, 96]],
    la: [[0, 9], [0.06, 6.6], [0.12, 6.6], [0.24, 7], [0.35, 7.3], [0.4, 12], [0.45, 8.5], [0.475, 10], [0.5, 6], [0.62, 8], [0.75, 11], [0.8, 11], [0.83, 9]],
    rv: [[0, 4], [0.06, 1.5], [0.12, 2.3], [0.35, 3.3], [0.4, 6], [0.45, 4.6], [0.475, 7.5], [0.5, 10], [0.55, 22], [0.6, 25], [0.67, 23], [0.75, 16], [0.78, 9], [0.8, 6.5], [0.83, 4]],
    v: [[0, 50], [0.06, 70], [0.12, 84], [0.2, 93], [0.35, 99], [0.4, 111], [0.45, 120], [0.5, 120], [0.55, 104], [0.6, 82], [0.67, 60], [0.75, 50], [0.83, 50]]
  };
  // Nội suy bậc ba đơn điệu: không vọt quá điểm đo.
  function curveOf(pts) {
    const n = pts.length, h = [], d = [], g = [];
    for (let i = 0; i < n - 1; i++) { h.push(pts[i + 1][0] - pts[i][0]); d.push((pts[i + 1][1] - pts[i][1]) / h[i]); }
    for (let i = 0; i < n; i++) { const a = d[i ? i - 1 : n - 2], b = d[i < n - 1 ? i : 0]; g.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b)); }
    return (t) => {
      let i = 0; while (i < n - 2 && t >= pts[i + 1][0]) i++;
      const u = (t - pts[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * pts[i][1] + (u3 - 2 * u2 + u) * h[i] * g[i] + (3 * u2 - 2 * u3) * pts[i + 1][1] + (u3 - u2) * h[i] * g[i + 1];
    };
  }
  const C = {}; Object.keys(TABLE).forEach((key) => { C[key] = curveOf(TABLE[key]); });
  const wrap = (t) => ((t % T) + T) % T;
  const bandOf = (m) => BANDS.findIndex((b) => m < b[1]);
  function heartAt(time) {
    const m = wrap(time), v = C.v(m), e = 0.002;
    const av = m < 0.45, semi = m >= 0.5 && m < 0.75;
    const dv = (C.v(wrap(m + e)) - C.v(wrap(m - e))) / (2 * e);
    return {
      m, v, atrium: 62 + VENOUS * m - (av ? v - ESV : SV), av, semi,
      p: { lv: C.lv(m), ao: C.ao(m), la: C.la(m), rv: C.rv(m) },
      flow: { av: av ? Math.max(0, dv) : 0, semi: semi ? Math.max(0, -dv) : 0 }
    };
  }
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const ecgAt = (m) => 0.16 * bump(m, 0.345, 0.018) - 0.12 * bump(m, 0.434, 0.006) + 1.0 * bump(m, 0.45, 0.0075) - 0.25 * bump(m, 0.467, 0.007) + 0.28 * bump(m, 0.7, 0.035);
  // Nhịp nhanh lên thì tâm trương ngắn lại nhiều hơn tâm thu.
  function realBands(bpm) {
    const total = 60 / bpm, q = Math.sqrt(total / T);
    const d = [0, 0.1 * q, 0.3 * q, 0.08 * q]; d[0] = total - d[1] - d[2] - d[3];
    return d;
  }

  // ---------------------------------------------------------------------------
  // 2. GIẢI PHẪU: mỗi đường viền có dạng giãn (a) và dạng co (b)
  // ---------------------------------------------------------------------------
  const SHAPE = {
    // Vòng van: [giãn, co]. Mặt phẳng nhĩ–thất hạ xuống khi thất co.
    T1: [[214, 444], [230, 456]], T2: [[285, 380], [293, 396]],
    M1: [[426, 308], [428, 322]], M2: [[500, 314], [493, 332]],
    P1: [[320, 266], [322, 270]], P2: [[370, 258], [367, 262]],
    A1: [[372, 322], [374, 326]], A2: [[418, 308], [418, 314]]
  };
  const EPI = [
    [[205, 224], [158, 248], [131, 308], [131, 376], [150, 428], [186, 466], [222, 508], [275, 551], [338, 585], [400, 605], [455, 612], [502, 590], [530, 530], [541, 460], [543, 390], [538, 330], [533, 285], [530, 240], [502, 200], [450, 188], [400, 205], [350, 240], [300, 250], [250, 234]],
    [[205, 226], [162, 250], [135, 308], [134, 376], [153, 428], [194, 466], [240, 494], [288, 524], [340, 556], [398, 583], [452, 598], [492, 574], [514, 520], [525, 460], [531, 390], [532, 330], [531, 285], [530, 240], [502, 200], [450, 188], [400, 205], [350, 240], [300, 250], [250, 234]]
  ];
  // Phần buồng thất giữa các vòng van
  const LV_WALL = [
    [[381, 380], [404, 450], [433, 520], [460, 562], [481, 538], [495, 470], [501, 400], [504, 350]],
    [[397, 386], [421, 450], [443, 510], [458, 538], [467, 518], [473, 465], [477, 405], [486, 358]]
  ];
  const RV_SEPTAL = [
    [[354, 300], [340, 338], [343, 390], [358, 445], [378, 505], [397, 558]],
    [[350, 302], [339, 340], [345, 392], [359, 445], [374, 498], [386, 536]]
  ];
  const RV_FREE = [
    [[384, 578], [340, 567], [285, 535], [240, 492]],
    [[374, 547], [338, 528], [298, 497], [262, 470]]
  ];
  const RV_CONUS = [[[302, 350], [314, 306]], [[307, 364], [319, 312]]];
  const RA_WALL = [
    [[272, 335], [259, 285], [238, 246], [205, 234], [166, 258], [143, 312], [143, 372], [160, 418], [186, 440]],
    [[262, 340], [247, 292], [231, 256], [206, 244], [178, 270], [160, 316], [160, 370], [172, 412], [194, 438]]
  ];
  const LA_WALL = [
    [[519, 288], [521, 245], [496, 210], [448, 199], [408, 220], [394, 255], [404, 288]],
    [[506, 288], [507, 250], [486, 223], [448, 214], [418, 230], [407, 258], [414, 290]]
  ];
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const mixAll = (pair, k) => pair[0].map((p, i) => mix(p, pair[1][i], k));
  const n1 = (x) => Math.round(x * 10) / 10;
  const P2 = (p) => `${n1(p[0])} ${n1(p[1])}`;
  function smooth(pts, closed) {
    const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    let d = `M${P2(pts[0])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += `C${P2([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${P2([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${P2(c)}`;
    }
    return d + (closed ? 'Z' : '');
  }

  function leafAV(h1, h2, open, away) {
    // Van nhĩ–thất: mở thì lá rủ vào thất, đóng thì hai mép áp vào nhau.
    const mid = mix(h1, h2, 0.5), L = Math.hypot(h2[0] - h1[0], h2[1] - h1[1]);
    let n = [-(h2[1] - h1[1]) / L, (h2[0] - h1[0]) / L]; if (n[0] * away[0] + n[1] * away[1] < 0) n = [-n[0], -n[1]];
    return [h1, h2].map((h, i) => {
      const inn = [(mid[0] - h[0]) / (L / 2), (mid[1] - h[1]) / (L / 2)];
      const shut = [mid[0] + n[0] * L * 0.2 - inn[0] * 1.6, mid[1] + n[1] * L * 0.2 - inn[1] * 1.6];
      const wide = [h[0] + n[0] * L * 0.5 + inn[0] * L * 0.1, h[1] + n[1] * L * 0.5 + inn[1] * L * 0.1];
      const tip = mix(shut, wide, open);
      const c = mix([h[0] + inn[0] * L * 0.2 + n[0] * L * 0.2, h[1] + inn[1] * L * 0.2 + n[1] * L * 0.2], [h[0] + n[0] * L * 0.28 - inn[0] * L * 0.01, h[1] + n[1] * L * 0.28 - inn[1] * L * 0.01], open);
      const w = 7, s = i ? -1 : 1;
      return { tip, d: `M${P2([h[0] - inn[0] * 3, h[1] - inn[1] * 3])}Q${P2([c[0] + inn[0] * w * 0.5, c[1] + inn[1] * w * 0.5 - s * 0])} ${P2(tip)}Q${P2([c[0] - inn[0] * w, c[1] - inn[1] * w + n[1] * w])} ${P2([h[0] - inn[0] * 3 + n[0] * 7, h[1] - inn[1] * 3 + n[1] * 7])}Z` };
    });
  }
  function leafSemi(h1, h2, open, away) {
    // Van bán nguyệt: đóng thì hai túi đầy máu áp vào nhau, mở thì ép sát thành mạch.
    const mid = mix(h1, h2, 0.5), L = Math.hypot(h2[0] - h1[0], h2[1] - h1[1]);
    let n = [-(h2[1] - h1[1]) / L, (h2[0] - h1[0]) / L]; if (n[0] * away[0] + n[1] * away[1] < 0) n = [-n[0], -n[1]];
    return [h1, h2].map((h) => {
      const inn = [(mid[0] - h[0]) / (L / 2), (mid[1] - h[1]) / (L / 2)];
      const shut = [mid[0] + n[0] * L * 0.2 - inn[0] * 0.8, mid[1] + n[1] * L * 0.2 - inn[1] * 0.8], wide = [h[0] + n[0] * L * 0.52 + inn[0] * L * 0.07, h[1] + n[1] * L * 0.52 + inn[1] * L * 0.07];
      const tip = mix(shut, wide, open);
      const c = mix([h[0] + inn[0] * L * 0.3 - n[0] * L * 0.2, h[1] + inn[1] * L * 0.3 - n[1] * L * 0.2], [h[0] + n[0] * L * 0.26 + inn[0] * L * 0.08, h[1] + n[1] * L * 0.26 + inn[1] * L * 0.08], open);
      return `M${P2(h)}Q${P2(c)} ${P2(tip)}`;
    });
  }
  // Cơ nhú: gốc trên thành thất, đỉnh hướng về lá van
  function papillary(base, side, tip, w) {
    base = [base[0] - (tip[0] - base[0]) * 0.35, base[1] - (tip[1] - base[1]) * 0.35];
    const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy), n = [-dy / l, dx / l];
    const a = [base[0] + n[0] * w, base[1] + n[1] * w], b = [base[0] - n[0] * w, base[1] - n[1] * w];
    const m = [base[0] + dx * 0.6, base[1] + dy * 0.6];
    return `M${P2(a)}C${P2([m[0] + n[0] * w * 0.75, m[1] + n[1] * w * 0.75])} ${P2([tip[0] + n[0] * 4, tip[1] + n[1] * 4])} ${P2(tip)}C${P2([tip[0] - n[0] * 4, tip[1] - n[1] * 4])} ${P2([m[0] - n[0] * w * 0.75, m[1] - n[1] * w * 0.75])} ${P2(b)}Z`;
  }

  // Tế bào máu lơ lửng trong buồng: tọa độ gắn với thành nên co giãn cùng buồng
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const cells = (count) => Array.from({ length: count }, () => ({ i: rand(), r: 0.2 + 0.62 * Math.sqrt(rand()), a: rand() * 180 }));
  const CELLS = { ra: cells(9), rv: cells(13), la: cells(8), lv: cells(12) };
  const cellAt = (ring, c, hub) => { const x = c.i * ring.length, i = Math.floor(x); return mix(hub, mix(ring[i], ring[(i + 1) % ring.length], x - i), c.r); };

  function geometry(s, open) {
    const k = (EDV - s.v) / SV, ka = Math.max(0, Math.min(1, (62.4 - s.atrium) / 32.7));
    const h = {}; Object.keys(SHAPE).forEach((key) => { h[key] = mix(SHAPE[key][0], SHAPE[key][1], k); });
    const epi = mixAll(EPI, k), lvw = mixAll(LV_WALL, k), sep = mixAll(RV_SEPTAL, k), free = mixAll(RV_FREE, k), con = mixAll(RV_CONUS, k);
    const ring = {
      lv: [h.A1, ...lvw, h.M2, h.M1, h.A2], rv: [h.T2, con[0], con[1], h.P1, h.P2, ...sep, ...free, h.T1],
      ra: [h.T2, ...mixAll(RA_WALL, ka), h.T1], la: [h.M2, ...mixAll(LA_WALL, ka), h.M1]
    };
    const d = {};
    d.epi = smooth(epi, true);
    Object.keys(ring).forEach((key) => { d[key] = smooth(ring[key], true); d[`${key}.w`] = d[key]; });
    // Thớ cơ: nội suy giữa nội mạc và ngoại mạc
    const outer = [epi[14], epi[13], epi[12], epi[11], epi[10]], inner = [lvw[6], lvw[5], lvw[4], mix(lvw[3], lvw[4], 0.6), lvw[3]];
    d.fibL = [0.24, 0.45, 0.66, 0.86].map((f) => smooth(inner.map((p, i) => mix(p, outer[i], f)))).join('');
    d.fibS = [0.22, 0.4, 0.6, 0.78].map((f) => smooth([[sep[1], lvw[0]], [sep[2], mix(lvw[0], lvw[1], 0.4)], [sep[3], lvw[1]], [sep[4], lvw[2]], [sep[5], lvw[3]]].map(([a, b]) => mix(a, b, f)))).join('');
    d.fibR = smooth([[free[3], epi[6]], [free[2], epi[7]], [free[1], epi[8]], [free[0], epi[9]]].map(([a, b]) => mix(a, b, 0.5)));
    d.septum = smooth([mix(sep[0], h.A1, 0.5), h.A1, ...lvw.slice(0, 4), mix(lvw[3], epi[10], 0.35), sep[5], sep[4], sep[3], sep[2], sep[1]], true);
    d.lvwall = smooth([h.M2, lvw[7], lvw[6], lvw[5], lvw[4], lvw[3], epi[10], epi[11], epi[12], epi[13], epi[14], epi[15]], true);
    // Bè cơ (trabeculae) ở mỏm hai thất
    const rib = (a, b, to, r) => { const p = mix(a, b, r), q = mix(p, to, 0.2); return `M${P2(mix(a, b, r - 0.13))}Q${P2(q)} ${P2(mix(a, b, r + 0.13))}Z`; };
    const lc = mix(lvw[2], lvw[4], 0.5), rc = mix(sep[4], free[1], 0.5);
    d.trab = [[lvw[1], lvw[2], lc], [lvw[2], lvw[3], lc], [lvw[3], lvw[4], lc], [lvw[4], lvw[5], lc], [sep[3], sep[4], rc], [sep[4], sep[5], rc], [free[0], free[1], rc], [free[1], free[2], rc], [free[2], free[3], rc]].map(([a, b, c]) => rib(a, b, c, 0.25) + rib(a, b, c, 0.55) + rib(a, b, c, 0.84)).join('');
    // Van, cơ nhú, dây chằng
    const tri = leafAV(h.T1, h.T2, open.av, [1, 1]), mit = leafAV(h.M1, h.M2, open.av, [0, 1]);
    d.tri = tri[0].d + tri[1].d; d.mit = mit[0].d + mit[1].d;
    const pul = leafSemi(h.P1, h.P2, open.semi, [0.2, -1]), aov = leafSemi(h.A1, h.A2, open.semi, [-0.4, -1]);
    d.pul = pul.join(''); d.aov = aov.join('');
    const pm = [[mix(lvw[1], lvw[2], 0.75), mix(lvw[1], lvw[6], 0.3)], [mix(lvw[4], lvw[5], 0.45), mix(lvw[6], lvw[1], 0.27)]].map(([b, t]) => ({ b, t }));
    const pr = [[mix(free[1], free[2], 0.4), mix(mix(free[2], free[3], 0.35), [330, 470], 0.5)], [sep[4], mix(sep[3], [325, 462], 0.5)]].map(([b, t]) => ({ b, t }));
    d.papL = pm.map((p) => papillary(p.b, 0, p.t, 15)).join(''); d.papR = pr.map((p) => papillary(p.b, 0, p.t, 12)).join('');
    const cord = (from, leaf, bow) => { const e = [from[0] + bow, from[1]], c = mix(e, leaf, 0.5); return `M${P2(e)}Q${P2([c[0] + bow, c[1]])} ${P2(leaf)}`; };
    const cords = (pts, leaves) => pts.map((p, i) => [-2, 0, 2].map((b) => cord(p.t, leaves[i].tip, b)).join('') + cord(p.t, leaves[1 - i].tip, 0)).join('');
    d.chorL = cords(pm, mit); d.chorR = cords(pr, tri);
    // Dẫn truyền: nút AV → bó His → hai nhánh → Purkinje
    const mids = [mix(sep[1], lvw[0], 0.45), mix(sep[2], lvw[1], 0.4)];
    const his = [[300, 372], mix(sep[1], h.A1, 0.42), mids[0]];
    d.his = smooth(his);
    d.brL = smooth([mids[0], mix(sep[3], lvw[1], 0.8), mix(sep[4], lvw[2], 0.82), mix(lvw[3], epi[10], 0.28), mix(lvw[4], epi[11], 0.25), mix(lvw[5], epi[12], 0.22), mix(lvw[6], epi[14], 0.2)]);
    d.brR = smooth([mids[0], mix(sep[3], lvw[1], 0.2), mix(sep[4], lvw[2], 0.17), mix(sep[5], epi[9], 0.35), mix(free[1], epi[8], 0.4), mix(free[2], epi[7], 0.45), mix(free[3], epi[6], 0.45)]);
    const hub = { ra: [205, 335], rv: [mix(sep[3], free[2], 0.42)[0], mix(sep[3], free[2], 0.42)[1]], la: [458, 256], lv: mix(lvw[1], lvw[5], 0.5) };
    const spots = {}; Object.keys(CELLS).forEach((key) => { spots[key] = CELLS[key].map((c) => cellAt(ring[key], c, hub[key])); });
    return { d, spots };
  }

  // Mạch máu lớn (đường tâm, bề rộng lòng mạch)
  const VESSEL = {
    svc: { d: 'M206 26C204 90 203 150 205 246', w: 42, k: 'de' }, ivc: { d: 'M181 652C178 580 172 500 176 418', w: 42, k: 'de' },
    rpa: { d: 'M398 172C350 160 290 164 230 166C180 168 130 172 78 184', w: 32, k: 'de' }, pt: { d: 'M345 268C347 236 360 204 392 178C418 156 452 149 490 150C525 152 555 156 584 164', w: 42, k: 'de' },
    rpv1: { d: 'M78 262C150 266 260 262 410 246', w: 21, k: 'ox' }, rpv2: { d: 'M78 322C150 318 270 296 412 268', w: 21, k: 'ox' },
    lpv1: { d: 'M588 226C560 228 530 232 500 238', w: 21, k: 'ox' }, lpv2: { d: 'M588 282C560 280 530 274 500 268', w: 21, k: 'ox' },
    aoUp: { d: 'M396 318C386 282 356 250 334 210C314 170 312 122 336 92C358 64 410 58 442 84C464 102 470 130 470 160', w: 46, k: 'ox' },
    aoDown: { d: 'M470 150C470 260 400 460 352 652', w: 38, k: 'ox' },
    b1: { d: 'M338 92C330 66 320 44 312 24', w: 17, k: 'ox' }, b2: { d: 'M378 72C376 54 376 40 376 22', w: 14, k: 'ox' }, b3: { d: 'M418 74C426 56 434 40 442 24', w: 15, k: 'ox' }
  };
  const vessel = (key) => {
    const v = VESSEL[key];
    return `<path class="ha-vwall ha-vwall-${v.k}" d="${v.d}" stroke-width="${v.w + 11}"/><path class="ha-vlumen ha-v-${v.k}" d="${v.d}" stroke-width="${v.w}"/><path class="ha-vsheen" d="${v.d}" stroke-width="${n1(v.w * 0.2)}" transform="translate(${n1(-v.w * 0.22)} ${n1(-v.w * 0.2)})"/>`;
  };
  // Dòng máu: hạt chạy dọc đường; lưu lượng lấy từ mô hình
  const STREAMS = [
    { id: 'svc', layer: 'vein', k: 'de', f: 'ven', n: 6, d: 'M206 34C203 110 203 190 208 300' },
    { id: 'ivc', layer: 'vein', k: 'de', f: 'ven', n: 7, d: 'M181 645C178 560 172 470 194 372' },
    { id: 'rpv1', layer: 'back', k: 'ox', f: 'ven', n: 4, d: 'M82 262C105 264 125 264 150 264' }, { id: 'rpv2', layer: 'back', k: 'ox', f: 'ven', n: 4, d: 'M82 322C105 321 125 318 150 314' },
    { id: 'lpv1', layer: 'cav', k: 'ox', f: 'ven', n: 4, d: 'M586 226C555 229 520 234 466 246' }, { id: 'lpv2', layer: 'cav', k: 'ox', f: 'ven', n: 4, d: 'M586 282C555 279 520 272 468 262' },
    { id: 'tri', layer: 'cav', k: 'de', f: 'av', n: 9, d: 'M206 330C225 380 245 405 270 440C295 475 325 505 358 535' },
    { id: 'mit', layer: 'cav', k: 'ox', f: 'av', n: 9, d: 'M456 238C460 280 463 320 460 380C458 430 458 480 460 525' },
    { id: 'rvot', layer: 'cav', k: 'de', f: 'semi', n: 8, d: 'M330 520C312 470 312 410 324 350C332 315 340 290 345 262' },
    { id: 'lvot', layer: 'cav', k: 'ox', f: 'semi', n: 8, d: 'M458 520C440 460 420 400 402 350C398 335 396 325 394 312' },
    { id: 'pt', layer: 'front', k: 'de', f: 'art', n: 8, d: 'M346 256C350 230 364 204 396 176C424 154 460 149 490 150C525 152 555 156 582 163' },
    { id: 'rpa', layer: 'back', k: 'de', f: 'art', n: 10, d: 'M392 172C350 160 290 164 230 166C180 168 130 172 82 183' },
    { id: 'ao', layer: 'aorta', k: 'ox', f: 'art', n: 14, d: 'M392 304C382 276 354 248 334 210C314 170 312 122 336 92C358 64 410 58 442 84C464 102 470 130 470 160' },
    { id: 'aoD', layer: 'back', k: 'ox', f: 'art', n: 16, d: 'M470 140C470 260 400 460 353 645' }
  ];
  const rbc = (k, extra) => `<g class="ha-cell" ${extra || ''}><ellipse rx="6.2" ry="4.6" class="ha-rbc-${k}"/><ellipse rx="2.8" ry="1.8" class="ha-rbc-in"/></g>`;
  const streamLayer = (layer) => `<g class="ha-stream" pointer-events="none">${STREAMS.filter((s) => s.layer === layer).map((s) => `<g data-stream="${s.id}">${rbc(s.k).repeat(s.n)}</g>`).join('')}</g>`;
  const spotLayer = (key, k) => `<g data-spots="${key}" pointer-events="none">${rbc(k).repeat(CELLS[key].length)}</g>`;

  // Nhãn song ngữ quanh hình: [x, y, neo, EN, VI, đích]
  const LABELS = [
    [-92, 62, 'start', 'Superior vena cava', 'Tĩnh mạch chủ trên', [184, 72]],
    [-92, 142, 'start', 'Pulmonary artery', 'Động mạch phổi (phải)', [116, 176]],
    [-92, 226, 'start', 'Pulmonary veins', 'Tĩnh mạch phổi (phải)', [112, 262]],
    [-92, 474, 'start', 'Tricuspid valve', 'Van ba lá', [248, 424]],
    [-92, 548, 'start', 'Papillary muscle', 'Cơ nhú & dây chằng', [306, 506]],
    [-92, 618, 'start', 'Inferior vena cava', 'Tĩnh mạch chủ dưới', [160, 610]],
    [744, 62, 'end', 'Aorta', 'Động mạch chủ', [462, 104]],
    [744, 130, 'end', 'Pulmonary artery', 'Động mạch phổi (trái)', [530, 153]],
    [744, 200, 'end', 'Pulmonary valve', 'Van động mạch phổi', [362, 256]],
    [744, 262, 'end', 'Pulmonary veins', 'Tĩnh mạch phổi (trái)', [548, 278]],
    [744, 328, 'end', 'Aortic valve', 'Van động mạch chủ', [408, 304]],
    [744, 392, 'end', 'Mitral (bicuspid) valve', 'Van hai lá', [490, 340]],
    [744, 464, 'end', 'Left ventricular wall', 'Thành thất trái', [524, 468]],
    [744, 548, 'end', 'Interventricular septum', 'Vách liên thất', [396, 482]]
  ];
  const labelSvg = () => LABELS.map(([x, y, a, en, vi, to]) => {
    const w = Math.max(en.length * 8, vi.length * 7.3), from = a === 'start' ? [Math.min(x + w + 4, to[0] - 8), y + 1] : [Math.max(x - w - 4, to[0] + 8), y + 1];
    return `<g class="ha-lbl"><line x1="${n1(from[0])}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}"/><circle cx="${to[0]}" cy="${to[1]}" r="3"/><text x="${x}" y="${y}" text-anchor="${a}" class="ha-en">${en}</text><text x="${x}" y="${y + 17}" text-anchor="${a}" class="ha-vi">${vi}</text></g>`;
  }).join('');
  const inLabel = (x, y, en, vi) => `<g class="ha-in"><text x="${x}" y="${y}">${en}</text><text x="${x}" y="${y + 16}" class="ha-in-vi">${vi}</text></g>`;

  // ---------------------------------------------------------------------------
  // 3. SÂN KHẤU
  // ---------------------------------------------------------------------------
  const REST = [0.12, 0.41, 0.6, 0.79];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const live = {
    m: 0.002, step: -1, mode: 'step', paused: false, optIn: false, bpm: 72, rate: 0, hold: 0,
    open: { av: 1, semi: 0 }, flash: { av: 0, semi: 0 }, sound: '', soundAge: 9,
    prog: { ven: 0, av: 0, semi: 0, art: 0 }, frame: 0, last: 0, root: null, els: null, seen: true, watch: null
  };
  const calm = () => reduce.matches && !live.optIn;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const vi = (x, d) => x.toFixed(d || 0).replace('.', ',');

  function part(id, inner, first) {
    if (KIT.isQuiz()) return `<g>${inner}</g>`;
    let a = KIT.partAttrs(id).replace(/^class="([^"]*)"/, (x, c) => `class="ha-part${c.includes('is-selected') ? ' is-picked' : ''}"`);
    if (first === false) a = a.replace(/tabindex="0" role="button" aria-label="[^"]*"/, 'aria-hidden="true"');
    return `<g ${a}>${inner}</g>`;
  }
  const k = (key, cls) => `<path data-k="${key}" class="${cls}"/>`;

  function stage(ctx) {
    if (ctx.stepIdx !== live.step) {
      const first = live.step < 0; live.step = ctx.stepIdx; live.hold = 0; live.paused = calm();
      if (first || calm()) jumpTo(calm() ? REST[live.step] : BANDS[live.step][0] + 0.002);
    }
    Promise.resolve().then(attach);
    // Màn hẹp và chế độ tự kiểm tra không có nhãn ngoài: thu khung sát trái tim.
    const quiz = ctx.isQuiz, tight = quiz || window.innerWidth < 1024;
    return `<svg viewBox="${tight ? '66 6 540 648' : '-100 6 852 648'}" class="anat-svg-canvas ha-heart ${quiz ? 'is-quiz' : ''} w-full h-auto select-none" role="group" aria-label="Mặt cắt trán tim người nhìn từ trước: bốn buồng tim, vách liên thất, bốn van, các mạch lớn; máu nghèo O₂ màu xanh, máu giàu O₂ màu đỏ.">
      <defs>
        <linearGradient id="ha-muscle" x1="0.1" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="var(--ha-m1)"/><stop offset=".55" stop-color="var(--ha-m2)"/><stop offset="1" stop-color="var(--ha-m3)"/></linearGradient>
        <radialGradient id="ha-ox" gradientUnits="userSpaceOnUse" cx="455" cy="340" r="250"><stop offset="0" stop-color="var(--ha-o1)"/><stop offset="1" stop-color="var(--ha-o2)"/></radialGradient>
        <radialGradient id="ha-de" gradientUnits="userSpaceOnUse" cx="240" cy="390" r="270"><stop offset="0" stop-color="var(--ha-d1)"/><stop offset="1" stop-color="var(--ha-d2)"/></radialGradient>
      <clipPath id="ha-clip-lv">${k('lv', '')}</clipPath><clipPath id="ha-clip-rv">${k('rv', '')}</clipPath>
      </defs>
      ${part('aorta', vessel('aoDown'))}
      ${part('pulm_veins', vessel('rpv1') + vessel('rpv2'))}
      ${part('pulm_artery', vessel('rpa'))}
      ${streamLayer('back')}
      ${part('vena_cava', vessel('svc'))}
      ${part('pulm_veins', vessel('lpv1') + vessel('lpv2'), false)}
      ${part('aorta', vessel('b1') + vessel('b2') + vessel('b3') + vessel('aoUp'), false)}
      ${part('vena_cava', vessel('ivc'), false)}
      ${part('lv_wall', `${k('epi', 'ha-epi')}${k('lvwall', 'ha-region')}${k('fibL', 'ha-fiber')}${k('fibR', 'ha-fiber')}`)}
      ${part('septum', `${k('septum', 'ha-region')}${k('fibS', 'ha-fiber')}`)}
      <g pointer-events="none">
        <path class="ha-fat" d="M196 452C202 440 214 446 218 456C222 470 214 484 204 478C194 472 190 462 196 452Z"/><circle cx="203" cy="461" r="4.4" class="ha-cor-a"/><circle cx="209" cy="471" r="3.6" class="ha-cor-v"/>
        <path class="ha-fat" d="M514 306C524 298 536 306 536 320C536 334 524 340 516 332C510 324 508 314 514 306Z"/><circle cx="524" cy="314" r="4.2" class="ha-cor-a"/><circle cx="525" cy="326" r="4" class="ha-cor-v"/>
      </g>
      <g class="ha-endo" pointer-events="none">${['ra', 'la', 'rv', 'lv'].map((c) => k(`${c}.w`, '')).join('')}</g>
      <g pointer-events="none"><path class="ha-vlumen ha-v-de" d="M203 200C203 220 204 240 205 262" stroke-width="42"/><path class="ha-vlumen ha-v-de" d="M176 480C173 455 175 430 180 408" stroke-width="42"/><path class="ha-vlumen ha-v-ox" d="M540 230C525 233 510 236 496 240M540 277C525 275 510 271 496 268" stroke-width="21"/></g>
      ${part('aorta', `<path class="ha-vwall ha-vwall-ox" d="M396 312C386 282 356 250 334 210" stroke-width="57"/><path class="ha-vlumen ha-v-ox" d="M397 324C386 282 356 250 330 202" stroke-width="46"/>`, false)}
      ${part('ra', k('ra', 'ha-cav ha-c-de'))}${part('la', k('la', 'ha-cav ha-c-ox'))}
      ${part('lv', k('lv', 'ha-cav ha-c-ox'))}
      ${streamLayer('aorta')}
      ${part('aortic_valve', `${k('aov', 'ha-hit')}${k('aov', 'ha-cusp')}`)}
      ${part('pulm_artery', vessel('pt'), false)}
      ${part('rv', k('rv', 'ha-cav ha-c-de'))}
      <g pointer-events="none"><path class="ha-vlumen ha-v-de" d="M345 284C345 268 346 254 349 238" stroke-width="42"/></g>
      <g pointer-events="none">${k('trab', 'ha-trab')}</g>
      ${part('papillary', `<g clip-path="url(#ha-clip-rv)">${k('papR', 'ha-pap')}</g><g clip-path="url(#ha-clip-lv)">${k('papL', 'ha-pap')}</g>` + k('chorR', 'ha-chord') + k('chorL', 'ha-chord'))}
      ${spotLayer('ra', 'de')}${spotLayer('la', 'ox')}${spotLayer('rv', 'de')}${spotLayer('lv', 'ox')}
      ${streamLayer('vein')}${streamLayer('cav')}${streamLayer('front')}
      ${part('tricuspid', `${k('tri', 'ha-hit')}${k('tri', 'ha-leaf')}`)}
      ${part('mitral', `${k('mit', 'ha-hit')}${k('mit', 'ha-leaf')}`)}
      ${part('pulm_valve', `${k('pul', 'ha-hit')}${k('pul', 'ha-cusp')}`)}
      ${part('conduction', `<path class="ha-nerve" data-n="sa" pathLength="1" d="M224 244C262 262 272 310 292 364"/><path class="ha-nerve" data-n="sa" pathLength="1" d="M224 244C280 222 350 228 400 214C430 204 470 200 500 212"/><path class="ha-nerve" data-n="his" data-k="his" pathLength="1"/><path class="ha-nerve" data-n="pur" data-k="brL" pathLength="1"/><path class="ha-nerve" data-n="pur" data-k="brR" pathLength="1"/><circle class="ha-node" data-node="sa" cx="224" cy="244" r="7"/><circle class="ha-node" data-node="av" cx="298" cy="370" r="6"/>`)}
      ${quiz ? '' : `<g pointer-events="none">${inLabel(194, 330, 'RA', 'Nhĩ phải')}${inLabel(300, 452, 'RV', 'Thất phải')}${inLabel(462, 246, 'LA', 'Nhĩ trái')}${inLabel(448, 430, 'LV', 'Thất trái')}${tight ? '' : `<g class="ha-labels">${labelSvg()}</g>`}</g>`}
      <g class="ha-sound" pointer-events="none" ${tight ? 'transform="translate(-120 -578)"' : ''}><rect x="560" y="592" width="160" height="50" rx="12"/><text x="640" y="614" class="ha-sound-big"></text><text x="640" y="632" class="ha-sound-sub"></text></g>
      ${KIT.quizPins(ctx.module)}
    </svg>`;
  }

  // ---------------------------------------------------------------------------
  // 4. CHUYỂN ĐỘNG
  // ---------------------------------------------------------------------------
  function jumpTo(m) {
    live.m = wrap(m); const s = heartAt(live.m);
    live.open = { av: s.av ? 1 : 0, semi: s.semi ? 1 : 0 }; live.rate = 0; live.sound = ''; live.soundAge = 9; live.flash = { av: 0, semi: 0 };
  }
  // Tốc độ theo thời gian chuẩn m; chế độ "thật" chạy đúng nhịp tim đã chọn.
  function speed() {
    if (live.paused) return 0;
    const i = bandOf(live.m), len = BANDS[i][1] - BANDS[i][0], real = realBands(live.bpm);
    if (live.mode === 'real') return len / real[i];
    if (live.mode === 'cycle') return len / (real[i] * 9);
    if (i === clamp(live.step, 0, 3)) return len / 2.7;
    return T / (KIT.state.playing ? 1.6 : 2.4);
  }
  function advance(dt) {
    const want = speed();
    live.rate = live.mode === 'real' ? want : live.rate + (want - live.rate) * (1 - Math.exp(-dt / 0.09));
    if (want === 0 && live.rate < 1e-4) live.rate = 0;
    let next = live.m + live.rate * dt;
    if (live.mode === 'step' && !live.paused && !KIT.state.playing) {
      const b = BANDS[clamp(live.step, 0, 3)], stop = b[1] - 0.0012;
      if (live.m >= b[0] && live.m < stop && next >= stop) { next = stop; live.hold = 1.2; }
    }
    if (live.hold > 0) { live.hold -= dt; live.rate = 0; next = live.hold <= 0 ? live.m + 0.0015 : live.m; }
    moveTo(next, dt, Math.max(0, next - live.m));
  }
  function moveTo(next, dt, moved) {
    const was = heartAt(live.m), s = heartAt(next); live.m = s.m;
    if (was.av && !s.av) { live.sound = 'S1'; live.soundAge = 0; live.flash.av = 1; }
    if (was.semi && !s.semi) { live.sound = 'S2'; live.soundAge = 0; live.flash.semi = 1; }
    live.soundAge += dt;
    const ease = 1 - Math.exp(-dt / (live.mode === 'real' ? 0.02 : 0.07));
    live.open.av += ((s.av ? 1 : 0) - live.open.av) * ease; live.open.semi += ((s.semi ? 1 : 0) - live.open.semi) * ease;
    live.flash.av *= Math.exp(-dt / 0.45); live.flash.semi *= Math.exp(-dt / 0.45);
    live.prog.ven += moved * VENOUS / 95; live.prog.av += moved * s.flow.av / 60; live.prog.semi += moved * s.flow.semi / 60;
    live.prog.art += moved * (0.35 * VENOUS + 0.65 * s.flow.semi) / 130;
  }
  const phaseName = (s) => ['Đổ đầy thụ động · Passive filling', 'Tâm thu nhĩ · Atrial systole', s.m < 0.5 ? 'Co đẳng tích · Isovolumetric contraction' : 'Tống máu · Ventricular ejection', 'Giãn đẳng tích · Isovolumetric relaxation'][bandOf(s.m)];
  const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);

  function draw() {
    const e = live.els; if (!e) return;
    const s = heartAt(live.m), g = geometry(s, live.open);
    e.k.forEach((el) => el.setAttribute('d', g.d[el.dataset.k]));
    Object.keys(e.spots).forEach((key) => e.spots[key].forEach((el, i) => { const p = g.spots[key][i]; el.setAttribute('transform', `translate(${P2(p)}) rotate(${Math.round(CELLS[key][i].a)})`); }));
    e.streams.forEach((st) => {
      const gate = st.f === 'av' ? live.open.av : st.f === 'semi' ? live.open.semi : 1;
      st.cells.forEach((el, i) => {
        const u = (i / st.cells.length + live.prog[st.f]) % 1, q = u * (st.lut.length - 1), j = Math.min(st.lut.length - 2, Math.floor(q)), p = mix(st.lut[j], st.lut[j + 1], q - j);
        const a = st.lut[j], b = st.lut[j + 1], w = ((i * 7) % 5 - 2) * st.spread;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        el.setAttribute('transform', `translate(${P2([p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w])}) rotate(${Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)})`);
        el.style.opacity = (gate * Math.min(1, u / 0.08, (1 - u) / 0.1)).toFixed(2);
      });
    });
    const sig = { sa: ramp(s.m, 0.315, 0.385), his: ramp(s.m, 0.415, 0.432), pur: ramp(s.m, 0.432, 0.475) }, out = { sa: ramp(s.m, 0.43, 0.47), his: ramp(s.m, 0.5, 0.55), pur: ramp(s.m, 0.52, 0.62) };
    e.nerve.forEach((el) => { const n = el.dataset.n; el.style.strokeDasharray = `${sig[n].toFixed(3)} 2`; el.style.opacity = sig[n] > 0 ? (1 - out[n]).toFixed(2) : 0; });
    e.node.sa.style.opacity = (0.85 + 0.15 * bump(s.m, 0.33, 0.03)).toFixed(2); e.node.av.style.opacity = (0.85 + 0.15 * bump(s.m, 0.4, 0.03)).toFixed(2);
    e.root.style.setProperty('--ha-fav', live.flash.av.toFixed(2)); e.root.style.setProperty('--ha-fsemi', live.flash.semi.toFixed(2));
    e.sound.style.opacity = live.sound ? clamp(2.4 - live.soundAge, 0, 1).toFixed(2) : 0;
    const big = live.sound === 'S1' ? 'S1 · “Lub”' : live.sound === 'S2' ? 'S2 · “Dub”' : '';
    if (e.big.textContent !== big) { e.big.textContent = big; e.sub.textContent = live.sound === 'S1' ? 'van nhĩ–thất đóng' : live.sound === 'S2' ? 'van bán nguyệt đóng' : ''; }
    const set = (key, text) => { const el = e.out[key]; if (el && el.textContent !== text) el.textContent = text; };
    set('phase', phaseName(s)); set('lv', vi(s.p.lv)); set('ao', vi(s.p.ao)); set('la', vi(s.p.la)); set('rv', vi(s.p.rv)); set('v', vi(s.v));
    set('avs', s.av ? 'MỞ' : 'ĐÓNG'); set('sls', s.semi ? 'MỞ' : 'ĐÓNG');
    if (e.out.avs) { e.out.avs.dataset.open = s.av; e.out.sls.dataset.open = s.semi; }
    if (e.cursor) { const x = n1(cx(s.m)); e.cursor.setAttribute('x1', x); e.cursor.setAttribute('x2', x); }
    if (e.scrub && document.activeElement !== e.scrub) e.scrub.value = String(Math.round(s.m * 1000));
  }
  function tick(now) {
    live.frame = 0;
    if (!live.root || !live.root.isConnected) { live.root = null; live.els = null; return; }
    const dt = live.last ? Math.min((now - live.last) / 1000, 1 / 30) : 1 / 60; live.last = now;
    if (!calm()) advance(dt);
    draw();
    const idle = (live.paused || calm()) && live.rate === 0 && live.soundAge > 2.5;
    if (live.seen && !idle) live.frame = requestAnimationFrame(tick);
  }
  function kick() { if (!live.frame && live.root && live.seen) { live.last = 0; live.frame = requestAnimationFrame(tick); } }

  const LUT = {};
  function attach() {
    const root = document.querySelector('.ha-heart'); if (!root || root === live.root) return;
    live.root = root; const boxes = ['diagram-zoom-overlay', 'anat-sim-root'].map((id) => document.getElementById(id)).filter(Boolean), all = (q) => (boxes.length ? boxes : [document]).flatMap((n) => Array.from(n.querySelectorAll(q))); // hình có thể đang ở lớp phủ phóng to
    const out = {}; all('[data-ha-out]').forEach((el) => { out[el.dataset.haOut] = el; });
    const spots = {}; all('[data-spots]').forEach((el) => { spots[el.dataset.spots] = Array.from(el.children); });
    const streams = STREAMS.map((s) => {
      if (!LUT[s.id]) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', s.d); const len = p.getTotalLength(); LUT[s.id] = Array.from({ length: 41 }, (_, i) => { const q = p.getPointAtLength((len * i) / 40); return [q.x, q.y]; }); }
      return { f: s.f, lut: LUT[s.id], spread: /pv/.test(s.id) ? 1.6 : 4.6, cells: Array.from(root.querySelector(`[data-stream="${s.id}"]`).children) };
    });
    const node = {}; all('[data-node]').forEach((el) => { node[el.dataset.node] = el; });
    live.els = { root, k: all('.ha-heart [data-k]'), spots, streams, nerve: all('[data-n]'), node, out, sound: root.querySelector('.ha-sound'), big: root.querySelector('.ha-sound-big'), sub: root.querySelector('.ha-sound-sub'), cursor: all('.ha-cursor')[0], scrub: all('.ha-scrub')[0] };
    if (live.watch) live.watch.disconnect(); live.seen = true;
    live.watch = new IntersectionObserver((l) => { live.seen = l[l.length - 1].isIntersecting; if (live.seen) kick(); }, { rootMargin: '120px 0px' });
    live.watch.observe(root); draw(); kick();
  }
  function sync() {
    document.querySelectorAll('[data-ha-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.haMode === live.mode && !live.paused)));
    document.querySelectorAll('[data-ha-pause]').forEach((b) => { b.textContent = live.paused ? '▶ Chạy tiếp' : '❚❚ Tạm dừng'; });
  }
  const bpmText = () => { const d = realBands(live.bpm); return `Chu kỳ ${vi(60 / live.bpm, 2)} s · đổ đầy thất ${vi(d[0] + d[1], 2)} s · cung lượng tim ≈ ${vi((live.bpm * SV) / 1000, 1)} L/phút`; };
  window.IMAT_HEART_ANATOMY = {
    setMode(mode) { live.mode = mode; live.paused = false; live.optIn = true; live.hold = 0; sync(); kick(); },
    togglePause() { live.paused = !live.paused; if (!live.paused) live.optIn = true; live.hold = 0; sync(); kick(); },
    scrub(ms) { live.paused = true; live.hold = 0; live.rate = 0; jumpTo(Number(ms) / 1000); sync(); draw(); },
    setBpm(v) {
      live.bpm = Number(v);
      document.querySelectorAll('[data-ha-bpm]').forEach((el) => { el.textContent = `${live.bpm} nhịp/phút`; });
      document.querySelectorAll('[data-ha-bpmnote]').forEach((el) => { el.textContent = bpmText(); });
    }
  };

  // ---------------------------------------------------------------------------
  // 5. BIỂU ĐỒ + ĐIỀU KHIỂN
  // ---------------------------------------------------------------------------
  const X0 = 40, X1 = 548;
  const cx = (m) => X0 + (m / T) * (X1 - X0), py = (p) => 132 - (p / 130) * 104, vy = (v) => 208 - ((v - 40) / 90) * 48, ey = (x) => 256 - x * 30;
  let traces = null;
  const trace = (f) => Array.from({ length: 333 }, (_, i) => { const m = Math.min(T - 1e-6, (i / 332) * T); return `${i ? 'L' : 'M'}${n1(cx(m))} ${n1(f(m))}`; }).join('');
  function chart(ctx) {
    traces = traces || { lv: trace((m) => py(C.lv(m))), ao: trace((m) => py(C.ao(m))), la: trace((m) => py(C.la(m))), rv: trace((m) => py(C.rv(m))), v: trace((m) => vy(C.v(m))), e: trace((m) => ey(ecgAt(m))) };
    const tick = (y, t) => `<line x1="${X0}" x2="${X1}" y1="${n1(y)}" y2="${n1(y)}" class="ha-grid"/><text x="${X0 - 6}" y="${n1(y + 4)}" text-anchor="end" class="ha-axis">${t}</text>`;
    const mark = (m, t) => `<line x1="${n1(cx(m))}" x2="${n1(cx(m))}" y1="24" y2="262" class="ha-smark"/><text x="${n1(cx(m))}" y="276" text-anchor="middle" class="ha-stag">${t}</text>`;
    return `<div class="ha-chart"><div class="ha-chart-head"><b>Wiggers diagram · Áp suất, thể tích, ECG</b><span class="ha-key"><span><i style="background:${OXY}"></i>Thất trái (LV)</span><span><i class="is-dash"></i>ĐM chủ (Aorta)</span><span><i style="background:#F59E0B"></i>Nhĩ trái (LA)</span><span><i style="background:${DEOXY}"></i>Thất phải (RV)</span></span></div>
      <svg viewBox="0 0 560 284" class="w-full h-auto" role="img" aria-label="Biểu đồ Wiggers: áp suất thất trái, động mạch chủ, nhĩ trái, thất phải, thể tích thất trái và điện tâm đồ">
      ${BANDS.map((b, i) => `<rect x="${n1(cx(b[0]))}" y="8" width="${n1(cx(b[1]) - cx(b[0]))}" height="254" class="ha-band ${i === ctx.stepIdx ? 'is-active' : ''}" onclick="IMAT_ANATOMY_SIM.goStep(${i})"/><text x="${n1(cx((b[0] + b[1]) / 2))}" y="20" text-anchor="middle" class="ha-num ${i === ctx.stepIdx ? 'is-active' : ''}">${i + 1}</text>`).join('')}
      ${[0, 40, 80, 120].map((p) => tick(py(p), p)).join('')}${[50, 120].map((v) => tick(vy(v), v)).join('')}
      ${mark(0.45, 'S1')}${mark(0.75, 'S2')}
      <text x="${X0 + 4}" y="${py(120) - 5}" class="ha-axis">mmHg</text><text x="${X0 + 4}" y="${vy(120) - 5}" class="ha-axis">mL (LV)</text><text x="${X0 + 4}" y="${ey(0) - 8}" class="ha-axis">ECG</text>
      <path d="${traces.rv}" class="ha-curve" stroke="${DEOXY}"/><path d="${traces.la}" class="ha-curve" stroke="#F59E0B"/><path d="${traces.ao}" class="ha-curve ha-curve-ao"/><path d="${traces.lv}" class="ha-curve" stroke="${OXY}" stroke-width="2.6"/><path d="${traces.v}" class="ha-curve ha-ink"/><path d="${traces.e}" class="ha-curve ha-ink"/>
      <line x1="${X0}" x2="${X0}" y1="8" y2="262" class="ha-cursor"/></svg></div>`;
  }
  function controls() {
    const btn = (m, t) => `<button type="button" data-ha-mode="${m}" aria-pressed="${live.mode === m && !live.paused}" onclick="IMAT_HEART_ANATOMY.setMode('${m}')" class="ha-btn">${t}</button>`;
    const out = (key, name, unit) => `<div><dt>${name}</dt><dd><span data-ha-out="${key}"></span>${unit}</dd></div>`;
    return `<div class="anat-parts-card ha-controls">
      <div class="ha-now" data-ha-out="phase"></div>
      <dl class="ha-read">${out('lv', 'Thất trái (LV)', ' mmHg')}${out('ao', 'ĐM chủ (Aorta)', ' mmHg')}${out('la', 'Nhĩ trái (LA)', ' mmHg')}${out('rv', 'Thất phải (RV)', ' mmHg')}${out('v', 'Thể tích LV', ' mL')}${out('avs', 'Van nhĩ–thất (AV)', '')}${out('sls', 'Van bán nguyệt (SL)', '')}</dl>
      <div class="ha-row">${btn('step', 'Lặp pha đang học')}${btn('cycle', 'Cả chu kỳ (chậm)')}${btn('real', 'Nhịp thật')}<button type="button" data-ha-pause onclick="IMAT_HEART_ANATOMY.togglePause()" class="ha-btn">${live.paused ? '▶ Chạy tiếp' : '❚❚ Tạm dừng'}</button></div>
      <label class="ha-range">Kéo để xem từng thời điểm trong chu kỳ<input type="range" class="ha-scrub" min="0" max="829" step="3" value="${Math.round(live.m * 1000)}" oninput="IMAT_HEART_ANATOMY.scrub(this.value)"></label>
      <label class="ha-range"><span>Nhịp tim (Heart rate): <b data-ha-bpm>${live.bpm} nhịp/phút</b></span><input type="range" min="50" max="150" step="1" value="${live.bpm}" oninput="IMAT_HEART_ANATOMY.setBpm(this.value)"></label>
      <p class="ha-note" data-ha-bpmnote>${bpmText()}</p>
      <p class="ha-note">Nhịp nhanh làm <b>tâm trương ngắn lại</b> nhiều hơn tâm thu. Cung lượng tim ở đây tính với thể tích nhát bóp cố định 70 mL; biểu đồ vẽ ở 72 nhịp/phút.</p></div>`;
  }

  const STYLES = `
  .ha-heart { --ha-m1:#F3A6A0; --ha-m2:#D9716F; --ha-m3:#B94A50; --ha-o1:#F87171; --ha-o2:#DC2626; --ha-d1:#6FA5F8; --ha-d2:#2563EB; --ha-line:#5B1B24; --ha-endo:#FBD5CF; --ha-valve:#FFF6E3; --ha-ow:#C2555A; --ha-dw:#7C8FC4; --ha-fatc:#F6D77A; font-family:'Be Vietnam Pro',sans-serif; }
  html.dark .ha-heart { --ha-m1:#D98882; --ha-m2:#B65556; --ha-m3:#8E343C; --ha-line:#2A0B10; --ha-endo:#E9B4AD; --ha-o1:#EF5B5B; --ha-o2:#B91C1C; --ha-d1:#5B93EE; --ha-d2:#1D4ED8; --ha-ow:#A34248; --ha-dw:#6277B4; --ha-fatc:#D9B95A; }
  .ha-vwall,.ha-vlumen,.ha-vsheen { fill:none; stroke-linecap:butt; stroke-linejoin:round; }
  .ha-vwall-ox { stroke:var(--ha-ow); } .ha-vwall-de { stroke:var(--ha-dw); }
  .ha-v-ox { stroke:url(#ha-ox); } .ha-v-de { stroke:url(#ha-de); } .ha-vsheen { stroke:#fff; opacity:.2; pointer-events:none; }
  .ha-epi { fill:url(#ha-muscle); stroke:var(--ha-line); stroke-width:2.4; stroke-linejoin:round; }
  .ha-region { fill:transparent; stroke:transparent; }
  .ha-fiber { fill:none; stroke:var(--ha-line); stroke-width:1.3; opacity:.24; stroke-linecap:round; pointer-events:none; }
  .ha-endo path { fill:none; stroke:var(--ha-endo); stroke-width:6; }
  .ha-cav { stroke:none; } .ha-c-ox { fill:url(#ha-ox); } .ha-c-de { fill:url(#ha-de); }
  .ha-trab { fill:var(--ha-m2); stroke:var(--ha-endo); stroke-width:1.2; }
  .ha-pap { fill:var(--ha-m2); stroke:var(--ha-line); stroke-width:1.4; stroke-linejoin:round; }
  .ha-chord { fill:none; stroke:var(--ha-valve); stroke-width:1.3; }
  .ha-leaf { fill:var(--ha-valve); stroke:var(--ha-line); stroke-width:1.2; stroke-linejoin:round; }
  .ha-cusp { fill:none; stroke:var(--ha-valve); stroke-width:4.6; stroke-linecap:round; }
  .ha-hit { fill:none; stroke:#FACC15; stroke-width:16; stroke-linejoin:round; stroke-linecap:round; pointer-events:stroke; stroke-opacity:0; }
  .ha-hit[data-k="tri"],.ha-hit[data-k="mit"] { stroke-opacity:calc(var(--ha-fav,0) * .75); } .ha-hit[data-k="pul"],.ha-hit[data-k="aov"] { stroke-opacity:calc(var(--ha-fsemi,0) * .75); }
  .ha-fat { fill:var(--ha-fatc); stroke:var(--ha-line); stroke-width:1; } .ha-cor-a { fill:#DC2626; stroke:#fff; stroke-width:1; } .ha-cor-v { fill:#2563EB; stroke:#fff; stroke-width:1; }
  .ha-rbc-ox { fill:#FCA5A5; stroke:#991B1B; stroke-width:1; } .ha-rbc-de { fill:#BFDBFE; stroke:#1E3A8A; stroke-width:1; } .ha-rbc-in { fill:#0F172A; opacity:.2; }
  [data-spots] .ha-cell { opacity:.42; }
  .ha-nerve { fill:none; stroke:${NERVE}; stroke-width:4; stroke-linecap:round; stroke-linejoin:round; opacity:0; } .ha-node { fill:${NERVE}; stroke:#713F12; stroke-width:1.6; }
  .ha-part { cursor:pointer; outline:none; }
  .ha-part.is-picked .ha-cav,.ha-part:focus-visible .ha-cav,.ha-part.is-picked .ha-region,.ha-part:focus-visible .ha-region { stroke:#FACC15; stroke-width:4.5; }
  .ha-part.is-picked .ha-region { fill:#FACC15; fill-opacity:.22; }
  .ha-part.is-picked .ha-vwall,.ha-part:focus-visible .ha-vwall { stroke:#FACC15; }
  .ha-part.is-picked .ha-leaf,.ha-part.is-picked .ha-pap,.ha-part:focus-visible .ha-leaf { fill:#FACC15; } .ha-part.is-picked .ha-cusp,.ha-part.is-picked .ha-chord,.ha-part:focus-visible .ha-cusp { stroke:#FACC15; }
  .ha-part.is-picked .ha-node { stroke:#FACC15; stroke-width:7; paint-order:stroke; }
  .ha-lbl line { stroke:var(--text-primary); stroke-width:1.1; opacity:.75; } .ha-lbl circle { fill:var(--text-primary); stroke:var(--anat-stage-bg); stroke-width:1.2; }
  .ha-lbl text { paint-order:stroke; stroke:var(--anat-stage-bg); stroke-width:4px; stroke-linejoin:round; }
  .ha-en { font-size:14.5px; font-weight:700; fill:var(--text-primary); } .ha-vi { font-size:13.5px; font-weight:500; fill:var(--text-secondary); }
  .ha-in text { text-anchor:middle; font-size:23px; font-weight:700; fill:#fff; paint-order:stroke; stroke:rgba(15,23,42,.62); stroke-width:4px; stroke-linejoin:round; } .ha-in .ha-in-vi { font-size:14px; font-weight:700; }
  .ha-sound { opacity:0; } .ha-sound rect { fill:var(--bg-card); stroke:#E11D48; stroke-width:2.4; } .ha-sound text { text-anchor:middle; } .ha-sound-big { font-size:18px; font-weight:700; fill:var(--text-primary); } .ha-sound-sub { font-size:12.5px; font-weight:600; fill:var(--text-secondary); }
  .ha-chart-head { display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 14px; font-size:12.5px; color:var(--text-primary); } .ha-key { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:11.5px; color:var(--text-secondary); }
  .ha-key i { display:inline-block; width:14px; height:3px; margin-right:5px; vertical-align:middle; } .ha-key i.is-dash { height:0; border-top:2px dashed var(--text-secondary); }
  .ha-band { fill:transparent; cursor:pointer; } .ha-band:hover { fill:var(--bg-subtle); } .ha-band.is-active { fill:var(--accent-soft); }
  .ha-num { font:700 12px 'JetBrains Mono',monospace; fill:var(--text-secondary); pointer-events:none; } .ha-num.is-active { fill:var(--accent); }
  .ha-grid { stroke:var(--border-color); pointer-events:none; } .ha-axis { font:500 11px 'JetBrains Mono',monospace; fill:var(--text-secondary); pointer-events:none; }
  .ha-curve { fill:none; stroke-width:2; stroke-linejoin:round; pointer-events:none; } .ha-curve-ao { stroke:var(--text-secondary); stroke-dasharray:5 4; } .ha-ink { stroke:var(--text-primary); }
  .ha-smark { stroke:#E11D48; stroke-dasharray:2 3; pointer-events:none; } .ha-stag { font:700 12px 'JetBrains Mono',monospace; fill:#E11D48; } html.dark .ha-stag { fill:#FB7185; } .ha-cursor { stroke:var(--accent); stroke-width:1.8; pointer-events:none; }
  .ha-now { font-size:14px; font-weight:700; color:var(--text-primary); }
  .ha-read { display:grid; grid-template-columns:repeat(auto-fill,minmax(132px,1fr)); gap:8px 14px; margin:10px 0 14px; } .ha-read dt { font-size:12px; color:var(--text-secondary); } .ha-read dd { margin:0; font:600 15px 'JetBrains Mono',monospace; color:var(--text-primary); font-variant-numeric:tabular-nums; }
  .ha-read [data-open="true"] { color:#15803D; } .ha-read [data-open="false"] { color:#BE123C; } html.dark .ha-read [data-open="true"] { color:#4ADE80; } html.dark .ha-read [data-open="false"] { color:#FB7185; }
  .ha-row { display:flex; flex-wrap:wrap; gap:8px; } .ha-btn { min-height:44px; padding:8px 14px; border:2px solid var(--text-primary); border-radius:12px; background:var(--bg-card); color:var(--text-primary); font-size:13px; font-weight:700; } .ha-btn[aria-pressed="true"] { background:#FDE46B; color:#1B2430; } .ha-btn:active { transform:translate(2px,2px); }
  .ha-range { display:block; margin-top:12px; font-size:13px; font-weight:600; color:var(--text-primary); } .ha-range input { display:block; width:100%; min-height:36px; accent-color:var(--accent); } .ha-note { margin-top:4px; font-size:12.5px; line-height:1.6; color:var(--text-secondary); }
  @media (max-width:1023px) { .anat-player :has(> .anat-stage-col):has(.ha-heart) { display:flex; flex-direction:column; align-items:stretch; } .anat-player:has(.ha-heart) .anat-stage-col { position:static; max-height:none; overflow:visible; } }
  @media (max-width:767px) { .ha-labels { display:none; } .ha-in text { font-size:30px; } .ha-in .ha-in-vi { display:none; } }
  `;

  // ---------------------------------------------------------------------------
  // 6. NỘI DUNG
  // ---------------------------------------------------------------------------
  const old = DATA.get('heart'), base = old ? old.parts : {};
  const def = (id, dot, x, y, trap, own) => { const b = own || base[id] || {}; return { vi: b.vi || id, en: b.en || id, metrics: b.metrics || '', role: `${b.role || ''}${trap ? ` ⚠️ Bẫy IMAT: ${trap}` : ''}`, dot, pin: { x, y } }; };
  const O = OXY, D = DEOXY;

  DATA.register({
    id: ID, subject: 'bio', code: 'Bio 4.1', shortTitle: 'Tim người · Giải phẫu',
    title: 'Tim người: giải phẫu & chu trình tim (Human Heart & Cardiac Cycle)',
    subtitle: 'Mặt cắt trán nhìn từ phía trước, bên phải người bệnh nằm bên trái hình',
    accentColor: OXY, defaultPart: 'lv',
    legend: [{ color: OXY, label: 'Máu giàu O₂ (Oxygenated)' }, { color: DEOXY, label: 'Máu nghèo O₂ (Deoxygenated)' }, { color: NERVE, label: 'Xung điện (Impulse)' }],
    parts: {
      vena_cava: def('vena_cava', D, 206, 110), ra: def('ra', D, 185, 345),
      tricuspid: def('tricuspid', D, 252, 420, 'van ba lá (tricuspid) ở bên PHẢI, van hai lá ở bên TRÁI.'),
      rv: def('rv', D, 322, 385, 'mỗi nhịp thất phải bơm cùng thể tích với thất trái (~70 mL), chỉ khác áp suất.'),
      pulm_valve: def('pulm_valve', D, 340, 258), pulm_artery: def('pulm_artery', D, 520, 152, 'là động mạch nhưng mang máu NGHÈO O₂.'),
      pulm_veins: def('pulm_veins', O, 566, 228, 'là tĩnh mạch nhưng mang máu GIÀU O₂.'), la: def('la', O, 458, 240),
      mitral: def('mitral', O, 466, 325), lv: def('lv', O, 452, 440, 'thành dày vì phải tạo áp suất cao, không phải vì chứa nhiều máu hơn.'),
      aortic_valve: def('aortic_valve', O, 396, 306), aorta: def('aorta', O, 322, 140),
      lv_wall: def('', '#D9716F', 520, 450, 'động mạch vành nuôi cơ tim chủ yếu trong tâm trương, khi cơ giãn.', { vi: 'Thành cơ thất trái', en: 'left ventricular myocardium', role: 'Lớp cơ dày nhất của tim, khoảng gấp 3 lần thành thất phải. Khi co, thành dày lên và buồng thất hẹp lại.', metrics: 'LV ~10–15 mm · RV ~3–5 mm' }),
      septum: def('', '#D9716F', 392, 470, 'thông liên thất làm máu đi từ trái sang phải, vì áp suất thất trái cao hơn.', { vi: 'Vách liên thất', en: 'interventricular septum', role: 'Vách cơ ngăn hai tâm thất, giữ cho máu giàu và nghèo O₂ không trộn lẫn. Bó His và hai nhánh chạy trong vách này.', metrics: 'Dày ~6–11 mm' }),
      papillary: def('', '#FDE7C5', 306, 510, 'cơ nhú KHÔNG kéo van mở; chúng căng dây chằng để lá van khỏi lật ngược lên nhĩ.', { vi: 'Cơ nhú & dây chằng', en: 'papillary muscles & chordae tendineae', role: 'Cơ nhú co cùng tâm thất, kéo căng dây chằng gắn vào mép lá van nhĩ–thất.', metrics: 'Chỉ có ở van nhĩ–thất, không có ở van bán nguyệt' }),
      conduction: def('', NERVE, 224, 244, 'xung bị trễ ~0,1 s ở nút AV để nhĩ co xong trước khi thất co.', { vi: 'Hệ dẫn truyền (nút SA → AV → His → Purkinje)', en: 'conduction system', role: 'Nút xoang nhĩ (SA node) tự phát nhịp. Xung lan khắp hai nhĩ, qua nút AV, bó His, hai nhánh bó rồi mạng Purkinje, làm thất co từ mỏm lên.', metrics: 'Nút SA 60–100 lần/phút' })
    },
    quizPins: ['vena_cava', 'ra', 'tricuspid', 'rv', 'pulm_valve', 'pulm_artery', 'pulm_veins', 'la', 'mitral', 'lv', 'aortic_valve', 'aorta', 'septum', 'papillary', 'conduction'],
    steps: [
      { short: 'Đổ đầy thụ động', title: 'Pha 1: Đổ đầy thụ động (Passive ventricular filling)', tag: 'Van nhĩ–thất MỞ · Van bán nguyệt ĐÓNG',
        mechanism: 'Cả tim đang giãn. Máu về <b>nhĩ phải (right atrium)</b> qua tĩnh mạch chủ và về <b>nhĩ trái (left atrium)</b> qua tĩnh mạch phổi. Áp suất nhĩ cao hơn thất một chút nên <b>van ba lá (tricuspid)</b> và <b>van hai lá (mitral)</b> mở, máu chảy thẳng xuống thất. Khoảng <b>70%</b> lượng đổ đầy diễn ra ở pha này.',
        physiology: [['Áp suất nhĩ trái', '~9 → 7 mmHg'], ['Áp suất thất trái', '~3–6,5 mmHg'], ['Áp suất động mạch chủ', '96 → ~84 mmHg'], ['Van nhĩ–thất (AV)', 'MỞ', 'open'], ['Van bán nguyệt (SL)', 'ĐÓNG', 'closed'], ['Thể tích thất trái', '50 → 99 mL']],
        clinical: 'Nhịp tim quá nhanh làm pha này ngắn lại: thất đổ đầy kém và động mạch vành ít thời gian tưới máu. Thử kéo thanh nhịp tim để thấy thời gian đổ đầy giảm.',
        trap: 'Bẫy: phần lớn máu xuống thất là <b>thụ động</b>, không phải nhờ nhĩ co.' },
      { short: 'Tâm thu nhĩ', title: 'Pha 2: Tâm thu nhĩ (Atrial systole)', tag: 'Sóng P · Đạt EDV 120 mL',
        mechanism: '<b>Nút SA (sinoatrial node)</b> phát xung, sóng khử cực lan khắp hai nhĩ (<b>sóng P</b>). Hai nhĩ co cùng lúc, đẩy thêm khoảng <b>30%</b> máu xuống thất, đưa thất tới <b>thể tích cuối tâm trương (end-diastolic volume, EDV)</b>. Xung dừng ngắn ở <b>nút AV</b> trước khi xuống thất.',
        physiology: [['Áp suất nhĩ trái', 'đỉnh ~12 mmHg (sóng a)'], ['Áp suất thất trái', '~10 mmHg'], ['Van nhĩ–thất (AV)', 'MỞ', 'open'], ['Van bán nguyệt (SL)', 'ĐÓNG', 'closed'], ['Thể tích thất trái', '99 → 120 mL (EDV)'], ['ECG', 'sóng P, đoạn PR']],
        clinical: 'Trong <b>rung nhĩ (atrial fibrillation)</b> sóng P biến mất và mất phần nhĩ đẩy thêm; máu ứ trong nhĩ dễ tạo huyết khối.',
        trap: 'Bẫy: tim có tính <b>tự động (myogenic)</b>. Thần kinh chỉ chỉnh nhịp nhanh hay chậm, không ra lệnh cho từng nhịp.' },
      { short: 'Tâm thu thất', title: 'Pha 3: Tâm thu thất (Ventricular systole)', tag: 'QRS · S1 “Lub” · co đẳng tích → tống máu',
        mechanism: 'Xung theo <b>bó His</b> và <b>mạng Purkinje</b> làm hai thất co từ mỏm lên. Áp suất thất vượt nhĩ, <b>van nhĩ–thất đóng</b>: tiếng <b>S1</b>. Trong ~0,05 s đầu cả bốn van đều đóng, thể tích không đổi (<b>co đẳng tích</b>). Khi thất trái vượt ~80 mmHg, <b>van động mạch chủ</b> mở và thất tống <b>70 mL</b>; thất phải cùng lúc bơm lên phổi.',
        physiology: [['Áp suất thất trái', '~9 → đỉnh ~120 mmHg'], ['Áp suất thất phải', 'đỉnh ~25 mmHg'], ['Van nhĩ–thất (AV)', 'ĐÓNG (S1)', 'closed'], ['Van bán nguyệt (SL)', 'MỞ sau pha đẳng tích', 'open'], ['Thể tích nhát bóp', '120 − 50 = 70 mL'], ['Phân suất tống máu', '70/120 ≈ 58%']],
        clinical: '<b>Hở van hai lá (mitral regurgitation)</b>: máu phụt ngược lên nhĩ trái khi thất co. <b>Hẹp van động mạch chủ (aortic stenosis)</b>: thất trái phải tạo áp suất cao hơn và dày dần lên.',
        trap: 'Bẫy: tiếng tim là do van <b>ĐÓNG</b>, không phải mở. Hai thất tống <b>cùng thể tích</b>, dù áp suất thất trái cao gấp ~5 lần.' },
      { short: 'Giãn đẳng tích', title: 'Pha 4: Giãn đẳng tích (Isovolumetric relaxation)', tag: 'Sóng T · S2 “Dub” · cả bốn van ĐÓNG',
        mechanism: 'Thất tái cực và giãn, áp suất tụt dưới áp suất động mạch. Máu dội ngược làm đầy các túi van, <b>van bán nguyệt (semilunar valves)</b> đóng: tiếng <b>S2</b>. Áp suất thất vẫn còn cao hơn nhĩ nên van nhĩ–thất chưa mở. Cả bốn van đóng, thất giữ nguyên <b>thể tích cuối tâm thu (end-systolic volume, ESV)</b>.',
        physiology: [['Áp suất thất trái', '~98 → ~9 mmHg'], ['Áp suất động mạch chủ', '~95–99 mmHg (khuyết dicrotic)'], ['Áp suất nhĩ trái', '~11 mmHg (sóng v)'], ['Van nhĩ–thất (AV)', 'ĐÓNG', 'closed'], ['Van bán nguyệt (SL)', 'ĐÓNG (S2)', 'closed'], ['Thể tích thất trái', '50 mL (ESV)']],
        clinical: '<b>Hở van động mạch chủ (aortic regurgitation)</b>: máu rò ngược về thất trái trong tâm trương nên huyết áp tâm trương thấp.',
        trap: 'Bẫy: ESV không bằng 0. Sau mỗi nhát bóp, thất trái vẫn còn ~50 mL máu.' }
    ],
    stage, chart, controls, styles: STYLES
  });

  // Đặt tab ngay sau module tim sẵn có.
  [DATA.modules, DATA.allModules].forEach((list) => {
    if (!Array.isArray(list)) return;
    const from = list.findIndex((m) => m.id === ID), to = list.findIndex((m) => m.id === 'heart');
    if (from > 0 && to >= 0) list.splice(to + 1, 0, list.splice(from, 1)[0]);
  });
})();
