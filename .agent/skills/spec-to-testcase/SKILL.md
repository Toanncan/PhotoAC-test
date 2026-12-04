---
name: spec-to-testcase
description: Đọc tài liệu đặc tả chức năng (Functional Spec) từ thư mục docs/specs/, áp dụng các kỹ thuật thiết kế kiểm thử (EP, BVA, Decision Table, State Transition, Role Matrix) và xuất file Test Case chi tiết định dạng bảng 12 cột chuẩn Markdown tại docs/testcases/ phục vụ Manual QA, chạy test thực tế và QA Automation. Sử dụng khi người dùng yêu cầu viết test case, tạo kịch bản kiểm thử hoặc sinh bộ test từ file spec.
---

# MỤC TIÊU
Chuyển đổi tài liệu đặc tả chức năng (`docs/specs/*.md`) thành bộ Test Case đầy đủ theo đúng cấu trúc bảng 12 cột chuẩn của đội QA, có tính truy vết (Traceability) với Acceptance Criteria, bám sát văn bản UI gốc, không tự bịa hành vi chưa xác minh và sẵn sàng copy-paste sang Google Sheets/Excel hoặc chuyển đổi sang Automation Script.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc & Phân tích Spec đầu vào
- Đọc toàn bộ file Spec được chỉ định (mặc định tìm trong `<site>/docs/specs/` — VD: `photo-ac/docs/specs/`, `illust-ac/docs/specs/` — hoặc `docs/specs/`). Tách riêng theo từng Site vì UI/nghiệp vụ 2 site khác nhau.
- Kiểm tra file Test Case đích trong `<site>/docs/testcases/` (hoặc `docs/testcases/`): nếu đã tồn tại (do đã sinh cho một Role khác trước đó trong cùng Site), **bắt buộc đọc file hiện có** để đánh tiếp số thứ tự trong mã `TC-[MODULE]-[ROLE]-[001]` và bổ sung phần còn thiếu (cập nhật lại bảng tổng hợp, ma trận AC và danh sách Clarification), tuyệt đối không ghi đè làm mất test case cũ. Nếu cùng tính năng có nhiều Role (`Guest`, `Free User`, `Premium`), giữ đồng bộ cấu trúc bước và dữ liệu test cho các luồng chung.
- Trích xuất toàn bộ các mục được đánh dấu `[Assumption / Cần xác nhận với PO/Dev]` trong Spec để đưa vào mục **Danh sách điểm cần làm rõ (`[CL-xx]`)** và ghi chú vào cột `Note` của các Test Case bị ảnh hưởng.

## 2. Ánh xạ kỹ thuật thiết kế kiểm thử (Test Design Mapping)
Phân rã đầy đủ các kịch bản theo thứ tự từ luồng chính đến biên/ngoại lệ:
- **Từ Mục 1 (Overview & Role Matrix):**
  - Kiểm thử phân quyền theo từng User Role (`Guest`, `Free User`, `Premium User`, `Creator`, `Admin`...).
  - Kiểm thử truy cập trực tiếp qua URL Route và thao tác thay đổi Query Parameters (`?k=...`, `?srt=...`, giá trị rỗng, ký tự đặc biệt, giá trị không tồn tại).
- **Từ Mục 2 (User Flow & UI States):**
  - *Happy Path:* Luồng thao tác chuẩn từ đầu đến cuối (E2E). Với các flow tạo/sửa/xóa/thanh toán, ghi rõ cảnh báo chỉ chạy trên môi trường `Test/Staging` ở `Precondition` và ghi chú `Cleanup` (cách dọn dữ liệu test sau khi chạy) ở cột `Note`.
  - *UI States:* Trạng thái khởi tạo (`Initial`), đã chọn file/dữ liệu (`Selected`), không có dữ liệu (`Empty state`), đang tải (`Loading`), lỗi hệ thống (`Error state`), modal xác nhận (`Confirmation` — bao gồm cả kiểm tra **bảo toàn dữ liệu khi Cancel/Close**), hoàn tất (`Success state` — Toast, Redirect, Modal, Reset form).
  - *Feature Gate / System Notice:* Kiểm tra popup/modal/overlay chặn quyền hoặc yêu cầu đăng nhập/nâng cấp gói.
- **Từ Mục 3 (UI & Field Specifications):**
  - Áp dụng **Phân vùng tương đương (EP)** và **Phân tích giá trị biên (BVA)** dựa trên các ràng buộc (`required`, `minlength`, `maxlength`, số lượng item min/max, `min`, `max`, `pattern`, `accept` định dạng/dung lượng file).
  - Kiểm tra giá trị mặc định và sự đầy đủ của danh sách Options (gom kiểm tra hiển thị đủ danh sách options trong **1 Test Case**; chỉ tách TC riêng cho option có business rule đặc biệt để tránh phình số lượng TC).
  - Kiểm tra các trường/nút động: thêm/xóa dòng (`Add/Remove row`), xóa lẻ item/tag chip, bỏ chọn/đổi file, hiển thị có điều kiện (`Conditional field`), đếm ký tự/bộ đếm realtime.
  - Kiểm thử dữ liệu đặc thù (với hệ thống tiếng Nhật/đa ngôn ngữ): chuỗi Kanji/Katakana/Hiragana, khoảng trắng full-width (`\u3000`) vs half-width, dữ liệu chỉ toàn khoảng trắng, giá trị trùng lặp (duplicate tag/item), thao tác bộ gõ **IME (`Enter` xác nhận chữ Kanji/Hiragana)** cho các input bắt sự kiện `Enter`, số full-width, ký tự emoji/HTML tag (`<script>`).
- **Từ Mục 4 (Business Rules):**
  - **Thứ tự ưu tiên Validation & Tổ hợp (Decision Table):** Kiểm tra thiếu từng trường bắt buộc độc lập, thiếu nhiều trường cùng lúc, hoặc trường hợp có thứ tự validate trước-sau (vd: validate metadata trước rồi mới validate file upload).
  - Điều kiện ẩn/hiện (`Conditional visibility`), bật/tắt (`Enable/Disable`), loại trừ lẫn nhau (`Mutual exclusion`), nút Reset/Clear.
  - Logic sắp xếp (`Sort`), lọc (`Filter`), phân trang (`Pagination`), bộ đếm ngược (`Countdown`), tải/xuất file (`Download/Export`), và điều hướng (`target="_blank"` mở tab mới vs cùng tab).
- **Từ Mục 5 (Technical & Network Notes):**
  - **Chỉ dùng làm tham khảo bổ trợ, KHÔNG sinh Test Case riêng** cho Network/DevTools/API 4xx-5xx (trừ khi người dùng yêu cầu riêng).
  - Tận dụng các lưu ý về tương tác đặc biệt (widget Select2/Tag Editor, modal nhiều bước, phím tắt/IME, iframe...) để mô tả chính xác thao tác người dùng ở cột `Step`.
- **Từ Mục 6 (Acceptance Criteria):**
  - Đảm bảo **100% các mã `AC-xx`** trong Spec đều được ánh xạ tới ít nhất một Test Case tương ứng.

## 3. Xuất file Test Case Markdown
- **Đường dẫn lưu file:** `<site>/docs/testcases/<ten-file-spec-bo-duoi-spec>-testcases.md` (ví dụ: `illust-ac/docs/specs/illust-ac-creator-upload-spec.md` ➔ `illust-ac/docs/testcases/illust-ac-creator-upload-testcases.md`, hoặc `docs/testcases/...` nếu không chia site, hoặc theo đường dẫn người dùng chỉ định).
- Trong câu trả lời cho người dùng: gắn link trỏ tới file đã tạo, hiển thị bảng thống kê nhanh số lượng Test Case theo độ ưu tiên (`High`, `Medium`, `Low`) và liệt kê các điểm `[CL-xx]` cần hỏi lại PO/Dev.

---

# NGUYÊN TẮC VIẾT TEST CASE & ĐỊNH DẠNG BẢNG 12 CỘT

1. **Giữ nguyên văn bản UI gốc & Không tự bịa text chưa có trong Spec:**
   - Mọi tên nút, label, placeholder, option và thông báo lỗi có trong Spec phải giữ nguyên ký tự gốc (ví dụ tiếng Nhật) trong cột `Step` và `Expected`.
   - Nếu kịch bản thuộc mục `[Assumption]` hoặc Spec chưa ghi nhận câu thông báo lỗi cụ thể, **tuyệt đối không tự bịa text lỗi gốc**; chỉ mô tả hành vi mong đợi kèm nhãn `[Assumption - Cần đối chiếu text thực tế]` ở cột `Expected` và `Note`.
2. **Dữ liệu test cụ thể (Concrete Test Data):** Không viết chung chung *"Nhập dữ liệu hợp lệ/không hợp lệ"*; phải ghi rõ giá trị cụ thể vào cột `Test data` (VD: `タイトル: "桜のイラスト" (6 ký tự)` hoặc `File test.gif (không thuộc accept=image/jpeg)`). Nếu case không cần input dữ liệu, ghi `-`.
3. **Đơn mục tiêu (Atomic):** Mỗi Test Case kiểm tra một điều kiện/hành vi độc lập.
4. **Quy tắc điền từng cột trong bảng 12 cột:**
   - `Test Case ID`: Dùng chuẩn đồng nhất với QA Automation **`TC-[MODULE]-[ROLE]-[001]`** (VD: `TC-UPLOAD-CREATOR-001`, `TC-SEARCH-GUEST-001`) tăng dần liên tục `001`, `002`... theo từng Role.
   - `Title`: Tiêu đề ngắn gọn, bắt đầu bằng `[Role]` + hành vi kiểm thử (VD: `[Creator] Đăng tải tác phẩm mới thành công với file JPEG hợp lệ`).
   - `System`: Tên hệ thống/site lấy từ mục `Site` trong Spec (VD: `Photo-AC`, `Illust-AC`).
   - `Precondition`: Vai trò đăng nhập, URL khởi đầu, môi trường (nếu là action ghi dữ liệu thật cần ghi `Môi trường Test/Staging`), dữ liệu/trạng thái cần có trước khi test (ngăn cách bằng `<br>`).
   - `Test data`: Giá trị đầu vào cụ thể cho từng trường (ngăn cách bằng `<br>` nếu có nhiều trường).
   - `Step`: Các bước thực hiện đánh số `1.`, `2.`, `3.` ngăn cách bằng `<br>`.
   - `Expected`: Kết quả mong đợi tương ứng từng bước hoặc kết quả cuối cùng, ngăn cách bằng `<br>`.
   - `Priority`: Chỉ dùng 3 mức chuẩn: `High` (Happy Path, validation cốt lõi, phân quyền/chặn nghiệp vụ), `Medium` (Boundary BVA, Filter/Sort/Pagination, Edge case, Dynamic UI), `Low` (UI state phụ, tooltip, điều hướng phụ).
   - `Execution date`: Để trống (` `) để QA điền khi thực thi.
   - `Status`: Để trống (` `) để QA điền `Pass` / `Fail` / `Blocked`.
   - `Tester`: Để trống (` `) để QA điền tên người thực hiện.
   - `Note`: Bắt buộc ghi đủ 2 thông tin (ngăn cách bằng `<br>`):
     1. Tham chiếu Spec: `Spec Ref: <Mục / AC-xx>` (kèm `[CL-xx]` và `Cleanup: ...` nếu có).
     2. Cờ phân loại cho Automation:
        - `Auto: Yes` — Kịch bản rõ ràng, ổn định, sẵn sàng chuyển sang Playwright.
        - `Auto: Manual-Only (<lý do>)` — Case kiểm tra visual/layout, kéo-thả OS dialog hoặc không phù hợp tự động hóa.
        - `Auto: Blocked ([CL-xx])` — Phụ thuộc `[Assumption]`, chưa có expected gốc nên chưa được gen code Automation.
5. **Xuất 1 bảng duy nhất & An toàn Markdown:**
   - Toàn bộ Test Case nằm trong **một bảng 12 cột liền mạch** để copy-paste trực tiếp sang Google Sheets / Excel.
   - Tuyệt đối không dùng ký tự xuống dòng thật (`\n`) bên trong cell của bảng Markdown, luôn dùng `<br>`.
   - Luôn escape ký tự `\|` nếu nội dung cell có chứa dấu `|` để tránh vỡ cột.

---

# CẤU TRÚC FILE TEST CASE ĐẦU RA (MARKDOWN)

```markdown
# Bộ Test Case: <Tên chức năng / Màn hình>

## 1. Thông tin tổng quan & Độ phủ (Test Coverage Summary)
- **Tài liệu Spec tham chiếu:** `[<ten-file-spec>.md](../specs/<ten-file-spec>.md)`
- **System / Site:** `<Tên hệ thống>`
- **URL chức năng:** `<URL tham chiếu từ Spec>`
- **User Role áp dụng:** `<VD: Guest, Free User, Premium User, Creator>`
- **Thống kê số lượng Test Case:**
  | Priority | Số lượng | Phạm vi chính |
  |---|---|---|
  | **High** | ... | Happy Path, luồng nghiệp vụ chính, validation bắt buộc, phân quyền |
  | **Medium** | ... | Boundary (BVA), Filter/Sort/Pagination, Edge Case, Dynamic UI |
  | **Low** | ... | UI State phụ, Tooltip, điều hướng phụ |
  | **Tổng cộng** | **...** | |

## 2. Ma trận truy vết Acceptance Criteria (AC Traceability)
| Mã AC (từ Spec) | Mô tả ngắn gọn | Mã Test Case phủ (Test Case ID) |
|---|---|---|
| AC-01 | ... | TC-<MODULE>-CREATOR-001, TC-<MODULE>-CREATOR-002 |

## 3. Danh sách điểm cần làm rõ (Clarification / Assumption List)
*(Trích xuất từ các mục `[Assumption]` trong Spec — cần xác nhận với PO/Dev trước khi chốt kết quả Pass/Fail)*
- **[CL-01]** `<Nội dung Assumption>` -> Ảnh hưởng tới: `TC-<MODULE>-CREATOR-xxx`

---

## 4. Danh sách Test Cases

| Test Case ID | Title | System | Precondition | Test data | Step | Expected | Priority | Execution date | Status | Tester | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-<MODULE>-CREATOR-001 | [Creator] ... | <System> | 1. Đăng nhập tài khoản Creator trên môi trường Test/Staging<br>2. Mở trang `<URL>` | - | 1. ...<br>2. ... | 1. ...<br>2. ... | High | | | | Spec Ref: Mục 2, AC-01<br>Auto: Yes |
| TC-<MODULE>-CREATOR-002 | [Creator] ... | <System> | 1. Đang ở màn hình `<URL>` | Input `<Tên trường>`: `<Giá trị test>` | 1. Nhập dữ liệu vào `<Tên trường>`<br>2. Bấm nút `<Tên nút gốc>` | 1. Hiển thị thông báo lỗi `<Text lỗi gốc>`<br>2. Form không được submit | High | | | | Spec Ref: Mục 3, AC-02<br>Auto: Yes |
```
