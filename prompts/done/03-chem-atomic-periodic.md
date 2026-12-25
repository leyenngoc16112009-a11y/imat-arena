Use the `3dviz-pro-max` and `chem-lab-sim` skills to add 2 exam-focused sub-modes inside **"Hóa · Phòng Thí Nghiệm" (Chemistry Lab)** in `IMAT Arena` (split element data and electron-config helpers into separate modules):

1. **Cấu tạo nguyên tử, Ion & Obitan 3D:**
   - Element & Ion selector (`Z = 1` to `36`) with quick chips (`H, C, N, O, F, Na, Mg, Al, Si, P, S, Cl, K, Ca, Cr, Fe, Cu`) and **charge toggle (`-3` to `+3`)**. Enforce transition-metal cation rule: remove `4s` before `3d` (`Fe²⁺`: `[Ar]3d⁶`, `Cu⁺`: `[Ar]3d¹⁰`) with an explanatory badge.
   - **Isotope / Ar calculator strip:** Common isotopes (`³⁵Cl/³⁷Cl`, `¹²C/¹³C/¹⁴C`) for mental weighted-average relative atomic mass without a calculator.
   - Switch between **Bohr Shell Model** (`K, L, M, N` shells) and **3D Orbital Lobes** (`s`, `p_x/p_y/p_z`, basic `d` lobes with phase colors & axes).
   - Synced Aufbau + noble-gas shorthand (`Cr`, `Cu` exceptions), clickable **Orbital Box Diagram** (Hund/Pauli) showing **4 Quantum Numbers (`n, l, ml, ms`)** + invalid-set trap warning, and **Successive Ionization Energy bar chart (`IE₁ → IE₅`)** highlighting the big valence jump.

2. **Bảng tuần hoàn, Nhóm IA–VIIIA & Xu hướng biến đổi:**
   - Touch-scrollable 18-group table on iPad Safari, color-coded by block (`s, p, d, f`).
   - Group Deep-Dive pills (`IA`, `IIA`, `IIIA`, `IVA`, `VA`, `VIA`, `VIIA`, `VIIIA`, `d-block`) with valence config, reactivity trend, key reactions (`IA + H₂O`, halogen displacement, `Cl₂ + H₂O`), **Flame Test swatches** (`Li⁺` crimson, `Na⁺` yellow, `K⁺` lilac, `Ca²⁺` brick red, `Cu²⁺` blue-green), and **Period 3 Oxides/Hydroxides** acid-amphoteric-base strip (`Na₂O/MgO → Al₂O₃ → SiO₂/P₄O₁₀/SO₃/Cl₂O₇`).
   - Trend heatmap + 3D comparative spheres for Atomic Radius, Electronegativity, `IE₁` (highlighting `B < Be`, `O < N`, `Al < Mg`, `S < P`), and Metallic/Non-metallic character, plus an **Isoelectronic Series** comparator (`N³⁻ > O²⁻ > F⁻ > Na⁺ > Mg²⁺ > Al³⁺`).
   - Built-in **Quick Challenge** drill (group from `IE` jump, ion size, electronegativity rank, `Cr/Fe³⁺` config) with trap logging / Anki `.tsv` export.