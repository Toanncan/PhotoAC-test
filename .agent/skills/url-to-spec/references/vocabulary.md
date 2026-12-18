# Từ Vựng Chuẩn & Quy Tắc Đặc Tả (`v2.4` Tester-First Lean — Reference)

> Tài liệu tham chiếu chuẩn cho `/url-to-spec` (`v2.4`, tương thích ngược hoàn toàn với `v2.1` / `v2.2` / `v2.3`). Chỉ đọc khi tra cứu quy tắc phân loại, Dual Size Budget, Enum, phân tầng Business Spec vs Technical Companion hoặc vòng đời trạng thái; **không** sao chép hướng dẫn này vào file Spec đầu ra.

---

## 1. Phân Tầng Rủi Ro Màn Hình (Screen Tiers) & Dual Size Budget (`v2.4`)

| Tier | Tiêu chí chọn màn hình | Mức độ Spec áp dụng (`v2.4`) |
|---|---|---|
| **Tier 1 (Core)** | Liên quan doanh thu/thanh toán, lưu lượng cao, phức tạp (nhiều modal/tab/trạng thái), hay phát sinh bug Production hoặc hay sửa code | Business Spec `v2.4` gọn (`§0`–`§8` + Optional `§C`/`§D`/`§F` nếu cần) + **bắt buộc tạo Technical & DOM Companion** `_dom/<slug>-dom.md` (đủ 4 mục: `SCOPE`, DOM Hooks atomic, `API & Mutation Repeatability`, `Testability / DOM Hygiene / Dev Bug Notes`). Ghi `Tier 1 (Core)` ở `§0`. |
| **Tier 2 (Phụ trợ)** | Màn hình cài đặt, quản lý phụ, form đơn giản, ít thay đổi | Mức 0 — Business Spec `v2.4` gọn; chỉ tạo `_dom/<slug>-dom.md` khi có kế hoạch Automation hoặc cần ghi API/Dev notes (nếu không ➔ `DOM Companion: -`). Ghi `Tier 2 (Phụ trợ)` ở `§0`. |
| **Tier 3 (Tĩnh)** | FAQ, điều khoản, trang thông báo đơn giản | **Không xuất Spec** — dừng lại đề xuất Smoke checklist / kiểm tra HTTP 200. |

### 1.1 Ranh Giới Route, Dual Size Budget & Mô Hình `Hub + Feature Slice`

- **Dual Size Budget mục tiêu cho mỗi file Business Spec (`v2.4` — đã tính hệ số UTF-8 Việt–Nhật ~1.28 bytes/ký tự):**
  - **Số dòng:** **`≤ 280` dòng**
  - **Dung lượng:** **`≤ 38 KB`** *(tương đương ~29K ký tự song ngữ Việt–Nhật — ngăn tình trạng ép nén cắt bỏ chi tiết nghiệp vụ mà vẫn giữ gọn đọc trong 3–5 phút)*
  - **Số nhóm control tương tác (`§4.1`):** **`≤ 28` nhóm `FLD`**
- *(Ngưỡng `v2.3` cũ `≤ 350 dòng` / `≤ 35 FLD` vẫn được linter giữ tương thích ngược cho các file ghi `Template version: v2.3`.)*

| Trường hợp màn hình | Quy cách tổ chức Spec (`v2.4`) |
|---|---|
| 1 URL cố định trong Dual Size Budget (`≤ 280 dòng`, `≤ 38 KB`, `≤ 28 nhóm FLD`) — **Mặc định cho hầu hết màn hình (kể cả có 1–2 modal)** | **Đúng 1 Business Spec** (`<site>-<module>-<slug>-spec.md`) + **1 Technical & DOM Companion** (`_dom/<site>-<module>-<slug>-dom.md` nếu Tier 1 / Automation) |
| 1 URL dạng Mega-SPA cực lớn vượt Dual Size Budget (HOẶC có modal/drawer/tab độc lập `≥ 10 nhóm FLD`) | **Screen Hub** (`<slug>-spec.md`, có `§1.4`) + **Feature Slice(s)** (`<slug>--<slice>-spec.md`, `Loại Spec: Feature Slice (Sub-Screen)`). Khớp 1-1 với **Page Object + Component Object** trong Playwright |
| Nhiều URL route riêng biệt trong 1 luồng (`campaign.php` ➔ `confirm.php` ➔ `complete.php`) | **Tách mỗi URL thành 1 Screen Spec riêng** + tổng hợp bằng **Flow Spec** (`FLOW-{SITE}-{FLOWNAME}`, file `<site>-<flowname>-e2e-spec.md`) |

---

## 2. Phân Định Core vs Optional (`v2.4` Tester-First Lean) & Quy Tắc Mục Rỗng

> **Điểm cải tiến trọng tâm của `v2.4` (so với `v2.3`):**
> - **Tách sạch 100% tầng kỹ thuật sang `_dom/<slug>-dom.md`:** Chuyển **`§A` (API/Network + `Mutation Repeatability`)**, **`Automation Testability & Blockers`** (`httpCredentials`, `mode: 'serial'`, third-party noise), **phần `*(Kỹ thuật cho Dev: ...)*`** của `§8`, và **lỗi DOM Hygiene ẩn** (`duplicate id`, typo markup) sang `_dom/<slug>-dom.md` (Mục 3 & 4).
> - **Functional Control Grouping + Ngôn ngữ tự nhiên:** Thay `1 Atomic Control = 1 FLD` (gây vỡ vụn nút `×`, kính lúp, 7 cột đọc) bằng nhóm control theo chức năng ở Spec nghiệp vụ (giữ locator atomic ở `_dom/`); **bỏ cú pháp Hybrid DSL kiểu code** (`trim:Y; on:submit; recover:input`), viết tiếng Việt tự nhiên súc tích cho Manual Tester.
> - **Cắt bỏ triệt để nội dung lặp & run-log lỗi thời:** Bỏ `Survey Context` & nhật ký tạo/đổi dữ liệu khảo sát khỏi Spec (đẩy sang PR Summary); bỏ `§3.1`, `§4.3` mặc định (gộp gọn vào `§3`/`§4.1`); bỏ `§C` khi Decision Table `§5` đã phủ đủ; rút gọn `§6` còn 5 cột & `§8` còn 6 cột.

| Mục trong Business Spec (`v2.4`) | Phân loại | Điều kiện hiển thị / Bỏ mục |
|---|---|---|
| `§0`, `§1`, `§2`, `§3`, `§4.1`, `§5`, `§6`, `§7`, `§8` *(Flow Spec: `§0`–`§5`)* | **Core (Bắt buộc)** | Luôn có. Trong `§2`, chỉ giữ tối đa 3 dòng cho Tester (`Tài khoản`, `Dữ liệu cần chuẩn bị`, `Lưu ý an toàn dữ liệu`). Với `§5`, `§6`, `§8` rỗng sau khi rà soát ➔ ghi 1 dòng khớp đủ số cột bảng *(tuyệt đối không ghi `N/A`)*: `§5` (3 cột): `- \| Không có (đã rà soát) \| -`; `§6` (5 cột): `- \| - \| Không có (đã rà soát) \| - \| -`; `§8` (6 cột): `- \| - \| Không có (đã rà soát) \| - \| - \| -`. |
| `§1.1 Truy cập & Phân quyền` | **Bắt buộc có điều kiện** | Giữ ở Screen Spec / Hub khi có ≥ 2 Role hoặc chặn Direct URL. Feature Slice không lặp `§1.1` của Hub trừ khi có phân quyền riêng. |
| `§1.2 Màn hình liên kết` | **Optional** | Bảng 4 cột gọn (`Trigger \| Màn đích \| Cách mở \| Điều kiện / Khi quay lại`); chỉ giữ điều hướng màn/link khác. Không lặp tải file tại chỗ đã có đủ ở `§4.1` và không lặp điều kiện hiển thị đã có ở Decision Table `§5`. |
| `§1.3 Tham số URL & Chế độ màn hình` | **Optional** | Chỉ giữ tham số lọc/sort/phân trang/deep-link hoặc Multi-Mode (`?mode=read`) mà user/Tester tương tác trực tiếp (kèm 1 dòng **Giữ trạng thái lọc**). **Mỗi param 1 dòng riêng**, ghi mã giá trị khớp theo đúng thứ tự `FLD-xx` và quy tắc ghép chiều ngắn gọn (`-sort` vs `order`) — **không chép lặp lại danh sách nhãn UI dài đã có ở `§4.1`**. Không ghi action redirect nội bộ (`mode=delok`, `mode=update_profile_image`) hay param ẩn (đẩy sang `_dom/`). |
| `§1.4 Feature Slices (Sub-Specs)` | **Optional** | Chỉ có ở Screen Hub khi tách Feature Slice. |
| `§4.2 Dữ liệu hiển thị chỉ đọc` | **Optional** | Giữ khi màn có bảng/card/modal chứa các trường chỉ đọc cần đối chiếu (nhóm gọn theo vùng hiển thị kèm đủ nhãn tiếng Nhật gốc & format). **Không** lặp lại block `Hành vi danh sách` đã có ở `§1.3`/`§3`/`§4.1`. |
| `§C. Vòng đời trạng thái dữ liệu` | **Optional** | Chỉ giữ khi entity có vòng đời nhiều bước phức tạp **chưa** được phủ trong Decision Table của `§5`. |
| `§D. Ma trận Tải xuống & Hạn mức` | **Bắt buộc có điều kiện** | Bắt buộc với màn có tải tài nguyên / hạn mức theo Role hoặc định dạng (`DL-xx`). |
| `§F. Đầu ra Xuất file / Email / Bảng tính` | **Optional** | Giữ `F.1` (`OUT-xx`) cho PDF/CSV/Excel/Email; giữ `F.2` (`CALC-xx`) cho bảng giá/thuế/công thức. |
| **Technical & DOM Companion (`_dom/<slug>-dom.md`)** | **Bắt buộc cho Tier 1 / Automation** | Chứa 4 mục kỹ thuật: `1. Container & Scope Hooks`, `2. DOM Hooks & Assertion Targets`, `3. API / Network & Mutation Repeatability`, `4. Automation Testability, DOM Hygiene & Dev Bug Notes`. |

---

## 3. Phân Tầng Nguồn Duy Nhất (Single Source of Truth — Dual-Layer `v2.4`)

| Thông tin | Nguồn duy nhất (`v2.4`) | Quy tắc tại nơi khác |
|---|---|---|
| Lịch sử Review / Duyệt / Dev confirm | **Bảng Changelog ở `§0`** | `Approved-Confirmed` phải có dòng `[dev-confirm]` trong Changelog |
| Nhật ký phiên khảo sát (`Survey Context`, dữ liệu đã tạo/khôi phục) | **PR Coverage Summary** | **Không** lưu chết trong file Spec (tránh lỗi thời nhanh) |
| Lưu ý nghiệp vụ quan trọng (múi giờ, độ trễ cập nhật) | **`§1` (`Lưu ý nghiệp vụ`)** | Tóm gọn 1–2 câu súc tích; **không** chép đoạn văn pháp lý dài vào `§1` |
| Query Params lọc/phân trang/mode & State Preservation | **`§1.3`** | Chỉ giữ mã param khớp thứ tự `FLD-xx` & hành vi biên/rác; không lặp lại danh sách nhãn dài từ `§4.1`, không lặp sang `§1` hay `§4.2` |
| Điều kiện dữ liệu cho Manual Tester & cảnh báo mất dữ liệu | **`§2`** | Tối đa 3 dòng gọn (không lặp lại tên host đã có ở `§0`/`§1`); đẩy `httpCredentials`/third-party noise/`mode: 'serial'` sang `_dom/` Mục 4 |
| Happy Path (viết tự nhiên, không spam `FLD-xx`), Trạng thái màn hình (`ST-xx`) & Reload/Back | **`§3`** | Không lặp Entity States của Decision Table `§5` vào `ST-xx` |
| Thành phần tương tác, options, ràng buộc & ví dụ biên gọn | **`§4.1`** *(SSOT danh sách nhãn UI Options)* | Viết tiếng Việt tự nhiên (không Hybrid DSL); cơ chế liên field đã có ở `§5` chỉ dẫn ngắn `(`BR-xx`)` |
| Dữ liệu hiển thị chỉ đọc (metadata card, trường đối chiếu modal) | **`§4.2`** | Ghi đủ label tiếng Nhật gốc & format; gom hợp lý theo vùng |
| Quy tắc liên field, thứ tự validate & **Decision Table** | **`§5` (`BR-xx`)** | Decision Table có thể bao gồm trạng thái sau thao tác để thay thế `§C`; **không tạo BR tổng hợp giả** gom rule đơn-field không liên quan |
| Text thông báo nguyên văn, Loại (`Client`/`Server`) & Vị trí | **`§6` (`MSG-xx`, 5 cột)** | Nơi khác chỉ trỏ `MSG-xx`, không chép lại text; DOM tĩnh bật sau HTTP vẫn là `Server` |
| Kịch bản nghiệm thu cốt lõi (**1 AC = 1 mục tiêu**, khuyến nghị 6–12 AC) | **`§7` (`AC-xx`, 5 cột)** | Viết bằng tên UI gốc, giữ mã tham chiếu ở cột `Ref`; **không** viết AC lặp bảng `§1.2`/micro-UI đóng modal; **cấm** chốt `OBS-Anomaly` vào `Then` |
| Bug UI nghi ngờ (`OBS-Anomaly`, `OBS-Legacy`) & Giả định nghiệp vụ (`AS`) | **`§8` (6 cột)** | Chỉ ghi `Thực tế vs Kỳ vọng` cho Tester + `Scoped Impact`; `1 AS = 1 chủ đề` (không ghi generic `session timeout`/`double-submit`); **chuyển Dev root-cause & DOM Hygiene sang `_dom/` Mục 4** |
| Container Scope (`SCOPE-xx`), DOM Hooks atomic 5 cột | **`_dom/<slug>-dom.md` (Mục 1–2)** | Sau khi dựng POM, **code Page Object là SSOT selector** |
| API/Network & **`Mutation Repeatability`** | **`_dom/<slug>-dom.md` (Mục 3)** | Không đưa HTTP payload vào Business Spec `v2.4` |
| Automation Blockers, DOM Hygiene (`TECH-xx`) & Dev Bug Notes | **`_dom/<slug>-dom.md` (Mục 4)** | Ánh xạ 1-1 tới mã `OBS-xx` của Spec nghiệp vụ |

> **Quy tắc `Clean Business Layer` & Không Rơi Thông Tin Nghiệp Vụ (`v2.4`):**
> - **File Business Spec (`<slug>-spec.md`):** 100% ngôn ngữ UI & nghiệp vụ cho Manual QA. **TUYỆT ĐỐI CẤM** đưa CSS selector, thuộc tính/ngưỡng pixel CSS (`> 24px`), micro-timing JS (`300ms`), tên hàm JS, raw HTTP call, `value` HTML nội bộ trong `§8`, cú pháp Hybrid DSL (`on:*`/`recover:*`/`trim:*`), thông số cấu hình CI/Automation (`httpCredentials`, `mode: 'serial'`) hay lỗi DOM ẩn vào file này. Ngược lại, **mọi ràng buộc nghiệp vụ ảnh hưởng tới kết quả test thủ công** (nội dung bên trong accordion/popover, phạm vi tìm kiếm chỉ gồm bài `公開`, tên file tải `.jpg` vs nhãn `JPEG`, không trừ quota, nút trạng thái tĩnh) **phải nằm đầy đủ trong Business Spec**, không để rơi lạc chỉ nằm ở `_dom/`.
> - **File Technical & DOM Companion (`_dom/<slug>-dom.md`):** Nơi duy nhất chứa selector, `SCOPE-xx`, widget trap, HTTP endpoint, `Mutation Repeatability`, Automation blockers, DOM hygiene và Dev root-cause.

---

## 4. Quy Tắc Nhóm Control (`Functional Control Grouping`), ID Bất Biến & Nhãn Bằng Chứng

- **Functional Control Grouping (`v2.4` — Business Spec) kết hợp Atomic Locators (`_dom/`) — Chống Over-Grouping:**
  - Trong **Business Spec `§4.1`**: Chỉ nhóm các control gắn liền **cùng 1 hành động/bản chất nghiệp vụ** thành **1 `FLD-xx`** (VD: Ô tìm kiếm + nút kính lúp = `FLD-01`; nhóm nút đóng modal `×`/`閉じる`/backdrop/`ESC` ghi gọn thành thuộc tính modal; nhóm nút chọn cùng mục đích `全選択`/`全解除` = 1 `FLD`). **Không ép gom chức năng khác bản chất** (VD: khối thống kê chỉ đọc chung với khối tải file gốc) chỉ để giảm số dòng; giữ mỗi ô bảng gọn (`≤ ~300` ký tự trừ danh sách option bắt buộc) để tránh Wall of Text.
  - Trong **Business Spec `§4.2`**: Gom cụm chỉ đọc cố định theo khối logic (VD: Bảng metadata 7 dòng trên thẻ = 1 `FLD` liệt kê đủ 7 nhãn gốc + format; 7 trường đối chiếu trong modal xóa = 1 `FLD`).
  - Trong **`_dom/<slug>-dom.md` Mục 2**: Ghi đủ **100% locator atomic** bằng cú pháp `FLD-01 (Input)`, `FLD-01 (Button)`, `FLD-18 (投稿日)`... để Playwright Automation ánh xạ chính xác từng phần tử.
- **Format `Doc ID` & Đường dẫn file nhất quán:**
  - Screen Spec / Hub: `SPEC-{SITE}-{MODULE}-{SLUG}` ➔ `<site>/docs/specs/<site>-<module>-<slug>-spec.md`
  - Feature Slice: `SPEC-{SITE}-{MODULE}-{SLUG}-{SLICE}` ➔ `<site>/docs/specs/<site>-<module>-<slug>--<slice>-spec.md`
  - Shared Screen Spec: `SPEC-{SITE}-SHARED-{SLUG}` ➔ `<site>/docs/specs/_shared/<site>-shared-<slug>-spec.md`
  - Flow Spec: `FLOW-{SITE}-{FLOWNAME}` ➔ `<site>/docs/specs/<site>-<flowname>-e2e-spec.md`
  - Technical & DOM Companion: `<site>/docs/specs/_dom/<site>-<module>-<slug>-dom.md`
- **Tiền tố ID trong file:**
  - `ST-xx` (`§3`), `FLD-xx` (`§4.1` ➔ `§4.2` liên tục toàn file), `BR-xx` (`§5`), `MSG-xx` (`§6`), `AC-xx` (`§7`), `E2E-AC-xx` (Flow `§4`), `AS-xx` & `OBS-xx` (`§8` / Flow `§5`), `DL-xx` (`§D`), `OUT-xx` (`§F.1`), `CALC-xx` (`§F.2`), `SCOPE-xx` & `TECH-xx` (trong `_dom/<slug>-dom.md`).
- **Tính bất biến:** Không đánh lại số ID cũ trong cùng thế hệ template; ID bị bỏ đánh dấu `Deprecated (v<x.y>, <lý do>)`. *(Khi migrate cấu trúc từ `v2.3` ➔ `v2.4`, ghi rõ `[content] Chuẩn hóa sang v2.4` trong Changelog.)*
- **Nhãn bằng chứng (`[OBS-xx]`, `AS-xx`, `[DOM-only]`):**
  - `[OBS-xx]` gắn inline **đúng tại dòng/mục phát sinh hiện tượng** (không rải thảm sang `FLD` UI khi lỗi chỉ xảy ra ở URL param `§1.3`; **cấm** gắn `OBS-Anomaly` vào `Then`/Kịch bản của `AC-xx`).
  - `AS-xx` ghi ở `(AS-xx)` hoặc cột `Ref` (`1 AS = 1 chủ đề nghiệp vụ cụ thể`, không ghi generic `session timeout`/`double-submit`; **cấm** gắn vào `Ref` của `AC-xx` đã kiểm chứng độc lập).
  - `[DOM-only]` bắt buộc gắn cho nhánh/thông báo chỉ đọc được từ DOM/JS tĩnh chưa chạy runtime (kèm `AS-xx` hoặc `[OBS-xx]`) ➔ `/spec-to-testcase` đặt `Auto: Blocked ([CL-xx], dom-only)`.

---

## 5. Phân Loại 3 Nhãn Điểm Mở (`§8`), Scoped Impact & Chống Specification Lock-in

| Loại | Định nghĩa | Gắn inline & Cột `Mức độ / Ticket` | Tác động tới `/spec-to-testcase` |
|---|---|---|---|
| `OBS-Legacy` | Hành vi cũ/UX chưa mượt nhưng ổn định, chưa gây lỗi nghiệp vụ | Khuyến khích gắn `[OBS-xx]`; cột `Mức độ / Ticket` ghi `-` | **Không block.** Chấp nhận làm Regression Baseline (`Auto: Yes`, ghi chú `OBS-xx (Baseline)`) |
| `OBS-Anomaly` | Nghi bug UI/nghiệp vụ rõ ràng (HTTP 5xx, JS crash làm hỏng UI, hở phân quyền, sai tính toán, cắt cụt chuỗi, dead handler làm hỏng nút, mâu thuẫn nhãn UI) | **Bắt buộc** gắn `[OBS-xx]` tại `FLD`/`BR`/`MSG`/`ST` liên quan (**CẤM** đưa vào `AC-xx`). Cột `Mức độ / Ticket` bắt buộc ghi `High` \| `Medium` \| `Low`. | **Chỉ block TC rơi vào phạm vi bị ảnh hưởng:** `Auto: Blocked ([CL-xx], known-issue: OBS-xx)`. **Cấm** khóa bug vào bộ hồi quy tự động |
| `AS` | Logic ẩn không quan sát trực tiếp được qua UI (quyền Role chưa có account, dữ liệu trạng thái chưa có trên Staging, ngưỡng hằng số backend, cron/email) | Ghi `(AS-xx)` hoặc `AS-xx`; cột `Mức độ / Ticket` ghi `-` | **Block cục bộ** đúng TC phụ thuộc `AS` đó; TC độc lập khác vẫn `Auto: Yes` |

### 5.1 Cú Pháp Phạm Vi Ảnh Hưởng (`Scoped Impact` ở cột `Ảnh hưởng tới`)
- **Ảnh hưởng toàn phần ID:** ghi trần ID — VD: `MSG-07`, `MSG-15`. ➔ Block mọi `Auto: Yes` TC trỏ vào ID này.
- **Ảnh hưởng cục bộ 1 nhánh / điều kiện cụ thể:** ghi kèm phạm vi trong ngoặc tròn — VD: `FLD-01 (nhánh ký tự &/#)`, `FLD-03 (chỉ khi chọn exlrank)`. ➔ Chỉ block đúng TC kiểm chứng nhánh lỗi đó; Happy Path TC dùng chung `FLD-01` vẫn giữ `Auto: Yes`!

> **Phân định `OBS-Anomaly` (`§8` Spec) vs `TECH-xx` (`_dom/` Mục 4):**
> - Lỗi **ảnh hưởng tới người dùng cuối / kết quả kiểm thử UI** ➔ ghi `OBS-xx` (`OBS-Anomaly`) ở `§8` với định dạng ngắn: `**Thực tế:** ... — **Kỳ vọng:** ...` (chi tiết hàm/dòng code cho Dev đặt tại `_dom/` Mục 4).
> - Lỗi **thuần DOM Hygiene / HTML ẩn** (trùng `id`, typo thuộc tính `<form>`, param ẩn không có UI) ➔ ghi `TECH-xx` tại `_dom/` Mục 4 để tránh làm nhiễu Manual Tester.

---

## 6. Từ Vựng Chuẩn (Controlled Vocabulary / Enum)

- **Loại Spec (`§0`):** `As-Is (URL Survey)` | `To-Be (Requirement)` | `Feature Slice (Sub-Screen)` | `Flow (E2E)`
- **Screen Tier (`§0`):** `Tier 1 (Core)` | `Tier 2 (Phụ trợ)`
- **Mutation Repeatability (`_dom/` Mục 3 — cho `/spec-to-testcase` & Automation CI):**
  - `Read-Only`: Chỉ đọc, không làm đổi dữ liệu hệ thống.
  - `Reversible`: Ghi dữ liệu nhưng khôi phục được qua UI ngay sau test (bọc `try ... finally`).
  - `Self-Seeded`: Phá hủy/xóa nhưng tự tạo được bản ghi `qa_...` / `auto_...` mới trên UI ngay trong test.
  - `Irreversible-Depleting`: Làm tiêu hao vĩnh viễn dữ liệu không hoàn tác/tái tạo được qua UI ➔ `/spec-to-testcase` mặc định đánh **`Auto: Manual-Only (data-depleting)`** trừ khi có DB seed/mock API.
- **Severity (`§8` cột `Mức độ / Ticket`, bắt buộc với `OBS-Anomaly`):** `High` | `Medium` | `Low` *(tùy chọn kèm `(JIRA-123)`; với `OBS-Legacy` và `AS` ghi `-`)*.
- **Vòng đời Trạng thái tài liệu (`§0`):** `Draft` ➔ `Reviewed` ➔ `Approved-Baseline` ➔ `Approved-Confirmed` *(hoặc `Deprecated`)*.
- **Tag Changelog & Tăng `Spec version` (`§0`):**
  - `[content]`, `[resolve]`, `[deprecate]` ➔ tăng minor version (`1.0` ➔ `1.1`) và đưa `Trạng thái` về **`Draft`**.
  - `[review]`, `[dev-confirm]` ➔ giữ nguyên `Spec version` và nâng `Trạng thái`.
  - Cập nhật `_dom/<slug>-dom.md` ➔ **không tăng `Spec version` và không làm mất trạng thái duyệt** của Spec nghiệp vụ.
- **Cách mở (`§1.2`):** `Cùng tab` | `Tab mới` | `Modal` | `Redirect` | `Download`
- **Bắt buộc (`§4.1`):** `Y` | `N` | `-`
- **Sort (`§4.2`):** `Y` | `N`
- **Loại thông báo & Nguồn (`§6`):**
  - `v2.4` gộp gọn 1 cột `Loại (Nguồn)`: `<Loại> (<Nguồn>)` — VD: `Inline (Client)`, `Inline (Server)`, `Toast (Client)`, `Modal (Client)`, `Confirm (Server)`, `Success (Server)`, `Native (Server)`, `Inline (Client/Server)`.
  - `Loại`: `Inline` | `Toast` | `Modal` | `Confirm` | `Success` | `Native`.
  - `Nguồn`: `Client` (không gửi HTTP) | `Server` (kích hoạt sau phản hồi HTTP, kể cả DOM ẩn) | `Client/Server`.
- **Loại AC (`§7`):** `Happy Path` | `Auth` | `State` | `Resilience` | `Cross-Screen` | `Edge`
- **Priority AC (`§7`):** `High` | `Medium` | `Low`
- **Trạng thái Điểm mở (`§8`):** `Open` | `Confirmed` | `Resolved` | `Won't Fix`

---

## 7. Quy Ước Viết Quy Tắc Trường (`§4.1`) — Ngôn Ngữ Tự Nhiên (`v2.4`)

*(Thay thế Hybrid DSL của `v2.1`–`v2.3` bằng tiếng Việt súc tích, dễ hiểu ngay cho mọi thành viên QA:)*
- Ghi đủ 4 ý cốt lõi **chỉ khi áp dụng** (tránh nhồi các ý thừa kiểu "không chặn gõ, không xóa khi lỗi" nếu đó là hành vi trình duyệt mặc định):
  1. **Ràng buộc giá trị & biên:** VD *"1–25 ký tự (cắt khoảng trắng đầu/cuối; CJK tính 1 ký tự)"*, *"Chọn 1–50 tác phẩm"*, *"UI không giới hạn ký tự (giới hạn server: `AS-08`)"*.
  2. **Thời điểm báo lỗi & tắt lỗi (nếu có validation):** VD *"Kiểm tra khi bấm `申請`, tắt lỗi ngay khi gõ lại"*.
  3. **Ví dụ biên / ngoại lệ quan trọng (ngay inline nếu ngắn):** VD *"Toàn `\u3000` trả `0件`; chứa `&`/`#` bị cắt cụt `[OBS-01]`"*.
  4. **Ghi chú nhánh chưa chạy runtime:** Gắn `[DOM-only]` + `(AS-xx)`.
