Use the `3dviz-pro-max` skill (for 3D solids) and crisp interactive SVG/Canvas (for 2D Oxy) to add 2 exam-focused sub-modes inside **"Toán · Phòng Lab"** in `IMAT Arena` (separate pure geometry helpers from view components):

1. **Hình học không gian 3D — Thể tích, Diện tích & Hình nội/ngoại tiếp:**
   - Solids: Cube, Rectangular Prism, Right Triangular/Hexagonal Prism, Regular Pyramid (triangular & square base), Cylinder, Cone, Frustum, Sphere.
   - Sliders for dimensions (`a, b, c, r, R, h, l`) with color-coded dashed internal lines (`h, r, l, d`), **Smooth Net/Unfold slider (`0% → 100%`)** for Cube, Rectangular Prism, Cylinder, and Cone, **Cross-Section Plane slider**, and **Scale Factor `k` comparator** (`L ∝ k`, `S ∝ k²`, `V ∝ k³`).
   - **Inscribed / Circumscribed presets:** Sphere in Cube (`r = a/2`), Cube in Sphere (`a√3 = 2R`), Cone in Cylinder (`1:3`), Sphere in Cylinder (Archimedes `2:3`).
   - Exact symbolic forms keeping `π` and `√` alongside decimals, **"Ẩn công thức & Tự tính"** toggle, and 30s mental-math quiz (3–4–5 / 5–12–13 triples, scaling `r` and `h`).

2. **Hệ tọa độ Oxy Thực chiến + Cầu nối Oxyz:**
   - Touch/Apple-Pencil-friendly grid with **Snap-to-Grid (`1` / `0.5` / `Tự do`)** and 3 sub-tabs:
     - **Đường thẳng (Lines):** Sync `y = mx + q` and `ax + by + c = 0`; drag `A, B, P`; parallel/perpendicular line, orthogonal projection `H`, reflection `P'`, distance `d(P, Δ)`, second movable line for intersection & angle.
     - **Đường tròn (Circles):** Sync `(x-h)²+(y-k)²=r²` and `x²+y²+Dx+Ey+F=0`; drag center `I(h,k)` & radius `r`; reality check warning (`h²+k²-F > 0`); relative position with a line (`d(I,Δ)` vs `r`), tangent line at point `M`, optional Circle-Circle check.
     - **Vectơ phẳng Oxy:** Drag `u, v`; toggle `u+v`, `u-v`, projection, magnitudes, dot product, `cos θ`, automatic `⊥ / ∥` badges.
   - **Blind-Match Drill ("Kéo đúng phương trình"):** Show an equation, hide overlay, let user drag the line/circle to match and check.
   - Compact **`Oxy ↔ Oxyz` Formula Bridge Drawer** (Line↔Plane, Circle↔Sphere, 2D↔3D dot product & distance) linking to 3D `Oxyz` Vectors tab.

Highlight traps: `h²+k²-F > 0`, sign flip of `(h,k)`, `m₁m₂ = -1` vertical/horizontal exception vs `a₁a₂+b₁b₂ = 0`, `S_xq` vs `S_tp`, slant height `l` vs vertical height `h`.