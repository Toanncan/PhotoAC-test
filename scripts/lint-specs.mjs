#!/usr/bin/env node
/**
 * Spec v1.0+ (Tester-First Lean) Linter & INDEX.md Generator
 *
 * Usage:
 *   node scripts/lint-specs.mjs [file-or-dir ...] [--with-tc | --with-tc-if-present] [--strict] [--allow-legacy]
 *   node scripts/lint-specs.mjs --generate-index [docs-specs-dir ...]
 *
 * Environment:
 *   SPEC_DIRS   Comma-separated spec directories override (default: auto-discover docs/specs & *\/docs/specs)
 *
 * Exit codes:
 *   0 = Passed (0 Errors; Warnings allowed unless --strict)
 *   1 = Failed (>= 1 Error, invalid target path / 0 files when path specified, or >= 1 Warning with --strict)
 */

import fs from 'node:fs';
import path from 'node:path';

const IGNORE_ROOT_DIRS = new Set([
  'node_modules',
  '.git',
  '.agent',
  'allure-results',
  'allure-report',
  'playwright-report',
  'test-results',
]);

const VALID_SPEC_TYPES = new Set([
  'As-Is (URL Survey)',
  'To-Be (Requirement)',
  'Feature Slice (Sub-Screen)',
  'Flow (E2E)',
]);

const VALID_SCREEN_TIERS = new Set([
  'Tier 1 (Core)',
  'Tier 2 (Phụ trợ)',
]);

const VALID_ANOMALY_SEVERITY_REGEX = /^(High|Medium|Low)(?:\s*\([^)]+\))?$/i;

const VALID_SPEC_STATUSES = new Set([
  'Draft',
  'Reviewed',
  'Approved-Baseline',
  'Approved-Confirmed',
  'Deprecated',
]);

const REVIEWED_OR_APPROVED_STATUSES = new Set([
  'Reviewed',
  'Approved-Baseline',
  'Approved-Confirmed',
]);

const VALID_ISSUE_TYPES = new Set([
  'AS',
  'OBS-Legacy',
  'OBS-Anomaly',
]);

const VALID_ISSUE_STATUSES = new Set([
  'Open',
  'Confirmed',
  'Resolved',
  "Won't Fix",
]);

const VALID_REQUIRED_VALUES = new Set(['Y', 'N', '-']);
const VALID_SORT_VALUES = new Set(['Y', 'N']);
const VALID_OPEN_MODES = new Set(['Cùng tab', 'Tab mới', 'Modal', 'Redirect', 'Download']);
const VALID_CHANGELOG_TAG_REGEX = /\[(?:content|review|resolve|deprecate|dev-confirm)\]/i;
const VALID_MSG_TYPES = new Set(['Inline', 'Toast', 'Modal', 'Confirm', 'Success', 'Native']);
const VALID_MSG_SOURCES = new Set(['Client', 'Server', 'Client/Server']);
const VALID_AC_TYPES = new Set(['Happy Path', 'Auth', 'State', 'Resilience', 'Cross-Screen', 'Edge']);
const VALID_AC_PRIORITIES = new Set(['High', 'Medium', 'Low']);

const REQUIRED_DOC_CONTROL_KEYS = [
  'Mã tài liệu',
  'Template version',
  'Spec version',
  'Loại Spec',
  'Screen Tier',
  'Trạng thái',
  'Site / Môi trường / Viewport',
  'Khảo sát / Tham chiếu',
  'DOM Companion',
];

// Adjusted for bilingual Vietnamese + Japanese UTF-8 (~1.28 bytes/char) so standard Tier 1 screens stay 1 Spec + 1 DOM without over-compression
const SIZE_BUDGET_LINES = 280;
const SIZE_BUDGET_BYTES = 38 * 1024;
const SIZE_BUDGET_FLDS = 28;
const AC_COUNT_SOFT_MAX = 18;
const CELL_WALL_OF_TEXT_LIMIT = 380;
const VALID_REPEATABILITY_REGEX = /\b(Read-Only|Reversible|Self-Seeded|Irreversible-Depleting)\b/;

const SCREEN_CORE_SECTIONS = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
const FLOW_CORE_SECTIONS = ['0', '1', '2', '3', '4', '5'];

const ALLOWED_TEST_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.jp',
  'example.org',
  'test.local',
  'mail.tm',
  'placeholder.invalid',
]);

// Fixed public corporate issuer/support contacts allowed verbatim in Specs (no redaction needed)
const ALLOWED_PUBLIC_EMAILS = new Set([
  'info@acworks.co.jp',
  ...(process.env.PUBLIC_SPEC_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
]);

const ALLOWED_PUBLIC_PHONE_DIGITS = new Set([
  '0664472020', // AC Works public corporate TEL (printed on PDF receipts & Paid form placeholders)
  ...(process.env.PUBLIC_SPEC_PHONES || '').split(',').map((s) => s.replace(/\D/g, '')).filter(Boolean),
]);

const DEFAULT_PRODUCTION_HOSTS = [
  'photo-ac.com',
  'ac-illust.com',
  'silhouette-ac.com',
  'video-ac.com',
  'design-ac.net',
];

function buildProductionHostRegex() {
  const extraHosts = (process.env.PROD_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .filter(Boolean);
  const allHosts = [...new Set([...DEFAULT_PRODUCTION_HOSTS, ...extraHosts])];
  const escaped = allHosts.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`https?:\\/\\/(?:www\\.)?(?:${escaped.join('|')})(?:[/?#]|$)`, 'i');
}

const BARE_PRODUCTION_HOST_REGEX = buildProductionHostRegex();

const ID_TOKEN_REGEX = /\b(E2E-AC-\d+|SCOPE-\d+|ST-\d+|FLD-\d+|BR-\d+|MSG-\d+|ERR-\d+|AC-\d+|AS-\d+|OBS-\d+|DL-\d+|OUT-\d+|CALC-\d+)\b/g;
const DOC_ID_REF_REGEX = /\b((?:SPEC|FLOW)-[A-Z0-9]+-[A-Z0-9-]+)\b/g;

function isStandardTemplateVersion(templateVersion) {
  return Boolean(templateVersion && /^v?1\.\d+(?:\.\d+)?$/i.test(templateVersion));
}

function stripInlineCode(text) {
  return text.replace(/`[^`]*`/g, ' ');
}

function discoverDefaultSpecDirs(cwd = process.cwd()) {
  if (process.env.SPEC_DIRS) {
    return process.env.SPEC_DIRS
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const found = [];
  const rootSpecs = path.join(cwd, 'docs', 'specs');
  if (fs.existsSync(rootSpecs) && fs.statSync(rootSpecs).isDirectory()) {
    found.push(path.relative(cwd, rootSpecs) || 'docs/specs');
  }
  for (const entry of fs.readdirSync(cwd, { withFileTypes: true })) {
    if (!entry.isDirectory() || IGNORE_ROOT_DIRS.has(entry.name) || entry.name.startsWith('.')) {
      continue;
    }
    const candidate = path.join(cwd, entry.name, 'docs', 'specs');
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      found.push(path.relative(cwd, candidate));
    }
  }
  return found.sort();
}

function walkMarkdownSpecs(targetPath) {
  const results = [];
  if (!fs.existsSync(targetPath)) return results;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    if (targetPath.endsWith('.md')) results.push(targetPath);
    return results;
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_dom') continue;
      results.push(...walkMarkdownSpecs(full));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('-spec.md') &&
      entry.name.toUpperCase() !== 'INDEX.MD' &&
      !entry.name.startsWith('_')
    ) {
      results.push(full);
    }
  }
  return results.sort();
}

function splitTableRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  const inner = trimmed.slice(1, -1);
  const cells = [];
  let current = '';
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (inner[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += inner[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorRow(cells) {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isEmptyReviewedRow(cells) {
  return cells.some((c) => /^Không có\s*\(đã rà soát\)$/i.test(c.trim()));
}

function stripCrossDocRefs(text) {
  return text
    .replace(/\b(?:SPEC|FLOW)-[A-Z0-9-]+#[A-Z0-9-]+/g, '')
    .replace(/[a-z0-9_.-]+\.md#[A-Z0-9-]+/gi, '');
}

function parseMarkdownStructure(content) {
  const lines = content.split(/\r?\n/);
  const sections = [];
  let currentSection = { level: 0, title: '__root__', startLine: 1, lines: [] };
  let inCodeBlock = false;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const lineNo = idx + 1;

    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      currentSection.lines.push({ lineNo, text: line, inCodeBlock: true });
      continue;
    }

    if (!inCodeBlock) {
      const headingMatch = line.match(/^(#{1,4})\s+(.+?)\s*$/);
      if (headingMatch) {
        sections.push(currentSection);
        currentSection = {
          level: headingMatch[1].length,
          title: headingMatch[2],
          startLine: lineNo,
          lines: [],
        };
        continue;
      }
    }

    currentSection.lines.push({ lineNo, text: line, inCodeBlock });
  }
  sections.push(currentSection);
  return { lines, sections };
}

function extractTables(sectionLines) {
  const tables = [];
  let current = null;

  for (const item of sectionLines) {
    if (item.inCodeBlock) {
      if (current) {
        tables.push(current);
        current = null;
      }
      continue;
    }
    const cells = splitTableRow(item.text);
    if (cells) {
      if (!current) {
        current = { startLine: item.lineNo, header: cells, expectedCols: cells.length, rows: [], malformedRows: [] };
      } else if (!current.hasSeparator && isSeparatorRow(cells)) {
        current.hasSeparator = true;
        if (cells.length !== current.expectedCols) {
          current.malformedRows.push({ lineNo: item.lineNo, got: cells.length, expected: current.expectedCols });
        }
      } else {
        if (cells.length !== current.expectedCols) {
          current.malformedRows.push({ lineNo: item.lineNo, got: cells.length, expected: current.expectedCols });
        }
        current.rows.push({ lineNo: item.lineNo, cells, raw: item.text });
      }
    } else if (current) {
      tables.push(current);
      current = null;
    }
  }
  if (current) tables.push(current);
  return tables;
}

function getSectionKey(title) {
  const m = title.match(/^([0-8](?:\.[0-9]+)*|[A-F](?:\.[0-9]+)?)\b/);
  return m ? m[1] : null;
}

function isOpenIssuesSection(sec) {
  return sec.level === 2 && /^(?:5|8)\.\s*(?:(?:Bug nghi ngờ\s*&\s*)?Điểm cần xác nhận|Open Issues)/i.test(sec.title);
}

function detectTemplateVersion(sections) {
  const sec0 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '0');
  if (!sec0) return null;
  const tables = extractTables(sec0.lines);
  for (const t of tables) {
    for (const r of t.rows) {
      if (r.cells[0] === 'Template version') {
        return r.cells[1].replace(/`/g, '').trim();
      }
    }
  }
  return null;
}

function extractDocIdQuick(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const m = content.match(/^\|\s*Mã tài liệu\s*\|\s*`?((?:SPEC|FLOW)-[A-Z0-9]+-[A-Z0-9-]+)`?\s*\|/m);
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}

function findSpecsRoot(filePath) {
  const normalized = path.resolve(filePath);
  const parts = normalized.split(path.sep);
  for (let i = parts.length - 1; i >= 1; i -= 1) {
    if (parts[i] === 'specs' && parts[i - 1] === 'docs') {
      return parts.slice(0, i + 1).join(path.sep);
    }
  }
  return null;
}

function buildDynamicDocIdIndex(scanTargets, files, defaultDirs) {
  const docIdMap = new Map();
  const docIdLocations = new Map();
  const dirsToScan = new Set();

  for (const d of defaultDirs) {
    if (fs.existsSync(d)) dirsToScan.add(path.resolve(d));
  }
  for (const t of scanTargets) {
    if (fs.existsSync(t) && fs.statSync(t).isDirectory()) {
      dirsToScan.add(path.resolve(t));
    }
  }
  for (const f of files) {
    const root = findSpecsRoot(f);
    if (root) dirsToScan.add(root);
  }

  function addEntry(specFile) {
    const resolved = path.resolve(specFile);
    const docId = extractDocIdQuick(resolved);
    if (!docId) return;
    if (!docIdMap.has(docId)) docIdMap.set(docId, resolved);
    if (!docIdLocations.has(docId)) docIdLocations.set(docId, new Set());
    docIdLocations.get(docId).add(resolved);
  }

  for (const dir of dirsToScan) {
    for (const specFile of walkMarkdownSpecs(dir)) {
      addEntry(specFile);
    }
  }
  for (const f of files) {
    addEntry(f);
  }

  return { docIdMap, docIdLocations };
}

function checkDataPrivacy(lines, report) {
  let inCodeBlock = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    if (/\bBearer\s+[A-Za-z0-9._-]{12,}/.test(line)) {
      report.error(lineNo, 'PRIVACY', 'Phát hiện chuỗi Bearer token có giá trị thật.');
    }
    if (/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/.test(line)) {
      report.error(lineNo, 'PRIVACY', 'Phát hiện chuỗi JWT token.');
    }
    if (/\b(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})\b/.test(line)) {
      report.error(lineNo, 'PRIVACY', 'Phát hiện API key / secret token nhạy cảm.');
    }
    if (/\b(?:PHPSESSID|Set-Cookie|Cookie)\s*[:=]\s*['"]?[A-Za-z0-9._%=-]{10,}/i.test(line)) {
      report.error(lineNo, 'PRIVACY', 'Phát hiện giá trị Cookie / PHPSESSID thật.');
    }

    const pwdMatch = line.match(/\b(?:password|passwd|secret_key|api_key)\s*[:=]\s*['"]?([A-Za-z0-9!@#$%^&*_.-]{6,})['"]?/i);
    if (pwdMatch) {
      const val = pwdMatch[1].toLowerCase();
      const safeValues = new Set(['required', 'string', 'hidden', 'masked', 'password', 'placeholder', 'nullable', 'optional', 'disabled', 'readonly']);
      if (!safeValues.has(val) && !/^\*+$/.test(val) && !/^x+$/i.test(val)) {
        report.error(lineNo, 'PRIVACY', `Nghi rò rỉ giá trị nhạy cảm được gán trực tiếp ("${pwdMatch[0].slice(0, 24)}...").`);
      }
    }

    const emailMatches = line.matchAll(/\b([A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,}))\b/g);
    for (const m of emailMatches) {
      const fullEmail = m[1].toLowerCase();
      const domain = m[2].toLowerCase();
      if (!ALLOWED_TEST_EMAIL_DOMAINS.has(domain) && !ALLOWED_PUBLIC_EMAILS.has(fullEmail)) {
        report.error(lineNo, 'PRIVACY', `Phát hiện email thật ngoài domain test/whitelist công khai ("${fullEmail}"). Hãy che mờ hoặc dùng @example.com / @test.local.`);
      }
    }

    const phoneMatches = line.matchAll(/(?:\+81|\+84|\b0\d{1,3})[-.\s]\d{2,4}[-.\s]\d{3,4}\b/g);
    for (const pm of phoneMatches) {
      const digits = pm[0].replace(/\D/g, '');
      if (digits.length >= 9 && !ALLOWED_PUBLIC_PHONE_DIGITS.has(digits)) {
        report.error(lineNo, 'PRIVACY', `Phát hiện số điện thoại ("${pm[0]}") — hãy che mờ hoặc xóa PII thật khỏi Spec.`);
      }
    }
  }
}

function checkPoReferences(sections, report) {
  for (const sec of sections) {
    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      const cleaned = stripInlineCode(item.text);
      if (/(?:với|chờ|hỏi|cần|duyệt|confirm|xác nhận|review|gửi|theo|ý kiến)\s+PO\b|\bPO\s*\/\s*Dev\b|\bPO\s+(?:review|duyệt|xác nhận|confirm|quyết định)/i.test(cleaned)) {
        report.error(item.lineNo, 'PO_REF_FORBIDDEN', 'Spec không sử dụng quy trình duyệt PO — hãy xóa tham chiếu "PO" và chỉ ghi xác nhận với Dev (nếu cần).');
      }
    }
  }
}

function checkHedgingAndVagueClaims(sections, isFlowSpec, report) {
  const normativeKeys = isFlowSpec
    ? new Set(['1', '2', '3', '4'])
    : new Set(['1.1', '1.2', '1.3', '3', '4.1', '4.2', '5', '6', '7', 'A', 'B', 'C', 'C.1', 'C.2']);

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key) continue;
    const isNormative = normativeKeys.has(key) || (!isFlowSpec && key.startsWith('4.1'));
    if (!isNormative) continue;

    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      const raw = item.text;
      const cleaned = stripInlineCode(raw);

      if (/\b(?:TBD|TODO|FIXME)\b|\?\?\?/.test(cleaned)) {
        report.warn(item.lineNo, 'HEDGING_DETECT', `§${key}: Phát hiện nội dung chưa hoàn thiện ("TBD/TODO/???") — hãy kiểm chứng thực tế hoặc chuyển sang §8 (AS-xx).`);
      }
      if (/\bv\.v\./i.test(cleaned) || /,\s*(?:\.\.\.|…)\s*(?:\)|$|\|)/.test(cleaned)) {
        report.warn(item.lineNo, 'HEDGING_DETECT', `§${key}: Tránh cắt gọn danh sách bằng "v.v." hoặc "..." — hãy liệt kê đầy đủ giá trị/options quan sát được.`);
      }
      const hasUncertainTag = /\b(?:AS|OBS)-\d+\b|\[DOM-only\]/.test(raw);
      if (!hasUncertainTag) {
        if (/fallback\s+về\s+[^|.\n]+\bhoặc\b/i.test(cleaned) || /\bcó thể\s+(?:sẽ|trả về|hiển thị|chuyển hướng|bị chặn)/i.test(cleaned) || /\btùy trường hợp\b/i.test(cleaned)) {
          report.warn(item.lineNo, 'HEDGING_DETECT', `§${key}: Phát hiện câu mô tả mơ hồ/đoán mò ("hoặc" / "có thể" / "tùy trường hợp") — áp dụng luật No-Probe = No-Claim: kiểm chứng thực tế hoặc gắn AS-xx.`);
        }
      }
    }
  }
}

const COMMON_FILE_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.bmp', '.ico',
  '.ai', '.eps', '.psd', '.pdf', '.csv', '.tsv', '.xls', '.xlsx',
  '.doc', '.docx', '.txt', '.zip', '.tar', '.gz', '.mp4', '.mov',
  '.php', '.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.ts',
  '.json', '.xml', '.yml', '.yaml', '.md', '.env', '.com', '.net', '.org', '.jp',
]);

function detectTechLeaks(textToCheck) {
  const cleanedCross = stripCrossDocRefs(textToCheck);
  const hits = [];

  // 1. Raw HTTP calls (GET /..., POST /...)
  const httpMatch = cleanedCross.match(/\b(?:GET|POST|PUT|PATCH|DELETE)\s+(?:\.\.\/|\/|\?)[a-z0-9_./?&=-]+/i);
  if (httpMatch) hits.push(`HTTP endpoint "${httpMatch[0]}"`);

  // 2. Technical CSS properties, CSS layout pixel thresholds & UI micro-timing (ms)
  // (Allows business image/asset dimensions such as "1600px × 1200px", "640×427px", "≥ 800px")
  const cssPropMatch = cleanedCross.match(/\b(?:pointer-events\s*:\s*none|display\s*:\s*none|z-index\s*:\s*\d+)\b/i);
  if (cssPropMatch) hits.push(`CSS "${cssPropMatch[0]}"`);

  const cssPxMatch =
    cleanedCross.match(/\b(?:width|height|max-height|min-height|max-width|min-width|font-size|line-height|margin(?:-(?:top|bottom|left|right))?|padding(?:-(?:top|bottom|left|right))?|gap|border-radius|top|left|right|bottom)\s*:\s*\d+\s*px\b/i) ||
    cleanedCross.match(/\b(?:max-height|min-height|max-width|min-width|font-size|line-height|margin(?:-(?:top|bottom|left|right))?|padding(?:-(?:top|bottom|left|right))?|gap|border-radius)\s*(?:<=|>=|[<>=≤≥])\s*\d+\s*px\b/i) ||
    cleanedCross.match(/(?:<=|>=|[<>≤≥]|vượt|quá|dưới)\s*\d{1,2}\s*px\b(?![\s]*[x×])/i);
  if (cssPxMatch) hits.push(`CSS pixel "${cssPxMatch[0].trim()}"`);

  const msMatch = cleanedCross.match(/\b\d+\s*ms\b/i);
  if (msMatch) hits.push(`micro-timing "${msMatch[0]}"`);

  // 3. Automation CI / Playwright config params leaked into Business Spec
  const autoCfgMatch = cleanedCross.match(/\b(?:httpCredentials|enableAdBlocker)\b|\bmode\s*:\s*['"]serial['"]/i);
  if (autoCfgMatch) hits.push(`Automation config "${autoCfgMatch[0]}"`);

  // 4. Raw HTML tags with class/id/name/data-* attributes
  const htmlTagMatch = cleanedCross.match(/<(?:div|span|ul|ol|li|small|i|a|button|input|textarea|select|form)\s+(?:class|id|name|data-[a-z-]+)=[^>]*>/i);
  if (htmlTagMatch) hits.push(`HTML "${htmlTagMatch[0].slice(0, 40)}"`);

  // 5. CSS selectors, HTML validation attributes & JS camelCase function calls inside backticks
  const codeSpans = cleanedCross.matchAll(/`([^`]+)`/g);
  for (const m of codeSpans) {
    const token = m[1].trim();
    if (!token) continue;
    if (/^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(token)) continue;
    if (/^#[a-z][a-z0-9_-]{2,}$/i.test(token)) {
      hits.push(`selector "${token}"`);
      continue;
    }
    if (/^(?:ul|ol|li|div|span|a|button|input|textarea|select|form|table|i|small)(?:[.#][a-z][a-z0-9_-]*|\[[a-z-]+(?:[~|^$*]?=)?[^\]]*\])/i.test(token)) {
      hits.push(`selector "${token}"`);
      continue;
    }
    if (/^\.[a-z][a-z0-9_-]{2,}(?:\.[a-z0-9_-]+)*$/i.test(token) && !COMMON_FILE_EXTENSIONS.has(token.toLowerCase())) {
      hits.push(`CSS class "${token}"`);
      continue;
    }
    if (/^(?:maxlength|minlength|novalidate|readonly|contenteditable)$/i.test(token)) {
      hits.push(`HTML attr "${token}"`);
      continue;
    }
    if (/^[a-z]+[A-Z][a-zA-Z0-9]*\(\)$/.test(token)) {
      hits.push(`JS function "${token}"`);
    }
  }

  // 6. Hybrid DSL tokens forbidden in Business Spec v1.0+
  const dslMatch = cleanedCross.match(/\b(?:on:(?:change|input|blur|submit)|recover:(?:input|blur|submit)|block-input:[YN]|clear-on-err:[YN]|trim:[YN]|fullwidth:(?:allow|convert|reject)|min-count:\d+|max-count:\d+)\b/i);
  if (dslMatch) hits.push(`Hybrid DSL "${dslMatch[0]}"`);

  return [...new Set(hits)];
}

function checkBusinessLayerCleanliness(sections, isFlowSpec, report) {
  const businessKeys = isFlowSpec
    ? new Set(['1', '2', '3', '4'])
    : new Set(['1', '1.1', '1.2', '1.3', '2', '3', '4', '4.1', '4.2', '5', '6', '7', 'A', 'B', 'C', 'C.1', 'C.2']);

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key) continue;

    if (isOpenIssuesSection(sec)) {
      for (const item of sec.lines) {
        if (item.inCodeBlock) continue;
        if (/Kỹ thuật cho Dev\s*:/i.test(item.text)) {
          report.warn(
            item.lineNo,
            'TECH_LEAK',
            `§${key}: Chuyển phần "Kỹ thuật cho Dev" (tên hàm JS, dòng lỗi, HTTP payload) sang Mục 4 của DOM Companion để giữ Spec nghiệp vụ gọn cho Manual Tester.`,
          );
          continue;
        }
        const hits = detectTechLeaks(item.text);
        if (hits.length > 0) {
          report.warn(
            item.lineNo,
            'TECH_LEAK',
            `§${key}: Phát hiện chi tiết kỹ thuật (${hits.slice(0, 3).join(', ')}) ở Open Issues — hãy giữ §${key} cho Manual QA và chuyển chi tiết kỹ thuật/selector/API sang Mục 4 của DOM Companion.`,
          );
        }
      }
      continue;
    }

    const isBusinessSec = businessKeys.has(key) || (!isFlowSpec && key.startsWith('4.1'));
    if (!isBusinessSec) continue;

    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      let textToCheck = item.text;

      // In §6 Message Catalog, skip verbatim message text column so exact UI strings are never flagged
      if (key === '6') {
        const cells = splitTableRow(item.text);
        if (cells && !isSeparatorRow(cells) && cells.length >= 5 && cells[0] !== 'ID') {
          textToCheck = cells.filter((_, idx) => idx !== 2).join(' | ');
        }
      }

      const hits = detectTechLeaks(textToCheck);
      if (hits.length > 0) {
        report.warn(
          item.lineNo,
          'TECH_LEAK',
          `§${key}: Phát hiện chi tiết kỹ thuật / Hybrid DSL (${hits.slice(0, 3).join(', ')}) ở Spec nghiệp vụ — hãy diễn đạt bằng tiếng Việt tự nhiên + tên UI gốc và đặt chi tiết kỹ thuật/selector/API tại DOM Companion.`,
        );
      }
    }
  }
}

function checkPlaceholdersAndHints(lines, report) {
  let inCodeBlock = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;
    if (/^\s*```/.test(line)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const ph = line.match(/\{\{[^{}]+\}\}/);
    if (ph) {
      report.error(lineNo, 'PLACEHOLDER', `Còn sót placeholder template "${ph[0]}".`);
    }
    if (/\*\((?:Optional|Chỉ hiển thị|Tách 4\.1|giống Screen Spec|bỏ nếu không áp dụng)/i.test(line)) {
      report.error(lineNo, 'TEMPLATE_HINT', 'Còn sót dòng chú thích hướng dẫn của template trong file đầu ra.');
    }
  }
}

function lintSpecFile(filePath, options = {}) {
  const content = fs.readFileSync(filePath, 'utf8');
  const { lines, sections } = parseMarkdownStructure(content);
  const templateVersion = detectTemplateVersion(sections);

  const report = {
    filePath,
    templateVersion: templateVersion || 'legacy',
    docId: null,
    specVersion: null,
    specType: null,
    screenTier: null,
    domCompanionPath: null,
    status: null,
    title: null,
    openIssuesSummary: { AS: 0, 'OBS-Anomaly': 0, 'OBS-Legacy': 0 },
    errors: [],
    warnings: [],
    error(lineNo, code, msg) {
      this.errors.push({ lineNo, code, msg });
    },
    warn(lineNo, code, msg) {
      this.warnings.push({ lineNo, code, msg });
    },
  };

  const h1 = sections.find((s) => s.level === 1);
  if (h1) {
    report.title = h1.title.replace(/^Đặc tả (?:chức năng|luồng|phân mảnh chức năng(?:\s*\(Feature Slice\))?):\s*/i, '').trim();
  }

  // Missing Template version: Error when explicitly targeted (unless --allow-legacy), Skip when batch-scanning dir
  if (!templateVersion) {
    if (options.isExplicitFile && !options.allowLegacy) {
      report.error(1, 'MISSING_TEMPLATE_VERSION', 'File được chỉ định trực tiếp nhưng thiếu "Template version" ở §0 (dùng --allow-legacy nếu muốn bỏ qua spec cũ).');
      return { report, skippedLegacy: false };
    }
    return { report, skippedLegacy: true };
  }

  if (!isStandardTemplateVersion(templateVersion)) {
    report.error(1, 'UNSUPPORTED_TEMPLATE_VERSION', `Template version "${templateVersion}" không thuộc chuẩn hiện hành (v1.x) — hãy chuẩn hóa sang v1.0.`);
    return { report, skippedLegacy: false };
  }

  checkPlaceholdersAndHints(lines, report);
  checkDataPrivacy(lines, report);

  // Check malformed tables & forbidden standalone "N/A"
  for (const sec of sections) {
    for (const tbl of extractTables(sec.lines)) {
      for (const bad of tbl.malformedRows) {
        report.error(bad.lineNo, 'TABLE_COLS', `Số cột bảng Markdown không khớp (có ${bad.got}, header ${bad.expected}) — kiểm tra ký tự "|" chưa escape.`);
      }
      for (const r of tbl.rows) {
        for (const cell of r.cells) {
          if (/^`?N\/A`?$/i.test(cell.trim())) {
            report.error(r.lineNo, 'NA_FORBIDDEN', `Cấm ghi "N/A" trong Spec ${templateVersion} — bỏ mục Optional hoặc ghi "Không có (đã rà soát)" cho mục Core rỗng.`);
          }
        }
      }
    }
    for (const item of sec.lines) {
      if (item.inCodeBlock || splitTableRow(item.text)) continue;
      if (/^\s*[-*]\s+(?:\*\*[^*]+:\*\*\s*)?`?N\/A`?\s*$/i.test(item.text)) {
        report.error(item.lineNo, 'NA_FORBIDDEN', `Cấm ghi "N/A" trong dòng danh sách của Spec ${templateVersion} — bỏ dòng/mục không áp dụng hoặc ghi giá trị thực tế.`);
      }
    }
  }

  checkPoReferences(sections, report);

  // 1. Document Control & Changelog Sync (§0)
  const sec0 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '0');
  const docMeta = new Map();
  let domCompanionEntry = null;
  if (!sec0) {
    report.error(1, 'DOC_CONTROL', 'Thiếu §0 (Thông tin tài liệu / Document Control).');
  } else {
    const tables = extractTables(sec0.lines);
    if (tables.length === 0) {
      report.error(sec0.startLine, 'DOC_CONTROL', '§0 phải dùng bảng 2 cột chuẩn v1.0.');
    } else {
      for (const r of tables[0].rows) {
        docMeta.set(r.cells[0], { value: r.cells[1], lineNo: r.lineNo });
      }
      for (const key of REQUIRED_DOC_CONTROL_KEYS) {
        if (!docMeta.has(key)) {
          report.error(sec0.startLine, 'DOC_CONTROL', `Thiếu dòng bắt buộc "${key}" trong §0 (${templateVersion}).`);
        }
      }

      const docIdEntry = docMeta.get('Mã tài liệu');
      if (docIdEntry) {
        const cleanDocId = docIdEntry.value.replace(/`/g, '').trim();
        report.docId = cleanDocId;
        if (!/^(SPEC|FLOW)-[A-Z0-9]+-[A-Z0-9-]+$/.test(cleanDocId)) {
          report.error(docIdEntry.lineNo, 'DOC_ID', `Mã tài liệu "${cleanDocId}" không khớp chuẩn SPEC-{SITE}-{MODULE}-{SLUG} hoặc FLOW-{SITE}-{FLOWNAME}.`);
        } else if (options.docIdLocations && options.docIdLocations.has(cleanDocId)) {
          const locs = [...options.docIdLocations.get(cleanDocId)].filter((p) => p !== path.resolve(filePath));
          if (locs.length > 0) {
            report.error(docIdEntry.lineNo, 'DUP_DOC_ID', `Trùng Mã tài liệu "${cleanDocId}" với file khác: ${path.relative(process.cwd(), locs[0])}.`);
          }
        }
      }

      const verEntry = docMeta.get('Spec version');
      if (verEntry) {
        const cleanVer = verEntry.value.replace(/`/g, '').trim();
        report.specVersion = cleanVer;
        if (!/^\d+\.\d+$/.test(cleanVer)) {
          report.error(verEntry.lineNo, 'SPEC_VERSION', `Spec version "${cleanVer}" không hợp lệ (dùng định dạng "X.Y", VD: "1.0", "1.1" — không gắn tiền tố "v").`);
        }
      }

      const typeEntry = docMeta.get('Loại Spec');
      if (typeEntry) {
        const cleanType = typeEntry.value.replace(/`/g, '').trim();
        report.specType = cleanType;
        if (!VALID_SPEC_TYPES.has(cleanType)) {
          report.error(typeEntry.lineNo, 'SPEC_TYPE', `Loại Spec "${cleanType}" không hợp lệ (chỉ nhận: ${[...VALID_SPEC_TYPES].join(', ')}).`);
        }
      }

      const tierEntry = docMeta.get('Screen Tier');
      if (tierEntry) {
        const cleanTier = tierEntry.value.replace(/`/g, '').trim();
        report.screenTier = cleanTier;
        if (!VALID_SCREEN_TIERS.has(cleanTier)) {
          report.error(tierEntry.lineNo, 'SCREEN_TIER', `Screen Tier "${cleanTier}" không hợp lệ (chỉ nhận: ${[...VALID_SCREEN_TIERS].join(', ')}).`);
        }
      }

      domCompanionEntry = docMeta.get('DOM Companion') || null;

      const statusEntry = docMeta.get('Trạng thái');
      if (statusEntry) {
        const cleanStatus = statusEntry.value.replace(/`/g, '').trim();
        report.status = cleanStatus;
        if (!VALID_SPEC_STATUSES.has(cleanStatus)) {
          report.error(statusEntry.lineNo, 'SPEC_STATUS', `Trạng thái "${cleanStatus}" không hợp lệ (chỉ nhận: ${[...VALID_SPEC_STATUSES].join(', ')}).`);
        }
        if (cleanStatus === 'Approved-Confirmed') {
          const changelogRowsCheck = tables.length >= 2 ? tables[1].rows : [];
          const scopedRows = report.specVersion
            ? changelogRowsCheck.filter((r) => (r.cells[0] || '').replace(/`/g, '').trim() === report.specVersion)
            : changelogRowsCheck;
          const hasDevConfirmChangelog = scopedRows.some((r) => /\[dev-confirm\]/i.test(r.cells[3] || ''));
          if (!hasDevConfirmChangelog) {
            report.error(
              statusEntry.lineNo,
              'DEV_CONFIRM_MISSING',
              `Spec v${report.specVersion || '?'} đang ở trạng thái "Approved-Confirmed" nhưng Changelog của version này chưa có dòng "[dev-confirm]" ghi người và ngày Dev xác nhận.`,
            );
          }
        }
      }

      const envHostEntry = docMeta.get('Site / Môi trường / Viewport');
      if (envHostEntry && (report.specType === 'As-Is (URL Survey)' || report.specType === 'Feature Slice (Sub-Screen)')) {
        if (/\bProduction\b/i.test(envHostEntry.value)) {
          report.error(envHostEntry.lineNo, 'ENV_PRODUCTION', `Loại Spec "${report.specType}" đang ghi môi trường "Production" — chính sách khảo sát bắt buộc thực hiện trên Staging.`);
        }
      }

      // Changelog table sync
      if (tables.length < 2 || tables[1].rows.length === 0) {
        report.error(sec0.startLine, 'CHANGELOG_SYNC', '§0 thiếu bảng Changelog hoặc bảng Changelog trống.');
      } else {
        const changelogRows = tables[1].rows;
        const reviewedVersions = new Set();
        for (const r of changelogRows) {
          const rowVer = (r.cells[0] || '').replace(/`/g, '').trim();
          const rowChange = (r.cells[3] || '').trim();
          const rowStatus = (r.cells[4] || '').replace(/`/g, '').trim();
          if (rowChange && !VALID_CHANGELOG_TAG_REGEX.test(rowChange)) {
            report.warn(r.lineNo, 'CHANGELOG_SYNC', `Dòng Changelog thiếu tag chuẩn ([content], [review], [resolve], [deprecate] hoặc [dev-confirm]): "${rowChange.slice(0, 50)}".`);
          }
          if (rowStatus && !VALID_SPEC_STATUSES.has(rowStatus)) {
            report.error(r.lineNo, 'CHANGELOG_SYNC', `Dòng Changelog ghi trạng thái "${rowStatus}" không hợp lệ (chỉ nhận: ${[...VALID_SPEC_STATUSES].join(', ')}).`);
          }
          if (rowVer && /\[(?:content|resolve|deprecate)\]/i.test(rowChange) && reviewedVersions.has(rowVer)) {
            report.error(r.lineNo, 'CHANGELOG_SYNC', `Changelog có thay đổi nội dung (${rowChange.slice(0, 40)}) sau khi v${rowVer} đã được [review]/[dev-confirm] nhưng chưa tăng minor version.`);
          }
          if (rowVer && /\[(?:review|dev-confirm)\]/i.test(rowChange)) {
            reviewedVersions.add(rowVer);
          }
        }
        const lastRow = changelogRows[changelogRows.length - 1];
        const lastVer = (lastRow.cells[0] || '').replace(/`/g, '').trim();
        const lastStatus = (lastRow.cells[4] || '').replace(/`/g, '').trim();

        if (report.specVersion && lastVer !== report.specVersion) {
          report.error(lastRow.lineNo, 'CHANGELOG_SYNC', `Dòng cuối Changelog ghi Spec version "${lastVer}", không khớp với §0 ("${report.specVersion}").`);
        }
        if (report.status && lastStatus !== report.status) {
          report.error(lastRow.lineNo, 'CHANGELOG_SYNC', `Dòng cuối Changelog ghi trạng thái "${lastStatus}", không khớp với §0 ("${report.status}").`);
        }
        if (report.status && REVIEWED_OR_APPROVED_STATUSES.has(report.status)) {
          const currentVerRows = changelogRows.filter((r) => (r.cells[0] || '').replace(/`/g, '').trim() === report.specVersion);
          const hasReviewTag = currentVerRows.some((r) => /\[review\]/i.test(r.cells[3] || ''));
          if (!hasReviewTag) {
            report.error(lastRow.lineNo, 'CHANGELOG_SYNC', `Spec v${report.specVersion} đang ở trạng thái "${report.status}" nhưng Changelog của version này chưa có dòng nào mang tag "[review]" của QA Reviewer.`);
          }
          if (/\[(?:content|resolve|deprecate)\]/i.test(lastRow.cells[3] || '')) {
            report.error(lastRow.lineNo, 'CHANGELOG_SYNC', `Dòng cuối Changelog mang tag thay đổi nội dung (${lastRow.cells[3]}) nên trạng thái phải quay về "Draft", không thể giữ "${report.status}".`);
          }
        }
      }
    }
  }

  const isFlowSpec = report.specType === 'Flow (E2E)' || (report.docId && report.docId.startsWith('FLOW-'));
  const isSliceSpec = report.specType === 'Feature Slice (Sub-Screen)';

  checkHedgingAndVagueClaims(sections, isFlowSpec, report);
  checkBusinessLayerCleanliness(sections, isFlowSpec, report);

  // 1b. Overview (§1) URL Production, 1 URL Route = 1 Screen Spec & Required Context Rows Check
  if (!isFlowSpec) {
    const sec1 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '1');
    if (sec1) {
      let hasPageTitleRow = false;
      let hasHubParentRow = false;
      for (const tbl of extractTables(sec1.lines)) {
        for (const r of tbl.rows) {
          const label = (r.cells[0] || '').trim();
          const val = (r.cells[1] || '').trim();
          if (/Tiêu đề\s*\/\s*Header|Page Title/i.test(label) && val && val !== '-') hasPageTitleRow = true;
          if (/Survey Context|Điều kiện hệ thống lúc khảo sát/i.test(label) && val && val !== '-') {
            if (!isSliceSpec) {
              report.warn(r.lineNo, 'RUN_LOG_IN_SPEC', '§1: Không lưu "Survey Context" tạm thời trong Spec nghiệp vụ — hãy đưa vào PR Coverage Summary.');
            }
          }
          if (/Hub Spec cha/i.test(label) && val && val !== '-') hasHubParentRow = true;
          if (label === 'URL tham chiếu' && (report.specType === 'As-Is (URL Survey)' || isSliceSpec)) {
            const cleanUrlVal = val.replace(/`/g, '').trim();
            if (BARE_PRODUCTION_HOST_REGEX.test(cleanUrlVal)) {
              report.error(r.lineNo, 'PROD_URL_FORBIDDEN', `§1 URL tham chiếu đang trỏ vào host Production ("${val}") — chỉ được khảo sát trên Staging.`);
            }
          }
          if (label === 'URL Route' || label === 'URL Route kế thừa') {
            const routeMatches = [...val.matchAll(/`(\/[a-z0-9_./-]+)(?:\?[^`]*)?`/gi)].map((m) => m[1].toLowerCase());
            const distinctRoutes = new Set(routeMatches);
            if (distinctRoutes.size > 1) {
              report.warn(
                r.lineNo,
                'MULTI_ROUTE',
                `§1 URL Route đang chứa ${distinctRoutes.size} route khác nhau (${[...distinctRoutes].join(', ')}) — theo chuẩn "1 URL Route = 1 Screen Spec", hãy tách Screen Spec riêng cho từng URL route.`,
              );
            }
          }
        }
      }
      if (!isSliceSpec && !hasPageTitleRow) {
        report.warn(sec1.startLine, 'OVERVIEW_ROW', `§1 trong Spec ${templateVersion} cần có dòng "Tiêu đề / Header" có nội dung.`);
      } else if (isSliceSpec && !hasHubParentRow) {
        report.warn(sec1.startLine, 'SLICE_PARENT_MISSING', 'Feature Slice §1 cần khai báo dòng "Hub Spec cha" trỏ về Screen Hub gốc.');
      }
    }
  }

  // 2. Required Core Section Headings Check
  const presentH2Keys = new Set(
    sections.filter((s) => s.level === 2).map((s) => getSectionKey(s.title)).filter(Boolean),
  );
  const requiredCoreKeys = isFlowSpec ? FLOW_CORE_SECTIONS : SCREEN_CORE_SECTIONS;
  for (const reqKey of requiredCoreKeys) {
    if (!presentH2Keys.has(reqKey)) {
      report.error(1, 'MISSING_CORE_SECTION', `Thiếu mục Core bắt buộc "## ${reqKey}." (${isFlowSpec ? 'Flow Spec' : 'Screen Spec'} ${templateVersion}).`);
    }
  }
  if (!isFlowSpec && presentH2Keys.has('4')) {
    const hasSec41 = sections.some((s) => s.level >= 3 && (getSectionKey(s.title) === '4.1' || /^4\.1\.\d+$/.test(getSectionKey(s.title) || '')));
    if (!hasSec41) {
      const sec4 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '4');
      report.error(sec4 ? sec4.startLine : 1, 'MISSING_CORE_SECTION', `Thiếu tiểu mục bắt buộc "### 4.1 Thành phần tương tác" trong §4 (${templateVersion}).`);
    }
  }

  // 3. Collect Defined IDs & Validate Core Table Enums
  const definedIds = new Map();
  const domOnlyIds = new Set();
  const fld41Numbers = [];
  const fld42Numbers = [];
  const fld41Subsections = new Set();
  const interactiveFldIds = new Map();
  const acLockinChecks = [];
  let activeAcCount = 0;
  let acSectionLine = 1;
  let hasInteractiveEventAction = false;
  let isRepeatingListScreen = false;
  const issues = new Map();

  function isDeprecatedTechSectionTitle(title) {
    return /\b(?:API|Network|DOM\s*Hooks|Automation|Kỹ thuật|CRUD\s*Matrix|Event\s*&\s*Side-Effect)\b/i.test(title);
  }

  function registerId(id, lineNo, sectionKey, rawText) {
    const deprecated = /\bDeprecated\b/i.test(rawText);
    if (definedIds.has(id)) {
      report.error(lineNo, 'DUP_ID', `Trùng ID "${id}" (đã định nghĩa trước đó tại dòng ${definedIds.get(id).lineNo}).`);
      return;
    }
    definedIds.set(id, { lineNo, sectionKey, rawText, deprecated });
    if (/\[DOM-only\]/i.test(rawText)) {
      domOnlyIds.add(id);
    }
  }

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key) continue;

    if (isOpenIssuesSection(sec)) {
      for (const tbl of extractTables(sec.lines)) {
        const impactColIdx = tbl.header.findIndex((h) => /Ảnh hưởng/i.test(h));
        const severityColIdx = tbl.header.findIndex((h) => /Mức độ|Severity|Ticket/i.test(h));
        const statusColIdx = tbl.header.findIndex((h) => /Trạng thái/i.test(h));
        const resolvedImpactIdx = impactColIdx >= 0 ? impactColIdx : 3;
        const resolvedStatusIdx = statusColIdx >= 0 ? statusColIdx : Math.max(5, tbl.expectedCols - 1);

        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-' || r.cells[0] === '') continue;
          const idCell = r.cells[0];
          if (/^(?:AS|OBS)-\d+$/.test(idCell)) {
            registerId(idCell, r.lineNo, key, r.raw);
            const issueType = r.cells[1] || '';
            const impact = r.cells[resolvedImpactIdx] || '';
            const issueStatus = r.cells[resolvedStatusIdx] || '';

            if (!VALID_ISSUE_TYPES.has(issueType)) {
              report.error(r.lineNo, 'ISSUE_TYPE', `§${key} (${idCell}): Loại "${issueType}" không hợp lệ (chỉ nhận: AS, OBS-Legacy, OBS-Anomaly).`);
            } else {
              if (idCell.startsWith('AS-') && issueType !== 'AS') {
                report.error(r.lineNo, 'ISSUE_TYPE', `Mã "${idCell}" phải có Loại = "AS" (hiện đang là "${issueType}").`);
              }
              if (idCell.startsWith('OBS-') && !issueType.startsWith('OBS-')) {
                report.error(r.lineNo, 'ISSUE_TYPE', `Mã "${idCell}" phải có Loại = "OBS-Legacy" hoặc "OBS-Anomaly" (hiện đang là "${issueType}").`);
              }
              if (issueType === 'OBS-Anomaly') {
                if (severityColIdx >= 0) {
                  const sevVal = (r.cells[severityColIdx] || '').replace(/`/g, '').trim();
                  if (!sevVal || sevVal === '-') {
                    report.warn(r.lineNo, 'ANOMALY_SEVERITY', `§${key} (${idCell} — OBS-Anomaly): Thiếu mức độ nghiêm trọng ("High", "Medium" hoặc "Low") ở cột "Mức độ / Ticket".`);
                  } else if (!VALID_ANOMALY_SEVERITY_REGEX.test(sevVal)) {
                    report.error(r.lineNo, 'ANOMALY_SEVERITY', `§${key} (${idCell}): Giá trị cột "Mức độ / Ticket" "${sevVal}" không hợp lệ (chỉ nhận: High, Medium, Low, tùy chọn kèm "(TICKET-ID)").`);
                  }
                }
              } else if (severityColIdx >= 0) {
                const sevVal = (r.cells[severityColIdx] || '').replace(/`/g, '').trim();
                if (sevVal && sevVal !== '-') {
                  report.warn(r.lineNo, 'ISSUE_SEVERITY_MISMATCH', `§${key} (${idCell} — ${issueType}): Cột "Mức độ / Ticket" phải ghi "-" cho loại ${issueType} (hiện đang là "${sevVal}").`);
                }
              }
              if (issueStatus !== 'Resolved' && issueStatus !== "Won't Fix") {
                report.openIssuesSummary[issueType] = (report.openIssuesSummary[issueType] || 0) + 1;
              }
            }

            if (!VALID_ISSUE_STATUSES.has(issueStatus)) {
              report.error(r.lineNo, 'ISSUE_STATUS', `§${key} (${idCell}): Trạng thái "${issueStatus}" không hợp lệ (chỉ nhận: Open, Confirmed, Resolved, Won't Fix).`);
            }

            issues.set(idCell, { lineNo: r.lineNo, type: issueType, impact, status: issueStatus, sectionKey: key });
          }
        }
      }
      continue;
    }

    if (!isFlowSpec && key === '3') {
      const sec3Text = sec.lines.map((l) => l.text).join('\n');
      if (/\b(?:phân trang|pagination|mỗi trang)\b|\/trang\b/i.test(sec3Text)) {
        isRepeatingListScreen = true;
      }
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (/^ST-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    } else if (!isFlowSpec && (key === '4' || key.startsWith('4.1') || key === '4.2')) {
      if (/^4\.1\.\d+/.test(key)) {
        fld41Subsections.add(key);
      }
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (/^FLD-\d+$/.test(r.cells[0])) {
            registerId(r.cells[0], r.lineNo, key, r.raw);
            const num = Number(r.cells[0].split('-')[1]);
            if (key === '4.2') {
              fld42Numbers.push({ num, id: r.cells[0], lineNo: r.lineNo });
              const sortColIdx = tbl.header.findIndex((h) => /^Sort$/i.test(h.trim()));
              const sortVal = (r.cells[sortColIdx >= 0 ? sortColIdx : 3] || '').replace(/`/g, '').trim();
              if (sortVal && !VALID_SORT_VALUES.has(sortVal)) {
                report.error(r.lineNo, 'ENUM_SORT', `§4.2 (${r.cells[0]}): Cột Sort "${sortVal}" không hợp lệ (chỉ nhận: Y, N).`);
              }
              if (
                sortVal === 'Y' ||
                /(?:thẻ\s+(?:tác phẩm|bài|sản phẩm|item|ảnh)|card\s+danh sách|danh sách\s+(?:thẻ|bài|tác phẩm|bản ghi)|cột\s+(?:bảng|danh sách)|từng\s+(?:dòng|hàng|thẻ|bản ghi)|list\s*item|table\s*row)/i.test(r.raw)
              ) {
                isRepeatingListScreen = true;
              }
            } else {
              fld41Numbers.push({ num, id: r.cells[0], lineNo: r.lineNo });
              const reqVal = (r.cells[3] || '').replace(/`/g, '').trim();
              if (reqVal && !VALID_REQUIRED_VALUES.has(reqVal)) {
                report.error(r.lineNo, 'ENUM_REQ', `§4.1 (${r.cells[0]}): Cột Bắt buộc "${reqVal}" không hợp lệ (chỉ nhận: Y, N, -).`);
              }
              const isDeprecated = /\bDeprecated\b/i.test(r.raw);
              if (!isDeprecated) {
                const typeVal = (r.cells[2] || '').trim();
                const ruleVal = (r.cells[5] || '').trim();
                if (/\b(?:Pagination|Grid)\b/i.test(typeVal)) {
                  isRepeatingListScreen = true;
                }
                const isInputType = /\b(?:Text|Textarea|Input|Number|Date|Time|File|Select|Dropdown|Tag|Email|Password|URL|Search|Editor|Autocomplete|Typeahead|Picker|Datepicker|Upload|Rich)\b/i.test(typeVal);
                const isInteractiveType = isInputType || /\b(?:Checkbox(?:es)?|Radios?|Buttons?|Btn|Links?|Toggles?|CTA|Switch(?:es)?|Tabs?|Accordions?|Pagination|Close|Download|Grid|Popover|Slider|Drag|Drop|Menu|Chip|Stepper)\b/i.test(typeVal);
                const isPureReadonlyStatic = !isInteractiveType && /^\s*(?:Readonly|Read-only|Heading|Static|Badge|Label|Display|Notice|Image|Table)\b/i.test(typeVal);

                if (!isPureReadonlyStatic) {
                  interactiveFldIds.set(r.cells[0], { lineNo: r.lineNo });
                }

                if (ruleVal.length > CELL_WALL_OF_TEXT_LIMIT) {
                  report.warn(
                    r.lineNo,
                    'CELL_WALL_OF_TEXT',
                    `§4.1 (${r.cells[0]}): Ô "Quy tắc & Hành vi" dài ${ruleVal.length} ký tự (vượt ngưỡng gọn ${CELL_WALL_OF_TEXT_LIMIT} ký tự) — hãy tách bớt control khác bản chất hoặc dẫn chiếu sang §5 (BR-xx).`,
                  );
                }

                if (
                  /Submit\s*Button/i.test(typeVal) ||
                  (/(?:Button|Action|CTA|Download)/i.test(typeVal) && /(?:submit|lưu|gửi|xóa|tải|download|upload)/i.test(ruleVal)) ||
                  (/(?:Checkbox|Radio|Toggle|Select|Link|Switch)/i.test(typeVal) && /(?:bất đồng bộ|lưu sau F5|xóa)/i.test(ruleVal))
                ) {
                  hasInteractiveEventAction = true;
                }
              }
            }
          }
        }
      }
    } else if (!isFlowSpec && key === '5') {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^BR-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    } else if (!isFlowSpec && key === '6') {
      for (const tbl of extractTables(sec.lines)) {
        const typeSourceColIdx = tbl.header.findIndex((h) => /Loại\s*\(\s*Nguồn\s*\)/i.test(h));
        if (typeSourceColIdx < 0) {
          report.error(tbl.startLine, 'MSG_SOURCE_COL', '§6 (Message Catalog) bắt buộc dùng bảng 5 cột có cột "Loại (Nguồn)".');
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^MSG-\d+$/.test(r.cells[0])) {
            registerId(r.cells[0], r.lineNo, key, r.raw);
            if (typeSourceColIdx >= 0) {
              const combined = (r.cells[typeSourceColIdx] || '').replace(/`/g, '').trim();
              const m = combined.match(/^([A-Za-z]+)\s*\(([^)]+)\)$/);
              if (!m) {
                report.error(r.lineNo, 'MSG_TYPE', `§6 (${r.cells[0]}): Cột "Loại (Nguồn)" "${combined}" phải có dạng "<Loại> (<Nguồn>)", VD: "Inline (Client)" hoặc "Success (Server)".`);
              } else {
                const msgType = m[1].trim();
                const msgSource = m[2].trim();
                if (!VALID_MSG_TYPES.has(msgType)) {
                  report.error(r.lineNo, 'MSG_TYPE', `§6 (${r.cells[0]}): Loại thông báo "${msgType}" không hợp lệ (chỉ nhận: ${[...VALID_MSG_TYPES].join(', ')}).`);
                }
                if (!VALID_MSG_SOURCES.has(msgSource)) {
                  report.error(r.lineNo, 'MSG_SOURCE', `§6 (${r.cells[0]}): Nguồn "${msgSource}" không hợp lệ (chỉ nhận: Client, Server, Client/Server).`);
                }
              }
            }
          } else if (/^ERR-\d+$/.test(r.cells[0])) {
            registerId(r.cells[0], r.lineNo, key, r.raw);
            report.error(r.lineNo, 'MSG_PREFIX', `Spec ${templateVersion} dùng mã "MSG-xx" thay vì "${r.cells[0]}".`);
          }
        }
      }
    } else if ((!isFlowSpec && key === '7') || (isFlowSpec && key === '4')) {
      acSectionLine = sec.startLine;
      const acTables = extractTables(sec.lines).filter((t) => t.expectedCols >= 5 && /^ID$/i.test((t.header[0] || '').trim()));
      if (acTables.length === 0) {
        report.error(sec.startLine, 'AC_SCHEMA', `§${key}: Spec ${templateVersion} bắt buộc dùng Bảng AC Gọn 5 cột (ID | Kịch bản | Loại | Priority | Ref).`);
      } else {
        for (const tbl of acTables) {
          for (const r of tbl.rows) {
            if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
            const acId = (r.cells[0] || '').replace(/`/g, '').trim();
            if (!/^(?:E2E-)?AC-\d+$/.test(acId)) continue;
            registerId(acId, r.lineNo, key, r.raw);
            const isDeprecated = /\bDeprecated\b/i.test(r.raw);
            if (!isDeprecated) {
              activeAcCount += 1;
              const scenario = (r.cells[1] || '').trim();
              const refText = (r.cells[4] || '').trim();
              if (!scenario) {
                report.error(r.lineNo, 'AC_SCHEMA', `§${key} (${acId}): Thiếu nội dung kịch bản nghiệm thu ở cột 2.`);
              } else {
                acLockinChecks.push({ acId, lineNo: r.lineNo, text: scenario, refText });
              }
              const acType = (r.cells[2] || '').replace(/`/g, '').trim();
              if (!acType || !VALID_AC_TYPES.has(acType)) {
                report.error(r.lineNo, 'AC_SCHEMA', `§${key} (${acId}): Loại "${acType}" không hợp lệ (chỉ nhận: ${[...VALID_AC_TYPES].join(', ')}).`);
              }
              const acPrio = (r.cells[3] || '').replace(/`/g, '').trim();
              if (!acPrio || !VALID_AC_PRIORITIES.has(acPrio)) {
                report.error(r.lineNo, 'AC_SCHEMA', `§${key} (${acId}): Priority "${acPrio}" không hợp lệ (chỉ nhận: High, Medium, Low).`);
              }
            }
          }
        }
      }
    } else if (!isFlowSpec && key === 'A') {
      if (isDeprecatedTechSectionTitle(sec.title)) {
        report.warn(sec.startLine, 'TECH_SECTION_MOVED', `Spec ${templateVersion} chuyển mục kỹ thuật (API/Network/DOM/CRUD) sang DOM Companion (_dom/<slug>-dom.md); §A dành cho Optional "Vòng đời trạng thái dữ liệu".`);
      }
    } else if (!isFlowSpec && key === 'B') {
      if (isDeprecatedTechSectionTitle(sec.title)) {
        report.warn(sec.startLine, 'TECH_SECTION_MOVED', `Spec ${templateVersion} chuyển mục kỹ thuật (API/Network/DOM) sang DOM Companion (_dom/<slug>-dom.md); §B dành cho Optional "Ma trận Tải xuống & Hạn mức (DL-xx)".`);
      } else {
        for (const tbl of extractTables(sec.lines)) {
          for (const r of tbl.rows) {
            if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
            if (/^DL-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
          }
        }
      }
    } else if (!isFlowSpec && (key === 'C' || key === 'C.1' || key === 'C.2')) {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^(?:OUT|CALC)-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    } else if (!isFlowSpec && (key === 'D' || key === 'E' || key === 'F' || key === 'F.1' || key === 'F.2')) {
      report.warn(sec.startLine, 'LEGACY_APPENDIX_LETTER', `Spec ${templateVersion} dùng ký hiệu phụ lục liền mạch §A (Vòng đời trạng thái), §B (Tải xuống & Hạn mức — DL-xx), §C (C.1/C.2 Đầu ra & Bảng tính — OUT/CALC) và đẩy API/DOM sang _dom/ — hãy đổi "## ${key}." theo chuẩn mới.`);
    }
  }

  if (!isFlowSpec && activeAcCount > AC_COUNT_SOFT_MAX) {
    report.warn(
      acSectionLine,
      'AC_COUNT_HIGH',
      `§7 hiện có ${activeAcCount} AC active (khuyến nghị 6–12, tối đa ~15 cho màn Tier 1 nhiều modal, ngưỡng cảnh báo ${AC_COUNT_SOFT_MAX}) — hãy rà soát tránh lặp kịch bản phụ hoặc cân nhắc tách Feature Slice.`,
    );
  }

  // Check FLD numbering continuity (§4.2 > §4.1 = Error; gaps = Warning)
  if (fld41Numbers.length > 0 && fld42Numbers.length > 0) {
    const max41 = Math.max(...fld41Numbers.map((x) => x.num));
    const min42 = Math.min(...fld42Numbers.map((x) => x.num));
    if (min42 <= max41) {
      const offending = fld42Numbers.find((x) => x.num <= max41);
      report.error(offending.lineNo, 'FLD_ORDER', `§4.2 (${offending.id}) phải đánh số FLD nối tiếp sau §4.1 (lớn nhất ở §4.1 là FLD-${String(max41).padStart(2, '0')}).`);
    }
  }
  const allFldNums = [...fld41Numbers, ...fld42Numbers].sort((a, b) => a.num - b.num);
  if (allFldNums.length > 0) {
    const numSet = new Set(allFldNums.map((x) => x.num));
    const maxFld = allFldNums[allFldNums.length - 1].num;
    const missingNums = [];
    for (let n = 1; n <= maxFld; n += 1) {
      if (!numSet.has(n)) missingNums.push(`FLD-${String(n).padStart(2, '0')}`);
    }
    if (missingNums.length > 0) {
      report.warn(allFldNums[0].lineNo, 'FLD_GAP', `Dãy số FLD bị nhảy cóc (thiếu: ${missingNums.join(', ')}). Nếu ID cũ bị bỏ, hãy giữ dòng đánh dấu Deprecated thay vì xóa.`);
    }
  }

  if (report.status === 'Approved-Confirmed') {
    const openAsIds = [...issues.entries()]
      .filter(([id, info]) => id.startsWith('AS-') && info.type === 'AS' && info.status === 'Open')
      .map(([id]) => id);
    if (openAsIds.length > 0) {
      report.warn(
        1,
        'CONFIRMED_WITH_OPEN_AS',
        `Spec đang ở trạng thái "Approved-Confirmed" nhưng §${isFlowSpec ? '5' : '8'} vẫn còn giả định AS chưa xác nhận (Trạng thái Open): ${openAsIds.join(', ')} — hãy cập nhật trạng thái AS sau khi Dev confirm hoặc giữ Spec ở "Approved-Baseline".`,
      );
    }
  }

  // 4. Full-Text Ref Integrity & Dynamic Cross-Doc Link Verification
  function validateRefsInText(rawText, lineNo, contextLabel) {
    const cleaned = stripCrossDocRefs(rawText);
    const matches = cleaned.matchAll(ID_TOKEN_REGEX);
    for (const m of matches) {
      const refId = m[1];
      if (!definedIds.has(refId)) {
        report.error(lineNo, 'BROKEN_REF', `${contextLabel}: Tham chiếu "${refId}" không tồn tại trong file Spec.`);
      } else if (definedIds.get(refId).deprecated) {
        report.error(lineNo, 'DEPRECATED_REF', `${contextLabel}: Tham chiếu "${refId}" đang trỏ vào ID đã Deprecated.`);
      }
    }
  }

  const docIdMap = options.docIdMap || new Map();
  const isInsideSpecsTree = Boolean(findSpecsRoot(filePath)) || Boolean(options.checkCrossDocLinks);

  function validateCrossDocIds(rawText, lineNo, contextLabel, isStrictError) {
    if (!isInsideSpecsTree) return;
    const matches = rawText.matchAll(DOC_ID_REF_REGEX);
    for (const m of matches) {
      const targetDocId = m[1];
      if (targetDocId === report.docId) continue;
      if (!docIdMap.has(targetDocId)) {
        const msg = `${contextLabel}: Không tìm thấy file Spec mang Doc ID "${targetDocId}" trong thư mục specs (kể cả _shared/).`;
        if (isStrictError) {
          report.error(lineNo, 'BROKEN_DOC_REF', msg);
        } else {
          report.warn(lineNo, 'UNRESOLVED_DOC_ID', `${msg} (Cần khảo sát màn liên kết hoặc kiểm tra lại Doc ID.)`);
        }
      }
    }
  }

  function validateRelativeMdLinks(rawText, lineNo, contextLabel) {
    if (!rawText) return;
    for (const lm of rawText.matchAll(/\[[^\]]*\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      const href = lm[1].trim();
      if (!href || /^(?:https?:|mailto:|#)/i.test(href) || !href.toLowerCase().endsWith('.md')) continue;
      const resolved = path.resolve(path.dirname(filePath), href);
      if (!fs.existsSync(resolved)) {
        report.error(lineNo, 'BROKEN_SPEC_LINK', `${contextLabel}: Không tìm thấy file liên kết "${href}".`);
      }
    }
  }

  const coveredDomRefs = new Set();
  const fld42IdSet = new Set(fld42Numbers.map((x) => x.id));

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key || key === '0') continue;

    if (isOpenIssuesSection(sec)) {
      for (const tbl of extractTables(sec.lines)) {
        const contentColIdx = tbl.header.findIndex((h) => /Nội dung/i.test(h));
        const impactColIdx = tbl.header.findIndex((h) => /Ảnh hưởng/i.test(h));
        const resolvedContentIdx = contentColIdx >= 0 ? contentColIdx : 2;
        const resolvedImpactIdx = impactColIdx >= 0 ? impactColIdx : 3;
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-' || r.cells[0] === '') continue;
          const contentText = r.cells[resolvedContentIdx] || '';
          const impactText = r.cells[resolvedImpactIdx] || '';
          validateRefsInText(contentText, r.lineNo, `§${key} (${r.cells[0]} Nội dung)`);
          validateRefsInText(impactText, r.lineNo, `§${key} (${r.cells[0]} Ảnh hưởng tới)`);
          if (isFlowSpec) {
            validateCrossDocIds(contentText, r.lineNo, `Flow §${key} (${r.cells[0]} Nội dung)`, true);
            validateCrossDocIds(impactText, r.lineNo, `Flow §${key} (${r.cells[0]} Ảnh hưởng tới)`, true);
          }
        }
      }
      continue;
    }

    if (key === '1.2' || key === '1.4') {
      for (const tbl of extractTables(sec.lines)) {
        const openModeColIdx = tbl.header.findIndex((h) => /Cách mở/i.test(h));
        const resolvedOpenModeIdx = openModeColIdx >= 0 ? openModeColIdx : 2;
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (key === '1.2') {
            validateRefsInText(r.cells[0] || '', r.lineNo, '§1.2 (Trigger)');
            validateCrossDocIds(r.cells[1] || '', r.lineNo, '§1.2 (Màn đích)', false);
            validateRelativeMdLinks(r.cells[1] || '', r.lineNo, '§1.2 (Màn đích)');
            const openMode = (r.cells[resolvedOpenModeIdx] || '').replace(/`/g, '').trim();
            if (openMode && !VALID_OPEN_MODES.has(openMode)) {
              report.error(
                r.lineNo,
                'ENUM_OPEN_MODE',
                `§1.2 (${r.cells[0]}): Cách mở "${openMode}" không hợp lệ (chỉ nhận: ${[...VALID_OPEN_MODES].join(', ')}).`,
              );
            }
            for (let ci = 2; ci < r.cells.length; ci += 1) {
              validateRefsInText(r.cells[ci] || '', r.lineNo, '§1.2');
            }
          } else {
            validateCrossDocIds(r.cells[0] || '', r.lineNo, '§1.4 (Feature Slice)', false);
            validateRelativeMdLinks(r.cells[3] || '', r.lineNo, '§1.4 (File Spec)');
            validateRelativeMdLinks(r.cells[4] || '', r.lineNo, '§1.4 (DOM Companion)');
          }
        }
      }
      continue;
    }

    if (isFlowSpec && (key === '1' || key === '2' || key === '3')) {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          validateCrossDocIds(r.raw, r.lineNo, `Flow §${key}`, true);
          validateRefsInText(r.raw, r.lineNo, `Flow §${key}`);
          if (key === '1') {
            validateRelativeMdLinks(r.raw, r.lineNo, 'Flow §1');
          }
        }
      }
      continue;
    }

    if (isSliceSpec && key === '1') {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (/Hub Spec cha/i.test(r.cells[0] || '')) {
            validateCrossDocIds(r.cells[1] || '', r.lineNo, 'Feature Slice §1 (Hub Spec cha)', false);
            validateRelativeMdLinks(r.cells[1] || '', r.lineNo, 'Feature Slice §1 (Hub Spec cha)');
          }
        }
      }
    }

    if ((!isFlowSpec && key === '7') || (isFlowSpec && key === '4')) {
      const acTables = extractTables(sec.lines).filter((t) => t.expectedCols >= 5 && /^ID$/i.test((t.header[0] || '').trim()));
      for (const tbl of acTables) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const acId = (r.cells[0] || '').replace(/`/g, '').trim();
          validateRefsInText(r.cells[1] || '', r.lineNo, `§${key} (${acId})`);
          const refCell = r.cells[4] || '';
          validateRefsInText(refCell, r.lineNo, `§${key} (${acId} Ref)`);
          if (/\bAS-\d+\b/.test(stripCrossDocRefs(refCell))) {
            report.warn(r.lineNo, 'AS_IN_AC_REF', `§${key} (${acId} Ref): Tránh gắn AS-xx trực tiếp vào Ref của AC đã kiểm chứng độc lập (nguy cơ block oan Automation).`);
          }
          if (isFlowSpec) {
            validateCrossDocIds(refCell, r.lineNo, `Flow §${key} (${acId} Ref)`, true);
          }
        }
      }
      continue;
    }

    // Full-text scan for remaining sections (§1, §1.1, §1.3, §2, §3, §4.x, §5, §6, §A, §B, §C)
    const definingSections = new Set(['3', '4', '4.1', '4.2', '5', '6', 'B', 'C', 'C.1', 'C.2']);
    const isDefiningTableSec = !isFlowSpec && (definingSections.has(key) || key.startsWith('4.1'));
    const checkCrossDocInSec = !isFlowSpec && (key === 'B' || key === 'C' || key === 'C.1' || key === 'C.2');

    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      const cells = splitTableRow(item.text);
      if (cells) {
        if (isSeparatorRow(cells) || isEmptyReviewedRow(cells)) continue;
        if (['ID', 'FLD', 'Mục', 'Hành vi', 'Hành vi / Thành phần', 'Param', 'Param / Mode', 'Trigger', 'Từ trạng thái', 'Loại', 'Role'].includes(cells[0])) continue;
        const startCol = isDefiningTableSec ? 1 : 0;
        for (let ci = startCol; ci < cells.length; ci += 1) {
          validateRefsInText(cells[ci] || '', item.lineNo, `§${key} (${cells[0]})`);
          if (checkCrossDocInSec) {
            validateCrossDocIds(cells[ci] || '', item.lineNo, `§${key} (${cells[0]})`, false);
          }
        }
      } else {
        validateRefsInText(item.text, item.lineNo, `§${key}`);
        if (checkCrossDocInSec) {
          validateCrossDocIds(item.text, item.lineNo, `§${key}`, false);
        }
      }
    }
  }

  // 4b. Anti-Specification-Lock-in check (both Kịch bản col 2 and Ref col 5)
  for (const chk of acLockinChecks) {
    const combinedAcText = `${chk.text} ${chk.refText || ''}`;
    const obsRefs = [...stripCrossDocRefs(combinedAcText).matchAll(/\b(OBS-\d+)\b/g)].map((m) => m[1]);
    for (const obsId of new Set(obsRefs)) {
      const issue = issues.get(obsId);
      if (issue && issue.type === 'OBS-Anomaly' && issue.status !== 'Resolved') {
        report.error(
          chk.lineNo,
          'AC_ANOMALY_LOCKIN',
          `${chk.acId}: Không được chốt hành vi nghi bug "${obsId}" (OBS-Anomaly, ${issue.status}) vào nội dung Then/Kịch bản hoặc Ref của AC — hãy giữ AC chỉ mô tả hành vi chuẩn và ghi nghi bug tại §4.1/§8.`,
        );
      }
    }
  }

  // 4c. Technical & DOM Companion File Validation
  let hasDomCompanion = false;
  let hasDomApiSection = false;
  let hasDomApiHeading = false;
  let hasListScopeHook = false;
  let hasSection42Hook = false;
  let domDefinedTechIds = new Set();
  let domDepletingEntries = [];
  if (!isFlowSpec && domCompanionEntry) {
    const rawDomVal = (domCompanionEntry.value || '').trim();
    if (rawDomVal && !/^[-—]+$/.test(rawDomVal)) {
      const domPath = resolveDomCompanionPath(filePath, rawDomVal);
      if (!domPath || !fs.existsSync(domPath)) {
        report.error(
          domCompanionEntry.lineNo,
          'DOM_COMPANION_MISSING',
          `§0 DOM Companion trỏ tới "${rawDomVal}" nhưng không tìm thấy file tại ${domPath ? path.relative(process.cwd(), domPath) : rawDomVal}.`,
        );
      } else {
        report.domCompanionPath = domPath;
        const domRes = lintDomCompanionFile(domPath, report, definedIds, fld42IdSet, coveredDomRefs, issues);
        hasDomCompanion = domRes.hasDomHooksTable;
        hasDomApiSection = domRes.hasDomApiSection;
        hasDomApiHeading = domRes.hasDomApiHeading;
        domDefinedTechIds = domRes.definedTechIds;
        domDepletingEntries = domRes.depletingEntries;
        if (domRes.hasListScopeHook) hasListScopeHook = true;
        if (domRes.hasSection42Hook) hasSection42Hook = true;
      }
    }
  }

  // Verify any TECH-xx referenced in Open Issues (§8/§5) exists in DOM Companion Mục 4
  if (hasDomCompanion) {
    for (const sec of sections) {
      if (!isOpenIssuesSection(sec)) continue;
      for (const item of sec.lines) {
        if (item.inCodeBlock) continue;
        for (const m of item.text.matchAll(/\b(TECH-\d+)\b/g)) {
          if (!domDefinedTechIds.has(m[1])) {
            report.warn(
              item.lineNo,
              'BROKEN_TECH_REF',
              `§${getSectionKey(sec.title)}: Tham chiếu "${m[1]}" không tồn tại trong Mục 4 (DOM Hygiene) của DOM Companion.`,
            );
          }
        }
      }
    }
  }

  // Verify every [DOM-only] ID is tracked by an AS-xx or OBS-xx
  if (domOnlyIds.size > 0) {
    const trackedIssueTargets = new Set();
    for (const info of issues.values()) {
      for (const hit of extractImpactedIdsWithScope(info.impact)) {
        trackedIssueTargets.add(hit.targetId);
      }
    }
    for (const domOnlyId of domOnlyIds) {
      const meta = definedIds.get(domOnlyId);
      if (!meta || meta.deprecated) continue;
      const hasInlineTracker = /\b(?:AS|OBS)-\d+\b/.test(meta.rawText || '');
      if (!hasInlineTracker && !trackedIssueTargets.has(domOnlyId)) {
        report.warn(
          meta.lineNo,
          'DOM_ONLY_UNTRACKED',
          `${domOnlyId} gắn nhãn "[DOM-only]" nhưng chưa đi kèm mã "AS-xx" hoặc "OBS-xx" trong §8 để theo dõi kiểm chứng runtime.`,
        );
      }
    }
  }

  // Coverage checks: §4.1 Region Split (>= 12 FLDs), Dual Size Budget, DOM Companion & API Section
  if (!isFlowSpec && fld41Numbers.length >= 12) {
    if (fld41Subsections.size < 2) {
      report.warn(
        fld41Numbers[0].lineNo,
        'REGION_SPLIT',
        `§4.1 có ${fld41Numbers.length} FLD (≥ 12) nhưng chưa tách thành các tiểu mục vùng giao diện 4.1.1, 4.1.2... theo thứ tự từ trên xuống.`,
      );
    }
    const sec4 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '4');
    const sec4Text = sec4 ? sec4.lines.map((l) => l.text).join('\n') : '';
    if (!/Bản đồ vùng UI|UI Region Map/i.test(sec4Text)) {
      report.warn(
        sec4 ? sec4.startLine : fld41Numbers[0].lineNo,
        'REGION_SPLIT',
        `§4 có ${fld41Numbers.length} FLD (≥ 12) — cần có khối "Bản đồ vùng UI" gọn ở đầu §4 để Manual QA dễ định vị.`,
      );
    }
  }

  if (!isFlowSpec) {
    const byteSize = Buffer.byteLength(content, 'utf8');
    if (lines.length > SIZE_BUDGET_LINES || byteSize > SIZE_BUDGET_BYTES || fld41Numbers.length > SIZE_BUDGET_FLDS) {
      const kb = (byteSize / 1024).toFixed(1);
      report.warn(
        1,
        'SIZE_BUDGET',
        `Spec ${templateVersion} vượt Dual Size Budget (${lines.length} dòng / ${kb} KB / ${fld41Numbers.length} FLD ở §4.1; ngưỡng ≤ ${SIZE_BUDGET_LINES} dòng, ≤ ${(SIZE_BUDGET_BYTES / 1024).toFixed(0)} KB, ≤ ${SIZE_BUDGET_FLDS} nhóm FLD) — hãy cắt lặp, chuyển kỹ thuật sang _dom/ hoặc tách Feature Slice (§1.4).`,
      );
    }
  }

  if (!isFlowSpec && hasInteractiveEventAction && hasDomCompanion && hasDomApiHeading && !hasDomApiSection && report.screenTier === 'Tier 1 (Core)') {
    report.warn(1, 'DOM_COMPANION_API_MISSING', 'Spec Tier 1 có thao tác Submit/Mutation nhưng Mục 3 "API / Network & Mutation Repeatability" của DOM Companion đang trống.');
  }

  if (!isFlowSpec && interactiveFldIds.size > 0) {
    if (!hasDomCompanion && report.screenTier === 'Tier 1 (Core)') {
      report.warn(1, 'MISSING_DOM_COMPANION', 'Screen Tier là "Tier 1 (Core)" nhưng chưa khai báo file DOM Companion (_dom/<slug>-dom.md) ở §0.');
    }
    if (hasDomCompanion) {
      const missingDom = [];
      let firstMissingLine = 1;
      for (const [fldId, info] of interactiveFldIds.entries()) {
        if (!coveredDomRefs.has(fldId)) {
          if (missingDom.length === 0) firstMissingLine = info.lineNo;
          missingDom.push(fldId);
        }
      }
      if (missingDom.length > 0) {
        report.warn(firstMissingLine, 'DOM_COVERAGE', `DOM Companion chưa bao phủ các interactive FLD ở §4.1: ${missingDom.join(', ')}.`);
      }

      if (report.screenTier === 'Tier 1 (Core)') {
        const activeStIds = [...definedIds.entries()].filter(([id, m]) => /^ST-\d+$/.test(id) && !m.deprecated).map(([id]) => id);
        const activeMsgIds = [...definedIds.entries()].filter(([id, m]) => /^MSG-\d+$/.test(id) && !m.deprecated).map(([id]) => id);
        const coveredStCount = [...coveredDomRefs].filter((id) => /^ST-\d+$/.test(id)).length;
        const coveredMsgCount = [...coveredDomRefs].filter((id) => /^MSG-\d+$/.test(id)).length;
        if (activeStIds.length >= 3 && coveredStCount < 2) {
          report.warn(1, 'DOM_STATE_MSG_COVERAGE', `DOM Companion (Tier 1) mới phủ ${coveredStCount}/${activeStIds.length} ST-xx — nên bổ sung locator cho các trạng thái UI chính.`);
        }
        if (activeMsgIds.length >= 2 && coveredMsgCount === 0) {
          report.warn(1, 'DOM_STATE_MSG_COVERAGE', `DOM Companion (Tier 1) chưa phủ MSG-xx container nào (${activeMsgIds.length} MSG ở §6) — nên bổ sung locator cho các vùng hiển thị thông báo chính.`);
        }
        if (fld42Numbers.length > 0) {
          const missingParts = [];
          if (isRepeatingListScreen && !hasListScopeHook) {
            missingParts.push('Container/Card Scope (SCOPE-01 / LIST-ITEM)');
          }
          if (!hasSection42Hook) {
            missingParts.push('Read-Only Assertion Hook cho cột §4.2');
          }
          if (missingParts.length > 0) {
            report.warn(1, 'DOM_LIST_SCOPE', `DOM Companion (Tier 1 có §4.2) thiếu ${missingParts.join(' và ')} — cần bổ sung để tránh Playwright Strict Mode Violation và phục vụ assert vùng dữ liệu chỉ đọc.`);
          }
        }
      }
    }
  }

  // 5. Inline [OBS-xx] Check
  const bodyWithoutOpenIssues = sections
    .filter((s) => !isOpenIssuesSection(s))
    .map((s) => s.lines.map((l) => l.text).join('\n'))
    .join('\n');

  for (const [obsId, info] of issues.entries()) {
    if (!obsId.startsWith('OBS-')) continue;
    const inlineRegex = new RegExp(`\\[${obsId}\\]`);
    const hasInline = inlineRegex.test(bodyWithoutOpenIssues);
    const targetHits = extractImpactedIdsWithScope(info.impact);
    const hasSpecificTargetId = targetHits.length > 0;

    if (!hasInline) {
      if (info.type === 'OBS-Anomaly' && hasSpecificTargetId) {
        report.error(info.lineNo, 'OBS_INLINE', `§${info.sectionKey} (${obsId} — OBS-Anomaly) ảnh hưởng tới ID cụ thể (${info.impact}) nhưng chưa gắn tag inline "[${obsId}]" tại dòng tương ứng.`);
      } else if (info.type === 'OBS-Anomaly') {
        report.warn(info.lineNo, 'OBS_INLINE', `§${info.sectionKey} (${obsId} — OBS-Anomaly cấp trang/mục con) chưa gắn tag inline "[${obsId}]" trong thân tài liệu.`);
      } else if (info.type === 'OBS-Legacy') {
        report.warn(info.lineNo, 'OBS_INLINE', `§${info.sectionKey} (${obsId} — OBS-Legacy) nên gắn tag inline "[${obsId}]" tại dòng liên quan để Tester dễ nhận diện.`);
      }
    } else if (info.type === 'OBS-Anomaly' && hasSpecificTargetId) {
      const entityTargets = targetHits
        .map((h) => h.targetId)
        .filter((tid) => /^(?:ST|FLD|BR|MSG|DL|OUT|CALC)-\d+$/.test(tid) && definedIds.has(tid) && !definedIds.get(tid).deprecated);
      const missingOnTargets = entityTargets.filter((tid) => !inlineRegex.test(definedIds.get(tid).rawText || ''));
      if (entityTargets.length > 0 && missingOnTargets.length === entityTargets.length) {
        report.error(
          info.lineNo,
          'OBS_INLINE',
          `§${info.sectionKey} (${obsId} — OBS-Anomaly) khai báo ảnh hưởng tới ${entityTargets.join(', ')} nhưng tag "[${obsId}]" không nằm trên dòng của các ID này.`,
        );
      } else if (missingOnTargets.length > 0) {
        report.warn(
          info.lineNo,
          'OBS_INLINE',
          `§${info.sectionKey} (${obsId} — OBS-Anomaly) chưa gắn tag inline "[${obsId}]" tại dòng của: ${missingOnTargets.join(', ')}.`,
        );
      }
    }
  }

  // 6. Optional Test Case Cross-Check (--with-tc / --with-tc-if-present)
  if (options.withTc || options.withTcIfPresent) {
    const tcPath = resolveTestcasePath(filePath);
    if (tcPath && fs.existsSync(tcPath)) {
      lintTestcaseAgainstSpec(tcPath, report, issues, definedIds, domOnlyIds, domDepletingEntries);
    } else if (options.withTc) {
      report.warn(1, 'TC_MISSING', `Không tìm thấy file Test Case tương ứng để đối chiếu (${tcPath || 'N/A'}).`);
    }
  }

  return { report, skippedLegacy: false };
}

function resolveDomCompanionPath(specPath, rawVal) {
  const mdLink = rawVal.match(/\[[^\]]*\]\(([^)]+)\)/);
  const target = (mdLink ? mdLink[1] : rawVal).replace(/`/g, '').trim();
  if (!target || /^https?:\/\//i.test(target)) return null;
  return path.resolve(path.dirname(specPath), target);
}

function lintDomCompanionFile(domPath, specReport, definedIds, fld42IdSet, coveredDomRefs, issues = new Map()) {
  const domBase = path.basename(domPath);
  const content = fs.readFileSync(domPath, 'utf8');
  const { lines, sections } = parseMarkdownStructure(content);
  const prefixedReport = {
    error(lineNo, code, msg) {
      specReport.error(lineNo, code, `[${domBase}] ${msg}`);
    },
    warn(lineNo, code, msg) {
      specReport.warn(lineNo, code, `[${domBase}] ${msg}`);
    },
  };

  checkPlaceholdersAndHints(lines, prefixedReport);
  checkDataPrivacy(lines, prefixedReport);

  const definedScopes = new Set();
  const definedTechIds = new Set();
  const domReferencedTechIds = [];
  const depletingEntries = [];
  const domSec4ObsRefs = new Set();
  const presentDomSectionKeys = new Set();
  let hasDomHooksTable = false;
  let hasListScopeHook = false;
  let hasSection42Hook = false;
  let hasDomApiSection = false;
  let verifiedSpecRef = false;

  function validateDomTextRefs(text, lineNo, secLabel, recordTechRef = false) {
    const cleaned = stripCrossDocRefs(text || '');
    for (const m of cleaned.matchAll(ID_TOKEN_REGEX)) {
      const refId = m[1];
      if (refId.startsWith('SCOPE-')) {
        if (!definedScopes.has(refId)) {
          prefixedReport.error(lineNo, 'DOM_BROKEN_REF', `${secLabel}: "${refId}" chưa khai báo ở Mục 1.`);
        }
        continue;
      }
      if (!definedIds.has(refId)) {
        prefixedReport.error(lineNo, 'DOM_BROKEN_REF', `${secLabel}: Tham chiếu "${refId}" không tồn tại trong Spec chính.`);
      } else if (definedIds.get(refId).deprecated) {
        prefixedReport.error(lineNo, 'DOM_DEPRECATED_REF', `${secLabel}: Tham chiếu "${refId}" đã Deprecated trong Spec chính.`);
      }
    }
    if (recordTechRef) {
      for (const tm of cleaned.matchAll(/\b(TECH-\d+)\b/g)) {
        domReferencedTechIds.push({ tid: tm[1], lineNo, secLabel });
      }
    }
  }

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (sec.level === 2 && key) presentDomSectionKeys.add(key);

    for (const tbl of extractTables(sec.lines)) {
      for (const bad of tbl.malformedRows) {
        prefixedReport.error(bad.lineNo, 'TABLE_COLS', `Số cột bảng Markdown không khớp (có ${bad.got}, header ${bad.expected}).`);
      }
      for (const r of tbl.rows) {
        for (const cell of r.cells) {
          if (/^`?N\/A`?$/i.test(cell.trim())) {
            prefixedReport.error(r.lineNo, 'NA_FORBIDDEN', 'Cấm ghi "N/A" trong DOM Companion.');
          }
        }
      }

      if (sec.level <= 1 && !verifiedSpecRef) {
        for (const r of tbl.rows) {
          if (/Spec tham chiếu/i.test(r.cells[0] || '')) {
            verifiedSpecRef = true;
            const refVal = r.cells[1] || '';
            if (specReport.docId && !refVal.includes(specReport.docId)) {
              prefixedReport.error(r.lineNo, 'DOM_SPEC_ID_MISMATCH', `Dòng "Spec tham chiếu" không khớp Mã tài liệu "${specReport.docId}" của Spec chính.`);
            }
            const backLinkMatch = refVal.match(/\[[^\]]*\]\(([^)#]+)(?:#[^)]*)?\)/);
            if (backLinkMatch) {
              const backHref = backLinkMatch[1].trim();
              if (backHref && !/^(?:https?:|mailto:|#)/i.test(backHref)) {
                const resolvedBack = path.resolve(path.dirname(domPath), backHref);
                if (!fs.existsSync(resolvedBack)) {
                  prefixedReport.error(r.lineNo, 'DOM_SPEC_LINK_BROKEN', `Liên kết "Spec tham chiếu" ("${backHref}") không tìm thấy file.`);
                } else if (path.resolve(specReport.filePath) !== resolvedBack) {
                  prefixedReport.error(r.lineNo, 'DOM_SPEC_LINK_BROKEN', `Liên kết "Spec tham chiếu" ("${backHref}") không trỏ đúng về Spec chính (${path.basename(specReport.filePath)}).`);
                }
              }
            }
          }
        }
      }

      if (key === '1') {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const sid = (r.cells[0] || '').replace(/`/g, '').trim();
          if (/^SCOPE-\d+$/.test(sid)) {
            if (definedScopes.has(sid)) {
              prefixedReport.error(r.lineNo, 'DUP_SCOPE_ID', `Mục 1: Trùng mã "${sid}".`);
            }
            definedScopes.add(sid);
            if (/LIST-ITEM|CARD|ROW|ITEM|THẺ|DÒNG|HÀNG|PHẦN TỬ LẶP|TỪNG TÁC PHẨM/i.test(r.cells[1] || '')) {
              hasListScopeHook = true;
            }
          }
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const sid = (r.cells[0] || '').replace(/`/g, '').trim();
          for (let ci = 1; ci < r.cells.length; ci += 1) {
            validateDomTextRefs(r.cells[ci], r.lineNo, `Mục 1 (${sid || 'row'})`, true);
          }
        }
      } else if (key === '2') {
        hasDomHooksTable = true;
        if (tbl.expectedCols < 5) {
          prefixedReport.warn(tbl.startLine, 'DOM_COMPANION_COLS', `Mục 2 DOM Companion cần đủ 5 cột Automation-Ready (hiện có ${tbl.expectedCols}).`);
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const refCell = (r.cells[0] || '').replace(/`/g, '').trim();
          const leadingTokens = /^(?:SCOPE|FLD|ST|MSG)-\d+/.test(refCell)
            ? [...refCell.replace(/\([^)]*\)/g, '').matchAll(/\b((?:SCOPE|FLD|ST|MSG)-\d+)\b/g)].map((m) => m[1])
            : [];
          if (refCell && leadingTokens.length === 0) {
            prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: Cột Ref "${refCell}" phải bắt đầu bằng mã hợp lệ (FLD-xx, ST-xx, MSG-xx hoặc SCOPE-xx).`);
          }
          for (const refId of leadingTokens) {
            if (refId.startsWith('SCOPE-')) {
              if (!definedScopes.has(refId)) {
                prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" chưa khai báo ở Mục 1 (Container & Scope Hooks).`);
              }
              coveredDomRefs.add(refId);
            } else {
              const def = definedIds.get(refId);
              const expectedPrefix = refId.startsWith('FLD-') ? '4' : refId.startsWith('ST-') ? '3' : '6';
              if (!def || !def.sectionKey.startsWith(expectedPrefix)) {
                prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" không tồn tại trong §${expectedPrefix} của Spec chính.`);
              } else if (def.deprecated) {
                prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" đã Deprecated trong §${expectedPrefix} của Spec chính.`);
              } else {
                coveredDomRefs.add(refId);
                if (fld42IdSet.has(refId)) hasSection42Hook = true;
              }
            }
          }
          for (let ci = 1; ci < r.cells.length; ci += 1) {
            validateDomTextRefs(r.cells[ci], r.lineNo, `Mục 2 (${refCell})`, true);
          }
        }
      } else if (key === '3') {
        if (/API|Network|Repeatability|Event/i.test(sec.title) && tbl.rows.some((r) => !isEmptyReviewedRow(r.cells) && r.cells[0] !== '-')) {
          hasDomApiSection = true;
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          validateDomTextRefs(r.raw, r.lineNo, 'Mục 3', true);
          const repeatCell = r.cells[4] || '';
          if (r.cells.length >= 5 && !VALID_REPEATABILITY_REGEX.test(repeatCell)) {
            prefixedReport.warn(
              r.lineNo,
              'DOM_REPEATABILITY_ENUM',
              'Mục 3: Cột "Tác động dữ liệu & Repeatability" phải chứa đúng 1 giá trị chuẩn (Read-Only, Reversible, Self-Seeded hoặc Irreversible-Depleting).',
            );
          }
          if (/\bIrreversible-Depleting\b/.test(repeatCell)) {
            const triggerIds = [...(r.cells[0] || '').matchAll(/\b(FLD-\d+)\b/g)].map((m) => m[1]);
            const outcomeIds = [...(r.cells[1] || '').matchAll(/\b((?:ST|MSG)-\d+)\b/g)].map((m) => m[1]);
            if (triggerIds.length > 0) {
              depletingEntries.push({ triggerIds: new Set(triggerIds), outcomeIds: new Set(outcomeIds), lineNo: r.lineNo });
            }
          }
        }
      } else if (key === '4') {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          validateDomTextRefs(r.raw, r.lineNo, `Mục 4 (${r.cells[0] || 'row'})`);
          if (/Dev Root-Cause|OBS-xx/i.test(r.cells[0] || '')) {
            for (const m of (r.cells[1] || '').matchAll(/\b(OBS-\d+)\b/g)) {
              domSec4ObsRefs.add(m[1]);
            }
          }
          if (/DOM Hygiene|Technical Anomalies/i.test(r.cells[0] || '')) {
            const bullets = (r.cells[1] || '').split(/<br\s*\/?>|\r?\n/i);
            for (const bullet of bullets) {
              const trimmed = bullet.trim();
              if (!trimmed) continue;
              const leadMatch = trimmed.match(/^(?:[-*•]\s*)?`?(TECH-\d+)`?/);
              if (leadMatch) {
                const tid = leadMatch[1];
                if (definedTechIds.has(tid)) {
                  prefixedReport.error(r.lineNo, 'DUP_TECH_ID', `Mục 4: Trùng mã "${tid}" trong DOM Hygiene.`);
                }
                definedTechIds.add(tid);
              } else {
                for (const m of trimmed.matchAll(/\b(TECH-\d+)\b/g)) {
                  definedTechIds.add(m[1]);
                }
              }
            }
          }
        }
      }
    }
  }

  // Verify TECH-xx referenced inside DOM Companion Mục 1–3 exist in Mục 4
  for (const ref of domReferencedTechIds) {
    if (!definedTechIds.has(ref.tid)) {
      prefixedReport.warn(ref.lineNo, 'DOM_BROKEN_TECH_REF', `${ref.secLabel}: Tham chiếu "${ref.tid}" chưa được khai báo trong Mục 4 (DOM Hygiene).`);
    }
  }

  // Verify required sections (1, 2, 3, 4) & OBS-Anomaly mapping for every existing DOM Companion (Tier 1 & Tier 2)
  const missingDomSecs = ['1', '2', '3', '4'].filter((k) => !presentDomSectionKeys.has(k));
  if (missingDomSecs.length > 0) {
    prefixedReport.warn(1, 'DOM_SECTION_MISSING', `DOM Companion thiếu Mục bắt buộc: ${missingDomSecs.map((k) => `Mục ${k}`).join(', ')}.`);
  }
  const missingDevObs = [];
  for (const [id, info] of issues.entries()) {
    if (info.type === 'OBS-Anomaly' && info.status !== 'Resolved' && !domSec4ObsRefs.has(id)) {
      missingDevObs.push(id);
    }
  }
  if (missingDevObs.length > 0) {
    prefixedReport.warn(1, 'DOM_DEV_NOTES_MISSING', `Mục 4 (Dev Root-Cause) chưa ánh xạ các OBS-Anomaly đang mở trong Spec: ${missingDevObs.join(', ')}.`);
  }

  return {
    hasDomHooksTable,
    hasListScopeHook,
    hasSection42Hook,
    hasDomApiSection,
    hasDomApiHeading: presentDomSectionKeys.has('3'),
    definedTechIds,
    depletingEntries,
  };
}

function extractImpactedIdsWithScope(impactText) {
  const cleaned = stripCrossDocRefs(impactText || '');
  const results = [];
  for (const m of cleaned.matchAll(ID_TOKEN_REGEX)) {
    const targetId = m[1];
    const endIdx = (m.index || 0) + m[0].length;
    const after = cleaned.slice(endIdx);
    const scopeMatch = after.match(/^\s*`?\s*\(([^)]+)\)/);
    results.push({
      targetId,
      scoped: Boolean(scopeMatch),
      scopeNote: scopeMatch ? scopeMatch[1].trim() : null,
    });
  }
  return results;
}

function resolveTestcasePath(specPath) {
  const dir = path.dirname(specPath);
  const base = path.basename(specPath);
  const tcFileName = base.replace(/-spec\.md$/, '-testcases.md');
  if (tcFileName === base) return null;

  const specsRoot = findSpecsRoot(specPath);
  const baseSpecsDir = specsRoot || (path.basename(dir) === '_shared' ? path.dirname(dir) : dir);
  const siblingPath = path.resolve(baseSpecsDir, '../testcases', tcFileName);
  if (fs.existsSync(siblingPath)) return siblingPath;
  const sameDirPath = path.resolve(dir, tcFileName);
  if (fs.existsSync(sameDirPath)) return sameDirPath;
  return siblingPath;
}

function hasExplicitMockOrSeed(note) {
  const segments = String(note || '').split(/<br\s*\/?>|[;.\n—]/i);
  for (const seg of segments) {
    if (!/\b(?:mock|seed)\b/i.test(seg)) continue;
    if (/(?:không|chưa|chẳng|\bno\b|\bwithout\b)/i.test(seg)) continue;
    return true;
  }
  return false;
}

function lintTestcaseAgainstSpec(tcPath, specReport, issues, definedIds = new Map(), domOnlyIds = new Set(), domDepletingEntries = []) {
  const tcContent = fs.readFileSync(tcPath, 'utf8');
  const { sections } = parseMarkdownStructure(tcContent);

  const specRefLineMatch = tcContent.match(/\*\*Tài liệu Spec tham chiếu:\*\*\s*`?\[[^\]]*\]\(([^)#]+)(?:#[^)]*)?\)`?/);
  if (specRefLineMatch) {
    const specHref = specRefLineMatch[1].trim();
    if (specHref && !/^(?:https?:|mailto:|#)/i.test(specHref)) {
      const resolvedSpecFromTc = path.resolve(path.dirname(tcPath), specHref);
      if (!fs.existsSync(resolvedSpecFromTc)) {
        specReport.error(1, 'TC_SPEC_LINK_BROKEN', `[${path.basename(tcPath)}] Liên kết "Tài liệu Spec tham chiếu" ("${specHref}") không tìm thấy file.`);
      } else if (path.resolve(specReport.filePath) !== resolvedSpecFromTc) {
        specReport.error(1, 'TC_SPEC_LINK_BROKEN', `[${path.basename(tcPath)}] Liên kết "Tài liệu Spec tham chiếu" ("${specHref}") không trỏ đúng về Spec "${path.basename(specReport.filePath)}".`);
      }
    }
  }

  const sourceMatch = tcContent.match(/\*\*Spec Source:\*\*\s*`?([A-Z0-9-]+)@([^\s`(]+)\s*\(([^)]+)\)`?/);
  if (!sourceMatch) {
    specReport.error(1, 'TC_SPEC_SOURCE', `[${path.basename(tcPath)}] Thiếu dòng "**Spec Source:** \`<DOC_ID>@<SpecVersion> (<Status>)\`".`);
  } else {
    const [, tcDocId, tcSpecVer, tcStatus] = sourceMatch;
    if (specReport.docId && tcDocId !== specReport.docId) {
      specReport.error(1, 'TC_SPEC_SOURCE', `[${path.basename(tcPath)}] Spec Source Doc ID "${tcDocId}" không khớp với Spec "${specReport.docId}".`);
    }
    if (specReport.specVersion && tcSpecVer !== specReport.specVersion) {
      specReport.warn(1, 'TC_SPEC_DRIFT', `[${path.basename(tcPath)}] Test Case đang trỏ Spec v${tcSpecVer}, trong khi Spec hiện là v${specReport.specVersion}.`);
    }
    if (specReport.status && tcStatus !== specReport.status) {
      specReport.warn(1, 'TC_SPEC_DRIFT', `[${path.basename(tcPath)}] Spec Source ghi trạng thái "${tcStatus}", khác với Spec hiện tại "${specReport.status}".`);
    }
  }

  const tcSections = sections.filter((s) => {
    const k = getSectionKey(s.title);
    return k === '4' || (k && k.startsWith('4.'));
  });
  if (tcSections.length === 0) {
    specReport.error(1, 'TC_TABLE', `[${path.basename(tcPath)}] Không tìm thấy Mục 4 (Danh sách Test Cases).`);
    return;
  }

  const tcTables = [];
  for (const sec of tcSections) {
    tcTables.push(...extractTables(sec.lines));
  }
  if (tcTables.length === 0) {
    specReport.error(tcSections[0].startLine, 'TC_TABLE', `[${path.basename(tcPath)}] Không có bảng Test Case trong Mục 4.`);
    return;
  }

  const blockingIssues = new Map();
  const anomalyImpactedIds = new Map();
  for (const [id, info] of issues.entries()) {
    if ((info.type === 'OBS-Anomaly' || info.type === 'AS') && info.status !== 'Resolved') {
      blockingIssues.set(id, info);
      for (const hit of extractImpactedIdsWithScope(info.impact)) {
        if (!anomalyImpactedIds.has(hit.targetId)) anomalyImpactedIds.set(hit.targetId, []);
        anomalyImpactedIds.get(hit.targetId).push({
          issueId: id,
          type: info.type,
          status: info.status,
          scoped: hit.scoped,
          scopeNote: hit.scopeNote,
        });
      }
    }
  }

  const actualStats = {
    totalActive: 0,
    High: 0,
    Medium: 0,
    Low: 0,
    autoYes: 0,
    autoManual: 0,
    autoBlocked: 0,
    autoDeprecated: 0,
  };
  const activeSec4RowsText = [];
  const seenTcIds = new Map();
  const activeTcNotes = new Map();
  const usedClRefs = [];

  for (const tcTable of tcTables) {
    if (tcTable.expectedCols !== 9) {
      specReport.error(tcTable.startLine, 'TC_COLS', `[${path.basename(tcPath)}] Bảng Test Case phải có đúng 9 cột (hiện có ${tcTable.expectedCols}).`);
    }
    for (const bad of tcTable.malformedRows) {
      specReport.error(bad.lineNo, 'TABLE_COLS', `[${path.basename(tcPath)}] Số cột bảng Test Case không khớp (có ${bad.got}, cần ${tcTable.expectedCols}) — kiểm tra ký tự "|" chưa escape.`);
    }

    for (const row of tcTable.rows) {
      if (row.cells.length !== tcTable.expectedCols || row.cells.length < 9) continue;
      const tcId = (row.cells[0] || '').replace(/`/g, '').trim();
      const title = row.cells[1] || '';
      const precondition = row.cells[3] || '';
      const step = row.cells[5] || '';
      const expected = row.cells[6] || '';
      const priority = (row.cells[7] || '').replace(/\*\*/g, '').trim();
      const note = row.cells[8] || '';

      if (tcId && tcId !== '-') {
        if (seenTcIds.has(tcId)) {
          specReport.error(row.lineNo, 'TC_DUP_ID', `[${path.basename(tcPath)}] Trùng mã Test Case "${tcId}" (đã xuất hiện ở dòng ${seenTcIds.get(tcId)}).`);
        } else {
          seenTcIds.set(tcId, row.lineNo);
        }
      }

      const isDeprecated = /^\[Deprecated\]/i.test(title.trim()) || /Auto:\s*Deprecated\b/i.test(note);
      if (isDeprecated) {
        actualStats.autoDeprecated += 1;
        continue;
      }

      actualStats.totalActive += 1;
      if (tcId && tcId !== '-') {
        activeTcNotes.set(tcId, { note, lineNo: row.lineNo });
      }
      if (priority === 'High' || priority === 'Medium' || priority === 'Low') {
        actualStats[priority] += 1;
      } else {
        specReport.error(row.lineNo, 'TC_SCHEMA', `[${path.basename(tcPath)}] ${tcId}: Priority "${priority}" không hợp lệ (chỉ nhận: High, Medium, Low).`);
      }
      if (/Auto:\s*Yes\b/i.test(note)) actualStats.autoYes += 1;
      else if (/Auto:\s*Manual-Only\b/i.test(note)) actualStats.autoManual += 1;
      else if (/Auto:\s*Blocked\b/i.test(note)) actualStats.autoBlocked += 1;
      else {
        specReport.error(row.lineNo, 'TC_SCHEMA', `[${path.basename(tcPath)}] ${tcId}: Cột Note thiếu cờ hợp lệ "Auto: Yes | Manual-Only | Blocked | Deprecated".`);
      }

      activeSec4RowsText.push(row.raw);

      // Verify all Spec IDs referenced in Note exist in Spec & are not Deprecated
      if (definedIds.size > 0) {
        const allNoteRefs = new Set([...stripCrossDocRefs(note).matchAll(ID_TOKEN_REGEX)].map((m) => m[1]));
        for (const refId of allNoteRefs) {
          if (refId.startsWith('SCOPE-')) continue;
          if (!definedIds.has(refId)) {
            specReport.error(row.lineNo, 'TC_BROKEN_REF', `[${path.basename(tcPath)}] ${tcId}: Tham chiếu "${refId}" trong cột Note không tồn tại trong Spec.`);
          } else if (definedIds.get(refId).deprecated) {
            specReport.error(row.lineNo, 'TC_DEPRECATED_REF', `[${path.basename(tcPath)}] ${tcId}: Tham chiếu "${refId}" trong cột Note trỏ vào ID đã Deprecated trong Spec.`);
          }
        }
      }
      for (const clm of note.matchAll(/\[(CL-\d+)\]/g)) {
        usedClRefs.push({ tcId, clId: clm[1], lineNo: row.lineNo });
      }

      // Clean Business Layer check on Precondition, Step & Expected
      const tcTechHits = detectTechLeaks(`${precondition} | ${step} | ${expected}`);
      if (tcTechHits.length > 0) {
        specReport.warn(
          row.lineNo,
          'TC_TECH_LEAK',
          `[${path.basename(tcPath)}] ${tcId}: Phát hiện chi tiết kỹ thuật (${tcTechHits.slice(0, 3).join(', ')}) trong Precondition/Step/Expected — hãy dùng Label UI gốc cho Manual QA.`,
        );
      }

      const isAutoYes = /Auto:\s*Yes\b/i.test(note);
      if (!isAutoYes) continue;

      const directRefs = new Set([...note.matchAll(/\b((?:AS|OBS)-\d+)\b/g)].map((m) => m[1]));
      for (const refId of directRefs) {
        if (blockingIssues.has(refId)) {
          const issue = blockingIssues.get(refId);
          specReport.error(
            row.lineNo,
            'TC_AUTO_BLOCK',
            `[${path.basename(tcPath)}] ${tcId} đang đặt "Auto: Yes" nhưng phụ thuộc ${refId} (${issue.type}, ${issue.status}). Phải đặt "Auto: Blocked".`,
          );
        }
      }

      const specRefIds = new Set([...stripCrossDocRefs(note).matchAll(ID_TOKEN_REGEX)].map((m) => m[1]));

      // Check Irreversible-Depleting mutation actions accidentally set to Auto: Yes without explicit mock/seed
      if (domDepletingEntries.length > 0 && !hasExplicitMockOrSeed(note)) {
        for (const dep of domDepletingEntries) {
          const touchesTrigger = [...dep.triggerIds].some((id) => specRefIds.has(id));
          const touchesOutcome = dep.outcomeIds.size === 0 || [...dep.outcomeIds].some((id) => specRefIds.has(id));
          if (touchesTrigger && touchesOutcome) {
            specReport.warn(
              row.lineNo,
              'TC_DEPLETING_AUTO',
              `[${path.basename(tcPath)}] ${tcId} đang đặt "Auto: Yes" cho thao tác gắn "Irreversible-Depleting" (${[...dep.triggerIds].join(', ')}) mà không ghi chú mock/seed — nên đặt "Auto: Manual-Only (data-depleting)".`,
            );
            break;
          }
        }
      }

      for (const refId of specRefIds) {
        if (domOnlyIds.has(refId)) {
          const impacts = anomalyImpactedIds.get(refId) || [];
          const onlyScopedImpacts = impacts.length > 0 && impacts.every((h) => h.scoped);
          if (!onlyScopedImpacts) {
            specReport.error(
              row.lineNo,
              'TC_DOM_ONLY_BLOCK',
              `[${path.basename(tcPath)}] ${tcId} đang đặt "Auto: Yes" nhưng trỏ vào ${refId} mang nhãn "[DOM-only]" (chưa kiểm chứng thực tế). Phải đặt "Auto: Blocked ([CL-xx], dom-only)".`,
            );
          }
        }
        if (!anomalyImpactedIds.has(refId)) continue;
        for (const hit of anomalyImpactedIds.get(refId)) {
          if (directRefs.has(hit.issueId)) continue;
          if (hit.scoped) continue;
          const warnCode = hit.type === 'AS' ? 'TC_SUSPECT_AS_REF' : 'TC_SUSPECT_ANOMALY_REF';
          specReport.warn(
            row.lineNo,
            warnCode,
            `[${path.basename(tcPath)}] ${tcId} đặt "Auto: Yes" và trỏ vào ${refId} (đang có ${hit.issueId} — ${hit.type}, ${hit.status}). Hãy xác nhận TC này không phụ thuộc ${hit.issueId}; nếu có, đổi sang "Auto: Blocked".`,
          );
        }
      }
    }
  }

  // Verify Section 1 Statistics Table & Baseline Warning Banner match Section 4 & Spec Status
  const tcSec1 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '1');
  if (tcSec1) {
    const hasDraftWarning = tcSec1.lines.some((l) => />\s*\[!WARNING\]/i.test(l.text));
    if (specReport.status === 'Draft' || specReport.status === 'Reviewed') {
      if (!hasDraftWarning) {
        specReport.warn(tcSec1.startLine, 'TC_BASELINE_WARNING', `[${path.basename(tcPath)}] Spec đang ở trạng thái "${specReport.status}" (chưa chốt Approved-Baseline) nhưng Mục 1 thiếu block cảnh báo "> [!WARNING]".`);
      }
    } else if (specReport.status === 'Approved-Baseline' || specReport.status === 'Approved-Confirmed') {
      if (hasDraftWarning) {
        specReport.warn(tcSec1.startLine, 'TC_BASELINE_WARNING', `[${path.basename(tcPath)}] Spec đã đạt trạng thái "${specReport.status}" — hãy gỡ block cảnh báo "> [!WARNING]" cũ ở Mục 1.`);
      }
    }
    for (const tbl of extractTables(tcSec1.lines)) {
      for (const r of tbl.rows) {
        const label = (r.cells[0] || '').replace(/\*\*/g, '').trim();
        const countNum = Number((r.cells[1] || '').replace(/\*\*/g, '').trim());
        if (Number.isNaN(countNum)) continue;
        if (label === 'High' && countNum !== actualStats.High) {
          specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê High ghi ${countNum}, thực tế Mục 4 có ${actualStats.High}.`);
        } else if (label === 'Medium' && countNum !== actualStats.Medium) {
          specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Medium ghi ${countNum}, thực tế Mục 4 có ${actualStats.Medium}.`);
        } else if (label === 'Low' && countNum !== actualStats.Low) {
          specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Low ghi ${countNum}, thực tế Mục 4 có ${actualStats.Low}.`);
        } else if (/^Tổng cộng/i.test(label)) {
          if (countNum !== actualStats.totalActive) {
            specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Tổng cộng (Active) ghi ${countNum}, thực tế Mục 4 có ${actualStats.totalActive}.`);
          }
          const summaryCell = r.cells[2] || '';
          const pickNum = (m) => (m ? Number(m[1] ?? m[2]) : null);
          const yesNum = pickNum(summaryCell.match(/(?:(\d+)\s*`?Auto:\s*Yes`?|`?Auto:\s*Yes`?\s*:\s*(\d+))/i));
          const manualNum = pickNum(summaryCell.match(/(?:`?Manual-Only`?\s*:\s*(\d+)|(\d+)\s*`?Manual-Only`?)/i));
          const blockedNum = pickNum(summaryCell.match(/(?:`?Blocked`?\s*:\s*(\d+)|(\d+)\s*`?Blocked`?)/i));
          const depNum = pickNum(summaryCell.match(/(?:`?Deprecated`?\s*:\s*(\d+)|(\d+)\s*`?Deprecated`?)/i));
          if (yesNum !== null && yesNum !== actualStats.autoYes) {
            specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Auto: Yes ghi ${yesNum}, thực tế Mục 4 có ${actualStats.autoYes}.`);
          }
          if (manualNum !== null && manualNum !== actualStats.autoManual) {
            specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Manual-Only ghi ${manualNum}, thực tế Mục 4 có ${actualStats.autoManual}.`);
          }
          if (blockedNum !== null && blockedNum !== actualStats.autoBlocked) {
            specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Blocked ghi ${blockedNum}, thực tế Mục 4 có ${actualStats.autoBlocked}.`);
          }
          if (depNum !== null && depNum !== actualStats.autoDeprecated) {
            specReport.warn(r.lineNo, 'TC_STATS_MISMATCH', `[${path.basename(tcPath)}] Thống kê Deprecated ghi ${depNum}, thực tế Mục 4 có ${actualStats.autoDeprecated}.`);
          }
        }
      }
    }
  }

  // Verify Section 2 (Spec Coverage Matrix) & Section 3 ([CL-xx]) consistency against Section 4
  const TC_ID_TOKEN_REGEX = /\bTC-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+\b/g;

  const tcSec2 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '2');
  if (tcSec2) {
    for (const tbl of extractTables(tcSec2.lines)) {
      for (const r of tbl.rows) {
        if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
        const srcId = (r.cells[0] || '').replace(/`/g, '').trim();
        const isSingleAc = /^(?:E2E-)?AC-\d+$/.test(srcId);
        const mappedTcs = [...(r.cells[3] || '').matchAll(TC_ID_TOKEN_REGEX)].map((m) => m[0]);
        for (const mappedTcId of mappedTcs) {
          if (!seenTcIds.has(mappedTcId)) {
            specReport.error(r.lineNo, 'TC_MATRIX_BROKEN', `[${path.basename(tcPath)}] Mục 2 (${srcId}): Trỏ tới mã "${mappedTcId}" không tồn tại trong Mục 4.`);
          } else if (isSingleAc && activeTcNotes.has(mappedTcId)) {
            const targetNote = activeTcNotes.get(mappedTcId).note;
            const acRegex = new RegExp(`\\b${srcId}\\b`);
            if (!acRegex.test(targetNote)) {
              specReport.warn(r.lineNo, 'TC_MATRIX_SYNC', `[${path.basename(tcPath)}] Mục 2 ánh xạ "${srcId}" ➔ "${mappedTcId}" nhưng cột Note của "${mappedTcId}" ở Mục 4 chưa ghi "${srcId}".`);
            }
          }
        }
      }
    }
  }

  const tcSec3 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '3');
  const definedCls = new Set();
  if (tcSec3) {
    for (const item of tcSec3.lines) {
      if (item.inCodeBlock) continue;
      const clMatch = item.text.match(/^\s*[-*]\s+(?:\*\*)?\[(CL-\d+)\](?:\*\*)?/);
      if (clMatch) {
        definedCls.add(clMatch[1]);
        for (const m of item.text.matchAll(TC_ID_TOKEN_REGEX)) {
          if (!seenTcIds.has(m[0])) {
            specReport.error(item.lineNo, 'CL_BROKEN_TC', `[${path.basename(tcPath)}] Mục 3 (${clMatch[1]}): Trỏ tới mã "${m[0]}" không tồn tại trong Mục 4.`);
          }
        }
      }
    }
  }
  for (const ref of usedClRefs) {
    if (!definedCls.has(ref.clId)) {
      specReport.error(ref.lineNo, 'TC_BROKEN_CL', `[${path.basename(tcPath)}] ${ref.tcId}: Cột Note tham chiếu "[${ref.clId}]" chưa được khai báo ở Mục 3.`);
    }
  }

  // Coverage check: every active AC / E2E-AC / BR / MSG / DL / OUT / CALC in Spec must be referenced in active Section 4 rows
  const tcMentionedIds = new Set([...stripCrossDocRefs(activeSec4RowsText.join('\n')).matchAll(ID_TOKEN_REGEX)].map((m) => m[1]));
  const uncoveredSpecIds = [];
  for (const [id, meta] of definedIds.entries()) {
    if (meta.deprecated) continue;
    if (/^(?:E2E-AC|AC|BR|MSG|DL|OUT|CALC)-\d+$/.test(id)) {
      if (!tcMentionedIds.has(id)) {
        uncoveredSpecIds.push(id);
      }
    }
  }
  if (uncoveredSpecIds.length > 0) {
    specReport.warn(1, 'TC_COVERAGE', `[${path.basename(tcPath)}] Các mã Spec chưa được phủ trong các dòng Active của Mục 4 (Danh sách Test Cases): ${uncoveredSpecIds.join(', ')}.`);
  }
}

function generateIndexForDir(specsDir, defaultDirs) {
  if (!fs.existsSync(specsDir)) return false;
  const specFiles = walkMarkdownSpecs(specsDir);
  const { docIdMap, docIdLocations } = buildDynamicDocIdIndex([specsDir], specFiles, defaultDirs);
  const rows = [];

  for (const file of specFiles) {
    const { report, skippedLegacy } = lintSpecFile(file, {
      withTc: false,
      docIdMap,
      docIdLocations,
      checkCrossDocLinks: false,
      isExplicitFile: false,
    });
    const rel = `./${path.relative(specsDir, file).replace(/\\/g, '/')}`;
    if (skippedLegacy) {
      rows.push({
        docId: '— (Legacy)',
        title: report.title || path.basename(file, '.md'),
        specType: 'Legacy',
        tierDom: '—',
        version: '—',
        status: 'Legacy',
        issues: '—',
        link: `[${path.basename(file)}](${rel})`,
      });
    } else {
      const issueParts = [];
      if (report.openIssuesSummary['OBS-Anomaly'] > 0) issueParts.push(`Anomaly:${report.openIssuesSummary['OBS-Anomaly']}`);
      if (report.openIssuesSummary.AS > 0) issueParts.push(`AS:${report.openIssuesSummary.AS}`);
      if (report.openIssuesSummary['OBS-Legacy'] > 0) issueParts.push(`Legacy:${report.openIssuesSummary['OBS-Legacy']}`);

      const tierShort = report.screenTier === 'Tier 1 (Core)' ? 'T1' : report.screenTier === 'Tier 2 (Phụ trợ)' ? 'T2' : '—';
      let domBadge = '—';
      if (report.domCompanionPath && fs.existsSync(report.domCompanionPath)) {
        const domRel = `./${path.relative(specsDir, report.domCompanionPath).replace(/\\/g, '/')}`;
        domBadge = `[DOM](${domRel})`;
      }

      rows.push({
        docId: report.docId || '—',
        title: report.title || path.basename(file, '.md'),
        specType: report.specType || report.templateVersion,
        tierDom: `\`${tierShort}\` · ${domBadge}`,
        version: report.specVersion ? `${report.specVersion} (${report.templateVersion})` : report.templateVersion,
        status: report.status || '—',
        issues: issueParts.length > 0 ? issueParts.join(', ') : '0',
        link: `[${path.basename(file)}](${rel})`,
      });
    }
  }

  rows.sort((a, b) => a.docId.localeCompare(b.docId) || a.link.localeCompare(b.link));

  const md = [
    '# Danh Mục Đặc Tả Chức Năng (Spec Index)',
    '',
    '> File này được sinh tự động bởi `npm run spec:index` (`scripts/lint-specs.mjs --generate-index`).',
    '> Nếu xảy ra Git merge conflict trên file này, **không sửa tay** — chỉ cần chạy lại `npm run spec:index`.',
    '',
    '| Doc ID | Chức năng / Màn hình | Loại Spec | Tier / DOM | Version | Trạng thái | Open Issues | File |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| \`${r.docId}\` | ${r.title.replace(/\|/g, '\\|')} | ${r.specType} | ${r.tierDom} | ${r.version} | ${r.status} | ${r.issues} | ${r.link} |`),
    '',
  ].join('\n');

  const outPath = path.join(specsDir, 'INDEX.md');
  fs.writeFileSync(outPath, md, 'utf8');
  console.log(`INDEX generated: ${outPath} (${rows.length} specs)`);
  return true;
}

function main() {
  const args = process.argv.slice(2);
  const flags = {
    withTc: args.includes('--with-tc'),
    withTcIfPresent: args.includes('--with-tc-if-present'),
    strict: args.includes('--strict'),
    allowLegacy: args.includes('--allow-legacy'),
    generateIndex: args.includes('--generate-index'),
  };
  const targets = args.filter((a) => !a.startsWith('--'));
  const defaultDirs = discoverDefaultSpecDirs();

  if (flags.generateIndex) {
    const dirs = targets.length > 0 ? targets : defaultDirs;
    let generated = 0;
    for (const dir of dirs) {
      if (targets.length > 0 && !fs.existsSync(dir)) {
        console.error(`[ERROR] Đường dẫn không tồn tại: ${dir}`);
        process.exit(1);
      }
      if (generateIndexForDir(dir, defaultDirs)) generated += 1;
    }
    if (generated === 0) {
      console.error('[ERROR] Không tìm thấy thư mục docs/specs nào để tạo INDEX.md.');
      process.exit(1);
    }
    process.exit(0);
  }

  const explicitFileSet = new Set();
  if (targets.length > 0) {
    for (const t of targets) {
      if (!fs.existsSync(t)) {
        console.error(`[ERROR] Đường dẫn không tồn tại: ${t}`);
        process.exit(1);
      }
      if (fs.statSync(t).isFile()) {
        explicitFileSet.add(path.resolve(t));
      }
    }
  }

  const scanTargets = targets.length > 0 ? targets : defaultDirs;
  const hasDirectoryTarget = scanTargets.some((t) => fs.existsSync(t) && fs.statSync(t).isDirectory());
  const files = [];
  for (const t of scanTargets) {
    files.push(...walkMarkdownSpecs(t));
  }

  if (files.length === 0) {
    if (targets.length > 0) {
      console.error('[ERROR] Không tìm thấy file Spec nào tại đường dẫn đã chỉ định.');
      process.exit(1);
    }
    console.log('Không tìm thấy file Spec nào trong dự án.');
    process.exit(0);
  }

  const { docIdMap, docIdLocations } = buildDynamicDocIdIndex(scanTargets, files, defaultDirs);

  let totalErrors = 0;
  let totalWarnings = 0;
  let checkedStandard = 0;
  let skippedLegacyCount = 0;

  for (const file of files) {
    const isExplicitFile = explicitFileSet.has(path.resolve(file));
    const { report, skippedLegacy } = lintSpecFile(file, {
      ...flags,
      docIdMap,
      docIdLocations,
      checkCrossDocLinks: hasDirectoryTarget,
      isExplicitFile,
    });
    if (skippedLegacy) {
      skippedLegacyCount += 1;
      console.log(`SKIP (legacy) ${file}`);
      continue;
    }
    checkedStandard += 1;
    totalErrors += report.errors.length;
    totalWarnings += report.warnings.length;

    const statusIcon = report.errors.length > 0 ? 'FAIL' : report.warnings.length > 0 ? 'WARN' : 'PASS';
    console.log(`${statusIcon} (${report.templateVersion}) ${file}`);
    for (const err of report.errors) {
      console.log(`  [ERROR] L${err.lineNo} (${err.code}): ${err.msg}`);
    }
    for (const warn of report.warnings) {
      console.log(`  [WARN]  L${warn.lineNo} (${warn.code}): ${warn.msg}`);
    }
  }

  console.log('');
  console.log(`Summary: ${checkedStandard} spec(s) checked, ${skippedLegacyCount} legacy skipped, ${totalErrors} error(s), ${totalWarnings} warning(s).`);

  if (totalErrors > 0 || (flags.strict && totalWarnings > 0)) {
    process.exit(1);
  }
  process.exit(0);
}

main();
