# Đặc tả chức năng: Đăng tải tác phẩm mới (Creator Upload)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/creator/upload.php`
- **URL Route & Query Params:** `/creator/upload.php` (không có query params mặc định)
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — `Creator` (Tài khoản đang đăng nhập: `イラストレーター` / `Rosyさん`) và kiểm tra chuyển hướng với `Guest`
- **Mục đích chức năng:** Cho phép Creator (họa sĩ/tác giả) tải lên tác phẩm minh họa mới (JPEG bắt buộc, tùy chọn AI/EPS và PNG), nhập metadata (Tiêu đề, Tag, Danh mục, Mô tả) và khai báo thông tin bản quyền/AI để gửi duyệt lên hệ thống Illust-AC.
- **Màn hình liên kết (Post-condition / Cleanup Route):** [`illust-ac-creator-upload-list-spec.md`](./illust-ac-creator-upload-list-spec.md) (`/creator/upload_lst.php` — `投稿イラスト一覧`) để kiểm tra trạng thái duyệt, điều hướng sang chế độ chỉnh sửa (`?mode=read&no=<id>`) hoặc xóa tác phẩm.
- **Đối tượng sử dụng (User Role):** Chỉ dành cho tài khoản **Creator** đã đăng nhập.

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Downloader (Free / Premium) | Creator |
|---|---|---|---|
| **Truy cập `/creator/upload.php`** | Chuyển hướng tới `/creator/?back_url=%2Fcreator%2Fupload.php` (`イラストAC　イラストレーター　ログイン`) | `[Assumption / Cần xác nhận với PO/Dev: Bị chặn hoặc chuyển hướng sang trang đăng nhập/đăng ký Creator]` | ✅ Truy cập đầy đủ màn hình `イラストの投稿` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path:**
  1. Creator truy cập `/creator/upload.php`.
  2. Chọn hoặc kéo-thả file **JPEGデータ** (bắt buộc), và tùy chọn thêm **AIまたはEPSデータ** (nếu chọn file hợp lệ, trường **Phiên bản Illustrator** sẽ hiển thị động và bắt buộc chọn phiên bản) hoặc **PNGデータ**.
  3. Nhập **タイトル** (1–20 ký tự).
  4. Chọn tag từ preset hoặc nhập thủ công 5–50 tag trong mục **タグ**.
  5. Chọn từ 1 đến 3 danh mục trong mục **カテゴリー** (hoặc chọn `その他 ※4`).
  6. (Tùy chọn) Nhập **説明** (tối đa 200 ký tự), URL nguồn đã công bố trước đó hoặc ghi chú bản quyền trong **著作権確認および特記事項**.
  7. Bấm nút **新規投稿**.
  8. Hệ thống bật **Modal xác nhận bản quyền** (`#confirmCopyrightModal`: `【ご注意ください】` — `著作権侵害について`).
  9. Creator bấm nút **アップロード** (`#exec-upload`) trong modal để xác nhận gửi tác phẩm.
  10. Hệ thống hiển thị lớp loading toàn màn hình, submit form (`POST /creator/upload.php`), tải lại trang với form reset và hiển thị thông báo thành công `投稿イラストの新規登録を受け付けました。`.

- **Các trạng thái giao diện:**
  - *Initial State:*
    - Vùng đầu trang hiển thị tiêu đề `イラストの投稿`, khối hướng dẫn bản quyền (`オリジナル作品に限ります。`) và hướng dẫn định dạng file (`データをアップロードしてください。`).
    - Hiển thị hộp cảnh báo (`alert`): `現在、AI生成画像の投稿受付を停止しています。AI生成画像は投稿しないでください。`
    - Khu vực **AI（人工知能）の使用有無** hiển thị thông báo `現在生成AI素材の募集を停止しています。再開まで今しばらくお待ちください。`, bị phủ overlay mờ (`ac-p-2 bg-opacity-30`) chặn thao tác chuột; 2 trường `illust_ai_url` và `author_note_ai` ở trạng thái `disabled`.
    - Trường **Phiên bản Illustrator** (`#jq_eps_version_area` / `#eps_version`) ẩn mặc định (`display: none`).
    - Trường **タイトル** hiển thị gợi ý: `タイトルが未入力です。（最大20文字）`.
    - Bộ đếm **タグ** hiển thị `0/50`.
    - Khu vực **著作権確認および特記事項** mặc định có sẵn 1 dòng nhập URL (`author_check_urls[]`).
  - *File Selected State:*
    - **JPEG / PNG:** Khi chọn xong file hợp lệ, ảnh thumbnail preview hiển thị (`#image_thumbnail_jpg_path` / `#image_thumbnail_png_path`) và vùng hướng dẫn kéo-thả ẩn đi (`image-thumbnail-hide`), vẫn giữ nút `ファイルを選択` để đổi file khác.
    - **AI / EPS:** Khi chọn file `.ai` hoặc `.eps` hợp lệ (`<= 10MB` và header chứa `%!PS-Adobe` hoặc `%PDF`), nhãn nút đổi thành `<tên file>` kèm icon xóa `×` (`onRemoveAI()`), đồng thời khu vực chọn phiên bản `#jq_eps_version_area` (`#eps_version`) hiển thị trên UI.
  - *Loading State:*
    - Khi bấm nút **履歴** tại dòng URL bản quyền, các nút `.get-list-photo-url` tạm thời `disabled` trong lúc gọi `GET /creator/ajax/data_url.php` để tải dữ liệu vào modal `URLの選択`.
    - Khi bấm **アップロード** (`#exec-upload`) trên modal xác nhận bản quyền, giao diện phủ overlay loading toàn màn hình (`z-index: 99999`, ảnh `loading.gif`) ngăn thao tác trùng lặp trong lúc gửi `POST /creator/upload.php`.
  - *Validation / Error State:*
    - **Lỗi chọn file ngay trên client (Native JS `alert`):**
      - Bất kỳ file nào (`JPEG`, `AI/EPS`, `PNG`) vượt quá 10MB: xóa file đã chọn và bật `alert`: `ファイルサイズが10MBを越えているのため、ファイルのアップロード処理は中断します。`
      - File `AI/EPS` sai đuôi (không phải `.ai`/`.eps`) hoặc sai header (không chứa `%!PS-Adobe` / `%PDF`): xóa file đã chọn và bật `alert`: `ファイルがeps/aiでないため、ファイルのアップロード処理は中断します。`
      - `[Assumption / Cần xác nhận với PO/Dev: Validation phía server khi upload file JPEG/PNG sai định dạng thực tế hoặc JPEG hệ màu CMYK chưa kiểm chứng trực tiếp.]`
    - **Lỗi nhập Tag có ký tự cấm (Native JS `alert`):**
      - Nhập tag chứa `#`, `＃`, `【`, `】`, `[`, `]`: bật `alert`: `タグに#【 】の記号は不要です。削除してください。` và chặn tạo chip tag.
    - **Lỗi validation form khi bấm `新規投稿` (Inline đỏ `#FCF0F1` + Modal `#modal-error` có nút `×` và `OK`):**
      - Bỏ trống `タイトル`: `※タイトルを入力してください。`
      - `タイトル` > 20 ký tự: bộ đếm realtime đổi thành `文字数が超過しています。(X文字)` và lỗi submit: `※タイトルは20文字以内で入力してください。`
      - Bỏ trống `タグ` (`0/50`): `※タグを入力してください。`
      - Nhập 1–4 `タグ`: `※タグを5個以上入力してください`
      - Nhập > 50 `タグ`: bộ đếm `#jq-ntags-count-text` đổi sang màu đỏ (`#f00`) và lỗi submit: `※タグは50個まで入力できます。`
      - Chưa chọn `カテゴリー`: `※カテゴリーを選択してください。`
      - Chọn > 3 `カテゴリー`: `※選択できるカテゴリーは3個までです。`
      - `説明` > 200 ký tự: bộ đếm realtime đổi thành `文字数が超過しています。(X文字)` và lỗi submit: `※コメントは200文字以内で入力してください。`
      - Đã chọn file `AI/EPS` nhưng chưa chọn phiên bản (`#eps_version = "0"`): `※バージョンを選択してください。`
    - **Khi toàn bộ trường metadata/version hợp lệ nhưng thiếu `JPEGデータ`:**
      - Cuộn lên đầu trang, hiển thị inline `#required-jpg` và bật `#modal-error` với thông báo: `※JPEG データをアップロードしてください。` kèm nút `×` (`Close`) và `OK`.
    - **Lỗi hệ thống từ server khi gửi form:** Nếu quá trình lưu file trên server thất bại, trang tải lại `/creator/upload.php` và hiển thị hộp alert `システムエラー`.
  - *Confirmation State:*
    - **Xác nhận bản quyền (`#confirmCopyrightModal`):** Khi toàn bộ dữ liệu hợp lệ và bấm `新規投稿`, bật modal `【ご注意ください】` — `著作権侵害について`, gồm các nút `×`, `キャンセル` (đóng modal, giữ nguyên toàn bộ dữ liệu đã nhập trên form) và `アップロード` (`#exec-upload`).
    - **Xác nhận reset tag (`#reset-tags`):** Khi bấm nút `タグをリセット`, bật modal `タグをリセットしてもよろしいですか？` kèm nút `×`, `OK` (`#reset-ntags`) và `キャンセル`.
  - *Success State:*
    - Sau khi bấm `アップロード` (`#exec-upload`) trên `#confirmCopyrightModal`, trang tải lại `/creator/upload.php` ở trạng thái form trống ban đầu và hiển thị hộp thông báo (`alert`) ngay dưới tiêu đề `イラストの投稿`:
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
| 1 | **JPEGデータ** (`#jpg_path`, `name="jpg_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | **Y** (`※必須`) | Chưa chọn file | `accept="image/jpeg"`, `multiple=false`. Tối đa 10MB (`>10MB` báo JS `alert`). Kiểm tra sau khi các trường metadata đã hợp lệ; nếu thiếu báo `#required-jpg` và `#modal-error`: `※JPEG データをアップロードしてください。`. |
| 2 | **AIまたはEPSデータ** (`#eps_path`, `name="eps_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | N | Chưa chọn file | `accept=".ai, .eps, application/illustrator, application/pdf, application/postscript, application/octet-stream"`, `multiple=false`. Tối đa 10MB; phải có đuôi `.ai`/`.eps` và header chứa `%!PS-Adobe` hoặc `%PDF`, sai sẽ báo JS `alert` và xóa file. Khi hợp lệ hiển thị tên file + icon `×` (`onRemoveAI()`) và mở `#jq_eps_version_area`. |
| 3 | **Phiên bản Illustrator** (`#eps_version`, `name="eps_version"`) | Select (ẩn mặc định trong `#jq_eps_version_area`) | **Y** (nếu đã chọn AI/EPS) | Mặc định: `""` (`value="0"`).<br>Options (19): `""`, `illustrator 8`, `illustrator 9`, `illustrator 10`, `illustrator CS`, `illustrator CS2`, `illustrator CS3`, `illustrator CS4`, `illustrator CS5`, `illustrator CS6`, `illustrator CC`, `illustrator 2020`, `illustrator 2021`, `illustrator 2022`, `Illustrator 2023`, `Illustrator 2024`, `Illustrator 2025`, `eps（illustrator以外で作成）`, `iPad版Illustrator(iOS)`. | Ẩn khi chưa chọn file AI/EPS; tự động hiển thị khi chọn file AI/EPS hợp lệ và ẩn lại khi bấm `×` gỡ file. Nếu đã có file AI/EPS mà để `value="0"` khi submit sẽ báo `※バージョンを選択してください。`. |
| 4 | **PNGデータ** (`#png_path`, `name="png_path"`) | File Upload (Kéo-thả hoặc nút `ファイルを選択`) | N | Chưa chọn file | `accept="image/png"`, `multiple=false`. Tối đa 10MB (`>10MB` báo JS `alert`). Hiển thị thumbnail preview khi chọn file PNG hợp lệ. |
| 5 | **タイトル** (`#ttl`, `name="title"`) | Text Input | **Y** | Trống.<br>Placeholder: `タイトルを入力` | Không có HTML `maxlength` cứng trên DOM. Bộ đếm `#caution1`: trống hiện `タイトルが未入力です。（最大20文字）`; 1–20 ký tự hiện `ただいまX文字です。`; >20 ký tự hiện `文字数が超過しています。(X文字)`. Khi submit: trống báo `※タイトルを入力してください。`; >20 ký tự báo `※タイトルは20文字以内で入力してください。`. |
| 6 | **タグ (Preset Dropdown)** (`#store-tags`) + **タグをリセット** | Select2 Combobox + Button | N | Trống. Nếu chưa có preset hiển thị `結果が見つかりません`. | Chọn preset sẽ thay thế tag hiện tại bằng tag từ preset. Nút `タグをリセット` mở modal `#reset-tags` (`タグをリセットしてもよろしいですか？`); bấm `OK` (`#reset-ntags`) sẽ xóa toàn bộ tag (`0/50`) và reset `#store-tags`. Kèm link `タグの考え方、入力方法について詳しく見る` (`target="_blank"`). |
| 7 | **タグ (Tag Editor)** (`#ntags`, `name="ntags"`, `.tag-editor`) | Tag Input / Textarea | **Y** | Trống, bộ đếm `#jq-ntags-count-text`: `0/50`.<br>Placeholder: `タグを入力` | Delimiter: `' ,;、　'` và phím `Enter`. Tự bỏ qua tag trùng lặp và chuỗi chỉ chứa khoảng trắng (half-width / `\u3000`). Chặn ký tự `#`, `＃`, `【`, `】`, `[`, `]` bằng `alert`. Client cho tạo tới 150 tag và không chặn cứng 15 ký tự mỗi tag `[Assumption / Cần xác nhận với PO/Dev: Giới hạn 15 ký tự/tag có thể được kiểm tra ở backend]`; nếu >50 tag số đếm đổi màu đỏ (`#f00`). Khi submit: 0 tag báo `※タグを入力してください。`; 1–4 tag báo `※タグを5個以上入力してください`; >50 tag báo `※タグは50個まで入力できます。`. |
| 8 | **カテゴリー** (`name="cb_cate[]"`) | Checkbox Group (30 options) | **Y** | Không có ô nào được chọn | **30 danh mục:** `花・植物`, `ビジネス`, `チラシ`, `名刺`, `医療・福祉`, `人物`, `動物・生き物`, `乗り物`, `フレーム`, `生活`, `食べ物`, `文具`, `春`, `夏`, `秋`, `冬`, `背景・壁紙`, `バナー`, `スポーツ`, `ポストカード`, `学校プリント用 ※1`, `アイコン`, `セット ※2`, `文字`, `筆文字`, `萌え系`, `年賀状 ※3`, `ファッション`, `クリスマス`, `その他 ※4`.<br>Cho phép tick nhiều ô trên UI nhưng submit giới hạn tối đa **3** danh mục; nếu 0 ô báo `※カテゴリーを選択してください。`; nếu >3 ô báo `※選択できるカテゴリーは3個までです。`. Tick `その他 ※4` (`#その他-91`) sẽ bỏ chọn và khóa (`disabled`) 29 danh mục còn lại. |
| 9 | **説明** (`#illust_comment`, `name="illust_comment"`) | Textarea | N | Trống.<br>Placeholder: `このイラストの説明を自由にご入力ください。最大200文字まで。` | Không có HTML `maxlength` trên DOM. Bộ đếm `#cmt-caution1`: <=200 ký tự hiện `ただいまX文字です。`; >200 ký tự hiện `文字数が超過しています。(X文字)` và khi submit báo `※コメントは200文字以内で入力してください。`. |
| 10 | **AI（人工知能）の使用有無** (`#illust_ai_status`) | Checkbox | N | Chưa tick (`checked=false`) | Đang bị phủ overlay `ac-p-2 bg-opacity-30` chặn click do hệ thống tạm ngưng nhận ảnh AI. |
| 11 | **URL công cụ/tác phẩm AI** (`#illust_ai_url`) | Text Input | N | Trống.<br>Placeholder: `https://www.ac-illust.com/` | Trạng thái `disabled=true`. |
| 12 | **Ghi chú gói AI / Bản quyền AI** (`#author_note_ai`) | Textarea | N | Trống.<br>Placeholder: `AI使用に関する特記事項がある場合はこちらに入力してください。` | Trạng thái `disabled=true`. |
| 13 | **著作権確認および特記事項 — URL đã công bố** (`name="author_check_urls[]"`) | Text Input + Button `履歴` + Button `削除` | N | Mặc định 1 dòng trống.<br>Placeholder: `https://www.ac-illust.com/` | `maxLength=2000`. Link `さらに追加` (`addMoreURLInput()`) thêm dòng mới. Nút `削除`: nếu chỉ còn 1 dòng sẽ xóa trắng giá trị ô input nhưng giữ lại dòng; nếu >1 dòng sẽ xóa dòng tương ứng. Nút `履歴` mở modal `#add-photo-url` (`URLの選択`, nếu trống hiện `登録履歴がありません。`). |
| 14 | **著作権確認および特記事項 — Ghi chú riêng** (`#author_note`, `name="author_note"`) | Textarea | N | Trống.<br>Placeholder: `例：自分で撮影した写真をトレースしたイラストです。` | Dành cho thông tin nội bộ gửi đội kiểm duyệt (`※この情報はサイト上では公開されません`). |
| 15 | **新規投稿** (`#submit_btn`, `name="new"`) | Submit Button | - | `enabled` | Kích hoạt validate client-side; nếu lỗi hiện inline + `#modal-error`; nếu hợp lệ toàn bộ sẽ mở modal xác nhận `#confirmCopyrightModal`. |
| 16 | **Modal xác nhận bản quyền** (`#confirmCopyrightModal`) | Modal (Buttons: `×`, `キャンセル`, `アップロード`) | - | Ẩn cho đến khi bấm `新規投稿` hợp lệ | Bấm `キャンセル` hoặc `×` để hủy submit và giữ nguyên dữ liệu form; bấm `アップロード` (`#exec-upload`) để bật loading overlay và gửi `POST /creator/upload.php`. |

### 3.3. Chế độ Chỉnh sửa tác phẩm (`/creator/upload.php?mode=read&no=<id>`)
*(Mở khi bấm link `編集` của tác phẩm đang ở trạng thái `審査中` trên `/creator/upload_lst.php`)*
- **Heading trang:** `イラストデータの編集`.
- **Khác biệt giao diện & trường dữ liệu so với chế độ Đăng mới:**
  - Khu vực upload file (`JPEGデータ`, `AIまたはEPSデータ`, `PNGデータ`) bị ẩn và thay bằng thông tin chỉ đọc: `イラスト画像`, `管理ID` (`<id>`), `制作者` (`<creator_id>`). Không cho phép thay đổi file ảnh đã tải lên.
  - Các trường metadata (`タイトル`, `タグ`, `カテゴリー`, `説 明`, `著作権確認および特記事項`) được nạp sẵn dữ liệu hiện có của tác phẩm và áp dụng cùng bộ quy tắc validation phía client.
  - Nút submit đổi tên thành **`保存`** (`#submit_btn`, hidden `mode="read_upd"`), kèm link **`管理ページに戻る`** trỏ về `./upload_lst.php`.
  - Khi bấm `保存` với dữ liệu hợp lệ, hệ thống **không** mở `#confirmCopyrightModal` mà bật loading overlay và `form.submit()` trực tiếp. `[Assumption / Cần xác nhận với PO/Dev: Đường dẫn chuyển hướng và nội dung thông báo thành công sau khi bấm 保存.]`

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Điều kiện hiển thị & khóa theo hệ thống:**
  - Khu vực **AI（人工知能）の使用有無** bị khóa tương tác bởi lớp overlay `bg-opacity-30` và `illust_ai_url` / `author_note_ai` bị `disabled`.
  - Trường **Phiên bản Illustrator** (`#jq_eps_version_area`) chỉ hiển thị khi đã chọn file `AI/EPS` hợp lệ và trở thành bắt buộc chọn (`value != "0"`).
- **Thứ tự kiểm tra Validation khi bấm `新規投稿`:**
  - Bước 1: Kiểm tra toàn bộ trường metadata (`タイトル`, `タグ`, `カテゴリー`, `説明`, `Phiên bản Illustrator` nếu có file AI/EPS) bằng jQuery Validate; nếu có lỗi thì tô nền `#FCF0F1`, gắn inline error và mở `#modal-error`.
  - Bước 2: Chỉ khi bước 1 hợp lệ toàn bộ mới kiểm tra đến `JPEGデータ` bắt buộc (`#jpg_path_hash`); nếu thiếu thì cuộn lên đầu trang, gắn `#required-jpg` và mở `#modal-error`.
  - Bước 3: Khi bước 1 & 2 hợp lệ mới mở `#confirmCopyrightModal`; phải bấm `アップロード` (`#exec-upload`) mới gửi form lên server.
- **Quy tắc chọn Danh mục (Category):**
  - Cho phép tick trên UI nhưng khi kiểm tra chỉ hợp lệ tối đa **3** danh mục (`※選択できるカテゴリーは3個までです。`).
  - Khi tick **`その他 ※4`** (`#その他-91`), toàn bộ danh mục khác bị bỏ chọn và đặt trạng thái **`disabled`**; bỏ tick `その他 ※4` sẽ mở khóa lại 29 danh mục kia.
- **Quy tắc Tag (`#ntags`):**
  - Hợp lệ khi có từ **5 đến 50 tag**; mỗi tag không được chứa ký tự `#`, `＃`, `【`, `】`, `[`, `]`.
  - Tag trùng lặp hoặc chỉ có khoảng trắng (half-width / `\u3000`) bị tự động bỏ qua.
  - Bấm `タグをリセット` mở modal xác nhận `#reset-tags` trước khi xóa toàn bộ tag.
- **Quy tắc Danh sách URL xác minh bản quyền (`author_check_urls[]`):**
  - Bấm `さらに追加` chèn thêm 1 hàng input URL (`maxLength=2000`) + `履歴` + `削除`.
  - Bấm `削除`: giữ lại tối thiểu 1 dòng (chỉ xóa trắng text nếu còn 1 dòng); xóa hẳn dòng nếu có từ 2 dòng trở lên.
  - Bấm `履歴` tải danh sách lịch sử qua `GET /creator/ajax/data_url.php`; trong modal `URLの選択` có nút `選択` (điền vào ô URL) và `削除` (hiện `confirm("本当に削除しますか？")` và gọi `POST /creator/ajax/data_url.php`).
- **Điều hướng (Navigation):**
  - Link `タグの考え方、入力方法について詳しく見る` mở tab mới (`target="_blank"`).
  - Các link `⇒イラストレーターヘルプ` và `⇒イラストレーターよくあるご質問` điều hướng tới trang hướng dẫn/FAQ tương ứng.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `GET /creator/ajax/data_url.php` (`200 OK`) — Tải lịch sử URL xác minh bản quyền khi bấm `履歴`.
  - `POST /creator/ajax/data_url.php` — Xóa một URL khỏi lịch sử trong modal `URLの選択` (`action=delete`, `id`).
  - `POST /creator/upload.php` — Submit form (`multipart/form-data`) sau khi bấm `アップロード` (`#exec-upload`).
- **Console / Network bất thường:** Không ghi nhận lỗi JS/HTTP từ các endpoint nghiệp vụ của màn hình upload (các lỗi console trên staging thuộc widget ngoài như `karte.io` 503 và `pinnedpost.php` CORS).
- **Lưu ý tương tác đặc biệt:**
  - `Select2` (`#store-tags`) và `jQuery Tag Editor` (`#ntags`) là widget bọc bên ngoài thẻ `<select>` / `<textarea>` gốc.
  - Phím tắt `Enter` trong `#modal-error` đóng modal; nhập tag trong `.tag-editor input` cần xử lý IME an toàn (hỗ trợ delimiter `' ,;、　'` và `Enter`).
  - Khi bấm `#exec-upload`, màn hình phủ overlay loading toàn trang (`z-index: 99999`) trước khi `form.submit()`.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Phân quyền truy cập URL `/creator/upload.php`):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`).
  - **When:** Truy cập trực tiếp URL `/creator/upload.php`.
  - **Then:** Hệ thống chặn truy cập màn hình upload và chuyển hướng về `/creator/?back_url=%2Fcreator%2Fupload.php` (`イラストAC　イラストレーター　ログイン`).

- **AC-02 (Validate khi bấm Submit để trống form):**
  - **Given:** Creator đang ở màn hình `/creator/upload.php` với form trống.
  - **When:** Bấm nút `新規投稿`.
  - **Then:** Hiển thị thông báo lỗi inline tại 3 trường (`※タイトルを入力してください。`, `※タグを入力してください。`, `※カテゴリーを選択してください。`) và bật modal `#modal-error` liệt kê đầy đủ các lỗi trên cùng nút `OK` / `Close`.

- **AC-03 (Validate theo thứ tự: metadata hợp lệ nhưng thiếu JPEG hoặc thiếu phiên bản AI/EPS):**
  - **Given:** Creator đã nhập `タイトル` (1–20 ký tự), 5–50 `タグ`, chọn 1–3 `カテゴリー`, nhưng chọn file `AI/EPS` mà để trống `#eps_version`, hoặc chưa chọn `JPEGデータ`.
  - **When:** Bấm nút `新規投稿`.
  - **Then:** Kiểm tra `#eps_version` trước (`※バージョンを選択してください。`); khi toàn bộ metadata/version hợp lệ mà thiếu JPEG mới bật `#modal-error` với thông báo `※JPEG データをアップロードしてください。` và hiển thị `#required-jpg`.

- **AC-04 (Validate độ dài và quy tắc nhập liệu trường `タイトル`, `説明`, `タグ`, `ファイル`):**
  - **Given:** Creator đang nhập liệu trên form upload.
  - **When:** Nhập `タイトル` > 20 ký tự, `説明` > 200 ký tự, nhập 1–4 hoặc > 50 tag, nhập tag chứa `#【 】[]`, chọn file > 10MB hoặc file `AI/EPS` sai định dạng/header.
  - **Then:** Hệ thống hiển thị đúng bộ đếm vượt ngưỡng (`文字数が超過しています。`), `alert` chặn file/ký tự cấm ngay lúc thao tác, hoặc hiển thị đúng thông báo lỗi tương ứng khi submit.

- **AC-05 (Upload tác phẩm thành công — Happy Path):**
  - **Given:** Creator đã chọn file `JPEGデータ` hợp lệ (≤ 10MB, RGB), nhập `タイトル` (1–20 ký tự), 5–50 `タグ` và chọn 1–3 `カテゴリー` (hoặc `その他 ※4`).
  - **When:** Bấm nút `新規投稿`, sau đó bấm nút `アップロード` (`#exec-upload`) trên modal `#confirmCopyrightModal`.
  - **Then:** Giao diện hiển thị loading overlay, gửi `POST /creator/upload.php`, tải lại trang với form reset và hiển thị thông báo thành công `投稿イラストの新規登録を受け付けました。`.

- **AC-06 (Hủy tại modal xác nhận bản quyền):**
  - **Given:** Creator đã điền đầy đủ thông tin hợp lệ và bấm `新規投稿` để mở `#confirmCopyrightModal`.
  - **When:** Bấm nút `キャンセル` (hoặc `×`).
  - **Then:** Modal đóng lại, không gửi request upload lên server và giữ nguyên toàn bộ dữ liệu đã nhập trên form.

- **AC-07 (Giới hạn danh mục, khóa chéo `その他 ※4` và reset tag có xác nhận):**
  - **Given:** Creator đang thao tác ở mục `カテゴリー` và `タグ`.
  - **When:** Tick quá 3 danh mục rồi submit; tick `その他 ※4` khi đã chọn danh mục khác; hoặc bấm `タグをリセット`.
  - **Then:** Chọn quá 3 danh mục bị báo lỗi `※選択できるカテゴリーは3個までです。`; tick `その他 ※4` bỏ chọn và `disabled` 29 danh mục khác; bấm `タグをリセット` mở modal `#reset-tags` và chỉ xóa toàn bộ tag khi xác nhận `OK`.

- **AC-08 (Khóa khai báo AI khi hệ thống tạm ngưng nhận ảnh AI):**
  - **Given:** Hệ thống đang hiển thị cảnh báo tạm ngưng tiếp nhận ảnh AI.
  - **When:** Creator quan sát hoặc cố gắng tương tác vào khu vực `AI（人工知能）の使用有無`.
  - **Then:** Checkbox AI bị lớp overlay `bg-opacity-30` chặn thao tác và 2 ô nhập liệu (`illust_ai_url`, `author_note_ai`) ở trạng thái `disabled`.

- **AC-09 (Quản lý danh sách URL xác minh bản quyền `author_check_urls[]`):**
  - **Given:** Creator đang ở khu vực `著作権確認および特記事項` (mặc định có 1 dòng URL).
  - **When:** Bấm `さらに追加`, bấm `削除` ở dòng thứ 2 hoặc dòng mặc định đầu tiên, hoặc bấm `履歴`.
  - **Then:** `さらに追加` thêm dòng URL mới; `削除` ở dòng thứ 2 xóa dòng đó còn ở dòng đầu tiên duy nhất chỉ xóa trắng giá trị; `履歴` gọi `GET /creator/ajax/data_url.php` và mở modal `URLの選択` (`登録履歴がありません。` nếu trống).

- **AC-10 (Luồng liên kết E2E: Đăng tải ➔ Danh sách ➔ Chỉnh sửa ➔ Xóa):**
  - **Given:** Creator hoàn tất đăng tải tác phẩm mới tại `/creator/upload.php`.
  - **When:** Điều hướng sang `/creator/upload_lst.php`, tìm kiếm tác phẩm vừa đăng, mở `編集` (`/creator/upload.php?mode=read&no=<id>`) để cập nhật metadata và quay lại thực hiện xóa.
  - **Then:** Tác phẩm mới hiển thị đúng metadata và trạng thái `審査中` trên danh sách; chế độ Edit nạp đúng dữ liệu cũ và lưu cập nhật đồng bộ về danh sách; thao tác xóa dọn sạch tác phẩm khỏi danh sách.
