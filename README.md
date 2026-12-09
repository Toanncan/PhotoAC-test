# 📸🎨 AC Works E2E Automation Framework — Photo-AC & Illust-AC

> **Monorepo E2E Web UI Automation Framework** cho **Photo-AC** (`photo-ac.com`), **Illust-AC** (`ac-illust.com`) và **Local Test Portal** (`dashboard/`).
>
> 🚀 **Công nghệ sử dụng:** Playwright + TypeScript (Strict Mode) | **Báo cáo:** Allure Report + Playwright HTML Report

---

## 📋 Yêu cầu hệ thống (Prerequisites)

| Công cụ | Phiên bản khuyến nghị |
| :--- | :--- |
| **Node.js** | `>= 18.x` (LTS khuyến nghị, CI dùng Node `20`) |
| **npm** | `>= 9.x` |
| **Java Runtime (JRE/JDK)** | `>= 17` (Cần thiết để biên dịch Allure Report) |

---

## 🚀 Hướng dẫn cài đặt (Installation Guide)

> 💡 **Dành cho QA / Non-tech:** Bạn có thể dùng bộ 1-Click Launchers (`Setup-Lan-Dau.bat` trên Windows hoặc `Setup-Lan-Dau.command` trên macOS). Xem hướng dẫn chi tiết tại [HUONG-DAN-SU-DUNG.md](HUONG-DAN-SU-DUNG.md).

### 💻 Dành cho Windows

#### **Bước 1: Cài đặt Node.js**
* **Tải trực tiếp:** Truy cập [Node.js LTS](https://nodejs.org/) tải bản `.msi` và cài đặt.
* **Hoặc qua PowerShell:**
  ```powershell
  winget install OpenJS.NodeJS
  ```
  *(Khởi động lại Terminal và kiểm tra bằng `node -v` và `npm -v`.)*

#### **Bước 2: Cài đặt Java Runtime (cho Allure Report)**
```powershell
winget install --id EclipseAdoptium.Temurin.17.JRE -e
```
*(Allure CLI đã được cài sẵn trong `devDependencies` của dự án — có thể chạy qua `npx allure` hoặc các lệnh `npm run report:*:allure`.)*

---

### 🍎 Dành cho macOS

#### **Bước 1: Cài đặt Node.js**
```bash
brew install node
```
*(Hoặc dùng `nvm install --lts && nvm use --lts`.)*

#### **Bước 2: Cài đặt Java Runtime (cho Allure Report)**
```bash
brew install openjdk@17
```

---

### 🛠️ Thiết lập dự án chung (Windows & macOS)

Thực hiện tại thư mục gốc của repository:

#### **Bước 3: Cài đặt Dependencies**
```bash
npm install
```

#### **Bước 4: Cài đặt Trình duyệt Playwright**
```bash
npx playwright install chromium firefox
# (Tùy chọn cài thêm WebKit hoặc thư viện hệ thống trên Linux/CI)
npx playwright install --with-deps
```

#### **Bước 5: Cấu hình Biến môi trường (`.env` riêng cho từng Site)**
Mỗi workspace (`photo-ac/` và `illust-ac/`) đọc file `.env` riêng nằm trong thư mục của nó:

1. Nhân bản file mẫu cho từng site:
   * **Windows (PowerShell):**
     ```powershell
     Copy-Item photo-ac\.env.example photo-ac\.env
     Copy-Item illust-ac\.env.example illust-ac\.env
     ```
   * **macOS / Linux (Terminal):**
     ```bash
     cp photo-ac/.env.example photo-ac/.env
     cp illust-ac/.env.example illust-ac/.env
     ```
2. Mở `photo-ac/.env` và `illust-ac/.env` để điền URL môi trường test, HTTP Basic Auth (nếu site staging yêu cầu) và thông tin tài khoản theo từng vai trò (`PREMIUM_USER_*`, `FREE_USER_*`, `CREATOR_*`).
   > ⚠️ **LƯU Ý:** Tuyệt đối không commit file `.env` lên Git để bảo mật thông tin tài khoản.

---

## 🧪 Thực thi Automation Test (Running Tests)

### 1. Chạy qua Giao diện Web (Local Test Portal — Khuyên dùng cho QA)
```bash
npm run dashboard
```
*(Hoặc click đúp `Run-Test-App.bat` trên Windows / `Run-Test-App.command` trên macOS. Giao diện tự mở tại `http://localhost:4000`.)*

### 2. Chạy qua Terminal CLI ([package.json](package.json))

| Lệnh chạy | Mô tả |
| :--- | :--- |
| `npm run dashboard` | Khởi chạy Local Test Portal tại `http://localhost:4000` |
| `npm run test:photo` / `npm test` | Chạy toàn bộ test suite của **Photo-AC** |
| `npm run test:illust` | Chạy toàn bộ test suite của **Illust-AC** |
| `npm run test:photo:headed` / `test:illust:headed` | Chạy test ở chế độ hiển thị trình duyệt (**headed mode**) |
| `npm run test:photo:chromium` / `test:illust:chromium` | Chạy đủ 4 role (`guest`, `free-user`, `premium`, `creator`) trên **Chromium** |
| `npm run test:photo:firefox` / `test:illust:firefox` | Chạy đủ 4 role (`guest`, `free-user`, `premium`, `creator`) trên **Firefox** |
| `npm run test:photo:guest` / `test:illust:guest` | Chỉ chạy role **Guest** trên Chromium |
| `npm run test:photo:ui` / `test:illust:ui` | Mở **Playwright UI Mode** tương tác trực quan |
| `npm run test:photo:debug` / `test:illust:debug` | Mở **Playwright Inspector** để debug từng bước |
| `npm run lint` | Kiểm tra TypeScript strict mode (`tsc --noEmit`) cho cả 2 site |

---

## 📊 Xuất báo cáo kết quả (Reporting)

### 1. Playwright HTML Report
```bash
# Mở Playwright HTML Report của từng site
npm run report:photo
npm run report:illust
```

### 2. Allure Report
```bash
# Tạo và tự động mở Allure Report cho từng site
npm run report:photo:allure
npm run report:illust:allure

# Hoặc tạo/mở báo cáo từ kết quả chạy tại thư mục gốc
npm run report:allure
npm run allure:open
```

---

## 📁 Cấu trúc thư mục dự án (Project Structure)

Dự án được tổ chức theo mô hình **Monorepo + Page Object Model (POM)**:

```text
PhotoAC-test/
├── photo-ac/                   # Workspace kiểm thử cho Photo-AC (photo-ac.com)
│   ├── playwright.config.ts    # Cấu hình Playwright riêng cho Photo-AC
│   ├── tsconfig.json           # Cấu hình TypeScript riêng cho Photo-AC
│   ├── package.json            # Package config của Photo-AC workspace
│   ├── .env.example            # Mẫu biến môi trường cho Photo-AC
│   ├── docs/                   # Functional Specs & Test Cases (specs/, testcases/)
│   ├── test-data/              # Dữ liệu test mẫu của Photo-AC
│   └── src/
│       ├── pages/              # [Page Object Classes] common/, downloader/, creator/, mobile/
│       ├── fixtures/           # [Custom Fixtures] base.fixture.ts, auth.fixture.ts, mobile.fixture.ts
│       ├── tests/              # [Test Specs] auth/, creator/, downloader/{guest,free-user,premium}/, mobile/
│       └── utils/              # [Utilities] env.config, helpers, test-data, mail-tm, pdf, email-verification...
│
├── illust-ac/                  # Workspace kiểm thử cho Illust-AC (ac-illust.com)
│   ├── playwright.config.ts    # Cấu hình Playwright riêng cho Illust-AC
│   ├── tsconfig.json           # Cấu hình TypeScript riêng cho Illust-AC
│   ├── package.json            # Package config của Illust-AC workspace
│   ├── .env.example            # Mẫu biến môi trường cho Illust-AC
│   ├── docs/                   # Functional Specs & Test Cases (specs/, testcases/)
│   ├── test-data/              # Dữ liệu test mẫu của Illust-AC
│   └── src/
│       ├── pages/              # Page Objects cho Illust-AC
│       ├── fixtures/           # Fixtures cho Illust-AC
│       ├── tests/              # Test Specs (auth/, creator/, downloader/{guest,free-user,premium}/)
│       └── utils/              # Tiện ích bổ trợ cho Illust-AC
│
├── dashboard/                  # Local Test Portal Server, Custom SSE Reporter & Web UI
├── photo-ac-checker/           # CLI Tool kiểm tra HTTP Status 200 độc lập cho Photo-AC
├── illust-ac-checker/          # CLI Tool kiểm tra HTTP Status 200 độc lập cho Illust-AC
├── video-ac-checker/           # CLI Tool kiểm tra HTTP Status 200 độc lập cho Video-AC
├── .agent/                     # AI Agent Rules, Project Profile, Feature Catalogs & Skills
├── .github/workflows/          # CI/CD pipelines (photo-ac.yml & illust-ac.yml)
├── package.json                # Quản lý Monorepo Workspaces & Scripts điều phối
├── tsconfig.json               # Cấu hình TypeScript gốc cho Monorepo
├── Setup-Lan-Dau.{bat,command} # 1-Click cài đặt môi trường lần đầu (Windows / macOS)
├── Run-Test-App.{bat,command}  # 1-Click khởi động Local Test Portal (Windows / macOS)
├── Update-Tests.{bat,command}  # 1-Click đồng bộ mã nguồn mới nhất (Windows / macOS)
└── HUONG-DAN-SU-DUNG.md        # Hướng dẫn sử dụng nhanh cho QA / Non-tech
```

---

## 🏗️ Kiến trúc Framework & Quy tắc cốt lõi (Best Practices)

### 1. Phân tách rõ ràng (Separation of Concerns)
* **Page Object classes** (`src/pages/`): Chỉ khai báo Locator và các hành vi tương tác trên UI. **Không đặt `expect()` nghiệp vụ hay `test.step()` tại đây**.
* **Test specs** (`src/tests/`): Chứa luồng kiểm thử, `test.step()` và các assertions (`expect`).

### 2. Quy tắc vàng khi phát triển Code

| ✅ Nên làm | ❌ Tránh làm |
| :--- | :--- |
| Luôn import `{ test, expect }` từ `base.fixture.ts` thay vì `@playwright/test` để dùng sẵn Page Objects. | Không khởi tạo thủ công `new LoginPage(page)` trong spec nếu đã có fixture hỗ trợ. |
| Sử dụng Web-First Assertions (`await expect(locator).toBeVisible()`) trước khi đếm hoặc tương tác. | Không dùng hard-timeout như `page.waitForTimeout(5000)`. |
| Sử dụng Semantic Locator (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`). | Không dùng XPath tuyệt đối hoặc CSS selector theo hash động / `nth-child`. |
| Sinh dữ liệu định danh động bằng [photo-ac/src/utils/test-data.ts](photo-ac/src/utils/test-data.ts) hoặc [illust-ac/src/utils/test-data.ts](illust-ac/src/utils/test-data.ts). | Không hardcode dữ liệu định danh trùng lặp gây xung đột khi chạy song song. |

### 3. Quản lý Đăng nhập theo Vai trò (Role-based Session Sharing)
* **Guest:** Chạy hoàn toàn ẩn danh với `storageState: { cookies: [], origins: [] }` (không cần đăng nhập).
* **Free User / Premium User / Creator:** Áp dụng cơ chế Setup Project chạy đăng nhập 1 lần theo từng trình duyệt (`{free-user,premium-user,creator}{,-firefox}.setup.ts`), lưu session vào `<site>/.auth/*.json` và tự động tái sử dụng cho các spec cùng vai trò.

---

## 🧹 Dọn dẹp kết quả chạy cũ (Clean Workspace)

Để xóa toàn bộ `allure-results`, `allure-report`, `playwright-report`, `test-results` và session `.auth` ở cả thư mục gốc lẫn 2 workspace:
```bash
npm run clean
```
