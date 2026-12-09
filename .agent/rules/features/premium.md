---
trigger: model_decision
description: Feature Catalog Premium Subscription & Lifecycle cho Photo-AC & Illust-AC (Nâng cấp Cá nhân, Doanh nghiệp, No-Ads, Tạm nghỉ/Hủy gói và đồng bộ Profile/Receipts).
---

# Feature Catalog: Premium Subscription & Lifecycle — Photo-AC & Illust-AC

> Load rule này khi làm việc với bất kỳ task nào liên quan đến:
> Đăng ký / Nâng cấp gói Premium Cá nhân (`個人プラン`), Gói Doanh nghiệp (`法人プラン`), Tùy chọn Ẩn quảng cáo (`広告非表示オプション` / No-Ads), Tạm nghỉ (`休会制度`) và Hủy gói (`解約`).

---

## 1. Feature Parity Matrix — Premium Lifecycle

| Tính năng | Photo-AC | Illust-AC | Ghi chú thực tế |
|---|:---:|:---:|---|
| **Đăng ký Premium Cá nhân (`個人プラン`)** | ✅ | ✅ | Photo-AC: `PremiumRegisterPage` (`#method-credit`, `#premium-select-kouza`, `#alertModalGlobal`). Illust-AC: `/main/premium/campaign.php` (4 chu kỳ: 1/12/24/36 tháng; Thẻ tín dụng / Paid / Amazon Pay). |
| **Xác nhận đơn & Khảo sát (`アンケート`)** | ✅ | ✅ | Photo-AC: `/premium/confirm`. Illust-AC: `/main/premium/confirm.php` (Thẻ) hoặc `/main/premium/directdebit_confirm.php` (Paid). |
| **Hoàn tất đăng ký Premium** | ✅ | ✅ | Photo-AC: `/premium/complete`. Illust-AC: `/main/premium/complete.php` hoặc `/main/premium/directdebit_complete.php`. |
| **Đăng ký Gói Doanh nghiệp (`法人プラン`, ≥2 người)** | Cần verify | ✅ | Illust-AC: `/main/premium/business.php` (chiết khấu bậc số lượng 19%–29% OFF, tặng miễn phí No-Ads, báo giá `/main/premium/estimate.php`). |
| **Tùy chọn Ẩn quảng cáo (`広告非表示オプション` / No-Ads)** | Cần verify | ✅ | Illust-AC: dùng thử 1 tháng (`/main/premium/trial_noads_confirm.php`) hoặc đăng ký trả phí (`/main/premium/noads_campaign.php` ➔ `noads.php`), hủy riêng tại `/user/premium/cancel/noads/`. |
| **Tạm nghỉ gói (`休会制度`, tối đa 6 tháng)** | Cần verify | ✅ | Illust-AC: bước 3 trong `/user/premium/b/leave.php` (`POST /user/pause_complete.php`), Header đổi sang `プレミアム会員（休会中）`. |
| **Hủy gói Premium (`解約`, Wizard 4 bước)** | Cần verify | ✅ | Illust-AC: `/user/premium/b/leave.php` ➔ `POST /user/premium/leave_complete.php`; hạ cấp tức thì về `無料会員` và tự động hủy kèm No-Ads (giữ lịch sử `/user/receipts.php`). |

> ⚠️ Các mục ghi **`Cần verify`** chưa được khảo sát DOM thực tế trên Photo-AC — bắt buộc mở browser kiểm chứng trước khi viết test.

---

## 2. Behavior Matrix — Theo Role (Đã Xác Minh Trên Illust-AC)

| Hành vi | Guest | Free User | Premium User (Cá nhân) | Creator |
|---|:---:|:---:|:---:|:---:|
| **Truy cập `/main/premium/campaign.php`** | Xem landing (có giá Time Sale nếu đang sale); click payment không mở form | ✅ Xem đầy đủ & mở form thanh toán (Thẻ / Paid) | Xem landing (ẩn Time Sale); click payment bị chặn bởi `#alertModal` (`すでにプレミアム会員にご登録いただいております。`) | Cần verify |
| **Truy cập `/main/premium/business.php`** | ✅ Xem landing & form báo giá (cần đăng nhập trước khi đăng ký) | ✅ Gửi đăng ký trở thành Owner | ✅ Hiển thị form điền sẵn email Owner | Cần verify |
| **Đăng ký No-Ads (`noads_campaign.php`)** | Xem landing; không chuyển sang `noads.php` | Chuyển hướng về `/main/premium/campaign.php` | ✅ Chuyển sang `/main/premium/noads.php` (kế thừa thẻ đã đăng ký) | Cần verify |
| **Truy cập `/user/premium/b/leave.php`** | Redirect SSO Login | Redirect `/user/profile.php` | ✅ Truy cập đầy đủ luồng hủy/tạm nghỉ 4 bước | Cần verify |

---

## 3. URL Patterns Thực Tế

| Luồng / Màn hình | Photo-AC URL | Illust-AC URL |
|---|---|---|
| **Đăng ký Cá nhân** | *Cần verify route landing đầy đủ* (`PremiumRegisterPage`) | `/main/premium/campaign.php` |
| **Xác nhận / Hoàn tất (Thẻ)** | `/premium/confirm` ➔ `/premium/complete` | `/main/premium/confirm.php` ➔ `/main/premium/complete.php` |
| **Xác nhận / Hoàn tất (Paid)** | Cần verify | `/main/premium/directdebit_confirm.php` ➔ `/main/premium/directdebit_complete.php` |
| **Gói Doanh nghiệp** | Cần verify | `/main/premium/business.php` |
| **Đăng ký / Hủy No-Ads** | Cần verify | `/main/premium/noads_campaign.php`, `/main/premium/trial_noads_confirm.php`, `/user/premium/cancel/noads/` |
| **Hủy gói / Tạm nghỉ** | Cần verify | `/user/premium/b/leave.php`, `/user/premium/leave_complete.php`, `/user/pause_complete.php` |
| **Hồ sơ & Hóa đơn đối soát** | `/user/profile`, `/user/receipts` | `/user/profile.php`, `/user/receipts.php`, `/user/invoices.php` |

---

## 4. Tài Liệu Spec Chi Tiết & Utilities Bắt Buộc

- **Tài liệu Spec đã khảo sát (Illust-AC):**
  - `illust-ac/docs/specs/illust-ac-premium-upgrade-e2e-spec.md` (Flow E2E tổng hợp + Data Continuity Matrix)
  - `illust-ac/docs/specs/illust-ac-premium-register-spec.md`
  - `illust-ac/docs/specs/illust-ac-premium-business-spec.md`
  - `illust-ac/docs/specs/illust-ac-premium-noads-spec.md`
  - `illust-ac/docs/specs/illust-ac-premium-leave-spec.md`
- **Utilities tái sử dụng:**
  - **`MailTmHelper`** (`photo-ac/src/utils/mail-tm.helper.ts` — luồng email chính cho đăng ký tài khoản test mới, bọc `try ... finally` gọi `deleteAccount()` + `dispose()`).
  - **`PdfUtils`** (`src/utils/pdf.utils.ts` — đối soát hóa đơn PDF sau nâng cấp tại `/user/receipts`).
  - **`helpers.ts`** (`captureEvidenceWithUrl`, `enableAdBlocker`) và **`test-data.ts`**.
  - **`EmailVerificationHelper`** *(chỉ dùng phụ trợ nếu cần verify email trên hòm thư Gmail thật, kèm `test.setTimeout(90_000)`)*.

---

## 5. Quy Tắc An Toàn Bắt Buộc (CRITICAL)

1. **TUYỆT ĐỐI KHÔNG** gửi form thanh toán thẻ tín dụng thật hoặc hủy gói trên tài khoản/môi trường **Production**.
2. Chỉ thực hiện E2E thanh toán, đăng ký No-Ads, tạm nghỉ và hủy gói trên môi trường **Test/Staging** bằng tài khoản test riêng biệt (không làm hỏng trạng thái tài khoản Premium dùng chung trong `.auth/premium-user.json`).
3. Với các suite thay đổi trạng thái tài khoản (`Free ➔ Premium ➔ No-Ads ➔ Leave ➔ Free`), bắt buộc cấu hình `test.describe.configure({ mode: 'serial' })` và đảm bảo khôi phục trạng thái sạch sau khi test kết thúc.
4. Nếu màn hình thanh toán bật modal **Google reCAPTCHA** (`#modal-recaptcha-limit-card`) hoặc cảnh báo timezone (`#alertModalGlobal`), xử lý đúng quy chuẩn an toàn (không vượt CAPTCHA trái phép).
