# Đặc tả chức năng: Đăng tải tác phẩm mới (Creator Upload)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/creator/upload.php`
- **URL Route & Query Params:** `/creator/upload.php` (không có query params mặc định)
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — `Creator` (Tài khoản đã đăng nhập: `イラストレーター`)
- **Mục đích chức năng:** Cho phép Creator (họa sĩ/tác giả) tải lên tác phẩm minh họa mới (JPEG bắt buộc, tùy chọn AI/EPS và PNG), nhập metadata (Tiêu đề, Tag, Danh mục, Mô tả) và khai báo thông tin bản quyền/AI để gửi duyệt lên hệ thống Illust-AC.
- **Đối tượng sử dụng (User Role):** Chỉ dành cho tài khoản **Creator** đã đăng nhập. `[Assumption / Cần xác nhận với PO/Dev: Guest hoặc Downloader thông thường truy cập URL này sẽ bị chuyển hướng về trang đăng nhập/đăng ký Creator.]`

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path:**
  1. Creator truy cập `/creator/upload.php`.
  2. Chọn hoặc kéo-thả file **JPEGデータ** (bắt buộc), và tùy chọn thêm **AIまたはEPSデータ** (chọn thêm phiên bản Illustrator nếu có) hoặc **PNGデータ**.
  3. Nhập **タイトル** (tối đa 20 ký tự).
  4. Chọn tag từ preset hoặc nhập thủ công tối thiểu 5 tag trong mục **タグ** (tối đa 50 tag, mỗi tag tối đa 15 ký tự).
  5. Chọn từ 1 đến 3 danh mục trong mục **カテゴリー** (hoặc chọn `その他 ※4`).
  6. (Tùy chọn) Nhập **説明**, URL nguồn đã công bố trước đó hoặc ghi chú bản quyền trong **著作権確認および特記事項**.
  7. Bấm nút **新規投稿**.
  8. Hệ thống bật **Modal xác nhận bản quyền** (`【ご注意ください】` — `著作権侵害について`).
  9. Creator bấm nút **アップロード** trong modal để xác nhận gửi tác phẩm.
  10. Hệ thống submit form (`POST /creator/upload.php`), tải lại trang với form reset và hiển thị thông báo thành công `投稿イラストの新規登録を受け付けました。`.

- **Các trạng thái giao diện:**
  - *Initial State:*
    - Vùng đầu trang hiển thị tiêu đề `イラストの投稿`, khối hướng dẫn bản quyền (`オリジナル作品に限ります。`) và hướng dẫn định dạng file (`データをアップロードしてください。`).
    - Hiển thị hộp cảnh báo (`alert`): `現在、AI生成画像の投稿受付を停止しています。AI生成画像は投稿しないでください。`
    - Khu vực **AI（人工知能）の使用有無** bị phủ overlay mờ (`bg-opacity-30`) chặn thao tác chuột; 2 trường `illust_ai_url` và `author_note_ai` ở trạng thái `disabled`.
    - Trường **タイトル** hiển thị gợi ý: `タイトルが未入力です。（最大20文字）`.
    - Bộ đếm **タグ** hiển thị `0/50`.
    - Khu vực **著作権確認および特記事項** mặc định có sẵn 1 dòng nhập URL (`author_check_urls[]`).
  - *File Selected State:*
    - Khi chọn xong file **JPEGデータ**, dòng hướng dẫn kéo-thả (`ここにJPEGデータをドラッグ＆ドロップまたは ファイルを選択`) ẩn đi, giữ lại vùng preview và nút `ファイルを選択` để đổi file khác nếu muốn.
  - *Loading State:*
    - Khi bấm nút **履歴** tại dòng URL bản quyền, hệ thống gọi `GET /creator/ajax/data_url.php` để tải dữ liệu vào modal `URLの選択`.
    - Khi bấm **アップロード** trên modal xác nhận bản quyền, trình duyệt thực hiện gửi `POST /creator/upload.php` (multipart form) và chờ server phản hồi trước khi tải lại trang.
  - *Validation / Error State:*
    - **Khi thiếu các trường text/selection (`タイトル`, `タグ`, `カテゴリー`):**
      - Hiển thị đồng thời **Inline Validation** tại từng trường:
        - **タイトル**: `※タイトルを入力してください。`
        - **タグ**: `※タグを入力してください。`
        - **カテゴリー**: `※カテゴリーを選択してください。`
      - Và bật **Error Modal** (`#modal-error`) liệt kê các lỗi trên kèm nút `×` (`Close`) và `OK`.
    - **Khi đã đủ `タイトル`, `タグ`, `カテゴリー` nhưng thiếu `JPEGデータ`:**
      - Bật **Error Modal** (`#modal-error`) với thông báo: `※JPEG データをアップロードしてください。` kèm nút `×` (`Close`) và `OK`.
    - `[Assumption / Cần xác nhận với PO/Dev: Validation khi upload file sai định dạng, sai hệ màu CMYK, hoặc vượt quá 10MB chưa kiểm chứng trực tiếp.]`
  - *Confirmation State:*
    - Khi toàn bộ trường bắt buộc hợp lệ và bấm **新規投稿**, hệ thống bật modal `#confirmCopyrightModal` (`【ご注意ください】` — `著作権侵害について`) cảnh báo pháp lý về vi phạm bản quyền và trách nhiệm khi dùng AI, kèm nút `×`, `キャンセル` (đóng modal, giữ nguyên dữ liệu đã nhập) và `アップロード` (`#exec-upload`).
  - *Success State:*
    - Sau khi bấm `アップロード` trong modal xác nhận, trang tải lại `/creator/upload.php` ở trạng thái form trống ban đầu và hiển thị hộp thông báo (`alert`) ngay dưới tiêu đề `イラストの投稿`:
      - Nội dung: `投稿イラストの新規登録を受け付けました。` (kèm nút `Close`).
  - *Feature Gate / System Notice State:*
    - Tính năng khai báo **AI（人工知能）の使用有無** hiện đang bị khóa toàn bộ bằng lớp overlay chặn tương tác do hệ thống tạm ngừng tiếp nhận tác phẩm tạo bởi AI.

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Khối hướng dẫn & Cảnh báo (Đầu trang)
- **Khối 1 (`オリジナル作品に限ります。`):** Quy định bản quyền (cấm ảnh live-trace, ảnh người nổi tiếng chưa được phép, parody nhân vật, font không cho phép tái phân phối như Morisawa, hàng loạt ảnh chỉ đổi màu, ghi copyright trên ảnh). Có 2 link tham khảo:
  - `⇒イラストレーターヘルプ` (`/category/4/イラストレーター` trên `help.freebie-ac.jp`)
  - `⇒イラストレーターよくあるご質問` (`/main/faq.php`)
- **Khối 2 (`データをアップロードしてください。`):**
  - Dung lượng tối đa: mỗi file tối đa **10MB** (`・各データは10MBまでアップロード可能。`).
  - JPEG & PNG: hệ màu **RGB**, kích thước khuyến nghị **W1600px × H1200px**.
  - AI/EPS: dữ liệu vector có thể chỉnh sửa bằng Adobe Illustrator; khuyến khích bật `PDF互換ファイルとして保存`.
- **Alert thông báo:** `現在、AI生成画像の投稿受付を停止しています。AI生成画像は投稿しないでください。`

### 3.2. Các trường dữ liệu trong Form Upload

| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **JPEGデータ** (`#jpg_path`, `name="jpg_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | **Y** (`※必須`) | Chưa chọn file | `accept="image/jpeg"`, `multiple=false`. Tối đa 10MB, hệ màu RGB, khuyến nghị W1600px×H1200px. Nếu thiếu khi các trường khác đã hợp lệ, `#modal-error` báo `※JPEG データをアップロードしてください。`. |
| 2 | **AIまたはEPSデータ** (`#eps_path`, `name="eps_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | N | Chưa chọn file | `accept=".ai, .eps, application/illustrator, application/pdf, application/postscript, application/octet-stream"`, `multiple=false`. Tối đa 10MB. |
| 3 | **Phiên bản Illustrator** (`#eps_version`, `name="eps_version"`) | Select (ẩn mặc định trên UI) | N | Mặc định: `""` (`value="0"`).<br>Options (19): `illustrator 8`, `9`, `10`, `CS`, `CS2`, `CS3`, `CS4`, `CS5`, `CS6`, `CC`, `2020`, `2021`, `2022`, `Illustrator 2023`, `2024`, `2025`, `eps（illustrator以外で作成）`, `iPad版Illustrator(iOS)`. | Xuất hiện/sử dụng khi Creator tải lên file AI/EPS. `[Assumption / Cần xác nhận với PO/Dev: Hiển thị động khi chọn file AI/EPS.]` |
| 4 | **PNGデータ** (`#png_path`, `name="png_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | N | Chưa chọn file | `accept="image/png"`, `multiple=false`. Tối đa 10MB, hệ màu RGB, khuyến nghị W1600px×H1200px. |
| 5 | **タイトル** (`#ttl`, `name="title"`) | Text Input | **Y** | Trống.<br>Placeholder: `タイトルを入力` | Không có HTML `maxlength` cứng trên DOM. Khi chưa nhập hiển thị `タイトルが未入力です。（最大20文字）`; khi đang nhập tự động đếm ký tự realtime (`ただいまX文字です。`). Bỏ trống khi Submit báo lỗi `※タイトルを入力してください。`. |
| 6 | **タグ (Preset Dropdown)** (`#store-tags`) | Select2 Combobox | N | Trống. Nếu chưa có preset hiển thị `結果が見つかりません`. | Kèm link `タグの考え方、入力方法について詳しく見る` (`target="_blank"` mở blog hướng dẫn) và nút `タグをリセット` (button). Nhắc người dùng tạo preset tại `左メニュー＞イラストの管理＞タグの管理`. |
| 7 | **タグ (Tag Editor)** (`#ntags`, `name="ntags"`) | Tag Input / Textarea | **Y** | Trống, bộ đếm `0/50`.<br>Placeholder: `タグを入力` | Phải chọn từ preset hoặc nhập thủ công (nhấn `Enter` để tạo chip tag) **tối thiểu 5 tag**; tối đa **50 tag**, mỗi tag tối đa **15 ký tự**. Bộ đếm cập nhật realtime (`5/50`). Bỏ trống hoặc không đủ khi Submit báo lỗi `※タグを入力してください。`. |
| 8 | **カテゴリー** (`name="cb_cate[]"`) | Checkbox Group (30 options) | **Y** | Không có ô nào được chọn | **30 danh mục:** `花・植物`, `ビジネス`, `チラシ`, `名刺`, `医療・福祉`, `人物`, `動物・生き物`, `乗り物`, `フレーム`, `生活`, `食べ物`, `文具`, `春`, `夏`, `秋`, `冬`, `背景・壁紙`, `バナー`, `スポーツ`, `ポストカード`, `学校プリント用 ※1`, `アイコン`, `セット ※2`, `文字`, `筆文字`, `萌え系`, `年賀状 ※3`, `ファッション`, `クリスマス`, `その他 ※4`.<br>Chọn tối đa **3** danh mục. Nếu chưa chọn khi Submit báo lỗi `※カテゴリーを選択してください。`. |
| 9 | **説明** (`#illust_comment`, `name="illust_comment"`) | Textarea | N | Trống.<br>Placeholder: `このイラストの説明を自由にご入力ください。最大200文字まで。` | Không có HTML `maxlength` trên DOM; mô tả hướng dẫn tối đa 200 ký tự. |
| 10 | **AI（人工知能）の使用有無** (`#illust_ai_status`) | Checkbox | N | Chưa tick (`checked=false`) | Đang bị phủ overlay `bg-opacity-30` chặn click do hệ thống tạm ngưng nhận ảnh AI. |
| 11 | **URL công cụ/tác phẩm AI** (`#illust_ai_url`) | Text Input | N | Trống.<br>Placeholder: `https://www.ac-illust.com/` | Trạng thái `disabled=true`. |
| 12 | **Ghi chú gói AI / Bản quyền AI** (`#author_note_ai`) | Textarea | N | Trống.<br>Placeholder: `AI使用に関する特記事項がある場合はこちらに入力してください。` | Trạng thái `disabled=true`. |
| 13 | **著作権確認および特記事項 — URL đã công bố** (`name="author_check_urls[]"`) | Text Input + Button `履歴` + Button `削除` | N | Mặc định 1 dòng trống.<br>Placeholder: `https://www.ac-illust.com/` | `maxLength=2000`. Có link `さらに追加` (`javascript:addMoreURLInput()`) để thêm nhiều dòng URL mới; nút `削除` xóa dòng URL tương ứng; nút `履歴` mở modal `URLの選択` (nếu chưa có dữ liệu hiện `登録履歴がありません。`). |
| 14 | **著作権確認および特記事項 — Ghi chú riêng** (`#author_note`, `name="author_note"`) | Textarea | N | Trống.<br>Placeholder: `例：自分で撮影した写真をトレースしたイラストです。` | Dành cho thông tin nội bộ gửi đội kiểm duyệt (`※この情報はサイト上では公開されません`). |
| 15 | **新規投稿** (`#submit_btn`, `name="new"`) | Submit Button | - | `enabled` | Kiểm tra validation phía client trước; nếu thiếu trường bắt buộc sẽ hiện lỗi inline hoặc bật `#modal-error`; nếu hợp lệ toàn bộ sẽ mở modal xác nhận `#confirmCopyrightModal`. |
| 16 | **Modal xác nhận bản quyền** (`#confirmCopyrightModal`) | Modal (Buttons: `×`, `キャンセル`, `アップロード`) | - | Ẩn cho đến khi bấm `新規投稿` hợp lệ | Bấm `キャンセル` hoặc `×` để hủy submit và quay lại chỉnh sửa form; bấm `アップロード` (`#exec-upload`) để thực hiện gửi `POST /creator/upload.php`. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Điều kiện hiển thị & khóa theo hệ thống (AI Upload Suspension):**
  - Toàn bộ khu vực **AI（人工知能）の使用有無** hiện bị khóa tương tác bởi lớp overlay (`bg-opacity-30`), đồng thời `illust_ai_url` và `author_note_ai` bị `disabled`.
- **Thứ tự kiểm tra Validation khi bấm `新規投稿`:**
  - Hệ thống kiểm tra các trường metadata (`タイトル`, `タグ`, `カテゴリー`) trước. Khi tất cả trường metadata đã hợp lệ mới kiểm tra đến file `JPEGデータ` bắt buộc trong `#modal-error`.
  - Khi tất cả điều kiện hợp lệ, bắt buộc phải qua bước xác nhận cảnh báo bản quyền (`#confirmCopyrightModal` → `アップロード`) mới gửi dữ liệu lên server.
- **Quy tắc chọn Danh mục (Category):**
  - Chỉ được chọn tối đa **3** danh mục.
  - Theo ghi chú trên UI (`※4`): khi chọn **`その他`**, các danh mục khác đã chọn trước đó sẽ tự động bị bỏ chọn (loại trừ lẫn nhau).
- **Quy tắc Tag:**
  - Tối thiểu **5 tag** để hợp lệ, tối đa **50 tag**, độ dài mỗi tag tối đa **15 ký tự**.
  - Nút **タグをリセット** dùng để xóa nhanh các tag đang nhập/chọn.
- **Quy tắc Danh sách URL xác minh bản quyền (`author_check_urls[]`):**
  - Bấm **さらに追加** sẽ chèn thêm một hàng gồm ô nhập URL (`maxLength=2000`) + nút `履歴` + nút `削除`.
  - Bấm **削除** trên dòng mới thêm sẽ gỡ bỏ dòng đó khỏi form.
  - Bấm **履歴** sẽ mở modal `URLの選択` hiển thị danh sách URL đã từng khai báo trước đó để chọn nhanh.
- **Điều hướng (Navigation):**
  - Link `タグの考え方、入力方法について詳しく見る` mở tab mới (`target="_blank"`).
  - Các link trợ giúp `⇒イラストレーターヘルプ` và `⇒イラストレーターよくあるご質問` điều hướng tới trang hướng dẫn/FAQ tương ứng.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **API / Endpoint chính của hệ thống:**
  - `GET /creator/ajax/data_url.php` (`200 OK`) — Tải danh sách lịch sử URL xác minh bản quyền khi bấm nút `履歴`.
  - `POST /creator/upload.php` — Submit form upload tác phẩm (`multipart/form-data`, kèm các hidden fields `nick_name`, `mode`, `contest`, `contest_entry`) sau khi xác nhận nút `アップロード` (`#exec-upload`) trên modal `#confirmCopyrightModal`.
- **Console / Network bất thường (liên quan chức năng chính):**
  - Không ghi nhận lỗi nghiệp vụ từ các endpoint chính của chức năng upload.
- **Ghi chú:**
  - Select2 (`#store-tags`) và Tag Editor (`#ntags`) là widget JS bọc bên ngoài thẻ `<select>` / `<textarea>` gốc.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Validate khi bấm Submit để trống form):**
  - **Given:** Creator đang ở màn hình `/creator/upload.php` với form trống.
  - **When:** Bấm nút `新規投稿`.
  - **Then:** Hiển thị thông báo lỗi inline tại 3 trường (`※タイトルを入力してください。`, `※タグを入力してください。`, `※カテゴリーを選択してください。`) và bật modal `#modal-error` liệt kê đầy đủ các lỗi trên cùng nút `OK` / `Close`.

- **AC-02 (Validate khi đã đủ metadata nhưng thiếu file JPEG):**
  - **Given:** Creator đã nhập `タイトル` hợp lệ, nhập ≥ 5 `タグ`, chọn 1–3 `カテゴリー`, nhưng chưa chọn file `JPEGデータ`.
  - **When:** Bấm nút `新規投稿`.
  - **Then:** Hiển thị `#modal-error` với thông báo `※JPEG データをアップロードしてください。`.

- **AC-03 (Upload tác phẩm thành công — Happy Path):**
  - **Given:** Creator đã chọn file `JPEGデータ` hợp lệ (≤ 10MB, RGB), nhập `タイトル` (≤ 20 ký tự), nhập ≥ 5 `タグ` (≤ 15 ký tự/tag) và chọn 1–3 `カテゴリー`.
  - **When:** Bấm nút `新規投稿`, sau đó bấm nút `アップロード` trên modal xác nhận bản quyền (`#confirmCopyrightModal`).
  - **Then:** Form gửi `POST /creator/upload.php`, trang tải lại với form reset và hiển thị thông báo thành công `投稿イラストの新規登録を受け付けました。`.

- **AC-04 (Hủy tại modal xác nhận bản quyền):**
  - **Given:** Creator đã điền đầy đủ thông tin hợp lệ và bấm `新規投稿` để mở `#confirmCopyrightModal`.
  - **When:** Bấm nút `キャンセル` (hoặc `×`).
  - **Then:** Modal đóng lại, không gửi request upload lên server và giữ nguyên toàn bộ dữ liệu đã nhập trên form.

- **AC-05 (Khóa khai báo AI khi hệ thống tạm ngưng nhận ảnh AI):**
  - **Given:** Hệ thống đang hiển thị banner `現在、AI生成画像の投稿受付を停止しています。AI生成画像は投稿しないでください。`.
  - **When:** Creator quan sát hoặc cố gắng tương tác vào khu vực `AI（人工知能）の使用有無`.
  - **Then:** Checkbox AI bị lớp overlay chặn thao tác và 2 ô nhập liệu (`illust_ai_url`, `author_note_ai`) ở trạng thái `disabled`.

- **AC-06 (Thêm, xóa và xem lịch sử dòng URL xác minh bản quyền):**
  - **Given:** Creator đang ở khu vực `著作権確認および特記事項` (mặc định có 1 dòng URL).
  - **When:** Bấm `さらに追加`, bấm `削除` ở dòng mới, hoặc bấm `履歴` ở dòng đầu tiên.
  - **Then:** `さらに追加` chèn thêm dòng URL mới; `削除` gỡ bỏ dòng đó; `履歴` gọi `GET /creator/ajax/data_url.php` và mở modal `URLの選択` (`登録履歴がありません。` nếu chưa có lịch sử).

- **AC-07 (Giới hạn danh mục và loại trừ `その他`):**
  - **Given:** Creator đang chọn danh mục tại mục `カテゴリー`.
  - **When:** Chọn quá 3 danh mục, hoặc chọn danh mục `その他 ※4` khi đã chọn các danh mục khác.
  - **Then:** Hệ thống giới hạn tối đa 3 danh mục; khi chọn `その他 ※4`, các danh mục khác được bỏ chọn tự động.
