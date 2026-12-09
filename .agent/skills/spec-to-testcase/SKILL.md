---
name: spec-to-testcase
description: Đọc tài liệu đặc tả chức năng (Functional Spec tại docs/specs/) hoặc Requirements/Jira, áp dụng kỹ thuật thiết kế kiểm thử (EP, BVA, Decision Table, State Transition, Role Matrix, Cross-Role Parity) theo chế độ Quick (mặc định) hoặc Interactive RBT (Q&A + Risk) và xuất file Test Case bảng 9 cột chuẩn Markdown tại docs/testcases/.
---

# MỤC TIÊU
Chuyển đổi tài liệu đặc tả chức năng (`<site>/docs/specs/*.md`) hoặc tài liệu Requirements (kể cả kết quả từ `/requirements_analyzer`) thành bộ Test Case tinh gọn, đầy đủ, không dư thừa theo đúng cấu trúc **bảng 9 cột** chuẩn của dự án, đảm bảo truy vết 100% với Acceptance Criteria, đồng bộ đa vai trò (Cross-Role Parity), không tự bịa hành vi chưa xác minh và sẵn sàng chuyển đổi trực tiếp sang Playwright Automation (`/testcase-to-automation`).

---

# CHỌN CHẾ ĐỘ THỰC THI (TỰ ĐỘNG ĐIỀU PHỐI)

| Chế độ | Khi nào áp dụng | Cách chạy |
|---|---|---|
| **Chế độ 1: Quick (Mặc định)** | Đã có Functional Spec (`docs/specs/*-spec.md`) hoặc Requirements rõ ràng | Chạy **1 lượt duy nhất**, không dừng giữa chừng, xuất thẳng file Test Case chuẩn 9 cột theo Mục 1–3 bên dưới |
| **Chế độ 2: Interactive RBT** | Yêu cầu thô/mơ hồ nhiều điểm chưa chốt, phạm vi lớn (> 3 modules), logic chồng chéo, hoặc user yêu cầu *"chạy kỹ / chế độ RBT"* | Chạy tuần tự có **2 Checkpoint dừng chờ user**: **(1)** Q&A làm rõ điểm mơ hồ (`Q1`, `Q2`...; điểm chưa chốt đưa vào `[CL-xx]`) ➔ **(2)** Phân rã Module, đánh giá Risk (`Cao` / `Trung bình` / `Thấp`) & review danh sách High-Level Scenarios ánh xạ `REQ-xx`/`AC-xx` ➔ sau khi user duyệt mới sinh Test Case chi tiết bảng 9 cột (ghi thêm `Risk: High/Medium/Low` vào cột `Note` hoặc bảng tổng hợp mà **không đổi schema 9 cột**) |

> Nếu đang ở chế độ Quick nhưng phát hiện yêu cầu quá mơ hồ hoặc thiếu thông tin cốt lõi, chủ động đề xuất chuyển sang **Chế độ Interactive RBT** trước khi sinh test case.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc, Chuẩn hóa & Đồng bộ Đa vai trò (Input & Cross-Role Parity)
- Đọc toàn bộ file Spec được chỉ định (mặc định tìm trong `<site>/docs/specs/` — VD: `illust-ac/docs/specs/`, `photo-ac/docs/specs/`). Tách riêng theo từng Site vì UI/nghiệp vụ 2 site khác nhau.
- **Đường dẫn chuẩn duy nhất (Không tạo thư mục `e2e/`):**
  - Screen Test Case: `<site>/docs/testcases/<ten-file-spec-bo-duoi-spec>-testcases.md` (VD: `illust-ac/docs/testcases/illust-ac-creator-upload-testcases.md`).
  - Flow Test Case (chỉ khi có Flow Spec Mức 2 ≥ 3 màn hình): `<site>/docs/testcases/<ten-luong>-e2e-testcases.md` ngay trong `docs/testcases/`.
  - Nếu file đích đã tồn tại, **bắt buộc đọc file hiện có trước** để đánh tiếp số thứ tự `TC-[MODULE]-[ROLE]-[001]` và cập nhật bảng tổng hợp/ma trận AC/danh sách Clarification, tuyệt đối không ghi đè làm mất test case cũ.
- **Xử lý kịch bản liên kết nhiều màn hình (Cross-Screen E2E — Screen-First):**
  - *Mức 1 (2 màn hình liên kết trong cùng module):* Đọc thêm Screen Spec liên quan để bổ sung trực tiếp 3–5 Test Case **Cross-Screen / Data Continuity** (tạo/sửa ở màn hình A ➔ xác minh dữ liệu/trạng thái tại màn hình B ➔ dọn dẹp) ngay vào bộ Test Case hiện có, không sinh thêm file mới.
  - *Mức 2 (≥ 3 màn hình / nhiều module):* Đọc `*-e2e-spec.md` (hoặc các Screen Spec thành phần) để sinh bộ Test Case E2E (`TC-E2E-[ROLE]-001...`) chỉ tập trung vào tính toàn vẹn dữ liệu, chuyển tiếp trạng thái và phân quyền xuyên luồng — tuyệt đối không lặp lại các case validation đơn màn hình.
- **Giao thức Đồng bộ hóa Đa vai trò (Cross-Role Parity — Master Role + Delta):**
  Khi tính năng phục vụ nhiều Role (VD: `Guest`, `Free User`, `Premium User`):
  1. **Phân định 2 nhóm kịch bản rõ ràng:**
     - *Nhóm Luồng Chức năng Chung (Common Flows):* Các luồng UI dùng chung giữa các Role (nhập từ khóa, bộ lọc toolbar, phân trang mặc định...).
     - *Nhóm Luồng Phân hóa (Divergent Flows):* Các điểm khác biệt theo phân quyền dựa trên bảng `Behavior Matrix theo Role` trong Spec (VD: chặn Sort Popular, Limit Modal, Quickview vs Detail, hiển thị 210 ảnh/trang...).
  2. **Cố định Bộ dữ liệu chung (Shared Test Data Baseline):** Các luồng chung phải sử dụng thống nhất 1 bộ từ khóa/dữ liệu chuẩn giữa các Role (VD: `学生`, `猫`, `flower`, `sky`, `ビジネス`, `オフィス`), tránh tình trạng Role này dùng tiếng Anh, Role kia dùng tiếng Nhật.
  3. **Kế thừa đồng bộ khi sinh cho Role tiếp theo:** Nếu đã có bộ Test Case của 1 Role trước đó (Master Role), **bắt buộc đọc bộ Test Case của Role gốc trước**. Với toàn bộ các case thuộc *Nhóm Common Flows*, giữ nguyên **100%** `Test data`, cấu trúc/thứ tự `Step` và điều kiện kiểm chứng cốt lõi ở `Expected` (chỉ đổi `Test Case ID`, `[Role]` ở `Title`, và `Precondition` đăng nhập Role mới). Không chèn tên Role vào mô tả bước chung.
- Trích xuất toàn bộ các mục được đánh dấu `[Assumption / Cần xác nhận với PO/Dev]` trong Spec (hoặc mã `AMB-XX` từ `/requirements_analyzer`) để đưa vào mục **Danh sách điểm cần làm rõ (`[CL-xx]`)** và ghi chú vào cột `Note` của các Test Case bị ảnh hưởng.

## 2. Ánh xạ kỹ thuật thiết kế kiểm thử (Tinh gọn, Đủ phủ, Không sinh rác)
Phân rã đầy đủ các kịch bản theo thứ tự từ luồng chính đến biên/ngoại lệ:
- **Từ Mục 1 (Overview, URL Route & Role Matrix):**
  - *Direct URL Access & Phân quyền:* Kiểm tra truy cập trực tiếp URL bởi đúng Role được phép và Role không có quyền (VD: Guest hoặc Downloader truy cập `/creator/upload.php`, `/user/receipts`).
  - *Query Parameters:* Kiểm tra truy cập qua URL Route / Query Params (giá trị hợp lệ, rỗng, không tồn tại) đối với các màn hình Search/Filter/Pagination.
- **Từ Mục 2 (User Flow & UI States):**
  - *Happy Path:* Luồng thao tác chuẩn từ đầu đến cuối (E2E). Với các flow tạo/sửa/xóa/thanh toán, ghi rõ `Môi trường Test/Staging` ở `Precondition` và ghi chú `Cleanup` (cách dọn dữ liệu test sau khi chạy) ở cột `Note`.
  - *Gom nhóm UI tĩnh (Chống phân mảnh):* **Gom toàn bộ kiểm tra Initial State + hiển thị đầy đủ danh sách Options tĩnh vào 1 Test Case duy nhất** cho màn hình (chỉ tách TC riêng cho option có business rule đặc biệt hoặc hiển thị động).
  - *UI States & Confirmation:* Đã chọn file/dữ liệu (`Selected`), không có dữ liệu (`Empty state`), đang tải (`Loading`), lỗi hệ thống (`Error state`), modal xác nhận (`Confirmation` — bao gồm kiểm tra **bảo toàn dữ liệu khi Cancel/Close**), hoàn tất (`Success state` — Toast, Redirect, Reset form), và `Feature Gate / System Notice`.
- **Từ Mục 3 (UI & Field Specifications):**
  - Áp dụng **Phân vùng tương đương (EP)** và **Phân tích giá trị biên (BVA)** dựa trên các ràng buộc thực tế (`required`, `minlength`, `maxlength`, số lượng item min/max, `min`, `max`, `pattern`, `accept` định dạng/dung lượng file).
  - Kiểm tra các trường/nút động: thêm/xóa dòng (`Add/Remove row`), xóa lẻ item/tag chip, bỏ chọn/đổi file, hiển thị có điều kiện (`Conditional field`), bộ đếm ký tự realtime.
  - **Dữ liệu đặc thù tiếng Nhật / đa ngôn ngữ (Áp dụng có chọn lọc theo đúng tính chất trường — KHÔNG nhồi máy móc vào mọi trường):**
    - *Bộ gõ IME (`Enter` xác nhận Kanji/Hiragana):* Chỉ tạo TC cho các ô nhập bắt sự kiện `Enter` (như Tag Editor, Search box).
    - *Khoảng trắng full-width (`\u3000`) / chuỗi toàn khoảng trắng:* Chỉ áp dụng cho ô Search hoặc các trường text bắt buộc/tạo tag.
    - *Giá trị trùng lặp (Duplicate):* Chỉ áp dụng cho trường danh sách không cho phép trùng (như Tag).
    - *Emoji / HTML tag (`<script>`) / Số full-width:* Chỉ gom **1 TC đại diện** cho các form lưu trữ dữ liệu vào DB và render lại lên UI (hoặc trường nhập số); không tách riêng từng field.
- **Từ Mục 4 (Business Rules) & Negative / Resilience chọn lọc:**
  - *Thứ tự ưu tiên Validation & Tổ hợp (Decision Table):* Kiểm tra bỏ trống toàn bộ, thiếu từng trường bắt buộc độc lập, và thứ tự validate trước–sau (VD: validate metadata trước rồi mới validate file upload).
  - *Điều kiện ẩn/hiện, bật/tắt, loại trừ lẫn nhau (`Mutual exclusion`), nút Reset/Clear.*
  - *Logic Sort, Filter, Pagination, Countdown, Download/Export, Navigation (`target="_blank"` vs cùng tab).*
  - *Negative / Resilience (High ROI cho form tạo/sửa/thanh toán):*
    - **Double-submit:** Click đúp nút Submit khi đang xử lý không gửi trùng request / không tạo 2 bản ghi.
    - **Reload / Back sau Submit:** Bấm F5 hoặc Browser Back sau khi submit thành công không tự gửi lại `POST` gây tạo trùng dữ liệu.
- **Từ Mục 5 (Technical & Network Notes):**
  - **Chỉ dùng làm tham khảo bổ trợ, KHÔNG sinh Test Case riêng** cho Network/DevTools/API 4xx-5xx hay rớt mạng (trừ khi người dùng yêu cầu riêng).
  - Tận dụng lưu ý về widget (Select2/Tag Editor, modal nhiều bước, iframe...) để mô tả chính xác thao tác ở cột `Step`.
- **Từ Mục 6 (Acceptance Criteria):**
  - Đảm bảo **100% các mã `AC-xx`** trong Spec đều được ánh xạ tới ít nhất một Test Case tương ứng.

## 3. Xuất file Test Case Markdown
- Trong câu trả lời cho người dùng: gắn link trỏ tới file đã tạo, hiển thị bảng thống kê nhanh số lượng Test Case theo độ ưu tiên (`High`, `Medium`, `Low`) và trạng thái Automation (`Auto: Yes`, `Manual-Only`, `Blocked`), liệt kê các điểm `[CL-xx]` cần hỏi lại PO/Dev và xuất **`🧹 Cleanup Summary`**.
- Kiểm tra chéo đảm bảo số liệu trong bảng tổng hợp khớp **100%** với tổng số dòng trong bảng Test Case.

### Mối Quan Hệ Với Skills Khác
- Phân tích Jira ticket / `.doc` / Mockup trước đó ➔ `/requirements_analyzer`
- Khảo sát URL thực tế để tạo Functional Spec trước đó ➔ `/url-to-spec`
- Chuyển các case `Auto: Yes` sang Playwright TypeScript ➔ `/testcase-to-automation`

---

# NGUYÊN TẮC VIẾT TEST CASE & ĐỊNH DẠNG BẢNG 9 CỘT

1. **Giữ nguyên văn bản UI gốc & Không tự bịa text chưa có trong Spec:**
   - Mọi tên nút, label, placeholder, option và thông báo lỗi có trong Spec phải giữ nguyên ký tự gốc (ví dụ tiếng Nhật) trong cột `Step` và `Expected`.
   - Nếu kịch bản thuộc mục `[Assumption]` hoặc Spec chưa ghi nhận câu thông báo lỗi cụ thể, **tuyệt đối không tự bịa text lỗi gốc**; chỉ mô tả hành vi mong đợi kèm nhãn `[Assumption - Cần đối chiếu text thực tế]` ở cột `Expected` và `Note`.
2. **Dữ liệu test cụ thể (Concrete Test Data):** Không viết chung chung *"Nhập dữ liệu hợp lệ/không hợp lệ"*; phải ghi rõ giá trị cụ thể vào cột `Test data` (VD: `タイトル: "桜のイラスト" (6 ký tự)` hoặc `File test.gif (không thuộc accept=image/jpeg)`). Nếu case không cần input dữ liệu, ghi `-`.
3. **Đơn mục tiêu (Atomic):** Mỗi Test Case kiểm tra một điều kiện/hành vi độc lập (trừ TC kiểm tra UI Initial State + options tĩnh được phép gom chung).
4. **Quy tắc điền từng cột trong bảng 9 cột:**
   - `Test Case ID`: Dùng chuẩn đồng nhất với QA Automation **`TC-[MODULE]-[ROLE]-[001]`** (VD: `TC-UPLOAD-CREATOR-001`, `TC-SEARCH-GUEST-001`) tăng dần liên tục `001`, `002`... theo từng Role.
   - `Title`: Tiêu đề ngắn gọn, bắt đầu bằng `[Role]` + hành vi kiểm thử (VD: `[Creator] Đăng tải tác phẩm mới thành công với file JPEG hợp lệ`).
   - `System`: Tên hệ thống/site lấy từ mục `Site` trong Spec (VD: `Illust-AC`, `Photo-AC`).
   - `Precondition`: Vai trò đăng nhập, URL khởi đầu, môi trường (nếu là action ghi dữ liệu thật cần ghi `Môi trường Test/Staging`), dữ liệu/trạng thái cần có trước khi test (ngăn cách bằng `<br>`).
   - `Test data`: Giá trị đầu vào cụ thể cho từng trường (ngăn cách bằng `<br>` nếu có nhiều trường).
   - `Step`: Các bước thực hiện đánh số `1.`, `2.`, `3.` ngăn cách bằng `<br>`.
   - `Expected`: Kết quả mong đợi tương ứng từng bước hoặc kết quả cuối cùng, ngăn cách bằng `<br>`.
   - `Priority`: Chỉ dùng 3 mức chuẩn: `High` (Happy Path, validation cốt lõi, phân quyền/chặn nghiệp vụ), `Medium` (Boundary BVA, Filter/Sort/Pagination, Edge case, Dynamic UI, Resilience), `Low` (UI Initial State, tooltip, điều hướng phụ).
   - `Note`: Bắt buộc ghi đủ 2 thông tin (ngăn cách bằng `<br>`):
     1. Tham chiếu Spec: `Spec Ref: <Mục / AC-xx>` (kèm `[CL-xx]` và `Cleanup: ...` nếu có).
     2. Cờ phân loại cho Automation:
        - `Auto: Yes` — Kịch bản rõ ràng, ổn định, sẵn sàng chuyển sang Playwright.
        - `Auto: Manual-Only (<lý do>)` — Case kiểm tra visual/layout, kéo-thả OS dialog, IME OS, hoặc thao tác thủ công không phù hợp tự động hóa.
        - `Auto: Blocked ([CL-xx])` — Phụ thuộc `[Assumption]`, chưa có expected gốc nên chưa được gen code Automation.
5. **Xuất 1 bảng duy nhất & An toàn Markdown:**
   - Toàn bộ Test Case nằm trong **một bảng 9 cột liền mạch**, không chèn các cột thực thi rỗng (`Execution date`, `Status`, `Tester`).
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
  | **Medium** | ... | Boundary (BVA), Filter/Sort/Pagination, Edge Case, Dynamic UI, Resilience |
  | **Low** | ... | UI Initial State, Tooltip, điều hướng phụ |
  | **Tổng cộng** | **...** | *(Sẵn sàng Automation: ... `Auto: Yes` \| `Manual-Only`: ... \| `Blocked`: ...)* |

## 2. Ma trận truy vết Acceptance Criteria (AC Traceability)
| Mã AC (từ Spec) | Mô tả ngắn gọn | Mã Test Case phủ (Test Case ID) |
|---|---|---|
| AC-01 | ... | TC-<MODULE>-CREATOR-001, TC-<MODULE>-CREATOR-002 |

## 3. Danh sách điểm cần làm rõ (Clarification / Assumption List)
*(Trích xuất từ các mục `[Assumption]` trong Spec — cần xác nhận với PO/Dev trước khi chốt kết quả Pass/Fail hoặc mở khóa Automation)*
- **[CL-01]** `<Nội dung Assumption>` -> Ảnh hưởng tới: `TC-<MODULE>-CREATOR-xxx`

---

## 4. Danh sách Test Cases

| Test Case ID | Title | System | Precondition | Test data | Step | Expected | Priority | Note |
|---|---|---|---|---|---|---|---|---|
| TC-<MODULE>-CREATOR-001 | [Creator] ... | <System> | 1. Đăng nhập tài khoản Creator trên môi trường Test/Staging<br>2. Mở trang `<URL>` | - | 1. ...<br>2. ... | 1. ...<br>2. ... | High | Spec Ref: Mục 2, AC-01<br>Auto: Yes |
| TC-<MODULE>-CREATOR-002 | [Creator] ... | <System> | 1. Đang ở màn hình `<URL>` | Input `<Tên trường>`: `<Giá trị test>` | 1. Nhập dữ liệu vào `<Tên trường>`<br>2. Bấm nút `<Tên nút gốc>` | 1. Hiển thị thông báo lỗi `<Text lỗi gốc>`<br>2. Form không được submit | High | Spec Ref: Mục 3, AC-02<br>Auto: Yes |
```
