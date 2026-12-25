Use the `3dviz-pro-max` skill (for 3D cones/helix) and crisp interactive SVG/Canvas (for Calculus & Probability) to build or upgrade the remaining modules inside **"Toán · Phòng Lab"** in `IMAT Arena` (separate pure math helpers from view components):

1. **Mặt nón & Đường Conic 3D (Double Cone Slicer):**
   - Translucent 3D double-napped cone sliced by a tilting plane comparing plane angle `α` vs cone half-angle `β`: Circle (`α = 90°, e = 0`), Ellipse (`β < α < 90°, 0 < e < 1`), Parabola (`α = β, e = 1`), Hyperbola (`0 ≤ α < β, e > 1`).
   - Synced 2D panel with **foci (`F₁, F₂`), directrix, vertices, asymptotes** (hyperbola), and exact standard equation.

2. **Vòng tròn Lượng giác & Sóng Helix 3D:**
   - 3D unit circle unrolling into a helix projecting `sin θ` and `cos θ` onto perpendicular planes, plus live `tan θ` tangent projection.
   - **Special-angle snap chips** (`0, π/6, π/4, π/3, π/2, π, 3π/2, 2π` with exact radicals `√2/2, √3/2`), **ASTC quadrant sign wheel**, and `A sin(Bx + C)` controls showing period `T = 2π/|B|`.

3. **Hàm số, Đạo hàm & Tích phân (Calculus & Asymptote Explorer):**
   - Presets: Quadratic, Cubic, **Rational `(ax+b)/(cx+d)`** (vertical & horizontal asymptotes), Exponential (`a·e^(bx)`), Logarithm (`ln(x-h)`), Trig.
   - Draggable `x₀` showing live **Tangent Line** (`f'(x₀)`), markers for **extrema (`f'=0`)** and **inflection**, **shaded domain restrictions** (`ln`, `√`, denominator `≠ 0`), and toggleable **Definite Integral** comparing signed `∫ f(x)dx` vs **geometric area `∫ |f(x)|dx`**.

4. **Xác suất Venn, Cây Bayes & Tổ hợp:**
   - Interactive **Venn Diagram** (valid bounds for `P(A), P(B), P(A∩B)`) shading `P(A∪B)`, `P(Aᶜ)`, and `P(A|B)`.
   - **Bayes Medical Test Tree:** Adjust prevalence, sensitivity, and false-positive rate using concrete counts out of **1,000 people** to prove `P(Disease|Positive) ≠ P(Positive|Disease)`.
   - **`nPr` vs `nCr` visual counter:** Live mini enumeration of small sets (e.g., picking 2 or 3 from `{A, B, C, D}`).

Include a no-calculator **Quick Drill** (domain of `ln(x²-4)`, period of `sin(3x)`, signed vs total area, `P(A|B)` vs `P(B|A)`).