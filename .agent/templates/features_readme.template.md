# Feature Catalog System — <TEN_DU_AN>

> **On-Demand Knowledge Base:** Các file trong thư mục `features/` được tra cứu chủ động qua tài liệu mục lục này (không gắn frontmatter `trigger:` — tốn **0 tokens** khi không dùng).

> **Hướng dẫn sử dụng khi áp dụng `.agent/` cho dự án mới:**
> 1. Sao chép file này sang `.agent/rules/features/README.md` (ghi đè file cũ của dự án trước).
> 2. Thay `<TEN_DU_AN>` và xóa các file feature cũ trong `.agent/rules/features/` (giữ lại `_TEMPLATE.md`).
> 3. Đăng ký từng file `<ten-feature>.md` mới vào bảng **Danh Mục Feature Catalogs** bên dưới khi phát triển module mới.

Hệ thống tài liệu catalog hóa đặc tả nghiệp vụ, sự khác biệt giao diện giữa các ứng dụng/nền tảng *(nếu Monorepo hoặc Desktop/Mobile)* và hành vi theo từng vai trò (Behavior Matrix) khai báo trong `.agent/rules/project_profile.md §2`.

---

## 1. Danh Mục Feature Catalogs (Feature Index)

| Tính năng (Feature) | File Catalog | Khi nào cần đọc? |
|---|---|---|
| **Auth & Session** *(Ví dụ)* | `.agent/rules/features/auth.md` | Viết test đăng nhập, đăng xuất, quản lý session `storageState`, ma trận phân quyền Role |
| **Tính năng mới** | `.agent/rules/features/<ten-feature>.md` | Nhân bản từ `.agent/rules/features/_TEMPLATE.md` khi phát triển module mới |

---

## 2. Quy Trình Bắt Buộc 3 Bước Khi Viết Test

Mọi AI Agent và Developer trước khi viết kịch bản test **BẮT BUỘC** thực hiện theo quy trình 3 bước:

```text
BƯỚC 1: XÁC ĐỊNH ỨNG DỤNG / SITE & ROLE
   Đọc .agent/rules/project_profile.md (§1–§2) để xác định app/site (nếu Monorepo) và thư mục Role đích.

BƯỚC 2: ĐỌC FEATURE CATALOG (NẾU ĐÃ CÓ)
   Mở file .agent/rules/features/<feature>.md → kiểm tra Feature Parity Matrix (✅/❌) và Behavior Matrix theo Role.

BƯỚC 3: VERIFY TRÊN BROWSER (NẾU CHƯA RÕ HOẶC CHƯA CÓ CATALOG)
   Mở browser bằng Playwright MCP → inspect DOM thực tế → TUYỆT ĐỐI KHÔNG ĐOÁN MÒ LOCATOR.
```

---

## 3. Quy Trình Chuẩn Khi Tạo Catalog Cho Tính Năng Mới

Khi dự án bổ sung một tính năng hoặc phân hệ lớn mới:
1. Sao chép `.agent/rules/features/_TEMPLATE.md` thành `.agent/rules/features/<ten-feature>.md` *(không gắn frontmatter `trigger:`)*.
2. Inspect DOM thực tế trên trình duyệt tại các ứng dụng/môi trường mục tiêu (ghi `"Cần verify"` cho phần chưa khảo sát).
3. Điền bảng **Feature Parity Matrix** và **Behavior Matrix theo Role** (khớp danh sách Role trong `.agent/rules/project_profile.md §2`).
4. Đăng ký file mới vào bảng **Danh Mục Feature Catalogs** ở Mục 1 của file này và commit vào Git.
