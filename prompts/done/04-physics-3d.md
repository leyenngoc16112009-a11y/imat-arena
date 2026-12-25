Use the `3dviz-pro-max` skill to build or upgrade **"Lý · Phòng Lab"** in `IMAT Arena` with modular components focused on visual intuition and no-calculator IMAT problem solving:

1. **Nhiệt động lực học 3D (Piston, P–V Loops & Carnot):**
   - Transparent 3D cylinder with moving piston and bouncing particles (speed scales with `√T`), synced with a 2D **P–V diagram** and particle speed distribution curve.
   - Modes: **Isothermal, Isobaric, Isochoric, Adiabatic**, plus **Full Cycle (Rectangular & Carnot loop)** shading `W_net` and computing `η = 1 - T_C/T_H` (enforcing Kelvin conversion).
   - **Sign Convention Toggle:** `Physics (Q = ΔU + W_by)` vs `Chemistry (ΔU = q + w_on)`.

2. **Điện học (Mạch DC) & Cảm ứng từ 3D (Lenz & Lorentz):**
   - **Mạch DC (Series / Parallel / Mixed):** Sliders for `V, R₁, R₂` (+ optional `R₃`), animated current dots, bulb brightness proportional to power `P`, **Open Switch / Short Circuit** toggles, live Ammeter/Voltmeter readouts, and `R_eq` steps.
   - **Lenz's Law 3D:** Drag/drop bar magnet through a copper solenoid with **Polarity Flip (`N/S`)** and **Drop Speed** slider, animated `B_ext` and `B_ind` field lines, induced `I` arrows, and swinging galvanometer needle.
   - **Lorentz Force 3D (`F = qv × B`):** Toggle charge (`+q`, `−q`, `0`), speed `v`, field `B` showing 3 perpendicular vectors and circular/helical trajectory with `r = mv / (|q|B)`.

3. **Cơ học Chất lưu & Cơ học 3D:**
   - **Archimedes Buoyancy:** Adjust `ρ_obj` and `ρ_fluid` (water/oil/salt water) to animate float/sink/neutral and show `V_sub / V = ρ_obj / ρ_fluid`.
   - **Venturi Pipe (Bernoulli):** Adjustable throat radius `r₂`, continuity streamlines (`A₁v₁ = A₂v₂`), and vertical pressure-gauge tubes.
   - **Inclined Plane:** Adjust `θ, m, μ_s, μ_k`; show 3D force vectors (`P, P_x, P_y, N, f_ms`), slip threshold (`tan θ > μ_s`), and live Energy Bars (`E_k, E_p, E_heat`).
   - **Projectile Motion:** Adjust `θ, v₀`; show decomposed `v_x, v_y` arrows, ghost complementary-angle arc (`90° - θ` same range `R`), time-of-flight and max height.

Include a **"Check đơn vị SI"** badge per formula and a quick no-calculator ratio drill (e.g., doubling `R` at constant `V` → effect on `P`), plus traps (Celsius vs Kelvin, `R_parallel < R_min`, `N = mg cos θ`, mass canceling without friction).