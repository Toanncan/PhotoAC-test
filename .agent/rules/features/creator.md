# Feature Catalog: Creator Features — Photo-AC & Illust-AC

> **On-Demand Feature Catalog:** Đọc tài liệu này khi làm việc với bất kỳ task nào liên quan đến:
> Creator Ranking, Upload tác phẩm, Quản lý portfolio, Creator Dashboard.

---

## Feature Parity Matrix — Creator

| Tính năng | Photo-AC | Illust-AC | Ghi chú |
|---|:---:|:---:|---|
| **Creator Ranking** | ✅ | ✅ | Page: `ranking.page.ts` / Spec: `ranking.spec.ts` |
| **Upload tác phẩm mới** | ✅ | ✅ | Page: `upload.page.ts` / Spec: `upload.spec.ts` (Illust-AC: `/creator/upload.php`) |
| **Danh sách & Tìm kiếm tác phẩm** | ✅ | ✅ | Photo-AC: `photo-list.page.ts` (`/creator/list`); Illust-AC: `illust-list.page.ts` (`/creator/upload_lst.php`) |
| **Chỉnh sửa tác phẩm (Edit)** | ✅ | ✅ | Điều hướng từ trang List: Photo-AC `/creator/dataedit/[id]`; Illust-AC `/creator/upload.php?mode=read&no=[id]` *(chỉ hiển thị nút `編集` khi trạng thái là `審査中`)* |
| **Xóa tác phẩm (Delete)** | ✅ | ✅ | Thao tác từ trang List (`photo-list.page.ts` / `illust-list.page.ts`). Illust-AC: bài mới đăng xóa trực tiếp qua `?mode=del&no=[id]` (không có modal); bài quá thời hạn mở modal yêu cầu xóa `#delReqModal` |
| **Creator Dashboard** | ✅ | ✅ | Thống kê lượt xem / tải |
| **AI-generated label** | ✅ | ✅ | Đánh dấu tác phẩm do AI tạo khi upload |

---

## Session Isolation — Creator Role

```typescript
// Creator session được inject từ project config:
// chromium-creator (.auth/creator.json)
// firefox-creator  (.auth/creator-firefox.json)

// TUYỆT ĐỐI KHÔNG hardcode trong spec:
// test.use({ storageState: '.auth/creator.json' }); ← SAI

// ĐỂ PROJECT tự inject (playwright.config.ts):
// Project "chromium-creator" đã cấu hình storageState sẵn
```

---

## Quy Trình Bắt Buộc Khi Viết Creator Test

```
1. Xác định feature có trên site (photo-ac/ hay illust-ac/)
2. Dùng đúng role: Creator session từ chromium-creator / firefox-creator
3. Không viết test Download/Receipts cho Creator (không áp dụng)
4. Mở browser verify DOM trước khi viết locator cho upload form
```

---

## Thêm Feature Creator Mới

Khi có feature Creator mới (VD: Creator Analytics, Creator Earnings):
1. Inspect DOM thực tế trên browser
2. Thêm vào Feature Parity Matrix bên trên
3. Tạo `src/pages/creator/<feature>.page.ts`
4. Tạo `src/tests/creator/<feature>.spec.ts`
5. Update file này với behavior matrix của feature mới
