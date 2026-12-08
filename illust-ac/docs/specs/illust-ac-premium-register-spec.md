# Đặc tả chức năng: Đăng ký & Nâng cấp Premium — Gói Cá nhân (Premium Individual Registration)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/main/premium/campaign.php?target=premium_sozai`
- **URL Route & Query Params:**
  - Trang chọn gói & thanh toán: `/main/premium/campaign.php` (Query Params ghi nhận: `target=premium_sozai` từ Header/Footer/User Menu; `target=all` từ `/user/profile.php`; `scroll_to=exec-step2`, `method=creditcard`, `type=c`, `scroll=credit-card`).
  - Trang xác nhận đơn đăng ký: `/main/premium/confirm.php?target=<...>&scroll_to=exec-step2&method=creditcard` (Thẻ tín dụng) hoặc `/main/premium/directdebit_confirm.php?target=<...>&scroll_to=exec-step2&method=creditcard` (Paid — `銀行振込/口座振替登録/コンビニ支払い`); callback Amazon Pay: `/main/premium/amazon_pay.php?amazonCheckoutSessionId=<id>`.
  - Trang hoàn tất đăng ký: `/main/premium/complete.php` (Thẻ tín dụng) hoặc `/main/premium/directdebit_complete.php` (Paid; ngoài ra nhánh JS còn cấu hình `/main/premium/directdebit_reviewed.php` khi ở trạng thái chờ duyệt `sts == "1"`).
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp luồng E2E từ **Free User** nâng cấp lên **Premium User (Cá nhân)**, đồng thời kiểm chứng phản hồi phân quyền với **Guest** và **Premium User**.
- **Mục đích chức năng:** Cho phép Free User nâng cấp lên gói **プレミアム会員 個人プラン** (gói cá nhân 1 tài khoản, sử dụng đồng thời trên toàn hệ sinh thái AC Works gồm イラストAC, 写真AC, シルエットAC, 動画AC, フリービーAC, ACデータ, 赤ちゃんAC, 背景切り抜き, デザインAC) với 4 chu kỳ thanh toán và 3 phương thức thanh toán. *(Đối với nhu cầu từ 2 người dùng trở lên, xem đặc tả gói Doanh nghiệp tại [`illust-ac-premium-business-spec.md`](./illust-ac-premium-business-spec.md)).*
- **Màn hình liên kết (Post-condition / Related Flows):**
  - [`illust-ac-premium-business-spec.md`](./illust-ac-premium-business-spec.md) (`/main/premium/business.php`) — Gói Doanh nghiệp (`法人プラン`, ≥2 người) liên kết từ nút `法人プラン（2名以上でお得！）はコチラ` và trình tính giá khi chọn `2 名`.
  - [`illust-ac-premium-noads-spec.md`](./illust-ac-premium-noads-spec.md) (`/main/premium/trial_noads_confirm.php` / `/main/premium/noads_campaign.php`) — Gói tùy chọn ẩn quảng cáo (`広告非表示オプション`) gợi ý ngay trên `/main/premium/complete.php`.
  - [`illust-ac-user-profile-spec.md`](./illust-ac-user-profile-spec.md) (`/user/profile.php`) — Kiểm tra cập nhật `会員種別`, chu kỳ gia hạn, phương thức thanh toán và liên kết hủy gói (`解約`).
  - [`illust-ac-user-receipts-spec.md`](./illust-ac-user-receipts-spec.md) (`/user/receipts.php`) — Kiểm tra phát sinh hóa đơn giao dịch và xuất file PDF đối soát số tiền thực trả.
  - [`illust-ac-premium-leave-spec.md`](./illust-ac-premium-leave-spec.md) (`/user/premium/b/leave.php`) — Luồng hủy gói hoặc tạm nghỉ gói (`休会制度`).
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User | Premium User (Đã đăng ký) | Creator |
|---|---|---|---|---|
| **Truy cập `/main/premium/campaign.php`** | Hiển thị trang giới thiệu gói, **áp dụng giá Time Sale 20% OFF** (nếu trong thời gian sale) | ✅ Truy cập đầy đủ trang chọn gói & form thanh toán, **áp dụng giá Time Sale 20% OFF** | Truy cập được trang landing nhưng **không hiển thị banner/giá Time Sale 20% OFF** (hiển thị giá chuẩn `¥18,900／年`) | `[Assumption / Cần xác nhận với PO/Dev: Hành vi nếu tài khoản chỉ đăng ký Creator hoặc vừa là Creator vừa là Downloader]` |
| **Click chọn phương thức thanh toán (`クレジットカード支払い` / `銀行振込/口座振替登録/コンビニ支払い`)** | Radio được chọn nhưng **không mở form nhập thẻ / form Paid** (trên staging `window.location = sso_login_url` đang bị comment out) `[Assumption / Cần xác nhận với PO/Dev: Trên Production có chuyển hướng sang SSO Login trước khi mở form thanh toán hay không]` | ✅ Mở rộng form nhập thông tin thanh toán tương ứng (`#CardNo` hoặc form Paid) | ❌ Bị chặn bởi `#alertModal`: `すでにプレミアム会員にご登録いただいております。` (nút `トップページへ` / `マイページへ`), form thanh toán không mở | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Truy cập `/user/profile.php` (link nâng cấp)** | Chuyển hướng sang SSO Login (`test-accounts.ac-illust.com/login`) | Hiển thị `無料会員（プレミアム会員に登録する ）` trỏ tới `/main/premium/campaign.php?target=all` | Không còn CTA đăng ký gói mới; hiển thị thông tin gói hiện tại và link `広告非表示オプション` | `[Assumption / Cần xác nhận với PO/Dev]` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path (Free User nâng cấp qua Thẻ tín dụng)
1. **Free User** truy cập `/main/premium/campaign.php` từ Header (`プレミアム会員登録`), User Dropdown (`プレミアム会員登録`) hoặc `/user/profile.php` (`プレミアム会員に登録する`).
2. Nếu trình duyệt có timezone ngoài Nhật Bản và chưa lưu flag `hideModalGlobal`, đóng modal cảnh báo `#alertModalGlobal` bằng nút **`登録を続ける`**.
3. Tại **ステップ1**, chọn 1 trong 4 gói (`毎月更新プラン`, `毎年更新プラン` mặc định, `2年更新プラン`, `3年更新プラン`) bằng cách bấm nút **`参加する`** trên thẻ gói.
4. Tại **ステップ2**, chọn radio **`クレジットカード支払い`** (`#method-credit`) để mở form nhập thẻ.
5. Nhập **`クレジットカード番号`** (`#CardNo`), chọn **`有効期限`** (`#expire_month` / `#expire_year`), nhập **`セキュリティコード`** (`#SecurityCode`), giữ/tick checkbox đồng ý điều khoản (`#AgreeTerms`).
6. Bấm **`プレミアム会員サービスに参加する`**.
7. Nếu hệ thống kích hoạt kiểm tra bảo mật, modal **Google reCAPTCHA** (`#modal-recaptcha-limit-card`) hiển thị; người dùng hoàn tất xác thực để hệ thống tạo token thẻ và submit sang `/main/premium/confirm.php?...&method=creditcard`.
8. Tại màn hình **`申し込み内容のご確認`** (`/main/premium/confirm.php`), kiểm tra lại tên gói, giá (đã trừ Time Sale nếu có), 4 số cuối thẻ, email, ngày tự động gia hạn, chọn đáp án cho **2 câu hỏi khảo sát (`アンケート`)** và bấm **`プレミアム会員サービスに参加する`**.
9. Hệ thống hoàn tất thanh toán, chuyển tới **`/main/premium/complete.php`** (`プレミアム会員サービス登録完了`), đồng thời gửi email xác nhận `イラストACプレミアム会員サービス登録完了のご連絡` và cập nhật quyền tài khoản sang Premium.

### 2.2. Các trạng thái giao diện (UI States)
- **Initial State (`/main/premium/campaign.php`):**
  - Với Free User trong đợt Time Sale: hiển thị thanh đếm ngược cố định **`【タイムセール】 14分56秒xx以内なら、更に20%OFF`**; 3 gói dài hạn (`毎年更新`, `2年更新`, `3年更新`) hiển thị giá gốc gạch ngang (`<del>`) kèm giá đã giảm 20%.
  - Mặc định gói **`毎年更新プラン`** (`ItemCode = "0000002"`, có badge `一番人気です！`) được chọn sẵn.
  - Cả 2 vùng form chi tiết (`.creditcard-info-show` và `.paid-info-show`) đóng mặc định; checkbox điều khoản (`#AgreeTerms`, `#AgreeTermsPaid`) được tick sẵn (`checked=true`).
  - Trong khối **`ご利用料金シミュレーション`**: mặc định chọn `1名` (`#quantity-individual`) và `個人プラン` (`#estimate-type-individual`), radio `法人プラン` (`#estimate-type-group`) bị `disabled`.
- **Plan-Dependent Payment State:**
  - Khi chọn **`毎月更新プラン`** (`ItemCode = "0000001"`): phương thức **`銀行振込/口座振替登録/コンビニ支払い`** (`#premium-select-kouza`) bị ẩn khỏi DOM hiển thị và xuất hiện ghi chú `※毎月更新プランは、クレジットカード支払いとAmazon pay支払いのみです。`.
  - Khi chọn `毎年更新プラン` / `2年更新プラン` / `3年更新プラン`: phương thức Paid hiển thị bình thường.
- **Loading State:**
  - Khi tải trang có lớp `#overlay` (`読み込み中です。`) tự fadeOut sau `window.load`.
  - Khi xác thực reCAPTCHA hoặc tạo token thẻ, hệ thống xử lý bất đồng bộ qua AJAX trước khi submit form sang `confirm.php`.
- **Validation / Error State:**
  - *Form Thẻ tín dụng (`campaign.php`):*
    - Bỏ trống `#CardNo`: `クレジットカード番号を入力してください`.
    - `#expire_month` / `#expire_year` nhỏ hơn tháng/năm hiện tại (vd mặc định `01/2026` khi thời điểm kiểm thử là `12/2026`): `有効期限をご確認のうえ、入力してください`.
    - Bỏ trống `#SecurityCode`: `セキュリティコードを入力してください`.
    - Nhập `#SecurityCode` dài hơn 3 ký tự hoặc sai quy tắc độ dài: `3文字以内で入力してください。` *(lưu ý kiểm tra khi nhập 2 ký tự `12` trên bản hiện tại không chặn client, nhưng cảnh báo 3 ký tự xuất hiện khi vượt quá/sai chuẩn; `[Assumption / Cần xác nhận với PO/Dev: Validation chi tiết cho thẻ AMEX 4 số ở SecurityCode và số thẻ Luhn phía GMO]`)*
    - Bỏ tick `#AgreeTerms`: `会員登録には利用規約への同意が必要です`.
  - *Form Paid (`campaign.php`):*
    - Submit trống hiển thị đồng loạt inline `.is-invalid` dưới từng ô bắt buộc: `会社名を入力してください`, `会社名（フリガナ）を入力してください`, `代表者名（姓）を入力してください`, `代表者名（名）を入力してください`, `代表者名（姓フリガナ）を入力してください`, `代表者名（名フリガナ）を入力してください`, `郵便番号を入力してください`, `都道府県を選択してください`, `市区町村を入力してください`, `町名・番地を入力してください`, `担当者名（姓）を入力してください`, `担当者名（名）を入力してください`, `担当者名（姓フリガナ）を入力してください`, `担当者名（名フリガナ）を入力してください`, `電話番号を入力してください` (trên cả 3 ô), `有料プランへの登録と、お支払いについて承認してください。`.
    - Nếu bỏ tick `#AgreeTermsPaid`: `会員登録には利用規約への同意が必要です`.
    - *Lưu ý ẩn về mã bưu điện `#zipcode1` / `#zipcode2`:* Nhập mã bưu điện cần phát sinh sự kiện `keyup` để JS gán 4 ký tự sau (`text.slice(3)`) vào `<input type="hidden" id="zipcode2">`; nếu `zipcode2` rỗng khi POST sang `/main/premium/directdebit_confirm.php`, server redirect 302 quay lại `/main/premium/campaign.php?target=premium_sozai&scroll_to=exec-step2&method=creditcard`. `[Assumption / Cần xác nhận với PO/Dev: Quy tắc validate định dạng Katakana của các trường フリガナ khi dữ liệu không phải Katakana]`
  - *Màn hình xác nhận (`/main/premium/confirm.php` & `/main/premium/directdebit_confirm.php`):*
    - Bấm `プレミアム会員サービスに参加する` khi chưa chọn 1 trong 2 hoặc cả 2 combobox **`アンケート`** (`#question_index_1`, `#question_index_2`): hiển thị inline error **`この項目は必須です。`** (cùng class `.border-danger` / `.show-errors`) dưới từng câu hỏi chưa chọn và chặn submit.
- **Security Gate / Modal State:**
  - `#alertModalGlobal`: Hiển thị cho user có timezone ngoài Nhật Bản khi vào trang campaign: `このwebサイトは、日本版のイラストAC/写真ACサイトです。プレミアム会員登録を行なった場合、日本版サイトのみで有効となり、海外版サイトではプレミアム会員登録されません。登録を続けますか？` (nút `登録を続ける` / `閉じる`).
  - `#modal-recaptcha-limit-card`: Modal xác thực Google reCAPTCHA v2 bật lên khi bấm submit form thẻ tín dụng để chống spam/card testing.
  - `#alertModalDesignAc`: `デザインACの設定ページから解約手続きをした後、プレミアム会員個人プラン（全サイト）にご登録をお願いいたします。` (hiển thị khi user đã có gói riêng trên Design AC `[Assumption / Cần xác nhận với PO/Dev]`).
  - `#alertModal`: `すでにプレミアム会員にご登録いただいております。` (hiển thị khi Premium User bấm chọn thanh toán).
- **Success State:**
  - *Thẻ tín dụng (`/main/premium/complete.php`):* Heading `プレミアム会員サービス登録完了`, thông báo `お申し込みありがとうございました。快適なプレミアム会員サービスをどうぞお楽しみください。`. Khối upsell **`広告非表示オプションの無料トライアル`** (`/main/premium/trial_noads_confirm.php`, sau trial `税込2,830円（8円／日）`) và nút **`トップページへ`** trỏ về `https://test-toan.ac-illust.com` (Header chuyển sang `プレミアム会員 プレミアム (個人)`).
  - *Paid (`/main/premium/directdebit_complete.php`):* Heading `プレミアム会員サービス登録完了`, thông báo `お申し込みありがとうございました。快適なプレミアム会員サービスをどうぞお楽しみください。`. Khối upsell **`「広告をブロック」しませんか？今なら 20%OFF!`** (đếm ngược có thời hạn `税込2,264円（6円／日）`, nút `広告非表示サービスに参加する`) và link **`トップページへ`**. Trên `/user/profile.php` cập nhật `お支払い方法: Paid` kèm **`Paid顧客番号`** (vd `BUY-...`). *(Ghi nhận thêm nhánh điều hướng `/main/premium/directdebit_reviewed.php` trong handler JS nếu response trả `data.sts == "1"` khi cần chờ duyệt 3–4 ngày làm việc).*

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Bước 1 — Chọn gói cước (`ステップ1：ご利用になりたいプランを選択してください。`)
| STT | Tên gói (`ItemCode`) | Giá hiển thị (Time Sale 20% OFF) | Giá chuẩn (`<del>` / Gia hạn) | Tiết kiệm & Quà tặng | Selector & Hành vi |
|---|---|---|---|---|---|
| 1 | **毎月更新プラン** (`0000001`) | `月額 ¥ 1,980` | Không áp dụng Time Sale | `プレゼント点数：1点` | Nút `参加する` (`javascript:void(0);`). Chọn gói này sẽ ẩn Paid ở Bước 2. |
| 2 | **毎年更新プラン** (`0000002`, Mặc định) | `月額換算 ¥ 1,260※` / `¥15,121／年` | `¥18,900／年` | `年間 ¥8,639 お得！` / `プレゼント点数：5点` | Badge `一番人気です！`. Nút `参加する` cập nhật hidden `input[name="ItemCode"]`. |
| 3 | **2年更新プラン** (`0000003`) | `月額換算 ¥ 1,187※` / `¥28,493／2年` | `¥35,616／2年` | `2年間で ¥19,027 お得！` / `プレゼント点数：10点` | Nút `参加する` cập nhật `ItemCode = "0000003"`. |
| 4 | **3年更新プラン** (`0000004`) | `月額換算 ¥ 1,039※` / `¥37,398／3年` | `¥46,746／3年` | `3年間で ¥33,882 お得！` / `プレゼント点数：15点` | Nút `参加する` cập nhật `ItemCode = "0000004"`. |

### 3.2. Bước 2A — Form Thanh toán Thẻ tín dụng (`#method-credit` — `クレジットカード支払い`)
| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **クレジットカード支払い** (`#method-credit`, `name="switch-package"`) | Radio | Y (1 trong 3 phương thức) | Chưa chọn (`false`) | Click `label[for="method-credit"]` sẽ mở `.creditcard-info-show` (với Free User). |
| 2 | **クレジットカード番号** (`#CardNo`, `name="CardNo"`) | Text Input | Y (`※必須`) | Trống | `maxlength="16"`. Ghi chú: không dùng thẻ prepaid, nhập không dấu gạch nối (`※ハイフンなしで入力してください。`). Trống báo: `クレジットカード番号を入力してください`. |
| 3 | **有効期限（月／年）** (`#expire_month` / `#expire_year`, hidden/readonly `#expiredCombined`) | 2 Select + Readonly Text | Y (`※必須`) | Tháng: `01`–`12` (mặc định `01`).<br>Năm: `2026`–`2036` (mặc định `2026`). | Tự ghép thành `MM/YYYY` vào `#expiredCombined` (`readonly`). Validator `creditcard_exp` yêu cầu `>= tháng/năm hiện tại` và `<= +10 năm`; sai báo `有効期限をご確認のうえ、入力してください`. |
| 4 | **セキュリティコード** (`#SecurityCode`, `name="SecurityCode"`) | Text Input | Y (`※必須`) | Trống | Trống báo `セキュリティコードを入力してください`; sai/quá 3 ký tự báo `3文字以内で入力してください。`. |
| 5 | **メールアドレス** | Read-only Text | - | Email của tài khoản đang đăng nhập | Chỉ hiển thị đối chiếu. |
| 6 | **利用規約及び個人情報の取扱について同意する** (`#AgreeTerms`, `name="AgreeTerms"`) | Checkbox | Y (`※必須`) | `checked = true` | Bỏ tick khi submit báo `会員登録には利用規約への同意が必要です`. Kèm link `イラストACプレミアム会員サービス利用規約` (`/main/terms_premium.php`) và `個人情報の取扱について` (`/main/privacy.php`). |
| 7 | **プレミアム会員サービスに参加する** (`form:has(#CardNo) button[type="submit"]`) | Submit Button | - | `enabled` | Kiểm tra client validation -> gọi reCAPTCHA (nếu kích hoạt) + tokenize thẻ -> POST tới `/main/premium/confirm.php?target=<...>&scroll_to=exec-step2&method=creditcard`. |

### 3.3. Bước 2B — Form Thanh toán Paid (`#premium-select-kouza` — `銀行振込/口座振替登録/コンビニ支払い`)
*(Chỉ khả dụng cho các gói 1 năm / 2 năm / 3 năm; chỉ dành cho hộ kinh doanh cá thể hoặc pháp nhân; thời gian xét duyệt 3–4 ngày làm việc và có cuộc gọi xác nhận từ Paid)*
| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **会社名** (`name="company"`) | Text Input | Y (`※必須`) | Trống (Placeholder: `ACワークス株式会社`) | Trống báo `会社名を入力してください`. |
| 2 | **会社名（フリガナ）** (`name="company_furi"`) | Text Input | Y (`※必須`) | Trống (Placeholder: `エーシーワークスカブシキガイシャ`) | Trống báo `会社名（フリガナ）を入力してください`. |
| 3 | **代表者名（姓／名）** (`#name_sei`, `#name_mei`) | 2 Text Inputs | Y (`※必須`) | Trống (Placeholder: `姓`, `名`) | Trống báo `代表者名（姓）を入力してください` / `代表者名（名）を入力してください`. |
| 4 | **代表者名（フリガナ）** (`#name_sei_furi`, `#name_mei_furi`) | 2 Text Inputs | Y (`※必須`) | Trống (Placeholder: `セイ`, `メイ`) | Trống báo `代表者名（姓フリガナ）を入力してください` / `代表者名（名フリガナ）を入力してください`. |
| 5 | **住所 — 郵便番号** (`#zipcode1`) | Text Input | Y (`※必須`) | Trống (Placeholder: `5500002`) | Trống báo `郵便番号を入力してください`. |
| 6 | **住所 — 都道府県** (`#prefecture`, `name="prefecture_id"`) | Select | Y (`※必須`, `required`) | 48 options (`大阪府` + 47 tỉnh thành) | Chưa chọn báo `都道府県を選択してください`. |
| 7 | **住所 — 市区町村 / 町名・番地 / 建物名** (`#city`, `#address`, `#address2`) | 3 Text Inputs | Y (`#city`, `#address`) / N (`#address2`) | Placeholders: `大阪市西区`, `土佐堀1丁目5-11`, `KDX土佐堀ビル5F` | `#city` trống báo `市区町村を入力してください`; `#address` trống báo `町名・番地を入力してください`. |
| 8 | **代表者名をコピーする** (`#copyname`) | Checkbox | N | `checked = false` | Sao chép họ tên & furigana từ `代表者名` sang `担当者名`. |
| 9 | **担当者名（姓／名 & フリガナ）** (`#tantou_sei`, `#tantou_mei`, `#tantou_sei_furi`, `#tantou_mei_furi`) | 4 Text Inputs | Y (`※必須`) | Trống | Trống báo lỗi tương ứng cho từng ô (`担当者名（姓/名/姓フリガナ/名フリガナ）を入力してください`). |
| 10 | **電話番号** (`#tellcode1`, `#tellcode2`, `#tellcode3`) | 3 Text Inputs | Y (`※必須`) | Placeholders: `06`, `6447`, `2020` | Mỗi ô trống báo `電話番号を入力してください`. |
| 11 | **確認事項 — Paid承認 & 利用規約同意** (`#AgreeNotice`, `#AgreeTermsPaid`) | 2 Checkboxes | Y (`※必須`) | `#AgreeNotice`: `false`; `#AgreeTermsPaid`: `true` | `#AgreeNotice` chưa tick báo `有料プランへの登録と、お支払いについて承認してください。`; `#AgreeTermsPaid` chưa tick báo `会員登録には利用規約への同意が必要です`. |
| 12 | **プレミアム会員サービスに参加する** (`#premium-paid-form button[type="submit"]`) | Submit Button | - | `enabled` | Kiểm tra client validation (`jpostal` tự điền `#prefecture`/`#city`/`#address` từ `#zipcode1`; sự kiện `keyup` gán `#zipcode2`; `label[for="copyname"]` sao chép họ tên sang `tantou_*`) ➔ POST tới `/main/premium/directdebit_confirm.php?target=premium_sozai&scroll_to=exec-step2&method=creditcard`. |

### 3.4. Bước 2C — Amazon Pay & Trình tính giá (`ご利用料金シミュレーション`) & Form Hỏi đáp
- **Amazon Pay (`#AmazonPayButton` / lớp phủ `.custom-amazon-pay-button`):** Thanh toán qua tài khoản Amazon (`Amazonアカウントでお支払い`). Click `.custom-amazon-pay-button` chuyển hướng tới Amazon Sign-In (`amazon.co.jp/ap/signin?...`) ➔ màn hình xác nhận Amazon Pay (`payments.amazon.co.jp/checkout/pre-order?...`, `お支払い方法: Visa••••1111`, nút `続行`) ➔ callback về `/main/premium/amazon_pay.php?amazonCheckoutSessionId=<id>`. *(Ghi nhận khi kiểm thử trên staging ngày 07/12/2026: `amazon_pay.php` trả về trang trắng và redirect về `campaign.php` do môi trường đang cập nhật — `[Assumption / Cần xác nhận với PO/Dev: Màn hình xác nhận/hoàn tất sau amazon_pay.php khi kết nối Amazon Pay Sandbox ổn định]`).*
- **Trình tính giá (`ご利用料金シミュレーション`):**
  - `ご利用人数`: `1名` (`#quantity-individual`, mặc định) hoặc `2 名` (`#quantity-group` + input number `estimate_quantity_number` mặc định `2`). Khi chọn `2 名`, `法人プラン` (`#estimate-type-group`) tự động được bật và chọn, còn `個人プラン` (`#estimate-type-individual`) chuyển sang `disabled`.
  - `プランを選択`: `毎月更新`, `毎年更新`, `2年更新`, `3年更新`; nút `すべてクリア` reset lựa chọn; nút `お申し込みはこちら` điều hướng sang đăng ký gói tương ứng.
- **Form Liên hệ cuối trang (`どんな些細なことでもお尋ねください。`):** Gồm `お名前` (`#name`), `メールアドレス（PC のみ）` (`#email`), `お問い合わせ内容` (`#message`), nút `内容を確認する`.

### 3.5. Màn hình Xác nhận Thẻ tín dụng (`/main/premium/confirm.php`) & Hoàn tất (`/main/premium/complete.php`)
| STT | Thành phần / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị / Nội dung quan sát | Quy tắc kiểm tra & Hành vi |
|---|---|---|---|---|---|
| 1 | **プレミアム会員サービス** | Table Cell | - | `プレミアム会員 個人プラン(全サイト) 毎年更新` | Hiển thị tên gói tương ứng `ItemCode` đã chọn. |
| 2 | **価格** | Table Cell | - | `[ 初回タイムセール20%OFF適用 ]` / `15,121円（税込）／年` / `次回以降支払金額：17,182円（税抜） ／ 18,900円（税込）` | Ghi rõ giá ưu đãi kỳ đầu và giá chuẩn từ kỳ gia hạn tiếp theo. |
| 3 | **支払い方法** | Table Cell | - | `クレジットカード払い（一括）VISA 下４桁 1111` / `有効期限 01／2032` / `1年に1回のお支払い` | Che số thẻ chỉ hiển thị 4 số cuối (`CardNoShort`). |
| 4 | **ご登録メールアドレス** | Table Cell | - | Email tài khoản đang đăng nhập | Dùng gửi email xác nhận hoàn tất đăng ký. |
| 5 | **契約期間** | Table Cell | - | `毎年更新 2026/12/07から1年ごとに自動更新` | Tính từ ngày đăng ký hiện tại. |
| 6 | **アンケート — Câu 1** (`#question_index_1`, `name="questions[3]"`) | Select | Y | Mặc định `""` + 10 options lý do tham gia | Chưa chọn khi submit báo `この項目は必須です。`. |
| 7 | **アンケート — Câu 2** (`#question_index_2`, `name="questions[4]"`) | Select | Y | Mặc định `""` + 6 options lý do chọn gói 1–3 năm | Chưa chọn khi submit báo `この項目は必須です。`. |
| 8 | **戻る** | Link Button | - | `javascript:void(0);` | Quay lại bước nhập thông tin thanh toán. |
| 9 | **プレミアム会員サービスに参加する** (nút trên & dưới) | Submit Button | - | `enabled` | Xác nhận thanh toán thật (POST), chuyển sang `/main/premium/complete.php`. |
| 10 | **Màn hình Hoàn tất (`/main/premium/complete.php`)** | Page | - | Heading `プレミアム会員サービス登録完了`; CTA `広告非表示オプションの無料トライアル` (`/main/premium/trial_noads_confirm.php`); Link `トップページへ` | Sau khi hoàn tất, tài khoản có hiệu lực Premium ngay trên toàn bộ site AC Works và nhận email chứa `注文ID` (vd `PRM-015826b1665bc0bc25`). |

### 3.6. Màn hình Xác nhận Paid (`/main/premium/directdebit_confirm.php`) & Hoàn tất (`/main/premium/directdebit_complete.php`)
| STT | Thành phần / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị / Nội dung quan sát (Kiểm chứng thực tế) | Quy tắc kiểm tra & Hành vi |
|---|---|---|---|---|---|
| 1 | **プレミアム会員サービス / 価格** | Table Cells | - | `プレミアム会員 個人プラン(全サイト) 毎年更新` / `18,900円（税込）／年` (`次回以降支払金額：17,182円（税抜） ／ 18,900円（税込）`) | Đối chiếu gói đã chọn (lưu ý quan sát thực tế trên `directdebit_confirm.php` hiển thị đơn giá chuẩn `18,900円（税込）／年`). |
| 2 | **Thông tin Doanh nghiệp / Người phụ trách** | Table Rows | - | `会社名`, `会社名（フリガナ）`, `代表者名`, `代表者名（フリガナ）`, `住所` (`〒550－0002` + địa chỉ), `担当者名`, `担当者名（フリガナ）`, `電話番号` (`06－6447－2020`) | Hiển thị nguyên bản thông tin đã nhập tại `#premium-paid-form`. |
| 3 | **お支払い方法** | Table Cell | - | `銀行振込 / 口座振替登録 / コンビニ支払い` / `1年に1回のお支払い` | Kèm ghi chú thanh toán qua dịch vụ Paid và phương thức lần đầu mặc định là chuyển khoản ngân hàng cuối tháng (`※初回のお支払いはデフォルトで末日締の「銀行振込」となります...`). |
| 4 | **ご登録メールアドレス & 契約期間** | Table Cells | - | Email tài khoản đang đăng nhập / `毎年更新 2026/12/07から1年ごとにPaid経由でお支払い` | Ghi rõ chu kỳ thu tiền qua Paid. |
| 5 | **アンケート** (`#question_index_1`, `#question_index_2`) | 2 Selects | **Y** | Câu 1 (`questions[3]`, 10 options) & Câu 2 (`questions[4]`, 6 options) | Dùng chung validator `validateSurveyQuestions()`: bỏ trống sẽ thêm `.border-danger` + `<div class="show-errors">この項目は必須です。</div>` và chặn gửi AJAX. |
| 6 | **戻る** | Link Button | - | `confirmNoSubmit('/main/premium/campaign.php?scroll_to=exec-step2&method=directdebit')` | Hiện hộp thoại xác nhận trước khi quay lại form Paid trên `campaign.php`. |
| 7 | **プレミアム会員サービスに参加する** (nút trên & dưới trong `#frmPaidComp`) | Action Button | - | `enabled` | Gọi `sndPaidComp()` ➔ gửi AJAX **`POST /main/ajax/premium/premiumpaid.php?...`** ➔ `status=="success"` chuyển tới **`/main/premium/directdebit_complete.php`** (hoặc `data.sts=="1"` ➔ `/main/premium/directdebit_reviewed.php`). |
| 8 | **Màn hình Hoàn tất Paid (`/main/premium/directdebit_complete.php`)** | Page | - | Heading `プレミアム会員サービス登録完了`; Upsell `「広告をブロック」しませんか？今なら 20%OFF!` (`税込2,264円（6円／日）`, CTA `広告非表示サービスに参加する`); Link `トップページへ` | Kích hoạt ngay trạng thái `プレミアム (個人)` trên Header và ghi nhận **`Paid顧客番号`** (`BUY-...`) tại `/user/profile.php`. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Áp dụng đồng bộ đa site:** Đăng ký thành công trên Illust-AC sẽ kích hoạt quyền Premium trên các site thuộc hệ sinh thái Nhật Bản (`イラストAC`, `写真AC`, `シルエットAC`, `動画AC`, `フリービーAC`, `ACデータ`, `デザインAC`...), **không** áp dụng cho phiên bản quốc tế (`#alertModalGlobal`).
- **Quy tắc Time Sale 20% OFF:** Giảm giá 20% chỉ áp dụng cho **kỳ thanh toán đầu tiên** của các gói `毎年更新` / `2年更新` / `3年更新` đối với tài khoản chưa phải Premium; từ kỳ gia hạn tự động tiếp theo, hệ thống thu theo **giá chuẩn** (`17,182円`税抜 / `18,900円`税込 cho gói năm).
- **Giới hạn phương thức theo gói:** Gói `毎月更新プラン` (`0000001`) không hỗ trợ thanh toán qua Paid (`銀行振込/口座振替登録/コンビニ支払い`), chỉ hỗ trợ Thẻ tín dụng và Amazon Pay.
- **Quy tắc xuất hóa đơn theo phương thức (Kiểm chứng thực tế):** Thanh toán bằng **Thẻ tín dụng** xuất hóa đơn PDF tại `/user/receipts.php`. Với **Paid** (`銀行振込/口座振替登録/コンビニ支払い`), mặc dù FAQ trên landing ghi nhận hợp đồng thanh toán thuộc đơn vị Paid, trên thực tế sau khi đăng ký Paid thành công, `/user/receipts.php` **vẫn hiển thị giao dịch (`対象`) và cho phép xuất PDF**, đồng thời bổ sung thông báo dẫn sang trang **`/user/invoices.php`** (`請求書の発行　※Paid決済のみ` — yêu cầu thanh toán theo hóa đơn do Paid phát hành).
- **Chuyển đổi phương thức thanh toán từ Paid:** Người dùng đăng ký qua Paid có mục `お支払い方法のご変更` (`/user/credit_card/change_method.php`) trên MyPage để đổi sang Thẻ tín dụng áp dụng từ kỳ gia hạn tiếp theo.
- **Không hoàn tiền / đổi gói giữa kỳ:** Sau khi xác nhận thanh toán, không hỗ trợ hủy hoàn tiền hoặc tính theo ngày (`申し込み後のキャンセル・返金・プランのご変更は致しかねます`). Việc hủy gia hạn thực hiện tại `/user/profile.php` ➔ `解約：会員資格を終了する`.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `POST /main/ajax/timer_discount_status.php` — Kiểm tra trạng thái đồng hồ đếm ngược Time Sale.
  - `POST /main/ajax/estimate_costs.php` — Tính toán chi phí cho khối `ご利用料金シミュレーション`.
  - `POST /main/ajax/recaptcha_limit_card.php` — Kiểm tra và xác thực giới hạn / reCAPTCHA trước khi tokenize thẻ.
  - `POST /main/premium/confirm.php?target=<...>&scroll_to=exec-step2&method=creditcard` — Gửi thông tin thẻ đã mã hóa (`jq_gcc_token`) sang màn hình xác nhận.
  - `POST /main/premium/directdebit_confirm.php?target=<...>&scroll_to=exec-step2&method=creditcard` — Gửi thông tin đăng ký Paid sang bước xác nhận Paid (`#frmPaidComp`).
  - `POST /main/ajax/premium/premiumpaid.php?target=<...>&scroll_to=exec-step2&method=creditcard` — Xác nhận hoàn tất đăng ký Paid trên `directdebit_confirm.php` (`timeout: 100000`) trước khi điều hướng tới `/main/premium/directdebit_complete.php` (hoặc `/main/premium/directdebit_reviewed.php`).
  - `GET /main/premium/amazon_pay.php?amazonCheckoutSessionId=<id>` — Callback sau khi người dùng bấm `続行` trên Amazon Pay Checkout Sandbox.
- **Console / Network bất thường:** Không ghi nhận lỗi nghiệp vụ JS/HTTP trên luồng Thẻ tín dụng và Paid (các request bị block tới `doubleclick.net` / `googleads` là do chặn quảng cáo kiểm thử và `freebie-ac.jp/ajax/public/donations` bị `ERR_BLOCKED_BY_ORB` không ảnh hưởng luồng đăng ký). Riêng luồng Amazon Pay trên staging ngày 07/12/2026 đang gặp lỗi trắng trang / redirect tại `amazon_pay.php` do server đang cập nhật.
- **Lưu ý tương tác đặc biệt:**
  - Checkbox `#AgreeTerms`, `#AgreeTermsPaid`, `#AgreeNotice` và `#copyname` dùng Bootstrap custom-control nên `<label>` phủ lên `<input>`; khi tương tác cần click qua `label[for="..."]`.
  - Ô `#zipcode1` sử dụng `jpostal` để auto-fill địa chỉ và bắt sự kiện `keyup` để điền `#zipcode2` (`hidden`); cần gõ phím hoặc phát sinh `keyup` thực tế để tránh redirect 302 từ `directdebit_confirm.php`.
  - Nút Amazon Pay có phần tử `.custom-amazon-pay-button` phủ lên `#AmazonPayButton` để tiếp nhận thao tác click.
  - Lưu cookie tạm `temporaryPackageValue`, `PaymentMethod` và sử dụng `localStorage.hideModalGlobal` để ghi nhớ việc đóng `#alertModalGlobal`.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Happy Path — Nâng cấp gói 毎年更新プラン qua Thẻ tín dụng):**
  - **Given:** Người dùng đăng nhập vai trò `Free User` truy cập `/main/premium/campaign.php?target=all` (đang có Time Sale 20% OFF).
  - **When:** Chọn gói `毎年更新プラン` (`ItemCode = 0000002`), chọn `クレジットカード支払い`, nhập thẻ hợp lệ (`4111...`, `01/2032`, `123`), hoàn tất reCAPTCHA (nếu có), kiểm tra thông tin trên `/main/premium/confirm.php` (`15,121円（税込）／年`, kỳ sau `18,900円（税込）`), chọn đầy đủ 2 câu `アンケート` và bấm `プレミアム会員サービスに参加する`.
  - **Then:** Điều hướng tới `/main/premium/complete.php` (`プレミアム会員サービス登録完了`), Header chuyển thành `プレミアム会員 プレミアム (個人)`, nhận email xác nhận `イラストACプレミアム会員サービス登録完了のご連絡` kèm `注文ID`, đồng thời `/user/profile.php` và `/user/receipts.php` cập nhật đầy đủ thông tin gói và hóa đơn.
- **AC-02 (Kiểm chứng 4 chu kỳ gói — 1 tháng, 1 năm, 2 năm, 3 năm):**
  - **Given:** `Free User` đang ở Bước 1 trên `/main/premium/campaign.php`.
  - **When:** Lần lượt bấm `参加する` trên các gói `毎月更新プラン` (`0000001`), `毎年更新プラン` (`0000002`), `2年更新プラン` (`0000003`), và `3年更新プラン` (`0000004`), sau đó đi tới màn hình xác nhận `/main/premium/confirm.php` tương ứng bằng Thẻ tín dụng.
  - **Then:**
    1. Gói `毎月更新プラン` (`0000001`): Hiển thị giá chuẩn `月額 ¥ 1,980` (không có Time Sale 20% OFF), ẩn tùy chọn thanh toán Paid và hiển thị lưu ý `※毎月更新プランは、クレジットカード支払いとAmazon pay支払いのみです。`.
    2. Gói `毎年更新プラン` (`0000002`): Giá Time Sale `¥15,121／年` (`<del>¥18,900</del>`), quà `5点`.
    3. Gói `2年更新プラン` (`0000003`): Giá Time Sale `¥28,493／2年` (`<del>¥35,616</del>`), quà `10点`.
    4. Gói `3年更新プラン` (`0000004`): Giá Time Sale `¥37,398／3年` (`<del>¥46,746</del>`), quà `15点`.
    5. Giá trị `ItemCode`, tên gói và giá trên `/main/premium/confirm.php` khớp đúng với gói đã chọn ở Bước 1. `[Assumption / Cần xác nhận với PO/Dev: Chưa submit thanh toán hoàn tất trực tiếp cho gói 1 tháng, 2 năm, 3 năm — mới xác nhận trực tiếp trên campaign.php + full luồng gói 1 năm]`
- **AC-03 (Happy Path — Đăng ký đầy đủ qua Paid: `銀行振込/口座振替登録/コンビニ支払い`):**
  - **Given:** `Free User` chọn gói dài hạn (`毎年更新プラン` / `2年更新プラン` / `3年更新プラン`) tại Bước 1 trên `/main/premium/campaign.php`.
  - **When:** Click `label[for="premium-select-kouza"]`, điền thông tin công ty (`会社名`, `フリガナ`), người đại diện, nhập mã bưu điện (vd `5500002`, phát sinh `keyup` để auto-fill địa chỉ & gán `#zipcode2`), bổ sung số nhà, click `label[for="copyname"]`, nhập số điện thoại 3 ô, tick `#AgreeNotice` & giữ `#AgreeTermsPaid`, bấm `プレミアム会員サービスに参加する` ➔ trên `/main/premium/directdebit_confirm.php`, kiểm tra bảng `申し込み内容のご確認`, chọn đủ 2 câu `アンケート` (`#question_index_1`, `#question_index_2`) và bấm `プレミアム会員サービスに参加する`.
  - **Then:** Gửi `POST /main/ajax/premium/premiumpaid.php?...`, điều hướng tới `/main/premium/directdebit_complete.php` (`プレミアム会員サービス登録完了` kèm khối upsell No-Ads 20% OFF); Header đổi sang `プレミアム (個人)`; `/user/profile.php` hiển thị `お支払い方法: Paid` kèm `Paid顧客番号` (`BUY-...`), và `/user/receipts.php` hiển thị giao dịch kèm liên kết `/user/invoices.php` (`請求書の発行　※Paid決済のみ`).
- **AC-04 (Validation Form Paid trên `campaign.php` & Khảo sát trên `directdebit_confirm.php`):**
  - **Given:** `Free User` mở form Paid (`#premium-select-kouza`) trên `/main/premium/campaign.php` (hoặc đã sang `/main/premium/directdebit_confirm.php`).
  - **When:** Trên `campaign.php`, không nhập thông tin và bỏ trống checkbox `#AgreeNotice`, bấm `プレミアム会員サービスに参加する`; trên `directdebit_confirm.php`, bỏ trống `アンケート` (`#question_index_1`, `#question_index_2`) và bấm `プレミアム会員サービスに参加する`.
  - **Then:** Trên `campaign.php`, hệ thống chặn submit và hiển thị đầy đủ lỗi inline `.is-invalid` dưới từng trường bắt buộc (`会社名を入力してください`, `会社名（フリガナ）を入力してください`, `代表者名...`, `郵便番号...`, `都道府県...`, `市区町村...`, `町名・番地...`, `担当者名...`, `電話番号...`, `有料プランへの登録と、お支払いについて承認してください。`). Trên `directdebit_confirm.php`, hệ thống chặn gửi AJAX và hiển thị inline `この項目は必須です。` dưới từng combobox khảo sát chưa chọn.
- **AC-05 (Thanh toán qua Amazon Pay — `Amazonアカウントでお支払い`):**
  - **Given:** `Free User` chọn gói bất kỳ (1 tháng / 1 năm / 2 năm / 3 năm) trên `/main/premium/campaign.php`.
  - **When:** Click nút `Amazon Pay` (`.custom-amazon-pay-button`), đăng nhập Amazon Pay Sandbox và bấm `続行` trên màn hình chọn thẻ (`Visa••••1111`).
  - **Then:** Hệ thống mở luồng Amazon Pay Checkout Sandbox (`payments.amazon.co.jp/checkout/pre-order?...`) và gửi callback về `/main/premium/amazon_pay.php?amazonCheckoutSessionId=<id>`. `[Assumption / Cần xác nhận với PO/Dev: Do staging đang cập nhật khiến amazon_pay.php trả về trang trắng và redirect về campaign.php tại thời điểm kiểm thử, cần kiểm chứng lại màn hình confirm/complete sau callback khi môi trường ổn định]`
- **AC-06 (Validation Form Thẻ tín dụng & Màn hình Confirm):**
  - **Given:** `Free User` mở form `クレジットカード支払い` trên `/main/premium/campaign.php`.
  - **When:** Bấm `プレミアム会員サービスに参加する` khi bỏ trống số thẻ, chọn hạn thẻ quá khứ (`01/2026`), bỏ trống CVV và bỏ tick `#AgreeTerms`.
  - **Then:** Hiển thị đầy đủ các thông báo lỗi inline tương ứng (`クレジットカード番号を入力してください`, `有効期限をご確認のうえ、入力してください`, `セキュリティコードを入力してください`, `会員登録には利用規約への同意が必要です`) và không điều hướng sang `confirm.php`. Tương tự trên `confirm.php`, bấm submit khi chưa chọn `アンケート` phải hiển thị `この項目は必須です。`.
- **AC-07 (Trình tính giá & Chuyển đổi sang Gói Doanh nghiệp):**
  - **Given:** Người dùng đang ở khối `ご利用料金シミュレーション` trên `/main/premium/campaign.php`.
  - **When:** Chuyển `ご利用人数` từ `1名` sang `2 名`.
  - **Then:** Radio `法人プラン` (`#estimate-type-group`) tự động được bật và chọn, còn `個人プラン` (`#estimate-type-individual`) chuyển sang `disabled`.
- **AC-08 (Feature Gate theo Role & Modal Timezone `#alertModalGlobal`):**
  - **Given:** Tài khoản đang là `Premium User` (hoặc trình duyệt ngoài JP truy cập lần đầu khi chưa lưu `hideModalGlobal`).
  - **When:** Truy cập `/main/premium/campaign.php?target=premium_sozai` và bấm chọn `クレジットカード支払い`.
  - **Then:** Với trình duyệt ngoài JP, hiển thị `#alertModalGlobal` (`登録を続ける` / `閉じる`). Với `Premium User`, không áp dụng giá Time Sale 20% OFF và bị chặn bởi `#alertModal` (`すでにプレミアム会員にご登録いただいております。`), không mở form nhập thẻ. Với `Guest`, radio được chọn nhưng không mở form nhập thẻ trên staging (`[Assumption / Cần xác nhận với PO/Dev hành vi chuyển hướng SSO Login trên Production]`).
