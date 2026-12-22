---
name: arena-master-rules
description: Quy chuẩn thiết kế giao diện (Playful Neo-Brutalist Study Notebook) và quy tắc bảo vệ logic cho ứng dụng IMAT Arena.
---

# IMAT Arena — Master Rules

## 1. HỆ THỐNG THIẾT KẾ — Playful Neo-Brutalist Study Notebook

Phong cách chủ đạo của **IMAT Arena** là **Playful Neo-Brutalist Study Notebook** — cảm giác như một cuốn sổ tay ôn thi minh họa ấm áp, rõ nét, giúp giảm áp lực học tập nhưng vẫn giữ độ chính xác y khoa khi đọc đề dài và công thức.

### 1.1 Bảng màu, Viền & Bóng đổ Sticker (Zero Blur)
- **Tuyệt đối KHÔNG dùng bóng mờ (`blur shadow`), KHÔNG dùng gradient tím/neon, KHÔNG dùng glassmorphism.**
- **Light Mode (Mặc định — Warm Ivory Paper):**
  - Nền trang (`--bg-main`): `#FCF9F2`
  - Nền thẻ chính (`--bg-card`): `#FFFFFF`
  - Nền phụ / vùng đệm (`--bg-subtle`): `#F3EEE2`
  - Mực chính (`--ink` — viền, chữ chính, đường kẻ): `#1B2430`
  - Chữ phụ (`--text-secondary`): `#4F5D6B`
  - Nút hành động chính (Primary CTA): Xanh bảng phấn trầm `#427092` (chữ trắng đậm, viền mực dày `2.5px solid #1B2430`, hiệu ứng nhấn lún `translate(2px, 2px)` khi `:active`)
  - Bút dạ quang vàng (`--mark-yellow`): `#FDE46B` (chỉ dùng cho nét gạch nửa chữ `.mark-yellow`, huy hiệu bước `1` và nhãn tab đang chọn)
- **Màu bóng đổ Sticker & Pastel theo môn học (`--card-shadow`):**
  - **Biology:** Xanh bạc hà `#B8F0A8` (nhãn phụ xanh rêu `#4D7052`)
  - **Chemistry:** Vàng bơ / đào nhạt `#FDE47C` hoặc `#FFD5B8` (nhãn phụ `#8A5A00`)
  - **Physics:** Xanh da trời nhạt `#BDDDFB` (nhãn phụ `#1D5480`)
  - **Math & Logic:** Tím hoa cà nhạt `#E2CCF7` (nhãn phụ `#5B3A82`)
- **Viền & Hình học thẻ:**
  - Thẻ chính: `border: 2.5px solid var(--ink); border-radius: 22px; box-shadow: 6px 6px 0 0 var(--card-shadow);`
  - Thẻ Học vi mô (tối ưu diện tích iPad): `border: 2px solid var(--ink); border-radius: 18px; box-shadow: 3px 3px 0 0 var(--card-shadow);`
  - Thẻ câu hỏi (Đấu trường / Ca bệnh / Anki): `border: 2.5px solid var(--ink); border-radius: 20px; box-shadow: 5px 5px 0 0 var(--card-shadow);`
  - Nút & Huy hiệu: `border: 2.5px solid var(--ink); border-radius: 14px;` với độ lún vật lý khi nhấn.
  - Phản hồi đáp án: Đúng dùng nền xanh mint `#DCFCE7` + viền `#16A34A`; Sai dùng nền hồng nhạt `#FFE4E6` + viền `#E11D48`.
- **Dark Mode (Night Notebook — dịu mắt, không neon):**
  - Nền trang: `#171B22`
  - Nền thẻ: `#212731`
  - Nền phụ: `#2A313D`
  - Viền mực chính: `#0E1116` (đường kẻ phụ `#3E4A5E`)
  - Chữ chính: `#F1EFE9`, chữ phụ `#A9B4C2`
  - Dạ quang vàng dịu: `#E5C54A` (luôn đi kèm chữ tối `#1B2430`)
  - Bóng sticker dịu theo môn: Bio `#35593B`, Chem `#6B5828`, Phys `#2E4E6E`, Math `#4B3966`.

### 1.2 Typography (Hỗ trợ đầy đủ tiếng Việt có dấu)
- **Tiêu đề & Nút bấm:** `'Be Vietnam Pro'`, trọng số `700–800`, `letter-spacing: -0.02em`.
- **Nội dung song ngữ & Đọc hiểu:** `'Be Vietnam Pro'`, cỡ `15.5px`, `line-height: 1.65`.
- **Nhãn phụ (Eyebrow):** IN HOA `11.5px–12px`, `letter-spacing: 0.08em`, trọng số `700` (vd: `BIOLOGY • ~6 PHÚT • IMAT 2.2`).
- **Công thức & Thông số sinh lý / Hóa / Lý:** `'JetBrains Mono'` kết hợp KaTeX.

### 1.3 Vùng Đọc Dài (Long-Reading Comfort Rule)
- Bên trong các vùng đọc dài (**Note 5 tầng**, đoạn văn tiếng Anh IMAT, lời giải chi tiết, Bảng tra công thức): giữ nền giấy sạch, chữ rõ, độ tương phản cao, cột đọc gọn `max-width: 740px`, hạn chế viền lồng nhau gây rối mắt.

### 1.4 Cấu trúc Điều hướng & Màn hình Hôm nay
- **Header (`54px`):** Nền `#FCF9F2`, viền đáy `2px solid var(--ink)`. Bên trái là nút đóng/mở Sidebar (trên iPad/PC) + chữ **`IMAT`** kèm linh vật tế bào xanh xám 2 mắt trắng. Bên phải nổi bật 2 nút vuông bo góc viền mực vẽ tay: **`📐` Tra công thức** và **`⚙️` Cài đặt & Hồ sơ**, đi kèm các pill gọn cho Focus & Đồng bộ Cloud.
- **Bottom Tab Bar (5 mục cố định ở đáy trên mobile/tablet nhỏ):** `Hôm nay` (mặt trời vàng), `Học` (quyển sách mint), `Đấu trường` (bảng kiểm xanh xám), `Phá án` (kính lúp tím nhạt), `Tiến độ` (ngọn núi cắm cờ). Tab đang chọn có vệt dạ quang vàng `#FDE46B` phía sau nhãn chữ.
- **Left Sidebar (iPad/PC `>= 768px`):** Thu gọn được về `64px` hoặc mở rộng `210px`, đồng bộ hoàn toàn viền mực và vệt dạ quang vàng cho mục đang chọn.
- **Màn hình "Hôm nay" (Luồng dọc 3 bước):**
  1. Tiêu đề chào lớn: `Bài học hôm nay đã sẵn sàng.` (gạch nửa chữ vàng dưới `sẵn sàng.`).
  2. **Bước 1** (huy hiệu `1` nền vàng chồng góc trái trên + linh vật tế bào ló đầu góc phải trên): Thẻ bài học Syllabus ưu tiên tiếp theo, minh họa SVG phẳng theo môn học, nút CTA toàn chiều rộng `Tiếp tục bài học →`.
  3. Đường chấm cong (`• • •`) nối xuống **Bước 2** (huy hiệu `2` trắng): Kế hoạch & Error Log cần ôn hôm nay dựa trên dữ liệu thật (tuyệt đối không tự bịa lịch học giả), kèm link gạch chân vẽ tay.
  4. Đường chấm cong nối xuống **Bước 3** (huy hiệu `3` trắng): `⚡ Khởi động não` chọn nhanh môn học (`Biology`, `Chemistry`, `Physics`, `Math & Logic`) và tạo 3 câu nhanh / Khởi động 15s.
  5. Phía dưới giữ Kệ mô-đun học tập (8 công cụ) gọn gàng kiểu thẻ sổ tay để không mất bất kỳ tính năng nào.

### 1.5 Drawer Công thức & Hộp thoại Cài đặt
- Nền giấy sổ tay `#FCF9F2` (Dark: `#171B22`), viền mực dày, tên công thức chính được tô dạ quang vàng `.mark-yellow`, khung **`⚠️ Bẫy đề thi`** viền nét đứt màu đỏ thẫm (`2px dashed #BE123C`).

---

## 2. QUY TẮC BẢO VỆ LOGIC (BẮT BUỘC)

- Khi nâng cấp giao diện, **tuyệt đối không xóa, đổi tên hoặc làm gãy** các ID DOM đang hoạt động, hệ thống Event Delegation, hàm gọi Gemini API thống nhất (`AIza...` / `AQ.` / xoay vòng key 429), bộ nhớ đệm AI (`arena_ai_cache_v1` / các khóa cache hiện có), cấu hình bền vững (`imat_persistent_config_v1` / `imat_arena_persistent_config_v1` / `arena_persistent_config_v1`), đồng bộ Google Apps Script `IMAT_AppSync`, bộ định dạng câu hỏi `formatImatQuestionText`, `cleanOptionLabelText`, KaTeX, Anki `.tsv` 3 cột SynapsePro và chế độ Cloze blur.
- Tuyệt đối không gọi `localStorage.clear()`, `window.alert()`, `window.confirm()`, `window.open()`.
