# Feature Catalog: Auth & Session Management — Photo-AC & Illust-AC

> **On-Demand Feature Catalog:** Đọc tài liệu này khi làm việc với bất kỳ task nào liên quan đến:
> Login, Logout, Setup session, Auth fixtures, `.auth/*.json` management.

---

## 4 Roles — Session Matrix & Test Directories

| Vai trò | Biến `.env` | Setup Chromium | Setup Firefox | StorageState Chromium | StorageState Firefox | Project Playwright | Thư Mục Test Bắt Buộc |
|---|---|---|---|---|---|---|---|
| **Guest** | *Không cần* | *Không cần* | *Không cần* | `cookies: []` | `cookies: []` | `chromium-guest` / `firefox-guest` / `webkit-guest` *(+ `mobile-chromium-guest` trên Photo-AC)* | `src/tests/downloader/guest/` *(mobile: `src/tests/mobile/`)* |
| **Free User** | `FREE_USER_EMAIL` / `FREE_USER_PASSWORD` | `free-user.setup.ts` | `free-user-firefox.setup.ts` | `.auth/free-user.json` | `.auth/free-user-firefox.json` | `chromium-free-user` / `firefox-free-user` | `src/tests/downloader/free-user/` |
| **Premium User** | `PREMIUM_USER_EMAIL` / `PREMIUM_USER_PASSWORD` | `premium-user.setup.ts` | `premium-user-firefox.setup.ts` | `.auth/premium-user.json` | `.auth/premium-user-firefox.json` | `chromium-premium` / `firefox-premium` | `src/tests/downloader/premium/` |
| **Creator** | `CREATOR_EMAIL` / `CREATOR_PASSWORD` | `creator.setup.ts` | `creator-firefox.setup.ts` | `.auth/creator.json` | `.auth/creator-firefox.json` | `chromium-creator` / `firefox-creator` | `src/tests/creator/` |

> ⚠️ **LƯU Ý QUAN TRỌNG:**
> - Các luồng kiểm thử Đăng nhập/Đăng xuất chung (Auth flows) lưu tại `src/tests/auth/login.spec.ts` *(lưu ý: `playwright.config.ts` hiện tại chưa khai báo project riêng match `**/auth/**/*.spec.ts`, cần chạy chỉ định file/project phù hợp nếu chưa bổ sung project `auth`)*.
> - TUYỆT ĐỐI CẤM tạo file spec trực tiếp ở gốc `src/tests/downloader/`. Phải luôn đặt trong đúng subfolder role (`guest/`, `free-user/`, hoặc `premium/`).

---

## Quy Tắc Session Isolation (BẮT BUỘC)

```typescript
// ✅ ĐÚNG — Guest: cô lập hoàn toàn trong spec
test.use({ storageState: { cookies: [], origins: [] } });

// ✅ ĐÚNG — Free/Premium/Creator: để project config inject
// Không cần khai báo trong spec file

// ❌ SAI — Hardcode path trong spec
test.use({ storageState: '.auth/premium-user.json' }); // KHÔNG ĐƯỢC

// ❌ SAI — Dùng chung session Chromium và Firefox
// TUYỆT ĐỐI CẤM: chromium-free-user dùng free-user-firefox.json
```

---

## `.auth/*.json` — Quy Tắc Bảo Vệ

- **CẤM** tự ý sửa, xóa, hoặc ghi đè file `.auth/*.json` trong test spec.
- Các file này được sinh tự động bởi `*.setup.ts` khi chạy global setup.
- Nếu session hết hạn: **Xóa file `.auth/*.json` và chạy lại setup** — không sửa thủ công.

---

## Thêm Role Mới

Khi dự án có thêm role mới (VD: `moderator`, `admin`):
1. Thêm biến env vào `.env` và `.env.example`
2. Khai báo & export hằng số đường dẫn `.auth/<role>.json` và `.auth/<role>-firefox.json` trong `src/fixtures/auth.fixture.ts`
3. Tạo `src/tests/auth/moderator.setup.ts` (copy từ `free-user.setup.ts`) và `src/tests/auth/moderator-firefox.setup.ts` (copy từ `free-user-firefox.setup.ts`)
4. Thêm project Chromium/Firefox mới vào `playwright.config.ts`
5. Cập nhật Session Matrix bên trên và `.agent/rules/project_profile.md §2`
6. KHÔNG sửa `base.fixture.ts` trừ khi thực sự cần fixture mới
