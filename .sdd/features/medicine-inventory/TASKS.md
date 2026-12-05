# Nhiệm vụ — medicine-inventory

- Phiên bản: 1.0.0
- Trạng thái: DRAFT
- Feature: `medicine-inventory`
- Ngữ cảnh: `.sdd/features/medicine-inventory/CONTEXT.md` — extension `DRAFT`
- Đặc tả: `.sdd/features/medicine-inventory/SPEC.md` v1.0.0 — `DRAFT`
- Plan: `.sdd/features/medicine-inventory/PLAN.md` v1.0.0 — `DRAFT`
- Architecture Profile: `.sdd/architecture-profile.md` v1.1.0 — extension `PENDING HUMAN REVIEW`
- Quyền sở hữu dự án: `solo`
- Thực thi agent: `direct`
- Chủ sở hữu quyết định: Chủ dự án (Human) — Bin
- Ghi chú thực thi: Độ sẵn sàng của task không cấp execution grant. Chỉ `/add-execute` được cấp grant gắn với task sau preflight và Human checkpoint.

## Thứ tự task và đồ thị phụ thuộc

```text
T001 → T002 → T003 → T004 → T005 → T006 → T007
                         ↘ T008 → T009
```

- `T001`: đóng băng shared contract và boundary implementation.
- `T002`: triển khai invariant domain và state transition.
- `T003`: triển khai port và workflow usecase; bị chặn bởi T002.
- `T004`: triển khai interface Express/Zod; bị chặn bởi T003.
- `T005`: triển khai adapter Mongoose/MongoDB và idempotency atomic; bị chặn bởi T001 và T003.
- `T006`: tích hợp composition giữa interface và infrastructure; bị chặn bởi T004 và T005.
- `T007`: bổ sung test verification và evidence; bị chặn bởi T006.
- `T008`: chạy validation đã duyệt và kiểm tra kết quả; bị chặn bởi T007.
- `T009`: post-code review, trace và sync-back; bị chặn bởi T008.

## Hồ sơ task

- [x] T001 — Đóng băng contract alarm occurrence
- Evidence hoàn thành: `alarm-occurrence-confirmation-v1` v1.0.0 đã ở trạng thái `FROZEN` trong `.sdd/shared_context.md`; Producer `Alarm feature`, Consumer `Inventory`, dùng stable `alarm-occurrence-id`; Human checkpoint của Bin ngày 2026-11-24.
- Tham chiếu Intent: Intent Packet WHAT/DoD; `REQ-006`, `REQ-007`, `REQ-008`, `NFR-002`.
- Input và kết quả kỳ vọng: Shared contract `alarm-occurrence-confirmation-v1` đã ở trạng thái `FROZEN`; output/evidence được ghi nhận trong `.sdd/shared_context.md` với stable `alarm-occurrence-id`, producer Alarm feature, consumer Inventory và compatibility decision.
- Boundary layer và file: `.sdd/shared_context.md`; `.sdd/features/medicine-inventory/PLAN.md` contract section nếu cần cập nhật; không sửa source.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: none`.
- Ước lượng công sức: 1–2 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: Architecture Profile v1.0.0 `APPROVED`; validation sau docs-only: N/A — không có command phù hợp để kiểm tra contract Markdown.
- Loại scope: shared/public contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; Human đã phê duyệt contract producer/consumer trước khi đóng băng shared context.
- Shared contract và sync-back: Contract owner Bin; `/sdd-trace` decision: APPLIED — trace `REQ-006`, `REQ-007`, `REQ-008`, `NFR-002` → `alarm-occurrence-confirmation-v1` v1.0.0 → Inventory `ConfirmTakenUseCase`; `/sdd-sync`: APPLIED — producer Alarm feature, consumer Inventory, stable `alarm-occurrence-id`, xác nhận trùng lặp không trừ lần hai; Human checkpoint Bin ngày 2026-11-24.
- Tuyến review rủi ro cao: Human review shared contract và idempotency boundary.
- Post-code review: N/A cho docs-only task; contract review và sync evidence bắt buộc.
- Mức sẵn sàng thực thi: sequential-handoff; direct; exclusive ownership `.sdd/shared_context.md` và contract record.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-006`, `#REQ-007`, `#REQ-008`.

- [x] T002 — Triển khai invariant domain cho medicine
- Evidence thực thi: Thực thi trực tiếp qua `/add-execute`; runtime identity/enforcement `UNVERIFIED`; boundary thay đổi `src/domain/medicine.ts`, `src/domain/medicine-unit.ts`, `src/domain/quantity.ts`, `src/domain/domain-error.ts`; exact command `npx vitest run --passWithNoTests` thoát với mã 0, không tìm thấy file test. T002 hoàn tất; post-code review vẫn bắt buộc.
- Tham chiếu Intent: Intent Packet WHAT/DoD; `REQ-001`, `REQ-002`, `REQ-003`, `REQ-004`, `REQ-005`, `NFR-001`, `NFR-003`.
- Input và kết quả kỳ vọng: Chưa có domain implementation; output là medicine aggregate/value rules cho unit được phép, decimal exactness, initial quantity zero, dose dương, quantity không âm, cộng tồn và active/trash transition.
- Boundary layer và file: `src/domain/medicine.ts`, `src/domain/medicine-unit.ts`, `src/domain/quantity.ts`, `src/domain/domain-error.ts`.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T001`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: TypeScript/Node.js và test Vitest đã `APPROVED`; exact command `npx vitest run --passWithNoTests`.
- Loại scope: business-data mutation.
- Human checkpoint: APPROVED — Bin, 2026-11-24; execution checkpoint cho domain behavior trong T002.
- Shared contract và sync-back: Không mutate shared contract; trace `REQ-XXX` trong source; `/sdd-sync: N/A`.
- Tuyến review rủi ro cao: Human review quantity invariant, decimal preservation và lifecycle.
- Post-code review: bắt buộc; review boundary source/test sau delivery.
- Mức sẵn sàng thực thi: single-owned; direct; exclusive ownership `src/domain/`.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-005`, `#REQ-009`, `#REQ-010`, `#NFR-001`, `#NFR-003`.

- [x] T003 — Triển khai usecase và port cho inventory
- Tham chiếu Intent: Intent Packet WHAT/DoD; `REQ-001`–`REQ-011`, `NFR-001`–`NFR-005`.
- Input và kết quả kỳ vọng: Domain rule từ T002; output là workflow và port usecase cho create/list/add/update/confirm-taken/trash/restore, không truy cập framework hoặc database trực tiếp.
- Boundary layer và file: `src/usecase/create-medicine.ts`, `list-active-medicines.ts`, `add-medicine-stock.ts`, `update-medicine.ts`, `confirm-medicine-taken.ts`, `list-trash-medicines.ts`, `restore-medicine.ts`, `move-medicine-to-trash.ts`, `medicine-repository.ts`, `alarm-occurrence-consumption.ts`.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T002`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: TypeScript/Vitest `APPROVED`; `npx vitest run --passWithNoTests`.
- Loại scope: business-data mutation + shared/public contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho workflow confirm-taken và idempotency trong T003.
- Shared contract và sync-back: Tiêu thụ contract từ T001; không tự đổi shape; `/sdd-trace` cho mọi REQ; `/sdd-sync` sau integration.
- Tuyến review rủi ro cao: Human review idempotency, state lifecycle và boundary toàn cục không đăng nhập.
- Post-code review: bắt buộc.
- Mức sẵn sàng thực thi: single-owned; direct; exclusive ownership `src/usecase/`.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-001` đến `#NFR-005`.

- [x] T004 — Triển khai interface Express và Zod
- Tham chiếu Intent: Intent Packet WHAT/DoD; `REQ-001`–`REQ-011`, `NFR-004`, `NFR-005`.
- Input và kết quả kỳ vọng: Usecase interface từ T003; output là request schema, controller, route, presenter và ánh xạ lỗi 400 an toàn.
- Boundary layer và file: `src/interface/http/medicine-routes.ts`, `medicine-controller.ts`, `medicine-schemas.ts`, `error-mapper.ts`, `medicine-presenter.ts`.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T003`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: Express/Zod/TypeScript `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Loại scope: boundary permission/security/dependency/runtime configuration; không thêm authentication.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho internal route và boundary global no-login trong T004.
- Shared contract và sync-back: Nhận `alarm-occurrence-id` theo T001; không mutate producer contract; `/sdd-sync` sau integration.
- Tuyến review rủi ro cao: Human review safe error contract và việc phơi bày nội bộ không đăng nhập.
- Post-code review: bắt buộc.
- Mức sẵn sàng thực thi: single-owned; direct; exclusive ownership `src/interface/`.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-004`, `#NFR-005`.

- [x] T005 — Triển khai adapter Mongoose và MongoDB Atlas
- Tham chiếu Intent: Intent Packet WHAT/DoD; `REQ-001`, `REQ-004`, `REQ-006`–`REQ-011`, `NFR-001`, `NFR-002`.
- Input và kết quả kỳ vọng: Repository port từ T003 và contract T001; output là model/repository, connection boundary không chứa credential, cùng cơ chế persistence atomic bảo đảm at-most-one deduction.
- Boundary layer và file: `src/infra/mongodb/mongoose-connection.ts`, `medicine-model.ts`, `mongoose-medicine-repository.ts`, `alarm-occurrence-consumption-store.ts`.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T001, T003`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: MongoDB Atlas/Mongoose `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Loại scope: persistence schema/business-data mutation + dependency/runtime configuration.
- Human checkpoint: APPROVED — Bin, 2026-11-24; backup evidence và rollback plan bắt buộc nếu phát sinh migration/data mutation; T005 không tự chạy migration hoặc kết nối production.
- Shared contract và sync-back: Triển khai consumer semantics của T001; `/sdd-trace` bắt buộc; `/sdd-sync` trước delivery.
- Tuyến review rủi ro cao: Human review atomicity, schema, connection config và secret boundary.
- Post-code review: bắt buộc.
- Mức sẵn sàng thực thi: single-owned; direct; exclusive ownership `src/infra/`.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001`, `#REQ-004`, `#REQ-006` đến `#REQ-011`, `#NFR-001`, `#NFR-002`.

- [x] T006 — Tích hợp boundary composition
- Tham chiếu Intent: Intent Packet WHAT/DoD; toàn bộ locked scope và hướng phụ thuộc ARCH-01.
- Input và kết quả kỳ vọng: Domain, usecase, interface và infra đã hoàn tất; output là composition tối thiểu nối Express routes → usecases → ports → adapters, không thêm alarm scheduler hoặc build/deploy.
- Boundary layer và file: Tạo `src/shared/medicine-inventory-composition.ts` (khởi tạo và ghép repository, consumption store, usecase, controller, Express router); tạo `src/shared/app.ts` (Express app factory, `express.json()`, mount inventory route, gắn error handler; không kết nối Atlas hoặc gọi `app.listen()`); cập nhật `src/shared/index.ts` để export app factory và composition. Không sửa file đã hoàn tất trong `src/domain/`, `src/usecase/`, `src/interface/`, `src/infra/` trừ khi cần export bổ sung; không sửa `package.json`.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T004, T005`.
- Ước lượng công sức: 2–3 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: Express/Mongoose/Zod/TypeScript `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Loại scope: permission/security/dependency/runtime configuration + boundary persistence/business-data mutation.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho composition/runtime configuration và không ghi secret trong T006.
- Shared contract và sync-back: Xác minh mapping producer/consumer của contract T001; `/sdd-sync` bắt buộc trước delivery.
- Tuyến review rủi ro cao: Human review boundary, việc phơi bày nội bộ không đăng nhập và contract compatibility.
- Post-code review: bắt buộc.
- Mức sẵn sàng thực thi: sequential-handoff; direct; danh sách file composition độc quyền được chốt trước grant.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`.

- [x] T007 — Bổ sung unit test, integration test và test idempotency
- Tham chiếu Intent: Intent Packet DoD; toàn bộ REQ và NFR trong locked scope.
- Input và kết quả kỳ vọng: Domain/usecase/interface/infra đã triển khai; output là test cho initial zero, add/dose không hợp lệ, decimal `0.5`, cộng dồn, clamp zero, cảnh báo đỏ, trash/restore, alarm occurrence trùng lặp và shared inventory.
- Boundary layer và file: `tests/` và fixture chỉ dùng cho test; không sửa source để làm test pass ngoài boundary của task.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T006`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: Vitest `APPROVED`; `npx vitest run --passWithNoTests`.
- Loại scope: none đối với test artifact; test mô phỏng business-data mutation không thao tác DB production.
- Human checkpoint: APPROVED — Bin, 2026-11-24; test-only scope, không dùng live DB; nếu test cần external Atlas hoặc data mutation thì phải dừng và xin checkpoint mới.
- Shared contract và sync-back: Test contract T001; `/sdd-trace` bắt buộc; `/sdd-sync` nếu test phát hiện contract drift.
- Tuyến review rủi ro cao: Human review invariant idempotency/concurrency.
- Post-code review: bắt buộc khi test thay đổi public/shared contract hoặc behavior.
- Mức sẵn sàng thực thi: single-owned; direct; exclusive ownership `tests/`.
- Trace requirement: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-001` đến `#NFR-007`.

- [x] T008 — Chạy validation đã duyệt và lập evidence
- Tham chiếu Intent: Intent Packet DoD; Bản đồ nhất quán của Plan và exact command trong Architecture Profile.
- Input và kết quả kỳ vọng: Source/test thay đổi từ T002–T007; output là kết quả ba lệnh approved, không chạy build vì Build `N/A`.
- Boundary layer và file: Không sửa source; chỉ ghi execution evidence theo `/add-execute` trong TASKS handoff state.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T007`.
- Ước lượng công sức: 1 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests` đều `APPROVED`; Build `N/A` vì chưa deploy.
- Loại scope: none.
- Human checkpoint: APPROVED — Bin, 2026-11-24; validation command đã approved, task grant và preflight vẫn bắt buộc trong T008.
- Shared contract và sync-back: Ghi evidence cho T001; `/sdd-trace` và `/sdd-sync` chưa kết luận delivery cho đến T009.
- Tuyến review rủi ro cao: N/A; lỗi còn lại được escalate lên Human.
- Post-code review: bắt buộc nếu validation liên quan source/test/config thay đổi.
- Mức sẵn sàng thực thi: sequential-handoff; direct; chỉ đọc/validation, không mutate DB.
- Trace requirement: Bản đồ nhất quán của Plan; toàn bộ REQ/NFR liên quan.

- [x] T009 — Post-code review và sync-back delivery
- Tham chiếu Intent: Intent Packet DoD; Feature Lock, Human review protocol và tuyến review của Plan.
- Input và kết quả kỳ vọng: Validation evidence từ T008; output là post-code review đã persist, quyết định trace/sync, rủi ro còn lại và delivery readiness record.
- Boundary layer và file: `.sdd/reviews/post-code-medicine-inventory-<timestamp>.md`, execution evidence trong `.sdd/features/medicine-inventory/TASKS.md`; chỉ cập nhật artifact review.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; `blockedBy: T008`.
- Ước lượng công sức: 1–2 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: Dùng evidence từ ba command đã `APPROVED`; không chạy command mới nếu chưa có profile entry.
- Loại scope: none đối với review artifact; delivery đã review phải bao phủ business-data mutation, dependency/runtime configuration và shared contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; Human Final Review cho post-code report trước Git validation/delivery trong T009.
- Shared contract và sync-back: Contract owner Bin xác nhận `/sdd-trace` và `/sdd-sync`; không đánh dấu complete khi sync evidence thiếu.
- Tuyến review rủi ro cao: Human review idempotency, persistence, boundary không đăng nhập và rủi ro rollback còn lại.
- Post-code review: bắt buộc; `.sdd/reviews/post-code-medicine-inventory-<timestamp>.md`.
- Mức sẵn sàng thực thi: sequential-handoff; direct; exclusive path cho review/evidence.
- Trace requirement: Toàn bộ `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011` và NFR liên quan.

## Photo & AI Extraction — hồ sơ task

**Cảnh báo governance:** TASKS v1.0.0, SPEC v1.0.0 và PLAN v1.0.0 là bản nháp đang chờ review. T010–T014 chỉ là mục evidence/đối chiếu hồi tố. Không có task extension nào được cấp grant; các mục này không cấp quyền hồi tố. Không chạy lại phần source đã merge. Human phải phân loại các khoảng trống và cấp quyền cho mọi scope remediation mới.

T009 → T010 → T011 → T012 → T013 → T014. ID mới chỉ áp dụng cho extension; T001–T009/lịch sử không bị đánh lại số. Source/tests đã tồn tại; checklist dưới đây ghi trạng thái governance đang chờ, không yêu cầu triển khai lại.

- [ ] T010 — Photo domain/persistence/create
- Tham chiếu Intent: REQ-001, REQ-002, REQ-012, REQ-014.
- Input và kết quả kỳ vọng: Implementation đã merge; field nullable, default legacy, internal public ID và cleanup.
- Boundary layer và file: src/domain/medicine.ts; src/usecase/create-medicine.ts; src/infra/mongodb/medicine-model.ts, mongoose-medicine-repository.ts; đợt hiện tại chỉ sửa .sdd.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; blockedBy: T009.
- Ước lượng công sức: 1–4 giờ; tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: binding baseline APPROVED; binding extension Gemini PENDING; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` chỉ là evidence quan sát được; approval command cho extension đang chờ.
- Loại scope: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; không có execution grant nào được quan sát/tạo hồi tố.
- Shared contract và sync-back: frozen occurrence v1.0.0 không đổi; /sdd-sync: N/A.
- Tuyến rủi ro cao/post-code: trace Photo/AI và report post-code; Human Final Review PENDING.
- Mức sẵn sàng thực thi: chỉ đối chiếu hồi tố; không chạy lại source đã hoàn tất hoặc dùng lại grant baseline.

- [ ] T011 — Shared image/media và HTTP được bảo vệ
- Tham chiếu Intent: REQ-013, REQ-014, NFR-008, NFR-010.
- Input và kết quả kỳ vọng: Implementation đã merge; JSON/multipart, folder động, thứ tự auth, an toàn DTO.
- Boundary layer và file: src/interface/http/image-upload.ts, dose-log-upload.ts, medicine-controller.ts, medicine-routes.ts, medicine-schemas.ts, medicine-presenter.ts, error-mapper.ts; src/infra/cloudinary/cloudinary-dose-log-media.ts; src/usecase/dose-log-media.ts; đợt hiện tại chỉ sửa .sdd.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; blockedBy: T010.
- Ước lượng công sức: 1–4 giờ; tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: binding Express/Multer/Cloudinary hiện có APPROVED; extension Photo/AI PENDING; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` chỉ là evidence quan sát được, approval cho extension đang chờ.
- Loại scope: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; không có execution grant nào được quan sát/tạo hồi tố.
- Shared contract và sync-back: frozen occurrence v1.0.0 không đổi; /sdd-sync: N/A.
- Tuyến rủi ro cao/post-code: trace Photo/AI và report post-code; Human Final Review PENDING.
- Mức sẵn sàng thực thi: chỉ đối chiếu hồi tố; không chạy lại source đã hoàn tất hoặc dùng lại grant baseline.

- [ ] T012 — Port/adapter/composition cho AI extraction
- Tham chiếu Intent: REQ-015, REQ-016, NFR-009.
- Input và kết quả kỳ vọng: Implementation đã merge; timeout/abort 7 giây, fallback an toàn, không persistence/upload.
- Boundary layer và file: src/usecase/medicine-name-extractor.ts, extract-medicine-name.ts; src/infra/ai/gemini-medicine-name-extractor.ts; src/shared/medicine-inventory-composition.ts; .env.example; đợt hiện tại chỉ sửa .sdd.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; blockedBy: T011.
- Ước lượng công sức: 1–4 giờ; tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: binding `@google/genai` PENDING HUMAN REVIEW; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` quan sát được PASS; không thực thi cho đến khi profile được review.
- Loại scope: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; không có execution grant nào được quan sát/tạo hồi tố.
- Shared contract và sync-back: frozen occurrence v1.0.0 không đổi; /sdd-sync: N/A.
- Tuyến rủi ro cao/post-code: trace Photo/AI và report post-code; Human Final Review PENDING.
- Mức sẵn sàng thực thi: chỉ đối chiếu hồi tố; không chạy lại source đã hoàn tất hoặc dùng lại grant baseline.

- [ ] T013 — Test mock Photo/AI và regression
- Tham chiếu Intent: REQ-012–016, NFR-008–010; AC13–19.
- Input và kết quả kỳ vọng: Implementation đã merge; provider mock, dữ liệu legacy, quyền riêng tư response, cleanup và regression dose-log.
- Boundary layer và file: tests/medicine-photo-ai.test.ts; tests/medicine-photo-persistence.test.ts; tests/medicine-photo-cloudinary.test.ts; đợt hiện tại chỉ sửa .sdd.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; blockedBy: T012.
- Ước lượng công sức: 1–4 giờ; tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: command Vitest cho extension `npx vitest run` quan sát được PASS (11 file/76 test); approval profile/command cho extension đang PENDING; không thực thi mới.
- Loại scope: none (test/docs evidence).
- Human checkpoint: extension review PENDING; không có execution grant nào được quan sát/tạo hồi tố.
- Shared contract và sync-back: frozen occurrence v1.0.0 không đổi; /sdd-sync: N/A.
- Tuyến rủi ro cao/post-code: trace Photo/AI và report post-code; Human Final Review PENDING.
- Mức sẵn sàng thực thi: chỉ đối chiếu hồi tố; không chạy lại source đã hoàn tất hoặc dùng lại grant baseline.

- [ ] T014 — Trace và review delivery bảo mật
- Tham chiếu Intent: tác động của REQ-001–016, NFR-001–010.
- Input và kết quả kỳ vọng: Implementation đã merge; đối chiếu evidence docs-only hiện tại.
- Boundary layer và file: `.sdd/reviews/trace-medicine-inventory-photo-ai.md`; `.sdd/reviews/post-code-medicine-inventory-photo-ai.md`; TASKS.md; chỉ trong đợt cập nhật tài liệu này.
- Owner và phụ thuộc: Chủ dự án (Human) — Bin; blockedBy: T013.
- Ước lượng công sức: 1–2 giờ; tín hiệu sizing: within-guideline.
- Binding profile và exact verification command: evidence exact hiện tại là `npx tsc --noEmit`, `npx eslint .` và `npx vitest run`; tất cả PASS (11 file/76 test); approval profile cho extension vẫn đang chờ.
- Loại scope: none cho đối chiếu docs-only; delivery gốc bao gồm public response, persistence, runtime config và xử lý bên ngoài.
- Human checkpoint: quyền audit này chỉ bao phủ các path SDD được nêu tên; Human Final Review của report vẫn PENDING.
- Shared contract và sync-back: frozen occurrence v1.0.0 không đổi; `/sdd-sync: N/A`.
- Tuyến rủi ro cao/post-code: cả hai report Photo/AI; Human Final Review PENDING.
- Mức sẵn sàng thực thi: đối chiếu docs-only hoàn tất; Human review đang chờ; không có task grant nào được tạo hoặc suy ra.

## Ghi chú thực thi và governance

- Chỉ `/add-execute` được cấp task execution grant. `TASKS.md` không tự cấp quyền chạy task.
- `Project Ownership: solo` xác định Human accountability; `Agent Execution: direct` xác định route hiện tại, không bỏ qua checkpoint.
- Không có task nào được chạy migration hoặc thao tác DB production. Nếu phát sinh schema/data mutation, phải backup trước, có rollback plan và Human checkpoint.
- Không tạo task cho alarm scheduling, notification, expiry, hard delete, complex audit, auth redesign/public deployment, AI drug lookup, diagnosis, treatment advice hoặc build. Visible-label extraction là extension đã được ghi riêng ở T010–T014.

## Trạng thái handoff hiện tại

### Photo & AI — đối chiếu tài liệu hiện tại
- Source/test implementation quan sát được đã merge; các check exact hiện tại PASS 11 file/76 test. Không có thao tác mới trên source/test/dịch vụ thật.
- Marker T001–T009 và các execution record cũ được giữ làm baseline lịch sử; Photo/AI T010–T014 chờ Human review/phân loại.
- Không có execution grant mới nào được bịa ra. Baseline delivery READY bên dưới là lịch sử, không phải approval cho scope Photo/AI.
- Report: [trace](../../reviews/trace-medicine-inventory-photo-ai.md), [post-code](../../reviews/post-code-medicine-inventory-photo-ai.md).


- Feature: `medicine-inventory`
- Lần thực thi gần nhất: lần thử thực thi trực tiếp T002
- Runtime identity/enforcement: UNVERIFIED — không có host-controlled execution claim; bản ghi Markdown chỉ là cooperative evidence.
- T001: COMPLETED — contract `alarm-occurrence-confirmation-v1` v1.0.0 `FROZEN`; trace/sync `APPLIED`.
- T002: COMPLETED — domain implementation trong boundary `src/domain/`; post-code review vẫn bắt buộc.
- T006: COMPLETED — tích hợp composition, validation đã duyệt, post-code review, trace disposition và `/sdd-sync` hoàn tất; behavioral test được chấp nhận cho T007.
- T007: COMPLETED — 9 unit test domain/usecase pass; Human phê duyệt trace disposition và chấp nhận integration test persistence/concurrency cần Atlas thật là công việc riêng có checkpoint.
- T008: COMPLETED — cả ba command đã duyệt đều pass; Vitest chạy 2 file / 9 test; không kết nối hoặc mutate database.
- T009: COMPLETED — delivery report `.sdd/reviews/post-code-medicine-inventory-t009.md` được Human phê duyệt; các khoảng trống Atlas/HTTP E2E còn lại được chấp nhận tường minh cho công việc tương lai có checkpoint riêng.
- Baseline delivery T001–T009: READY trong phạm vi lịch sử đã review; không phải tuyên bố đã xác minh Atlas thật hoặc HTTP E2E.
- Photo/AI T010–T014: chỉ là evidence implementation hồi tố; không có execution grant/checkpoint nào được quan sát; đang chờ review artifact và phân loại.

## Bản ghi thực thi — E-medicine-inventory-all-A2

- Điều phối: `/add-execute --feature=medicine-inventory --all` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: snapshot tại thời điểm bắt đầu preflight: `T008`; sequential-handoff; RUNNING
- Grant thực thi task: T008; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: validation/evidence chỉ đọc trong `TASKS.md`; `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; T008 checkpoint APPROVED; exact command `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`; Build N/A
- Hành động và kết quả: Chạy các exact validation command đã duyệt sau thay đổi T002–T007. TypeScript và lint hoàn tất không lỗi; Vitest báo 2 file / 9 test pass. Không thực hiện kết nối hoặc mutation database.
- Kết quả validation: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS, 2 file / 9 test.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown chỉ là cooperative evidence
- Tuyến validation: cả ba exact command đã duyệt PASS; Build N/A theo profile
- Post-code review: đã tạo T009 delivery review; Human Final Review vẫn đang chờ
- Blocker còn lại: Không có lỗi validation. Transaction MongoDB/Atlas, persistence/concurrency và tích hợp HTTP chưa được chạy thử; không thực hiện kết nối hoặc migration.
- Quyết định sync-back: việc sync contract đóng băng T001 vẫn áp dụng từ T006; không có thay đổi contract trong T008.

## Bản ghi thực thi — E-medicine-inventory-all-A1

- Điều phối: `/add-execute --feature=medicine-inventory --all` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: snapshot tại thời điểm bắt đầu preflight: `T007`; sequential; RUNNING
- Grant thực thi task: T007; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: chỉ `tests/`; test-only scope; `alarm-occurrence-confirmation-v1` v1.0.0 đã đóng băng
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED, test-only/không live DB; exact command `npx vitest run --passWithNoTests`
- Hành động và kết quả: Thêm `tests/medicine-domain.test.ts` (4 test) và `tests/medicine-inventory-usecases.test.ts` (5 test) cho create/cảnh báo zero, validation, cộng dồn tồn, lệch unit, lifecycle metadata, semantics callback occurrence trùng lặp, clamp về zero, trash/list/restore.
- Kết quả validation: `npx vitest run --passWithNoTests` PASS; 2 file test, 9 test pass. Không dùng live DB hoặc dữ liệu production.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown chỉ là cooperative evidence
- Tuyến validation: exact command Vitest đã duyệt; PASS (9 test)
- Post-code review: bắt buộc nếu behavior/public contract thay đổi; không thực hiện trong lần thử này
- Blocker còn lại: none cho T007 trong test-only scope đã được Human phê duyệt; phạm vi adapter/database concurrency và tích hợp transaction cần Atlas thật được hoãn sang công việc riêng có checkpoint của nó. Test hiện tại dùng port in-memory cục bộ trong test và không xác minh atomicity MongoDB hoặc hành vi HTTP/composition.
- Quyết định sync-back: `/sdd-trace` bắt buộc; `/sdd-sync` chỉ khi test phát hiện shared contract drift

## Bản ghi thực thi — E-medicine-inventory-T006-A1

- Điều phối: `/add-execute` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: `task=T006`; sequential-handoff; RUNNING
- Grant thực thi task: T006; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: boundary chính xác `src/shared/medicine-inventory-composition.ts`, `src/shared/app.ts`, `src/shared/index.ts`; contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; `/sdd-sync` bắt buộc trong quá trình integration
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; Human xác nhận file boundary 2026-11-25; exact command `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Hành động và kết quả: Tạo `src/shared/medicine-inventory-composition.ts` và `src/shared/app.ts`; cập nhật export của `src/shared/index.ts`. Composition nối repository Mongoose hiện có, occurrence store, usecase, controller, router và error mapper. App factory cài `express.json()`, mount route tại `/api`, trả Express app mà không gọi `listen()`, và không kết nối Atlas.
- Kết quả validation: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS, không tìm thấy file test.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown chỉ là cooperative evidence
- Tuyến validation: exact command đã duyệt; tất cả PASS; Vitest chỉ xác nhận runner được gọi vì không có file test
- Post-code review: APPROVED tại `.sdd/reviews/post-code-medicine-inventory-t006.md`; trace `.sdd/reviews/trace-medicine-inventory-t006.md` được Bin phê duyệt; behavioral test được chấp nhận cho T007.
- Blocker còn lại: none cho T006; integration test vẫn thuộc scope T007; không có kết nối Atlas thật hoặc migration.
- Quyết định sync-back: `/sdd-trace` APPROVED; `/sdd-sync` APPLIED — mapping producer/consumer của contract đóng băng v1.0.0 được đồng bộ, không đổi shape/version

## Bản ghi thực thi — E-medicine-inventory-T005-A1

- Điều phối: `/add-execute` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: `task=T005`; single-owned; RUNNING
- Grant thực thi task: T005; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: `src/infra/mongodb/`; `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; không mutate contract
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-25 được ghi trong PLAN.md: transaction Replica Set, Mongoose ClientSession + unique index trên `alarmOccurrenceId`, URI qua `process.env.MONGODB_URI`; không kết nối thật hoặc migration; exact command `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Hành động và kết quả: Tạo `mongoose-connection.ts`, `medicine-model.ts`, `mongoose-medicine-repository.ts` và `alarm-occurrence-consumption-store.ts`. Persistence dùng field Decimal128; việc chèn occurrence với `alarmOccurrenceId` unique và việc trừ tồn chạy trong một transaction Mongoose ClientSession. Repository tham gia qua transaction context. URI chỉ đọc từ `process.env.MONGODB_URI`; không khởi tạo kết nối thật và không chạy migration.
- Kết quả validation: `npx tsc --noEmit` lần đầu fail do lệch kiểu model (`number` so với Decimal128); kiểu document persistence được đổi sang `Types.Decimal128`. `npx tsc --noEmit` cuối cùng PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS, không tìm thấy file test.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown chỉ là cooperative evidence
- Tuyến validation: exact command đã duyệt; tất cả PASS; Vitest chỉ xác nhận runner được gọi vì không có file test
- Post-code review: APPROVED tại `.sdd/reviews/post-code-medicine-inventory-t005.md`; trace `.sdd/reviews/trace-medicine-inventory-t005.md` được Bin phê duyệt; behavioral test được chấp nhận cho T007.
- Blocker còn lại: none cho T005; hành vi runtime Atlas vẫn chưa được xác minh vì không tạo kết nối thật; test vẫn thuộc scope T007.
- Quyết định sync-back: `/sdd-trace` APPLIED; `/sdd-sync` DEFERRED TO T006 integration trước delivery

## Bản ghi thực thi — E-medicine-inventory-T004-A1

- Điều phối: `/add-execute` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: `task=T004`; sequential-handoff; RUNNING
- Grant thực thi task: T004; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: `src/interface/http/`; tiêu thụ `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; không mutate producer contract
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact command `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Hành động và kết quả: Tạo `src/interface/http/medicine-schemas.ts`, `medicine-controller.ts`, `medicine-routes.ts`, `medicine-presenter.ts` và `error-mapper.ts`. Lần chạy lint đầu tiên phát hiện một tham số `_next` không dùng trong `error-mapper.ts`; handler được sửa trong boundary và validation được chạy lại.
- Kết quả validation: `npx tsc --noEmit` PASS; `npx eslint .` PASS sau khi sửa lint; `npx vitest run --passWithNoTests` PASS, không tìm thấy file test.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown không cung cấp khả năng chống replay hoặc enforcement ở cấp host
- Tuyến validation: exact command đã duyệt; tất cả PASS; Vitest chỉ xác nhận runner được gọi vì không có file test
- Post-code review: APPROVED tại `.sdd/reviews/post-code-medicine-inventory-t004.md`; trace `.sdd/reviews/trace-medicine-inventory-t004.md` được Bin phê duyệt; khoảng trống behavioral test và composition được chấp nhận là công việc downstream.
- Blocker còn lại: none cho T004; test vẫn thuộc scope T007 và việc mount route thuộc scope T006.
- Quyết định sync-back: `/sdd-trace` APPLIED; `/sdd-sync` NOT APPLICABLE cho việc mutate producer contract trong T004; đánh giá lại khi integration

## Bản ghi thực thi — E-medicine-inventory-T003-A1

- Điều phối: `/add-execute` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: `task=T003`; single-owned; RUNNING
- Grant thực thi task: T003; trạng thái grant=RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: `src/usecase/`; tiêu thụ contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; không mutate contract
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact command `npx vitest run --passWithNoTests`
- Hành động và kết quả: Review toàn bộ mười file trong `src/usecase/`; thêm traceability `@ears` cho từng business method của usecase. Các port giữ nguyên semantics occurrence-id đã đóng băng và không phơi bày phụ thuộc framework/database.
- Kết quả validation: `npx vitest run --passWithNoTests` thoát với mã 0; Vitest báo không tìm thấy file test, nên chỉ xác nhận runner được gọi chứ không phải hành vi.
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown không cung cấp khả năng chống replay hoặc khóa atomic giữa các session
- Tuyến validation: exact command Vitest đã duyệt; PASS (không tìm thấy file test)
- Post-code review: APPROVED tại `.sdd/reviews/post-code-medicine-inventory-t003.md`; trace report `.sdd/reviews/trace-medicine-inventory-t003.md` được Bin phê duyệt; khoảng trống test đã ghi nhận được chấp nhận là hạng mục coverage downstream.
- Blocker còn lại: none cho T003; behavioral test vẫn được lên kế hoạch ở T007 và persistence atomic vẫn thuộc scope T005.
- Quyết định sync-back: `/sdd-trace` APPLIED; `/sdd-sync` hoãn đến integration vì T003 tiêu thụ nhưng không thay đổi producer contract đã đóng băng

## Bản ghi thực thi — E-medicine-inventory-T002-A1

- Điều phối: `/add-execute` direct trong session hiện tại
- Quyền sở hữu dự án: solo
- Thực thi agent: direct
- Phân giải governance: canonical; ghi đè trục invocation: none
- Feature: `medicine-inventory`
- Lựa chọn/task/trạng thái: `task=T002`; sequential; RUNNING
- Grant thực thi task: T002; trạng thái grant=DISPATCHED sau đó RUNNING; trạng thái tiêu thụ=CONSUMED; consumer=tham chiếu direct do session cấp; host claim=UNVERIFIED
- Ownership và contract đã đóng băng: `src/domain/`; contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN, không mutate trong T002
- Profile/checkpoint/command: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact command `npx vitest run --passWithNoTests`
- Shadow Plan: Triển khai rule domain thuần cho medicine/unit/quantity/error phục vụ REQ-001..005, REQ-009..010, NFR-001/NFR-003; không adapter, persistence, thay đổi package hoặc side effect bên ngoài.
- Hành động và kết quả: các file domain đang được triển khai; validation đang chờ
- Evidence runtime identity: UNVERIFIED
- Evidence runtime enforcement: UNVERIFIED; grant Markdown không cung cấp khả năng chống replay hoặc khóa atomic giữa các session
- Tuyến validation: exact command Vitest đã duyệt sau khi chỉnh sửa
- Post-code review: bắt buộc trước khi kết thúc delivery
- Blocker còn lại: none trừ khi validation fail
- Quyết định sync-back: `/sdd-trace` cho requirement domain; `/sdd-sync` N/A cho T002


## Bản ghi tác động thay đổi — Photo & AI Extraction

- **Thay đổi intent, requirement, kiến trúc hoặc giả định task:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Boundary Feature Lock bị ảnh hưởng:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Phân loại state-change quan trọng:** Public response, persistence schema, runtime config, xử lý bên ngoài; lần này chỉ sửa tài liệu.
- **Artifact downstream bị vô hiệu hóa:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Hành động trace, test và sync bắt buộc:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 file, 76 test; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Theo dõi sau review:** Human review các artifact/report đã chỉnh; không tạo grant hồi tố.

## Review Human trước đó — TASKS v0.1.0 baseline

- Trạng thái: APPROVED
- Quyết định: Phê duyệt TASKS.md v0.1.0 (T001-T009) cho feature medicine-inventory, xác nhận owner Bin và các file boundary.
- Người review: Bin
- Reviewed at: 2026-11-24T00:18:51+07:00
- Follow-up: /add-execute --feature=medicine-inventory --all

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Scope:** TASKS v1.0.0 — T010–T014
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Implementation đã merge, các check exact, report trace/post-code Photo/AI.
- **Rủi ro và giả định:** Không grant hồi tố; `@ears` trong source cho các requirement bổ sung vẫn chưa đầy đủ; VP8X được giữ.
- **Phương án thay thế đã cân nhắc:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Quyết định Human bắt buộc:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Review cuối cùng của Human

- **Trạng thái:** PENDING
- **Quyết định:**
- **Reviewer:**
- **Thời điểm review:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
