# Đặc tả chức năng: Quản lý & Danh sách tác phẩm đã đăng (Creator Upload List)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/creator/upload_lst.php`
- **URL Route & Query Params:** `/creator/upload_lst.php`
  - Query Params hỗ trợ: `limit`, `keywords`, `sort`, `narrow`, `ntagsec`, `tags50over`, `order`, `page`
- **Ứng dụng / Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`, môi trường Staging, Desktop `1920x1080`) — `Creator` (Tài khoản đang đăng nhập: `イラストレーター` / `Rosyさん`) và kiểm tra chuyển hướng với `Guest`
- **Mục đích chức năng:** Cho phép Creator theo dõi toàn bộ tác phẩm đã tải lên (`投稿イラスト一覧`), tìm kiếm theo tiêu đề/tag/ID, sắp xếp và lọc theo trạng thái kiểm duyệt, xem số liệu thống kê lượt tải & bản quyền thương mại, tải lại file gốc đã đăng, bật/tắt bán giấy phép thương mại (`ライセンス販売設定`), gán/tạo nhóm tác phẩm liên kết (`関連イラスト`), điều hướng chỉnh sửa (`編集`), mở trang chi tiết công khai (`公開ページ`), hoặc xóa/gửi yêu cầu xóa tác phẩm (`削除`).
- **Màn hình liên kết (Data Continuity / Action Routes):**
  - `/creator/upload.php` — Màn hình đăng tác phẩm mới (`イラストを投稿する`); tác phẩm mới đăng xuất hiện đầu danh sách tại đây với trạng thái `審査中`.
  - `./upload.php?mode=read&no=<id>` — Màn hình chỉnh sửa tác phẩm (`編集`), chỉ mở được với tác phẩm đang ở trạng thái `審査中`.
  - `/main/detail.php?id=<id>` (`target="_blank"`) — Trang công khai của tác phẩm (`公開ページ`).
  - `/creator/theme.php` — Trang quản lý danh sách nhóm `関連イラストの管理` (truy cập từ menu trái).
  - `/main/extra_license_terms.php` (`target="_blank"`) — Điều khoản giấy phép thương mại (`商品化ライセンス利用規約`, mở từ popover hướng dẫn).
  - `https://help.freebie-ac.jp/detail/28` (`target="_blank"`) — Trang giải thích lý do không duyệt (`非公開理由`).
  - `http://blog.acworks.co.jp/?p=3358` (`target="_blank"`) — Bài hướng dẫn `関連イラストとは`.
- **Đối tượng sử dụng (User Role):** Chỉ dành cho tài khoản **Creator** đã đăng nhập.

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Downloader (Free / Premium) | Creator |
|---|---|---|---|
| **Truy cập `/creator/upload_lst.php`** | Chuyển hướng tới `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`イラストAC　イラストレーター　ログイン`) | `[Assumption / Cần xác nhận với PO/Dev: Bị chặn hoặc chuyển hướng sang trang đăng nhập/đăng ký Creator]` | ✅ Truy cập đầy đủ màn hình `投稿イラスト一覧` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path (Tra cứu, Lọc & Quản lý tác phẩm):**
  1. Creator truy cập `/creator/upload_lst.php`.
  2. Hệ thống hiển thị tiêu đề `投稿イラスト一覧`, bộ đếm tổng số (`<N>件`), 3 dòng lưu ý hệ thống (`※...`), thanh tìm kiếm/lọc/sắp xếp, nút tạo `関連イラスト` và danh sách tác phẩm theo phân trang (mặc định `10` mục/trang, sắp xếp theo `登録日` giảm dần `降順▼`).
  3. Creator nhập từ khóa/tag/ID vào `#keywords` và bấm nút kính lúp hoặc nhấn `Enter` để lọc theo từ khóa.
  4. Creator bấm `並べ替え` để mở panel `#jq-search-setting-area`:
     - Chọn một tiêu chí trong `ページ順` (`name_sort`): trang tải lại **ngay lập tức** và quay về trang 1.
     - Chọn `1ページあたり` (`limit`) hoặc `状態` (`narrow`): lựa chọn chỉ được áp dụng và tải lại trang khi đóng panel (bấm lại `並べ替え` hoặc click ra ngoài vùng panel).
     - Bấm nút `降順▼` / `昇順▲` để đảo chiều sắp xếp ngay lập tức.
  5. Trên từng tác phẩm, Creator có thể mở rộng thống kê lượt tải (`▼`), mở accordion `この素材をダウンロード ▼` để tải lại file gốc, bật/tắt checkbox `販売する`/`販売しない`, thêm vào `関連イラスト`, mở `公開ページ`, bấm `編集` (với bài `審査中`), hoặc bấm `削除` (xóa trực tiếp với bài mới đăng, hoặc mở modal `#delReqModal` để gửi đơn yêu cầu xóa với bài đã quá thời hạn).

- **Các trạng thái giao diện:**
  - *Initial State:*
    - Heading `h1`: `投稿イラスト一覧`, nhãn `投稿イラスト` và bộ đếm `<N>件` (thực tế khảo sát: `12件`).
    - 3 dòng thông báo lưu ý:
      - `※毎日深夜に更新されます。`
      - `※ダウンロードのファイルタイプ別の数字は2018年1月1日以降の集計結果です。`
      - `※素材のサムネイルが正常に表示されるまで、数時間かかる場合がございます。投稿には影響ございませんのでご了承ください。`
    - Ô tìm kiếm `#keywords` trống, placeholder `タイトル、またはタグ、ID を入力してください。`.
    - Panel `#jq-search-setting-area` đóng mặc định; lựa chọn mặc định: `登録日` (`releasedate`), `10` (`limit=10`), `公開／非公開すべて` (`narrow=""`); nút chiều là `降順▼` (`value="desc"`).
    - Các accordion thống kê (`総ダウンロード ▼`, `前日ダウンロード ▼`, `ライセンス販売 ▼`, `この素材をダウンロード ▼`) đều ở trạng thái thu gọn mặc định.
    - Dưới danh sách hiển thị phân trang `ul.ac-pagination` và dòng tóm tắt `全12件中1 - 10件` (khi tổng số > `limit`).
  - *Loading State:*
    - Số liệu `デザインAC前日ダウンロード` khởi tạo hiển thị `- DL` và được nạp bất đồng bộ qua `POST /main/ajax/design_downloads.php`.
    - Trong modal `#formCreateThemeModal`, khi tìm kiếm tác phẩm, vùng `.illust-items-body-list` hiển thị spinner `<i class="fa fa-spin fa-spinner">` trong lúc chờ `GET /creator/ajax/upload_lst_json.php`.
    - Khi gửi đơn xóa trên `#delReqModal`, nút `申請` tạm thời `disabled` cho đến khi request hoàn tất.
  - *Empty State (0 kết quả):*
    - Quan sát thực tế khi lọc `公開のみ` (`narrow=disp`), `再審査中のみ` (`narrow=-disp_reviewing`) hoặc tìm từ khóa không tồn tại (`keywords=zzzz_no_match_99999`): bộ đếm hiển thị `0件`, ô `#keywords` giữ nguyên từ khóa vừa nhập, không render card tác phẩm, không có thông báo trống riêng và ẩn hoàn toàn thanh phân trang cùng dòng `全N件中...`.
  - *Trạng thái kiểm duyệt của từng Tác phẩm (Item Status States):*
    - **Đang chờ duyệt (`審査中`):** Hiển thị thông báo `現在、この作品は「審査中」ため、非公開となっております。`. Có link `編集` (`./upload.php?mode=read&no=<id>`), `削除` (xóa trực tiếp `?mode=del&no=<id>` nếu mới đăng — VD ID `28091362` đăng `2026.12.04`; hoặc mở `#delReqModal` nếu đã quá thời hạn — VD ID `28023862` đăng `2026.11.03`), và `公開ページ` (`/main/detail.php?id=<id>`).
    - **Bị từ chối / Không duyệt (Rejected):** Hiển thị thông báo `現在、この作品は「<Lý do>」ため、非公開となっております。` + link `非公開理由` (`https://help.freebie-ac.jp/detail/28`, `target="_blank"`) + `公開をご希望の場合は、新規ご投稿お願いします。`. Nếu kiểm duyệt viên để lại gợi ý, hiển thị thêm dòng `再審査に関するヒント：<Nội dung>` (quan sát ở ID `28014799`: `再審査に関するヒント：data test`). Các lý do quan sát thực tế: `その他の理由`, `データに不備がある`, `わいせつ、暴力、その他公序良俗に反する内容を含んでいる`. Không có link `編集`; link `削除` mở `#delReqModal` (với các bài đã quá thời hạn).
    - **Đã công khai (`公開`):** `[Assumption / Cần xác nhận với PO/Dev: Tài khoản khảo sát hiện có 0 bài 公開; theo cấu trúc DOM và bản khảo sát trước, bài công khai không có hộp thông báo 非公開, không có link 編集 và 削除 mở #delReqModal khi quá thời hạn.]`
  - *Validation / Error State:*
    - **Modal `#delReqModal`:** Bỏ trống `textarea[name="reason"]` và bấm `申請` ➔ hiển thị lỗi inline `<small class="text-danger mt-1" for="reason">削除理由は必須です。</small>`, thêm class `text-danger mt-1` vào textarea và chặn gửi request.
    - **Modal `#formCreateThemeModal`:**
      - Bấm `関連イラストに設定する` (`#submit_btn`) khi tiêu đề trống hoặc > 25 ký tự ➔ vùng `.form-validate-container` chứa `#ttl` nhận class `.error` (đổi viền/chữ sang `#D73A4F`).
      - Nhập > 25 ký tự vào `#ttl` ➔ `#caution1` đổi động thành `文字数が超過しています。(<N>文字)`.
      - Chưa chọn tác phẩm nào (`0/50`) khi bấm `#submit_btn` ➔ vùng `.form-validate-container` chứa `#numberOfIllustItemChoosed` nhận class `.error`.
      - Chọn quá 50 tác phẩm ➔ hiển thị alert lỗi `これ以上選択できません。`.
      - Bấm `検索` khi `#appendedInput` trống ➔ input nhận class `.error`; đổi dropdown `.sort-value` khi `#appendedInput` trống ➔ bật popover tạm thời `キーワードの入力は必須です`.
  - *Confirmation State:*
    - Khi gỡ một nhóm `関連イラスト` đã gán khỏi tác phẩm (`.btn-delete-theme`): bật hộp thoại trình duyệt `confirm('削除してもよろしいでしょうか？')`; bấm Cancel giữ nguyên, bấm OK mới gọi `POST /creator/theme.php?mode=deltheme`.
    - Link xóa trực tiếp `?mode=del&no=<id>` **không có** hộp thoại `confirm()` phía client (`onclick` trống, không gắn event listener).
  - *Success State:*
    - **Toggle `ライセンス販売設定`:** Label `#ex-status-<id>` đổi ngay giữa `販売する` và `販売しない`, gửi `POST /creator/ajax/set_sell_ex.php` (`200 OK`) và bền vững sau khi tải lại trang.
    - **Gửi đơn xóa trên `#delReqModal`:** Khi `POST /creator/theme_delrequest.php` trả về `error == false`: ẩn `#content-del`, hiển thị `#notify-success` (`イラスト削除申請を受け付けました。`) và đặt `pointer-events: none` lên `#del-id-<id>`.
    - **Tạo nhóm trên `#formCreateThemeModal`:** Khi `POST /creator/theme.php?mode=save` hoàn tất: hiển thị thông báo kết quả từ server trong `.illust-items-body-list`, tự reset form sau 3 giây và tải lại trang khi đóng modal.

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Thanh công cụ Tìm kiếm, Sắp xếp, Lọc & Liên kết (`#jq-search-form` & `#jq-search-setting-area`)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Ô tìm kiếm** (`#keywords`, `name="keywords"`) | Text Input | N | Trống.<br>Placeholder: `タイトル、またはタグ、ID を入力してください。` | Không đặt `maxlength` trên HTML. Nhấn `Enter` (`onkeydown="if(event.keyCode==13) updateRecords();"`) hoặc bấm nút kính lúp (`button[onclick="updateRecords();"]`) sẽ reload trang kèm `keywords=<encoded>` và đặt về trang 1. Giữ nguyên giá trị sau khi reload. |
| 2 | **Nút tìm kiếm** (`button[onclick="updateRecords();"]`) | Submit/Action Button | - | Enabled | Gọi `updateRecords()`, tải lại `/creator/upload_lst.php` với toàn bộ tham số lọc/sắp xếp hiện hành. |
| 3 | **Nút mở bảng lọc** (`並べ替え`, `a#並べ替え`) | Dropdown Toggle | - | Đóng (`#jq-search-setting-area` ẩn) | Click để mở/đóng panel `#jq-search-setting-area`. Khi đóng panel (bấm lại hoặc click ra ngoài vùng panel), nếu `limit` hoặc `narrow` thay đổi sẽ gọi `updateRecords()`. |
| 4 | **Sắp xếp theo — `ページ順`** (`input[name="name_sort"]`) | Radio Group (8 options) | - | Mặc định: `登録日` (`#releasedate`, `value="releasedate"`) | **8 tùy chọn:**<br>1. `登録日` (`releasedate`)<br>2. `ダウンロード数` (`dlrank`)<br>3. `前日ダウンロード数` (`ystdlrank`)<br>4. `英語版サイト・ダウンロード数` (`globaldlrank`)<br>5. `英語版サイト・前日ダウンロード数` (`ystglobaldlrank`)<br>6. `デザインAC・ダウンロード数` (`designdlrank`)<br>7. `デザインAC・前日ダウンロード数` (`ystdesigndlrank`)<br>8. `ライセンス販売の多い順` (`exlrank`)<br>**Hành vi:** Khi chọn radio bất kỳ sẽ cập nhật hidden `input[name="sort"]` và **tải lại trang ngay lập tức** (reset về trang 1). Riêng chọn `exlrank` tự ép `order=desc` và `sort=exlrank`. |
| 5 | **Số lượng/trang — `1ページあたり`** (`input[name="limit"]`) | Radio Group (4 options) | - | Mặc định: `10` (`#limit-10`) | **4 tùy chọn:** `10` (`#limit-10`), `50` (`#limit-50`), `100` (`#limit-100`), `200` (`#limit-200`). Chưa reload ngay khi chọn; chỉ áp dụng (`limit=`) khi đóng panel hoặc click ra ngoài. |
| 6 | **Trạng thái — `状態`** (`input[name="narrow"]`) | Radio Group (4 options) | - | Mặc định: `公開／非公開すべて` (`value=""`) | **4 tùy chọn:**<br>1. `公開／非公開すべて` (`""`)<br>2. `公開のみ` (`#disp`, `value="disp"`)<br>3. `非公開のみ` (`#-dispreviewed`, `value="-disp_reviewed"`) — lọc các tác phẩm đã duyệt nhưng bị ẩn/từ chối.<br>4. `再審査中のみ` (`#-dispreviewing`, `value="-disp_reviewing"`) — lọc tác phẩm tái thẩm định (không gồm bài `審査中` mới đăng lần đầu).<br>Chưa reload ngay khi chọn; áp dụng khi đóng panel hoặc click ra ngoài. |
| 7 | **Chiều sắp xếp** (`button.order-select-data[name="order"]`) | Toggle Button | - | `降順▼` (`value="desc"`) | Đảo qua lại giữa `降順▼` (`desc`) và `昇順▲` (`asc`) và **reload trang ngay lập tức**. Với `releasedate`: `desc` ➔ `sort=-releasedate`, `asc` ➔ `sort=releasedate`. Với các tiêu chí rank khác: `desc` ➔ `sort=<name>`, `asc` ➔ `sort=-<name>`. Với `exlrank`: luôn giữ `sort=exlrank`. |
| 8 | **新しい関連イラストを追加する** (`button.btn-trigger-form-create-theme`) | Button | - | Enabled | Reset form và mở modal `#formCreateThemeModal` (`新しい関連イラストを追加する`). |
| 9 | **関連イラストとは** (`a[href="http://blog.acworks.co.jp/?p=3358"]`) | External Link | - | Enabled | Mở bài hướng dẫn trên blog ở tab mới (`target="_blank"`). |

### 3.2. Thành phần & Dữ liệu trên mỗi Tác phẩm (Illustration Item Row)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Ảnh Thumbnail** (`img`) | Image | - | Ảnh xem trước của tác phẩm | Hiển thị ảnh đại diện của tác phẩm trong cột trái. |
| 2 | **Liên kết hành động** (`編集` / `削除` / `公開ページ`) | Action Links | - | Phụ thuộc trạng thái & thời gian đăng | - `編集` (`./upload.php?mode=read&no=<id>`, cùng tab): chỉ hiển thị khi trạng thái là `審査中`.<br>- `削除`: hiển thị link trực tiếp `?mode=del&no=<id>` (không có confirm phía client) cho tác phẩm mới đăng trong thời hạn cho phép; hiển thị `#del-id-<id>` (`a.del-request[data-id="<id>"]`) mở modal `#delReqModal` cho tác phẩm đã quá thời hạn (áp dụng cho cả `審査中`, bị từ chối và `公開`).<br>- `公開ページ` (`/main/detail.php?id=<id>`, `target="_blank"`): luôn hiển thị, mở trang chi tiết tác phẩm ở tab mới. |
| 3 | **イラストレーター一覧ページに使用** (`a[href^="?mode=update_profile_image&prof_illust_id="]`) | Action Button/Link | - | Enabled | Điều hướng cùng tab kèm `mode=update_profile_image&prof_illust_id=<id>` để đặt ảnh tác phẩm làm ảnh đại diện trên trang danh sách Illustrator. `[Assumption / Cần xác nhận với PO/Dev: Chưa bấm thử để tránh thay đổi ảnh đại diện tài khoản test.]` |
| 4 | **Khối thống kê & Accordion** | Collapsible Stats | - | Đóng mặc định (`▼`) | Gồm 6 mục:<br>- `総ダウンロード ▼` (`a[href="#total-download-<id>"]`): mở chi tiết `JPEG`, `AI・EPS`, `PNG`.<br>- `前日ダウンロード ▼` (`a[href="#download-yesterday-<id>"]`): mở chi tiết `JPEG`, `AI・EPS`, `PNG`.<br>- `英語版サイト前日ダウンロード` (`<N> DL`, không mở rộng).<br>- `デザインAC前日ダウンロード` (tải bất đồng bộ qua `/main/ajax/design_downloads.php`, hiển thị `- DL` khi chưa có số liệu).<br>- `ライセンス販売 ▼` (`a[href="#license-sale<id>"]`): hiển thị số lượt (`<N> 回`).<br>- `NICE` (`<N> 回`, không mở rộng). |
| 5 | **Accordion tải lại file — `この素材をダウンロード ▼`** (`a[href="#download-item-<id>"]`) | Collapsible Links | - | Đóng mặc định | Khi mở rộng hiển thị 4 định dạng `JPEG`, `AI`, `EPS`, `PNG`. Định dạng **có file** render dạng `<a class="badge badge-danger">` trỏ tới `/../main/dl.php?qu_d=<dir>&qu_n=<id>&qu_t=<ext>&fr=illlist`; định dạng **không có file** render `<span class="badge badge-secondary">` không thể click tải. |
| 6 | **Bảng Metadata tác phẩm** (`table`) | Readonly Table | - | Dữ liệu tác phẩm | Gồm các hàng cố định:<br>- `投稿日` (`YYYY.MM.DD`)<br>- `素材 ID` (số nguyên 8 chữ số)<br>- `タイトル`<br>- `投稿データ`: 4 badge `JPEG`, `AI`, `EPS`, `PNG` (`badge-danger` = đã nộp, `badge-secondary` = chưa nộp)<br>- `タグ` (danh sách tag ngăn cách bằng dấu phẩy; có nút `.show-more-btn` `▲` ẩn khi ngắn)<br>- `カテゴリー`<br>- `コメント` (có nút `.show-more-btn` `▲` ẩn khi ngắn) |
| 7 | **ライセンス販売設定** (`#ex-setting-<id>`, label `#ex-status-<id>`) + Icon trợ giúp (`i.fa-question-circle[data-toggle="popover"]`) | Checkbox + Hover Popover | N | `販売する` (checked) / `販売しない` (unchecked) | Hover icon `?` mở popover giải thích: `商品化ライセンス販売設定とは？`, giá cố định `3,300円（税込）`, chia sẻ `2,000円分` vào điểm tải và link `/main/extra_license_terms.php` (`target="_blank"`). Click vào label `#ex-status-<id>` đổi trạng thái ngay trên UI và gửi `POST /creator/ajax/set_sell_ex.php` (`mode=settingexflg`, `data_id`, `sell_exl_flg=0|1`). Nếu server trả `status === 'error'` thì hiện `alert(res.message)`. |
| 8 | **関連イラスト設定** (`.manage-theme-container-<id>`) | Dropdown + Chosen List | N | Chưa gắn theme nào.<br>Ghi chú: `※ 設定しない場合は、DLページに自動で選択された関連画像を表示します` | Nút `関連イラストに追加する` (`a.dropdown-toggle`) mở danh sách theme có sẵn để gắn tối đa **5** theme/tác phẩm (`POST /creator/theme.php?mode=settheme`) và gỡ qua `.btn-delete-theme` kèm `confirm('削除してもよろしいでしょうか？')` (`POST /creator/theme.php?mode=deltheme`). **Ghi nhận lệch thực tế trên Staging:** xem Mục 5. |
| 9 | **Hộp trạng thái không công khai** | Status Notice | - | Hiển thị khi không ở trạng thái `公開` | - `審査中`: `現在、この作品は「審査中」ため、非公開となっております。`<br>- Bị từ chối: `現在、この作品は「<Lý do>」ため、非公開となっております。` + link `非公開理由` (`https://help.freebie-ac.jp/detail/28`, `target="_blank"`) + `公開をご希望の場合は、新規ご投稿お願いします。` (+ dòng tùy chọn `再審査に関するヒント：<Nội dung>`). |

### 3.3. Modal Tạo nhóm tác phẩm liên kết (`#formCreateThemeModal`)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Tiêu đề modal** (`.modal-header h1`) | Heading | - | `新しい関連イラストを追加する` | Khi ở chế độ sửa (từ trang quản lý theme) đổi thành `関連イラストの編集`. |
| 2 | **Tiêu đề nhóm** (`#ttl`, `name="title"`) | Text Input | **Y** | Trống. Placeholder: `タイトル`.<br>Gợi ý `#caution1`: `タイトルが未入力です。（最大25文字）` | Kiểm tra động theo sự kiện `onkeyup="ttlCheck()"`:<br>- `0` ký tự: `タイトルが未入力です。（最大25文字）`<br>- `1–25` ký tự: `ただいま<N>文字です。`<br>- `> 25` ký tự: `文字数が超過しています。(<N>文字)`<br>Không có thuộc tính HTML `maxlength`; khi submit nếu trống (sau trim) hoặc `> 25` ký tự sẽ gắn class `.error` lên `.form-validate-container` và chặn submit. |
| 3 | **Ô tìm kiếm tác phẩm trong modal** (`#appendedInput`, `name="keywords"`) + Nút **`検索`** (`button.add-on`) | Text Input + Button | **Y** *(khi tìm)* | Trống. Placeholder: `イラストを検索する` | Nếu bấm `検索` khi rỗng: gắn `.error` lên input và không gọi API. Khi có từ khóa: gọi `GET /creator/ajax/upload_lst_json.php?keywords=<kw>&sort=<sort>` để hiển thị lưới ảnh cho phép chọn. |
| 4 | **Sắp xếp kết quả tìm trong modal** (`select.sort-value`) | Select Dropdown (6 options) | N | Mặc định: `登録の新しい順` (`-releasedate`) | **6 tùy chọn:** `登録の新しい順` (`-releasedate`), `登録の古い順` (`releasedate`), `ダウンロードの多い順` (`dlrank`), `ダウンロードの少ない順` (`-dlrank`), `前日ダウンロードの多い順` (`ystdlrank`), `前日ダウンロードの少ない順` (`-ystdlrank`). Đổi option tự động submit tìm kiếm; nếu ô từ khóa đang trống sẽ hiện popover `キーワードの入力は必須です`. |
| 5 | **Bộ đếm & Khu vực chọn tác phẩm** (`#numberOfIllustItemChoosed`, `.illust-items-body-list`) | Counter + Selectable Grid | **Y** *(1–50)* | Text: `設定するイラストを1枚から50枚まで選択してください。 (0/50)`.<br>Trống ban đầu: `イラスト検索でイラストが表示します。` | Click ảnh `.data-item` để chọn/bỏ chọn (`.active`), tối thiểu 1 và tối đa **50** tác phẩm. Nếu chọn quá 50: hiện alert lỗi `これ以上選択できません。`. Hỗ trợ 2 nút thao tác nhanh: **`全選択`** (`.btn-select-all`) và **`全解除`** (`.btn-remove-all`). |
| 6 | **選択したイラストを一覧で見る** (`#btn-show-selected-items`) | Button | - | Enabled | Chuyển vùng lưới sang chế độ xem danh sách các tác phẩm đã chọn (phân trang client-side 25 mục/trang). |
| 7 | **関連イラストに設定する** (`#submit_btn`) | Submit Button | - | Enabled | Validate tiêu đề (`1–25` ký tự) và số tác phẩm (`1–50`). Hợp lệ sẽ khóa nút (`disabled`) và gửi `POST /creator/theme.php?mode=save` (`title`, `data_items`, `theme_id`). |
| 8 | **閉じる** (`.btn-close-modal`) & **`×`** (`#close`) | Close Buttons | - | Enabled | Đóng modal và reset toàn bộ form. Nếu trong phiên mở modal đã tạo thành công ít nhất 1 nhóm (`hasCreatedTheme = true`), đóng modal sẽ tự reload trang `/creator/upload_lst.php`. |

### 3.4. Modal Yêu cầu xóa tác phẩm (`#delReqModal`)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Tiêu đề modal** (`#delReqModal .modal-title`) | Heading | - | `イラスト削除申請` | Hiển thị cố định trên header modal. |
| 2 | **Thông tin đối chiếu tác phẩm** | Readonly Display | - | Nạp động qua `GET /creator/theme_delrequest.php?no=<id>` | Hiển thị ảnh `#del-thumb_path`, tiêu đề `#del-title`, tên file `#del-filename` (`(<jpeg_name> / <eps_name>)`), `投稿日` (`#del-regist-date`, format `YYYY-MM-DD`), `更新日` (`#del-update-date`, format `YYYY-MM-DD`), `検索用ワード` (`#del-free-word`), `カテゴリー` (`#del-cate_ans`). Nếu API trả `error != false` thì hiện `alert(data.message)`. |
| 3 | **Lý do xóa** (`textarea[name="reason"]`) | Textarea | **Y** | Trống. Không đặt `maxlength` hay `placeholder`.<br>Nhãn: `■イラストの削除理由をご入力ください。` kèm 3 dòng lưu ý `※...` | Validate bằng jQuery Validate: bỏ trống khi bấm `申請` báo lỗi inline `<small class="text-danger mt-1" for="reason">削除理由は必須です。</small>`. |
| 4 | **申請** (`#delReqModal button.ac-btn-danger`) | Submit Button | - | Enabled | Hợp lệ sẽ tạm `disabled` nút và gửi `POST /creator/theme_delrequest.php` (`del-id`, `title`, `reason`). Thành công: ẩn `#content-del`, hiện `#notify-success` (`イラスト削除申請を受け付けました。`) và khóa click (`pointer-events: none`) nút `#del-id-<id>`. |
| 5 | **Nút đóng `×`** (`#delReqModal #close`) | Close Button | - | Enabled | Đóng modal, không gửi request xóa. |

### 3.5. Thanh phân trang (Pagination)

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **Danh sách trang** (`ul.ac-pagination`) | Pagination Bar | - | Chỉ hiển thị khi `tổng số > limit` (ẩn khi `0件` hoặc toàn bộ nằm gọn trong 1 trang) | Gồm: nút trang trước (`li.copy.previous`, mang class `.disabled` và `href="#"` ở trang 1), các nút số trang (`li.number a[data-pagenumber="<p>"]`, trang hiện tại mang class `.active`), nút trang sau (`li.copy.next`, mang class `.disabled` ở trang cuối). Click chuyển sang `?page=<p>` (kèm các query params đang áp dụng nếu có). |
| 2 | **Tóm tắt phạm vi hiển thị** (`div.text-center`) | Readonly Text | - | `全<Total>件中<Start> - <End>件` | Ví dụ trang 1: `全12件中1 - 10件`; trang 2: `全12件中11 - 12件`. Ẩn khi `tổng số <= limit` hoặc `0件`. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Phân quyền hành động `編集` và `削除` trên từng tác phẩm:**
  - Link `編集` (`./upload.php?mode=read&no=<id>`) **chỉ** hiển thị khi tác phẩm đang ở trạng thái `審査中`; ẩn hoàn toàn ở tác phẩm bị từ chối và tác phẩm đã công khai.
  - Hành vi của link `削除` (xóa trực tiếp `?mode=del&no=<id>` hay mở modal yêu cầu xóa `#delReqModal`) được quyết định bởi **khoảng thời gian đã trôi qua sau khi đăng** (phù hợp với thông báo trong `#delReqModal`: `一定期間経過後は削除理由の確認を行なっております`):
    - Tác phẩm mới đăng gần đây (thực tế khảo sát: ID `28091362`, đăng `2026.12.04` — cách 5 ngày, đang `審査中`) có link xóa trực tiếp `?mode=del&no=28091362`.
    - Các tác phẩm đã qua thời hạn (thực tế khảo sát: từ `2026.11.25` trở về trước — cách ≥ 14 ngày, bao gồm cả tác phẩm đang `審査中` như ID `28023862` đăng `2026.11.03` và các tác phẩm bị từ chối) đều bắt buộc gửi yêu cầu xóa kèm lý do qua `#delReqModal`.
    - `[Assumption / Cần xác nhận với PO/Dev: Ngưỡng số ngày chính xác chuyển từ xóa trực tiếp sang yêu cầu xóa qua #delReqModal (VD: 7 ngày hay 14 ngày) và hành vi phía server khi truy cập ?mode=del&no=<id> (xóa ngay hay có trang xác nhận server-side).]`
- **Quy tắc tải lại trang bất đối xứng trong bộ lọc `並べ替え`:**
  - Chọn radio **`ページ順` (`name_sort`)** kích hoạt `updateRecords()` và **tải lại trang ngay lập tức** (không cần đóng panel), đồng thời reset về trang 1.
  - Chọn radio **`1ページあたり` (`limit`)** hoặc **`状態` (`narrow`)** **chưa tải lại ngay**, cho phép chọn kết hợp nhiều tiêu chí; chỉ gọi `updateRecords()` khi người dùng đóng panel `#jq-search-setting-area` hoặc click ra ngoài.
  - Hai tham số `ntagsec` và `tags50over` không xuất hiện trên UI của tài khoản khảo sát nhưng vẫn được hàm `updateRecords()` đọc có điều kiện và truyền giá trị rỗng (`ntagsec=&tags50over=`) trên URL. `[Assumption / Cần xác nhận với PO/Dev: Checkbox #ntagsec / #tags50over chỉ hiển thị có điều kiện khi Creator có tác phẩm thiếu tag hoặc >50 tag cũ, hay đã loại bỏ khỏi UI.]`
- **Quy tắc chiều sắp xếp (`sort` & `order`):**
  - Với `releasedate`: `desc` ➔ `sort=-releasedate`; `asc` ➔ `sort=releasedate`.
  - Với các tiêu chí lượt tải (`dlrank`, `ystdlrank`, `globaldlrank`, `ystglobaldlrank`, `designdlrank`, `ystdesigndlrank`): `desc` ➔ `sort=<name>`; `asc` ➔ `sort=-<name>`.
  - Với `exlrank` (`ライセンス販売の多い順`): luôn đặt `order=desc` và `sort=exlrank`.
- **Quy tắc bộ lọc `状態` (`narrow`):**
  - `非公開のみ` (`-disp_reviewed`) chỉ trả về các tác phẩm đã có kết quả không duyệt (`10件`), không bao gồm tác phẩm `審査中` lần đầu.
  - `再審査中のみ` (`-disp_reviewing`) chỉ lọc tác phẩm ở trạng thái tái thẩm định (trả về `0件` dù đang có 2 bài `審査中` lần đầu).
- **Quy tắc `関連イラスト`:**
  - Mỗi nhóm `関連イラスト` có tiêu đề 1–25 ký tự và chứa từ 1 đến 50 tác phẩm.
  - Mỗi tác phẩm gắn tối đa 5 nhóm `関連イラスト`; nếu một nhóm đã đủ 50 tác phẩm sẽ tự động bị loại khỏi danh sách dropdown chọn thêm.
- **Quy tắc điều hướng tab mới (`target="_blank"`):**
  - Các link mở tab mới: `公開ページ`, `関連イラストとは`, `非公開理由`, và link `商品化ライセンス利用規約` trong popover.
  - Các link điều hướng cùng tab: `編集`, `イラストレーター一覧ページに使用`, phân trang (`?page=`), và tải file gốc trong `この素材をダウンロード`.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `GET /creator/upload_lst.php?limit=...&keywords=...&sort=...&narrow=...&ntagsec=...&tags50over=...&order=...&page=...` — Tải, tìm kiếm, lọc, sắp xếp và phân trang danh sách tác phẩm.
  - `POST /main/ajax/design_downloads.php` (`200 OK`) — Tải bất đồng bộ lượt tải ngày hôm trước trên DesignAC (`デザインAC前日ダウンロード`).
  - `POST /creator/ajax/set_sell_ex.php` (`200 OK`) — Cập nhật trạng thái bán bản quyền thương mại (`mode=settingexflg`, `data_id`, `sell_exl_flg=0|1`).
  - `GET /creator/theme_delrequest.php?no=<id>` (`200 OK`) — Nạp thông tin chi tiết tác phẩm cho modal `#delReqModal`.
  - `POST /creator/theme_delrequest.php` — Gửi yêu cầu xóa tác phẩm (`del-id`, `title`, `reason`).
  - `GET /creator/ajax/upload_lst_json.php?keywords=<kw>&sort=<sort>` (`200 OK`) — Tìm kiếm tác phẩm trong modal `#formCreateThemeModal`.
  - `POST /creator/theme.php?mode=save` — Lưu nhóm `関連イラスト` từ `#formCreateThemeModal`.
  - `POST /creator/theme.php?mode=settheme` / `POST /creator/theme.php?mode=deltheme` — Gắn/gỡ `関連イラスト` trên từng tác phẩm.
- **Console / Network & Lỗi nghiệp vụ phát hiện thực tế trên Staging:**
  - **Lỗi JS #1 (Chức năng tìm kiếm trong `#formCreateThemeModal`):** Khi gọi `GET /creator/ajax/upload_lst_json.php?keywords=テスト&sort=` trả về 0 tác phẩm (tài khoản chưa có tác phẩm công khai), hàm `setPaginate()` trong `/creator/md_theme/theme_form.js?v=20240627` dòng 399 ném lỗi `Uncaught TypeError: Cannot read properties of undefined (reading 'length')` và vùng `.illust-items-body-list` hiển thị trống không có thông báo `0件` hay hướng dẫn.
  - **Lỗi UI/JS #2 (Dropdown `関連イラストに追加する` khi chưa có theme nào):** Script trang đăng ký sự kiện trên selector `.manage-theme-container .btn.dropdown-toggle` để hiển thị `alert("新しい関連イラストを追加してください。")` khi danh sách theme rỗng; tuy nhiên thẻ HTML thực tế dùng class `.ac-btn.dropdown-toggle` (không có class `.btn`), dẫn đến khi click chỉ mở một menu dropdown trắng trống rỗng thay vì hiện cảnh báo.
  - *(Bỏ qua lỗi bên thứ ba không thuộc nghiệp vụ màn hình: `karte.io` 503, `clarity.ms` 400 và `test.freebie-ac.jp/api/pinnedpost.php` CORS.)*
- **Lưu ý tương tác DOM đặc biệt:**
  - Các checkbox/radio dùng Bootstrap `custom-control`: phần tử `<label id="ex-status-<id>">` che lên `<input id="ex-setting-<id>">`, trong khi ở panel `#jq-search-setting-area` một số `<input class="custom-control-input">` lại nhận sự kiện trỏ trực tiếp trước `<label>`.
  - `#jq-search-setting-area` có thêm lớp `pointer-events: none` lên các thẻ `<a>` bên ngoài trong lúc panel đang mở (nếu mở qua `.jq-search-setting-btn`), và `e.stopPropagation()` bên trong panel để tránh đóng nhầm khi chọn radio.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Phân quyền truy cập URL `/creator/upload_lst.php`):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`).
  - **When:** Truy cập trực tiếp URL `/creator/upload_lst.php`.
  - **Then:** Chuyển hướng về `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`イラストAC　イラストレーター　ログイン`).

- **AC-02 (Hiển thị danh sách mặc định, bộ đếm & phân trang):**
  - **Given:** Creator đã đăng nhập và có 12 tác phẩm đã đăng.
  - **When:** Truy cập `/creator/upload_lst.php`.
  - **Then:** Hiển thị heading `投稿イラスト一覧`, bộ đếm `12件`, 3 dòng lưu ý `※...`, 10 tác phẩm đầu tiên, phân trang `1` (active) / `2` với nút `previous` bị `disabled`, và dòng `全12件中1 - 10件`; khi bấm sang trang `2`, URL cập nhật `?page=2`, hiển thị 2 tác phẩm còn lại (`全12件中11 - 12件`) và nút `next` bị `disabled`.

- **AC-03 (Tìm kiếm theo ID/Từ khóa & Empty State):**
  - **Given:** Creator đang ở `/creator/upload_lst.php`.
  - **When:** Nhập ID tồn tại (`28091362`) vào `#keywords` và nhấn `Enter`; sau đó nhập từ khóa không tồn tại (`zzzz_no_match_99999`) và bấm nút tìm kiếm.
  - **Then:** Với `28091362`, URL cập nhật `keywords=28091362`, hiển thị `1件` đúng tác phẩm tương ứng; với `zzzz_no_match_99999`, hiển thị `0件`, giữ nguyên từ khóa trong `#keywords`, không có item nào và ẩn phân trang.

- **AC-04 (Sắp xếp, Đảo chiều & Lọc trong `並べ替え`):**
  - **Given:** Creator đang ở `/creator/upload_lst.php`.
  - **When:** Mở `並べ替え` rồi chọn `ダウンロード数`; tiếp theo bấm `降順▼`; sau đó chọn `ライセンス販売の多い順`; cuối cùng mở `並べ替え`, chọn `limit=50` và `非公開のみ` rồi click ra ngoài.
  - **Then:**
    - Chọn `ダウンロード数` tải lại ngay với `sort=dlrank&order=desc`.
    - Bấm `降順▼` đổi nút sang `昇順▲` và tải lại với `sort=-dlrank&order=asc`.
    - Chọn `ライセンス販売の多い順` tự ép về `sort=exlrank&order=desc`.
    - Chọn `limit=50` và `非公開のみ` chưa reload ngay, chỉ reload khi click ra ngoài với `limit=50&narrow=-disp_reviewed`, hiển thị `10件` và ẩn thanh phân trang vì toàn bộ kết quả nằm trong 1 trang.

- **AC-05 (Phân hóa nút hành động `編集` / `削除` & Accordion tải file):**
  - **Given:** Creator có cả tác phẩm `審査中` mới đăng, tác phẩm `審査中` đã quá thời hạn, và tác phẩm bị từ chối.
  - **When:** Quan sát danh sách và mở accordion `この素材をダウンロード ▼`.
  - **Then:**
    - `編集` chỉ hiển thị ở các tác phẩm `審査中`; tác phẩm bị từ chối hiển thị lý do, link `非公開理由` (`target="_blank"`) và dòng `再審査に関するヒント：` (nếu có).
    - `削除` là link trực tiếp `?mode=del&no=<id>` với tác phẩm mới đăng và mở `#delReqModal` với các tác phẩm đã quá thời hạn.
    - Mở `この素材をダウンロード ▼` hiển thị badge đỏ có link tải cho định dạng đã nộp (VD `JPEG`) và badge xám không thể click cho định dạng chưa nộp (`AI`, `EPS`, `PNG`).

- **AC-06 (Bật/tắt bán bản quyền thương mại `ライセンス販売設定` & Popover hướng dẫn):**
  - **Given:** Creator đang xem một tác phẩm có `ライセンス販売設定` đang ở trạng thái `販売する`.
  - **When:** Hover biểu tượng `?`; sau đó click `#ex-status-<id>` để tắt rồi click lại để bật, và tải lại trang.
  - **Then:** Hover `?` hiển thị popover giải thích giá `3,300円（税込）` và link điều khoản; khi tắt, nhãn đổi thành `販売しない` và gọi `POST /creator/ajax/set_sell_ex.php` (`200 OK`); khi bật lại, nhãn đổi về `販売する` và trạng thái được giữ nguyên sau khi tải lại trang.

- **AC-07 (Validation & Gửi yêu cầu xóa tại `#delReqModal`):**
  - **Given:** Creator bấm `削除` (`#del-id-<id>`) trên một tác phẩm đã quá thời hạn để mở `#delReqModal`.
  - **When:** Chờ nạp thông tin tác phẩm, để trống `textarea[name="reason"]` và bấm `申請`; sau đó nhập lý do hợp lệ và bấm `申請` (hoặc bấm `×` để hủy).
  - **Then:** Modal nạp đúng thông tin từ `GET /creator/theme_delrequest.php?no=<id>`; bấm `申請` khi rỗng hiển thị lỗi inline `削除理由は必須です。` và không gửi `POST`; khi có lý do hợp lệ gửi `POST /creator/theme_delrequest.php`, hiển thị `イラスト削除申請を受け付けました。` và khóa tương tác nút `削除` của tác phẩm đó; bấm `×` đóng modal an toàn.

- **AC-08 (Validation tại Modal `#formCreateThemeModal`):**
  - **Given:** Creator bấm `新しい関連イラストを追加する` để mở `#formCreateThemeModal`.
  - **When:** Bấm `関連イラストに設定する` khi chưa nhập tiêu đề và chưa chọn tác phẩm; nhập tiêu đề 26 ký tự vào `#ttl`; đổi dropdown sắp xếp khi ô tìm kiếm rỗng.
  - **Then:** Bấm submit rỗng làm nổi bật lỗi (`.error`) ở cả vùng tiêu đề và vùng chọn tác phẩm (`0/50`); nhập 26 ký tự khiến `#caution1` hiển thị `文字数が超過しています。(26文字)`; đổi sắp xếp khi từ khóa rỗng hiện popover `キーワードの入力は必須です`.
