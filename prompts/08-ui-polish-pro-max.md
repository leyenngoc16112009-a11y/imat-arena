Use the `ui-ux-pro-max` skill (and `front-end-design` if available) to perform a complete, unified UI, typography, scrollbar, navigation, and layout overhaul across ALL screens of `IMAT Arena` (global shell, Module Hub, Video Lessons / Micro-learning, Clinical Cases, and Simulator / 3D Labs).

Do NOT break or delete any simulator physics/math/bio/chem logic, 3D WebGL cleanup, Anki `.tsv` export, PDF/JSON import, AI generation, Apps Script cloud sync, or syllabus data schema. Fix visual polish through clean shared CSS design tokens, layout rules, and component cleanup.

---

### 1. Global Typography, Icons & Scrollbars (All Screens)
- **Fonts:** Load **`Be Vietnam Pro`** (weights 400, 500, 600, 700, Vietnamese subset) in `index.html` and apply it globally to ALL headings, tabs, buttons, cards, subtitles, badges, and Vietnamese prose.
- **Monospace restriction:** Use **`JetBrains Mono`** (`font-variant-numeric: tabular-nums`) STRICTLY for timers (`45:00`), chemical/math codes, coordinates, and bare numeric counters (`01`, `1/4`). **NEVER** use monospace for Vietnamese phrases or sentences (`0/48 bài (0%)`, `Đã phá án: 0/18`, `0 lỗi chờ nạp`, `7 hệ giải phẫu SVG`, `Bước 1/4 · tiếp tuyến dốc lên`). Verify Vietnamese diacritics (`ấ, ệ, ể, ữ, ộ`) render sharply with zero clipping.
- **Type scale:** H1 `20–22px` (700, tracking `-0.02em`), card/section titles `15–16px` (600), body/controls `13.5–14px` (400–500, `line-height: 1.5`), muted captions `12px` minimum.
- **Icons over emojis:** Replace inconsistent decorative emojis inside UI chrome (`🩺`, `🧩`, `✨`, `📋`, `☁️`, `⏱️`, `⚡`) with crisp, uniform Lucide-style stroke icons (`16px`, `stroke-width: 1.75`) matching the existing sidebar icon style.
- **Custom thin scrollbars:** Replace chunky default Windows gray scrollbars everywhere with subtle thin styled scrollbars (`6px`, rounded pill thumb, transparent track, visible smoothly on hover) via global CSS (`scrollbar-width: thin`).

### 2. Color System & Elevation (Calm Academic Paper, Zero Muddy Nesting)
- Keep the calm warm-paper Light Mode refined (do NOT force dark mode); keep existing Dark Mode tokens harmonious if a theme toggle exists. Update `CLAUDE.md` to reflect dual/light-theme styling.
- Palette:
  - Canvas background: soft neutral `#F6F7F9` (or ultra-light paper `#FAF9F6`).
  - Cards: pure `#FFFFFF`, crisp `1px solid #E5E7EB`, minimal shadow (`0 1px 2px rgba(15, 23, 42, 0.04)`). **Eliminate triple-nested beige-on-white-on-cream borders.**
  - Text ink: primary `#0F172A`, secondary `#475569`, muted `#64748B`.
  - Primary accent: deep academic blue/teal (`#1D4E89` or `#0F766E`). Calm down the harsh canary-yellow active sidebar icon to a soft tinted pill (`#EBF2F9` fill + `#1D4E89` icon/left indicator, or gentle `#FEF3C7` with `#92400E` icon). Reserve bright green/red/amber strictly for semantic states (`f'>0`, `f'<0`, `f'=0`, exam traps).

### 3. Global Topbar & Sidebar Shell
- **Topbar sync indicator truncation:** Fix `Đang lưu...` / `Đã đồng bộ (21...` / `Đã đồng bộ (22...` so it NEVER truncates mid-timestamp! Render a compact status pill with cloud icon + concise text (`Đã lưu` / `Đang lưu` / `Đã đồng bộ`) with `white-space: nowrap; flex-shrink: 0`; move the full timestamp (`21:45`, `22:10`) into a `title`/hover tooltip or tiny clean secondary text if space allows.
- **Sidebar scroll & clipping:** Tighten vertical spacing (`py-1.5`, compact section headers) so standard 720p+ laptop viewports fit sidebar navigation cleanly **without a permanent heavy scrollbar**. Make collapsed-rail hover tooltips (`Khởi Động 15s`) render via fixed positioning / high `z-index` so they never clip across borders.

### 4. Global Copy Sync: `IMAT 2026` → `IMAT 2027`
- Audit hardcoded visible UI strings still saying `IMAT 2026` across Video Lessons, Clinical Cases, and headers (`Tiến độ Syllabus IMAT 2026`, `Chọn chuyên đề IMAT 2026`, `Danh sách Ca Bệnh & Phá Án IMAT 2026`). Centralize the exam year label into one shared config constant set to **`2027`** (leave underlying data keys/localStorage IDs unchanged so saved user progress is never wiped!).

### 5. Screen A — Kệ Mô-đun / Module Hub
- **Language consistency:** Align sidebar labels (`Ca Bệnh & Phá Án`, `Questions & Đấu Trường`, `Bộ Sưu Tập Thẻ`, etc.) with the 8 module cards using clean Vietnamese-first titles + optional subtle English micro-tag (`Flashcards`, `Video lessons`, etc.) rather than random half-Vietnamese/half-English naming.
- **Stale copy fix:** Update card `06` (`Anatomy simulator`) copy (`7 sơ đồ SVG động: Bio 4.1–4.5 & Quiz.` / `7 hệ giải phẫu SVG`) to reflect the actual multi-subject 3D Lab suite (dynamic module count or `Phòng Lab 3D Sinh–Hóa–Lý–Toán & Quiz`). Polish `0 lỗi chờ nạp` on Flashcards to clearer copy (e.g., `0 thẻ chờ ôn`).
- **Header actions hierarchy:** Visually separate passive status pills (`Anki: 0 thẻ`, `Drive: 4/4`) from the interactive CTA button **`Mini-Mock 25p`** (give `Mini-Mock 25p` clear button styling with subtle tint/border & hover lift).
- **Card progress bar clipping:** Move thick bottom bars flush-stuck to rounded corners INSIDE each card's inner padding (`height: 5px; border-radius: 999px; background: #EEF2F6;`) so corners never clip weirdly.

### 6. Screen B — Simulator / Phòng Lab (3D & SVG)
- **Merge 8 redundant subject tabs → 4 clean subjects:** Consolidate `Sinh học 14 | Hóa học 3 | Hóa · Phòng Thí Nghiệm 4 | Hóa 3D 3 | Vật lí 3 | Lý · Phòng Lab 4 | Toán học 3 | Toán · Phòng Lab 6` into 4 unified top-level tabs (**`Sinh học | Hóa học | Vật lí | Toán học`**) with accurate total counts and a single clean sub-mode row underneath (`Cơ bản | Phòng Lab 3D` or module pills). Preserve every deep-link from `Lộ trình IMAT × THPTQG`.
- **Clean title hierarchy:** Keep H1 concise in Vietnamese (`Khảo sát hàm số & Tiếp tuyến động`) with the English IMAT term as a small muted badge/subtitle instead of giant parentheses.
- **Eliminate nested graph scrollbar & wasted height:** Move `Phóng to sơ đồ` inline onto the card header row (right side, compact icon + `Phóng to`). Size the diagram canvas responsively (`max-height: clamp(320px, 52vh, 520px)`) with NO cramped inner vertical scrollbar cutting the plot below `y = 1`.
- **Domain-aware wording & SVG polish:** Replace leftover Bio text on non-Bio tabs (`0/3 hệ` → `0/X bài` or `0/X chủ đề`; `Bấm vào từng bộ phận để xem chức năng` → dynamic copy; `Tự kiểm tra dán nhãn` → `Tự kiểm tra nhanh`). Give SVG plot labels (`CĐ (-1; 3)`, `M`) white halo strokes (`paint-order: stroke; stroke: #FFFFFF; stroke-width: 4px`) and clean offsets away from curves/tangents.

### 7. Screen C — Video Lessons / Học Vi Mô
- **Compact AI banner:** Replace the huge empty middle gap in `Soạn bài giảng mới bằng AI` with a tighter horizontal flex bar (icon + title + concise subtitle grouped on the left, subtle `Mở trình soạn` chevron/button on the right).
- **Progress header hierarchy:** Give the 3 action buttons (`Xuất Note Chemistry (.md)`, `Xuất Anki (.tsv)`, `Nạp PDF EnterMedSchool`) clear visual hierarchy (1 subtle primary + 2 clean ghost/secondary buttons, tighter height, matching padding). Clean up the 5 subject progress mini-cards (`Biology`, `Chemistry`, `Physics`, `Mathematics`, `Logic & GK`) using `Be Vietnam Pro` and crisp hairline borders without muddy beige fills.
- **Remove duplicate collapse buttons:** Currently there are THREE competing controls (`Thu gọn`, `Ẩn` on the left Syllabus card AND `Ẩn Syllabus` on the right video header). Consolidate to **one** clear toggle (`Ẩn Syllabus` / `Hiện Syllabus` on the video header, plus optionally a compact `×` only when expanded on mobile/drawer).
- **Fix Syllabus filter chips wrapping:** In the left Syllabus card, replace the awkward 3-row ragged chip list that clips `Logic & GK` at the bottom with a clean compact 2-column grid, sleek segmented pill scroll, or compact dropdown (`Lọc môn`) so every subject (`Tất cả`, `Biology`, `Chemistry`, `Physics`, `Mathematics`, `Logic & GK`) is fully visible.
- **Above-the-fold video framing:** Tighten padding/margins above the video player so the 16:9 YouTube embed (`Introduction to Functional Groups...`) is comfortably visible on 1280×720+ and iPad screens without excessive scrolling. Keep `Dán Reel` and `+ Thêm video` neat inline controls without emoji clutter.

### 8. Screen D — Ca Bệnh & Phá Án / Clinical Cases
- **Fix filter & search collision:** Do NOT cram the horizontal scrolling subject pills and search bar into the same overflowing row with a chunky scrollbar cutting off `Logic...` and `Tìm #11, Buffer, ADH, Bernc`! Stack cleanly or use proper responsive flex:
  - Row 1: All filter pills (`Tất cả (18)`, `Biology (8)`, `Chemistry (4)`, `Math & Physics (4)`, `Logic (x)`) wrapping cleanly or cleanly scrollable with fade edge and zero chunky scrollbar — harmonize bilingual labels (`Sinh học`, `Hóa học`, `Toán & Lý`, `Logic`).
  - Search input (`Tìm #11, Buffer, ADH, Bernoulli...`) gets generous `min-width: 240px` (`flex: 1`) with the `18/18 ca` count cleanly pinned inside its right edge — zero clipped placeholder text.
- **Fix cramped `AI tạo ca mới` bar:** Give the syllabus dropdown proper `min-width` + ellipsis handling, give the custom topic input enough width so `Hoặc gõ chủ đề riêng...` never clips to `riêr`, and align the `Tạo Ca (EN)` button neatly (`flex-wrap` gracefully on narrower iPad widths).
- **Eliminate inner vertical scrollbar slicing cards:** Remove the fixed-height inner scroll container trapping the 2-column case grid so `Case #01` and `Case #02` are NEVER sliced in half! Let the main page scroll naturally (keep filter header clean or subtly sticky only if comfortable height).
- **Card polish:** Use consistent white cards with subtle hover border; selected card gets crisp accent border + very soft tint (not muddy sand). Keep `Case #03`, subject badge, `Chưa làm` status pill, title, and keyword chips crisp and balanced.

### 9. Guardrails & Verification
- Maintain iPad Safari touch targets (`>= 40px` tap height), `ResizeObserver`, `webglcontextlost` 2D fallback, `renderer.dispose()` on unmount, and top-level fullscreen portal (`z-index: 99999`).
- Respect existing lockfile (`bun.lock` or `package-lock.json`); bump `CACHE_NAME` by +1 in `public/sw.js` (or active `sw.js`).
- Run `npm run build` to verify zero TypeScript/Vite errors. Do NOT start a background dev/preview server, and do NOT run `git commit` or `git push`.