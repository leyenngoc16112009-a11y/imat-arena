// Nội dung Lý · Phòng Lab. Công thức: [LaTeX, tên VI, tên EN, đơn vị vế trái, đơn vị vế phải].
// Drill: [hỏi VI, hỏi EN, [đáp án...], chỉ số đúng, giải thích VI, giải thích EN] — làm được không cần máy tính.
export const VIEWS = {
  gas: {
    title: ['Pít-tông & đồ thị P–V', 'Piston & P–V loops'],
    note: 'Mô hình: 1 mol khí lí tưởng đơn nguyên tử (heli), thuận nghịch. 1 kPa·L = 1 J. Hạt trong xi-lanh chỉ minh họa: tốc độ tỉ lệ √T.',
    formulas: [
      ['PV = nRT', 'Khí lí tưởng', 'Ideal gas', 'Pa m^3', 'mol J mol^-1 K^-1 K'],
      ['W_{by} = \\int P\\,dV', 'Công khí sinh ra', 'Work by gas', 'J', 'Pa m^3'],
      ['\\Delta U = \\tfrac{3}{2}nR\\,\\Delta T', 'Nội năng', 'Internal energy', 'J', 'mol J mol^-1 K^-1 K'],
      ['\\eta_{Carnot} = 1-\\dfrac{T_C}{T_H}', 'Hiệu suất Carnot (kelvin)', 'Carnot efficiency (kelvin)', '1', 'K K^-1'],
      ['v_{p} = \\sqrt{2RT/M}', 'Tốc độ xác suất nhất', 'Most probable speed', 'm s^-1', 'm s^-1']
    ],
    trap: ['Nhiệt độ trong mọi công thức khí và trong η phải là <strong>kelvin</strong>. 27 °C → 54 °C không làm P gấp đôi (300 K → 327 K, chỉ +9%). Đẳng nhiệt không có nghĩa Q = 0; đoạn nhiệt không có nghĩa T không đổi.', 'Gas laws and η need <strong>kelvin</strong>. 27 °C → 54 °C does not double P (300 K → 327 K, only +9%). Isothermal does not mean Q = 0; adiabatic does not mean constant T.'],
    feynman: {
      q: ['Vì sao nén nhanh một chiếc bơm xe đạp thì thân bơm nóng lên?', 'Why does a bicycle pump get hot when you compress it quickly?'],
      a: ['Nén nhanh nên nhiệt chưa kịp thoát (gần đoạn nhiệt, Q ≈ 0). Công ta thực hiện biến thành nội năng nên T tăng.', 'Compression is so fast that almost no heat escapes (Q ≈ 0), so the work done on the gas becomes internal energy and T rises.']
    },
    drill: [
      ['Đẳng tích: T(K) tăng gấp đôi thì P?', 'Isochoric: T in kelvin doubles. P?', ['×2', '×4', '×√2', 'không đổi · unchanged'], 0, 'P ∝ T khi V, n không đổi.', 'P ∝ T at constant V and n.'],
      ['T tăng từ 300 K lên 1200 K. Tốc độ phân tử đặc trưng?', 'T rises from 300 K to 1200 K. Typical molecular speed?', ['×2', '×4', '×16', '×√2'], 0, 'v ∝ √T, √4 = 2.', 'v ∝ √T, √4 = 2.'],
      ['Carnot giữa 27 °C và 327 °C. η?', 'Carnot between 27 °C and 327 °C. η?', ['50%', '92%', '8%', '33%'], 0, 'Đổi K: 1 − 300/600 = 50%. Đáp án 92% là quên đổi.', 'In kelvin: 1 − 300/600 = 50%. 92% is the Celsius mistake.'],
      ['Đẳng áp: V gấp đôi ở cùng P. Công so với PV₁?', 'Isobaric: V doubles. Work compared with PV₁?', ['= PV₁', '= 2PV₁', '= PV₁/2', '= 0'], 0, 'W = PΔV = P(2V₁ − V₁) = PV₁.', 'W = PΔV = P(2V₁ − V₁) = PV₁.']
    ]
  },
  dc: {
    title: ['Mạch điện một chiều', 'DC circuits'],
    note: 'Nguồn, dây và ampe kế không có điện trở; vôn kế R = ∞. Chấm vàng chạy theo chiều quy ước. Độ sáng đèn tỉ lệ P (bão hòa ở 72 W).',
    formulas: [
      ['V = IR', 'Định luật Ohm', "Ohm's law", 'V', 'A ohm'],
      ['R_{nt} = R_1+R_2', 'Nối tiếp', 'Series', 'ohm', 'ohm'],
      ['\\dfrac{1}{R_{ss}} = \\dfrac{1}{R_1}+\\dfrac{1}{R_2}', 'Song song', 'Parallel', 'ohm^-1', 'ohm^-1'],
      ['P = VI = I^2R = V^2/R', 'Công suất', 'Power', 'W', 'V^2 ohm^-1']
    ],
    trap: ['R tương đương song song luôn <strong>nhỏ hơn điện trở nhỏ nhất</strong> (R_∥ &lt; R_min); đừng quên nghịch đảo lại. Nối tiếp: R lớn sáng hơn (P = I²R). Song song: R nhỏ sáng hơn (P = V²/R).', 'Parallel R_eq is always <strong>below the smallest resistor</strong>; remember to invert. In series the larger R is brighter (P = I²R); in parallel the smaller R is brighter (P = V²/R).'],
    feynman: {
      q: ['Vì sao cắm thêm thiết bị vào ổ điện (song song) lại làm dòng tổng tăng?', 'Why does plugging in more devices (parallel) increase the total current?'],
      a: ['Mỗi nhánh là thêm một lối đi dưới cùng hiệu điện thế, nên tổng điện trở giảm và dòng tổng tăng.', 'Each branch is another path at the same voltage, so total resistance falls and total current rises.']
    },
    drill: [
      ['V không đổi, R gấp đôi. P?', 'Constant V, R doubles. P?', ['×½', '×2', '×4', '×¼'], 0, 'P = V²/R ∝ 1/R.', 'P = V²/R ∝ 1/R.'],
      ['I không đổi, R gấp đôi. P?', 'Constant I, R doubles. P?', ['×2', '×½', '×4', 'không đổi · unchanged'], 0, 'P = I²R ∝ R.', 'P = I²R ∝ R.'],
      ['R cố định, V gấp đôi. P?', 'Fixed R, V doubles. P?', ['×4', '×2', '×½', '×8'], 0, 'P = V²/R ∝ V².', 'P = V²/R ∝ V².'],
      ['6 Ω ∥ 3 Ω bằng?', '6 Ω ∥ 3 Ω equals?', ['2 Ω', '9 Ω', '4,5 Ω', '0,5 Ω'], 0, '6·3/(6+3) = 2 Ω, nhỏ hơn 3 Ω.', '6·3/9 = 2 Ω, below 3 Ω.']
    ]
  },
  lenz: {
    title: ['Định luật Lenz', "Lenz's law"],
    note: 'Nam châm được ray dẫn hạ với tốc độ đã chọn (không rơi tự do), nên thấy rõ ε tỉ lệ với tốc độ. Kim điện kế là số tương đối.',
    formulas: [
      ['\\Phi = BA\\cos\\theta', 'Từ thông', 'Magnetic flux', 'Wb', 'T m^2'],
      ['\\varepsilon = -N\\,\\Delta\\Phi/\\Delta t', 'Faraday–Lenz', 'Faraday–Lenz', 'V', 'Wb s^-1'],
      ['I = \\varepsilon/R', 'Dòng cảm ứng', 'Induced current', 'A', 'V ohm^-1']
    ],
    trap: ['Dòng cảm ứng chống lại <strong>sự biến đổi</strong> từ thông, không phải chống lại từ trường. Ở giữa cuộn Φ cực đại nhưng ε = 0. Đảo cực hoặc đảo chiều chuyển động đều đảo dấu I.', 'The induced current opposes the <strong>change</strong> in flux, not the field. At the centre Φ is maximal but ε = 0. Flipping the magnet or the motion reverses I.'],
    feynman: {
      q: ['Vì sao nam châm rơi chậm trong ống đồng dù đồng không bị hút?', 'Why does a magnet fall slowly through a copper pipe although copper is not magnetic?'],
      a: ['Từ thông đổi sinh dòng xoáy trong đồng; từ trường của dòng này đẩy ở phía trước và kéo ở phía sau nam châm, luôn cản chuyển động.', 'The changing flux drives eddy currents whose field pushes ahead of and pulls behind the magnet, always opposing the motion.']
    },
    drill: [
      ['Tốc độ nam châm gấp đôi. EMF đỉnh?', 'Magnet speed doubles. Peak EMF?', ['×2', '×4', 'không đổi · unchanged', '×½'], 0, 'ε = ΔΦ/Δt: cùng ΔΦ trong nửa thời gian.', 'Same ΔΦ in half the time.'],
      ['Số vòng N gấp đôi. EMF?', 'Number of turns doubles. EMF?', ['×2', '×4', '×½', 'không đổi · unchanged'], 0, 'ε ∝ N.', 'ε ∝ N.'],
      ['Nam châm đứng yên trong cuộn. EMF?', 'Magnet at rest inside the coil. EMF?', ['0', 'cực đại · maximum', 'âm · negative', 'tùy N · depends on N'], 0, 'Φ không đổi nên ε = 0.', 'Flux is constant, so ε = 0.']
    ]
  },
  lorentz: {
    title: ['Lực Lorentz', 'Lorentz force'],
    note: 'Hạt có khối lượng proton, điện tích +e, −e hoặc 0. Chuyển động quay được làm chậm để quan sát; tỉ lệ T ∝ 1/B vẫn đúng.',
    formulas: [
      ['F = |q|vB\\sin\\alpha', 'Lực Lorentz', 'Lorentz force', 'N', 'C m s^-1 T'],
      ['r = \\dfrac{mv_\\perp}{|q|B}', 'Bán kính quỹ đạo', 'Orbit radius', 'm', 'kg m s^-1 C^-1 T^-1'],
      ['T = \\dfrac{2\\pi m}{|q|B}', 'Chu kì (không phụ thuộc v)', 'Period (independent of v)', 's', 'kg C^-1 T^-1']
    ],
    trap: ['Lực từ luôn vuông góc v nên <strong>không sinh công</strong>: tốc độ không đổi, chỉ đổi hướng. Với điện tích âm, đảo chiều quy tắc bàn tay phải. q = 0 hoặc v ∥ B thì F = 0.', 'The magnetic force is perpendicular to v and does <strong>no work</strong>: speed is constant. Reverse the right-hand rule for negative charge. q = 0 or v ∥ B gives F = 0.'],
    feynman: {
      q: ['Vì sao hạt trong từ trường đều chạy thành vòng tròn?', 'Why does a charged particle move in a circle in a uniform field?'],
      a: ['Lực luôn vuông góc vận tốc và có độ lớn không đổi, đúng vai trò của lực hướng tâm: qvB = mv²/r.', 'The force is always perpendicular to the velocity with constant size, so it acts as a centripetal force: qvB = mv²/r.']
    },
    drill: [
      ['v gấp đôi, B giữ nguyên. r và T?', 'v doubles, same B. r and T?', ['r ×2, T không đổi', 'r ×2, T ×2', 'r không đổi, T ×½', 'r ×4, T ×2'], 0, 'r ∝ v; T = 2πm/qB không chứa v.', 'r ∝ v; T has no v.'],
      ['B gấp đôi. r?', 'B doubles. r?', ['×½', '×2', '×4', 'không đổi · unchanged'], 0, 'r ∝ 1/B.', 'r ∝ 1/B.'],
      ['Công của lực từ trong một vòng?', 'Work done by the magnetic force in one turn?', ['0', 'F·2πr', 'qvB·r', '½mv²'], 0, 'F ⟂ v ở mọi điểm.', 'F ⟂ v everywhere.']
    ]
  },
  buoyancy: {
    title: ['Lực đẩy Archimedes', 'Archimedes buoyancy'],
    note: 'Vật 1 lít, g = 10 m/s². Bể đủ rộng nên bỏ qua mực nước dâng.',
    formulas: [
      ['F_A = \\rho_{f}\\,V_{sub}\\,g', 'Lực đẩy', 'Buoyant force', 'N', 'kg m^-3 m^3 m s^-2'],
      ['V_{sub}/V = \\rho_{obj}/\\rho_{f}', 'Phần chìm (vật nổi)', 'Submerged fraction (floating)', '1', 'kg m^-3 kg^-1 m^3'],
      ['P = \\rho_{obj}Vg', 'Trọng lượng', 'Weight', 'N', 'kg m^-3 m^3 m s^-2']
    ],
    trap: ['F_A phụ thuộc <strong>thể tích phần chìm</strong> và khối lượng riêng <strong>chất lỏng</strong>, không phụ thuộc khối lượng vật hay độ sâu (khi đã chìm hẳn). Vật nổi: F_A = P dù đổi chất lỏng.', 'F_A depends on the <strong>submerged volume</strong> and the <strong>fluid</strong> density, not on object mass or depth. A floating body always has F_A = weight, in any fluid.'],
    feynman: {
      q: ['Vì sao tàu thép nặng vẫn nổi?', 'Why does a heavy steel ship float?'],
      a: ['Thân rỗng chiếm thể tích lớn nên khối lượng riêng trung bình nhỏ hơn nước; tàu chỉ cần chiếm chỗ lượng nước nặng bằng chính nó.', 'The hollow hull makes the average density lower than water; it only needs to displace its own weight of water.']
    },
    drill: [
      ['ρ_obj = 800, nước 1000. Phần NỔI?', 'ρ_obj = 800 in water. Fraction ABOVE the surface?', ['20%', '80%', '25%', '125%'], 0, 'Chìm 800/1000 = 80%, nổi 20%.', 'Submerged 80%, above 20%.'],
      ['Vật nổi chuyển từ nước sang nước muối. F_A?', 'A floating body moves from water to brine. F_A?', ['không đổi · unchanged', 'tăng · increases', 'giảm · decreases', 'bằng 0 · zero'], 0, 'Vẫn cân bằng trọng lượng; chỉ phần chìm giảm.', 'Still equals the weight; only the submerged part shrinks.'],
      ['Vật chìm hẳn, đưa xuống sâu gấp đôi. F_A?', 'A fully submerged body goes twice as deep. F_A?', ['không đổi · unchanged', '×2', '×4', '×½'], 0, 'V chìm và ρ không đổi.', 'Same displaced volume and density.']
    ]
  },
  venturi: {
    title: ['Ống Venturi (Bernoulli)', 'Venturi pipe (Bernoulli)'],
    note: 'Nước lí tưởng, ống nằm ngang, r₁ = 2 cm. Ba ống đo áp cho thấy áp suất tĩnh bằng chiều cao cột nước.',
    formulas: [
      ['A_1v_1 = A_2v_2', 'Liên tục', 'Continuity', 'm^3 s^-1', 'm^2 m s^-1'],
      ['P_1+\\tfrac12\\rho v_1^2 = P_2+\\tfrac12\\rho v_2^2', 'Bernoulli (nằm ngang)', 'Bernoulli (horizontal)', 'Pa', 'kg m^-3 m^2 s^-2'],
      ['\\Delta P = \\rho g\\,\\Delta h', 'Áp kế cột nước', 'Manometer', 'Pa', 'kg m^-3 m s^-2 m']
    ],
    trap: ['Diện tích tỉ lệ <strong>r²</strong>: bán kính giảm một nửa thì v tăng <strong>4 lần</strong> và ½ρv² tăng 16 lần. Cổ hẹp chảy <strong>nhanh hơn</strong> và áp suất <strong>thấp hơn</strong>, không phải cao hơn.', 'Area goes as <strong>r²</strong>: half the radius gives <strong>4×</strong> the speed and 16× the dynamic pressure. The throat is faster and at <strong>lower</strong> pressure.'],
    feynman: {
      q: ['Vì sao bóp đầu vòi nước thì tia nước phun xa hơn?', 'Why does pinching a hose make the water shoot farther?'],
      a: ['Cùng lưu lượng phải đi qua tiết diện nhỏ hơn nên vận tốc tăng.', 'The same flow rate must pass through a smaller area, so the speed rises.']
    },
    drill: [
      ['r₂ = r₁/2. v₂ = ?', 'r₂ = r₁/2. v₂ = ?', ['4v₁', '2v₁', 'v₁/4', '16v₁'], 0, 'A ∝ r², A₂ = A₁/4.', 'A ∝ r², so A₂ = A₁/4.'],
      ['Đường kính giảm còn 1/3. Vận tốc?', 'Diameter drops to 1/3. Speed?', ['×9', '×3', '×6', '×1/9'], 0, 'v ∝ 1/d².', 'v ∝ 1/d².'],
      ['Ở cổ hẹp của ống ngang, áp suất tĩnh?', 'Static pressure at the throat of a horizontal pipe?', ['giảm · lower', 'tăng · higher', 'không đổi · same', 'bằng 0 · zero'], 0, 'v tăng nên P giảm (Bernoulli).', 'Higher speed means lower pressure.']
    ]
  },
  incline: {
    title: ['Mặt phẳng nghiêng', 'Inclined plane'],
    note: 'g = 10 m/s², dốc dài 5 m, vật thả từ nghỉ. Trên đồ thị 3D, độ dài mũi tên tỉ lệ với lực so với P.',
    formulas: [
      ['P_x = mg\\sin\\theta', 'Thành phần dọc dốc', 'Along the slope', 'N', 'kg m s^-2'],
      ['N = P_y = mg\\cos\\theta', 'Phản lực', 'Normal force', 'N', 'kg m s^-2'],
      ['f_{ms} \\le \\mu_s N,\\; f_k = \\mu_k N', 'Ma sát', 'Friction', 'N', 'N'],
      ['a = g(\\sin\\theta-\\mu_k\\cos\\theta)', 'Gia tốc khi trượt', 'Sliding acceleration', 'm s^-2', 'm s^-2'],
      ['mgh = \\tfrac12 mv^2 + f_k s', 'Năng lượng', 'Energy balance', 'J', 'N m']
    ],
    trap: ['<strong>N = mg cos θ</strong>, không phải mg. Bắt đầu trượt khi tan θ &gt; μs (không phụ thuộc m). Khối lượng <strong>triệt tiêu</strong> trong a: dốc nhẵn a = g sin θ; có ma sát trượt a vẫn không phụ thuộc m.', '<strong>N = mg cos θ</strong>, not mg. Slipping starts when tan θ &gt; μs (independent of m). Mass <strong>cancels</strong> in a, both on a smooth slope and with kinetic friction.'],
    feynman: {
      q: ['Vì sao vật nặng và vật nhẹ trượt trên dốc nhẵn nhanh như nhau?', 'Why do heavy and light blocks slide equally fast on a smooth slope?'],
      a: ['Lực kéo mg sin θ tỉ lệ m, quán tính cũng tỉ lệ m, nên a = g sin θ.', 'The pull mg sin θ and the inertia are both proportional to m, so a = g sin θ.']
    },
    drill: [
      ['Dốc nhẵn, m gấp đôi. a?', 'Smooth slope, m doubles. a?', ['không đổi · unchanged', '×2', '×½', '×4'], 0, 'a = g sin θ.', 'a = g sin θ.'],
      ['θ = 30°, m = 4 kg, g = 10. Pₓ?', 'θ = 30°, m = 4 kg, g = 10. Pₓ?', ['20 N', '40 N', '35 N', '23 N'], 0, 'mg sin 30° = 40·½.', 'mg sin 30° = 40·½.'],
      ['μs = 1. Góc bắt đầu trượt?', 'μs = 1. Angle at which sliding starts?', ['45°', '30°', '60°', '90°'], 0, 'tan θ = 1 → 45°.', 'tan θ = 1 → 45°.']
    ]
  },
  projectile: {
    title: ['Ném xiên', 'Projectile motion'],
    note: 'g = 10 m/s², bỏ qua sức cản không khí, ném từ mặt đất.',
    formulas: [
      ['v_x = v_0\\cos\\theta', 'Phương ngang', 'Horizontal', 'm s^-1', 'm s^-1'],
      ['v_y = v_0\\sin\\theta - gt', 'Phương đứng', 'Vertical', 'm s^-1', 'm s^-2 s'],
      ['T = 2v_0\\sin\\theta/g', 'Thời gian bay', 'Time of flight', 's', 'm s^-1 m^-1 s^2'],
      ['H = v_0^2\\sin^2\\theta/(2g)', 'Độ cao cực đại', 'Max height', 'm', 'm^2 s^-2 m^-1 s^2'],
      ['R = v_0^2\\sin 2\\theta/g', 'Tầm xa', 'Range', 'm', 'm^2 s^-2 m^-1 s^2']
    ],
    trap: ['Góc θ và 90° − θ cho cùng tầm xa nhưng <strong>khác H và T</strong>. Ở đỉnh chỉ v_y = 0, còn v_x và gia tốc g vẫn nguyên. Quỹ đạo không phụ thuộc khối lượng.', 'θ and 90° − θ share the range but <strong>not H or T</strong>. At the apex only v_y = 0; v_x and g remain. The path does not depend on mass.'],
    feynman: {
      q: ['Vì sao bắn ngang và thả rơi cùng lúc thì hai vật chạm đất cùng lúc?', 'Why do a dropped ball and a horizontally fired ball land together?'],
      a: ['Chuyển động đứng độc lập với ngang: cả hai bắt đầu với v_y = 0 và cùng gia tốc g.', 'Vertical motion is independent of horizontal: both start with v_y = 0 and share g.']
    },
    drill: [
      ['v₀ gấp đôi, cùng góc. R?', 'v₀ doubles, same angle. R?', ['×4', '×2', '×√2', '×8'], 0, 'R ∝ v₀².', 'R ∝ v₀².'],
      ['Góc nào cùng tầm xa với 30°?', 'Which angle has the same range as 30°?', ['60°', '45°', '15°', '75°'], 0, 'sin 60° = sin 120°.', 'Complementary angles.'],
      ['v₀ gấp đôi. Thời gian bay?', 'v₀ doubles. Flight time?', ['×2', '×4', '×√2', 'không đổi · unchanged'], 0, 'T ∝ v₀.', 'T ∝ v₀.']
    ]
  }
};

// Mỗi module trong Phòng Lab gồm các khung nhìn nào
export const LABS = {
  gas: { title: ['Nhiệt động lực học 3D', '3D Thermodynamics'], views: ['gas'] },
  em: { title: ['Điện học & Cảm ứng từ', 'Circuits & Electromagnetism'], views: ['dc', 'lenz', 'lorentz'] },
  fluid: { title: ['Cơ học chất lưu', 'Fluid mechanics'], views: ['buoyancy', 'venturi'] },
  mech: { title: ['Cơ học 3D', '3D Mechanics'], views: ['incline', 'projectile'] }
};
