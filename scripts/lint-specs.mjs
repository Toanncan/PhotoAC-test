#!/usr/bin/env node
/**
 * Spec v2.1 / v2.2 / v2.3 / v2.4 Linter & INDEX.md Generator
 *
 * Usage:
 *   node scripts/lint-specs.mjs [file-or-dir ...] [--with-tc] [--strict] [--allow-legacy]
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
const VALID_MSG_TYPES = new Set(['Inline', 'Toast', 'Modal', 'Confirm', 'Success', 'Native']);
const VALID_MSG_SOURCES = new Set(['Client', 'Server', 'Client/Server']);
const VALID_AC_TYPES = new Set(['Happy Path', 'Auth', 'State', 'Resilience', 'Cross-Screen', 'Edge']);
const VALID_AC_PRIORITIES = new Set(['High', 'Medium', 'Low']);

const REQUIRED_DOC_CONTROL_KEYS = [
  'Mã tài liệu',
  'Template version',
  'Spec version',
  'Loại Spec',
  'Trạng thái',
  'Site & Locale',
  'Môi trường & Host',
  'Build/Version',
  'Thiết bị / Browser / Viewport',
  'Khảo sát (Người, ngày)',
  'Review (Người, ngày)',
  'Duyệt (Người, ngày)',
  'Dev confirm (Người, ngày)',
  'Tham chiếu requirement',
];

const REQUIRED_DOC_CONTROL_KEYS_V23 = [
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

const V23_SIZE_BUDGET_LINES = 350;
const V23_SIZE_BUDGET_FLDS = 35;
// Adjusted for bilingual Vietnamese + Japanese UTF-8 (~1.28 bytes/char) so standard Tier 1 screens stay 1 Spec + 1 DOM without over-compression
const V24_SIZE_BUDGET_LINES = 280;
const V24_SIZE_BUDGET_BYTES = 38 * 1024;
const V24_SIZE_BUDGET_FLDS = 28;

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

const ID_TOKEN_REGEX = /\b(E2E-AC-\d+|SCOPE-\d+|ST-\d+|FLD-\d+|BR-\d+|MSG-\d+|ERR-\d+|AC-\d+|AS-\d+|OBS-\d+|DL-\d+|OP-\d+|OUT-\d+|CALC-\d+)\b/g;
const DOC_ID_REF_REGEX = /\b((?:SPEC|FLOW)-[A-Z0-9]+-[A-Z0-9-]+)\b/g;

function isModernSpecVersion(templateVersion) {
  return Boolean(templateVersion && /^v2\.[1-9]\d*(?:\.\d+)?$/i.test(templateVersion));
}

function isV22Plus(templateVersion) {
  return Boolean(templateVersion && /^v2\.[2-9]\d*(?:\.\d+)?$/i.test(templateVersion));
}

function isV23Plus(templateVersion) {
  return Boolean(templateVersion && /^v2\.[3-9]\d*(?:\.\d+)?$/i.test(templateVersion));
}

function isV24Plus(templateVersion) {
  return Boolean(templateVersion && /^v2\.[4-9]\d*(?:\.\d+)?$/i.test(templateVersion));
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
  for (const item of sec0.lines) {
    const m = item.text.match(/^\s*-\s*\*\*Template version:\*\*\s*([^\s`]+)/);
    if (m) return m[1].trim();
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
  const docIdMap = new Map();       // docId -> first filePath
  const docIdLocations = new Map(); // docId -> Set<resolved filePath>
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
      if (/(?:với|chờ|hỏi|confirm|xác nhận|review|gửi|theo)\s+PO\b|\bPO\s*\/\s*Dev\b|\bPO\s+(?:review|xác nhận|confirm|quyết định)/i.test(cleaned)) {
        report.error(item.lineNo, 'PO_REF_FORBIDDEN', 'Spec không sử dụng quy trình duyệt PO — hãy xóa tham chiếu "PO" và chỉ ghi xác nhận với Dev (nếu cần).');
      }
    }
  }
}

function checkHedgingAndVagueClaims(sections, isFlowSpec, report) {
  const normativeKeys = isFlowSpec
    ? new Set(['1', '2', '3', '4'])
    : new Set(['1.1', '1.2', '1.3', '3', '3.1', '4.1', '4.2', '4.3', '5', '6', '7', 'A', 'C', 'D', 'E', 'F', 'F.1', 'F.2']);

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

      // Check §4.3 vague concrete test data
      if (!isFlowSpec && key === '4.3') {
        const cells = splitTableRow(raw);
        if (cells && !isSeparatorRow(cells) && !isEmptyReviewedRow(cells) && cells[0] !== 'FLD' && cells.length >= 4) {
          for (const ci of [2, 3]) {
            const c = (cells[ci] || '').trim();
            if (/^(?:dữ liệu|giá trị|chuỗi|input|nhập)\s+(?:hợp lệ|không hợp lệ|đúng|sai|biên)\.?$/i.test(c) || /^(?:hợp lệ|không hợp lệ|sai định dạng)\.?$/i.test(c)) {
              report.warn(item.lineNo, 'HEDGING_DETECT', `§4.3 (${cells[0]}): Ô dữ liệu kiểm thử "${c}" quá chung chung — bắt buộc ghi giá trị ví dụ giả cụ thể.`);
            }
          }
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

function checkBusinessLayerCleanliness(sections, isFlowSpec, report, isV24 = false) {
  if (isFlowSpec) return;
  const businessKeys = new Set(['3', '3.1', '4', '4.1', '4.2', '5', '6', '7', 'C', 'D', 'E', 'F', 'F.1', 'F.2']);

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key) continue;
    const isBusinessSec = businessKeys.has(key) || key.startsWith('4.1');
    if (isV24 && isOpenIssuesSection(sec)) {
      for (const item of sec.lines) {
        if (item.inCodeBlock) continue;
        if (/Kỹ thuật cho Dev\s*:/i.test(item.text)) {
          report.warn(
            item.lineNo,
            'TECH_LEAK',
            '§8 (v2.4): Chuyển phần "Kỹ thuật cho Dev" (tên hàm JS, dòng lỗi, HTTP payload) sang Mục 4 của DOM Companion để giữ Spec nghiệp vụ gọn cho Manual Tester.',
          );
        }
      }
      continue;
    }
    if (!isBusinessSec) continue;

    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      let textToCheck = item.text;

      // In §6 Message Catalog, skip verbatim message text column so exact UI strings are never flagged
      if (key === '6') {
        const cells = splitTableRow(item.text);
        if (cells && !isSeparatorRow(cells) && cells.length >= 5 && cells[0] !== 'ID') {
          const verbatimColIdx = cells.length === 5 ? 2 : 3;
          textToCheck = cells.filter((_, idx) => idx !== verbatimColIdx).join(' | ');
        }
      }

      const cleanedCross = stripCrossDocRefs(textToCheck);
      const hits = [];

      // 1. Raw HTTP calls (GET /..., POST /...)
      const httpMatch = cleanedCross.match(/\b(?:GET|POST|PUT|PATCH|DELETE)\s+(?:\.\.\/|\/|\?)[a-z0-9_./?&=-]+/i);
      if (httpMatch) {
        hits.push(`HTTP endpoint "${httpMatch[0]}"`);
      }

      // 2. Technical CSS properties
      const cssPropMatch = cleanedCross.match(/\b(?:pointer-events\s*:\s*none|display\s*:\s*none|z-index\s*:\s*\d+)\b/i);
      if (cssPropMatch) {
        hits.push(`CSS "${cssPropMatch[0]}"`);
      }

      // 3. Raw HTML tags with class/id/name/data-* attributes
      const htmlTagMatch = cleanedCross.match(/<(?:div|span|ul|ol|li|small|i|a|button|input|textarea|select|form)\s+(?:class|id|name|data-[a-z-]+)=[^>]*>/i);
      if (htmlTagMatch) {
        hits.push(`HTML "${htmlTagMatch[0].slice(0, 40)}"`);
      }

      // 4. CSS selectors & JS camelCase function calls inside backticks
      const codeSpans = cleanedCross.matchAll(/`([^`]+)`/g);
      for (const m of codeSpans) {
        const token = m[1].trim();
        if (!token) continue;
        // Skip hex colors (#fff, #FCF0F1)
        if (/^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(token)) continue;
        // ID selector (#keywords, #delReqModal, #ttl)
        if (/^#[a-z][a-z0-9_-]{2,}$/i.test(token)) {
          hits.push(`selector "${token}"`);
          continue;
        }
        // Tag + class/id/attribute selector (ul.ac-pagination, select.sort-value, textarea[name="reason"])
        if (/^(?:ul|ol|li|div|span|a|button|input|textarea|select|form|table|i|small)(?:[.#][a-z][a-z0-9_-]*|\[[a-z-]+(?:[~|^$*]?=)?[^\]]*\])/i.test(token)) {
          hits.push(`selector "${token}"`);
          continue;
        }
        // Standalone CSS class selector (.error, .disabled, .form-validate-container)
        if (/^\.[a-z][a-z0-9_-]{2,}(?:\.[a-z0-9_-]+)*$/i.test(token) && !COMMON_FILE_EXTENSIONS.has(token.toLowerCase())) {
          hits.push(`CSS class "${token}"`);
          continue;
        }
        // JS camelCase function call (updateRecords(), buildSortValue())
        if (/^[a-z]+[A-Z][a-zA-Z0-9]*\(\)$/.test(token)) {
          hits.push(`JS function "${token}"`);
        }
      }

      // 5. Hybrid DSL tokens leaking out of §4.1 into §5/§7 (and forbidden even in §4.1 on v2.4)
      if (key === '5' || key === '7' || (isV24 && (key === '4' || key.startsWith('4.1')))) {
        const dslMatch = cleanedCross.match(/\b(?:on:(?:change|input|blur|submit)|recover:(?:input|blur|submit)|block-input:[YN]|clear-on-err:[YN]|trim:[YN]|fullwidth:(?:allow|convert|reject)|min-count:\d+|max-count:\d+)\b/i);
        if (dslMatch) {
          hits.push(`Hybrid DSL "${dslMatch[0]}"`);
        }
      }

      if (hits.length > 0) {
        const uniqueHits = [...new Set(hits)].slice(0, 3).join(', ');
        report.warn(
          item.lineNo,
          'TECH_LEAK',
          isV24
            ? `§${key}: Phát hiện chi tiết kỹ thuật / Hybrid DSL (${uniqueHits}) ở Spec nghiệp vụ v2.4 — hãy diễn đạt bằng tiếng Việt tự nhiên + tên UI gốc và đặt chi tiết kỹ thuật/selector/API tại DOM Companion.`
            : `§${key}: Phát hiện chi tiết kỹ thuật (${uniqueHits}) ở tầng nghiệp vụ — hãy diễn đạt bằng ngôn ngữ UI gốc + mã FLD/ST/MSG (Hybrid DSL chỉ dùng trong §4.1; selector/endpoint đặt tại §A / DOM Companion).`,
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

  checkPlaceholdersAndHints(lines, report);
  checkDataPrivacy(lines, report);

  // Check malformed tables & forbidden standalone "N/A" (both table cells AND list items outside code blocks)
  const isModern = isModernSpecVersion(templateVersion);
  const isV22 = isV22Plus(templateVersion);
  const isV23 = isV23Plus(templateVersion);
  const isV24 = isV24Plus(templateVersion);

  for (const sec of sections) {
    for (const tbl of extractTables(sec.lines)) {
      for (const bad of tbl.malformedRows) {
        report.error(bad.lineNo, 'TABLE_COLS', `Số cột bảng Markdown không khớp (có ${bad.got}, header ${bad.expected}) — kiểm tra ký tự "|" chưa escape.`);
      }
      if (isModern) {
        for (const r of tbl.rows) {
          for (const cell of r.cells) {
            if (/^`?N\/A`?$/i.test(cell.trim())) {
              report.error(r.lineNo, 'NA_FORBIDDEN', `Cấm ghi "N/A" trong Spec ${templateVersion} — bỏ mục Optional hoặc ghi "Không có (đã rà soát)" cho mục Core rỗng.`);
            }
          }
        }
      }
    }
    if (isModern) {
      for (const item of sec.lines) {
        if (item.inCodeBlock || splitTableRow(item.text)) continue;
        if (/^\s*[-*]\s+(?:\*\*[^*]+:\*\*\s*)?`?N\/A`?\s*$/i.test(item.text)) {
          report.error(item.lineNo, 'NA_FORBIDDEN', `Cấm ghi "N/A" trong dòng danh sách của Spec ${templateVersion} — bỏ dòng/mục không áp dụng hoặc ghi giá trị thực tế.`);
        }
      }
    }
  }

  if (!isModern) {
    return { report, skippedLegacy: false };
  }

  // === FULL v2.1 / v2.2 / v2.3 CHECKS ===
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
      report.error(sec0.startLine, 'DOC_CONTROL', '§0 phải dùng bảng 2 cột chuẩn v2.1+.');
    } else {
      for (const r of tables[0].rows) {
        docMeta.set(r.cells[0], { value: r.cells[1], lineNo: r.lineNo });
      }
      const reqMetaKeys = isV23 ? REQUIRED_DOC_CONTROL_KEYS_V23 : REQUIRED_DOC_CONTROL_KEYS;
      for (const key of reqMetaKeys) {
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
      if (verEntry) report.specVersion = verEntry.value.replace(/`/g, '').trim();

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
      } else if (isV22 && !isV24) {
        report.warn(sec0.startLine, 'SCREEN_TIER', `Spec ${templateVersion} nên khai báo dòng "Screen Tier" ở §0 ("Tier 1 (Core)" hoặc "Tier 2 (Phụ trợ)").`);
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
          const devConfirmEntry = docMeta.get('Dev confirm (Người, ngày)');
          const devConfirmVal = devConfirmEntry ? devConfirmEntry.value.replace(/`/g, '').trim() : '';
          const hasDevConfirmRow = Boolean(devConfirmVal && !/^[-—]+$/.test(devConfirmVal) && !/^N\/A$/i.test(devConfirmVal));
          const changelogRowsCheck = tables.length >= 2 ? tables[1].rows : [];
          const hasDevConfirmChangelog = changelogRowsCheck.some((r) => /\[dev-confirm\]/i.test(r.cells[3] || ''));
          if (!hasDevConfirmRow && !(isV23 && hasDevConfirmChangelog)) {
            report.error(
              devConfirmEntry ? devConfirmEntry.lineNo : statusEntry.lineNo,
              'DEV_CONFIRM_MISSING',
              isV23
                ? 'Spec v2.3 đang ở trạng thái "Approved-Confirmed" nhưng Changelog chưa có dòng "[dev-confirm]" ghi người và ngày Dev xác nhận.'
                : 'Spec đang ở trạng thái "Approved-Confirmed" nhưng dòng "Dev confirm (Người, ngày)" ở §0 chưa ghi người và ngày Dev xác nhận.',
            );
          }
        }
      }

      const envHostEntry = docMeta.get('Môi trường & Host') || docMeta.get('Site / Môi trường / Viewport');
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
          const hasReviewTag = currentVerRows.some((r) => /\[(?:review|dev-confirm)\]/i.test(r.cells[3] || ''));
          if (!hasReviewTag) {
            report.error(lastRow.lineNo, 'CHANGELOG_SYNC', `Spec v${report.specVersion} đang ở trạng thái "${report.status}" nhưng Changelog của version này không có dòng nào mang tag "[review]" hoặc "[dev-confirm]".`);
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
  if (isV22) {
    checkBusinessLayerCleanliness(sections, isFlowSpec, report, isV24);
  }

  // 1b. Overview (§1) URL Production, 1 URL Route = 1 Screen Spec & v2.2/v2.3 Required Context Rows Check
  if (!isFlowSpec) {
    const sec1 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '1');
    if (sec1) {
      let hasPageTitleRow = false;
      let hasSurveyContextRow = false;
      let hasCrossSystemRow = false;
      let hasHubParentRow = false;
      for (const tbl of extractTables(sec1.lines)) {
        for (const r of tbl.rows) {
          const label = (r.cells[0] || '').trim();
          const val = (r.cells[1] || '').trim();
          if (/Page Title|H1\s*&\s*Header State|Tiêu đề\s*\/\s*Header/i.test(label) && val && val !== '-') hasPageTitleRow = true;
          if (/Survey Context|Điều kiện hệ thống lúc khảo sát/i.test(label) && val && val !== '-') {
            hasSurveyContextRow = true;
            if (isV24 && !isSliceSpec) {
              report.warn(r.lineNo, 'V24_RUN_LOG_IN_SPEC', '§1 (v2.4): Không lưu "Survey Context" tạm thời trong Spec nghiệp vụ — hãy đưa vào PR Coverage Summary.');
            }
          }
          if (/Tích hợp|Múi giờ/i.test(label) && val && val !== '-') hasCrossSystemRow = true;
          if (/Hub Spec cha/i.test(label) && val && val !== '-') hasHubParentRow = true;
          if (label === 'URL tham chiếu' && (report.specType === 'As-Is (URL Survey)' || isSliceSpec)) {
            if (BARE_PRODUCTION_HOST_REGEX.test(val)) {
              report.error(r.lineNo, 'PROD_URL_FORBIDDEN', `§1 URL tham chiếu đang trỏ vào host Production ("${val}") — chỉ được khảo sát trên Staging.`);
            }
          }
          if (label === 'URL Route & Query Params' || label === 'URL Route') {
            const routeMatches = [...val.matchAll(/`(\/[a-z0-9_./-]+)(?:\?[^`]*)?`/gi)].map((m) => m[1].toLowerCase());
            const distinctRoutes = new Set(routeMatches);
            if (distinctRoutes.size > 1) {
              report.warn(
                r.lineNo,
                'MULTI_ROUTE',
                `§1 ${label} đang chứa ${distinctRoutes.size} route khác nhau (${[...distinctRoutes].join(', ')}) — theo chuẩn "1 URL Route = 1 Screen Spec", hãy tách Screen Spec riêng cho từng URL route.`,
              );
            }
          }
        }
      }
      if (isV22 && !isSliceSpec) {
        if (!hasPageTitleRow) {
          report.warn(sec1.startLine, 'V22_OVERVIEW_ROW', `§1 trong Spec ${templateVersion} cần có dòng "${isV24 ? 'Tiêu đề / Header' : 'Page Title / H1 & Header State'}" có nội dung.`);
        }
        if (!isV24 && !hasSurveyContextRow) {
          report.warn(sec1.startLine, 'V22_OVERVIEW_ROW', `§1 trong Spec ${templateVersion} cần có dòng "Survey Context" (hoặc "Điều kiện hệ thống lúc khảo sát") có nội dung.`);
        }
        if (!isV24 && !hasCrossSystemRow) {
          report.warn(sec1.startLine, 'V22_OVERVIEW_ROW', `§1 trong Spec ${templateVersion} cần có dòng "Tích hợp & Múi giờ nghiệp vụ" có nội dung.`);
        }
      } else if (isSliceSpec && !hasHubParentRow) {
        report.warn(sec1.startLine, 'SLICE_PARENT_MISSING', 'Feature Slice §1 cần khai báo dòng "Hub Spec cha" trỏ về Screen Hub gốc.');
      }
    }

    const sec2 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '2');
    if (sec2 && isV22 && !isV24) {
      let hasTestabilityRow = false;
      for (const tbl of extractTables(sec2.lines)) {
        for (const r of tbl.rows) {
          const label = (r.cells[0] || '').trim();
          const val = (r.cells[1] || '').trim();
          if (/Testability|khả năng tự động hóa|Mutation Repeatability/i.test(label) && val && val !== '-') {
            hasTestabilityRow = true;
          }
        }
      }
      if (!hasTestabilityRow) {
        report.warn(sec2.startLine, 'V22_TESTABILITY_ROW', `§2 trong Spec ${templateVersion} cần có dòng "Testability, Blockers & Mutation Repeatability" (hoặc "Lưu ý khả năng tự động hóa").`);
      }
    }
  } else if (isV22 && !isV24) {
    const sec1 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '1');
    if (sec1) {
      let hasCrossSystemRow = false;
      for (const tbl of extractTables(sec1.lines)) {
        for (const r of tbl.rows) {
          const label = (r.cells[0] || '').trim();
          const val = (r.cells[1] || '').trim();
          if (/Tích hợp|Múi giờ/i.test(label) && val && val !== '-') hasCrossSystemRow = true;
        }
      }
      if (!hasCrossSystemRow) {
        report.warn(sec1.startLine, 'V22_OVERVIEW_ROW', `Flow §1 trong Spec ${templateVersion} cần có dòng "Tích hợp & Múi giờ nghiệp vụ".`);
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

  // 3. Collect Defined IDs & Validate Core Table Enums
  const definedIds = new Map(); // id -> { lineNo, sectionKey, deprecated }
  const domOnlyIds = new Set(); // IDs whose definition carries [DOM-only]
  const fld41Numbers = [];
  const fld42Numbers = [];
  const fld41Subsections = new Set();
  const constrainedFldIds = new Map(); // fldId -> { lineNo }
  const interactiveFldIds = new Map(); // fldId -> { lineNo }
  const acLockinChecks = []; // { acId, lineNo, text }
  const sec43ExpectedChecks = []; // { fldId, lineNo, expectedCell }
  let hasInteractiveEventAction = false;
  const issues = new Map(); // id -> { lineNo, type, impact, status, sectionKey }

  function registerId(id, lineNo, sectionKey, rawText) {
    const deprecated = /\bDeprecated\b/i.test(rawText);
    if (definedIds.has(id)) {
      report.error(lineNo, 'DUP_ID', `Trùng ID "${id}" (đã định nghĩa trước đó tại dòng ${definedIds.get(id).lineNo}).`);
      return;
    }
    definedIds.set(id, { lineNo, sectionKey, deprecated });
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
        const resolvedImpactIdx = impactColIdx >= 0 ? impactColIdx : 4;
        const resolvedStatusIdx = statusColIdx >= 0 ? statusColIdx : Math.max(5, tbl.expectedCols - 1);
        let hasAnomalyRow = false;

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
                hasAnomalyRow = true;
                if (severityColIdx >= 0) {
                  const sevVal = (r.cells[severityColIdx] || '').replace(/`/g, '').trim();
                  if (!sevVal || sevVal === '-') {
                    report.warn(r.lineNo, 'ANOMALY_SEVERITY', `§${key} (${idCell} — OBS-Anomaly): Thiếu mức độ nghiêm trọng ("High", "Medium" hoặc "Low") ở cột "Mức độ / Ticket".`);
                  } else if (!VALID_ANOMALY_SEVERITY_REGEX.test(sevVal)) {
                    report.error(r.lineNo, 'ANOMALY_SEVERITY', `§${key} (${idCell}): Giá trị cột "Mức độ / Ticket" "${sevVal}" không hợp lệ (chỉ nhận: High, Medium, Low, tùy chọn kèm "(TICKET-ID)").`);
                  }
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
        if (isV22 && hasAnomalyRow && severityColIdx < 0) {
          report.warn(tbl.startLine, 'ISSUE_SEVERITY_COL', `§${key}: Bảng điểm mở v2.2 có OBS-Anomaly nên bổ sung cột "Mức độ / Ticket" (7 cột) để hỗ trợ triage nghi bug.`);
        }
      }
      continue;
    }

    if (!isFlowSpec && key === '3') {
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
                const isInputType = /\b(?:Text|Textarea|Input|Number|Date|Time|File|Select|Dropdown|Tag|Email|Password|URL|Search|Editor)\b/i.test(typeVal);
                const isInteractiveType = isInputType || /\b(?:Checkbox|Radio|Button|Link|Toggle|CTA|Switch|Tab|Accordion)\b/i.test(typeVal);
                const isReadonlyStatic = /\b(?:Readonly|Read-only|Heading|Static|Badge|Label|Display|Notice|Image|Table)\b/i.test(typeVal);

                if (isInteractiveType && !isReadonlyStatic) {
                  interactiveFldIds.set(r.cells[0], { lineNo: r.lineNo });
                }

                if (
                  /Submit\s*Button/i.test(typeVal) ||
                  (/(?:Button|Action|CTA)/i.test(typeVal) && /(?:submit|AJAX|POST|PUT|DELETE|lưu|gửi|xóa|tải|download|upload|§A)/i.test(ruleVal)) ||
                  (/(?:Checkbox|Radio|Toggle|Select|Link)/i.test(typeVal) && /(?:AJAX|POST|PUT|DELETE|bất đồng bộ|§A)/i.test(ruleVal))
                ) {
                  hasInteractiveEventAction = true;
                }

                const hasValueConstraint = /\b(?:len|range|fmt|ext|max-size|min-size|min-count|max-count|forbid-chars):|\btrim:Y\b|\bfullwidth:(?:convert|reject)\b/i.test(ruleVal);
                if (reqVal === 'Y' || hasValueConstraint) {
                  constrainedFldIds.set(r.cells[0], { lineNo: r.lineNo });
                  // Check Hybrid DSL on:* / recover:* for constrained input fields (v2.1–v2.3 only; v2.4 uses plain Vietnamese)
                  if (!isV24 && isInputType && !/\bAS-\d+\b/.test(ruleVal)) {
                    if (!/\bon:(?:change|input|blur|submit)\b/i.test(ruleVal)) {
                      report.warn(r.lineNo, 'DSL_TIMING', `§4.1 (${r.cells[0]}): Field có ràng buộc nhưng thiếu thời điểm kiểm tra "on:change|input|blur|submit" trong Hybrid DSL.`);
                    }
                    if (/\b(?:Text|Textarea|Number|Email|Password|URL|Tag)\b/i.test(typeVal) && !/\brecover:(?:input|blur|submit)\b/i.test(ruleVal)) {
                      report.warn(r.lineNo, 'DSL_TIMING', `§4.1 (${r.cells[0]}): Field nhập liệu có ràng buộc nhưng thiếu cơ chế hồi phục lỗi "recover:input|blur|submit" trong Hybrid DSL.`);
                    }
                  }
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
        const hasSourceCol = typeSourceColIdx >= 0 || tbl.header.some((h) => /Nguồn/i.test(h));
        if (!hasSourceCol) {
          report.error(tbl.startLine, 'MSG_SOURCE_COL', '§6 (Message Catalog) bắt buộc phải có cột "Nguồn (Client/Server)" hoặc "Loại (Nguồn)".');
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
            } else {
              const msgType = (r.cells[4] || '').replace(/`/g, '').trim();
              if (msgType && !VALID_MSG_TYPES.has(msgType)) {
                report.error(r.lineNo, 'MSG_TYPE', `§6 (${r.cells[0]}): Loại thông báo "${msgType}" không hợp lệ (chỉ nhận: ${[...VALID_MSG_TYPES].join(', ')}).`);
              }
              if (hasSourceCol && r.cells.length >= 6) {
                const msgSource = (r.cells[5] || '').replace(/`/g, '').trim();
                if (!VALID_MSG_SOURCES.has(msgSource)) {
                  report.error(r.lineNo, 'MSG_SOURCE', `§6 (${r.cells[0]}): Nguồn "${msgSource}" không hợp lệ (chỉ nhận: Client, Server, Client/Server).`);
                }
              }
            }
          } else if (/^ERR-\d+$/.test(r.cells[0])) {
            registerId(r.cells[0], r.lineNo, key, r.raw);
            report.error(r.lineNo, 'MSG_PREFIX', `Spec v2.1+ chốt dùng mã "MSG-xx" thay vì "${r.cells[0]}".`);
          }
        }
      }
    } else if ((!isFlowSpec && key === '7') || (isFlowSpec && key === '4')) {
      const acTables = extractTables(sec.lines).filter((t) => t.expectedCols >= 5 && /^ID$/i.test((t.header[0] || '').trim()));
      if (acTables.length > 0) {
        // v2.3 Compact AC Table format: | ID | Kịch bản | Loại | Priority | Ref |
        for (const tbl of acTables) {
          for (const r of tbl.rows) {
            if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
            const acId = (r.cells[0] || '').replace(/`/g, '').trim();
            if (!/^(?:E2E-)?AC-\d+$/.test(acId)) continue;
            registerId(acId, r.lineNo, key, r.raw);
            const isDeprecated = /\bDeprecated\b/i.test(r.raw);
            if (!isDeprecated) {
              const scenario = (r.cells[1] || '').trim();
              if (!scenario) {
                report.error(r.lineNo, 'AC_SCHEMA', `§${key} (${acId}): Thiếu nội dung kịch bản nghiệm thu ở cột 2.`);
              } else {
                acLockinChecks.push({ acId, lineNo: r.lineNo, text: scenario });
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
      } else {
        // v2.1 / v2.2 Given/When/Then list format
        let currentAc = null;
        const finalizeAc = (ac) => {
          if (!ac || ac.deprecated) return;
          if (!ac.hasGiven || !ac.hasWhen || !ac.hasThen) {
            const missing = [];
            if (!ac.hasGiven) missing.push('Given');
            if (!ac.hasWhen) missing.push('When');
            if (!ac.hasThen) missing.push('Then');
            report.error(ac.lineNo, 'AC_SCHEMA', `§${key} (${ac.id}): Thiếu dòng bắt buộc ${missing.join(', ')}.`);
          }
        };

        for (const item of sec.lines) {
          if (item.inCodeBlock) continue;
          const m = item.text.match(/^\s*-\s*\*\*((?:E2E-)?AC-\d+)\b/);
          if (m) {
            finalizeAc(currentAc);
            registerId(m[1], item.lineNo, key, item.text);
            const isDeprecated = /\bDeprecated\b/i.test(item.text);
            currentAc = { id: m[1], lineNo: item.lineNo, deprecated: isDeprecated, hasGiven: false, hasWhen: false, hasThen: false };

            if (!isDeprecated) {
              const typeMatch = item.text.match(/Loại:\s*`?([^`—\n]+?)`?(?:\s*—|$)/);
              if (!typeMatch) {
                report.error(item.lineNo, 'AC_SCHEMA', `§${key} (${m[1]}): Thiếu thuộc tính "Loại:" (${[...VALID_AC_TYPES].join(', ')}).`);
              } else {
                const acType = typeMatch[1].trim();
                if (!VALID_AC_TYPES.has(acType)) {
                  report.error(item.lineNo, 'AC_SCHEMA', `§${key} (${m[1]}): Loại "${acType}" không hợp lệ (chỉ nhận: ${[...VALID_AC_TYPES].join(', ')}).`);
                }
              }
              const prioMatch = item.text.match(/Priority:\s*`?([^`—\n]+?)`?(?:\s*—|$)/);
              if (!prioMatch) {
                report.error(item.lineNo, 'AC_SCHEMA', `§${key} (${m[1]}): Thiếu thuộc tính "Priority:" (High, Medium, Low).`);
              } else {
                const acPrio = prioMatch[1].trim();
                if (!VALID_AC_PRIORITIES.has(acPrio)) {
                  report.error(item.lineNo, 'AC_SCHEMA', `§${key} (${m[1]}): Priority "${acPrio}" không hợp lệ (chỉ nhận: High, Medium, Low).`);
                }
              }
            }
          } else if (currentAc) {
            if (/^\s*-\s*\*\*Given:\*\*\s*\S/.test(item.text)) currentAc.hasGiven = true;
            if (/^\s*-\s*\*\*When:\*\*\s*\S/.test(item.text)) currentAc.hasWhen = true;
            if (/^\s*-\s*\*\*Then:\*\*\s*\S/.test(item.text)) {
              currentAc.hasThen = true;
              if (!currentAc.deprecated) {
                acLockinChecks.push({ acId: currentAc.id, lineNo: item.lineNo, text: item.text });
              }
            }
          }
        }
        finalizeAc(currentAc);
      }
    } else if (!isFlowSpec && key === 'D') {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^DL-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    } else if (!isFlowSpec && key === 'E') {
      if (isV23) {
        report.warn(sec.startLine, 'V23_SECTION_E_DEPRECATED', 'Spec v2.3 bỏ mục §E (CRUD Matrix) để tránh trùng lặp — hãy đặt thông tin tại §1.3, §4.1, §A và §C.');
      }
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^OP-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    } else if (!isFlowSpec && (key === 'B' || key === 'B.1' || key === 'B.2') && isV23) {
      if (key === 'B') {
        report.warn(sec.startLine, 'V23_INLINE_B_DEPRECATED', 'Spec v2.3 tách phần kỹ thuật §B sang file DOM Companion (_dom/<slug>-dom.md) để giữ sạch Spec nghiệp vụ.');
      }
    } else if (!isFlowSpec && (key === 'F' || key === 'F.1' || key === 'F.2')) {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          if (/^(?:OUT|CALC)-\d+$/.test(r.cells[0])) registerId(r.cells[0], r.lineNo, key, r.raw);
        }
      }
    }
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

  // 4. Full-Text Ref Integrity, B.1 Sync, AC-AS Warning & Dynamic Cross-Doc Link Verification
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

  const coveredTestDataFlds = new Set();
  const coveredB1Refs = new Set();
  const fld42IdSet = new Set(fld42Numbers.map((x) => x.id));
  let hasSectionA = false;
  let hasSectionB1 = false;
  let hasListScopeHook = false;
  let hasSection42Hook = false;

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
    if (!key || key === '0') continue;

    if (isOpenIssuesSection(sec)) {
      for (const tbl of extractTables(sec.lines)) {
        const impactColIdx = tbl.header.findIndex((h) => /Ảnh hưởng/i.test(h));
        const resolvedImpactIdx = impactColIdx >= 0 ? impactColIdx : 4;
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-' || r.cells[0] === '') continue;
          validateRefsInText(r.cells[resolvedImpactIdx] || '', r.lineNo, `§${key} (${r.cells[0]} Ảnh hưởng tới)`);
        }
      }
      continue;
    }

    if (!isFlowSpec && key === '4.3') {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const fldCell = (r.cells[0] || '').replace(/`/g, '').trim();
          if (/^FLD-\d+$/.test(fldCell)) {
            const def = definedIds.get(fldCell);
            if (!def || !(def.sectionKey === '4' || def.sectionKey.startsWith('4.1'))) {
              report.error(r.lineNo, 'TESTDATA_SYNC', `§4.3: "${fldCell}" không tồn tại trong §4.1.`);
            } else if (def.deprecated) {
              report.error(r.lineNo, 'TESTDATA_SYNC', `§4.3: "${fldCell}" đã Deprecated ở §4.1.`);
            } else {
              coveredTestDataFlds.add(fldCell);
            }
          } else if (fldCell) {
            validateRefsInText(fldCell, r.lineNo, '§4.3 (FLD)');
          }
          if (r.cells.length >= 5) {
            sec43ExpectedChecks.push({ fldId: fldCell || 'row', lineNo: r.lineNo, expectedCell: r.cells[4] || '' });
          }
          for (let ci = 1; ci < r.cells.length; ci += 1) {
            validateRefsInText(r.cells[ci] || '', r.lineNo, `§4.3 (${fldCell || 'row'})`);
          }
        }
      }
      continue;
    }

    if (!isFlowSpec && key === 'A') {
      hasSectionA = true;
      if (isV24) {
        report.warn(sec.startLine, 'V24_SECTION_A_MOVED', 'Spec v2.4 chuyển bảng API/Network & Mutation Repeatability (§A) sang Mục 3 của DOM Companion (_dom/<slug>-dom.md) để giữ sạch Spec nghiệp vụ.');
      }
      for (const tbl of extractTables(sec.lines)) {
        const hasImpactCol = tbl.header.some((h) => /Tác động|Quota|Email|Repeatability/i.test(h));
        if (!hasImpactCol) {
          report.warn(tbl.startLine, 'EVENT_IMPACT_COL', '§A (Event → System Response) nên có cột cuối "Tác động dữ liệu & Repeatability" (hoặc "Tác động dữ liệu / Quota / Email").');
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const trigCell = (r.cells[0] || '').replace(/`/g, '').trim();
          validateRefsInText(trigCell, r.lineNo, '§A (Trigger)');
          for (let ci = 1; ci < r.cells.length; ci += 1) {
            validateRefsInText(r.cells[ci] || '', r.lineNo, `§A (${trigCell || 'row'})`);
          }
        }
      }
      continue;
    }

    if (key === 'B.1') {
      hasSectionB1 = true;
      for (const tbl of extractTables(sec.lines)) {
        if (isV22 && tbl.expectedCols < 5) {
          report.warn(
            tbl.startLine,
            'B1_COLS',
            `§B.1 trong Spec ${templateVersion} nên đủ 5 cột Automation-Ready (Ref | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal; hiện có ${tbl.expectedCols}).`,
          );
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const refId = (r.cells[0] || '').replace(/`/g, '').trim();
          if (/^SCOPE-\d+$/.test(refId) || /LIST-ITEM|CARD|ROW/i.test(refId)) {
            hasListScopeHook = true;
            coveredB1Refs.add(refId);
          } else if (/^(?:FLD|ST|MSG)-\d+$/.test(refId)) {
            const def = definedIds.get(refId);
            const expectedPrefix = refId.startsWith('FLD-') ? '4' : refId.startsWith('ST-') ? '3' : '6';
            if (!def || !def.sectionKey.startsWith(expectedPrefix)) {
              report.error(r.lineNo, 'B1_SYNC', `§B.1: "${refId}" không tồn tại trong §${expectedPrefix}.`);
            } else if (def.deprecated) {
              report.error(r.lineNo, 'B1_SYNC', `§B.1: "${refId}" đã Deprecated ở §${expectedPrefix}.`);
            } else {
              coveredB1Refs.add(refId);
              if (fld42IdSet.has(refId)) hasSection42Hook = true;
            }
          } else if (refId) {
            validateRefsInText(refId, r.lineNo, '§B.1 (Ref)');
          }
          for (let ci = 1; ci < r.cells.length; ci += 1) {
            const cellWithoutScopes = (r.cells[ci] || '').replace(/\bSCOPE-\d+\b/g, '');
            validateRefsInText(cellWithoutScopes, r.lineNo, `§B.1 (${refId})`);
          }
        }
      }
      continue;
    }

    if (key === '1.2' || key === '1.4') {
      for (const tbl of extractTables(sec.lines)) {
        for (const r of tbl.rows) {
          if (key === '1.2') {
            validateRefsInText(r.cells[0] || '', r.lineNo, '§1.2 (Trigger)');
            validateCrossDocIds(r.cells[1] || '', r.lineNo, '§1.2 (Màn đích)', false);
            for (let ci = 2; ci < r.cells.length; ci += 1) {
              validateRefsInText(r.cells[ci] || '', r.lineNo, '§1.2');
            }
          } else {
            validateCrossDocIds(r.cells[0] || '', r.lineNo, '§1.4 (Feature Slice)', false);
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
        }
      }
      continue;
    }

    if ((!isFlowSpec && key === '7') || (isFlowSpec && key === '4')) {
      const acTables = extractTables(sec.lines).filter((t) => t.expectedCols >= 5 && /^ID$/i.test((t.header[0] || '').trim()));
      if (acTables.length > 0) {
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
      } else {
        for (const item of sec.lines) {
          if (item.inCodeBlock) continue;
          const refMatch = item.text.match(/\bRef:\*?\*?\s*(.+)$/);
          if (refMatch) {
            validateRefsInText(refMatch[1], item.lineNo, `§${key} (AC Ref)`);
            if (/\bAS-\d+\b/.test(stripCrossDocRefs(refMatch[1]))) {
              report.warn(item.lineNo, 'AS_IN_AC_REF', `§${key} (AC Ref): Tránh gắn AS-xx trực tiếp vào Ref của AC đã kiểm chứng độc lập (nguy cơ block oan Automation).`);
            }
            if (isFlowSpec) {
              validateCrossDocIds(refMatch[1], item.lineNo, `Flow §${key} (AC Ref)`, true);
            }
          } else {
            const withoutLeadingId = item.text.replace(/^\s*-\s*\*\*(?:E2E-)?AC-\d+\b/, '');
            validateRefsInText(withoutLeadingId, item.lineNo, `§${key}`);
          }
        }
      }
      continue;
    }

    // Full-text scan for all remaining sections (§1, §1.1, §1.3, §2, §3, §3.1, §4.x, §5, §6, §B.2, §C, §D, §E, §F)
    const definingSections = new Set(['3', '4', '4.1', '4.2', '5', '6', 'D', 'E', 'F', 'F.1', 'F.2']);
    const isDefiningTableSec = !isFlowSpec && (definingSections.has(key) || key.startsWith('4.1'));
    const checkCrossDocInSec = !isFlowSpec && (key === 'D' || key === 'E' || key === 'F' || key === 'F.1' || key === 'F.2');

    for (const item of sec.lines) {
      if (item.inCodeBlock) continue;
      const cells = splitTableRow(item.text);
      if (cells) {
        if (isSeparatorRow(cells) || isEmptyReviewedRow(cells)) continue;
        // Skip header row
        if (['ID', 'FLD', 'Mục', 'Hành vi', 'Hành vi / Thành phần', 'Param / Mode', 'Trigger', 'Trigger (FLD)', 'Từ trạng thái', 'Loại', 'Role', 'Thao tác'].includes(cells[0])) continue;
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

  // 4b. Anti-Specification-Lock-in checks (AC_ANOMALY_LOCKIN & SECTION_43_BUG_EXPECTED)
  for (const chk of acLockinChecks) {
    const obsRefs = [...stripCrossDocRefs(chk.text).matchAll(/\b(OBS-\d+)\b/g)].map((m) => m[1]);
    for (const obsId of new Set(obsRefs)) {
      const issue = issues.get(obsId);
      if (issue && issue.type === 'OBS-Anomaly' && issue.status !== 'Resolved') {
        report.error(
          chk.lineNo,
          'AC_ANOMALY_LOCKIN',
          `${chk.acId}: Không được chốt hành vi nghi bug "${obsId}" (OBS-Anomaly, ${issue.status}) vào nội dung Then/Kịch bản của AC — hãy giữ AC chỉ mô tả hành vi chuẩn và ghi nghi bug tại §4.1/§4.3/§8.`,
        );
      }
    }
  }
  for (const row of sec43ExpectedChecks) {
    const obsRefs = [...stripCrossDocRefs(row.expectedCell).matchAll(/\b(OBS-\d+)\b/g)].map((m) => m[1]);
    for (const obsId of new Set(obsRefs)) {
      const issue = issues.get(obsId);
      if (issue && issue.type === 'OBS-Anomaly' && issue.status !== 'Resolved') {
        if (!/(?:kỳ vọng|expected)/i.test(row.expectedCell)) {
          report.warn(
            row.lineNo,
            'SECTION_43_BUG_EXPECTED',
            `§4.3 (${row.fldId}): Cột Kết quả/Kỳ vọng chứa nghi bug "${obsId}" (OBS-Anomaly) nhưng chưa tách rõ 2 vế "Hiện tại [${obsId}]: ... / Kỳ vọng chuẩn: ...".`,
          );
        }
      }
    }
  }

  // 4c. v2.3 / v2.4 DOM Companion File Validation
  let hasDomCompanion = false;
  let hasDomApiSection = false;
  if (!isFlowSpec && isV23 && domCompanionEntry) {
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
        const domRes = lintDomCompanionFile(domPath, report, definedIds, fld42IdSet, coveredB1Refs);
        hasDomCompanion = domRes.hasDomHooksTable;
        hasDomApiSection = domRes.hasDomApiSection;
        if (domRes.hasListScopeHook) hasListScopeHook = true;
        if (domRes.hasSection42Hook) hasSection42Hook = true;
      }
    }
  }

  // Coverage checks for §4.1 Region Split (>= 12 FLDs), Size Budget (v2.3 / v2.4), §4.3 (v2.1/v2.2), §A & DOM Hooks
  if (!isFlowSpec && fld41Numbers.length >= 12) {
    if (fld41Subsections.size < 2) {
      report.warn(
        fld41Numbers[0].lineNo,
        'REGION_SPLIT',
        `§4.1 có ${fld41Numbers.length} FLD (≥ 12) nhưng chưa tách thành các tiểu mục vùng giao diện 4.1.1, 4.1.2... theo thứ tự từ trên xuống.`,
      );
    }
    if (isV22) {
      const sec4 = sections.find((s) => s.level === 2 && getSectionKey(s.title) === '4');
      const sec4Text = sec4 ? sec4.lines.map((l) => l.text).join('\n') : '';
      if (!/Bản đồ vùng UI|UI Region Map/i.test(sec4Text)) {
        report.warn(
          sec4 ? sec4.startLine : fld41Numbers[0].lineNo,
          'REGION_SPLIT',
          `§4 có ${fld41Numbers.length} FLD (≥ 12) — bản ${templateVersion} cần có khối "Bản đồ vùng UI (UI Region Map)" gọn ở đầu §4 để Manual QA dễ định vị.`,
        );
      }
    }
  }
  if (!isFlowSpec && isV24 && !isSliceSpec) {
    const byteSize = Buffer.byteLength(content, 'utf8');
    if (lines.length > V24_SIZE_BUDGET_LINES || byteSize > V24_SIZE_BUDGET_BYTES || fld41Numbers.length > V24_SIZE_BUDGET_FLDS) {
      const kb = (byteSize / 1024).toFixed(1);
      report.warn(
        1,
        'SIZE_BUDGET',
        `Spec v2.4 vượt Dual Size Budget (${lines.length} dòng / ${kb} KB / ${fld41Numbers.length} FLD ở §4.1; ngưỡng ≤ ${V24_SIZE_BUDGET_LINES} dòng, ≤ ${(V24_SIZE_BUDGET_BYTES / 1024).toFixed(0)} KB, ≤ ${V24_SIZE_BUDGET_FLDS} nhóm FLD) — hãy cắt lặp, chuyển kỹ thuật sang _dom/ hoặc tách Feature Slice (§1.4).`,
      );
    }
  } else if (!isFlowSpec && isV23 && !isSliceSpec) {
    if (lines.length > V23_SIZE_BUDGET_LINES || fld41Numbers.length > V23_SIZE_BUDGET_FLDS) {
      report.warn(
        1,
        'SIZE_BUDGET',
        `Spec v2.3 vượt Size Budget (${lines.length} dòng / ${fld41Numbers.length} FLD ở §4.1; ngưỡng khuyến nghị ≤ ${V23_SIZE_BUDGET_LINES} dòng và ≤ ${V23_SIZE_BUDGET_FLDS} FLD) — hãy cắt lặp hoặc tách Feature Slice (§1.4) theo mô hình Hub + Slice.`,
      );
    }
  }
  if (!isFlowSpec && !isV23 && constrainedFldIds.size > 0) {
    const missingTestData = [];
    let firstMissingLine = 1;
    for (const [fldId, info] of constrainedFldIds.entries()) {
      if (!coveredTestDataFlds.has(fldId)) {
        if (missingTestData.length === 0) firstMissingLine = info.lineNo;
        missingTestData.push(fldId);
      }
    }
    if (missingTestData.length > 0) {
      report.warn(
        firstMissingLine,
        'TESTDATA_COVERAGE',
        `Các field có ràng buộc ở §4.1 chưa có dòng dữ liệu mẫu trong §4.3: ${missingTestData.join(', ')}.`,
      );
    }
  }
  if (!isFlowSpec && !isV24 && hasInteractiveEventAction && !hasSectionA) {
    report.warn(1, 'MISSING_EVENT_SECTION', '§4.1 có nút/thao tác Submit hoặc gọi AJAX nhưng tài liệu thiếu mục "## A. Event → System Response".');
  }
  if (!isFlowSpec && isV24 && hasInteractiveEventAction && hasDomCompanion && !hasDomApiSection && report.screenTier === 'Tier 1 (Core)') {
    report.warn(1, 'DOM_COMPANION_API_MISSING', 'Spec v2.4 (Tier 1) có thao tác Submit/AJAX nhưng DOM Companion thiếu Mục 3 "API / Network & Mutation Repeatability".');
  }

  const hasAnyDomHooks = hasDomCompanion || hasSectionB1;
  const domHooksLabel = isV23 && hasDomCompanion ? 'DOM Companion' : '§B.1';
  if (!isFlowSpec && isV22 && interactiveFldIds.size > 0) {
    if (!hasAnyDomHooks && report.screenTier === 'Tier 1 (Core)') {
      report.warn(
        1,
        isV23 ? 'MISSING_DOM_COMPANION' : 'MISSING_B1_TIER1',
        isV23
          ? 'Screen Tier là "Tier 1 (Core)" nhưng chưa khai báo file DOM Companion (_dom/<slug>-dom.md) ở §0.'
          : 'Screen Tier là "Tier 1 (Core)" nhưng tài liệu thiếu mục "### B.1 DOM Hooks" (5 cột Automation-Ready).',
      );
    }
    if (hasAnyDomHooks) {
      const missingB1 = [];
      let firstMissingLine = 1;
      for (const [fldId, info] of interactiveFldIds.entries()) {
        if (!coveredB1Refs.has(fldId)) {
          if (missingB1.length === 0) firstMissingLine = info.lineNo;
          missingB1.push(fldId);
        }
      }
      if (missingB1.length > 0) {
        report.warn(
          firstMissingLine,
          'B1_COVERAGE',
          `${domHooksLabel} chưa bao phủ các interactive FLD ở §4.1: ${missingB1.join(', ')}.`,
        );
      }

      if (report.screenTier === 'Tier 1 (Core)') {
        const activeStIds = [...definedIds.entries()].filter(([id, m]) => /^ST-\d+$/.test(id) && !m.deprecated).map(([id]) => id);
        const activeMsgIds = [...definedIds.entries()].filter(([id, m]) => /^MSG-\d+$/.test(id) && !m.deprecated).map(([id]) => id);
        const coveredStCount = [...coveredB1Refs].filter((id) => /^ST-\d+$/.test(id)).length;
        const coveredMsgCount = [...coveredB1Refs].filter((id) => /^MSG-\d+$/.test(id)).length;
        if (activeStIds.length >= 3 && coveredStCount < 2) {
          report.warn(
            1,
            'B1_STATE_MSG_COVERAGE',
            `${domHooksLabel} (Tier 1) mới phủ ${coveredStCount}/${activeStIds.length} ST-xx — nên bổ sung locator cho các trạng thái UI chính (modal, empty, loading, success).`,
          );
        }
        if (activeMsgIds.length >= 2 && coveredMsgCount === 0) {
          report.warn(
            1,
            'B1_STATE_MSG_COVERAGE',
            `${domHooksLabel} (Tier 1) chưa phủ MSG-xx container nào (${activeMsgIds.length} MSG ở §6) — nên bổ sung locator cho các vùng hiển thị thông báo chính.`,
          );
        }
        if (fld42Numbers.length > 0 && (!hasListScopeHook || !hasSection42Hook)) {
          const missingParts = [];
          if (!hasListScopeHook) missingParts.push('Container/Card Scope (SCOPE-01 / LIST-ITEM)');
          if (!hasSection42Hook) missingParts.push('Read-Only Assertion Hook cho cột §4.2');
          report.warn(
            1,
            'B1_LIST_SCOPE',
            `${domHooksLabel} (Tier 1 có §4.2) thiếu ${missingParts.join(' và ')} — cần bổ sung để tránh Playwright Strict Mode Violation và phục vụ assert bảng/danh sách.`,
          );
        }
      }
    }
  }

  // 5. Inline [OBS-xx] Check (Error vs Warning)
  const bodyWithoutOpenIssues = sections
    .filter((s) => !isOpenIssuesSection(s))
    .map((s) => s.lines.map((l) => l.text).join('\n'))
    .join('\n');

  for (const [obsId, info] of issues.entries()) {
    if (!obsId.startsWith('OBS-')) continue;
    const inlineRegex = new RegExp(`\\[${obsId}\\]`);
    const hasInline = inlineRegex.test(bodyWithoutOpenIssues);
    const hasSpecificTargetId = ID_TOKEN_REGEX.test(stripCrossDocRefs(info.impact));
    ID_TOKEN_REGEX.lastIndex = 0;

    if (!hasInline) {
      if (info.type === 'OBS-Anomaly' && hasSpecificTargetId) {
        report.error(
          info.lineNo,
          'OBS_INLINE',
          `§${info.sectionKey} (${obsId} — OBS-Anomaly) ảnh hưởng tới ID cụ thể (${info.impact}) nhưng chưa gắn tag inline "[${obsId}]" tại dòng tương ứng.`,
        );
      } else if (info.type === 'OBS-Anomaly') {
        report.warn(
          info.lineNo,
          'OBS_INLINE',
          `§${info.sectionKey} (${obsId} — OBS-Anomaly cấp trang/mục con) chưa gắn tag inline "[${obsId}]" trong thân tài liệu.`,
        );
      } else if (info.type === 'OBS-Legacy') {
        report.warn(
          info.lineNo,
          'OBS_INLINE',
          `§${info.sectionKey} (${obsId} — OBS-Legacy) nên gắn tag inline "[${obsId}]" tại dòng liên quan để Tester dễ nhận diện.`,
        );
      }
    }
  }

  // 6. Optional Test Case Cross-Check (--with-tc)
  if (options.withTc) {
    const tcPath = resolveTestcasePath(filePath);
    if (tcPath && fs.existsSync(tcPath)) {
      lintTestcaseAgainstSpec(tcPath, report, issues, definedIds, domOnlyIds);
    } else {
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

function lintDomCompanionFile(domPath, specReport, definedIds, fld42IdSet, coveredB1Refs) {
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
  let hasDomHooksTable = false;
  let hasListScopeHook = false;
  let hasSection42Hook = false;
  let hasDomApiSection = false;

  for (const sec of sections) {
    const key = getSectionKey(sec.title);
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

      if (key === '1') {
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const sid = (r.cells[0] || '').replace(/`/g, '').trim();
          if (/^SCOPE-\d+$/.test(sid)) {
            definedScopes.add(sid);
            if (/LIST-ITEM|CARD|ROW|THẺ|DÒNG|TỪNG TÁC PHẨM/i.test(r.cells[1] || '')) {
              hasListScopeHook = true;
            }
          }
        }
      } else if (key === '2') {
        hasDomHooksTable = true;
        if (tbl.expectedCols < 5) {
          prefixedReport.warn(
            tbl.startLine,
            'DOM_COMPANION_COLS',
            `Mục 2 DOM Companion cần đủ 5 cột Automation-Ready (hiện có ${tbl.expectedCols}).`,
          );
        }
        for (const r of tbl.rows) {
          if (isEmptyReviewedRow(r.cells) || r.cells[0] === '-') continue;
          const refCell = (r.cells[0] || '').replace(/`/g, '').trim();
          const scopeMatch = refCell.match(/^(SCOPE-\d+)(?:\s*\([^)]+\))?$/);
          const idMatch = refCell.match(/^((?:FLD|ST|MSG)-\d+)(?:\s*\([^)]+\))?$/);
          if (scopeMatch) {
            const refId = scopeMatch[1];
            hasListScopeHook = true;
            if (definedScopes.size > 0 && !definedScopes.has(refId)) {
              prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" chưa khai báo ở Mục 1 (Container & Scope Hooks).`);
            }
            coveredB1Refs.add(refId);
          } else if (idMatch) {
            const refId = idMatch[1];
            const def = definedIds.get(refId);
            const expectedPrefix = refId.startsWith('FLD-') ? '4' : refId.startsWith('ST-') ? '3' : '6';
            if (!def || !def.sectionKey.startsWith(expectedPrefix)) {
              prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" không tồn tại trong §${expectedPrefix} của Spec chính.`);
            } else if (def.deprecated) {
              prefixedReport.error(r.lineNo, 'DOM_SYNC', `Mục 2: "${refId}" đã Deprecated trong §${expectedPrefix} của Spec chính.`);
            } else {
              coveredB1Refs.add(refId);
              if (fld42IdSet.has(refId)) hasSection42Hook = true;
            }
          }
        }
      } else if (key === '3' && /API|Network|Repeatability|Event/i.test(sec.title)) {
        if (tbl.rows.some((r) => !isEmptyReviewedRow(r.cells) && r.cells[0] !== '-')) {
          hasDomApiSection = true;
        }
      }
    }
  }

  return { hasDomHooksTable, hasListScopeHook, hasSection42Hook, hasDomApiSection };
}

function extractImpactedIdsWithScope(impactText) {
  const cleaned = stripCrossDocRefs(impactText || '');
  const results = [];
  for (const m of cleaned.matchAll(ID_TOKEN_REGEX)) {
    const targetId = m[1];
    const endIdx = (m.index || 0) + m[0].length;
    const after = cleaned.slice(endIdx);
    // Detect scoped sub-branch annotation like "FLD-01 (nhánh ký tự &/#)" or "`FLD-01` (chỉ khi chọn exlrank)"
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

  const siblingPath = path.resolve(dir, '../testcases', tcFileName);
  if (fs.existsSync(siblingPath)) return siblingPath;
  const sameDirPath = path.resolve(dir, tcFileName);
  if (fs.existsSync(sameDirPath)) return sameDirPath;
  return siblingPath;
}

function lintTestcaseAgainstSpec(tcPath, specReport, issues, definedIds = new Map(), domOnlyIds = new Set()) {
  const tcContent = fs.readFileSync(tcPath, 'utf8');
  const { sections } = parseMarkdownStructure(tcContent);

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
  const anomalyImpactedIds = new Map(); // targetId -> [{ issueId, type, status, scoped, scopeNote }]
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

  for (const tcTable of tcTables) {
    if (tcTable.expectedCols !== 9) {
      specReport.error(tcTable.startLine, 'TC_COLS', `[${path.basename(tcPath)}] Bảng Test Case phải có đúng 9 cột (hiện có ${tcTable.expectedCols}).`);
    }

    for (const row of tcTable.rows) {
      if (row.cells.length < 9) continue;
      const tcId = row.cells[0];
      const note = row.cells[8];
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

      // Transitive check: flag Auto: Yes referencing an ID impacted by an unresolved OBS-Anomaly or AS, or marked [DOM-only]
      const specRefIds = new Set([...stripCrossDocRefs(note).matchAll(ID_TOKEN_REGEX)].map((m) => m[1]));
      for (const refId of specRefIds) {
        if (domOnlyIds.has(refId)) {
          const impacts = anomalyImpactedIds.get(refId) || [];
          const onlyScopedImpacts = impacts.length > 0 && impacts.every((h) => h.scoped);
          if (!onlyScopedImpacts) {
            specReport.error(
              row.lineNo,
              'TC_DOM_ONLY_BLOCK',
              `[${path.basename(tcPath)}] ${tcId} đang đặt "Auto: Yes" nhưng trỏ vào ${refId} mang nhãn "[DOM-only]" (chưa verify runtime). Phải đặt "Auto: Blocked ([CL-xx], dom-only)".`,
            );
          }
        }
        if (!anomalyImpactedIds.has(refId)) continue;
        for (const hit of anomalyImpactedIds.get(refId)) {
          if (directRefs.has(hit.issueId)) continue;
          // Scoped impact like "FLD-01 (nhánh ký tự &/#)" should not false-block Happy Path Auto: Yes TCs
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

  // Coverage check: every active AC / E2E-AC / BR / MSG / DL / OP / OUT / CALC in Spec must be referenced in Test Case file
  const tcMentionedIds = new Set([...stripCrossDocRefs(tcContent).matchAll(ID_TOKEN_REGEX)].map((m) => m[1]));
  const uncoveredSpecIds = [];
  for (const [id, meta] of definedIds.entries()) {
    if (meta.deprecated) continue;
    if (/^(?:E2E-AC|AC|BR|MSG|DL|OP|OUT|CALC)-\d+$/.test(id)) {
      if (!tcMentionedIds.has(id)) {
        uncoveredSpecIds.push(id);
      }
    }
  }
  if (uncoveredSpecIds.length > 0) {
    specReport.warn(
      1,
      'TC_COVERAGE',
      `[${path.basename(tcPath)}] Các mã Spec chưa được phủ/truy vết trong file Test Case: ${uncoveredSpecIds.join(', ')}.`,
    );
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

      rows.push({
        docId: report.docId || '—',
        title: report.title || path.basename(file, '.md'),
        specType: report.specType || report.templateVersion,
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
    '| Doc ID | Chức năng / Màn hình | Loại Spec | Version | Trạng thái | Open Issues | File |',
    '|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| \`${r.docId}\` | ${r.title.replace(/\|/g, '\\|')} | ${r.specType} | ${r.version} | ${r.status} | ${r.issues} | ${r.link} |`),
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

  // Validate explicit CLI targets exist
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
  let checkedV2 = 0;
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
    checkedV2 += 1;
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
  console.log(`Summary: ${checkedV2} spec(s) checked, ${skippedLegacyCount} legacy skipped, ${totalErrors} error(s), ${totalWarnings} warning(s).`);

  if (totalErrors > 0 || (flags.strict && totalWarnings > 0)) {
    process.exit(1);
  }
  process.exit(0);
}

main();
