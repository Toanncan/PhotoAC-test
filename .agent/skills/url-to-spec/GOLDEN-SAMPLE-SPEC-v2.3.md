# Đặc tả chức năng: Quản lý danh sách tác phẩm đã đăng (Mẫu chuẩn v2.3)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-IAC-CREATOR-UPLOAD-LIST-SAMPLE |
| Template version | v2.3 |
| Spec version | 1.0 |
| Loại Spec | As-Is (URL Survey) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Approved-Baseline |
| Site / Môi trường / Viewport | Illust-AC (`ja-JP`) — Staging (`staging.ac-illust.example.com`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | QA01, 2026-12-10 — Legacy Baseline (không có ticket gốc) |
| DOM Companion | [GOLDEN-SAMPLE-DOM-v2.3.md](./GOLDEN-SAMPLE-DOM-v2.3.md) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-10 | QA01 | [content] Khởi tạo mẫu chuẩn vàng Lean v2.3 | Draft |
| 1.0 | 2026-12-10 | QA02 | [review] Kiểm chứng mù đạt chuẩn | Reviewed |
| 1.0 | 2026-12-10 | QALEAD01 | [review] Xác nhận Baseline hệ thống hiện hành | Approved-Baseline |

## 1. Tổng quan chức năng (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://staging.ac-illust.example.com/creator/upload_lst.php` |
| URL Route | `/creator/upload_lst.php` |
| Page Title / H1 & Header State | `<title>`: `投稿イラスト一覧｜イラストAC`; `<h1>`: `投稿イラスト一覧`; Header hiển thị tên tài khoản Creator và menu trái active tại `投稿イラスト一覧` |
| Role khảo sát | Creator, Guest |
| Survey Context | Tài khoản Creator có tổng `12` tác phẩm (`2` bài `審査中` gồm 1 mới đăng & 1 quá hạn, `10` bài bị từ chối, `0` bài `公開`); không có banner chiến dịch khóa tính năng |
| Tích hợp & Múi giờ nghiệp vụ | Đồng bộ trang công khai `/main/detail.php` và tải số liệu bất đồng bộ từ Design AC; ngày `投稿日` và ngưỡng thời hạn xóa tính theo `JST (UTC+9)` |
| Lưu ý tĩnh trên màn hình | `※毎日深夜に更新されます。` *(Số liệu lượt tải cập nhật mỗi đêm)* |
| Mục đích & Đường vào | Quản lý tác phẩm đã đăng (tìm kiếm, lọc, bật/tắt bán bản quyền, xóa/gửi đơn xóa); mở từ menu trái Creator ➔ `投稿イラスト一覧` |
| Ngoài phạm vi | Header/Footer chung, luồng tạo nhóm `関連イラスト` chi tiết |
| Chưa khảo sát | Direct URL của `Free` / `Premium` (`AS-01`), email hậu xóa (`AS-02`), session timeout (`AS-03`), lỗi server `set_sell_ex` (`AS-04`) |

### 1.1 Truy cập & Phân quyền (Access & Behavior Matrix)
| Hành vi / Thành phần | Guest | Downloader Free | Downloader Premium | Creator |
|---|---|---|---|---|
| Truy cập trực tiếp URL | Redirect tới `/creator/?back_url=%2Fcreator%2Fupload_lst.php` | Chưa kiểm chứng (`AS-01`) | Chưa kiểm chứng (`AS-01`) | Truy cập đầy đủ `投稿イラスト一覧` |
| Thao tác `編集` / `削除` | Không truy cập được | Chưa kiểm chứng (`AS-01`) | Chưa kiểm chứng (`AS-01`) | Hiển thị theo trạng thái & thời hạn (`BR-01`) |

### 1.2 Màn hình liên kết
| Trigger (FLD) | Màn đích (Doc ID hoặc URL) | Cách mở | Data truyền / Điều kiện | Hành vi Back / Cancel |
|---|---|---|---|---|
| `FLD-04` | `/creator/upload.php?mode=read&no=<id>` | Cùng tab | Truyền `no=<id>`; chỉ bật khi `審査中` | Back về danh sách, đóng panel lọc nếu đang mở |
| `FLD-05` | `/main/detail.php?id=<id>` | Tab mới | Truyền `id=<id>` | Đóng tab mới quay lại danh sách |

### 1.3 URL Query Parameters & Chế độ màn hình (Modes)
| Param / Mode | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên | Ảnh hưởng UI (FLD/ST) |
|---|---|---|---|---|
| `keywords` | Chuỗi tìm kiếm (tiêu đề, tag, `素材 ID` 8 số) | Rỗng | Rỗng hiển thị toàn bộ; không khớp hoặc toàn `\u3000` trả `0件` (`ST-02`) | Điền lại vào `FLD-01` |
| `sort` / `order` | `releasedate`, `dlrank`, `exlrank` / `desc`, `asc` | `-releasedate` / `desc` | Giá trị rác fallback về mặc định, không lỗi 500 | Cập nhật thứ tự danh sách |
| `limit` | `10`, `50`, `100`, `200` | `10` | `limit=0` / `limit=abc` fallback về `10`, không crash | Cập nhật số mục/trang & phân trang |
| `narrow` | Rỗng, `disp`, `-disp_reviewed`, `-disp_reviewing` | Rỗng | `narrow=invalid` fallback về toàn bộ danh sách, không lỗi 500 | Cập nhật danh sách |
| `page` | Số nguyên dương `>= 1` | `1` | `page=0` fallback về trang `1`; `page=999` giữ bộ đếm tổng nhưng danh sách trống | Cập nhật trang hiện tại |

- **State Preservation:** Đổi `keywords`, `sort`, `limit`, `narrow` đều giữ nguyên các tham số lọc còn lại và đặt lại về `page=1`.

## 2. Điều kiện tiên quyết & Testability (Preconditions & Test Data)
| Mục | Giá trị |
|---|---|
| Tài khoản/Role cần có | Tài khoản `Creator` trên Staging và phiên `Guest` (không cookie); `Free`/`Premium` chưa có trên host này (`AS-01`) |
| Trạng thái dữ liệu & Tài sản test | Tối thiểu `11` tác phẩm để kiểm tra phân trang mặc định `10`/trang; `1` bài `審査中` mới đăng (`qa_...`) cho xóa trực tiếp; `1` bài quá hạn cho modal `ST-03`. Lưu ý dữ liệu thế hệ cũ (trước 2020) có thể không có file `PNG` nhưng vẫn hiển thị badge `PNG` xám bình thường |
| Dữ liệu đã tạo/đổi khi khảo sát & Khôi phục | Tạo tác phẩm thử `qa_spec_20261210` rồi xóa trực tiếp (giữ nguyên tổng `12件 > 10`); bật/tắt `FLD-03` và đã khôi phục về trạng thái gốc trước khi kết thúc |
| Tác dụng phụ (email, thông báo, webhook) | Gửi đơn xóa qua modal `イラスト削除申請` ghi nhận hàng đợi admin và kích hoạt email khi duyệt (`AS-02`) |
| Testability, Blockers & Mutation Repeatability | Không có Google Vignette Ads/CAPTCHA với Creator; suite chạy `mode: 'serial'` do dùng chung tài khoản; bẫy `<label>` che `<input>` ở `FLD-03` (xem DOM Companion). **Repeatability:** Search/Filter = `Read-Only`; `FLD-03` toggle = `Reversible` (khôi phục trong `finally`); Xóa trực tiếp = `Self-Seeded` (tạo mới `qa_...` trước khi xóa); Gửi đơn xóa `FLD-08` = `Irreversible-Depleting` (mặc định `Manual-Only` trên CI nếu không mock API) |

## 3. Luồng chính & Trạng thái màn hình (User Flow & UI States)
**Happy Path** *(Chi tiết: `AC-02`, `AC-03`)*:
1. Creator mở `/creator/upload_lst.php`, hệ thống hiển thị danh sách tác phẩm (`登録日` giảm dần, `10` mục/trang).
2. Creator nhập từ khóa tại `FLD-01` và bấm `FLD-02` để lọc danh sách hoặc bật/tắt `FLD-03`.
3. Với bài quá thời hạn, Creator bấm `FLD-06` mở modal `ST-03`, nhập lý do tại `FLD-07` và bấm `FLD-08` gửi yêu cầu xóa.

| ID | Trạng thái cấp trang / Modal | Mô tả / Điều kiện xuất hiện |
|---|---|---|
| ST-01 | Initial Loaded State | Hiển thị heading `投稿イラスト一覧`, bộ đếm `<N>件`, lưu ý tĩnh, ô tìm kiếm trống và danh sách tác phẩm |
| ST-02 | Empty State (`0件`) | Lọc/tìm ra `0件`: ẩn danh sách thẻ và thanh phân trang, không có thông báo trống riêng `[OBS-01]` |
| ST-03 | Delete Request Modal Open | Modal `イラスト削除申請` mở khi bấm `FLD-06` trên bài quá hạn; đóng được qua `×`, click nền mờ và `ESC` (mở lại tự xóa trắng `FLD-07`) |
| ST-04 | Delete Request Submitted | Sau khi bấm `FLD-08` hợp lệ: ẩn form trong modal, hiện `MSG-02` và khóa tương tác nút `FLD-06` của tác phẩm đó |

### 3.1 Hành vi cấp trang (Page-level Behavior)
| Hành vi | Kết quả quan sát | Ref (AC/AS) |
|---|---|---|
| Reload (F5) | Ở trạng thái đọc: giữ nguyên query params trên URL và giữ trạng thái đã lưu của `FLD-03` | `AC-03` |
| Browser Back / Forward | Khôi phục đúng URL và danh sách trang trước đó | `AC-03` |
| Double-click / Double-submit | Nút `FLD-08` (`申請`) chuyển `disabled` ngay sau lần bấm đầu tiên | `AC-04` |

## 4. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
### 4.1 Thành phần tương tác
*(Ký hiệu: `len`=độ dài, `trim`=cắt khoảng trắng, `on`=thời điểm kiểm tra, `block-input`=chặn gõ vượt, `clear-on-err`=xóa khi lỗi, `recover`=thời điểm tắt lỗi.)*

| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| FLD-01 | `タイトル、またはタグ、ID を入力してください。` *(Ô tìm kiếm)* | Text Input | N | Trống | `trim:N; fullwidth:allow; on:submit; block-input:N`; UI không đặt `maxlength`; nhấn `Enter` kích hoạt tìm kiếm |
| FLD-02 | Nút kính lúp tìm kiếm *(Search)* | Button | - | Enabled | Click gửi query `keywords` và đặt lại `page=1` |
| FLD-03 | `ライセンス販売設定` (`販売する` / `販売しない`) *(Bật/tắt bán giấy phép)* | Toggle Checkbox | N | Theo trạng thái lưu | Click đổi nhãn ngay và lưu bất đồng bộ (`§A`); nhánh lỗi server `[DOM-only]` (`AS-04`) |
| FLD-04 | `編集` *(Chỉnh sửa)* | Link | - | Chỉ hiện khi `審査中` | Mở cùng tab sang màn sửa tác phẩm (`BR-01`) |
| FLD-05 | `公開ページ` *(Trang công khai)* | Link | - | Luôn hiện | Mở trang chi tiết tác phẩm ở tab mới |
| FLD-06 | `削除` *(Xóa)* | Action Link | - | Luôn hiện (đổi nhãn tĩnh sau gửi đơn) | Xóa trực tiếp nếu mới đăng; mở modal `ST-03` nếu quá hạn (`BR-01`) |
| FLD-07 | `■イラストの削除理由をご入力ください。` *(Lý do xóa)* | Textarea | Y | Trống *(trong `ST-03`)* | `len:1-500; trim:Y; fullwidth:allow; on:submit; block-input:N; recover:input`; UI không đặt `maxlength`, Server cắt ở `500` ký tự `[OBS-02]` |
| FLD-08 | `申請` *(Gửi yêu cầu xóa)* | Submit Button | - | Enabled *(trong `ST-03`)* | Validate client `FLD-07`; hợp lệ sẽ khóa tạm nút và gửi đơn (`§A`) |

### 4.2 Cột dữ liệu & Vùng chỉ đọc
| ID | Tên trường / Cột gốc | Kiểu dữ liệu | Sort | Format | Vị trí & Ghi chú |
|---|---|---|---|---|---|
| FLD-09 | `投稿日` | Date | Y | `YYYY.MM.DD` | Bảng metadata trên card; sắp xếp qua `登録日` |
| FLD-10 | `素材 ID` | Integer | N | 8 chữ số | Bảng metadata trên card; dùng tìm chính xác tại `FLD-01` |
| FLD-11 | `タイトル` | Text | N | Chuỗi gốc tiếng Nhật | Bảng metadata trên card và trường đối chiếu trong `ST-03` |

**Hành vi danh sách (List Controls):**
- **Default sort:** `登録日` giảm dần (`-releasedate`, `order=desc`).
- **Pagination / Page size:** Mặc định `10` mục/trang (`10`/`50`/`100`/`200`), ẩn thanh phân trang khi `Total <= limit` hoặc `0件`.
- **Filter / Search & State Preservation:** Tìm qua `FLD-01`/`FLD-02` kết hợp bộ lọc; mọi thay đổi giữ điều kiện khác và reset `page=1`.
- **Empty state:** Hiển thị `0件`, ẩn danh sách thẻ và thanh phân trang (`ST-02`).

### 4.3 Dữ liệu Biên & Edge Cases Đặc Biệt
| FLD | Nhóm điều kiện | Giá trị hợp lệ (ví dụ giả) | Giá trị biên / Đặc biệt (ví dụ giả) | Kết quả / Thông báo (MSG/ST) |
|---|---|---|---|---|
| FLD-01 | Tìm kiếm không khớp / toàn full-width space | `qa_spec_sample`, `12345678` | `zzzz_none_999`, `　　` (`\u3000`) | Khớp hiển thị `ST-01`; không khớp hoặc toàn `\u3000` trả `ST-02` (`0件`) |
| FLD-07 | Độ dài biên `500` vs `501` ký tự | `あ` lặp `500` lần | `あ` lặp `501` lần | `500` ký tự: gửi thành công `MSG-02`; `501` ký tự: **Hiện tại `[OBS-02]`:** Server âm thầm cắt còn 500 ký tự không báo lỗi / **Kỳ vọng chuẩn:** Chặn nhập hoặc báo lỗi vượt 500 ký tự |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref (FLD/ST) |
|---|---|---|
| BR-01 | **Ma trận hiển thị hành động theo Trạng thái × Thời hạn:** Xem bảng quyết định ngay bên dưới. | `FLD-04`, `FLD-05`, `FLD-06`, `ST-03` |
| BR-02 | **Validation Order & Error Presentation (`ST-03`):** Bấm `FLD-08` kiểm tra bắt buộc `FLD-07` ở Client trước (rỗng/toàn khoảng trắng hiện lỗi inline `MSG-01` ngay dưới ô nhập, sửa có ký tự tự tắt lỗi ngay); hợp lệ mới khóa nút và gửi Server. | `FLD-07`, `FLD-08`, `ST-03` |

**Decision Table — Hành động theo Trạng thái × Thời hạn (`BR-01`):**
| Trạng thái tác phẩm | Thời hạn đăng | `編集` (`FLD-04`) | `削除` (`FLD-06`) | `公開ページ` (`FLD-05`) |
|---|---|---|---|---|
| `審査中` | Trong thời hạn | Hiện | Xóa trực tiếp | Hiện |
| `審査中` | Quá thời hạn | Hiện | Mở modal `ST-03` | Hiện |
| `公開` / Bị từ chối | Quá thời hạn | Ẩn | Mở modal `ST-03` | Hiện |

## 6. Danh mục thông báo (Message Catalog)
| ID | Ref (FLD/BR/ST) | Điều kiện kích hoạt | Text nguyên văn | Loại | Nguồn (Client/Server) | Vị trí hiển thị |
|---|---|---|---|---|---|---|
| MSG-01 | `FLD-07` | Bấm `FLD-08` khi `FLD-07` trống hoặc chỉ chứa khoảng trắng | `削除理由は必須です。` | Inline | Client | Ngay dưới ô nhập `FLD-07` |
| MSG-02 | `FLD-08`, `ST-04` | Gửi đơn xóa nhận phản hồi thành công từ server | `イラスト削除申請を受け付けました。` | Success | Server | Bên trong modal `ST-03` |
| MSG-03 | `FLD-03` | `[DOM-only]` (`AS-04`) Server trả lỗi khi lưu `ライセンス販売設定` | `Nội dung lỗi trả về từ server` *(động)* | Native | Server | Hộp thoại cảnh báo trình duyệt |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản nghiệm thu (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| AC-01 | **Given** `Guest` chưa đăng nhập ➔ **When** mở trực tiếp `/creator/upload_lst.php` ➔ **Then** chuyển hướng sang trang đăng nhập Creator kèm `back_url` | Auth | High | `ST-01` |
| AC-02 | **Given** Creator có tác phẩm quá thời hạn ➔ **When** bấm `FLD-06` mở `ST-03`, nhập lý do hợp lệ vào `FLD-07` và bấm `FLD-08` ➔ **Then** chuyển sang `ST-04` hiện `MSG-02` và khóa nút `FLD-06` | Happy Path | High | `FLD-06`, `FLD-07`, `FLD-08`, `BR-01`, `ST-03`, `ST-04`, `MSG-02` |
| AC-03 | **Given** Creator đã tìm từ khóa hợp lệ và bật/tắt `FLD-03` ➔ **When** nhấn `F5` Reload rồi bấm `Browser Back` ➔ **Then** `F5` giữ nguyên bộ lọc & trạng thái `FLD-03`; `Back` khôi phục URL trước đó | Resilience | Medium | `FLD-01`, `FLD-02`, `FLD-03`, `ST-01` |
| AC-04 | **Given** Creator đã nhập lý do hợp lệ ở `ST-03` ➔ **When** click đúp liên tiếp vào `FLD-08` ➔ **Then** `FLD-08` khóa `disabled` sau lần bấm đầu và chỉ gửi 1 yêu cầu | Resilience | Medium | `FLD-08`, `ST-03`, `ST-04` |
| AC-05 | **Given** Creator có tác phẩm `審査中` ➔ **When** bấm `FLD-04` (`編集`) ➔ **Then** chuyển cùng tab sang `/creator/upload.php?mode=read&no=<id>` | Cross-Screen | Medium | `FLD-04`, `BR-01` |

## 8. Điểm cần xác nhận (Open Issues)
| ID | Loại | Nội dung | Vì sao cần xác nhận | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|---|
| OBS-01 | OBS-Legacy | Khi tìm ra `0件` không hiển thị câu thông báo Empty State riêng mà chỉ hiện số `0件` và vùng trống. | UX cũ ổn định lâu năm; đã chốt làm Regression Baseline tại `ST-02`. | `ST-02` | - | Resolved |
| OBS-02 | OBS-Anomaly | **Actual (UI):** Nhập lý do xóa vượt 500 ký tự không bị chặn trên UI nhưng bị cắt còn 500 ký tự không báo lỗi sau khi gửi — **Expected:** Chặn nhập hoặc báo lỗi vượt 500 ký tự. *(Kỹ thuật cho Dev: textarea không có `maxlength`, `theme_delrequest.php` cắt ở 500 ký tự.)* | UI và Server lệch nhau khi đối chiếu Hybrid; cần Dev xác nhận kế hoạch sửa. | `FLD-07 (nhánh >500 ký tự)` | Medium | Open |
| AS-01 | AS | Chưa kiểm chứng hành vi khi tài khoản `Free` / `Premium` truy cập trực tiếp `/creator/upload_lst.php`. | Chưa có tài khoản Downloader trên host khảo sát. | `§1.1` | - | Open |
| AS-02 | AS | Chưa kiểm chứng nội dung email xác nhận gửi Creator sau khi admin duyệt xóa. | Nằm ngoài quan sát UI trực tiếp. | `§2` | - | Open |
| AS-03 | AS | Chưa kiểm chứng hành vi khi phiên đăng nhập hết hạn giữa lúc thao tác AJAX/modal. | Không hủy cookie giữa phiên khảo sát. | `§3.1` | - | Open |
| AS-04 | AS | Chưa kích hoạt được nhánh phản hồi lỗi `status === "error"` của `set_sell_ex.php` (`MSG-03` `[DOM-only]`). | Chỉ thấy handler `alert` trong JS tĩnh. | `MSG-03` | - | Open |

## A. Event → System Response (Mutation / AJAX / Download / Redirect)
| Trigger (FLD) | Phản hồi UI | Network | Giữ sau reload? | Tác động dữ liệu & Repeatability |
|---|---|---|---|---|
| `FLD-03` | Đổi nhãn `販売する` ⇄ `販売しない` ngay lập tức (lỗi server `[DOM-only]` `MSG-03`) | `POST /creator/ajax/set_sell_ex.php` (`200 OK`) | Có | Đổi cờ bán bản quyền — **`Reversible`** |
| `FLD-06` *(mới đăng)* | Xóa trực tiếp và tải lại danh sách giảm `<N>件` | `GET /creator/upload_lst.php?mode=del&no=<id>` (`302`/`200`) | Có | Xóa vĩnh viễn tác phẩm — **`Self-Seeded`** *(upload `qa_` rồi xóa)* |
| `FLD-06` *(quá hạn)* | Mở modal `ST-03` nạp thông tin đối chiếu tác phẩm | `GET /creator/theme_delrequest.php?no=<id>` (`200 OK`) | Không | Chỉ đọc — **`Read-Only`** |
| `FLD-08` | Khóa nút `申請`, ẩn form, hiện `MSG-02` (`ST-04`) và khóa `FLD-06` | `POST /creator/theme_delrequest.php` (`200 OK`) | Có | Tạo đơn xóa chờ admin (`AS-02`) — **`Irreversible-Depleting`** |

## C. Vòng đời trạng thái dữ liệu (Data State Lifecycle)
| Từ trạng thái | Sự kiện/Điều kiện | Sang trạng thái | Hành động cho phép (tại trạng thái đích) |
|---|---|---|---|
| Mới đăng | Creator hoàn tất đăng tải | `審査中` *(mới đăng)* | `編集`, `削除` (trực tiếp), `公開ページ`, bật/tắt `ライセンス販売設定` |
| `審査中` *(mới đăng)* | Creator xóa trực tiếp | Đã xóa | Không còn trên danh sách |
| `審査中` | Kiểm duyệt phê duyệt / từ chối | `公開` / Bị từ chối | `削除` (qua modal nếu quá hạn), `公開ページ`, bật/tắt `ライセンス販売設定` *(ẩn `編集`)* |
| Quá thời hạn | Creator gửi đơn xóa (`FLD-08`) | `削除申請済` | Khóa nút `削除`, giữ nguyên xem & bật/tắt `ライセンス販売設定` |
