---
name: test-runner-portal
description: Xây dựng, vận hành và mở rộng Local Test Portal (Playwright runner UI, SSE realtime, Allure auto-report và 1-click cross-platform launchers) cho QA và non-tech members.
---

# Local Test Portal Manager

Skill chuyên biệt giúp QA Automation Lead và kỹ sư kiểm thử xây dựng, vận hành, duy trì và mở rộng hệ thống **Local Test Portal** trong bất kỳ dự án Playwright TypeScript nào.

Portal cho phép toàn bộ thành viên trong nhóm (Manual QA, Product Owner, BA) thực thi automation test qua giao diện web mà không cần kiến thức lập trình hay thao tác dòng lệnh.

## Cấu Trúc Thành Phần Test Portal
*(Tên file launcher và tài liệu hướng dẫn bên dưới là quy ước mặc định tham khảo — có thể tùy biến tên file & cổng mặc định `PORT=4000` theo từng dự án)*

```text
dashboard/
├── server.js               # Node.js Server (REST API, SSE streaming, Static file server, Process manager)
├── reporter.js             # Playwright Custom Reporter truyền event stdout __TEST_EVENT__
└── public/
    └── index.html          # Web UI Dashboard (Điều khiển, Realtime progress, Report viewer)
Run-Test-App.bat            # 1-Click Launcher cho Windows
Run-Test-App.command        # 1-Click Launcher cho macOS
Setup-Lan-Dau.bat           # 1-Click Cài đặt môi trường & browsers cho Windows
Setup-Lan-Dau.command       # 1-Click Cài đặt môi trường & browsers cho macOS
Setup-Lan-Dau.sh            # 1-Click Cài đặt môi trường & browsers cho Linux / Shell
Update-Tests.bat            # 1-Click Đồng bộ testcase mới từ Git cho Windows
Update-Tests.command        # 1-Click Đồng bộ testcase mới từ Git cho macOS
HUONG-DAN-SU-DUNG.md        # Tài liệu hướng dẫn 3 bước cho team non-tech
```

---

## Các Tính Năng Cốt Lõi

1. **Điều khiển linh hoạt:**
   - Chọn Trình duyệt / Role theo danh sách projects khai báo trong `playwright.config.ts`, `.agent/rules/project_profile.md §1–§2` và `dashboard/server.js`.
   - Chọn Chế độ: `Headed` (hiện trình duyệt để quan sát) hoặc `Headless` (chạy ngầm).
   - Chọn Phạm vi: Toàn bộ suite hoặc từng file spec riêng lẻ (kèm lọc tìm file và chạy lại test thất bại).
   - Chọn số lượng worker (song song hoặc tuần tự).

2. **Giám sát Realtime (SSE - Server-Sent Events):**
   - Đếm số lượng testcase: Total, Passed, Failed, Skipped.
   - Hiển thị thanh tiến trình (%) và danh sách chi tiết từng testcase đang chạy / hoàn thành kèm thời gian thực thi (duration).
   - Live console log stream từ stdout.

3. **Báo Cáo Tự Động (Allure & Playwright HTML):**
   - Tự động gọi Allure CLI biên dịch báo cáo ngay khi suite kết thúc.
   - Host trực tiếp tại `http://localhost:4000/allure-report` (không cần chạy `allure open` riêng).
   - Cảnh báo trạng thái Java và hỗ trợ fallback sang Playwright HTML Report (`/playwright-report`).

---

## Hướng Dẫn Vận Hành & Tùy Biến

### 1. Thêm Ứng Dụng, Role Hoặc Trình Duyệt Mới
Khi thêm app/site hoặc project mới vào `playwright.config.ts` (và `.agent/rules/project_profile.md`), cập nhật danh sách project tương ứng trong `dashboard/server.js` (hoặc đọc động) để UI tự nhận diện.

### 2. Quản Lý Phạm Vi Chạy Test
Hệ thống quản lý phạm vi kiểm thử theo cấu trúc phân tầng: **Ứng dụng / Site** (nếu Monorepo) ➔ **Thư mục / Module** ➔ **File kiểm thử đa chọn (Multi-select)** ➔ **Vai trò / Project Playwright**. Mặc định không dùng tag trong tiêu đề test để đảm bảo báo cáo Allure tinh gọn *(trừ khi `.agent/rules/project_profile.md §3` quy định khác)*.

### 3. Xử Lý Khắc Phục Sự Cố (Troubleshooting)
- **Lỗi thiếu Java khi tạo Allure:**
  - Windows: Chạy `winget install EclipseAdoptium.Temurin.17.JRE -e`
  - macOS: Chạy `brew install openjdk@17`
- **Lỗi cổng 4000 bị chiếm dụng:**
  - Thay đổi biến `PORT` trong `dashboard/server.js` (hoặc đặt biến môi trường `PORT=4001`).
- **Lỗi tiến trình browser không tắt khi dừng giữa chừng:**
  - Hàm `stopRun()` trong `dashboard/server.js` sử dụng `taskkill /pid <pid> /T /F` trên Windows và `kill -TERM -<pid>` / `pkill` trên macOS/Linux để dọn dẹp triệt để.

---

## Quy Tắc Thiết Kế & Quản Lý Bắt Buộc (Local Test Portal Rules)

1. **Zero Breaking Changes:**
   - Portal chỉ là tầng điều khiển (orchestration layer) bên ngoài; TUYỆT ĐỐI KHÔNG sửa đổi hành vi, cấu trúc hoặc logic của `src/pages/**`, `src/fixtures/**`, `src/tests/**`, `src/utils/test-data.ts`, hay `playwright.config.ts`.
   - Mọi lệnh CLI gốc (`npm test`, `npx playwright test`) phải hoạt động 100% độc lập với Dashboard.
2. **Tương Thích Đa Nền Tảng (Windows & macOS/Linux):**
   - Luôn dùng `path.join()`, `path.resolve()` hoặc POSIX `/`; không hardcode dấu `\` của Windows.
   - Lệnh mở trình duyệt theo OS: Windows (`start`), macOS (`open`), Linux (`xdg-open`).
   - Duy trì đầy đủ cặp launcher scripts cho cả Windows (`.bat`) và macOS (`.command`).
3. **Tự Động Hóa Allure & Java Fallback:**
   - Tích hợp `allure-commandline` trong `devDependencies`; thứ tự tìm Allure binary trong server: (1) `node_modules/.bin/allure` ➔ (2) `npx allure-commandline` ➔ (3) `allure` toàn cục.
   - Kiểm tra `java -version`, cảnh báo rõ trên UI nếu thiếu Java và luôn cung cấp fallback xem Playwright HTML Report (`/playwright-report`).
4. **An Toàn Tiến Trình (Zombie Prevention):**
   - Quản lý `ChildProcess` theo PID; khi bấm Stop phải kill toàn bộ cây tiến trình (gồm Playwright runner và browser con): `taskkill /pid <PID> /T /F` (Windows) và `kill -TERM -<PID>` / `pkill` (macOS/Linux).
5. **Truyền Sự Kiện Realtime Nhẹ & Ổn Định:**
   - Dùng Custom Reporter (`dashboard/reporter.js`) ghi chuỗi chuẩn hóa `__TEST_EVENT__{...}` ra stdout; Server parse stdout và phát qua **SSE** (không mở kết nối mạng phức tạp giữa Reporter và Server để tránh lỗi firewall/port collision).
