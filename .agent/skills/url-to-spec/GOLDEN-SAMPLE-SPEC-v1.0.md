# Đặc tả chức năng: Quản lý Danh sách Bài viết (Mẫu chuẩn v1.0)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-APP-CONTENT-ARTICLE-LIST-SAMPLE |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | As-Is (URL Survey) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Approved-Baseline |
| Site / Môi trường / Viewport | DemoApp (`vi-VN`) — Staging (`staging.example.com`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | QA01, 2026-12-19 — Mẫu tham khảo chuẩn v1.0 (project-agnostic) |
| DOM Companion | [GOLDEN-SAMPLE-DOM-v1.0.md](./GOLDEN-SAMPLE-DOM-v1.0.md) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-19 | QA01 | [content] Khởi tạo mẫu chuẩn vàng Tester-First Lean v1.0 | Draft |
| 1.0 | 2026-12-19 | QA02 | [review] Kiểm chứng mù đạt chuẩn | Reviewed |
| 1.0 | 2026-12-19 | QALEAD01 | [review] Xác nhận mẫu Baseline v1.0 | Approved-Baseline |

## 1. Tổng quan & Phân quyền (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://staging.example.com/author/articles` |
| URL Route | `/author/articles` |
| Tiêu đề / Header | Tab: `Quản lý bài viết`; Tiêu đề trang: `Danh sách bài viết`; Header hiện tên tác giả, menu trái active `Bài viết` |
| Role khảo sát | `Guest`, `Author` |
| Mục đích & Đường vào | Tìm kiếm, lọc trạng thái, bật/tắt bình luận và xóa bài viết đã đăng; vào từ menu trái `Bài viết` |
| Lưu ý nghiệp vụ | Bài đã xuất bản xóa qua yêu cầu duyệt và giữ trạng thái chờ tới khi admin xử lý (`AS-02`) |
| Ngoài phạm vi | Header/Footer chung, chi tiết màn chỉnh sửa (`/author/articles/edit`) |

### 1.1 Truy cập & Phân quyền (Access Matrix)
| Hành vi | Guest | Viewer | Author |
|---|---|---|---|
| Mở `/author/articles` | Redirect `/login?next=%2Fauthor%2Farticles` | Chưa kiểm chứng (`AS-01`) | Truy cập đầy đủ (`Sửa`/`Xóa` theo `BR-01`) |

### 1.2 Màn hình liên kết
| Trigger | Màn đích | Cách mở | Điều kiện / Khi quay lại |
|---|---|---|---|
| `Sửa` (`FLD-03`) | `/author/articles/edit?id=<id>` | Cùng tab | Theo `BR-01`; Back quay về danh sách |
| `Xem công khai` (`FLD-04`) | `/articles/<id>` | Tab mới | Chỉ hiện với bài `Đã xuất bản` (`BR-01`) |

### 1.3 Tham số URL (Query Params)
| Param | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên |
|---|---|---|---|
| `q` | Tiêu đề hoặc Mã bài viết (`6` số) | Rỗng | Không khớp ➔ `0 bài viết` (`ST-02`); lỗi ký tự `&` `[OBS-01]` |
| `status` | 3 mã khớp thứ tự `FLD-02`: `""`, `draft`, `published` | `""` | Giá trị rác: giữ mặc định tất cả, không lỗi |
| `page` | Số nguyên `1..N` | `1` | `0`/`abc`: trang 1; vượt tổng trang: giữ tổng `<N>`, danh sách trống |

- **Giữ trạng thái lọc:** Đổi từ khóa hoặc trạng thái đều giữ bộ lọc còn lại và đặt lại `page=1`.

## 2. Điều kiện dữ liệu kiểm thử (Preconditions)
| Mục | Giá trị |
|---|---|
| Tài khoản / Role | `Author` đã đăng nhập trên Staging; phiên `Guest` (không cookie) |
| Dữ liệu chuẩn bị | `> 10` bài viết (để có phân trang `10`/trang), gồm ít nhất `1` bài `Nháp` (`qa_...`) và `1` bài `Đã xuất bản` |
| An toàn dữ liệu | **Không hoàn tác:** Gửi yêu cầu xóa bài `Đã xuất bản` không hủy được trên UI — chỉ chạy trên data test Staging. Khi thử xóa `Nháp`, tạo mới bài `qa_...` rồi xóa để giữ tổng `> 10`; khôi phục công tắc bình luận sau test |

## 3. Luồng sử dụng & Trạng thái màn hình
**Luồng chính (Happy Path):**
1. Mở `/author/articles`, xem tổng `<N> bài viết`, danh sách thẻ (`10`/trang, mới nhất trước) và thanh phân trang.
2. Tìm theo tiêu đề/mã bài viết hoặc lọc theo `Trạng thái`; bật/tắt `Cho phép bình luận` trên từng thẻ.
3. Bấm `Xóa` để xóa trực tiếp bài `Nháp`, hoặc mở modal `Yêu cầu xóa bài viết` nhập lý do và gửi đơn với bài `Đã xuất bản`.

| ID | Trạng thái | Điều kiện & Hiển thị chính |
|---|---|---|
| ST-01 | Đã tải (Initial) | Tiêu đề `Danh sách bài viết`, bộ đếm `<N> bài viết`, tối đa `10` thẻ, phân trang khi `Total > 10` |
| ST-02 | Không có kết quả (`0 bài viết`) | Tìm/lọc không khớp: giữ bộ lọc, `0` thẻ, ẩn phân trang, không có câu trống riêng `[OBS-02]` |
| ST-03 | Đã gửi yêu cầu xóa | Bấm `Gửi yêu cầu` hợp lệ: ẩn form trong modal, hiện `MSG-02`, khóa nút `Xóa` (sau F5 ➔ `Chờ duyệt xóa`) |

- **Reload (F5) / Back-Forward:** F5 giữ bộ lọc và thay đổi đã lưu (`Cho phép bình luận`, `Chờ duyệt xóa`), đóng modal đang mở; Back/Forward khôi phục đúng trang trước đó.

## 4. Thành phần giao diện & Quy tắc nhập liệu
### 4.1 Thành phần tương tác
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-01 | `Tìm theo tiêu đề hoặc mã bài...` + nút `Tìm` | Text Input + Button | N | Trống | Nhấn `Enter` hoặc bấm `Tìm` để lọc và về trang 1; không tự cắt khoảng trắng; chứa `&` (VD `A&B`) bị cắt cụt `[OBS-01]` |
| FLD-02 | `Trạng thái` | Select (3) | N | `Tất cả` (`Nháp`, `Đã xuất bản`) | Chọn lại tải ngay danh sách và đặt về trang 1 |
| FLD-03 | `Sửa` | Link | - | Theo `BR-01` | Mở cùng tab sang màn chỉnh sửa |
| FLD-04 | `Xem công khai` | Link | - | Theo `BR-01` | Mở trang công khai ở tab mới |
| FLD-05 | `Cho phép bình luận` | Toggle Switch | N | Theo trạng thái lưu | Đổi nhãn tức thì và lưu sau F5 |
| FLD-06 | `Xóa` / `Chờ duyệt xóa` | Action Link / Label | - | Theo `BR-01` | Bài `Nháp`: xóa ngay sau hộp thoại xác nhận; bài `Đã xuất bản`: mở modal yêu cầu xóa (đóng qua `×`, nền mờ hoặc `ESC`) |
| FLD-07 | `Lý do xóa` *(trong modal yêu cầu xóa)* | Textarea | Y | Trống | Cắt khoảng trắng đầu/cuối (`""`, `"   "` ➔ chặn & hiện `MSG-01`); tự tắt lỗi khi gõ lại; UI không giới hạn số ký tự (giới hạn máy chủ: `AS-03`) |
| FLD-08 | `Gửi yêu cầu` *(trong modal yêu cầu xóa)* | Submit Button | - | Sẵn sàng (khóa lúc gửi) | Kiểm tra `Lý do xóa` ở Client trước (`BR-02`); hợp lệ gửi yêu cầu ➔ `ST-03` (`MSG-02`) |

### 4.2 Dữ liệu hiển thị chỉ đọc
| ID | Vùng hiển thị | Kiểu / Format | Sort | Ghi chú |
|---|---|---|---|---|
| FLD-09 | Metadata thẻ bài viết | 3 thông tin: `Mã bài` (`6` số), `Ngày tạo` (`YYYY-MM-DD`), `Trạng thái` (`Nháp`/`Đã xuất bản`/`Chờ duyệt xóa`) | N | Mặc định sắp theo `Ngày tạo` giảm dần |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| BR-01 | **Hành động theo trạng thái bài viết:** Xem Decision Table bên dưới. | `FLD-03`, `FLD-04`, `FLD-06` |
| BR-02 | **Trình tự kiểm tra modal yêu cầu xóa:** Kiểm tra bắt buộc `Lý do xóa` ở Client trước (hiện `MSG-01` dưới ô nhập, tự tắt khi gõ lại); hợp lệ mới khóa nút và gửi đơn (`ST-03`). | `FLD-07`, `FLD-08`, `ST-03` |

**Decision Table — Hành động & Vòng đời bài viết (`BR-01`):**
| Trạng thái | `Sửa` | `Xem công khai` | `Xóa` | Sau thao tác xóa |
|---|---|---|---|---|
| `Nháp` | Hiện | Ẩn | Xóa trực tiếp | Gỡ bài khỏi danh sách |
| `Đã xuất bản` | Ẩn | Hiện | Mở modal yêu cầu xóa | Gửi đơn ➔ `Chờ duyệt xóa` (`ST-03`) |
| `Chờ duyệt xóa` | Ẩn | Hiện | Nhãn tĩnh `Chờ duyệt xóa` | Admin duyệt ➔ Gỡ bài (`AS-02`) |

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
| MSG-01 | Bấm `Gửi yêu cầu` khi `Lý do xóa` trống hoặc chỉ có khoảng trắng | `Vui lòng nhập lý do xóa.` | Inline (Client) | Dưới ô `Lý do xóa` |
| MSG-02 | Gửi yêu cầu xóa bài `Đã xuất bản` thành công | `Đã tiếp nhận yêu cầu xóa bài viết.` | Success (Server) | Trong modal yêu cầu xóa |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| AC-01 | **Given** `Guest` chưa đăng nhập ➔ **When** mở trực tiếp `/author/articles` ➔ **Then** chuyển hướng về trang đăng nhập kèm `next` | Auth | High | `ST-01` |
| AC-02 | **Given** `Author` có `> 10` bài gồm `Nháp` và `Đã xuất bản` ➔ **When** mở trang và tìm theo mã bài / lọc `Trạng thái` rồi F5 ➔ **Then** hiện đúng nút theo `BR-01`, kết quả lọc và bộ đếm giữ nguyên sau F5 | Happy Path | High | `ST-01`, `FLD-01`, `FLD-02`, `FLD-09`, `BR-01` |
| AC-03 | **Given** danh sách bài viết ➔ **When** bật/tắt `Cho phép bình luận` rồi F5 ➔ **Then** trạng thái công tắc giữ nguyên sau F5 | Happy Path | High | `FLD-05` |
| AC-04 | **Given** bài `Đã xuất bản` ➔ **When** mở modal `Yêu cầu xóa bài viết`, thử gửi lý do trống rồi nhập lý do hợp lệ và F5 ➔ **Then** lý do trống hiện `MSG-01` và tự tắt khi gõ lại; gửi hợp lệ hiện `MSG-02`, khóa `Xóa` và đổi thành `Chờ duyệt xóa` sau F5 | Happy Path | High | `FLD-06`, `FLD-07`, `FLD-08`, `ST-03`, `BR-02`, `MSG-01`, `MSG-02` |
| AC-05 | **Given** `Author` đã đăng nhập ➔ **When** tìm từ khóa không khớp hoặc mở URL có `page=0` / `status=invalid` ➔ **Then** không lỗi; không khớp trả `0 bài viết` (`ST-02`), tham số biên về mặc định | Resilience | Medium | `FLD-01`, `FLD-02`, `ST-02` |
| AC-06 | **Given** danh sách có bài `Nháp` (`qa_...`) ➔ **When** bấm `Xóa` và xác nhận trên hộp thoại trình duyệt ➔ **Then** bài `Nháp` bị gỡ khỏi danh sách và tổng số bài giảm đi `1` | Happy Path | High | `FLD-06`, `BR-01` |

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Ký hiệu: `OBS-Anomaly` = nghi bug UI · `OBS-Legacy` = hành vi cũ ổn định · `AS` = chưa kiểm chứng thực tế · `[DOM-only]` = mới đọc từ mã trang, chưa chạy thực tế. Chi tiết kỹ thuật Dev & `TECH-01` xem tại [GOLDEN-SAMPLE-DOM-v1.0.md](./GOLDEN-SAMPLE-DOM-v1.0.md).)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| OBS-01 | OBS-Anomaly | **Thực tế:** Tìm từ khóa chứa `&` bị cắt cụt phần sau `&` — **Kỳ vọng:** Giữ nguyên đầy đủ từ khóa tìm kiếm. | `FLD-01 (nhánh ký tự &)` | Medium | Open |
| OBS-02 | OBS-Legacy | Tìm ra `0 bài viết` không hiện câu Empty State riêng, chỉ hiện bộ đếm `0 bài viết` và vùng trống. | `ST-02` | - | Confirmed |
| AS-01 | AS | Chưa kiểm chứng quyền truy cập `/author/articles` của vai trò `Viewer` (chưa có tài khoản `Viewer` trên Staging). | `§1.1` | - | Open |
| AS-02 | AS | Chưa kiểm chứng quy trình admin duyệt đơn `Chờ duyệt xóa` và gửi thông báo hậu xóa. | `BR-01 (nhánh Chờ duyệt xóa)` | - | Open |
| AS-03 | AS | Chưa xác nhận giới hạn độ dài ký tự phía máy chủ của ô `Lý do xóa`. | `FLD-07 (giới hạn máy chủ)` | - | Open |
