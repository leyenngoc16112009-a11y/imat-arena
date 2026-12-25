// Nội dung ôn thi cho Lab Hình học không gian. Chuỗi song ngữ: [VI, EN].
export const FORMULAS = {
  cube: [['V = a³'], ['Sxq = 4a²'], ['Stp = 6a²'], ['d = a√3']],
  box: [['V = abc'], ['Sxq = 2c(a + b)'], ['Stp = 2(ab + bc + ca)'], ['d = √(a² + b² + c²)']],
  prism3: [['V = ½ab·h'], ['Sxq = (a + b + d)·h'], ['Stp = Sxq + ab'], ['d = √(a² + b²)']],
  prism6: [['B = 3√3a²/2'], ['V = B·h'], ['Sxq = 6ah'], ['Stp = Sxq + 2B']],
  pyr3: [['B = √3a²/4'], ['V = ⅓B·h'], ['Sxq = 3al/2'], ['l = √(h² + a²/12)']],
  pyr4: [['V = ⅓a²h'], ['Sxq = 2al'], ['Stp = 2al + a²'], ['l = √(h² + a²/4)']],
  cyl: [['V = πr²h'], ['Sxq = 2πrh'], ['Stp = 2πrh + 2πr²']],
  cone: [['V = ⅓πr²h'], ['Sxq = πrl'], ['Stp = πrl + πr²'], ['l = √(r² + h²)']],
  frustum: [['V = ⅓πh(R² + Rr + r²)'], ['Sxq = π(R + r)l'], ['Stp = Sxq + πR² + πr²'], ['l = √(h² + (R − r)²)']],
  sphere: [['V = 4πR³/3'], ['S = 4πR²'], ['Thiết diện: r² = R² − d²']],
  sphereCube: [['r = a/2'], ['V cầu / V lập phương = π/6']],
  cubeSphere: [['a√3 = 2R'], ['V lập phương / V cầu = 2√3/(3π)']],
  coneCyl: [['V nón = ⅓·V trụ'], ['Tỉ số 1 : 3 khi chung đáy, chung cao']],
  sphereCyl: [['h = 2r'], ['V cầu : V trụ = 2 : 3'], ['S cầu : Stp trụ = 2 : 3']]
};

export const TRAP = [
  'Đọc kĩ đề hỏi <strong>Sxq</strong> (xung quanh, KHÔNG có đáy) hay <strong>Stp</strong> (toàn phần). Và <strong>đường sinh l ≠ chiều cao h</strong>: Sxq nón dùng l, thể tích dùng h.',
  'Check whether the question asks for the <strong>lateral</strong> area (no bases) or the <strong>total</strong> area. Slant height <strong>l ≠ vertical height h</strong>: cone lateral area uses l, volume uses h.'
];
export const TRAP_BY = {
  sphere: ['Mặt cầu không có Sxq. Thể tích dùng R³ với hệ số 4/3, diện tích dùng R² với hệ số 4: đừng tráo.', 'A sphere has no lateral area. Volume uses 4/3·R³, area uses 4·R²: do not swap them.'],
  pyr3: ['Trung đoạn l (từ đỉnh tới trung điểm cạnh đáy) khác <strong>cạnh bên</strong> (từ đỉnh tới đỉnh đáy) và khác chiều cao h.', 'Slant height (apex to base edge midpoint) is not the lateral edge (apex to base vertex), and neither is h.'],
  pyr4: ['Trong tam giác vuông h – a/2 – l, cạnh đáy phải <strong>chia đôi</strong>. Cạnh bên dùng a√2/2 chứ không phải a/2.', 'In the h – a/2 – l triangle use half the base edge. The lateral edge uses a√2/2 instead.'],
  cubeSphere: ['Lập phương nội tiếp cầu: <strong>đường chéo khối</strong> a√3 = 2R, không phải cạnh a = 2R. Cầu nội tiếp lập phương mới có 2r = a.', 'Cube inside a sphere: the space diagonal a√3 = 2R, not the edge. Only a sphere inside a cube has 2r = a.']
};

export const FEYNMAN = {
  q: ['Giải thích cho bạn cùng bàn: vì sao phóng to mọi kích thước k lần thì diện tích tăng k² còn thể tích tăng k³? Và khi nào dùng l, khi nào dùng h?', 'Explain to a classmate: why does scaling every length by k multiply area by k² and volume by k³? When do you use l and when h?'],
  a: ['Diện tích là tích hai độ dài nên có k·k; thể tích là tích ba độ dài nên có k·k·k. h là khoảng cách vuông góc từ đỉnh xuống đáy, dùng cho thể tích. l nằm trên mặt bên, dùng cho diện tích xung quanh; l² = h² + (khoảng cách ngang)².', 'Area multiplies two lengths, so k·k; volume multiplies three, so k·k·k. h is the perpendicular height, used for volume. l lies on the lateral face, used for lateral area; l² = h² + (horizontal offset)².']
};

// Nhẩm 30 giây: [câu VI, câu EN, đáp án, chỉ số đúng, giải thích VI, giải thích EN]
export const DRILL = [
  ['Nón có r = 3, h = 4. Diện tích xung quanh?', 'Cone r = 3, h = 4. Lateral area?', ['15π', '12π', '24π', '20π'], 0, '3-4-5 → l = 5, Sxq = π·3·5 = 15π.', '3-4-5 gives l = 5, so πrl = 15π.'],
  ['Nón có r = 5, l = 13. Thể tích?', 'Cone r = 5, l = 13. Volume?', ['100π', '325π/3', '300π', '65π'], 0, '5-12-13 → h = 12, V = ⅓·25π·12 = 100π. 325π/3 là bẫy dùng l làm h.', '5-12-13 gives h = 12. Using l as h gives the trap 325π/3.'],
  ['Trụ: gấp đôi r, giữ h. Thể tích thay đổi?', 'Cylinder: double r, keep h. Volume?', ['×4', '×2', '×8', '×6'], 0, 'V ∝ r²·h.', 'V ∝ r²h.'],
  ['Trụ: gấp đôi h, giảm r còn một nửa. Thể tích?', 'Cylinder: double h, halve r. Volume?', ['×½', '×1', '×2', '×¼'], 0, '(½)²·2 = ½.', '(1/2)²·2 = 1/2.'],
  ['Nón: gấp 3 cả r và h. Diện tích xung quanh?', 'Cone: triple both r and h. Lateral area?', ['×9', '×3', '×27', '×6'], 0, 'Phóng đồng dạng k = 3: S ∝ k².', 'Similar solid with k = 3: area scales by k².'],
  ['Hộp 3 × 4 × 12. Đường chéo khối?', 'Box 3 × 4 × 12. Space diagonal?', ['13', '19', '15', '√153'], 0, '3-4-5 rồi 5-12-13.', 'Apply 3-4-5, then 5-12-13.'],
  ['Chóp tứ giác đều a = 6, h = 4. Sxq?', 'Square pyramid a = 6, h = 4. Lateral area?', ['60', '48', '96', '30'], 0, 'a/2 = 3 → l = 5; Sxq = 2·6·5 = 60.', 'a/2 = 3 gives l = 5; 2al = 60.'],
  ['Nón cụt R = 6, r = 3, h = 4. Đường sinh?', 'Frustum R = 6, r = 3, h = 4. Slant height?', ['5', '√52', '7', '√97'], 0, 'R − r = 3, h = 4 → l = 5.', 'R − r = 3 and h = 4 give l = 5.'],
  ['Cầu nội tiếp trụ. V cầu : V trụ?', 'Sphere inscribed in a cylinder. Volume ratio?', ['2 : 3', '1 : 3', '1 : 2', '3 : 4'], 0, 'Archimedes: (4/3)πr³ : 2πr³ = 2 : 3.', 'Archimedes: 4πr³/3 : 2πr³ = 2 : 3.'],
  ['Lập phương cạnh a nội tiếp cầu R = 3. a = ?', 'Cube inscribed in a sphere of R = 3. Edge?', ['2√3', '6', '3√3', '3√2'], 0, 'a√3 = 2R = 6 → a = 2√3.', 'a√3 = 6, so a = 2√3.'],
  ['Cầu: bán kính tăng gấp đôi. Diện tích và thể tích tăng?', 'Sphere: radius doubles. Area and volume?', ['×4 và ×8', '×2 và ×4', '×8 và ×4', '×4 và ×6'], 0, 'k² = 4, k³ = 8.', 'k² = 4, k³ = 8.'],
  ['Trụ r = 3, h = 4. Stp?', 'Cylinder r = 3, h = 4. Total area?', ['42π', '24π', '33π', '36π'], 0, 'Sxq 24π + hai đáy 18π. 24π là bẫy quên đáy.', 'Lateral 24π plus two bases 18π. 24π forgets the bases.']
];
