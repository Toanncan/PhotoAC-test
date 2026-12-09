# Feature Catalog: [TÊN FEATURE] — [TÊN DỰ ÁN / CÁC SITE]

> **On-Demand Feature Catalog:** Đọc tài liệu này khi làm việc với bất kỳ task nào liên quan đến:
> [Mô tả ngắn: VD: Checkout flow, Payment, Subscription management]

---

## Feature Parity Matrix — [TÊN FEATURE]
*(Nếu dự án chỉ có 1 ứng dụng/site, giữ 1 cột trạng thái hoặc đổi sang cột Desktop / Mobile)*

| Tính năng | App / Site A | App / Site B | Ghi chú |
|---|:---:|:---:|---|
| **[Sub-feature 1]** | ✅ | ✅ | Ghi chú kỹ thuật |
| **[Sub-feature 2]** | ✅ | ❌ | Site A only — lý do |
| **[Sub-feature 3]** | ❌ | ✅ | Site B only — lý do |

> ⚠️ Nếu chưa inspect DOM thực tế → KHÔNG điền vào bảng, để trống và ghi "Cần verify".

---

## Behavior Matrix — Theo Role
*(Cập nhật cột Role theo danh sách Role khai báo trong `.agent/rules/project_profile.md §2`)*

| Hành vi | Role 1 (VD: Guest) | Role 2 (VD: User) | Role 3 (VD: Admin) |
|---|:---:|:---:|:---:|
| [Hành vi 1] | ❌ | ✅ | ✅ |
| [Hành vi 2] | ❌ | ❌ | ✅ |

---

## URL Patterns

| Action | App / Site A URL | App / Site B URL *(bỏ cột này nếu Single-App)* |
|---|---|---|
| [Action 1] | `/path/to/page` | `/path/to/page` |

---

## Utilities Bắt Buộc Tái Sử Dụng

```typescript
// Liệt kê các utility của dự án phải tái sử dụng cho feature này (xem .agent/rules/utilities_guide.md):
// VD: test-data.ts, helpers.ts, email.helper.ts, pdf.utils.ts
```

---

## Quy Trình Bắt Buộc Khi Viết Test Cho Feature Này

```text
1. [Bước đặc thù của feature]
2. Mở browser → inspect DOM → lấy locators thực tế
3. Xác nhận feature tồn tại trên ứng dụng/site mục tiêu (nếu Monorepo)
4. Verify behavior theo Role Matrix bên trên
```

---

## Hướng Dẫn Mở Rộng (Khi Có Sub-Feature Mới)

1. Inspect DOM thực tế trên browser
2. Thêm vào Feature Parity Matrix bên trên (✅/❌ rõ ràng)
3. Tạo Page Object: `src/pages/<domain>/<feature>.page.ts`
4. Tạo Spec đúng phân vùng Role trong `project_profile.md §2`: `src/tests/<role>/<feature>.spec.ts`
5. Cập nhật Behavior Matrix nếu hành vi thay đổi theo role
