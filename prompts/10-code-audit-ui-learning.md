Perform a comprehensive UI/UX, CSS-architecture, performance, and learning-science overhaul of `IMAT Arena`, starting from a real audit of `index.html`, `public/ui-polish.css` (if present), and the simulator/app modules in `src/` and `public/`.

### 0. Required Skills & Verified Reference Schemas
Invoke these skills FIRST if listed in **Detected Local Skill Paths** below (do NOT modify any global skills, and do NOT invoke `/book-to-skill search` / MCP lookup):
1. **`ui-ux-pro-max-skill` (or `ui-ux-pro-max`)** — unified color hierarchy, WCAG AA contrast, spacing rhythm, crisp typography, thin scrollbars, mobile/iPad ergonomics.
2. **`front-end-design`** — cohesive playful-academic notebook identity (matching the `IMAT` cell mascot & warm paper) with clear hierarchy, zero muddy gray flatness, and zero visual clutter.
3. **`human-bio-sim`** — physiological accuracy, high-contrast biological SVGs, uncluttered labels, and clean motion controls for Bio 4.1–4.6 & 3D labs.
4. **`book-to-skill` (`https://github.com/virgiliojr94/book-to-skill`)** — document-to-skill compiler reference (NOT a UI theme). Its verified 5-file layout is:
   - `SKILL.md` — core mental models + chapter index
   - `chapters/ch01-*.md` — on-demand per-chapter study files (progressive loading, low token footprint)
   - `glossary.md` — alphabetically sorted key terms with chapter cross-references
   - `patterns.md` — techniques, mechanisms, problem-solving templates & exam traps
   - `cheatsheet.md` — decision tables and quick-reference rules
   If not installed locally, do NOT fail — mirror that exact 5-part structure directly inside `Interactive Books`, EnterMedSchool PDF import, and `Học vi mô` note templates, and report whether the skill was found.

Do NOT delete or break any simulator physics/math/bio/chem logic, 3D WebGL cleanup, Anki `.tsv` / `.apkg` export, PDF parsing, Gemini AI generation, Apps Script sync, or syllabus data keys / `localStorage` IDs.

---

### 1. Collapse the 4 Conflicting CSS Override Layers & Restore Subject Color-Coding
Currently `index.html` stacks Tailwind Play CDN plus 4 conflicting CSS override layers (Layer 1 pink-to-teal `!important` remapper, Layer 2 Neo-Brutalist sticker tokens, Layer 3 `<style id="calm-study-layer">`, Layer 4 external `ui-polish.css`). Clean this up decisively:
- Audit `public/ui-polish.css` (and any CSS imported in `src/`) together with `index.html` so no hidden file overrides your changes.
- **Stop crushing Tailwind subject colors:** Remove global `!important` overrides flattening `.bg-violet-50`, `.bg-pink-50`, `.text-violet-700`, `.bg-violet-500`, `.bg-sky-50`, `.bg-indigo-50`, `.bg-orange-50` into flat gray/teal.
- **Unify onto ONE vibrant, calm-academic Subject Color System** (warm paper `--bg-main: #FCF9F2`, pure `#FFFFFF` cards, crisp `1.5px` borders, subtle `0 2px 0` pastel elevation — neither washed-out gray nor harsh `6px` neon blocks):
  - **Sinh học (Biology):** Emerald (`#059669`, soft `#ECFDF5`, border `#A7F3D0`, ink `#065F46`)
  - **Hóa học (Chemistry):** Violet (`#7C3AED`, soft `#F5F3FF`, border `#DDD6FE`, ink `#5B21B6`)
  - **Vật lí (Physics):** Cobalt Blue (`#2563EB`, soft `#EFF6FF`, border `#BFDBFE`, ink `#1E40AF`)
  - **Toán học (Mathematics):** Coral-Orange (`#EA580C`, soft `#FFF7ED`, border `#FED7AA`, ink `#9A3412`)
  - **Logic & Đọc hiểu (Logic/GK):** Cyan-Teal (`#0891B2`, soft `#ECFEFF`, border `#A5F3FC`, ink `#155E75`)
  - **Strict semantic colors:** Crimson `#DC2626` (exam traps, closed valves, wrong answers, `f' < 0`), Amber `#D97706` (spaced review, streak, heart sounds `Lubb–Dupp`), Green `#16A34A` (mastered, open valves, `f' > 0`).
- Apply dynamic `--subject-color / --subject-soft / --subject-border / --subject-ink` consistently across Simulator top tabs, sub-tabs, active step cards, `Chạy tự động` primary button, Module Hub `01–08` cards, Video Lessons mini-cards, Clinical Case filters, Formula Drawer tabs, and Syllabus Tracker progress bars.
- Add a very gentle subject-tinted radial wash behind the active lab header and a subtle pale dot-grid (`radial-gradient(#CBD5E1 1px, transparent 1px)`) on diagram stages so organs, molecules, circuits, and math curves pop sharply.
- Unify `--accent` (eliminate mixed `#0F766E` hardcoded teal vs `#3A6788` slate-blue; align Heatmap `.hm-lvl-1..4` cleanly).
- Harmonize Dark Mode tokens (`--bg-main: #161A20`) and sync `<meta name="theme-color">` (`#FCF9F2` light, `#161A20` dark).

---

### 2. Fix Concrete Bugs Found in `index.html` Audit
1. **Undefined CSS variable:** Fix `.micro-dict-done-btn { background-color: var(--sem-done-bg); }` → `var(--sem-done-soft)`.
2. **Sharp Vietnamese diacritics (no faux bold):** Google Fonts loads `Be Vietnam Pro` weights `400, 500, 600, 700`. Clamp every `font-weight: 800` rule (`.mark-yellow`, `.nb-btn-primary`, `.nb-btn-yellow`, `.nb-step-badge`, `.nb-underline-link`, `.sidebar-nav-item.is-active`, `.mobile-bnav-btn.is-active .bnav-label`, `.dg-enz`, `.syn-vm`, `#floating-dock > button`) to `700` instead of adding heavier webfont downloads.
3. **Remove monospace leaks on Vietnamese prose:** Use `Be Vietnam Pro` on `#header-exam-countdown`, `#header-daily-goal`, `.ax-mono` Vietnamese labels, `.anat-part-btn`, and step captions. Restrict `JetBrains Mono` (`tabular-nums`) strictly to timers (`45:00`), coordinates, chemical/math formulas, and bare counters (`01`, `1/4`).
4. **Scope global 12px font-size override:** Do not let `.text-\[9px\], .text-\[10px\], .text-\[11px\] { font-size: 12px !important; }` distort pill counters, superscripts, or chart axes; keep body prose readable (`14–16px`).
5. **Fix phone `<table>` destruction:** Inside `@media (max-width: 639px)`, scope card-stacking (`display: flex`) to an opt-in `.responsive-card-table` class instead of every `#app-main table`, and enable horizontal touch scroll on `.periodic-table-wrap`.
6. **Rescue `#desktop-shortcuts-hud`:** Move it OUT of `<details id="header-tools-dropdown">` so desktop learners see a sleek dismissible pill (`A–E · Enter · P · Z`).
7. **Fix initial timer mismatch:** Change hardcoded `#zen-timer-display` from `20:00` to `45:00` to match `#timer-display` and `#header-focus-label`.
8. **Bio SVG contrast, labels & deduplication:**
   - Replace low-contrast `#EAB308` strokes for Bio 4.2 Surfactant dots on `#F0F9FF` alveoli and Bio 4.4 `.syn-ap` line on `#FEF9C3` knob with high-contrast amber (`#D97706` / `#B45309` + thin dark/white halo).
   - Widen pill rect estimation in `L()` from `0.6 * fs + 14` to `0.66 * fs + 20` for Vietnamese diacritics and `O₂`/`CO₂`/`Na⁺/K⁺`.
   - Fix Bio 4.3 `vi nhung mao` step 3 particle flow colliding behind `Mạch bạch huyết`.
   - Offset Heart SVG labels (`Van ĐMP`, `Van ĐMC`, `Nút SA`) cleanly beside vessels with rounded white halos.
   - Deduplicate/reconcile inline Bio 4.2–4.6 scripts in `index.html` vs `src/bio3d/` WITHOUT breaking tab IDs (`respiratory`, `digestive`, `neuron`, `nephron`, `sarcomere`).
   - Fix typo `"tiếng tím Lubb – Dupp"` → `"tiếng tim Lubb – Dupp"` anywhere in the repo.
   - Fix repeated `Bio 4.1 · 3D Tim 3D` labels → concise title + crisp `3D` / `2D` badge, plus `<` / `>` scroll chevrons and right-edge fade mask on `.anat-system-tabs`.
9. **Pause SMIL SVG animations in `lite-mode`:** Call `svg.pauseAnimations()` / `svg.unpauseAnimations()` when `html.lite-mode` or `prefers-reduced-motion: reduce` toggles (CSS `animation-duration` does not pause SMIL `<animateMotion>`).
10. **Order-preserving replacement for `document.write()`:** Replace the 5 `document.write('<script src="public/...">')` fallbacks with a clean Vite- and GitHub-Pages-safe loader that **strictly preserves execution order** (`anatomy-simulator.js` must finish before `heart-anatomy.js`, `heart-3d.js`, and inline `ANATOMY_DATA.register(...)` blocks).
11. **Safe lazy-loading for heavy libraries (if low-risk):** Load `pdf.min.js`, `sql-wasm.js`, and `jszip` on demand via a single cached Promise per library, ensuring `window.pdfjsLib.GlobalWorkerOptions.workerSrc` is set right after `pdf.min.js` resolves.
12. **Apps Script sync security (without breaking existing setups):** In embedded `#apps-script-code`, check `pin` on `action === 'getSyncData'` when a non-empty, non-default PIN is stored on that `CloudSync` row, update frontend `getSyncData` callers to pass the configured `pin` cleanly, and add a clear warning note next to `#set-sync-api-keys`.

---

### 3. Shell, 4-Screen Consolidation & iPad Ergonomics (Keeps 08 & 09 Fixes)
- **Topbar & Sidebar:**
  - Fix `Đã đồng bộ (21...` / `Đang lưu...` truncation: compact pill with green dot + `white-space: nowrap` (`Đã đồng bộ` / `Đang lưu`), full timestamp in hover tooltip.
  - Auto-collapse `#imat-left-sidebar` to `64px` icon rail on **iPad Portrait (`768px–1023px`)**.
  - Tighten sidebar spacing so `Σ Công thức` fits cleanly at `1280×720` with zero clipped bottom item; give habit icons subtle semantic tints; render collapsed tooltips via fixed/high `z-index`.
  - Use custom thin `6px` rounded scrollbars globally.
- **Module Hub (`01–08`):** Align Vietnamese-first titles + subtle English micro-tag; give each card icon square a soft pastel tint + vivid icon; update card `06` copy to reflect the multi-subject 3D Lab suite (Bio–Chem–Phys–Math & Quiz); move progress bars inside card padding so corners never clip; style `Mini-Mock 25p` clearly as an interactive button separate from passive `Anki` / `Drive` status pills.
- **Global exam year label:** Reuse `window.IMAT_CONFIG.EXAM_YEAR` (`2027`) for any remaining hardcoded `IMAT 2026` visible labels across Video Lessons, Clinical Cases, and headers (NEVER rename `localStorage` keys or saved data IDs).
- **Simulator / Phòng Lab:** Keep **4 unified top-level tabs (`Sinh học | Hóa học | Vật lí | Toán học`)** with accurate counts and sub-mode row; preserve all `Lộ trình` deep-links; remove cramped inner `.anat-stage-col` vertical scrollbar; keep `Phóng to` inline on the card header row; fit full Heart/plot diagrams above the fold (`max-height: clamp(320px, 50vh, 520px)`); keep domain-aware copy (no Bio wording like `0/3 hệ` or `Tự kiểm tra dán nhãn` on Math/Chem/Phys).
- **Video Lessons / Học Vi Mô:** Compact AI banner; single Syllabus collapse toggle (`Ẩn Syllabus` / `Hiện Syllabus`); unclipped subject filter chips (`Logic & GK` fully visible); 16:9 YouTube player comfortably visible above the fold; fix `.ig-video-player-wrap` forcing `min-height: 520px` on portrait tablets (`768–1023px`).
- **Clinical Cases / Ca Bệnh & Phá Án:** Stack filter pills cleanly above a generous `min-width: 240px` search bar (`18/18 ca` pinned right); keep `AI tạo ca mới` inputs unclipped (`flex-wrap`); remove fixed-height inner grid scroll container slicing `Case #01`–`#02` in half.

---

### 4. Learning-Science & Active-Recall Upgrades
1. **Fix Quiz-mode answer leaks (critical):**
   - **Bio 4.3 (Digestive):** Mask `st.enzyme`, `st.eq`, `st.note` and revealing pH hints inside the top-right box when `isQuiz()` is true (show `?` placeholder until checked).
   - **Bio 4.5 (Nephron):** Mask `urine.osm` / `ADH ...` summary text inside the bottom box when `isQuiz()` is true.
   - **Bio 4.2 (Alveoli):** Mask revealing arrows/values inside diaphragm and membrane mini-boxes during quiz mode.
2. **Crisper Cloze occlusion:** Replace harsh `filter: blur(5.5px)` in `.micro-cloze-masked` with solid soft tinted concealed pills (`tabindex="0"`, Enter/Space toggle, dashed border) for strain-free iPad study.
3. **Always-visible Simulator Active-Recall Footer:** Below each step explanation, show 3 compact controls: **`Bẫy đề IMAT`** (crimson-tinted callout), **`Feynman 30s`** (expandable prompt), and **`Lưu Anki (.tsv)`** (direct 3-column `.tsv` download).
4. **Live State Badges & Exam Weight:** Show dynamic status pills above step text (e.g., Heart `MỞ` green / `ĐÓNG` red / `S1 Lubb` amber; Chem `ΔG < 0`), plus a notched subject mastery strip and IMAT exam share badge (read from `syllabus.json` when available).
5. **`book-to-skill` 5-Part Study Layout:** Structure `Interactive Books`, EnterMedSchool PDF import, and `Học vi mô` notes cleanly into **1. Mô hình tư duy lõi (Mental Models) → 2. Chương / Bước tải theo nhu cầu → 3. Thuật ngữ A–Z (Glossary) → 4. Cơ chế & Bẫy đề (Patterns & Traps) → 5. Bảng tra nhanh (Cheatsheet) + Xuất Anki `.tsv` 3 cột** with crisp visual separation and zero dense walls of text.

---

### 5. Guardrails & Verification
- Maintain `>= 40px` touch targets (`44px` on `any-pointer: coarse`), `ResizeObserver`, `webglcontextlost` 2D fallback, `renderer.dispose()` on unmount, and top-level fullscreen Portal (`z-index: 99999`).
- Respect the existing lockfile (`bun.lock` or `package-lock.json`); bump `CACHE_NAME` by +1 in `public/sw.js` (or active `sw.js`).
- Run `npm run build` and verify zero errors. Do NOT start a background dev/preview server, and do NOT run `git commit` or `git push`.
- End with a concise report covering: (a) which skills were found and invoked locally (including `book-to-skill` status), (b) every file modified, and (c) any remaining issues seen in `public/ui-polish.css` or `src/bio3d/`.

---
### Detected Local Skill Paths (read-only scan)
- book-to-skill: C:\Users\Admin\.agents\skills\book-to-skill
- book-to-skill: C:\Users\Admin\.claude\skills\book-to-skill
- book-to-skill: D:\ClaudeData\.claude\skills\book-to-skill
- human-bio-sim: C:\Users\Admin\.claude\skills\human-bio-sim
- human-bio-sim: D:\ClaudeData\.claude\skills\human-bio-sim
- ui-ux-pro-max: C:\Users\Admin\.claude\skills\ui-ux-pro-max
- ui-ux-pro-max: D:\ClaudeData\.claude\skills\ui-ux-pro-max
