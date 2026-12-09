# Hướng Dẫn Đồng Bộ Agent Rules & Skills (Đa Máy & Team)

Thư mục `.agent/` là **Single Source of Truth** trong Git cho toàn bộ Rules và Skills của dự án **Photo-AC & Illust-AC**. Mọi đường dẫn bên trong đều dùng chuẩn tương đối POSIX (`/`) để chạy đồng nhất trên cả **macOS** và **Windows**.

> **Lưu ý về Workflows cũ:** Toàn bộ 7 file legacy trong `.agent/workflows/*.md` đã được hợp nhất theo Phương án B vào **8 Skills duy nhất** (`.agent/skills/*/SKILL.md`) và lưu dự phòng dưới dạng `.md.bak`. Mọi quy trình đều gọi trực tiếp bằng slash command `/<ten-skill>` hoặc tự động kích hoạt theo ngữ cảnh.

---

## 1. Kiến Trúc 3 Tầng (Tiết Kiệm Quota & Giữ 100% Chất Lượng)

| Tầng | File / Thư mục | Cơ chế nạp | Mục đích |
|---|---|---|---|
| **Tầng 1: Core Invariants** | `.agent/rules/automation_rules.md` | `always_on` (~1,500 tokens) | Các bất biến sống còn (ngôn ngữ, an toàn dữ liệu, cleanup, phân vùng Role, POM, Zero-guessing, `1920x1080`). |
| **Tầng 2: Contextual Rules** | `.agent/rules/playwright_coding_standards.md`<br>`.agent/rules/utilities_guide.md`<br>`.agent/rules/features/*.md` *(tra cứu chủ động qua `features/README.md`)* | `glob: "**/*.ts"`<br>`model_decision`<br>On-demand pointer | Tự động nạp 100% khi thao tác file `.ts` (Cross-Role Parity, Cross-Browser, Evidence, Blast Radius Guard) hoặc dùng utilities; các Feature Catalogs (`search`, `download`, `premium`, `creator`, `auth`) được đọc chủ động theo tính năng — tốn **0 tokens** khi không liên quan. |
| **Tầng 3: On-Demand Skills (8 Skills)** | `.agent/skills/*` (`/url-to-spec`, `/spec-to-testcase`, `/testcase-to-automation`, `/ui-flow-to-automation`, `/code-review-guardian`, `/requirements_analyzer`, `/framework_architect`, `/test_runner_portal`) | Progressive Disclosure (~120 tokens metadata/skill) + Slash Command (`/<name>`) | Chỉ nạp toàn văn khi gõ lệnh `/<name>` hoặc khi ngữ cảnh khớp — bao trọn toàn bộ quy trình từ khảo sát/phân tích ➔ Spec ➔ Test Case ➔ Automation ➔ Review 17 tiêu chí ➔ Vận hành Portal. |

---

## 2. Hướng Dẫn Đồng Bộ Giữa Máy Công Ty, Máy Cá Nhân & Thành Viên Mới

### A. Thành viên mới (chưa từng cài rule tay ở Global)
- Chỉ cần `git clone` / `git pull` repo `PhotoAC-test` và mở bằng Antigravity.
- **KHÔNG cần copy** bất kỳ file rule nào sang `~/.gemini/config/rules/`.

### B. Máy công ty / máy cá nhân cũ (trước đây đã copy rule Playwright sang `~/.gemini/config/rules/`)
Để tránh nạp trùng lặp gây tốn quota (và làm sạch cho các project khác như `K6-test`), thực hiện **1 lần duy nhất** trên máy đó:
1. Chạy `git pull` trong `PhotoAC-test`.
2. Xóa 3 file Playwright/Photo-AC cũ trong thư mục Global `~/.gemini/config/rules/` (nếu có):
   - `code_review_rules.md`
   - `playwright_rules.md`
   - `locator_strategy.md`
3. Giữ `~/.gemini/GEMINI.md` gọn nhẹ (~25 dòng cho ngôn ngữ, an toàn dữ liệu và cleanup) để phục vụ các repo khác ngoài `PhotoAC-test`.
4. Kiểm tra lại **Antigravity Settings → PhotoAC-test → Customizations**: mục **Rules** sẽ chỉ còn `~10%` ngân sách (`~1,800–2,200 / 20,000 tokens`).

---

## 3. Quy Ước Khi Cập Nhật Rules Về Sau (Giữ Quota Luôn < 20%)

- **KHÔNG thêm nội dung dài vào `automation_rules.md` (`always_on`).** File này chỉ chứa các bất biến áp dụng cho mọi câu hỏi.
- Quy tắc mới liên quan đến viết/sửa code `.ts` ➔ thêm vào `.agent/rules/playwright_coding_standards.md` (`trigger: glob`).
- Quy tắc review / checklist mới ➔ thêm vào `.agent/skills/code-review-guardian/SKILL.md`.
- Đặc tả tính năng mới của Photo-AC / Illust-AC ➔ thêm vào `.agent/rules/features/<feature>.md` (từ `_TEMPLATE.md`) và đăng ký vào `.agent/rules/features/README.md`.
- Luôn dùng **đường dẫn tương đối** (`.agent/...`), tuyệt đối không ghi đường dẫn tuyệt đối theo máy cá nhân (`C:\`, `D:\`, `/Users/...`).
- **Phạm vi áp dụng của `.agent/`:** Tập trung quản trị kiến trúc automation cho `photo-ac/`, `illust-ac/`, `dashboard/` và CI `.github/workflows/*.yml`. Các tiện ích CLI độc lập ngoài luồng Playwright chính (nếu có trong repo) nằm ngoài phạm vi kiểm soát của bộ rule này.
