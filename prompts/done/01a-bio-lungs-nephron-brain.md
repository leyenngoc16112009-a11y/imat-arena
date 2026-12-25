Use the `3dviz-pro-max` (BodyParts3D recipes where available) and `human-bio-sim` skills to build or upgrade these 3 IMAT Biology 3D modules in `IMAT Arena` (keep each organ system in its own modular file matching the repo layout):

1. **Bio 4.2 Hệ Hô hấp (Lungs & Alveolus 3D):**
   - Cutaway 3D lungs, trachea, bronchi, diaphragm/ribcage breathing animation, and zoomed-in 3D alveolus + capillary gas-exchange mode (O₂/CO₂ diffusion).
   - Controls: **Bohr Effect** slider (low pH / high pCO₂ / high T shifting the O₂-Hb dissociation curve right, synced mini 2D curve), **Lung Volume mini-chart** (TV, IRV, ERV, RV, VC), and **Pathology toggles** (`Pneumothorax` vs `Normal`, `Hyperventilation` vs `Hypoventilation`).

2. **Bio 4.5 Hệ Bài tiết (Kidney & Nephron 3D):**
   - 3D kidney cutaway + tubular Nephron (Glomerulus, Bowman's capsule, PCT, descending/ascending Loop of Henle, DCT, Collecting Duct, peritubular capillaries).
   - Controls: **GFR**, **ADH**, and **Aldosterone** sliders animating aquaporin insertion, Na⁺/Cl⁻ transport, and live osmolarity markers (`300 → 1200 mOsm/L` gradient).
   - **Pathology/Drug toggles:** `Dehydration` (high ADH), `Overhydration`, `Diabetes Insipidus` (ADH loss), `Loop Diuretic` (blocking NKCC in thick ascending limb).

3. **Bio 4.4 Hệ Thần kinh (Brain & Myelinated Neuron 3D):**
   - Sub-view A: 3D Brain lobes & deep structures (cerebrum, cerebellum, brainstem, thalamus, hypothalamus, corpus callosum) with concise Function + Lesion effect cards on click.
   - Sub-view B: 3D Myelinated Neuron + zoomed **Chemical Synapse** synced with a live **Action Potential graph** (`-70 → -55 → +30 → -80 mV`), animating voltage-gated Na⁺/K⁺ channels, saltatory conduction, and Ca²⁺-triggered vesicle exocytosis.
   - **Channel Blocker / Pathology toggles:** `Local Anesthetic / TTX` (Na⁺ block), `Demyelination` (MS slowing impulse), `AChE Inhibitor` (continuous firing).

Also add a **"Chế độ Ẩn nhãn / Tự đoán (Blind Quiz)"** toggle on each organ, clickable bilingual EN/VI labels, IMAT Exam Trap notes, Feynman Check, Anki `.tsv` export, and BodyParts3D CC BY-SA 2.1 JP credit where those meshes are used.