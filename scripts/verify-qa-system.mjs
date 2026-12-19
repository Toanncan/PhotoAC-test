#!/usr/bin/env node
/**
 * Persistent QA Skills, Rules & Spec Linter Self-Verification Suite
 *
 * Usage:
 *   node scripts/verify-qa-system.mjs
 *   npm run qa:verify
 *
 * Verifies:
 *   Suite 1: Official strict spec lint across repo specs + Golden Sample
 *   Suite 2: .agent/ Core Hygiene (0 project leaks), broken relative links, frontmatter & absolute-path check
 *   Suite 3: dom-probe-protocol.md JS snippet syntax compile & required contract symbols
 *   Suite 4: 13 linter regression scenarios covering Screen T1, Tier 2, Shared Spec, Feature Slice,
 *            Flow Spec, Lifecycle State Machine, Anti-Lock-in, Clean Business Layer & Privacy
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const LINTER_PATH = path.join(ROOT, 'scripts', 'lint-specs.mjs');

const results = [];

function record(name, pass, detail = '') {
  results.push({ name, pass, detail });
  const badge = pass ? 'PASS' : 'FAIL';
  console.log(`[${badge}] ${name}${detail ? ` — ${detail}` : ''}`);
}

function runLint(args) {
  const res = spawnSync(process.execPath, [LINTER_PATH, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return {
    code: res.status ?? 1,
    out: `${res.stdout || ''}${res.stderr || ''}`,
  };
}

function walkMarkdown(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      out.push(full);
    }
  }
  return out;
}

function writeUtf8(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

// ============================================================================
// Suite 1: Official Strict Linter (Repo Specs + Golden Sample)
// ============================================================================
function runSuite1() {
  const repoLint = runLint(['--strict', '--with-tc-if-present']);
  record(
    'Suite 1.1: Official Repo Spec Lint (--strict --with-tc-if-present)',
    repoLint.code === 0,
    repoLint.code === 0 ? '0 error(s), 0 warning(s)' : repoLint.out.trim(),
  );

  const goldenLint = runLint(['.agent/skills/url-to-spec/GOLDEN-SAMPLE-SPEC-v1.0.md', '--strict']);
  record(
    'Suite 1.2: Golden Sample Spec v1.0 (--strict)',
    goldenLint.code === 0,
    goldenLint.code === 0 ? '0 error(s), 0 warning(s)' : goldenLint.out.trim(),
  );
}

// ============================================================================
// Suite 2: .agent/ Core Hygiene, Broken Relative Links, Frontmatter & Paths
// ============================================================================
function runSuite2() {
  const coreFiles = [
    path.join(ROOT, '.agent', 'rules', 'automation_rules.md'),
    path.join(ROOT, '.agent', 'rules', 'playwright_coding_standards.md'),
    path.join(ROOT, '.agent', 'rules', 'chrome_extension_standards.md'),
    path.join(ROOT, '.agent', 'rules', 'features', '_TEMPLATE.md'),
    ...walkMarkdown(path.join(ROOT, '.agent', 'skills')),
    ...walkMarkdown(path.join(ROOT, '.agent', 'templates')),
  ].filter((p) => fs.existsSync(p));

  const coreLeakRe = /Photo-AC|Illust-AC|ac-illust|photo-ac|ACworks|acworks|Design AC|Data AC|mail\.tm|enableAdBlocker|test-toan|freebie-ac|upload_lst|delReqModal|formCreateThemeModal|申請|関連イラスト|ライセンス|無料編集|投稿イラスト|削除|イラスト|§D\b|§F\b|Phụ lục D|Phụ lục F|v2\.[0-9]|OP-\d/g;
  const leakHits = [];
  for (const file of coreFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(coreLeakRe);
      if (m) leakHits.push(`${rel}:${idx + 1} (${[...new Set(m)].join(', ')})`);
    });
  }
  record(
    'Suite 2.1: .agent/ Core Layer Leak Scan',
    leakHits.length === 0,
    leakHits.length === 0 ? `${coreFiles.length} core files clean` : leakHits.slice(0, 5).join('; '),
  );

  // Relative markdown link & personal absolute path scan across all .agent/ markdown files
  const allAgentMd = walkMarkdown(path.join(ROOT, '.agent'));
  const brokenLinks = [];
  const absPathHits = [];
  for (const file of allAgentMd) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    let inCodeBlock = false;
    lines.forEach((line, idx) => {
      if (/^\s*```/.test(line)) {
        inCodeBlock = !inCodeBlock;
        return;
      }
      if (!inCodeBlock) {
        for (const m of line.matchAll(/\[[^\]]*\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
          const href = m[1].trim();
          if (/^(?:https?:|mailto:|file:|#|\{\{|<)/.test(href) || /\{\{|[<>]/.test(href)) continue;
          const resolved = path.resolve(path.dirname(file), href);
          if (!fs.existsSync(resolved)) {
            brokenLinks.push(`${rel}:${idx + 1} -> ${href}`);
          }
        }
      }
      // Check personal absolute paths (excluding illustrative prohibition examples in .agent/README.md)
      if (rel !== '.agent/README.md') {
        if (/(?:(?:^|[\s"'`(])[A-Za-z]:\\|\/(?:Users|home)\/[A-Za-z0-9_.-]+\/)/.test(line)) {
          absPathHits.push(`${rel}:${idx + 1}`);
        }
      }
    });
  }
  record(
    'Suite 2.2: .agent/ Relative Links & No Personal Absolute Paths',
    brokenLinks.length === 0 && absPathHits.length === 0,
    brokenLinks.length === 0 && absPathHits.length === 0
      ? `${allAgentMd.length} markdown files verified`
      : [...brokenLinks, ...absPathHits].slice(0, 5).join('; '),
  );

  // YAML frontmatter check for skills & rules
  const fmErrors = [];
  const skillsDir = path.join(ROOT, '.agent', 'skills');
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) {
      fmErrors.push(`Missing SKILL.md in .agent/skills/${entry.name}`);
      continue;
    }
    const content = fs.readFileSync(skillMd, 'utf8');
    const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      fmErrors.push(`${entry.name}/SKILL.md missing YAML frontmatter`);
      continue;
    }
    const nameMatch = fm[1].match(/^name:\s*(.+)$/m);
    const descMatch = fm[1].match(/^description:\s*(.+)$/m);
    if (!nameMatch || nameMatch[1].trim() !== entry.name) {
      fmErrors.push(`${entry.name}/SKILL.md frontmatter name mismatch`);
    }
    if (!descMatch || !descMatch[1].trim()) {
      fmErrors.push(`${entry.name}/SKILL.md frontmatter missing description`);
    }
  }

  const ruleExpectations = [
    ['.agent/rules/automation_rules.md', /^trigger:\s*always_on\b/m],
    ['.agent/rules/project_profile.md', /^trigger:\s*model_decision\b/m],
    ['.agent/rules/playwright_coding_standards.md', /^trigger:\s*glob\b/m],
    ['.agent/rules/chrome_extension_standards.md', /^trigger:\s*glob\b/m],
  ];
  for (const [relPath, expectedRe] of ruleExpectations) {
    const full = path.join(ROOT, relPath);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    if (!expectedRe.test(content)) {
      fmErrors.push(`${relPath} missing expected trigger (${expectedRe})`);
    }
  }
  const noTriggerFiles = [
    path.join(ROOT, '.agent', 'rules', 'utilities_guide.md'),
    ...walkMarkdown(path.join(ROOT, '.agent', 'rules', 'features')),
  ].filter((p) => fs.existsSync(p));
  for (const full of noTriggerFiles) {
    const content = fs.readFileSync(full, 'utf8');
    if (/^---\r?\n[\s\S]*?^trigger:/m.test(content)) {
      fmErrors.push(`${path.relative(ROOT, full)} must not declare frontmatter trigger:`);
    }
  }
  record(
    'Suite 2.3: .agent/ Frontmatter & Trigger Governance',
    fmErrors.length === 0,
    fmErrors.length === 0 ? 'All skills & rules frontmatter valid' : fmErrors.join('; '),
  );
}

// ============================================================================
// Suite 3: DOM Probe Protocol JS Syntax & Contract Check
// ============================================================================
function runSuite3() {
  const domProtoPath = path.join(ROOT, '.agent', 'skills', 'url-to-spec', 'references', 'dom-probe-protocol.md');
  const content = fs.readFileSync(domProtoPath, 'utf8');
  const jsMatch = content.match(/```javascript\r?\n([\s\S]*?)```/);
  if (!jsMatch) {
    record('Suite 3: DOM Probe JS Compile & Contract', false, 'Missing ```javascript code block');
    return;
  }
  const code = jsMatch[1].trim();
  let compiled = false;
  let compileErr = '';
  try {
    const fn = new Function(`return (${code})`)();
    compiled = typeof fn === 'function';
  } catch (err) {
    compileErr = err.message;
  }
  const requiredTokens = [
    "MODAL_SELECTOR = 'dialog,",
    'radioCheckboxGroups',
    'staticNotices',
    'repeatingCardHints',
    'modalReadOnlyFields',
    'duplicateIds',
    'brokenImages',
    'deadLinks',
    'requiredMarkMismatches',
  ];
  const missingTokens = requiredTokens.filter((t) => !code.includes(t));
  record(
    'Suite 3: DOM Probe JS Compile & Contract',
    compiled && missingTokens.length === 0,
    compiled && missingTokens.length === 0
      ? 'JS snippet compiles & contains all required probe outputs'
      : `compileErr=${compileErr || 'none'}, missing=${missingTokens.join(', ')}`,
  );
}

// ============================================================================
// Suite 4: Linter Regression Matrix (13 Scenarios in Temp Dir)
// ============================================================================
function buildScreenSpec({
  docId,
  title = 'Màn thử nghiệm',
  specVer = '1.0',
  specType = 'As-Is (URL Survey)',
  tier = 'Tier 1 (Core)',
  status = 'Draft',
  domLink = '-',
  changelogRows,
  sec1ExtraRows = '',
  sec14 = '',
  fld41Rows = `| FLD-01 | \`Tìm kiếm\` | Text Input | N | Trống | Nhập từ khóa và bấm tìm |\n| FLD-02 | \`Lưu\` | Submit Button | - | Sẵn sàng | Lưu bản ghi |`,
  fld42Rows = `| FLD-03 | Thẻ bản ghi | Mã số, Tên | N | Mặc định mới nhất |`,
  msgRows = `| MSG-01 | Lỗi nhập | \`Vui lòng nhập hợp lệ.\` | Inline (Client) | Dưới ô nhập |\n| MSG-02 | Lưu xong | \`Đã lưu thành công.\` | Success (Server) | Đầu trang |`,
  acRows = `| AC-01 | **Given** User đã đăng nhập ➔ **When** nhập hợp lệ và bấm \`Lưu\` ➔ **Then** hiện \`MSG-02\` | Happy Path | High | \`ST-01\`, \`FLD-01\`, \`FLD-02\`, \`MSG-02\` |`,
  issueRows = `| - | - | Không có (đã rà soát) | - | - | - |`,
}) {
  const cl = changelogRows || `| ${specVer} | 2026-12-19 | QA01 | [content] Khởi tạo | ${status} |`;
  return `# Đặc tả chức năng: ${title}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | ${docId} |
| Template version | v1.0 |
| Spec version | ${specVer} |
| Loại Spec | ${specType} |
| Screen Tier | ${tier} |
| Trạng thái | ${status} |
| Site / Môi trường / Viewport | DemoApp (\`vi-VN\`) — Staging (\`staging.example.com\`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | QA01, 2026-12-19 — Fixture tự động |
| DOM Companion | ${domLink} |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
${cl}

## 1. Tổng quan & Phân quyền (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | \`https://staging.example.com/demo\` |
| URL Route | \`/demo\` |
| Tiêu đề / Header | Tab: \`Demo\`; Tiêu đề: \`Demo\` |
| Role khảo sát | \`User\` |
| Mục đích & Đường vào | Quản lý bản ghi thử nghiệm |
| Lưu ý nghiệp vụ | Chỉ phục vụ kiểm định |
| Ngoài phạm vi | Header/Footer chung |
${sec1ExtraRows}
${sec14}
## 2. Điều kiện dữ liệu kiểm thử (Preconditions)
| Mục | Giá trị |
|---|---|
| Tài khoản / Role cần có | \`User\` đã đăng nhập trên Staging |
| Dữ liệu cần chuẩn bị | Có sẵn 1 bản ghi mẫu |
| Lưu ý an toàn dữ liệu | Khôi phục dữ liệu sau test |

## 3. Luồng sử dụng & Trạng thái màn hình
**Luồng chính (Happy Path):**
1. Mở trang và nhập thông tin.
2. Bấm \`Lưu\` để hoàn tất.

| ID | Trạng thái màn hình / Modal | Điều kiện xuất hiện & Hiển thị chính |
|---|---|---|
| ST-01 | Đã tải | Hiển thị form nhập liệu |
| ST-02 | Đã lưu | Hiển thị \`MSG-02\` |

- **Reload (F5) / Back-Forward:** F5 giữ dữ liệu đã lưu.

## 4. Thành phần giao diện & Quy tắc nhập liệu
### 4.1 Thành phần tương tác
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
${fld41Rows}

### 4.2 Dữ liệu hiển thị chỉ đọc
| ID | Vùng / Cột hiển thị | Kiểu / Format | Sort | Ghi chú hiển thị |
|---|---|---|---|---|
${fld42Rows}

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| BR-01 | Dữ liệu phải hợp lệ trước khi lưu | \`FLD-01\`, \`FLD-02\` |

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
${msgRows}

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (\`Given → When → Then\`) | Loại | Priority | Ref |
|---|---|---|---|---|
${acRows}

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Ký hiệu: \`OBS-Anomaly\` = nghi bug UI · \`OBS-Legacy\` = hành vi cũ ổn định · \`AS\` = chưa kiểm chứng thực tế · \`[DOM-only]\` = mới đọc từ mã trang, chưa chạy thực tế.)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
${issueRows}
`;
}

function buildDomCompanion({
  docId,
  specFile,
  specRelPath,
  hookRows = `| FLD-01 | \`page.getByLabel('Tìm kiếm')\` | \`#search\` | - | URL update |\n| FLD-02 | \`page.getByRole('button', { name: 'Lưu' })\` | \`button[type="submit"]\` | - | \`POST /api/save\` |\n| FLD-03 | \`card.locator('.item-name')\` | \`.item-name\` | Read-Only | Text visible |\n| ST-01 | \`page.getByRole('heading', { level: 1 })\` | \`h1\` | - | Visible |\n| ST-02 | \`page.locator('.toast-success')\` | \`.toast-success\` | - | Visible |\n| MSG-01 | \`page.locator('.field-error')\` | \`.field-error\` | - | Visible |\n| MSG-02 | \`page.locator('.toast-success')\` | \`.toast-success\` | - | Visible |`,
  includeSec3 = true,
  sec3Rows = `| \`FLD-02\` | Hiện \`MSG-02\` (\`ST-02\`) | \`POST /api/save\` (\`200 OK\`) | Có | Lưu bản ghi — **\`Reversible\`** |`,
  devNotes = `-`,
}) {
  const sec3Block = includeSec3
    ? `\n## 3. API / Network & Mutation Repeatability\n| Trigger (Ref) | Phản hồi UI | Network (Method / Endpoint / Status) | Giữ sau reload? | Tác động dữ liệu & Repeatability |\n|---|---|---|---|---|\n${sec3Rows}\n`
    : '';
  return `# Technical & DOM Companion: Màn thử nghiệm

| Mục | Giá trị |
|---|---|
| Spec tham chiếu | \`${docId}\` ([${specFile}](${specRelPath})) |
| URL Route | \`/demo\` |
| Cập nhật lần cuối | 2026-12-19 (QA01) |
| Vai trò tài liệu | Tài liệu kỹ thuật cho Automation QA |

## 1. Container & Scope Hooks
| ID | Vai trò vùng / Container | Locator ưu tiên | Stable CSS Fallback | Kiểm chứng Count / Ghi chú Scope |
|---|---|---|---|---|
| SCOPE-01 | \`LIST-ITEM\` — Thẻ bản ghi | \`page.locator('.item-card')\` | \`.item-card\` | \`count >= 1\` |

## 2. DOM Hooks & Assertion Targets (Automation-Ready)
| Ref (FLD/ST/MSG/SCOPE) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
${hookRows}
${sec3Block}
## 4. Automation Testability, DOM Hygiene & Dev Bug Notes
| Hạng mục | Nội dung kỹ thuật |
|---|---|
| Automation Setup & Blockers | \`mode: 'serial'\` |
| Cross-Browser & Widget Notes | - |
| Console / Network bất thường | Không có |
| Dev Root-Cause (Ánh xạ \`OBS-xx\`) | ${devNotes} |
| DOM Hygiene & Technical Anomalies | - |
| Nguồn đối chiếu White-box | Không có |
`;
}

function buildTestcases({
  specFile,
  specRelPath,
  docId,
  specVer = '1.0',
  status = 'Draft',
  includeWarning = true,
  highCount = 1,
  medCount = 0,
  lowCount = 0,
  autoYes = 1,
  autoManual = 0,
  autoBlocked = 0,
  clLines = '- Không có',
  tcRows,
}) {
  const resolvedSpecRel = specRelPath || `../specs/${specFile}`;
  const warnBlock = includeWarning
    ? `\n> [!WARNING]\n> Bộ Test Case được sinh từ Spec chưa chốt \`Approved-Baseline\`.\n`
    : '';
  const total = highCount + medCount + lowCount;
  const rows = tcRows || `| TC-DEMO-USER-001 | [User] Kiểm tra lưu thành công | DemoApp | 1. Đăng nhập User trên Staging | Từ khóa: \`alpha\` | 1. Nhập \`alpha\` và bấm \`Lưu\` | 1. Hiện \`Đã lưu thành công.\` | High | Spec Ref: AC-01, BR-01, FLD-01, FLD-02, MSG-01, MSG-02, ST-01, ST-02<br>Auto: Yes |`;
  return `# Bộ Test Case: Màn thử nghiệm

## 1. Thông tin tổng quan & Độ phủ (Test Coverage Summary)
- **Tài liệu Spec tham chiếu:** \`[${specFile}](${resolvedSpecRel})\`
- **Spec Source:** \`${docId}@${specVer} (${status})\`
- **System / Site:** \`DemoApp\`
- **URL chức năng:** \`https://staging.example.com/demo\`
- **User Role áp dụng:** \`User\`
${warnBlock}
- **Thống kê số lượng Test Case:**
  | Priority | Số lượng | Phạm vi chính |
  |---|---|---|
  | **High** | ${highCount} | Happy Path |
  | **Medium** | ${medCount} | Edge |
  | **Low** | ${lowCount} | UI |
  | **Tổng cộng (Active)** | **${total}** | *(Sẵn sàng Automation: ${autoYes} \`Auto: Yes\` \\| \`Manual-Only\`: ${autoManual} \\| \`Blocked\`: ${autoBlocked} \\| \`Deprecated\`: 0)* |

## 2. Ma trận truy vết Spec (Spec Coverage Matrix)
| Mã nguồn (AC / BR / FLD / MSG / State) | Ref liên quan | Mô tả ngắn gọn | Mã Test Case phủ (Test Case ID) |
|---|---|---|---|
| AC-01 | FLD-01, FLD-02, BR-01 | Lưu thành công | \`TC-DEMO-USER-001\` |

## 3. Danh sách điểm cần làm rõ (Clarification / Known-Issue List)
${clLines}

---

## 4. Danh sách Test Cases

| Test Case ID | Title | System | Precondition | Test data | Step | Expected | Priority | Note |
|---|---|---|---|---|---|---|---|---|
${rows}
`;
}

function runSuite4() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-verify-'));
  try {
    const specsDir = path.join(tmp, 'docs', 'specs');
    const domDir = path.join(specsDir, '_dom');
    const sharedDir = path.join(specsDir, '_shared');
    const tcDir = path.join(tmp, 'docs', 'testcases');

    // T01: Screen Spec Tier 1 + _dom/ + --with-tc (Positive)
    const t01Spec = path.join(specsDir, 'app-demo-t01-spec.md');
    writeUtf8(t01Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T01',
      domLink: '[app-demo-t01-dom.md](./_dom/app-demo-t01-dom.md)',
    }));
    writeUtf8(path.join(domDir, 'app-demo-t01-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-T01',
      specFile: 'app-demo-t01-spec.md',
      specRelPath: '../app-demo-t01-spec.md',
    }));
    writeUtf8(path.join(tcDir, 'app-demo-t01-testcases.md'), buildTestcases({
      specFile: 'app-demo-t01-spec.md',
      docId: 'SPEC-APP-DEMO-T01',
    }));
    const r01 = runLint([t01Spec, '--with-tc', '--strict']);
    record('Suite 4.T01: Screen Spec Tier 1 + DOM + TC (Positive)', r01.code === 0, r01.code === 0 ? 'EXIT 0' : r01.out.trim());

    // T02: Advanced Widgets DOM_COVERAGE Negative
    const t02Spec = path.join(specsDir, 'app-demo-t02-spec.md');
    writeUtf8(t02Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T02',
      domLink: '[app-demo-t02-dom.md](./_dom/app-demo-t02-dom.md)',
      fld41Rows: [
        '| FLD-01 | `Ngày` | Datepicker | N | Trống | Chọn ngày |',
        '| FLD-02 | `Gợi ý` | Autocomplete | N | Trống | Gõ để gợi ý |',
        '| FLD-03 | `Mức giá` | Slider | N | `0` | Kéo mức giá |',
      ].join('\n'),
      fld42Rows: '| FLD-04 | Thẻ bản ghi | Tên | N | Mặc định |',
      acRows: '| AC-01 | **Given** User ➔ **When** chọn lọc ➔ **Then** hiện kết quả | Happy Path | High | `ST-01`, `FLD-01`, `FLD-02`, `FLD-03` |',
    }));
    writeUtf8(path.join(domDir, 'app-demo-t02-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-T02',
      specFile: 'app-demo-t02-spec.md',
      specRelPath: '../app-demo-t02-spec.md',
      hookRows: '| FLD-04 | `card.locator(".name")` | `.name` | Read-Only | Visible |\n| ST-01 | `page.locator("h1")` | `h1` | - | Visible |\n| ST-02 | `page.locator(".ok")` | `.ok` | - | Visible |\n| MSG-01 | `page.locator(".err")` | `.err` | - | Visible |',
    }));
    const r02 = runLint([t02Spec, '--strict']);
    const t02Pass = r02.code !== 0 && r02.out.includes('DOM_COVERAGE') && r02.out.includes('FLD-01') && r02.out.includes('FLD-02') && r02.out.includes('FLD-03');
    record('Suite 4.T02: Advanced Widgets DOM_COVERAGE (Negative)', t02Pass, t02Pass ? 'Caught FLD-01, FLD-02, FLD-03' : r02.out.trim());

    // T03: Anti-Lock-in & TC Guards (AC_ANOMALY_LOCKIN, TC_AUTO_BLOCK, TC_DOM_ONLY_BLOCK, TC_DEPLETING_AUTO)
    const t03Spec = path.join(specsDir, 'app-demo-t03-spec.md');
    writeUtf8(t03Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T03',
      domLink: '[app-demo-t03-dom.md](./_dom/app-demo-t03-dom.md)',
      fld41Rows: `| FLD-01 | \`Tìm kiếm\` | Text Input | N | Trống | Tìm kiếm \`[OBS-01]\` |\n| FLD-02 | \`Xóa vĩnh viễn\` | Submit Button | - | Sẵn sàng | Xóa vĩnh viễn |`,
      msgRows: `| MSG-01 | \`[DOM-only]\` Lỗi ẩn (\`AS-01\`) | \`Lỗi hệ thống.\` | Inline (Server) | Đầu trang |\n| MSG-02 | Xóa xong | \`Đã xóa.\` | Success (Server) | Đầu trang |`,
      acRows: `| AC-01 | **Given** User ➔ **When** tìm \`[OBS-01]\` ➔ **Then** hiện \`MSG-02\` | Happy Path | High | \`FLD-01\`, \`OBS-01\` |`,
      issueRows: [
        '| OBS-01 | OBS-Anomaly | **Thực tế:** Cắt chuỗi — **Kỳ vọng:** Giữ đủ chuỗi. | `FLD-01` | Medium | Open |',
        '| AS-01 | AS | Chưa kích hoạt được lỗi ẩn phía server. | `MSG-01` | - | Open |',
      ].join('\n'),
    }));
    writeUtf8(path.join(domDir, 'app-demo-t03-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-T03',
      specFile: 'app-demo-t03-spec.md',
      specRelPath: '../app-demo-t03-spec.md',
      sec3Rows: '| `FLD-02` | Hiện `MSG-02` (`ST-02`) | `DELETE /api/item` (`200 OK`) | Có | Xóa vĩnh viễn — **`Irreversible-Depleting`** |',
      devNotes: '- `OBS-01`: Lỗi encode',
    }));
    writeUtf8(path.join(tcDir, 'app-demo-t03-testcases.md'), buildTestcases({
      specFile: 'app-demo-t03-spec.md',
      docId: 'SPEC-APP-DEMO-T03',
      highCount: 3,
      autoYes: 3,
      clLines: '- **[CL-01]** `[OBS-01]` Lỗi tìm kiếm\n- **[CL-02]** `[AS-01]` Lỗi ẩn',
      tcRows: [
        '| TC-DEMO-USER-001 | [User] Test OBS-01 bị đặt Auto: Yes | DemoApp | 1. Login | - | 1. Tìm | 1. Khớp | High | Spec Ref: AC-01, BR-01, FLD-01, OBS-01, [CL-01]<br>Auto: Yes |',
        '| TC-DEMO-USER-002 | [User] Test DOM-only bị đặt Auto: Yes | DemoApp | 1. Login | - | 1. Gửi | 1. Hiện lỗi | High | Spec Ref: MSG-01, [CL-02]<br>Auto: Yes |',
        '| TC-DEMO-USER-003 | [User] Test Depleting bị đặt Auto: Yes | DemoApp | 1. Login | - | 1. Bấm Xóa | 1. Đã xóa | High | Spec Ref: FLD-02, ST-02, MSG-02<br>Auto: Yes |',
      ].join('\n'),
    }));
    const r03 = runLint([t03Spec, '--with-tc', '--strict']);
    const t03Pass = ['AC_ANOMALY_LOCKIN', 'TC_AUTO_BLOCK', 'TC_DOM_ONLY_BLOCK', 'TC_DEPLETING_AUTO'].every((code) => r03.out.includes(code));
    record('Suite 4.T03: Anti-Lock-in & TC Guards (Negative)', t03Pass, t03Pass ? 'Caught all 4 guard codes' : r03.out.trim());

    // T04: Tier 2 (Phụ trợ) without DOM Companion + --with-tc-if-present vs --with-tc
    const t04Spec = path.join(specsDir, 'app-demo-t04-spec.md');
    writeUtf8(t04Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T04',
      tier: 'Tier 2 (Phụ trợ)',
      domLink: '-',
    }));
    const r04IfPresent = runLint([t04Spec, '--strict', '--with-tc-if-present']);
    const r04RequireTc = runLint([t04Spec, '--strict', '--with-tc']);
    const t04Pass = r04IfPresent.code === 0 && r04RequireTc.code !== 0 && r04RequireTc.out.includes('TC_MISSING');
    record('Suite 4.T04: Tier 2 (Phụ trợ) & --with-tc-if-present vs --with-tc', t04Pass, t04Pass ? 'if-present EXIT 0 & --with-tc warns TC_MISSING' : `${r04IfPresent.out}\n${r04RequireTc.out}`);

    // T05: No Duplicate Sec 3 Warning (Missing ## 3. vs Empty ## 3.)
    const t05aSpec = path.join(specsDir, 'app-demo-t05a-spec.md');
    writeUtf8(t05aSpec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T05A',
      domLink: '[app-demo-t05a-dom.md](./_dom/app-demo-t05a-dom.md)',
    }));
    writeUtf8(path.join(domDir, 'app-demo-t05a-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-T05A',
      specFile: 'app-demo-t05a-spec.md',
      specRelPath: '../app-demo-t05a-spec.md',
      includeSec3: false,
    }));
    const r05a = runLint([t05aSpec, '--strict']);

    const t05bSpec = path.join(specsDir, 'app-demo-t05b-spec.md');
    writeUtf8(t05bSpec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T05B',
      domLink: '[app-demo-t05b-dom.md](./_dom/app-demo-t05b-dom.md)',
    }));
    writeUtf8(path.join(domDir, 'app-demo-t05b-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-T05B',
      specFile: 'app-demo-t05b-spec.md',
      specRelPath: '../app-demo-t05b-spec.md',
      includeSec3: true,
      sec3Rows: '| - | Không có (đã rà soát) | - | - | - |',
    }));
    const r05b = runLint([t05bSpec, '--strict']);
    const t05Pass =
      r05a.out.includes('DOM_SECTION_MISSING') &&
      !r05a.out.includes('DOM_COMPANION_API_MISSING') &&
      r05b.out.includes('DOM_COMPANION_API_MISSING') &&
      !r05b.out.includes('DOM_SECTION_MISSING');
    record('Suite 4.T05: No Duplicate Sec 3 DOM Companion Warning', t05Pass, t05Pass ? 'Missing vs Empty cleanly separated' : `${r05a.out}\n${r05b.out}`);

    // T06: Shared Spec (_shared/) Positive + Broken DOM/TC Backlink Negatives
    const t06Spec = path.join(sharedDir, 'app-shared-header-spec.md');
    const t06Dom = path.join(domDir, 'app-shared-header-dom.md');
    const t06Tc = path.join(tcDir, 'app-shared-header-testcases.md');
    writeUtf8(t06Spec, buildScreenSpec({
      docId: 'SPEC-APP-SHARED-HEADER',
      domLink: '[app-shared-header-dom.md](../_dom/app-shared-header-dom.md)',
    }));
    writeUtf8(t06Dom, buildDomCompanion({
      docId: 'SPEC-APP-SHARED-HEADER',
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../_shared/app-shared-header-spec.md',
    }));
    writeUtf8(t06Tc, buildTestcases({
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../specs/_shared/app-shared-header-spec.md',
      docId: 'SPEC-APP-SHARED-HEADER',
    }));
    const r06Pos = runLint([t06Spec, '--with-tc', '--strict']);

    // Mutate TC spec ref to broken ../specs/app-shared-header-spec.md
    writeUtf8(t06Tc, buildTestcases({
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../specs/app-shared-header-spec.md',
      docId: 'SPEC-APP-SHARED-HEADER',
    }));
    const r06TcBroken = runLint([t06Spec, '--with-tc', '--strict']);

    // Restore valid TC & mutate DOM backlink to broken ../app-shared-header-spec.md
    writeUtf8(t06Tc, buildTestcases({
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../specs/_shared/app-shared-header-spec.md',
      docId: 'SPEC-APP-SHARED-HEADER',
    }));
    writeUtf8(t06Dom, buildDomCompanion({
      docId: 'SPEC-APP-SHARED-HEADER',
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../app-shared-header-spec.md',
    }));
    const r06Neg = runLint([t06Spec, '--strict']);
    const t06Pass =
      r06Pos.code === 0 &&
      r06TcBroken.code !== 0 &&
      r06TcBroken.out.includes('TC_SPEC_LINK_BROKEN') &&
      r06Neg.code !== 0 &&
      r06Neg.out.includes('DOM_SPEC_LINK_BROKEN');
    record('Suite 4.T06: Shared Spec (_shared/) + DOM & TC Backlink Validation', t06Pass, t06Pass ? 'Positive PASS & broken DOM/TC links caught' : `${r06Pos.out}\n${r06TcBroken.out}\n${r06Neg.out}`);

    // Restore valid shared DOM so subsequent directory-wide index scans stay clean
    writeUtf8(t06Dom, buildDomCompanion({
      docId: 'SPEC-APP-SHARED-HEADER',
      specFile: 'app-shared-header-spec.md',
      specRelPath: '../_shared/app-shared-header-spec.md',
    }));

    // T07: Feature Slice (Hub §1.4 + Slice Spec + DOM) Positive
    const t07Hub = path.join(specsDir, 'app-demo-hub-spec.md');
    const t07Slice = path.join(specsDir, 'app-demo-hub--filter-spec.md');
    writeUtf8(t07Hub, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-HUB',
      domLink: '[app-demo-hub-dom.md](./_dom/app-demo-hub-dom.md)',
      sec14: `\n### 1.4 Feature Slices (Sub-Specs)\n| Doc ID | Phạm vi cụm / Modal | Số FLD | File Spec | DOM Companion |\n|---|---|---|---|---|\n| \`SPEC-APP-DEMO-HUB-FILTER\` | Bộ lọc nâng cao | 2 | [app-demo-hub--filter-spec.md](./app-demo-hub--filter-spec.md) | [app-demo-hub--filter-dom.md](./_dom/app-demo-hub--filter-dom.md) |\n`,
    }));
    writeUtf8(path.join(domDir, 'app-demo-hub-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-HUB',
      specFile: 'app-demo-hub-spec.md',
      specRelPath: '../app-demo-hub-spec.md',
    }));
    writeUtf8(t07Slice, `# Đặc tả phân mảnh chức năng (Feature Slice): Bộ lọc nâng cao

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-APP-DEMO-HUB-FILTER |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | Feature Slice (Sub-Screen) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | DemoApp (\`vi-VN\`) — Staging (\`staging.example.com\`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | QA01, 2026-12-19 — Hub: \`SPEC-APP-DEMO-HUB\` ([app-demo-hub-spec.md](./app-demo-hub-spec.md)) |
| DOM Companion | [app-demo-hub--filter-dom.md](./_dom/app-demo-hub--filter-dom.md) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-19 | QA01 | [content] Khởi tạo Feature Slice | Draft |

## 1. Phạm vi phân mảnh (Slice Scope)
| Mục | Giá trị |
|---|---|
| Hub Spec cha | \`SPEC-APP-DEMO-HUB\` ([app-demo-hub-spec.md](./app-demo-hub-spec.md)) |
| URL Route kế thừa | \`/demo\` |
| Trigger mở / Điều kiện hiển thị | Bấm nút mở bộ lọc |
| Role áp dụng | Kế thừa từ \`SPEC-APP-DEMO-HUB\` |
| Ngoài phạm vi | Toàn bộ vùng ngoài cụm này (xem \`SPEC-APP-DEMO-HUB\`) |

## 2. Điều kiện dữ liệu riêng của cụm
| Mục | Giá trị |
|---|---|
| Dữ liệu cần chuẩn bị | Có danh mục lọc |
| Lưu ý an toàn dữ liệu | Chỉ đọc |

## 3. Luồng & Trạng thái cụm (Slice Flow & States)
**Luồng chính (Happy Path):**
1. Mở cụm lọc và chọn điều kiện.

| ID | Trạng thái | Điều kiện xuất hiện & Hiển thị chính |
|---|---|---|
| ST-01 | Đang mở | Hiển thị bộ lọc |

## 4. Thành phần giao diện & Quy tắc nhập liệu
### 4.1 Thành phần tương tác
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-01 | \`Danh mục\` | Select (2) | N | \`Tất cả\` (\`Mới\`) | Lọc ngay |
| FLD-02 | \`Áp dụng\` | Submit Button | - | Sẵn sàng | Áp dụng lọc |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| - | Không có (đã rà soát) | - |

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
| - | - | Không có (đã rà soát) | - | - |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (\`Given → When → Then\`) | Loại | Priority | Ref |
|---|---|---|---|---|
| AC-01 | **Given** đang mở lọc ➔ **When** chọn \`Mới\` và bấm \`Áp dụng\` ➔ **Then** lọc đúng danh sách | Happy Path | High | \`FLD-01\`, \`FLD-02\` |

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Ký hiệu: \`OBS-Anomaly\` = nghi bug UI · \`OBS-Legacy\` = hành vi cũ ổn định · \`AS\` = chưa kiểm chứng thực tế · \`[DOM-only]\` = mới đọc từ mã trang, chưa chạy thực tế.)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| - | - | Không có (đã rà soát) | - | - | - |
`);
    writeUtf8(path.join(domDir, 'app-demo-hub--filter-dom.md'), buildDomCompanion({
      docId: 'SPEC-APP-DEMO-HUB-FILTER',
      specFile: 'app-demo-hub--filter-spec.md',
      specRelPath: '../app-demo-hub--filter-spec.md',
      hookRows: '| FLD-01 | `page.getByLabel("Danh mục")` | `#cat` | - | Change |\n| FLD-02 | `page.getByRole("button", { name: "Áp dụng" })` | `#apply` | - | Reload |\n| ST-01 | `page.locator("#filter-drawer")` | `#filter-drawer` | - | Visible |',
      sec3Rows: '| `FLD-02` | Lọc danh sách | `GET /demo?cat=new` (`200 OK`) | Có | Chỉ đọc — **`Read-Only`** |',
    }));
    const r07Hub = runLint([t07Hub, '--strict']);
    const r07Slice = runLint([t07Slice, '--strict']);
    record('Suite 4.T07: Feature Slice (Hub §1.4 + Slice + DOM Positive)', r07Hub.code === 0 && r07Slice.code === 0, r07Hub.code === 0 && r07Slice.code === 0 ? 'Hub & Slice EXIT 0' : `${r07Hub.out}\n${r07Slice.out}`);

    // T08: Flow Spec (Positive + §5 Broken Cross-Doc Ref Negative)
    const buildFlow = (issueRow) => `# Đặc tả luồng: Luồng Demo E2E

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | FLOW-APP-DEMO-E2E |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | Flow (E2E) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | DemoApp (\`vi-VN\`) — Staging (\`staging.example.com\`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | QA01, 2026-12-19 — Fixture Flow |
| DOM Companion | - |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-19 | QA01 | [content] Khởi tạo | Draft |

## 1. Phạm vi & Điều kiện tiên quyết liên màn
| Mục | Giá trị |
|---|---|
| Role tham gia | \`User\` |
| Mục đích luồng | Kiểm định Flow Spec |
| Screen Spec thành phần | \`SPEC-APP-DEMO-T01\` ([app-demo-t01-spec.md](./app-demo-t01-spec.md)), \`SPEC-APP-DEMO-HUB\` ([app-demo-hub-spec.md](./app-demo-hub-spec.md)) |
| Điều kiện tiên quyết liên màn | Có tài khoản User Staging |
| Tích hợp & Múi giờ nghiệp vụ | UTC+7 |
| Dọn dẹp dữ liệu test (Cleanup Route) | Xóa bản ghi \`qa_\` |

## 2. Sơ đồ chuyển màn hình
\`\`\`mermaid
flowchart TD
    S1["SPEC-APP-DEMO-T01 — Màn 1"] -->|"Lưu"| S2["SPEC-APP-DEMO-HUB — Màn 2"]
\`\`\`

| Bước | Nhánh / Biến thể (Variant) | Màn hình (Doc ID) | Hành động kích hoạt | Màn hình kế tiếp (Doc ID) | Hành vi bỏ dở / Quay lại |
|---|---|---|---|---|---|
| 1 | Chuẩn | \`SPEC-APP-DEMO-T01\` | Bấm \`Lưu\` | \`SPEC-APP-DEMO-HUB\` | Quay lại giữ dữ liệu |

## 3. Ma trận đồng bộ dữ liệu xuyên màn
| Dữ liệu | Nguồn (\`Doc ID#FLD-xx\`) | Chuỗi điểm chạm (Màn hình / Email / File xuất) | Chuyển đổi định dạng & Quy tắc đối chiếu |
|---|---|---|---|
| Tên bản ghi | \`SPEC-APP-DEMO-T01#FLD-01\` | \`SPEC-APP-DEMO-HUB#FLD-03\` | Khớp nguyên văn |

## 4. Tiêu chí nghiệm thu E2E (Cross-Screen AC)
| ID | Kịch bản nghiệm thu E2E (\`Given → When → Then\`) | Loại | Priority | Ref |
|---|---|---|---|---|
| E2E-AC-01 | **Given** mở Màn 1 ➔ **When** lưu và chuyển sang Màn 2 ➔ **Then** thấy bản ghi đồng bộ | Cross-Screen | High | \`SPEC-APP-DEMO-T01#FLD-01\`, \`SPEC-APP-DEMO-HUB#FLD-03\` |

## 5. Bug nghi ngờ & Điểm cần xác nhận cấp luồng (Open Issues)
*(Ký hiệu: \`OBS-Anomaly\` = nghi bug UI · \`OBS-Legacy\` = hành vi cũ ổn định · \`AS\` = chưa kiểm chứng thực tế · \`[DOM-only]\` = mới đọc từ mã trang, chưa chạy thực tế.)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
${issueRow}
`;
    const t08Flow = path.join(specsDir, 'app-demo-e2e-spec.md');
    writeUtf8(t08Flow, buildFlow('| AS-01 | AS | Chưa kiểm chứng đồng bộ khi đổi tên. | `SPEC-APP-DEMO-T01#FLD-01` | - | Open |'));
    const r08Pos = runLint([t08Flow, '--strict']);
    writeUtf8(t08Flow, buildFlow('| AS-01 | AS | Tham chiếu nhầm màn không tồn tại. | `SPEC-APP-GHOST-SCREEN#FLD-01` | - | Open |'));
    const r08Neg = runLint([t08Flow, '--strict']);
    const t08Pass = r08Pos.code === 0 && r08Neg.code !== 0 && r08Neg.out.includes('BROKEN_DOC_REF');
    record('Suite 4.T08: Flow Spec (§1–§5 Positive & §5 BROKEN_DOC_REF Negative)', t08Pass, t08Pass ? 'Positive PASS & §5 broken Doc ID caught' : `${r08Pos.out}\n${r08Neg.out}`);

    // T09: Lifecycle Stale [dev-confirm] from v1.0 on v1.1 -> DEV_CONFIRM_MISSING
    const t09Spec = path.join(specsDir, 'app-demo-t09-spec.md');
    writeUtf8(t09Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T09',
      tier: 'Tier 2 (Phụ trợ)',
      specVer: '1.1',
      status: 'Approved-Confirmed',
      changelogRows: [
        '| 1.0 | 2026-12-18 | QA01 | [content] Khởi tạo | Draft |',
        '| 1.0 | 2026-12-18 | QA02 | [review] Duyệt | Approved-Baseline |',
        '| 1.0 | 2026-12-18 | DevA | [dev-confirm] Xác nhận v1.0 | Approved-Confirmed |',
        '| 1.1 | 2026-12-19 | QA01 | [content] Đổi nghiệp vụ | Draft |',
        '| 1.1 | 2026-12-19 | QA02 | [review] Duyệt v1.1 | Approved-Confirmed |',
      ].join('\n'),
    }));
    const r09 = runLint([t09Spec, '--strict']);
    record('Suite 4.T09: Lifecycle Stale [dev-confirm] (DEV_CONFIRM_MISSING)', r09.code !== 0 && r09.out.includes('DEV_CONFIRM_MISSING'), r09.out.includes('DEV_CONFIRM_MISSING') ? 'Caught DEV_CONFIRM_MISSING on v1.1' : r09.out.trim());

    // T10: Lifecycle Approved-Confirmed while AS-01 is still Open -> CONFIRMED_WITH_OPEN_AS
    const t10Spec = path.join(specsDir, 'app-demo-t10-spec.md');
    writeUtf8(t10Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T10',
      tier: 'Tier 2 (Phụ trợ)',
      specVer: '1.0',
      status: 'Approved-Confirmed',
      changelogRows: [
        '| 1.0 | 2026-12-19 | QA01 | [content] Khởi tạo | Draft |',
        '| 1.0 | 2026-12-19 | QA02 | [review] Duyệt | Approved-Baseline |',
        '| 1.0 | 2026-12-19 | DevA | [dev-confirm] Xác nhận 1 phần | Approved-Confirmed |',
      ].join('\n'),
      issueRows: '| AS-01 | AS | Chưa xác nhận giới hạn server. | `FLD-01` | - | Open |',
    }));
    const r10 = runLint([t10Spec, '--strict']);
    record('Suite 4.T10: Lifecycle Approved-Confirmed with Open AS (CONFIRMED_WITH_OPEN_AS)', r10.code !== 0 && r10.out.includes('CONFIRMED_WITH_OPEN_AS'), r10.out.includes('CONFIRMED_WITH_OPEN_AS') ? 'Caught CONFIRMED_WITH_OPEN_AS' : r10.out.trim());

    // T11: Lifecycle Approved-Confirmed Full Resolution Loop (1.0 -> 1.1 Positive)
    const t11Spec = path.join(specsDir, 'app-demo-t11-spec.md');
    writeUtf8(t11Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T11',
      tier: 'Tier 2 (Phụ trợ)',
      specVer: '1.1',
      status: 'Approved-Confirmed',
      changelogRows: [
        '| 1.0 | 2026-12-18 | QA01 | [content] Khởi tạo | Draft |',
        '| 1.0 | 2026-12-18 | QA02 | [review] Duyệt | Approved-Baseline |',
        '| 1.1 | 2026-12-19 | QA01 | [resolve] Cập nhật theo Dev | Draft |',
        '| 1.1 | 2026-12-19 | QA02 | [review] Kiểm chứng v1.1 | Reviewed |',
        '| 1.1 | 2026-12-19 | DevA | [dev-confirm] Xác nhận v1.1 | Approved-Confirmed |',
      ].join('\n'),
      issueRows: '| AS-01 | AS | Đã xác nhận giới hạn 100 ký tự. | `FLD-01` | - | Resolved |',
    }));
    const r11 = runLint([t11Spec, '--strict']);
    record('Suite 4.T11: Lifecycle 1.0 -> 1.1 Approved-Confirmed (Positive)', r11.code === 0, r11.code === 0 ? 'EXIT 0' : r11.out.trim());

    // T12: Clean Business Layer & Privacy Guards (TECH_LEAK, PO_REF_FORBIDDEN, PRIVACY, NA_FORBIDDEN)
    const t12Spec = path.join(specsDir, 'app-demo-t12-spec.md');
    writeUtf8(t12Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T12',
      tier: 'Tier 2 (Phụ trợ)',
      fld41Rows: '| FLD-01 | `Tìm kiếm` | Text Input | N | N/A | Gọi `POST /api/search` ở `#search-box` với `on:submit`; liên hệ user.real@gmail.com và hỏi PO xác nhận |',
    }));
    const r12 = runLint([t12Spec, '--strict']);
    const t12Pass = ['TECH_LEAK', 'PO_REF_FORBIDDEN', 'PRIVACY', 'NA_FORBIDDEN'].every((code) => r12.out.includes(code));
    record('Suite 4.T12: Clean Business Layer, PO, Privacy & N/A Guards (Negative)', t12Pass, t12Pass ? 'Caught all 4 policy codes' : r12.out.trim());

    // T13: Lifecycle Bypass [review] via [dev-confirm] -> CHANGELOG_SYNC Error
    const t13Spec = path.join(specsDir, 'app-demo-t13-spec.md');
    writeUtf8(t13Spec, buildScreenSpec({
      docId: 'SPEC-APP-DEMO-T13',
      tier: 'Tier 2 (Phụ trợ)',
      specVer: '1.0',
      status: 'Approved-Confirmed',
      changelogRows: [
        '| 1.0 | 2026-12-19 | QA01 | [content] Khởi tạo | Draft |',
        '| 1.0 | 2026-12-19 | DevA | [dev-confirm] Nhảy cóc bỏ qua QA Reviewer | Approved-Confirmed |',
      ].join('\n'),
    }));
    const r13 = runLint([t13Spec, '--strict']);
    record('Suite 4.T13: Lifecycle [dev-confirm] Cannot Bypass [review] (CHANGELOG_SYNC)', r13.code !== 0 && r13.out.includes('CHANGELOG_SYNC'), r13.out.includes('CHANGELOG_SYNC') ? 'Blocked missing [review] on v1.0' : r13.out.trim());
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

runSuite1();
runSuite2();
runSuite3();
runSuite4();

const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;
console.log('');
console.log(`QA System Verification Summary: ${passed}/${results.length} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
