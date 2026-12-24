// Bảng tuần hoàn: nhóm, phản ứng, màu ngọn lửa, oxit chu kì 3, xu hướng và bộ so sánh. Chỉ dữ liệu.

export const GROUPS = [
  { id: 'IA', groups: [1], vi: 'Kim loại kiềm', en: 'Alkali metals', valence: 'ns¹ → ion +1', trend: ['Đi xuống nhóm phản ứng MẠNH hơn: electron ngoài càng xa hạt nhân, càng dễ mất. H thuộc cột 1 nhưng không phải kim loại kiềm.', 'Reactivity INCREASES down the group: the outer electron is further out and easier to lose. H sits in column 1 but is not an alkali metal.'], eq: ['2Na(s) + 2H2O(l) -> 2NaOH(aq) + H2(g)', '2K(s) + 2H2O(l) -> 2KOH(aq) + H2(g)'] },
  { id: 'IIA', groups: [2], vi: 'Kim loại kiềm thổ', en: 'Alkaline earth metals', valence: 'ns² → ion +2', trend: ['Phản ứng mạnh dần khi đi xuống, nhưng kém kim loại kiềm cùng chu kì. Be không phản ứng với nước, Mg chỉ phản ứng chậm (nhanh với hơi nước).', 'Reactivity increases down the group but is lower than IA. Be does not react with water; Mg reacts slowly (fast with steam).'], eq: ['Ca(s) + 2H2O(l) -> Ca(OH)2(aq) + H2(g)', 'Mg(s) + H2O(g) -> MgO(s) + H2(g)'] },
  { id: 'IIIA', groups: [13], vi: 'Nhóm Bo – Nhôm', en: 'Boron group', valence: 'ns² np¹ → +3', trend: ['B là á kim, Al là kim loại lưỡng tính; tính kim loại tăng khi đi xuống.', 'B is a metalloid, Al an amphoteric metal; metallic character increases downwards.'], eq: ['4Al(s) + 3O2(g) -> 2Al2O3(s)', '2Al(s) + 2NaOH(aq) + 2H2O(l) -> 2NaAlO2(aq) + 3H2(g)'] },
  { id: 'IVA', groups: [14], vi: 'Nhóm Cacbon', en: 'Carbon group', valence: 'ns² np²', trend: ['Chuyển từ phi kim (C) qua á kim (Si, Ge) đến kim loại (Sn, Pb).', 'Goes from non-metal (C) through metalloids (Si, Ge) to metals (Sn, Pb).'], eq: ['C(s) + O2(g) -> CO2(g)', 'SiO2(s) + 2NaOH(aq) -> Na2SiO3(aq) + H2O(l)'] },
  { id: 'VA', groups: [15], vi: 'Nhóm Nitơ', en: 'Pnictogens', valence: 'ns² np³ (np bán bão hòa)', trend: ['np³ bán bão hòa nên IE₁ cao bất thường so với nhóm VIA bên cạnh. N₂ rất trơ vì liên kết ba.', 'The half-filled np³ gives an unusually high IE₁ compared with group VIA. N₂ is unreactive because of its triple bond.'], eq: ['N2(g) + 3H2(g) <=> 2NH3(g)', '4P(s) + 5O2(g) -> P4O10(s)'] },
  { id: 'VIA', groups: [16], vi: 'Nhóm Oxi (chalcogen)', en: 'Chalcogens', valence: 'ns² np⁴ → −2', trend: ['Tính oxi hóa và tính phi kim giảm khi đi xuống: O > S > Se.', 'Oxidising and non-metallic character decrease downwards: O > S > Se.'], eq: ['2H2(g) + O2(g) -> 2H2O(l)', 'S(s) + O2(g) -> SO2(g)'] },
  { id: 'VIIA', groups: [17], vi: 'Halogen', en: 'Halogens', valence: 'ns² np⁵ → −1', trend: ['Đi xuống nhóm tính oxi hóa GIẢM: F₂ > Cl₂ > Br₂ > I₂. Halogen mạnh đẩy halogen yếu ra khỏi muối halogenua.', 'Oxidising power DECREASES downwards: F₂ > Cl₂ > Br₂ > I₂. A stronger halogen displaces a weaker one from its halide.'], eq: ['Cl2(g) + 2KBr(aq) -> 2KCl(aq) + Br2(aq)', 'Br2(aq) + 2KI(aq) -> 2KBr(aq) + I2(aq)', 'Cl2(g) + H2O(l) <=> HCl(aq) + HClO(aq)', 'Cl2(g) + 2NaOH(aq) -> NaCl(aq) + NaClO(aq) + H2O(l)'] },
  { id: 'VIIIA', groups: [18], vi: 'Khí hiếm', en: 'Noble gases', valence: 'ns² np⁶ (He: 1s²)', trend: ['Lớp ngoài bão hòa nên gần như trơ; IE₁ cao nhất mỗi chu kì. Xe và Kr vẫn tạo được vài hợp chất với F.', 'Full outer shell, almost inert; highest IE₁ of each period. Xe and Kr still form a few fluorides.'], eq: ['Xe(g) + 2F2(g) -> XeF4(s)'] },
  { id: 'd-block', groups: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], vi: 'Khối d (kim loại chuyển tiếp)', en: 'd-block metals', valence: '(n−1)d ns: khi tạo cation mất ns TRƯỚC', trend: ['Nhiều số oxi hóa, ion thường có màu, hay làm xúc tác. Zn (d¹⁰) và Sc³⁺ (d⁰) không màu; Zn, Sc thường không được coi là kim loại chuyển tiếp điển hình.', 'Variable oxidation states, coloured ions, catalysts. Zn (d¹⁰) and Sc³⁺ (d⁰) are colourless.'], eq: ['Fe(s) + 2HCl(aq) -> FeCl2(aq) + H2(g)', '2Fe(s) + 3Cl2(g) -> 2FeCl3(s)', 'Cu(s) + 2AgNO3(aq) -> Cu(NO3)2(aq) + 2Ag(s)'] }
];

export const FLAMES = [
  { ion: 'Li^+', color: '#E0115F', vi: 'đỏ tía (crimson)', en: 'crimson' },
  { ion: 'Na^+', color: '#FFD400', vi: 'vàng', en: 'yellow' },
  { ion: 'K^+', color: '#C8A2E8', vi: 'tím hoa cà (lilac)', en: 'lilac' },
  { ion: 'Ca^2+', color: '#C0462B', vi: 'đỏ gạch', en: 'brick red' },
  { ion: 'Cu^2+', color: '#1FB89A', vi: 'xanh lục lam', en: 'blue-green' }
];

export const PERIOD3 = [
  { el: 'Na', oxide: 'Na2O', hydroxide: 'NaOH', kind: 'base', vi: 'bazơ mạnh', en: 'strong base', eq: 'Na2O(s) + H2O(l) -> 2NaOH(aq)' },
  { el: 'Mg', oxide: 'MgO', hydroxide: 'Mg(OH)2', kind: 'base', vi: 'bazơ yếu', en: 'weak base', eq: 'MgO(s) + 2HCl(aq) -> MgCl2(aq) + H2O(l)' },
  { el: 'Al', oxide: 'Al2O3', hydroxide: 'Al(OH)3', kind: 'amph', vi: 'lưỡng tính', en: 'amphoteric', eq: 'Al2O3(s) + 2NaOH(aq) -> 2NaAlO2(aq) + H2O(l)' },
  { el: 'Si', oxide: 'SiO2', hydroxide: 'H2SiO3', kind: 'acid', vi: 'axit rất yếu', en: 'very weak acid', eq: 'SiO2(s) + 2NaOH(aq) -> Na2SiO3(aq) + H2O(l)' },
  { el: 'P', oxide: 'P4O10', hydroxide: 'H3PO4', kind: 'acid', vi: 'axit trung bình', en: 'medium acid', eq: 'P4O10(s) + 6H2O(l) -> 4H3PO4(aq)' },
  { el: 'S', oxide: 'SO3', hydroxide: 'H2SO4', kind: 'acid', vi: 'axit mạnh', en: 'strong acid', eq: 'SO3(g) + H2O(l) -> H2SO4(aq)' },
  { el: 'Cl', oxide: 'Cl2O7', hydroxide: 'HClO4', kind: 'acid', vi: 'axit rất mạnh', en: 'very strong acid', eq: 'Cl2O7(l) + H2O(l) -> 2HClO4(aq)' }
];

export const TRENDS = {
  block: { vi: 'Khối s p d f', en: 'Blocks', unit: '' },
  r: { vi: 'Bán kính nguyên tử', en: 'Atomic radius', unit: 'pm', note: ['Trong chu kì: giảm dần (Z hiệu dụng tăng). Trong nhóm: tăng (thêm lớp). Khí hiếm đo theo quy ước khác nên đừng so trực tiếp.', 'Decreases across a period (higher effective charge), increases down a group (more shells). Noble-gas radii are measured differently.'] },
  eneg: { vi: 'Độ âm điện', en: 'Electronegativity', unit: 'Pauling', note: ['Tăng sang phải, giảm đi xuống. F lớn nhất (3,98). He, Ne, Ar không có giá trị Pauling.', 'Increases to the right, decreases downwards. F is highest (3.98). He, Ne, Ar have no Pauling value.'] },
  ie: { vi: 'Năng lượng ion hóa IE₁', en: 'First ionisation energy', unit: 'kJ/mol', note: ['Xu hướng chung tăng sang phải, nhưng có 4 chỗ tụt: B < Be, O < N, Al < Mg, S < P.', 'Generally increases across a period, with four dips: B < Be, O < N, Al < Mg, S < P.'] },
  metal: { vi: 'Tính kim loại / phi kim', en: 'Metallic character', unit: '', note: ['Kim loại mạnh ở góc dưới bên trái, phi kim mạnh ở góc trên bên phải. Thang đậm nhạt là ước lượng định tính từ độ âm điện.', 'Most metallic bottom-left, most non-metallic top-right. The shading is a qualitative estimate from electronegativity.'] }
};
export const METALLOIDS = ['B', 'Si', 'Ge', 'As'];
export const NONMETALS = ['H', 'He', 'C', 'N', 'O', 'F', 'Ne', 'P', 'S', 'Cl', 'Ar', 'Se', 'Br', 'Kr'];
export const ANOMALIES = [
  { low: 'B', high: 'Be', vi: 'B < Be: electron của B nằm ở 2p, cao hơn và bị 2s che chắn.', en: 'B < Be: the B electron is in the higher, shielded 2p.' },
  { low: 'O', high: 'N', vi: 'O < N: O có một ô 2p ghép đôi, hai electron đẩy nhau; N bán bão hòa.', en: 'O < N: pairing repulsion in one 2p box of O; N is half-filled.' },
  { low: 'Al', high: 'Mg', vi: 'Al < Mg: electron của Al nằm ở 3p, dễ tách hơn 3s².', en: 'Al < Mg: the 3p electron is easier to remove than one from 3s².' },
  { low: 'S', high: 'P', vi: 'S < P: ghép đôi trong 3p⁴ của S; P là 3p³ bán bão hòa.', en: 'S < P: pairing repulsion in 3p⁴; P is half-filled 3p³.' }
];

// Bán kính ion (pm, Shannon; P³⁻ theo Pauling). Khí hiếm không có bán kính ion.
export const ISO = {
  iso10: [['N', -3, 146], ['O', -2, 140], ['F', -1, 133], ['Na', 1, 102], ['Mg', 2, 72], ['Al', 3, 54]],
  iso18: [['P', -3, 212], ['S', -2, 184], ['Cl', -1, 181], ['K', 1, 138], ['Ca', 2, 100], ['Sc', 3, 75]]
};
export const SETS = [
  ['p2', 'Chu kì 2', 'Period 2', ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']],
  ['p3', 'Chu kì 3', 'Period 3', ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar']],
  ['p4', 'Chu kì 4 (s, p)', 'Period 4 (s, p)', ['K', 'Ca', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr']],
  ['g1', 'Nhóm IA', 'Group IA', ['Li', 'Na', 'K']],
  ['g2', 'Nhóm IIA', 'Group IIA', ['Be', 'Mg', 'Ca']],
  ['g17', 'Nhóm VIIA', 'Group VIIA', ['F', 'Cl', 'Br']],
  ['iso10', 'Đẳng e 10 e⁻', 'Isoelectronic 10 e⁻', []],
  ['iso18', 'Đẳng e 18 e⁻', 'Isoelectronic 18 e⁻', []]
];

export const TRAPS = {
  atom: ['Kim loại chuyển tiếp tạo cation phải mất 4s TRƯỚC 3d: Fe²⁺ là [Ar]3d⁶, không phải [Ar]3d⁴4s². Cr là [Ar]3d⁵4s¹, Cu là [Ar]3d¹⁰4s¹.', 'Transition-metal cations lose 4s BEFORE 3d: Fe²⁺ is [Ar]3d⁶, not [Ar]3d⁴4s². Cr is [Ar]3d⁵4s¹ and Cu is [Ar]3d¹⁰4s¹.'],
  table: ['Đẳng electron: số e⁻ bằng nhau thì ion nhiều proton hơn NHỎ hơn. IE₁ không tăng đều: B < Be, O < N, Al < Mg, S < P.', 'Isoelectronic species: more protons means a SMALLER ion. IE₁ does not rise smoothly: B < Be, O < N, Al < Mg, S < P.']
};
export const FEYNMAN = {
  atom: { q: ['Trong một câu: vì sao Fe mất 4s trước 3d khi tạo ion, dù 4s được điền trước?', 'In one sentence: why does Fe lose 4s before 3d although 4s fills first?'], a: ['Khi 3d đã có electron, 4s là lớp ngoài cùng (n lớn nhất), ở xa hạt nhân hơn và có năng lượng cao hơn 3d nên bị tách trước.', 'Once 3d is occupied, 4s is the outermost (highest n), higher in energy than 3d, so it is removed first.'] },
  table: { q: ['Trong một câu: vì sao bán kính nguyên tử giảm dần từ trái sang phải trong một chu kì?', 'In one sentence: why does atomic radius decrease across a period?'], a: ['Số proton tăng trong khi electron thêm vào cùng một lớp che chắn kém, nên điện tích hạt nhân hiệu dụng tăng và kéo lớp ngoài vào gần hơn.', 'Protons increase while the added electrons enter the same shell and shield poorly, so the higher effective nuclear charge pulls the shell in.'] }
};
