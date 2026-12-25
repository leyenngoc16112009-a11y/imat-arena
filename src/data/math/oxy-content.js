// Nội dung ôn thi cho Lab Oxy. Chuỗi song ngữ: [VI, EN].
export const TABS = [['lines', 'Đường thẳng', 'Lines'], ['circles', 'Đường tròn', 'Circles'], ['vec', 'Vectơ Oxy', 'Vectors'], ['oxyz', 'Vectơ Oxyz 3D', '3D vectors']];

export const TRAP = {
  lines: ['Quy tắc <strong>m₁·m₂ = −1</strong> KHÔNG dùng được khi một đường thẳng đứng (không có m) và đường kia nằm ngang (m = 0). Dạng <strong>a₁a₂ + b₁b₂ = 0</strong> thì luôn đúng.', '<strong>m₁·m₂ = −1</strong> fails for a vertical line paired with a horizontal one. <strong>a₁a₂ + b₁b₂ = 0</strong> always works.'],
  circles: ['(x − h)² + (y − k)² = r²: <strong>đổi dấu</strong> khi đọc tâm, (x + 2)² cho h = −2. Dạng khai triển chỉ là đường tròn khi <strong>h² + k² − F &gt; 0</strong>, với h = −D/2, k = −E/2.', 'Flip the sign when reading the centre: (x + 2)² means h = −2. The general form is a circle only if <strong>h² + k² − F &gt; 0</strong>, with h = −D/2, k = −E/2.'],
  vec: ['Vuông góc: <strong>u·v = 0</strong> (tích vô hướng là một SỐ). Cùng phương: u₁v₂ − u₂v₁ = 0. Hình chiếu của u lên v chia cho |v|², độ dài hình chiếu chia cho |v|.', 'Perpendicular means <strong>u·v = 0</strong> (a number). Parallel means u₁v₂ − u₂v₁ = 0. The projection vector divides by |v|², its length divides by |v|.'],
  oxyz: ['Trong Oxyz, ax + by + cz + d = 0 là <strong>mặt phẳng</strong>, không phải đường thẳng. Tích có hướng u × v là một vectơ, chỉ có trong không gian 3 chiều.', 'In 3D, ax + by + cz + d = 0 is a <strong>plane</strong>, not a line. The cross product u × v is a vector and only exists in 3D.']
};

export const FEYNMAN = {
  lines: { q: ['Vì sao (a; b) là vectơ pháp tuyến của ax + by + c = 0?', 'Why is (a, b) a normal vector of ax + by + c = 0?'], a: ['Lấy hai điểm trên đường thẳng rồi trừ hai phương trình: a·Δx + b·Δy = 0. Tích vô hướng của (a; b) với mọi vectơ nằm dọc đường thẳng bằng 0, nên (a; b) vuông góc với đường thẳng.', 'Subtract the equations of two points on the line: aΔx + bΔy = 0. (a, b) has zero dot product with every direction along the line, so it is perpendicular.'] },
  circles: { q: ['Vì sao chỉ cần so d(I, d) với r là biết đường thẳng cắt đường tròn mấy điểm?', 'Why is comparing d(I, line) with r enough to count intersections?'], a: ['d là khoảng cách ngắn nhất từ tâm tới đường thẳng. d > r thì mọi điểm của đường thẳng ở ngoài; d = r chỉ chân đường vuông góc chạm; d < r thì đường thẳng đi vào trong rồi đi ra, cắt hai điểm.', 'd is the shortest distance from the centre. If d > r every point is outside; if d = r only the foot touches; if d < r the line enters and leaves: two points.'] },
  vec: { q: ['Tích vô hướng đo điều gì, và vì sao nó bằng 0 khi vuông góc?', 'What does the dot product measure, and why is it 0 for perpendicular vectors?'], a: ['u·v = |v| × (độ dài có dấu của hình chiếu u lên v). Vuông góc thì hình chiếu co về một điểm nên bằng 0; góc tù thì hình chiếu ngược hướng v nên âm.', 'u·v = |v| times the signed length of the projection of u on v. At 90° the projection vanishes; for obtuse angles it points backwards, so the sign is negative.'] },
  oxyz: { q: ['Công thức nào của Oxy chuyển thẳng sang Oxyz chỉ bằng cách thêm một thành phần z?', 'Which 2D formulas move to 3D just by adding a z term?'], a: ['Tích vô hướng, độ dài, khoảng cách hai điểm, đường tròn → mặt cầu, khoảng cách tới đường thẳng → khoảng cách tới MẶT PHẲNG. Đường thẳng trong Oxyz thì không còn viết được bằng một phương trình bậc nhất.', 'Dot product, length, distance, circle → sphere, point-line distance → point-PLANE distance. A 3D line can no longer be written with a single linear equation.'] }
};

export const FORMULAS = {
  lines: [['Qua A, B: n = (yB − yA; xA − xB)', 'Normal vector'], ['d(P, Δ) = |ax₀ + by₀ + c| / √(a² + b²)', 'Point-line distance'], ['∥ : a₁b₂ = a₂b₁ · ⊥ : a₁a₂ + b₁b₂ = 0', 'Parallel / perpendicular'], ['cos φ = |a₁a₂ + b₁b₂| / (|n₁|·|n₂|)', 'Angle between lines'], ['P′ = 2H − P', 'Reflection through the line']],
  circles: [['(x − h)² + (y − k)² = r²', 'Standard form'], ['h = −D/2, k = −E/2, r = √(h² + k² − F)', 'From the general form'], ['(x₀ − h)(x − h) + (y₀ − k)(y − k) = r²', 'Tangent at M(x₀; y₀)'], ['Cắt d < r · tiếp xúc d = r · ngoài d > r', 'Line vs circle'], ['|r₁ − r₂| < II′ < r₁ + r₂', 'Two circles meet twice']],
  vec: [['u·v = u₁v₁ + u₂v₂ = |u||v|cos θ', 'Dot product'], ['|u| = √(u₁² + u₂²)', 'Magnitude'], ['proj = (u·v / |v|²)·v', 'Projection of u on v'], ['⊥ ⇔ u·v = 0 · ∥ ⇔ u₁v₂ = u₂v₁', 'Badges']],
  oxyz: [['u·v = u₁v₁ + u₂v₂ + u₃v₃', 'Dot product'], ['|u| = √(u₁² + u₂² + u₃²)', 'Magnitude'], ['u×v = (u₂v₃ − u₃v₂; u₃v₁ − u₁v₃; u₁v₂ − u₂v₁)', 'Cross product ⊥ both'], ['d(P, (α)) = |Ax₀ + By₀ + Cz₀ + D| / √(A² + B² + C²)', 'Point-plane distance']]
};

export const BRIDGE = [
  ['Đường thẳng ↔ Mặt phẳng', 'ax + by + c = 0 · n = (a; b)', 'Ax + By + Cz + D = 0 · n = (A; B; C)'],
  ['Khoảng cách', '|ax₀ + by₀ + c| / √(a² + b²)', '|Ax₀ + By₀ + Cz₀ + D| / √(A² + B² + C²)'],
  ['Đường tròn ↔ Mặt cầu', '(x−h)² + (y−k)² = r²', '(x−a)² + (y−b)² + (z−c)² = R²'],
  ['Điều kiện tồn tại', 'h² + k² − F > 0', 'a² + b² + c² − d > 0'],
  ['Tích vô hướng', 'u₁v₁ + u₂v₂', 'u₁v₁ + u₂v₂ + u₃v₃'],
  ['Hai điểm', '√(Δx² + Δy²)', '√(Δx² + Δy² + Δz²)']
];

export const DRILL = {
  lines: [
    ['Đường thẳng vuông góc với x = 3 có hệ số góc?', 'Slope of a line perpendicular to x = 3?', ['0', '−1/3', 'Không xác định', '3'], 0, 'x = 3 thẳng đứng nên đường vuông góc nằm ngang.', 'x = 3 is vertical, so the perpendicular is horizontal.'],
    ['d(O, 3x + 4y − 10 = 0) = ?', 'Distance from O to 3x + 4y − 10 = 0?', ['2', '10', '5', '2/5'], 0, '|−10| / 5 = 2.', '|−10|/5 = 2.'],
    ['Đường thẳng song song với 2x − y + 5 = 0?', 'Which line is parallel to 2x − y + 5 = 0?', ['y = 2x − 1', 'y = −2x + 1', 'y = x/2', 'y = −x/2'], 0, 'Cùng m = 2.', 'Same slope m = 2.']
  ],
  circles: [
    ['Tâm của (x + 2)² + (y − 3)² = 16?', 'Centre of (x + 2)² + (y − 3)² = 16?', ['(−2; 3)', '(2; −3)', '(−2; −3)', '(2; 3)'], 0, 'Đổi dấu; r = 4.', 'Flip the signs; r = 4.'],
    ['x² + y² − 2x + 4y + 9 = 0 là gì?', 'What is x² + y² − 2x + 4y + 9 = 0?', ['Không phải đường tròn', 'Tròn r = 2', 'Tròn r = 3', 'Một điểm'], 0, 'h² + k² − F = 1 + 4 − 9 < 0.', '1 + 4 − 9 < 0.'],
    ['Hai đường tròn r = 3, r = 2, II′ = 5. Vị trí?', 'Circles r = 3 and r = 2 with centres 5 apart?', ['Tiếp xúc ngoài', 'Cắt nhau', 'Rời nhau', 'Tiếp xúc trong'], 0, 'II′ = r₁ + r₂.', 'Distance equals the sum of radii.']
  ],
  vec: [
    ['u = (3; 4). |u| = ?', 'u = (3, 4). |u| = ?', ['5', '7', '25', '√7'], 0, 'Bộ 3-4-5.', '3-4-5 triple.'],
    ['u = (2; −3), v = (6; 4). Quan hệ?', 'u = (2, −3), v = (6, 4). Relation?', ['Vuông góc', 'Cùng phương', 'Góc 45°', 'Góc tù'], 0, '12 − 12 = 0.', '12 − 12 = 0.'],
    ['u = (1; 0), v = (1; 1). cos θ?', 'u = (1, 0), v = (1, 1). cos θ?', ['√2/2', '1/2', '√2', '0'], 0, '1 / √2.', '1/√2.']
  ],
  oxyz: [
    ['u = (1; 2; 2). |u| = ?', 'u = (1, 2, 2). |u| = ?', ['3', '5', '9', '√5'], 0, '√9 = 3.', '√9 = 3.'],
    ['Mặt cầu x² + y² + z² − 2x = 0 có bán kính?', 'Radius of x² + y² + z² − 2x = 0?', ['1', '2', '√2', '0'], 0, '(x−1)² + y² + z² = 1.', '(x−1)² + y² + z² = 1.'],
    ['(1; 0; 0) × (0; 1; 0) = ?', '(1,0,0) × (0,1,0) = ?', ['(0; 0; 1)', '(1; 1; 0)', '0', '(0; 0; −1)'], 0, 'Quy tắc bàn tay phải.', 'Right-hand rule.']
  ]
};
