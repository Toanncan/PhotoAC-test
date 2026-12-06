# Đặc tả chức năng: Quản lý & Danh sách tác phẩm đã đăng (Creator Upload List)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/creator/upload_lst.php`
- **URL Route & Query Params:** `/creator/upload_lst.php` (Query Params: `limit`, `keywords`, `sort`, `narrow`, `ntagsec`, `tags50over`, `order`, `page`)
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — `Creator` (Tài khoản đang đăng nhập: `イラストレーター` / `Rosyさん`) và kiểm tra chuyển hướng với `Guest`
- **Mục đích chức năng:** Cho phép Creator tra cứu, tìm kiếm, sắp xếp, lọc theo trạng thái duyệt, bật/tắt bán bản quyền thương mại (Extra License), thêm vào nhóm liên kết (`関連イラスト`), điều hướng sang chỉnh sửa (`編集`) hoặc xóa/gửi yêu cầu xóa tác phẩm đã đăng.
- **Màn hình liên kết (Data Continuity / Action Routes):**
  - `/creator/upload.php?mode=read&no=<id>` (`イラストデータの編集`) — Mở khi bấm `編集` ở tác phẩm đang `審査中`.
  - `/main/detail.php?id=<id>` — Trang công khai của tác phẩm khi bấm `公開ページ`.
  - `/creator/upload.php` — Màn hình đăng tải tác phẩm mới (dữ liệu mới đăng sẽ hiển thị tại đây với trạng thái `審査中`).
- **Đối tượng sử dụng (User Role):** Chỉ dành cho tài khoản **Creator** đã đăng nhập.

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Downloader (Free / Premium) | Creator |
|---|---|---|---|
| **Truy cập `/creator/upload_lst.php`** | Chuyển hướng tới `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`イラストAC　イラストレーター　ログイン`) | `[Assumption / Cần xác nhận với PO/Dev: Bị chặn hoặc chuyển hướng sang trang đăng nhập/đăng ký Creator]` | ✅ Truy cập đầy đủ màn hình `投稿イラスト一覧` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path (Tra cứu & Quản lý):**
  1. Creator truy cập `/creator/upload_lst.php`.
  2. Hệ thống hiển thị tổng số tác phẩm (`<N>件`), thanh tìm kiếm (`#keywords`), bộ lọc/sắp xếp (`並べ替え`, `降順▼`) và danh sách tác phẩm theo phân trang (mặc định 10 mục/trang).
  3. Creator nhập từ khóa/tag/ID vào `#keywords` và bấm nút tìm kiếm (hoặc chọn tùy chọn trong bảng `並べ替え` rồi click ra ngoài / bấm lại `並べ替え`, hoặc bấm nút `降順▼` để đảo chiều).
  4. Trang tải lại với Query Params tương ứng và hiển thị kết quả khớp điều kiện.
  5. Từ từng item, Creator có thể: bấm `編集` (với tác phẩm `審査中`), bấm `削除` (xóa trực tiếp với `審査中`/từ chối hoặc mở `#delReqModal` với tác phẩm đã công khai), bật/tắt `販売する`, hoặc bấm `公開ページ`.

- **Các trạng thái giao diện:**
  - *Initial State:*
    - Heading `投稿イラスト一覧`, bộ đếm tổng số (`12件`), 3 dòng lưu ý cập nhật/thống kê/thumbnail (`※毎日深夜に更新されます。`, `※ダウンロードのファイルタイプ別の数字は2018年1月1日以降の集計結果です。`, `※素材のサムネイルが正常に表示されるまで、数時間かかる場合がございます。投稿には影響ございませんのでご了承ください。`).
    - Thanh công cụ hiển thị ô input `#keywords` (trống), nút `並べ替え` (panel `#jq-search-setting-area` đóng mặc định; mặc định chọn `登録日`, `1ページあたり 10`, `公開／非公開すべて`), nút đảo chiều `降順▼` (`value="desc"`), nút `新しい関連イラストを追加する` và link `関連イラストとは`.
    - Dưới danh sách hiển thị phân trang (`1`, `2`, mũi tên) và dòng tóm tắt `全12件中1 - 10件` (khi có > 10 mục).
  - *Empty State (0 kết quả):*
    - Khi lọc hoặc tìm kiếm không có tác phẩm phù hợp (VD: `narrow=disp` khi chưa có bài công khai, hoặc từ khóa không tồn tại): bộ đếm hiển thị `0件`, không render danh sách card/table tác phẩm và ẩn thanh phân trang (không có dòng thông báo lỗi riêng).
  - *Item Status States (3 trạng thái tác phẩm quan sát thực tế):*
    - **Đang chờ duyệt (`審査中`):** Hiển thị alert `現在、この作品は「審査中」ため、非公開となっております。`. Có đầy đủ 3 link: `編集` (`./upload.php?mode=read&no=<id>`), `削除` (`?mode=del&no=<id>`), `公開ページ` (`/main/detail.php?id=<id>`).
    - **Đã công khai (Published):** Không có alert từ chối/chờ duyệt; không có link `編集`; link `削除` mở modal **`#delReqModal`** (`イラスト削除申請`).
    - **Bị từ chối / Không duyệt (`その他の理由` / `データに不備がある`):** Hiển thị alert `現在、この作品は「<Lý do>」ため、非公開となっております。` kèm link `非公開理由` (`https://help.freebie-ac.jp/detail/28`) và text `公開をご希望の場合は、新規ご投稿お願いします。`. Không có link `編集`; link `削除` trỏ tới `?mode=del&no=<id>`.
  - *Validation / Error State (Modal `#delReqModal`):*
    - Khi mở `#delReqModal` và để trống textarea `reason` rồi bấm `申請`: hiển thị lỗi inline `<small class="text-danger mt-1">削除理由は必須です。</small>` và không gửi request lên server.
  - *Success State (Modal `#delReqModal`):*
    - Khi nhập lý do hợp lệ và bấm `申請` (`POST /creator/theme_delrequest.php`): ẩn `#content-del`, hiển thị thông báo `#notify-success`: `イラスト削除申請を受け付けました。`, đồng thời vô hiệu hóa tương tác click (`pointer-events: none`) trên nút `削除` của tác phẩm đó.

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Thanh công cụ Tìm kiếm, Sắp xếp & Lọc (`#jq-search-form` & `#jq-search-setting-area`)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Ô tìm kiếm** (`#keywords`, `name="keywords"`) | Text Input + Search Button (`button[type="submit"]`) | N | Trống.<br>Placeholder: `タイトル、またはタグ、ID を入力してください。` | Hỗ trợ tìm theo tiêu đề (`タイトル`), thẻ (`タグ`) hoặc mã tác phẩm (`素材 ID`). Khi bấm nút kính lúp/Enter hoặc khi apply panel `並べ替え`, giá trị được truyền qua query param `keywords=`. |
| 2 | **Nút mở bảng lọc** (`並べ替え`, `.jq-search-setting-btn`) | Dropdown Toggle | - | Đóng (`#jq-search-setting-area` ẩn) | Click để mở/đóng panel cài đặt. Nếu có thay đổi tùy chọn bên trong rồi click đóng hoặc click ra ngoài vùng panel, hệ thống tự động gọi `updateRecords()` để tải lại trang theo Query Params mới. |
| 3 | **Sắp xếp theo** (`name="name_sort"`) | Radio Group (8 options) | - | Mặc định: `登録日` (`releasedate`) | **8 tiêu chí:** `登録日`, `ダウンロード数`, `前日ダウンロード数`, `英語版サイト・ダウンロード数`, `英語版サイト・前日ダウンロード数`, `デザインAC・ダウンロード数`, `デザインAC・前日ダウンロード数`, `ライセンス販売の多い順` (`exlrank`). Khi chọn `exlrank`, chiều sắp xếp tự động đặt về `desc` (`sort=exlrank`). |
| 4 | **Chiều sắp xếp** (`button[name="order"]`, `.order-select-data`) | Toggle Button | - | `降順▼` (`value="desc"`) | Click để đảo giữa `降順▼` (`order=desc`) và `昇順▲` (`order=asc`) và tự reload trang. Lưu ý: với `releasedate`, `desc` truyền `sort=-releasedate` còn `asc` truyền `sort=releasedate`; các tiêu chí rank khác ngược lại (`desc` ➔ `<name>`, `asc` ➔ `-<name>`). |
| 5 | **Số lượng hiển thị/trang** (`name="limit"`) | Radio Group (4 options) | - | `10` | Options: `10`, `50`, `100`, `200` (truyền qua `limit=`). |
| 6 | **Trạng thái hiển thị** (`name="narrow"`) | Radio Group (4 options) | - | `公開／非公開すべて` (`""`) | Options: `公開／非公開すべて` (`""`), `公開のみ` (`disp`), `非公開のみ` (`-disp_reviewed`), `再審査中のみ` (`-disp_reviewing`). |
| 7 | **新しい関連イラストを追加する** | Button | - | Enabled | Mở modal `#formCreateThemeModal` (`新しい関連イラストを追加する`) để tạo nhóm theme mới. |

### 3.2. Thông tin & Hành động trên mỗi Tác phẩm

| STT | Thành phần / Nhãn gốc trên UI | Loại | Hành vi & Quy tắc |
|---|---|---|---|
| 1 | **Thumbnail & Thông số thống kê** | Image + Collapsible Stats | Hiển thị ảnh thumbnail (`alt="<ID>"`), nút `イラストレーター一覧ページに使用` (`?mode=update_profile_image&prof_illust_id=<id>`), cùng các mục thống kê: `総ダウンロード`, `前日ダウンロード`, `英語版サイト前日ダウンロード`, `デザインAC前日ダウンロード`, `ライセンス販売`, `NICE`, và accordion `この素材をダウンロード`. |
| 2 | **Bảng Metadata tác phẩm** | Table | Hiển thị: `投稿日` (`YYYY.MM.DD`), `素材 ID`, `タイトル`, `投稿データ` (badges `JPEG` / `AI` / `EPS` / `PNG`), `タグ`, `カテゴリー`, `コメント`. |
| 3 | **ライセンス販売設定** (`#ex-setting-<id>`) | Checkbox (`販売する` / `販売しない`) | Tick/bỏ tick để bật (`1`) hoặc tắt (`0`) trạng thái bán Extra License; gọi `POST /creator/ajax/set_sell_ex.php` (`mode=settingexflg`). |
| 4 | **関連イラスト設定** | Dropdown / Trigger | Chọn tối đa 5 theme liên kết (`POST /creator/theme.php?mode=settheme` / `deltheme`). Nếu chưa tạo theme nào, khi bấm mở sẽ hiện `alert("新しい関連イラストを追加してください。")`. |
| 5 | **Link hành động (`編集` / `削除` / `公開ページ`)** | Action Links | - `編集` (`./upload.php?mode=read&no=<id>`): Chỉ hiển thị khi tác phẩm ở trạng thái `審査中`.<br>- `削除`: Ở tác phẩm `審査中`/từ chối trỏ tới `?mode=del&no=<id>`; ở tác phẩm đã công khai (`a.del-request`, `#del-id-<id>`) mở modal `#delReqModal`.<br>- `公開ページ`: Trỏ tới `/main/detail.php?id=<id>`. |

### 3.3. Modal Yêu cầu xóa tác phẩm đã công khai (`#delReqModal`)

| STT | Trường / Thành phần | Loại | Bắt buộc (Y/N/-) | Hành vi |
|---|---|---|---|---|
| 1 | **Thông tin đối chiếu tác phẩm** | Readonly Display | - | Khi mở modal, gọi `GET /creator/theme_delrequest.php?no=<id>` để nạp `#del-thumb_path`, `#del-title`, `#del-filename`, `#del-regist-date`, `#del-update-date`, `#del-free-word`, `#del-cate_ans`. |
| 2 | **Lý do xóa** (`textarea[name="reason"]`) | Textarea | **Y** | Bỏ trống khi bấm `申請` sẽ báo lỗi inline `削除理由は必須です。`. |
| 3 | **Nút `申請` / Nút `×`** | Submit / Close | - | `×` (`#close`) đóng modal không gửi request; `申請` gửi `POST /creator/theme_delrequest.php`, hiện `イラスト削除申請を受け付けました。` và khóa click nút `削除` của item. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Phân quyền hành động theo Trạng thái duyệt của tác phẩm:**
  - Tác phẩm `審査中`: Cho phép chỉnh sửa metadata qua `編集` (`./upload.php?mode=read&no=<id>`) và xóa trực tiếp qua `?mode=del&no=<id>`.
  - Tác phẩm đã công khai (`公開`): Không có nút `編集`; xóa phải gửi yêu cầu kèm lý do qua modal `#delReqModal`.
  - Tác phẩm bị từ chối (`その他の理由` / `データに不備がある`): Không có nút `編集` (UI nhắc `公開をご希望の場合は、新規ご投稿お願いします。`); có link `削除` (`?mode=del&no=<id>`).
- **Quy tắc đồng bộ Filter / Sort / Search:**
  - Chọn radio trong `#jq-search-setting-area` chưa reload ngay; trang chỉ reload khi người dùng đóng panel hoặc click ra ngoài vùng panel (chống reload nhiều lần khi chọn nhiều tiêu chí).
  - Đổi chiều `降順▼` / `昇順▲` sẽ tải lại trang ngay lập tức và đảo dấu `-` của tham số `sort` (trừ `exlrank` luôn là `exlrank`).
- **Quy tắc xóa trực tiếp (`?mode=del&no=<id>`):** `[Assumption / Cần xác nhận với PO/Dev: Khi bấm link 削除 (?mode=del&no=<id>) trên tác phẩm 審査中 hoặc bị từ chối, hệ thống xóa ngay sau GET hay có hộp thoại xác nhận trước khi xóa và hiển thị thông báo gì sau khi xóa.]`

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `GET /creator/upload_lst.php?...` — Tải/lọc/sắp xếp/tìm kiếm/phân trang danh sách tác phẩm.
  - `GET /creator/theme_delrequest.php?no=<id>` (`200 OK`) — Lấy thông tin tác phẩm hiển thị trong modal `#delReqModal`.
  - `POST /creator/theme_delrequest.php` — Gửi yêu cầu xóa tác phẩm đã công khai (`del-id`, `title`, `reason`).
  - `POST /creator/ajax/set_sell_ex.php` — Bật/tắt `販売する` (`mode=settingexflg`, `data_id`, `sell_exl_flg`).
  - `POST /creator/theme.php?mode=settheme` / `deltheme` — Gắn hoặc gỡ `関連イラスト`.
- **Console / Network bất thường:** Không ghi nhận lỗi JS/HTTP từ các chức năng quản lý danh sách (chỉ có lỗi widget/cross-origin ngoài như `karte.io` 503 và `pinnedpost.php` CORS).
- **Lưu ý DOM:** Phần tử bảng radio trong `#jq-search-setting-area` nằm trong DOM phía trên danh sách item; cần scope đúng vào vùng danh sách tác phẩm hoặc theo `table` của từng item khi định vị.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Phân quyền truy cập URL `/creator/upload_lst.php`):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`).
  - **When:** Truy cập trực tiếp URL `/creator/upload_lst.php`.
  - **Then:** Chuyển hướng về `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`イラストAC　イラストレーター　ログイン`).

- **AC-02 (Hiển thị danh sách, bộ đếm & 3 trạng thái tác phẩm):**
  - **Given:** Creator đã đăng nhập và có các tác phẩm ở nhiều trạng thái.
  - **When:** Mở `/creator/upload_lst.php`.
  - **Then:** Hiển thị tổng số `N件`, phân trang (`全N件中1 - 10件` nếu >10 mục), đầy đủ thông tin metadata và hiển thị đúng bộ nút hành động tương ứng với trạng thái (`編集` chỉ có ở `審査中`; `#delReqModal` ở bài công khai).

- **AC-03 (Tìm kiếm theo từ khóa/ID & Empty State):**
  - **Given:** Creator đang ở `/creator/upload_lst.php`.
  - **When:** Nhập từ khóa hoặc ID tồn tại (VD: `28091362`) rồi tìm kiếm; sau đó nhập từ khóa không tồn tại.
  - **Then:** Với ID tồn tại, URL cập nhật `keywords=28091362` và hiển thị đúng `1件`; với từ khóa không tồn tại, hiển thị `0件` và không có card tác phẩm nào.

- **AC-04 (Sắp xếp, Lọc trạng thái & Số lượng hiển thị trong `並べ替え`):**
  - **Given:** Creator đang ở `/creator/upload_lst.php`.
  - **When:** Mở `並べ替え`, chọn tiêu chí `name_sort` / `limit` / `narrow` rồi đóng panel; hoặc bấm nút `降順▼`.
  - **Then:** URL cập nhật đúng các query params (`limit`, `sort`, `narrow`, `order`), nút chiều đổi sang `昇順▲` khi đảo chiều và danh sách tải lại tương ứng.

- **AC-05 (Validation & Gửi yêu cầu xóa tại `#delReqModal`):**
  - **Given:** Creator bấm `削除` ở một tác phẩm đã công khai để mở `#delReqModal`.
  - **When:** Bỏ trống lý do và bấm `申請`; sau đó nhập lý do hợp lệ và bấm `申請`.
  - **Then:** Khi trống lý do báo lỗi inline `削除理由は必須です。`; khi có lý do gửi `POST /creator/theme_delrequest.php`, hiển thị `イラスト削除申請を受け付けました。` và khóa tương tác nút `削除` của tác phẩm đó.

- **AC-06 (Bật/tắt bán bản quyền thương mại `ライセンス販売設定`):**
  - **Given:** Creator đang xem một tác phẩm trên `/creator/upload_lst.php`.
  - **When:** Tick/bỏ tick checkbox `販売する`.
  - **Then:** Trạng thái chữ đổi giữa `販売する` và `販売しない`, đồng thời gọi `POST /creator/ajax/set_sell_ex.php`.
