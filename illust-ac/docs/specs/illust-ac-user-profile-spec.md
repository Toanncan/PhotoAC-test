# Đặc tả chức năng: Hồ sơ hội viên & Trạng thái gói (User Profile)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/user/profile.php`
- **URL Route & Query Params:**
  - Trang hồ sơ chính: `/user/profile.php` (không redirect sang `/user/profile/edit` như Photo-AC).
  - Iframe chỉnh sửa thông tin tài khoản SSO (mở trong modal `#sso_profile_modal`): `https://test-accounts.ac-illust.com/personal-info/iframe/<session_token>?serviceURL=https%3A%2F%2Ftest-toan.ac-illust.com&lang=jp`.
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp trên **Guest**, **Free User**, và **Premium User** (trước và sau khi nâng cấp gói).
- **Mục đích chức năng:** Hiển thị trạng thái gói hội viên (`会員種別`), phương thức thanh toán, tùy chọn quảng cáo, liên kết quản lý thẻ/hủy gói và cung cấp cửa sổ chỉnh sửa thông tin cá nhân (Avatar, Email, Mật khẩu, Nickname, Ngày sinh, Cài đặt nhận email, Hủy tài khoản).
- **Màn hình liên kết:**
  - [`illust-ac-premium-register-spec.md`](./illust-ac-premium-register-spec.md) (`/main/premium/campaign.php?target=all`) — Mở từ link `プレミアム会員に登録する` khi tài khoản đang là Free User (gói Cá nhân).
  - [`illust-ac-premium-business-spec.md`](./illust-ac-premium-business-spec.md) (`/main/premium/business.php`) — Gói Doanh nghiệp (có thêm tùy chọn thành viên/miễn phí No-Ads).
  - [`illust-ac-premium-noads-spec.md`](./illust-ac-premium-noads-spec.md) (`/main/premium/noads_campaign.php` & `/user/premium/cancel/noads/`) — Mở từ link `広告非表示サービスで高速表示する` (khi chưa đăng ký) hoặc `広告非表示オプションを終了する` (khi đã đăng ký).
  - [`illust-ac-premium-leave-spec.md`](./illust-ac-premium-leave-spec.md) (`/user/premium/b/leave.php`) — Mở từ link `解約：会員資格を終了する`.
  - [`illust-ac-user-receipts-spec.md`](./illust-ac-user-receipts-spec.md) (`/user/receipts.php`) — Cùng thuộc menu MyPage bên trái (`領収書発行`), phản ánh lịch sử thanh toán của gói đang hiển thị tại `会員種別`.
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User | Premium User | Creator |
|---|---|---|---|---|
| **Truy cập `/user/profile.php`** | Chuyển hướng tới trang đăng nhập SSO `https://test-accounts.ac-illust.com/login?serviceURL=...` | ✅ Truy cập màn hình `プロフィールページ編集` | ✅ Truy cập màn hình `プロフィールページ編集` | `[Assumption / Cần xác nhận với PO/Dev: Hành vi nếu tài khoản chỉ đăng ký Creator]` |
| **Bảng thông tin gói (`table`)** | N/A (redirect) | Chỉ hiển thị **1 dòng** `会員種別`: `無料会員（プレミアム会員に登録する ）` | Hiển thị **5 dòng**: `会員種別`, `お支払い方法`, `解約` (`Paid顧客番号` nếu thanh toán Paid), `広告非表示オプション`/`広告非表示サービス`, `クレジットカード情報` *(nếu thanh toán Thẻ)* | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Popup PR Ngày sinh nhật (`#prBirthdayModal`)** | N/A | Hiển thị tự động khi chưa cấu hình hoặc nhắc nhập sinh nhật (che nút bên dưới cho tới khi bấm `Close`) | Không bật `#prBirthdayModal` ngay sau khi chuyển sang Premium trong phiên vừa nâng cấp | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Sidebar MyPage bên trái (`メニュー`)** | N/A | Có 10 mục cơ bản (`マイページ`, `プロフィール編集`, `コレクション`, `ダウンロード履歴`, `購入済みの素材`, `コメント一覧`, `ファン一覧`, `イラストリクエスト`, `領収書発行`, `ログアウト`) | Có thêm 4 mục dành cho Premium: `非表示イラストレーター一覧`, `プレミアム会員特典`, `今週のメルマガ素材`, `お支払い方法のご変更（Paid利用お申込み）` *(hoặc `お支払い方法のご変更` `/user/credit_card/change_method.php` khi đang dùng Paid)* | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Nút `プロフィールを編集する`** | N/A | ✅ Mở modal `#sso_profile_modal` chứa iframe AC Accounts (`/personal-info/iframe/...`) | ✅ Mở modal `#sso_profile_modal` chứa iframe AC Accounts (`/personal-info/iframe/...`) | `[Assumption / Cần xác nhận với PO/Dev]` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path (Xem thông tin gói & Chỉnh sửa hồ sơ SSO)
1. Người dùng (Free User hoặc Premium User) truy cập `/user/profile.php` (hoặc bấm `プロフィール編集` trên menu MyPage).
2. Nếu popup `#prBirthdayModal` hiển thị, người dùng bấm nút đóng (`Close`) để tương tác với trang.
3. Người dùng kiểm tra thông tin trạng thái gói tại bảng `会員種別`.
4. Nếu muốn cập nhật Avatar, Mật khẩu, Nickname, Ngày sinh hoặc Cài đặt nhận email, người dùng bấm nút **`プロフィールを編集する`** (`.button-go-to-sso-profile`).
5. Hệ thống mở modal **`#sso_profile_modal`** tải giao diện `プロフィール` từ `test-accounts.ac-illust.com`.
6. Người dùng chỉnh sửa thông tin hợp lệ (bắt buộc thay đổi `ニックネーム` nếu vẫn đang là giá trị mặc định che sao lúc mới tạo) và bấm **`送 信`** (`#btnSubmit`) để lưu.

### 2.2. Các trạng thái giao diện (UI States)
- **Initial State — Free User:**
  - Heading `<h1>`: `プロフィールページ編集`.
  - Bảng thông tin chỉ có 1 hàng `会員種別`: `無料会員（プレミアム会員に登録する ）` với link trỏ tới `https://test-toan.ac-illust.com/main/premium/campaign.php?target=all`.
  - Nút CTA đỏ **`プロフィールを編集する`** nằm ngay bên dưới bảng.
  - Có thể xuất hiện modal quảng bá sinh nhật **`#prBirthdayModal`** đè lên màn hình khi mới truy cập.
- **Initial State — Premium User (Thanh toán Thẻ tín dụng / Paid):**
  - Bảng thông tin hiển thị **5 hàng**:
    1. `会員種別`: Tên gói (`プレミアム会員（毎年更新プラン）`), thời hạn kỳ hiện tại kèm trạng thái (`2026年12月07日〜2027年12月06日（決済完了）`), ngày gia hạn kế tiếp (`2027年12月07日～（自動更新）`), và **đơn giá gia hạn chuẩn** (`税別17,182円（税込18,900円）/ 年`).
    2. `お支払い方法`: `クレジットカード` (hoặc `Paid`).
    3. *Nếu Paid:* **`Paid顧客番号`** hiển thị mã khách hàng Paid (vd `BUY-8606b1678ad89af8`) ngay dưới `お支払い方法`; *nếu Thẻ tín dụng:* hiển thị hàng **`クレジットカード情報: 編集する`** (`/user/credit_card/`).
    4. `解約`: Link `会員資格を終了する` (`/user/premium/b/leave.php`).
    5. `広告非表示オプション` / `広告非表示サービス`:
       - *Khi chưa đăng ký No-Ads:* Nhãn `広告非表示オプション` (hoặc `広告非表示サービス` ở giao diện Paid), nội dung `未加入（広告非表示サービスで高速表示する）` (`/main/premium/noads_campaign.php`).
       - *Khi đã đăng ký No-Ads (VD gói Trial 1 tháng):* Nhãn `広告非表示サービス`, nội dung `加入済み（2027年01月06日まで0円）`, `税別2,573円（税込2,830円）／年` (kèm icon `?` tooltip hiển thị phần thu pro-rata kỳ đầu `2027年01月07日〜2027年12月06日 税別2,354円（税込2,589円）`), và link **`広告非表示オプションを終了する`** (`/user/premium/cancel/noads`).
  - *Mục đổi phương thức từ Paid (`/user/credit_card/change_method.php`):* Người dùng Paid có thể bấm `お支払い方法のご変更` trên menu trái để chuyển từ `Paid` sang thanh toán Thẻ tín dụng (áp dụng từ kỳ gia hạn kế tiếp).
  - *Trạng thái đang Tạm nghỉ gói (`休会中` sau `/user/pause_complete.php`):* Header đổi thành **`プレミアム会員（休会中）`**, trong `会員種別` xuất hiện thêm dòng **`休会有効期限：<ngày>まで`** (ngày `自動更新` được lùi thêm tương ứng số tháng nghỉ), và link ở hàng `解約` đổi từ `会員資格を終了する` thành **`会員資格を再開/終了する`** (`/user/premium/b/leave.php`).
  - *Trạng thái sau khi hủy gói (`/user/premium/leave_complete.php`):* Tài khoản ngay lập tức hoàn nguyên về bảng 1 dòng **`会員種別: 無料会員（プレミアム会員に登録する ）`** (đồng thời hủy luôn `広告非表示サービス` nếu đang bật).
  - *Lưu ý trạng thái tài khoản lỗi gia hạn (quan sát modal `#suspended-modal` trong DOM):* Nếu gia hạn thất bại, hệ thống có modal cảnh báo `プレミアム会員の更新に失敗しました。プレミアム会員機能が制限されています。` kèm link cập nhật thẻ/tái thanh toán. `[Assumption / Cần xác nhận với PO/Dev: Chưa tái lập trực tiếp trạng thái thẻ hết hạn trên staging]`
- **Modal Edit State (`#sso_profile_modal`):**
  - Mở khi bấm `プロフィールを編集する`, hiển thị iframe full chiều cao từ `test-accounts.ac-illust.com/personal-info/iframe/...`.
  - Phía trên cùng của iframe có 2 link điều hướng: `SNSの連携` (`/personal-info?targetModal=connectedAccountModal`) và `ログアウト`.
- **Validation / Error State (trong `#sso_profile_modal`):**
  - Khi bấm **`送 信`** (`#btnSubmit`) mà `ニックネーム` vẫn giữ nguyên chuỗi mặc định hệ thống sinh khi đăng ký (dạng che sao `a****...m`): hiển thị thông báo đỏ **`※必須です。`** và **`初期設定のままの場合、必ず変更する必要があります。`**.
  - `[Assumption / Cần xác nhận với PO/Dev: Thông báo lỗi cụ thể khi nhập sai định dạng email, mật khẩu <8 ký tự, mật khẩu xác nhận không khớp, hoặc upload ảnh avatar không phải JPEG / >1MB.]`
- **Confirmation / Unsubscribe Modal State (trong `#sso_profile_modal`):**
  - Khi bấm `退会は こちら >`, mở modal **`本当に退会しますか？`** cảnh báo việc xóa tài khoản sẽ khóa đăng nhập toàn bộ AC sites, yêu cầu nhập email vào ô `メールアドレスを入力` và bấm `退会する` (`#btnConfirm`) hoặc `キャンセル`. Sau khi gửi sẽ hiển thị bước nhắc xác nhận qua email (`“退会”処理はまだ完了しておりません`).

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Bảng thông tin Hội viên trên `/user/profile.php`
| STT | Tên mục (`th` / `td`) | Hiển thị ở Free User | Hiển thị ở Premium User | Selector & Hành vi |
|---|---|---|---|---|
| 1 | **会員種別** | `無料会員（プレミアム会員に登録する ）` | `プレミアム会員（毎年更新プラン）`<br>Kỳ hiệu lực + `(決済完了)`<br>Ngày `（自動更新）`<br>`税別17,182円（税込18,900円）/ 年` | `tr:has-text("会員種別")`. Link `プレミアム会員に登録する` đi tới `/main/premium/campaign.php?target=all`. |
| 2 | **お支払い方法** | *Ẩn* | `クレジットカード` hoặc `Paid` | Chỉ hiển thị khi là Premium User. |
| 3 | **Paid顧客番号** *(chỉ Paid)* | *Ẩn* | Mã định danh Paid (vd `BUY-8606b1678ad89af8`) | Chỉ hiển thị khi thanh toán qua Paid; nếu dùng Thẻ tín dụng sẽ thay bằng hàng `クレジットカード情報`. |
| 4 | **解約** | *Ẩn* | Link `会員資格を終了する` | `href="https://test-toan.ac-illust.com/user/premium/b/leave.php"`. |
| 5 | **広告非表示オプション / 広告非表示サービス** | *Ẩn* | - Chưa đăng ký: `未加入（広告非表示サービスで高速表示する）` (`/main/premium/noads_campaign.php`)<br>- Đã đăng ký: `加入済み（<ngày>まで0円）` + `税別2,573円（税込2,830円）／年` + link `広告非表示オプションを終了する` (`/user/premium/cancel/noads`) | Tooltip `?` giải thích cách tính pro-rata để đồng bộ ngày gia hạn với gói Premium chính. |
| 6 | **クレジットカード情報** *(chỉ Credit Card)* | *Ẩn* | Link `編集する` | `href="/user/credit_card/"` (hiển thị với phương thức Credit Card). |
| 7 | **プロフィールを編集する** | Button/Link đỏ (`.button-go-to-sso-profile`) | Button/Link đỏ (`.button-go-to-sso-profile`) | Thuộc tính `data-toggle="modal"`, `data-target="#sso_profile_modal"`, mở modal chỉnh sửa hồ sơ SSO. |

### 3.2. Form Chỉnh sửa Hồ sơ trong `#sso_profile_modal` (Iframe AC Accounts)
| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **アイコン — アイコンを選択** | Button (reset) + Modal | N | Ảnh avatar mặc định | Mở modal chọn avatar có sẵn theo 3 tab: `人物` (`#human-tab`), `写真` (`#photo-tab`), `その他` (`#various-tab`). |
| 2 | **アイコン — ファイルを選択** (`#avatar`, `#selectfile`) | File Upload (`name="image"`) | N | Chưa chọn file | Hỗ trợ tải ảnh đại diện; ghi chú UI: `JPEG 1MB まで`. (`accept` không khai báo cứng trên DOM). |
| 3 | **メールアドレス** (`#email`, `name="email"`) | Email Input | Y | Email đang đăng nhập | `type="email"`. |
| 4 | **パスワード** (`name="password"`, `name="confirm_password"`) | 2 Password Inputs | N (chỉ khi đổi) | Trống (Placeholders: `新しいパスワード`, `パスワードを確認する`) | Ghi chú UI: `英数字と記号を組み合わせて、8文字以上の文字列を入力してください。`. |
| 5 | **ニックネーム** (`#nick_name`, `name="nick_name"`) | Text Input | **Y** (`※必須です。`) | Giá trị che sao mặc định ban đầu (vd `a***m`) | Placeholder: `ニックネームを入力`. Không có `maxlength` cứng trên DOM. Nếu giữ nguyên giá trị mặc định ban đầu khi bấm `送 信` sẽ báo `初期設定のままの場合、必ず変更する必要があります。`. |
| 6 | **誕生日（年／月／日）** (`name="birthday_year"`, `birthday_month`, `birthday_day`) | 3 Selects | N | `選択する` (`""`).<br>Năm: `1906`–`2016`; Tháng: `1`–`12`; Ngày: `1`–`31`. | Ghi chú: `誕生日プレゼント企画を予定しております。`. |
| 7 | **メール通知設定** (`#commentnotice`, `#email_letters`, `#email_recommend`, `#email_news`) | 4 Checkboxes | N | Tất cả mặc định `checked = true` (`value="1"`) | Gồm: `コメントの返信通知`, `定期メルマガ※` (kèm link xem mẫu), `おすすめ素材のメール`, `ACサイト ニュースレター`. |
| 8 | **退会は こちら >** | Button mở Modal | - | - | Mở modal xác nhận xóa tài khoản (`本当に退会しますか？`) gồm input `email` (`メールアドレスを入力`), nút `退会する` (`#btnConfirm`) và `キャンセル`. |
| 9 | **送 信** (`#btnSubmit`) | Submit Button | - | `enabled` | Submit `POST` tới `/personal-info?serviceURL=...&global_session_id=...`. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Đơn giá hiển thị tại `会員種別`:** Mục `会員種別` trên `/user/profile.php` luôn hiển thị **giá chuẩn gia hạn (`税別17,182円（税込18,900円）/ 年`)**, **không** hiển thị giá giảm 20% Time Sale (`15,121円`) của kỳ thanh toán đầu tiên. Đây là điểm cần phân biệt khi đối chiếu dữ liệu với màn hình `confirm.php`, Email và Hóa đơn PDF.
- **Tài khoản SSO dùng chung:** Thông tin `メールアドレス`, `パスワード`, `ニックネーム`, `アイコン`, `誕生日` được quản lý tập trung tại `test-accounts.ac-illust.com` thông qua `#sso_profile_modal` và áp dụng đồng bộ cho mọi dịch vụ AC Works.
- **Ép đổi Nickname mặc định:** Tài khoản mới tạo bằng email tự động sinh nickname che sao; hệ thống bắt buộc người dùng đổi sang nickname hợp lệ ở lần lưu hồ sơ đầu tiên.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `GET /user/profile.php` — Nạp trạng thái gói cước và quyền thành viên hiện tại.
  - `GET https://test-accounts.ac-illust.com/personal-info/iframe/<token>?serviceURL=...&lang=jp` — Nạp form chỉnh sửa hồ sơ trong iframe.
  - `POST https://test-accounts.ac-illust.com/personal-info?serviceURL=...&global_session_id=...` — Lưu thay đổi hồ sơ người dùng.
- **Console / Network bất thường:** Không ghi nhận lỗi nghiệp vụ ảnh hưởng chức năng trên `/user/profile.php`.
- **Lưu ý tương tác đặc biệt:**
  - Link `プロフィールを編集する` có thuộc tính `target="_blank"` kết hợp `href="javascript:void(0);"` và `data-target="#sso_profile_modal"`, thực tế mở Bootstrap Modal chứa `<iframe>` thay vì mở tab mới.
  - Trên Free User, modal `#prBirthdayModal` có thể tự hiển thị đè lên UI ngay khi vào trang và cần đóng trước khi bấm `プロフィールを編集する`.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Hiển thị Profile với Guest):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`).
  - **When:** Truy cập trực tiếp `https://test-toan.ac-illust.com/user/profile.php`.
  - **Then:** Hệ thống tự động chuyển hướng sang trang đăng nhập SSO `https://test-accounts.ac-illust.com/login?serviceURL=...`.
- **AC-02 (Hiển thị Profile với Free User):**
  - **Given:** Người dùng đăng nhập vai trò `Free User`.
  - **When:** Truy cập `/user/profile.php`.
  - **Then:** Bảng thông tin chỉ hiển thị 1 dòng `会員種別` với nội dung `無料会員（プレミアム会員に登録する ）` trỏ tới `/main/premium/campaign.php?target=all`; không hiển thị các dòng `お支払い方法`, `解約`, `広告非表示オプション`, `クレジットカード情報`.
- **AC-03 (Cập nhật Profile sau khi nâng cấp Premium — Thẻ tín dụng & Paid):**
  - **Given:** Tài khoản vừa hoàn tất nâng cấp gói `毎年更新プラン` bằng Thẻ tín dụng hoặc Paid.
  - **When:** Truy cập `/user/profile.php`.
  - **Then:** Mục `会員種別` hiển thị `プレミアム会員（毎年更新プラン）`, thời hạn kèm `(決済完了)`, ngày `(自動更新)`, giá gia hạn `税別17,182円（税込18,900円）/ 年`; với Thẻ tín dụng hiển thị `お支払い方法: クレジットカード` và `クレジットカード情報: 編集する`; với Paid hiển thị `お支払い方法: Paid`, `Paid顧客番号` (`BUY-...`), và link sidebar `お支払い方法のご変更` (`/user/credit_card/change_method.php`).
- **AC-04 (Validation khi lưu hồ sơ giữ nguyên Nickname mặc định):**
  - **Given:** Người dùng mới đăng ký mở `#sso_profile_modal` từ nút `プロフィールを編集する`.
  - **When:** Giữ nguyên giá trị `ニックネーム` mặc định và bấm `送 信`.
  - **Then:** Hệ thống chặn lưu và hiển thị lỗi đỏ `※必須です。` và `初期設定のままの場合、必ず変更する必要があります。`.
- **AC-05 (Cập nhật dòng `広告非表示サービス` sau khi đăng ký No-Ads & Quay về `無料会員` sau khi hủy gói):**
  - **Given:** `Premium User` vừa đăng ký gói dùng thử No-Ads tại `/main/premium/trial_noads_confirm.php`.
  - **When:** Truy cập `/user/profile.php`, sau đó thực hiện hủy gói tại `/user/premium/b/leave.php` và quay lại `/user/profile.php`.
  - **Then:** Khi có No-Ads, dòng thứ 4 hiển thị `広告非表示サービス: 加入済み（<ngày>まで0円）` kèm giá `税別2,573円（税込2,830円）／年`, tooltip pro-rata và link `/user/premium/cancel/noads`. Sau khi hủy gói tại `leave.php`, bảng trên `/user/profile.php` lập tức rút gọn về 1 dòng `会員種別: 無料会員（プレミアム会員に登録する ）`.
- **AC-06 (Mở Modal Xóa tài khoản `退会` trong `#sso_profile_modal`):**
  - **Given:** Người dùng mở `#sso_profile_modal` trên `/user/profile.php`.
  - **When:** Bấm `退会は こちら >`, sau đó bấm `キャンセル`.
  - **Then:** Hiển thị modal cảnh báo `本当に退会しますか？` (chứa ô `メールアドレスを入力`, nút `退会する` `#btnConfirm`), và khi bấm `キャンセル` modal đóng lại an toàn mà không gửi yêu cầu xóa tài khoản.
