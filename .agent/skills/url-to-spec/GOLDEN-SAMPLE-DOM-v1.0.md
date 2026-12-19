# Technical & DOM Companion: Quản lý Danh sách Bài viết (Mẫu chuẩn v1.0)

| Mục | Giá trị |
|---|---|
| Spec tham chiếu | `SPEC-APP-CONTENT-ARTICLE-LIST-SAMPLE` ([GOLDEN-SAMPLE-SPEC-v1.0.md](./GOLDEN-SAMPLE-SPEC-v1.0.md)) |
| URL Route | `/author/articles` |
| Cập nhật lần cuối | 2026-12-19 (QA01) |
| Vai trò tài liệu | Mẫu kỹ thuật chuẩn `v1.0` cho Automation QA (Playwright) & Dev Bug Triage — sau khi POM vận hành, **code POM là SSOT selector** |

## 1. Container & Scope Hooks
| ID | Vai trò vùng / Container | Locator ưu tiên | Stable CSS Fallback | Kiểm chứng Count / Ghi chú Scope |
|---|---|---|---|---|
| SCOPE-01 | `LIST-ITEM` — Thẻ từng bài viết | `page.locator('.article-list > article.article-card')` | `.article-list > article.article-card` | `count === 10` ở trang 1 (`0` ở `ST-02`); mọi `FLD-03`–`FLD-06`, `FLD-09` bắt buộc scope trong `SCOPE-01` |
| SCOPE-02 | Modal `Yêu cầu xóa bài viết` | `page.getByRole('dialog', { name: 'Yêu cầu xóa bài viết' })` | `#deleteRequestModal` | `count === 1`; mọi `FLD-07`, `FLD-08`, `ST-03`, `MSG-01`, `MSG-02` scope trong `SCOPE-02` |

## 2. DOM Hooks & Assertion Targets (Automation-Ready)
| Ref (FLD/ST/MSG/SCOPE) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
| FLD-01 (Input) | `page.getByPlaceholder('Tìm theo tiêu đề hoặc mã bài...')` | `#search-q` | Lỗi mã hóa ký tự `&` (`OBS-01`) | URL cập nhật `q=` & `domcontentloaded` |
| FLD-01 (Button) | `page.getByRole('button', { name: 'Tìm' })` | `#search-form button[type="submit"]` | - | URL cập nhật `q=` & `domcontentloaded` |
| FLD-02 | `page.getByLabel('Trạng thái')` | `select[name="status"]` | Options (`value`): `""`, `draft`, `published` | URL cập nhật `status=` |
| FLD-03 | `card.getByRole('link', { name: 'Sửa' })` *(scope `SCOPE-01`)* | `a[href^="/author/articles/edit?id="]` | Chỉ render trên bài `Nháp` | Navigation sang `/author/articles/edit` |
| FLD-04 | `card.getByRole('link', { name: 'Xem công khai' })` *(scope `SCOPE-01`)* | `a[href^="/articles/"]` | `target="_blank"` mở tab mới | `context.waitForEvent('page')` |
| FLD-05 | `card.getByRole('switch', { name: 'Cho phép bình luận' })` *(scope `SCOPE-01`)* | `label[for^="comment-toggle-"]` | Bootstrap switch: `<label>` che `<input>` ➔ click qua `<label>` | `PATCH /api/articles/<id>/comments` `200` |
| FLD-06 | `card.getByRole('button', { name: 'Xóa' })` *(scope `SCOPE-01`)* | `button.btn-delete-article` / `span.badge-pending-delete` | Bài `Nháp` bật native `window.confirm()`; sau gửi đơn & F5 đổi sang `span` tĩnh | `dialog` hoặc `#deleteRequestModal` visible |
| FLD-07 | `modal.getByLabel('Lý do xóa')` *(scope `SCOPE-02`)* | `#deleteRequestModal textarea[name="reason"]` | - | `#deleteRequestModal .field-error` visible/hidden |
| FLD-08 (Submit) | `modal.getByRole('button', { name: 'Gửi yêu cầu' })` *(scope `SCOPE-02`)* | `#deleteRequestModal button[type="submit"]` | Nút khóa `disabled` lúc gửi | `POST /api/articles/<id>/delete-request` `200` |
| SCOPE-02 (Close ×) | `modal.getByRole('button', { name: 'Đóng' })` *(scope `SCOPE-02`)* | `#deleteRequestModal button.close` | Trùng `id="close"` với modal khác (`TECH-01`) — luôn scope `SCOPE-02` | `#deleteRequestModal` hidden |
| FLD-09 | `card.locator('[data-field="article-id"], [data-field="created-at"], [data-field="status"]')` *(scope `SCOPE-01`)* | `.article-meta dd` | Read-Only Assertion Hook | Text khớp format `/^\d{6}$/` & `/^\d{4}-\d{2}-\d{2}$/` |
| ST-01 | `page.getByRole('heading', { level: 1, name: 'Danh sách bài viết' })` | `h1`, `.total-count` | Chờ `SCOPE-01.first()` visible trước `.count()` | `h1` & `.total-count` visible |
| ST-02 | `page.getByText('0 bài viết', { exact: true })` | `.total-count` | Không có câu trống riêng (`OBS-02`) | `0 bài viết` visible & `SCOPE-01` `count() === 0` |
| ST-03 | `modal.locator('.delete-success-box')` *(scope `SCOPE-02`)* | `#deleteRequestModal .delete-success-box` | Khóa nút `Xóa` trong phiên hiện tại | `.delete-success-box` visible |
| MSG-01 | `modal.getByText('Vui lòng nhập lý do xóa.')` *(scope `SCOPE-02`)* | `#deleteRequestModal .field-error` | Render client không gọi HTTP | Visible dưới `FLD-07` |
| MSG-02 | `modal.getByText('Đã tiếp nhận yêu cầu xóa bài viết.')` *(scope `SCOPE-02`)* | `#deleteRequestModal .delete-success-box` | Hiện sau phản hồi server `200` | Visible trong `SCOPE-02` |

## 3. API / Network & Mutation Repeatability
| Trigger (Ref) | Phản hồi UI | Network (Method / Endpoint / Status) | Giữ sau reload? | Tác động dữ liệu & Repeatability |
|---|---|---|---|---|
| `FLD-05` (Toggle bình luận) | Đổi nhãn tức thì | `PATCH /api/articles/<id>/comments` (`200 OK`) | Có | Đổi cờ bình luận — **`Reversible`** *(khôi phục trong `finally`)* |
| `FLD-06` *(bài `Nháp`)* | Gỡ bài khỏi danh sách, giảm tổng `1` | `DELETE /api/articles/<id>` (`200 OK`) | Có | Xóa vĩnh viễn bài nháp — **`Self-Seeded`** *(tạo `qa_...` rồi xóa)* |
| `FLD-08` (`Gửi yêu cầu`) | Ẩn form, hiện `MSG-02` (`ST-03`), khóa `Xóa` | `POST /api/articles/<id>/delete-request` (`200 OK`) | Có (F5 ➔ `Chờ duyệt xóa`) | Tạo đơn chờ admin (`AS-02`) — **`Irreversible-Depleting`** *(mặc định `Manual-Only` trên CI nếu không mock)* |

## 4. Automation Testability, DOM Hygiene & Dev Bug Notes
| Hạng mục | Nội dung kỹ thuật |
|---|---|
| Automation Setup & Blockers | Suite thay đổi dữ liệu chung chạy `mode: 'serial'`; đăng ký `page.once('dialog')` trước khi xóa `Nháp`; `FLD-08` đặt `Manual-Only` trên CI nếu không mock API |
| Cross-Browser & Widget Notes | Mọi locator card bắt buộc scope trong `SCOPE-01`; `FLD-05` click qua `<label>` do Bootstrap switch che `<input>` |
| Console / Network bất thường | Không có lỗi ứng dụng |
| Dev Root-Cause (Ánh xạ `OBS-xx`) | - `OBS-01`: Hàm tìm kiếm client dùng `encodeURI(q)` thay vì `encodeURIComponent(q)` làm vỡ query string khi chứa `&` |
| DOM Hygiene & Technical Anomalies | - `TECH-01` *(Low)*: Trùng `id="close"` giữa `#deleteRequestModal` và modal thông báo chung |
| Nguồn đối chiếu White-box | Không có (100% Black-box thuần UI) |
