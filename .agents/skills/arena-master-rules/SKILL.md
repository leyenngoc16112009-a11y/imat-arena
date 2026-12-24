---
name: arena-master-rules
description: Quy chuẩn thiết kế giao diện (Calm Study Notebook) và quy tắc bảo vệ logic cho ứng dụng IMAT Arena.
---

# IMAT Arena — Master Rules

## 1. HỆ THỐNG THIẾT KẾ — Calm Study Notebook

Phong cách chủ đạo: **sổ tay ôn thi ấm áp nhưng yên tĩnh**, dễ quét mắt, thoải mái khi học nhiều giờ trên Desktop và iPad Safari. Giữ nền giấy ngà, bút dạ quang vàng và linh vật tế bào; **không** dùng lại viền mực dày hay bóng sticker.

Nguồn sự thật của giao diện là khối `<style id="calm-study-layer">` trong `index.html` (nạp sau cùng, ghi đè CSS cũ phía trên). Chỉnh giao diện thì sửa token / luật trong khối này, không thêm lớp ghi đè mới.

### 1.1 Màu, viền & bóng
- Không gradient tím/neon, không glassmorphism. Bóng mờ mềm chỉ dành cho lớp phủ (hộp thoại, menu, drawer) qua `--overlay-shadow`; thẻ và nút không có bóng.
- Luôn dùng token, không viết mã màu cứng.
  - **Light:** `--bg-main #FCF9F2`, `--bg-card #FFFFFF`, `--bg-subtle #F3EEE2`, chữ `#1B2430` / `#4B5866`, `--accent #3A6788`, viền `#E6E0D3`.
  - **Dark:** `--bg-main #161A20`, `--bg-card #1D222A`, `--bg-subtle #262C36`, chữ `#E4E1DA` / `#ADB6C2`, `--accent #8DBBD9`, viền `#323A46`.
- Chữ trên nền `--accent` phải dùng `--accent-contrast` (trắng ở Light, mực tối ở Dark), không dùng trắng cố định.
- Thẻ: `1px solid var(--border-color)`, bo `16px`. Nút: bo `10px`. Tránh viền lồng viền.
- Dạ quang vàng `#FDE46B` chỉ dùng để nhấn: `.mark-yellow`, bước `1`, mục điều hướng đang chọn.
- Đáp án: đúng nền xanh mint + viền xanh lá, sai nền hồng + viền đỏ thẫm; bản Dark dùng nền trong suốt nhẹ.
- Tương phản chữ tối thiểu 4.5:1 ở cả hai chế độ.

### 1.2 Typography (đầy đủ dấu tiếng Việt)
- `'Be Vietnam Pro'`: nội dung `16px / 1.7`, đề bài `17.5px / 1.7`, đáp án `16px`. Không có chữ giao diện dưới `12px` (ngoại lệ: nhãn thanh đáy điện thoại `11px`).
- Công thức và thông số: KaTeX `1.12em` và `'JetBrains Mono'`.
- Vùng đọc dài: cột tối đa `740px`.

### 1.3 Bố cục & điều hướng
- **Không có nút nổi che nội dung.** "Ôn nhanh 3p" và "Bãi đỗ ý nghĩ" (`#floating-dock`) nằm trong header, trên điện thoại nằm trong menu ⋯. Gợi ý phím tắt nằm trong menu ⋯; báo offline là dải mỏng trong luồng trang.
- **Header** `56px` + safe area, nút không viền. Khoảng dính dùng `--sticky-top`.
- **Sidebar (`>= 768px`):** `252px` hoặc `64px`. Tự thu gọn trong `FOCUS_WORKSPACE_TABS`; nơi khác theo lựa chọn đã lưu (`imat_sidebar_collapsed`).
- **Bottom Tab Bar (`< 768px`):** 5 mục cố định: `Hôm nay`, `Học`, `Đấu trường`, `Phá án`, `Tiến độ`.
- **Thanh tab dài** cuộn ngang một hàng, mờ mép khi còn tab, tab đang mở luôn trong tầm nhìn (`initScrollableTabBars`).
- **iPad dọc:** mô phỏng một cột, hình trên, giải thích dưới.
- Vùng chạm trên thiết bị cảm ứng `44px` (`--tap`); ô nhập `16px` để Safari không tự phóng to.

### 1.4 Màn hình "Hôm nay"
Giữ luồng dọc 3 bước: (1) bài Syllabus ưu tiên với một nút chính `Tiếp tục bài học →`; (2) kế hoạch & Error Log từ dữ liệu thật, tuyệt đối không bịa lịch; (3) khởi động não theo môn. Bên dưới là kệ mô-đun, không bỏ tính năng nào.

### 1.5 Drawer công thức & hộp thoại
Viền mảnh, `--overlay-shadow`; tên công thức chính dùng `.mark-yellow`; khung **`⚠️ Bẫy đề thi`** có vạch trái đỏ `3px` (`--sem-trap`), không viền nét đứt.

---

## 2. QUY TẮC BẢO VỆ LOGIC (BẮT BUỘC)

- Khi nâng cấp giao diện, **tuyệt đối không xóa, đổi tên hoặc làm gãy** các ID DOM đang hoạt động, hệ thống Event Delegation, hàm gọi Gemini API thống nhất (`AIza...` / `AQ.` / xoay vòng key 429), bộ nhớ đệm AI (`arena_ai_cache_v1` / các khóa cache hiện có), cấu hình bền vững (`imat_persistent_config_v1` / `imat_arena_persistent_config_v1` / `arena_persistent_config_v1`), đồng bộ Google Apps Script `IMAT_AppSync`, bộ định dạng câu hỏi `formatImatQuestionText`, `cleanOptionLabelText`, KaTeX, Anki `.tsv` 3 cột SynapsePro và chế độ Cloze blur.
- Tuyệt đối không gọi `localStorage.clear()`, `window.alert()`, `window.confirm()`, `window.open()`.
