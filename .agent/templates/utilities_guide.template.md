# Quản Trị Tiện Ích Dùng Chung (Utilities Matrix) — <TEN_DU_AN>

> **On-Demand Utilities Guide:** Đọc tài liệu này khi viết hoặc review mã nguồn `.ts` (không gắn frontmatter `trigger:` — tốn **0 tokens** khi không dùng).

> **Hướng dẫn sử dụng khi áp dụng `.agent/` cho dự án mới:**
> 1. Sao chép file này sang `.agent/rules/utilities_guide.md` (ghi đè file cũ của dự án trước).
> 2. Điền danh sách utilities thực tế trong `src/utils/` của dự án mới (xóa các mục không áp dụng).
> 3. Nếu dự án chưa có utility nào, xóa `.agent/rules/utilities_guide.md` để giữ thư mục `.agent/rules/` gọn sạch.

**BẮT BUỘC tái sử dụng các utility có sẵn, TUYỆT ĐỐI KHÔNG tự viết lại logic trùng lặp.**

---

## 1. Ma Trận Tiện Ích (Utilities Matrix)

| Utility | File nguồn | Nghiệp vụ áp dụng & Lưu ý quan trọng |
|---|---|---|
| **`test-data.ts`** | `src/utils/test-data.ts` | Sinh dữ liệu unique + traceable (`auto_<testName>_<timestamp>_<random>`): `generateEmail()`, `generateUsername()`, `generatePassword()`... |
| **`helpers.ts`** | `src/utils/helpers.ts` | Tiện ích chung: `retry(...)`, `formatDate(...)`, `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')`... |
| **`envConfig`** | `src/utils/env.config.ts` | Đọc & validate biến môi trường (`baseUrl`, `timeout`, credentials). |
| **`<CustomHelper>`** | `src/utils/<custom>.helper.ts` | *(Tùy chọn)* Email/OTP, PDF verification, API seed/cleanup, Ad-Blocker... |

---

## 2. Quy Ước Import & Code Mẫu Nhanh

> **Lưu ý đường dẫn tương đối:** Điều chỉnh số cấp `../` theo độ sâu thư mục chứa file `.spec.ts` (hoặc dùng path alias nếu `tsconfig.json` có cấu hình).

### 2.1 Sinh Dữ Liệu Traceable (`src/utils/test-data.ts`)
```typescript
import { generateEmail, generateUsername, generatePassword } from '../../utils/test-data';

const uniqueEmail = generateEmail('register');
const uniqueUser = generateUsername('user');
const securePassword = generatePassword();
```

### 2.2 Tiện Ích Chung (`src/utils/helpers.ts`)
```typescript
import { captureEvidenceWithUrl, retry } from '../../utils/helpers';

// Chụp ảnh bằng chứng chuẩn kebab-case (dùng testInfo nếu đã khai báo tham số, hoặc test.info() để tránh dead parameter)
await captureEvidenceWithUrl(page, testInfo, 'step-evidence-name');

// Thử lại thao tác không ổn định do mạng
await retry(async () => { /* ... */ }, 3, 2000);
```

### 2.3 Tiện Ích Đặc Thù Dự Án *(Bổ sung nếu có)*
```typescript
// Thêm ví dụ gọi & cleanup lifecycle (try ... finally) cho Email/PDF/API helper của dự án tại đây.
```
