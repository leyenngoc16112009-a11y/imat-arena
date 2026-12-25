Use the `3dviz-pro-max` and `chem-lab-sim` skills to build or upgrade the 3D Chemistry sub-modes in `IMAT Arena` and audit the existing Reaction Sandbox (separate data and pure chemistry helpers from UI/3D components):

1. **VSEPR, Lai hóa & Phân cực 3D:**
   - Selector for `BeCl₂` (180°), `CO₂` (sp, 180°), `BF₃` (sp², 120°), `SO₂` (bent), `CH₄` (sp³, 109.5°), `NH₃` (107°), `H₂O` (104.5°), `PCl₅` (90°/120°), `SF₆` (90°), `CCl₄`, `CHCl₃`, `C₂H₄`, `C₂H₂`, and `Benzene`.
   - Overlays: **Lone Pairs** (repulsion order `LP-LP > LP-BP > BP-BP`), bond angles, **σ vs π bond counter**, and **bond dipole arrows + net dipole vector** (showing why `CO₂`/`CCl₄` are nonpolar despite polar bonds while `CHCl₃`/`NH₃` are polar).
   - Mini steric-number / geometry / polarity **Quick Drill** (no calculator).

2. **Pin Galvani 3D & So sánh Điện phân:**
   - Swappable half-cells from `Mg, Zn, Fe, Pb, Cu, Ag` with standard reduction potential (`E°`) table; automatically identify anode/cathode, flip electron flow, and compute `E°cell = E°cathode - E°anode`.
   - **Break-the-Cell Toggles:** Remove Salt Bridge (charge buildup halts current → `I = 0`) and qualitative Nernst concentration slider (`[Cu²⁺]`, `[Zn²⁺]`).
   - **Electrolysis Sub-Toggle:** Compare Galvanic (`Anode − / Cathode +`) vs Electrolytic (`Anode + / Cathode −`) highlighting that oxidation always happens at the anode (`An Ox / Red Cat`).

3. **Đồng phân Hình học & Quang học 3D:**
   - Mirror-image enantiomer pair (e.g., lactic acid / alanine / `CHBrClF`) with chiral center (`*`) highlight, animated **"Try to Superimpose"** button, plus an achiral/meso example that superimposes.
   - `Cis / Trans` alkene switcher with Cahn–Ingold–Prelog `E / Z` priority badges (`1`, `2`) and boiling point/polarity note.

4. **Audit Existing Reaction Sandbox (if present):**
   - Verify exact `chem-lab-sim` colors (`AgCl` white, `AgBr` pale yellow, `AgI` deep yellow, `Cu(OH)₂` sky blue, `Fe(OH)₂` white-green turning reddish-brown, `Fe(OH)₃` reddish-brown, `Al(OH)₃` gelatinous white dissolving in excess strong base, `NO₂` reddish-brown gas).
   - Add a **"Dự đoán hiện tượng trước khi trộn (Blind Predict)"** toggle, `Fe/Al` passivation trap badge (cold conc. `HNO₃/H₂SO₄`), and ensure Gemini API fallback handles offline/API errors gracefully without crashing.