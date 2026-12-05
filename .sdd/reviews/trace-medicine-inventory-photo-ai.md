# Báo cáo trace — medicine-inventory Ảnh & Trích xuất AI

- **Result:** PENDING HUMAN REVIEW; retrospective reconciliation of merged implementation, not execution authorization.
- **Spec / Plan / Tasks:** [SPEC v1.0.0](../features/medicine-inventory/SPEC.md), [PLAN v1.0.0](../features/medicine-inventory/PLAN.md), [TASKS v1.0.0](../features/medicine-inventory/TASKS.md); all revised scopes pending Human review.
- **Exact verification:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run` PASS — 11 files, 76/76 tests. Current rerun, not inferred from previous chat.

## Ma trận truy vết yêu cầu

Tất cả đường dẫn dưới đây tính từ gốc repository. Tên test tham chiếu các assertion thực tế, không phải bằng chứng dịch vụ thật.

| Requirement / AC | Design / code | Tests | Coverage / task |
| :--- | :--- | :--- | :--- |
| REQ-001/002/012; AC13 | domain/medicine.ts name-or-photo; usecase/create-medicine.ts; interface/http/medicine-schemas.ts and medicine-controller.ts (all under src/) | tests/medicine-photo-ai.test.ts: JSON/form name-only, photo-only, both, whitespace name, neither | COVERED local route/domain; T010/T011/T013 |
| REQ-012; AC14 | src/infra/mongodb/medicine-model.ts, mongoose-medicine-repository.ts; src/interface/http/medicine-presenter.ts | tests/medicine-photo-persistence.test.ts: legacy fields null, retain public ID on stock save; photo-ai test: HTTP excludes public ID and GET matches create | COVERED with mocked queries; T010/T013 |
| REQ-013; AC15 | src/shared/app.ts guard before routes; src/interface/http/image-upload.ts requireImage/optionalImage, MIME/structure/5 MB; medicine-routes.ts | tests/medicine-photo-ai.test.ts: unauthenticated both routes, missing extraction photo, malformed/MIME/oversize both routes | COVERED exercised paths; VP8X limitation below; T011/T013 |
| REQ-014; AC16 | src/usecase/create-medicine.ts upload/save/cleanup; src/infra/cloudinary/cloudinary-dose-log-media.ts optional folder | tests/medicine-photo-ai.test.ts: DB save failure cleanup; tests/medicine-photo-cloudinary.test.ts: SDK mock folder options | COVERED local mocks; cleanup success/live provider not guaranteed; T010/T011/T013 |
| REQ-015; AC17 | src/usecase/medicine-name-extractor.ts port, extract-medicine-name.ts trim/length; src/infra/ai/gemini-medicine-name-extractor.ts prompt/inlineData; controller.extractName | tests/medicine-photo-ai.test.ts: name/null, no media upload/repository write, trim and >120 rejection | COVERED mocks; prompt fidelity/real-image quality not proven; T012/T013 |
| REQ-016; AC18 | Gemini adapter missing config, JSON validation, catch/fixed warnings, 7000ms timer + AbortController/finally | tests/medicine-photo-ai.test.ts: missing key, malformed JSON/null/number, provider rejection, mocked AbortError HTTP200, fake-timer 7s null/timer cleanup | COVERED listed cases; no distinct live 429/cancellation test; T012/T013 |
| NFR-004/008 | src/interface/http/error-mapper.ts ENG-02 incl MulterError; presenter excludes internal ID; Gemini adapter fixed logs | photo-ai tests assert four error keys and absent photoPublicId; source inspection verifies no provider message concatenation | COVERED local responses; no live secret/log audit; T011/T012/T013 |
| NFR-009 | Extract usecase only depends on extractor port, never repository/media | photo-ai extraction tests assert no upload/save | COVERED mocks; T012/T013 |
| NFR-010; AC19 | shared image validation extracted from dose-log validator; dynamic media default remains medicine-reminder/dose-logs; frozen confirm result unchanged | tests/medicine-photo-cloudinary.test.ts default folder; existing dose-log test suite and inventory confirmation regressions pass | COVERED local regressions; no Atlas concurrency proof; T011/T013 |
| Baseline REQ-003–011, NFR-001–003/005–007; AC1–12 | Các đường dẫn list/add/update/confirm/trash/restore hiện có được giữ; việc bảo toàn ảnh/tên nullable do repository xử lý | tests/medicine-domain.test.ts, medicine-inventory-usecases.test.ts; tests/usecase/dose-log.test.ts cùng regression ảnh persistence | Hồi quy baseline PASS; đánh giá lịch sử trước đó vẫn giới hạn trong lần giao hàng gốc, không phải phê duyệt mới |

## Phát hiện nhất quán, khoảng trống và mồ côi

- Các ID REQ-001–011 và NFR-001–007 hiện có được giữ. Validation định danh REQ-001/002 được sửa một cách chủ ý; mệnh đề yêu cầu tên gốc không thể còn hiệu lực song song với việc tạo chỉ-bằng-ảnh. REQ-012–016 / NFR-008–010 / AC13–19 mới mở rộng cùng tính năng.
- Các dấu hoàn thành T001–T009 và execution record được giữ. T010–T014 mô tả phần mở rộng quan sát được và hướng xử lý kiểm toán đang chờ; không bịa grant hay yêu cầu chạy lại source.
- **Khoảng trống trace:** src/usecase/extract-medicine-name.ts.execute không có `@ears`; REQ-012–016 mới thêm được ánh xạ trong ma trận này nhưng chưa được chú thích trong source. Người dùng cấm sửa source trong task này; ghi nhận đây là thiếu chú thích trace inline, không âm thầm tuyên bố tuân thủ chú thích source đầy đủ.
- **Validation limitation:** inherited WebP VP8X-only header may pass; no full pixel decoding. REQ-013's malformed-image intent therefore has a known implementation limitation requiring Human disposition.
- Các test lỗi nhà cung cấp dùng SDK mock. Test timeout giả chứng minh fallback/dọn timer, không phải hủy Gemini thật hay đảm bảo tổng độ trễ HTTP. MongoDB query mock chỉ chứng minh mapping; không có test schema/index/migration trên Atlas.
- Contract frozen `alarm-occurrence-confirmation-v1` v1.0.0 không đổi; `/sdd-sync: N/A`. Phê duyệt profile/feature đã sửa đang chờ; không có code/test hay artifact dose-log nào bị sửa trong task tài liệu này.
- Registry/profile previously lagged merged implementation; current update records observed bindings without transferring old Human approval to Gemini/new scope.

## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Scope:** Photo/AI extension trace for medicine-inventory, SPEC v1.0.0.
- **Khuyến nghị:** Đánh giá ma trận, tương thích tên nullable, hạn chế VP8X và thiếu @ears inline; chấp nhận các giới hạn đã ghi hoặc ủy quyền một task khắc phục riêng. Không tuyên bố mọi ảnh sai định dạng hay kết quả nhà cung cấp thật đã được kiểm chứng.
- **Evidence:** Source inspection, three named extension test files, baseline regressions and exact verification PASS 76/76.
- **Risks and assumptions:** External AI/media processing and no live provider/Atlas tests; source annotation gap; no retrospective grants.
- **Phương án thay thế đã cân nhắc:** Sửa source bị cấm; giữ bằng chứng về các khoảng trống thay vì bịa test hoặc chú thích.
- **Quyết định cần con người:** Ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho báo cáo này và các artifact đã sửa.

## Đánh giá cuối cùng của con người

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Disposition VP8X and inline trace gaps; review Photo/AI post-code report.
