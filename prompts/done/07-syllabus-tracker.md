Build or upgrade the **"Lộ trình IMAT × THPTQG" (Syllabus Tracker)** tab in `IMAT Arena` (data in `syllabus.json` under the repo's data folder). Inspect existing `Học Vi Mô` and `Simulator` tab identifiers first so every deep-link jumps directly to the matching lesson/simulator.

1. **Exam Countdown & Readiness Header:**
   - Editable 3-exam countdown strip (month-level defaults editable in a small settings popover): **VSAT `2027-02`**, **THPTQG `2027-06`**, **IMAT `2027-09`**.
   - **Estimated Readiness Gauge (`/ 90`):** Weighted by each topic's estimated share of the 60-question IMAT exam (`0%` Chưa học, `50%` Đã nắm lý thuyết, `100%` Đã luyện đề vững), clearly labeled as a *syllabus-coverage estimate*.
   - **5 Subject Progress Bars:** Sinh (`23c · 38.3%`), Hóa (`15c · 25.0%`), Lý (`7c · 11.7%`), Toán (`6c · 10.0%`), Logic & Đọc hiểu (`9c · 15.0%`).

2. **Phase-Aware Smart Recommender ("Học gì tiếp?"):**
   - Toggle **Active Phase**: `Giai đoạn 1 (→ 06/2027)` (boosts `Trùng THPTQG (B00)` + light weekly `Riêng IMAT` slots) vs `Giai đoạn 2 (07–09/2027)` (prioritizes weak/unstudied high-yield `Riêng IMAT` topics).
   - Show **Top 3 Next-Up Topics** weighted by `(IMAT exam % × phase multiplier × status/weakness × overdue review)` with instant `📖 Học Vi Mô` and `🔬 Mở Lab` buttons.

3. **Enhanced Topic Rows (`syllabus.json`):**
   - Each topic includes: bilingual EN/VI title, 2–3 paired terms preview (e.g., `mitosis ↔ nguyên phân`), overlap badge (`Trùng THPTQG` / `Riêng IMAT`), priority tier (`🔥 Trọng tâm` / `⭐ Quan trọng` / `🔹 Bổ trợ`), and estimated weight (`% · câu`) summing realistically to ~100% (60 questions).
   - 1-tap status cycle (`⬜ Chưa học` → `🟨 Đã nắm lý thuyết` → `✅ Đã luyện đề vững`, recording `lastReviewedAt`), automatic `🔄 >14 ngày` alert badge, `⚠️ Hay bẫy` flag, inline note box, and deep-links to ALL matching labs (Bio 4.1–4.6, Chem Sandbox/Atomic/Periodic/VSEPR/Electrochem/Isomers, Physics 3D, Math Solids/Oxy/Conics/Calculus/Probability) + `Học Vi Mô`.

4. **Filters, Export & Persistence:**
   - Filters: `Tất cả`, `🔥 Trọng tâm`, `Trùng THPTQG (B00)`, `Riêng IMAT`, `Chưa học`, `⚠️ Hay bẫy`, `🔄 Quá 14 ngày`; Sort toggle (`Theo môn` vs `% Đề cao nhất`); bilingual search input.
   - Auto-save to `localStorage` (+ hook into existing cloud/Apps Script sync if present).
   - Compact buttons: `Xuất JSON` / `Nhập JSON` + **`Xuất Anki (.tsv)`** for flagged/weak topics (Front, Back, Tags; direct browser download).