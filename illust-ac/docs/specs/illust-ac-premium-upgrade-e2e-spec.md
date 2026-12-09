# Đặc tả luồng E2E: Vòng đời Gói Premium, No-Ads, Doanh nghiệp & Đồng bộ Hồ sơ / Hóa đơn (Illust-AC)

> Tài liệu Flow Spec tổng hợp luồng liên kết xuyên suốt ≥ 3 màn hình từ trạng thái **Free User** nâng cấp lên **Premium User** (Cá nhân / Doanh nghiệp), đăng ký/hủy **No-Ads**, hủy gói **Premium** và đối soát trên `profile.php` / `receipts.php` tại `https://test-toan.ac-illust.com/`. Chi tiết từng trường dữ liệu và validation được đặc tả riêng tại:
> - [`illust-ac-premium-register-spec.md`](./illust-ac-premium-register-spec.md) (Gói Cá nhân — `個人プラン`)
> - [`illust-ac-premium-business-spec.md`](./illust-ac-premium-business-spec.md) (Gói Doanh nghiệp — `法人プラン`, ≥2 người)
> - [`illust-ac-premium-noads-spec.md`](./illust-ac-premium-noads-spec.md) (Tùy chọn Ẩn quảng cáo — `広告非表示サービス`)
> - [`illust-ac-premium-leave-spec.md`](./illust-ac-premium-leave-spec.md) (Hủy gói / Tạm nghỉ — `leave.php`)
> - [`illust-ac-user-profile-spec.md`](./illust-ac-user-profile-spec.md) (Hồ sơ hội viên — `/user/profile.php`)
> - [`illust-ac-user-receipts-spec.md`](./illust-ac-user-receipts-spec.md) (Hóa đơn PDF — `/user/receipts.php`)

---

## 1. Sơ đồ chuyển màn hình (Cross-Screen Flow)

```mermaid
flowchart TD
    A["Free User trên Illust-AC<br/>(Header / User Menu / profile.php)"] -->|"Nâng cấp Cá nhân (1 người)<br/>?target=premium_sozai hoặc ?target=all"| B["/main/premium/campaign.php<br/>(Gói Cá nhân: 1/12/24/36 tháng)"]
    A -->|"Nâng cấp Doanh nghiệp (≥2 người)<br/>hoặc từ CTA trên campaign.php"| BZ["/main/premium/business.php<br/>(Gói Doanh nghiệp 19%–29% OFF + Free No-Ads)"]
    A1["/user/profile.php<br/>(Trước nâng cấp: 無料会員)"] -.->|"Link プレミアム会員に登録する"| B
    A2["/user/receipts.php<br/>(Trước nâng cấp: 購入履歴はありません。)"] -.->|"Chưa có hóa đơn"| A
    B -->|"Chọn gói + Thẻ tín dụng<br/>+ Vượt reCAPTCHA (nếu có)"| C["/main/premium/confirm.php<br/>(Xác nhận giá thực trả & 2 câu アンケート)"]
    B -->|"Chọn gói >=1 năm + Paid<br/>(jpostal + keyup zipcode2)"| CP["/main/premium/directdebit_confirm.php<br/>(Xác nhận pháp nhân & 2 câu アンケート)"]
    C -->|"Submit xác nhận"| D["/main/premium/complete.php<br/>(プレミアム会員サービス登録完了)"]
    CP -->|"AJAX premiumpaid.php"| DP["/main/premium/directdebit_complete.php<br/>(hoặc directdebit_reviewed.php)"]
    D -->|"CTA Dùng thử 1 tháng miễn phí"| N1["/main/premium/trial_noads_confirm.php<br/>(hoặc noads_campaign.php -> noads.php)"]
    N1 -->|"Đăng ký No-Ads"| N2["/main/premium/noads_complete.php<br/>(広告非表示オプション登録完了)"]
    D -->|"Email xác nhận (注文ID)<br/>+ Cập nhật Session Premium"| E["/user/profile.php<br/>(Sau nâng cấp: プレミアム会員 + 5 dòng quản lý)"]
    DP -->|"お支払い方法: Paid<br/>+ Paid顧客番号 (BUY-...)"| E
    N2 -->|"Cập nhật dòng 広告非表示サービス<br/>thành 加入済み"| E
    D -->|"Phát sinh bản ghi giao dịch (outid)"| F["/user/receipts.php<br/>(Lưu 宛名 & Tải ac_receipt_no_<id>.pdf)"]
    DP -->|"Hiển thị 対象 + link 請求書"| F
    F -.->|"Link こちら (dành cho Paid)"| FI["/user/invoices.php<br/>(請求書の発行 ※Paid決済のみ)"]
    E -->|"Hủy riêng No-Ads<br/>(giữ Premium chính)"| NC["/user/premium/cancel/noads/"]
    E -->|"Hủy gói Premium chính<br/>(tự động hủy kèm No-Ads)"| L1["/user/premium/b/leave.php<br/>(4 bước: Retention -> Survey -> Pause -> Confirm)"]
    L1 -->|"Bấm 解約する"| L2["/user/premium/leave_complete.php<br/>(Hạ cấp tức thì về 無料会員; giữ lịch sử receipts.php)"]
```

---

## 2. Ma trận đồng bộ dữ liệu xuyên màn hình (Data Continuity Matrix)

*(Ví dụ đối chiếu thực tế đã kiểm chứng cho gói **毎年更新プラン** áp dụng Time Sale 20% OFF, thanh toán Thẻ tín dụng VISA `****1111`)*

| Trường thông tin | `/main/premium/campaign.php` | `/main/premium/confirm.php` | Email `イラストACプレミアム会員サービス登録完了のご連絡` | `/user/profile.php` (Sau nâng cấp) | `/user/receipts.php` & File PDF |
|---|---|---|---|---|---|
| **Tên gói dịch vụ** | `毎年更新プラン` (`ItemCode = 0000002`) | `プレミアム会員 個人プラン(全サイト) 毎年更新` | `イラストAC プレミアム会員サービス 毎年更新` | `プレミアム会員（毎年更新プラン）` | Radio & PDF: `ACプレミアム会員サービス 毎年更新プラン` |
| **Giá kỳ đầu (Có Time Sale 20% OFF)** | `¥15,121／年` (`<del>¥18,900</del>`) | `[ 初回タイムセール20%OFF適用 ]` / `15,121円（税込）／年` | `税別13,746円（税込15,121円）` *(20% OFF)* | *Không hiển thị giá kỳ đầu* | PDF: `単価/金額（税抜）¥13,746`, `消費税 ¥1,375`, `領収金額 ¥15,121（税込）` |
| **Giá gia hạn từ kỳ thứ 2** | `¥18,900／年` | `次回以降支払金額：17,182円（税抜） ／ 18,900円（税込）` | `次回以降の請求料金：税別17,182円（税込18,900円）` | `税別17,182円（税込18,900円）/ 年` | *Không áp dụng cho kỳ hiện tại* |
| **Kỳ hạn hợp đồng** | `ご加入日から1年ごとの契約更新` | `2026/12/07から1年ごとに自動更新` | `2026年12月07日〜2027年12月06日（自動更新）` | `2026年12月07日〜2027年12月06日（決済完了）`<br>`2027年12月07日～（自動更新）` | Radio & PDF `(備考)`: `2026年12月07日〜2027年12月06日（自動更新）` |
| **Mã giao dịch / Hóa đơn** | *Chưa sinh* | *Chưa sinh* | `注文ID：PRM-015826b1665bc0bc25` | *Không hiển thị* | PDF: `No. 001913524` (`outid=1913524`) & `取引ID: PRM-015826b1665bc0bc25` |
| **Phương thức thanh toán** | `クレジットカード支払い` (VISA `****1111`) | `クレジットカード払い（一括）VISA 下４桁 1111` | *Không ghi số thẻ* | `お支払い方法: クレジットカード` + link `クレジットカード情報: 編集する` | Cho phép xuất PDF (chỉ áp dụng cho thanh toán trực tiếp, không áp dụng Paid) |
| **Email & Trạng thái Header** | Email tài khoản hiển thị trên form; Header: `無料会員` | `ご登録メールアドレス`: Email tài khoản | Gửi tới đúng Email tài khoản | Header đổi thành `プレミアム会員 プレミアム (個人)` + nút `広告を非表示にする` | Thông tin `宛名` (`会社名`, `担当者名`) lưu theo tài khoản & in lên PDF |

### Biến thể đồng bộ theo Chu kỳ gói, Phương thức thanh toán & Loại gói
- **Theo 4 chu kỳ Cá nhân:** `毎月更新プラン` (`0000001`, `¥1,980`/tháng, không có Time Sale) ➔ chỉ thanh toán qua Credit Card hoặc Amazon Pay; `毎年更新` (`0000002`), `2年更新` (`0000003`), `3年更新` (`0000004`) hỗ trợ cả 3 phương thức và áp dụng Time Sale 20% OFF ở kỳ đầu (nếu trong đợt sale).
- **Theo 3 phương thức thanh toán:**
  - **Credit Card:** Kích hoạt gói ngay tại `/main/premium/complete.php` (upsell dùng thử No-Ads miễn phí), xuất hóa đơn PDF tại `/user/receipts.php`.
  - **Paid (`銀行振込/口座振替登録/コンビニ支払い`):** Xác nhận tại `/main/premium/directdebit_confirm.php` ➔ AJAX `/main/ajax/premium/premiumpaid.php` ➔ `/main/premium/directdebit_complete.php` (hoặc `/main/premium/directdebit_reviewed.php` khi ở trạng thái xét duyệt `sts == "1"`). Trên `/user/profile.php` ghi nhận `お支払い方法: Paid`, `Paid顧客番号` (`BUY-...`) và link đổi sang Thẻ tín dụng tại `/user/credit_card/change_method.php`; trên `/user/receipts.php` vẫn hiển thị bản ghi giao dịch kèm liên kết `/user/invoices.php` (`請求書の発行　※Paid決済のみ`).
  - **Amazon Pay (`Amazonアカウントでお支払い`):** Xác thực & chọn thẻ qua Amazon Pay Sandbox (`payments.amazon.co.jp/checkout/pre-order`) ➔ callback về `/main/premium/amazon_pay.php?amazonCheckoutSessionId=<id>` *(chưa hoàn tất xác minh sau callback do staging đang cập nhật ngày 07/12/2026)*.
- **Theo Loại gói (`個人プラン` vs `法人プラン`):** Gói Doanh nghiệp (`/main/premium/business.php`, ≥2 người, chỉ gói năm, chiết khấu bậc `19%`–`29% OFF`) tích hợp sẵn **No-Ads miễn phí**, còn Gói Cá nhân cần đăng ký bổ sung No-Ads riêng.

---

## 3. Tiêu chí nghiệm thu E2E (E2E Acceptance Criteria)
- **E2E-AC-01 (Trước nâng cấp — Baseline trạng thái Free User):**
  - **Given:** Tài khoản mới tạo (qua quy trình đăng ký miễn phí trên AC Accounts) đăng nhập thành công vào `test-toan.ac-illust.com` với vai trò `Free User`.
  - **When:** Kiểm tra Header, `/user/profile.php` và `/user/receipts.php`.
  - **Then:** Header hiển thị `無料会員` + CTA `プレミアム会員登録`; `/user/profile.php` chỉ hiển thị 1 dòng `無料会員（プレミアム会員に登録する ）`; `/user/receipts.php` hiển thị Empty State `購入履歴はありません。`.
- **E2E-AC-02 (Nâng cấp Premium thành công & Kích hoạt quyền toàn trang):**
  - **Given:** `Free User` từ `E2E-AC-01` truy cập `/main/premium/campaign.php?target=all`.
  - **When:** Chọn gói `毎年更新プラン`, thanh toán qua `クレジットカード支払い`, hoàn tất xác thực reCAPTCHA (nếu có) và xác nhận đơn tại `/main/premium/confirm.php` kèm đủ 2 câu `アンケート`.
  - **Then:** Điều hướng tới `/main/premium/complete.php`, Header đổi thành `プレミアム会員 プレミアム (個人)`, và khi quay lại `/main/premium/campaign.php` hệ thống chặn đăng ký trùng bằng `#alertModal` (`すでにプレミアム会員にご登録いただいております。`).
- **E2E-AC-03 (Đối soát đồng bộ Profile — Email — Hóa đơn PDF sau nâng cấp):**
  - **Given:** Tài khoản vừa hoàn tất `E2E-AC-02`.
  - **When:** Kiểm tra đồng thời hòm thư người dùng, màn hình `/user/profile.php`, và thao tác lưu `宛名` + tải PDF tại `/user/receipts.php`.
  - **Then:**
    1. Email xác nhận chứa đúng `注文ID`, tên gói `毎年更新`, số tiền thực trả (`15,121円`) và giá gia hạn (`18,900円`).
    2. `/user/profile.php` cập nhật đủ 5 dòng thông tin gói với trạng thái `(決済完了)` và giá gia hạn chuẩn (`税別17,182円（税込18,900円）/ 年`).
    3. `/user/receipts.php` hiển thị giao dịch mới trong `対象`, lưu được `宛名` và tải file `ac_receipt_no_<id>.pdf` khớp hoàn toàn về `取引ID`, `契約期間`, `宛名` và số tiền thực trả (`¥15,121（税込）`).
- **E2E-AC-04 (Đăng ký No-Ads Trial & Phản ánh trên Profile):**
  - **Given:** Tài khoản đang ở `/main/premium/complete.php` hoặc `/user/profile.php` ở trạng thái `未加入`.
  - **When:** Đi qua `/main/premium/trial_noads_confirm.php` và bấm `広告非表示オプションに参加する`.
  - **Then:** Chuyển tới `/main/premium/noads_complete.php`, nút `広告を非表示にする` trên Header biến mất, và `/user/profile.php` cập nhật thành `広告非表示サービス: 加入済み（<ngày>まで0円）` kèm link hủy riêng `/user/premium/cancel/noads`.
- **E2E-AC-05 (Hủy gói Premium — Hạ cấp tức thì & Bảo toàn lịch sử Hóa đơn):**
  - **Given:** Tài khoản `Premium User` (đang bật cả No-Ads) mở `/user/premium/b/leave.php`.
  - **When:** Đi qua cả 4 bước (Retention ➔ Khảo sát bắt buộc ➔ Bỏ qua `休会制度` ➔ Xác nhận `解約する`).
  - **Then:** Điều hướng tới `/user/premium/leave_complete.php`, Header và `/user/profile.php` trở về `無料会員` (No-Ads tự động hủy theo), nhưng `/user/receipts.php` vẫn giữ nguyên giao dịch đã thanh toán trước đó để tải lại PDF.
- **E2E-AC-06 (Biến thể phương thức Paid & Gói Doanh nghiệp):**
  - **Given:** `Free User` chọn gói dài hạn qua **Paid** trên `/main/premium/campaign.php`, hoặc đăng ký **Gói Doanh nghiệp** (≥2 người) tại `/main/premium/business.php`.
  - **When:** Hoàn tất quy trình xác nhận Paid (`/main/premium/directdebit_confirm.php` kèm đủ 2 câu `アンケート` ➔ `/main/ajax/premium/premiumpaid.php`) hoặc đăng ký Doanh nghiệp (`/main/premium/business/confirm.php`).
  - **Then:** Với **Paid Cá nhân**, điều hướng tới `/main/premium/directdebit_complete.php`, kích hoạt `プレミアム (個人)`, `/user/profile.php` hiển thị `お支払い方法: Paid` + `Paid顧客番号` + menu `/user/credit_card/change_method.php`, và `/user/receipts.php` hiển thị giao dịch kèm link sang `/user/invoices.php`. Với **Gói Doanh nghiệp**, áp dụng chiết khấu bậc (19%–29% OFF) và tích hợp sẵn quyền No-Ads miễn phí cho nhóm thành viên (`[Assumption / Cần xác nhận với PO/Dev về màn hình hoàn tất riêng của Business trên staging]`).
