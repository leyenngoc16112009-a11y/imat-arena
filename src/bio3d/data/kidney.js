// Dữ liệu học thuật bổ sung cho Bio 4.5 · Thận 3D: bộ phận mới, ca bệnh/thuốc, Feynman, thẻ Anki.
const P = (en, vi, role, metrics, trap, lesion) => ({ en, vi, role, metrics, trap, lesion });
export const PARTS = {
  peritubular: P('Peritubular capillaries', 'Mao mạch quanh ống', 'Mạng mao mạch sinh ra từ tiểu động mạch đi, quấn quanh ống lượn gần và xa. Áp suất thủy tĩnh thấp, áp suất keo cao nên hút nước và chất tan được tái hấp thu trở lại máu.', 'Nối tiếp tiểu động mạch đi', 'Có HAI mạng mao mạch nối tiếp: cầu thận (LỌC) rồi mao mạch quanh ống (TÁI HẤP THU). Giữa chúng là tiểu động mạch đi.'),
  nkcc: P('NKCC2 (Na⁺-K⁺-2Cl⁻ cotransporter)', 'Chất đồng vận chuyển NKCC2', 'Ở đoạn dày của nhánh lên quai Henle, NKCC2 kéo Na⁺, K⁺ và 2 Cl⁻ từ lòng ống vào tế bào. Đây là nền tảng của gradient tủy (nhân ngược dòng). Nhánh này không thấm nước.', 'Tái hấp thu ~25% Na⁺ lọc', 'Furosemide (lợi tiểu quai) chặn NKCC2: gradient tủy sụp đổ nên KHÔNG cô đặc được nước tiểu dù có ADH, mất cả Na⁺, K⁺, Ca²⁺.'),
  enac: P('ENaC & Na⁺/K⁺-ATPase (aldosterone)', 'Kênh ENaC & bơm Na⁺/K⁺', 'Ở ống lượn xa cuối và ống góp, aldosterone tăng số kênh ENaC và bơm Na⁺/K⁺-ATPase: Na⁺ (và nước đi theo) được giữ lại, K⁺ bị thải vào nước tiểu.', 'Aldosterone → giữ Na⁺, mất K⁺', 'Aldosterone do VỎ thượng thận tiết khi Na⁺ máu thấp / huyết áp thấp (renin–angiotensin). Cường aldosterone gây hạ K⁺ máu.'),
  osm_cortex: P('Cortex interstitium', 'Dịch kẽ vỏ thận', 'Dịch kẽ ở vỏ thận đẳng trương với huyết tương.', '~300 mOsm/L', 'Dịch lọc rời ống lượn gần vẫn ~300 mOsm/L dù đã mất nước và chất tan: nước và Na⁺ được hấp thu theo tỉ lệ.'),
  osm_mid: P('Outer medulla interstitium', 'Dịch kẽ tủy ngoài', 'Độ thẩm thấu tăng dần khi đi sâu vào tủy nhờ bơm NKCC2 ở nhánh lên.', '~300 → 700 mOsm/L', 'Độ thẩm thấu tăng theo độ sâu ở dịch kẽ, không phải trong mọi đoạn ống.'),
  osm_tip: P('Inner medulla interstitium', 'Dịch kẽ tủy trong (nhú)', 'Vùng ưu trương nhất, nơi ADH cho phép nước ra khỏi ống góp. Urea cũng góp phần.', '~1200 mOsm/L (giảm khi chặn NKCC2)', 'Gradient tủy là TRẦN cô đặc: nước tiểu không thể đặc hơn dịch kẽ sâu nhất.')
};
export const LESION = {
  glomerulus: 'Viêm cầu thận / tổn thương màng lọc: protein niệu, tiểu máu, phù.',
  pct: 'Hội chứng Fanconi: mất glucose, amino acid, phosphate, HCO₃⁻ qua nước tiểu.',
  desc: 'Mất khả năng cô đặc nước tiểu khi gradient tủy bị phá.',
  asc: 'Ức chế NKCC2 (furosemide) hoặc hội chứng Bartter: mất muối, hạ K⁺ máu, tiểu nhiều.',
  dct: 'Thiazide chặn NCC: giảm Na⁺ tái hấp thu, tăng Ca²⁺ tái hấp thu.',
  cd: 'Mất ADH hoặc kháng ADH: ống góp không thấm nước, nước tiểu loãng, nhiều.'
};
export const PATH_INFO = {
  normal: { vi: 'Bình thường', en: 'Normal hydration', text: 'ADH vừa phải, một phần kênh AQP2 mở; gradient tủy 300 → 1200 mOsm/L cho phép nước tiểu đặc vừa.', trap: 'ADH tăng tái hấp thu NƯỚC; aldosterone tăng tái hấp thu Na⁺. ADH do vùng dưới đồi tổng hợp, thùy sau tuyến yên giải phóng.' },
  dehyd: { vi: 'Mất nước (ADH cao)', en: 'Dehydration · high ADH', text: 'Áp suất thẩm thấu máu tăng kích thích vùng dưới đồi: ADH tăng, AQP2 chèn vào màng ống góp, nước đi ra tủy ưu trương. Nước tiểu ít và đặc (tới ~1200 mOsm/L); aldosterone cũng tăng để giữ Na⁺.', trap: 'Cơ thể mất nước: nước tiểu ĐẶC và ÍT, không phải loãng. Uống thêm nước làm ADH giảm.' },
  overhyd: { vi: 'Thừa nước (ADH thấp)', en: 'Overhydration · low ADH', text: 'Máu loãng, ADH bị ức chế, rất ít AQP2 ở ống góp: nước ở lại trong ống. Nước tiểu nhiều và loãng (~60–100 mOsm/L).', trap: 'Thận có thể loãng nước tiểu tới ~50–60 mOsm/L; uống quá nhiều nước nhanh vẫn gây hạ Na⁺ máu.' },
  di: { vi: 'Đái tháo nhạt (mất ADH)', en: 'Diabetes insipidus · no ADH', text: 'Không có ADH (đái tháo nhạt trung ương) hoặc ống góp kháng ADH (do thận): không có AQP2 trên màng đỉnh, ống góp không thấm nước. Nước tiểu 10 L/ngày hoặc hơn, rất loãng.', trap: 'Đái tháo NHẠT: glucose bình thường, nước tiểu nhạt (insipid). Đái tháo ĐƯỜNG: glucose cao, nước tiểu ngọt. Hai bệnh không liên quan.' },
  loop: { vi: 'Lợi tiểu quai (chặn NKCC2)', en: 'Loop diuretic · NKCC2 blocked', text: 'Chặn NKCC2 ở nhánh lên dày: Na⁺, K⁺, Cl⁻ không được bơm ra, gradient tủy sụp đổ (trần ~400 mOsm/L). Dù ADH bình thường, nước không bị kéo ra khỏi ống góp: nước tiểu nhiều, đẳng trương, mất nhiều Na⁺ và K⁺.', trap: 'Furosemide chặn NKCC2 ở nhánh lên DÀY của quai Henle, không phải ống lượn gần. Tác dụng phụ: hạ K⁺, hạ Ca²⁺ và Mg²⁺ máu.' }
};
export const FEYNMAN = {
  kidney: { q: ['Trong 1 câu: nước tiểu đi từ đâu tới đâu sau khi được tạo ra?', 'In one sentence: where does urine travel after it is formed?'], a: ['Nước tiểu rời nhú thận, vào đài thận nhỏ, đài thận lớn, bể thận rồi xuống niệu quản tới bàng quang.', 'Urine leaves the renal papilla into the minor and major calyces, then the renal pelvis and down the ureter to the bladder.'] },
  nephron: { q: ['Trong 1 câu: ADH làm nước tiểu đặc hơn bằng cách nào?', 'In one sentence: how does ADH make urine more concentrated?'], a: ['ADH gắn thụ thể V2, đưa kênh aquaporin-2 vào màng ống góp nên nước thẩm thấu ra tủy ưu trương (nhờ gradient do quai Henle tạo), và nước tiểu trở nên ít và đặc.', 'ADH binds V2 receptors and inserts aquaporin-2 into the collecting duct membrane so water leaves by osmosis into the hypertonic medulla (the gradient built by the loop of Henle), leaving scant, concentrated urine.'] }
};
export const ANKI = [
  ['[Bio 4.5] Hai nhánh quai Henle khác nhau thế nào về tính thấm?<br><i>Descending vs ascending limb permeability?</i>', 'Nhánh XUỐNG thấm NƯỚC (không thấm muối) nên dịch đặc dần 300→1200; nhánh LÊN không thấm nước, bơm Na⁺/K⁺/Cl⁻ ra ngoài nên dịch loãng 1200→100.<br><b>⚠️ Bẫy IMAT:</b> đề hay đảo hai nhánh.', 'IMAT Bio_4_5 3D kidney loop'],
  ['[Bio 4.5] ADH tác động lên đâu và bằng cách nào?<br><i>Where and how does ADH act?</i>', 'Ống lượn xa cuối và ống góp: gắn V2 → cAMP → chèn aquaporin-2 vào màng đỉnh → tăng tái hấp thu nước, nước tiểu ít và đặc.<br><b>⚠️ Bẫy IMAT:</b> ADH tác động lên NƯỚC; aldosterone lên Na⁺.', 'IMAT Bio_4_5 3D kidney adh'],
  ['[Bio 4.5] Aldosterone: nơi tiết, tác dụng, hệ quả lên K⁺?<br><i>Aldosterone: source, action, K⁺ effect?</i>', 'Vỏ thượng thận; tăng kênh ENaC và bơm Na⁺/K⁺-ATPase ở ống lượn xa/ống góp: giữ Na⁺ (kéo nước), thải K⁺ (hạ K⁺ máu khi thừa).', 'IMAT Bio_4_5 3D kidney aldosterone'],
  ['[Bio 4.5] Lợi tiểu quai (furosemide) tác động ở đâu? Hệ quả?<br><i>Loop diuretic site and effect?</i>', 'Chặn NKCC2 ở nhánh lên dày quai Henle: gradient tủy sụp, không cô đặc được nước tiểu, mất Na⁺, K⁺, Ca²⁺, nước tiểu nhiều, đẳng trương.', 'IMAT Bio_4_5 3D kidney loop-diuretic'],
  ['[Bio 4.5] Đái tháo nhạt khác đái tháo đường thế nào?<br><i>Diabetes insipidus vs mellitus?</i>', 'Đái tháo nhạt: thiếu/kháng ADH, nước tiểu rất loãng, glucose bình thường. Đái tháo đường: glucose cao vượt ngưỡng thận (~180 mg/dL), glucose trong nước tiểu kéo nước theo.', 'IMAT Bio_4_5 3D kidney diabetes-insipidus'],
  ['[Bio 4.5] Hai mạng mao mạch của nephron là gì?<br><i>The two capillary beds of a nephron?</i>', 'Cầu thận (lọc, giữa hai tiểu động mạch) và mao mạch quanh ống/mạch thẳng (tái hấp thu, sau tiểu động mạch đi).', 'IMAT Bio_4_5 3D kidney capillaries']
];
