# Tasks — medicine-inventory

- Version: 1.0.0
- Status: DRAFT
- Feature: `medicine-inventory`
- Context: `.sdd/features/medicine-inventory/CONTEXT.md` — extension `DRAFT`
- Specification: `.sdd/features/medicine-inventory/SPEC.md` v1.0.0 — `DRAFT`
- Plan: `.sdd/features/medicine-inventory/PLAN.md` v1.0.0 — `DRAFT`
- Architecture Profile: `.sdd/architecture-profile.md` v1.1.0 — extension `PENDING HUMAN REVIEW`
- Project Ownership: `solo`
- Agent Execution: `direct`
- Decision owner: Human project owner — Bin
- Execution note: Task readiness does not issue an execution grant. Only `/add-execute` may issue a task-bound grant after preflight and Human checkpoint.

## Task order and dependency graph

```text
T001 → T002 → T003 → T004 → T005 → T006 → T007
                         ↘ T008 → T009
```

- `T001`: freeze shared contract and implementation boundary.
- `T002`: implement domain invariants and state transitions.
- `T003`: implement usecase ports and workflows; blocked by T002.
- `T004`: implement Express/Zod interface; blocked by T003.
- `T005`: implement Mongoose/MongoDB adapters and atomic idempotency; blocked by T001 and T003.
- `T006`: integrate interface and infrastructure composition; blocked by T004 and T005.
- `T007`: add verification tests and evidence; blocked by T006.
- `T008`: run approved validation and inspect results; blocked by T007.
- `T009`: post-code review, trace and sync-back; blocked by T008.

## Task records

- [x] T001 — Đóng băng contract alarm occurrence
- Evidence hoàn thành: `alarm-occurrence-confirmation-v1` v1.0.0 đã ở trạng thái `FROZEN` trong `.sdd/shared_context.md`; Producer `Alarm feature`, Consumer `Inventory`, dùng stable `alarm-occurrence-id`; Human checkpoint của Bin ngày 2026-11-24.
- Intent reference: Intent Packet WHAT/DoD; `REQ-006`, `REQ-007`, `REQ-008`, `NFR-002`.
- Input and expected outcome: Shared contract `alarm-occurrence-confirmation-v1` đã ở trạng thái `FROZEN`; output/evidence được ghi nhận trong `.sdd/shared_context.md` với stable `alarm-occurrence-id`, producer Alarm feature, consumer Inventory và compatibility decision.
- Layer and file boundary: `.sdd/shared_context.md`; `.sdd/features/medicine-inventory/PLAN.md` contract section nếu cần cập nhật; không sửa source.
- Owner and dependencies: Human project owner — Bin; `blockedBy: none`.
- Estimated effort: 1–2 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Architecture Profile v1.0.0 `APPROVED`; validation sau docs-only: N/A — không có command phù hợp để kiểm tra contract Markdown.
- Scope category: shared/public contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; Human đã phê duyệt contract producer/consumer trước khi đóng băng shared context.
- Shared contract and sync-back: Contract owner Bin; `/sdd-trace` decision: APPLIED — trace `REQ-006`, `REQ-007`, `REQ-008`, `NFR-002` → `alarm-occurrence-confirmation-v1` v1.0.0 → Inventory `ConfirmTakenUseCase`; `/sdd-sync`: APPLIED — producer Alarm feature, consumer Inventory, stable `alarm-occurrence-id`, duplicate confirmation has no second deduction; Human checkpoint Bin ngày 2026-11-24.
- High-risk review route: Human review shared contract và idempotency boundary.
- Post-code review: N/A cho docs-only task; contract review và sync evidence bắt buộc.
- Execution readiness: sequential-handoff; direct; exclusive ownership `.sdd/shared_context.md` và contract record.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-006`, `#REQ-007`, `#REQ-008`.

- [x] T002 — Implement domain medicine invariants
- Execution evidence: Direct execution via `/add-execute`; runtime identity/enforcement `UNVERIFIED`; changed boundary `src/domain/medicine.ts`, `src/domain/medicine-unit.ts`, `src/domain/quantity.ts`, `src/domain/domain-error.ts`; exact command `npx vitest run --passWithNoTests` exited 0 with no test files found. T002 complete; post-code review remains required.
- Intent reference: Intent Packet WHAT/DoD; `REQ-001`, `REQ-002`, `REQ-003`, `REQ-004`, `REQ-005`, `NFR-001`, `NFR-003`.
- Input and expected outcome: Chưa có domain implementation; output là medicine aggregate/value rules cho unit được phép, decimal exactness, initial quantity zero, dose dương, quantity không âm, cộng tồn và active/trash transition.
- Layer and file boundary: `src/domain/medicine.ts`, `src/domain/medicine-unit.ts`, `src/domain/quantity.ts`, `src/domain/domain-error.ts`.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T001`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: TypeScript/Node.js và test Vitest đã `APPROVED`; exact command `npx vitest run --passWithNoTests`.
- Scope category: business-data mutation.
- Human checkpoint: APPROVED — Bin, 2026-11-24; execution checkpoint cho domain behavior trong T002.
- Shared contract and sync-back: Không mutate shared contract; trace `REQ-XXX` trong source; `/sdd-sync: N/A`.
- High-risk review route: Human review quantity invariant, decimal preservation và lifecycle.
- Post-code review: required; review source/test boundary sau delivery.
- Execution readiness: single-owned; direct; exclusive ownership `src/domain/`.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-005`, `#REQ-009`, `#REQ-010`, `#NFR-001`, `#NFR-003`.

- [x] T003 — Implement inventory usecases và ports
- Intent reference: Intent Packet WHAT/DoD; `REQ-001`–`REQ-011`, `NFR-001`–`NFR-005`.
- Input and expected outcome: Domain rules từ T002; output là usecase workflows và ports cho create/list/add/update/confirm-taken/trash/restore, không truy cập framework hoặc database trực tiếp.
- Layer and file boundary: `src/usecase/create-medicine.ts`, `list-active-medicines.ts`, `add-medicine-stock.ts`, `update-medicine.ts`, `confirm-medicine-taken.ts`, `list-trash-medicines.ts`, `restore-medicine.ts`, `move-medicine-to-trash.ts`, `medicine-repository.ts`, `alarm-occurrence-consumption.ts`.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T002`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: TypeScript/Vitest `APPROVED`; `npx vitest run --passWithNoTests`.
- Scope category: business-data mutation + shared/public contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho workflow confirm-taken và idempotency trong T003.
- Shared contract and sync-back: Consume contract từ T001; không tự đổi shape; `/sdd-trace` cho mọi REQ; `/sdd-sync` sau integration.
- High-risk review route: Human review idempotency, state lifecycle và no-login global boundary.
- Post-code review: required.
- Execution readiness: single-owned; direct; exclusive ownership `src/usecase/`.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-001` đến `#NFR-005`.

- [x] T004 — Implement Express và Zod interface
- Intent reference: Intent Packet WHAT/DoD; `REQ-001`–`REQ-011`, `NFR-004`, `NFR-005`.
- Input and expected outcome: Usecase interfaces từ T003; output là request schemas, controllers, routes, presenter và safe 400 error mapping.
- Layer and file boundary: `src/interface/http/medicine-routes.ts`, `medicine-controller.ts`, `medicine-schemas.ts`, `error-mapper.ts`, `medicine-presenter.ts`.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T003`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Express/Zod/TypeScript `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security/dependency/runtime configuration boundary; không thêm authentication.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho internal route và boundary global no-login trong T004.
- Shared contract and sync-back: Nhận `alarm-occurrence-id` theo T001; không mutate producer contract; `/sdd-sync` sau integration.
- High-risk review route: Human review safe error contract và no-login internal exposure.
- Post-code review: required.
- Execution readiness: single-owned; direct; exclusive ownership `src/interface/`.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-004`, `#NFR-005`.

- [x] T005 — Implement Mongoose và MongoDB Atlas adapters
- Intent reference: Intent Packet WHAT/DoD; `REQ-001`, `REQ-004`, `REQ-006`–`REQ-011`, `NFR-001`, `NFR-002`.
- Input and expected outcome: Repository ports từ T003 và contract T001; output là model/repository, connection boundary không chứa credential, cùng cơ chế persistence atomic bảo đảm at-most-one deduction.
- Layer and file boundary: `src/infra/mongodb/mongoose-connection.ts`, `medicine-model.ts`, `mongoose-medicine-repository.ts`, `alarm-occurrence-consumption-store.ts`.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T001, T003`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: MongoDB Atlas/Mongoose `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: persistence schema/business-data mutation + dependency/runtime configuration.
- Human checkpoint: APPROVED — Bin, 2026-11-24; backup evidence và rollback plan bắt buộc nếu phát sinh migration/data mutation; T005 không tự chạy migration hoặc kết nối production.
- Shared contract and sync-back: Implement consumer semantics của T001; `/sdd-trace` bắt buộc; `/sdd-sync` trước delivery.
- High-risk review route: Human review atomicity, schema, connection config và secret boundary.
- Post-code review: required.
- Execution readiness: single-owned; direct; exclusive ownership `src/infra/`.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001`, `#REQ-004`, `#REQ-006` đến `#REQ-011`, `#NFR-001`, `#NFR-002`.

- [x] T006 — Integrate composition boundary
- Intent reference: Intent Packet WHAT/DoD; toàn bộ locked scope và dependency direction ARCH-01.
- Input and expected outcome: Domain, usecase, interface và infra đã hoàn tất; output là composition tối thiểu nối Express routes → usecases → ports → adapters, không thêm alarm scheduler hoặc build/deploy.
- Layer and file boundary: Tạo `src/shared/medicine-inventory-composition.ts` (khởi tạo và ghép repository, consumption store, usecases, controller, Express router); tạo `src/shared/app.ts` (Express app factory, `express.json()`, mount inventory routes, gắn error handler; không kết nối Atlas hoặc gọi `app.listen()`); cập nhật `src/shared/index.ts` để export app factory và composition. Không sửa file đã hoàn tất trong `src/domain/`, `src/usecase/`, `src/interface/`, `src/infra/` trừ khi cần export bổ sung; không sửa `package.json`.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T004, T005`.
- Estimated effort: 2–3 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Express/Mongoose/Zod/TypeScript `APPROVED`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security/dependency/runtime configuration + persistence/business-data mutation boundary.
- Human checkpoint: APPROVED — Bin, 2026-11-24; checkpoint cho composition/runtime configuration và không ghi secret trong T006.
- Shared contract and sync-back: Verify contract T001 producer/consumer mapping; `/sdd-sync` required before delivery.
- High-risk review route: Human review boundary, no-login internal exposure và contract compatibility.
- Post-code review: required.
- Execution readiness: sequential-handoff; direct; exclusive composition file list được chốt trước grant.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`.

- [x] T007 — Add unit, integration and idempotency tests
- Intent reference: Intent Packet DoD; toàn bộ REQ và NFR locked scope.
- Input and expected outcome: Implemented domain/usecase/interface/infra; output là tests cho initial zero, invalid add/dose, decimal `0.5`, cumulative add, clamp zero, red warning, trash/restore, duplicate alarm occurrence và shared inventory.
- Layer and file boundary: `tests/` và test-only fixtures; không sửa source để làm test pass ngoài task boundary.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T006`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Vitest `APPROVED`; `npx vitest run --passWithNoTests`.
- Scope category: none đối với test artifact; test mô phỏng business-data mutation không thao tác DB production.
- Human checkpoint: APPROVED — Bin, 2026-11-24; test-only scope, không dùng live DB; nếu test cần external Atlas hoặc data mutation thì phải dừng và xin checkpoint mới.
- Shared contract and sync-back: Test contract T001; `/sdd-trace` required; `/sdd-sync` nếu test phát hiện contract drift.
- High-risk review route: Human review idempotency/concurrency invariant.
- Post-code review: required khi test thay đổi public/shared contract hoặc behavior.
- Execution readiness: single-owned; direct; exclusive ownership `tests/`.
- Requirement trace: `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011`, `#NFR-001` đến `#NFR-007`.

- [x] T008 — Chạy validation đã duyệt và lập evidence
- Intent reference: Intent Packet DoD; Plan Consistency Map và Architecture Profile exact commands.
- Input and expected outcome: Source/test changes từ T002–T007; output là kết quả ba lệnh approved, không chạy build vì Build `N/A`.
- Layer and file boundary: Không sửa source; chỉ ghi execution evidence theo `/add-execute` trong TASKS handoff state.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T007`.
- Estimated effort: 1 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests` đều `APPROVED`; Build `N/A` vì chưa deploy.
- Scope category: none.
- Human checkpoint: APPROVED — Bin, 2026-11-24; validation command đã approved, task grant và preflight vẫn bắt buộc trong T008.
- Shared contract and sync-back: Ghi evidence cho T001; `/sdd-trace` và `/sdd-sync` chưa kết luận delivery cho đến T009.
- High-risk review route: N/A; residual failures escalate Human.
- Post-code review: required nếu validation liên quan source/test/config thay đổi.
- Execution readiness: sequential-handoff; direct; chỉ đọc/validation, không mutate DB.
- Requirement trace: Plan Consistency Map; toàn bộ REQ/NFR liên quan.

- [x] T009 — Post-code review và sync-back delivery
- Intent reference: Intent Packet DoD; Feature Lock, Human review protocol và Plan review route.
- Input and expected outcome: Validation evidence từ T008; output là post-code review persisted, trace/sync decision, residual risk và delivery readiness record.
- Layer and file boundary: `.sdd/reviews/post-code-medicine-inventory-<timestamp>.md`, `.sdd/features/medicine-inventory/TASKS.md` execution evidence; chỉ cập nhật artifact review.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T008`.
- Estimated effort: 1–2 giờ.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Dùng evidence từ ba command đã `APPROVED`; không chạy command mới nếu chưa có profile entry.
- Scope category: none đối với review artifact; delivery đã review phải bao phủ business-data mutation, dependency/runtime configuration và shared contract.
- Human checkpoint: APPROVED — Bin, 2026-11-24; Human Final Review cho post-code report trước Git validation/delivery trong T009.
- Shared contract and sync-back: Contract owner Bin xác nhận `/sdd-trace` và `/sdd-sync`; không đánh dấu complete khi sync evidence thiếu.
- High-risk review route: Human review idempotency, persistence, no-login boundary và rollback residual risk.
- Post-code review: required; `.sdd/reviews/post-code-medicine-inventory-<timestamp>.md`.
- Execution readiness: sequential-handoff; direct; exclusive review/evidence paths.
- Requirement trace: Toàn bộ `@ears .sdd/features/medicine-inventory/SPEC.md#REQ-001` đến `#REQ-011` và NFR liên quan.

## Photo & AI Extraction — task records

**Governance warning:** TASKS v1.0.0, SPEC v1.0.0 and PLAN v1.0.0 are drafts pending review. T010–T014 are retrospective evidence/reconciliation entries only. No extension task grants were observed; these entries do not grant retroactive authority. Do not replay merged source work. Human must disposition gaps and authorize any new remediation scope.

T009 → T010 → T011 → T012 → T013 → T014. IDs mới chỉ áp dụng extension; T001–T009/history không bị đánh lại số. Source/tests đã tồn tại; checklist dưới đây ghi trạng thái governance pending, không yêu cầu implement lại.

- [ ] T010 — Photo domain/persistence/create
- Intent reference: REQ-001, REQ-002, REQ-012, REQ-014.
- Input and expected outcome: Merged implementation; Nullable fields, legacy defaults, internal public ID and cleanup.
- Layer and file boundary: src/domain/medicine.ts; src/usecase/create-medicine.ts; src/infra/mongodb/medicine-model.ts, mongoose-medicine-repository.ts; đợt hiện tại chỉ sửa .sdd.
- Owner and dependencies: Human project owner — Bin; blockedBy: T009.
- Estimated effort: 1–4 giờ; sizing signal: within-guideline.
- Profile binding and exact verification command: baseline bindings APPROVED; Gemini extension binding PENDING; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` are observed evidence only; extension command approval pending.
- Scope category: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; no execution grant observed/created retrospectively.
- Shared contract and sync-back: frozen occurrence v1.0.0 unchanged; /sdd-sync: N/A.
- High-risk/post-code route: Photo/AI trace and post-code reports; Human Final Review PENDING.
- Execution readiness: retrospective reconciliation only; do not replay completed source work or reuse baseline grants.

- [ ] T011 — Shared image/media and protected HTTP
- Intent reference: REQ-013, REQ-014, NFR-008, NFR-010.
- Input and expected outcome: Merged implementation; JSON/multipart, dynamic folders, auth order, DTO safety.
- Layer and file boundary: src/interface/http/image-upload.ts, dose-log-upload.ts, medicine-controller.ts, medicine-routes.ts, medicine-schemas.ts, medicine-presenter.ts, error-mapper.ts; src/infra/cloudinary/cloudinary-dose-log-media.ts; src/usecase/dose-log-media.ts; đợt hiện tại chỉ sửa .sdd.
- Owner and dependencies: Human project owner — Bin; blockedBy: T010.
- Estimated effort: 1–4 giờ; sizing signal: within-guideline.
- Profile binding and exact verification command: existing Express/Multer/Cloudinary bindings APPROVED; Photo/AI extension PENDING; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` are observed evidence only, extension approval pending.
- Scope category: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; no execution grant observed/created retrospectively.
- Shared contract and sync-back: frozen occurrence v1.0.0 unchanged; /sdd-sync: N/A.
- High-risk/post-code route: Photo/AI trace and post-code reports; Human Final Review PENDING.
- Execution readiness: retrospective reconciliation only; do not replay completed source work or reuse baseline grants.

- [ ] T012 — AI extraction port/adapter/composition
- Intent reference: REQ-015, REQ-016, NFR-009.
- Input and expected outcome: Merged implementation; 7s timeout/abort, safe fallback, no persistence/upload.
- Layer and file boundary: src/usecase/medicine-name-extractor.ts, extract-medicine-name.ts; src/infra/ai/gemini-medicine-name-extractor.ts; src/shared/medicine-inventory-composition.ts; .env.example; đợt hiện tại chỉ sửa .sdd.
- Owner and dependencies: Human project owner — Bin; blockedBy: T011.
- Estimated effort: 1–4 giờ; sizing signal: within-guideline.
- Profile binding and exact verification command: `@google/genai` binding PENDING HUMAN REVIEW; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` observed PASS; no execution until profile review.
- Scope category: public contract + runtime/security + persistence/external side effects.
- Human checkpoint: extension review PENDING; no execution grant observed/created retrospectively.
- Shared contract and sync-back: frozen occurrence v1.0.0 unchanged; /sdd-sync: N/A.
- High-risk/post-code route: Photo/AI trace and post-code reports; Human Final Review PENDING.
- Execution readiness: retrospective reconciliation only; do not replay completed source work or reuse baseline grants.

- [ ] T013 — Photo/AI mock tests and regressions
- Intent reference: REQ-012–016, NFR-008–010; AC13–19.
- Input and expected outcome: Merged implementation; Mock providers, legacy data, response privacy, cleanup and dose-log regressions.
- Layer and file boundary: tests/medicine-photo-ai.test.ts; tests/medicine-photo-persistence.test.ts; tests/medicine-photo-cloudinary.test.ts; đợt hiện tại chỉ sửa .sdd.
- Owner and dependencies: Human project owner — Bin; blockedBy: T012.
- Estimated effort: 1–4 giờ; sizing signal: within-guideline.
- Profile binding and exact verification command: Vitest extension command `npx vitest run` observed PASS (11 files/76 tests); extension profile/command approval PENDING; no new execution.
- Scope category: none (test/docs evidence).
- Human checkpoint: extension review PENDING; no execution grant observed/created retrospectively.
- Shared contract and sync-back: frozen occurrence v1.0.0 unchanged; /sdd-sync: N/A.
- High-risk/post-code route: Photo/AI trace and post-code reports; Human Final Review PENDING.
- Execution readiness: retrospective reconciliation only; do not replay completed source work or reuse baseline grants.

- [ ] T014 — Trace and security delivery review
- Intent reference: REQ-001–016, NFR-001–010 impact.
- Input and expected outcome: Merged implementation; current docs-only evidence reconciliation.
- Layer and file boundary: `.sdd/reviews/trace-medicine-inventory-photo-ai.md`; `.sdd/reviews/post-code-medicine-inventory-photo-ai.md`; TASKS.md; this documentation pass only.
- Owner and dependencies: Human project owner — Bin; blockedBy: T013.
- Estimated effort: 1–2 hours; sizing signal: within-guideline.
- Profile binding and exact verification command: exact current evidence is `npx tsc --noEmit`, `npx eslint .`, and `npx vitest run`; all PASS (11 files/76 tests); extension profile approval remains pending.
- Scope category: none for docs-only reconciliation; original delivery included public response, persistence, runtime config and external processing.
- Human checkpoint: this audit authorization covers only the named SDD paths; report Human Final Review remains PENDING.
- Shared contract and sync-back: frozen occurrence v1.0.0 unchanged; `/sdd-sync: N/A`.
- High-risk/post-code route: both Photo/AI reports; Human Final Review PENDING.
- Execution readiness: docs-only reconciliation complete; Human review pending; no task grant created or inferred.

## Execution and governance notes

- Chỉ `/add-execute` được cấp task execution grant. `TASKS.md` không tự cấp quyền chạy task.
- `Project Ownership: solo` xác định Human accountability; `Agent Execution: direct` xác định route hiện tại, không bỏ qua checkpoint.
- Không có task nào được chạy migration hoặc thao tác DB production. Nếu phát sinh schema/data mutation, phải backup trước, có rollback plan và Human checkpoint.
- Không tạo task cho alarm scheduling, notification, expiry, hard delete, complex audit, auth redesign/public deployment, AI drug lookup, diagnosis, treatment advice hoặc build. Visible-label extraction là extension đã được ghi riêng ở T010–T014.

## Current Handoff State

### Photo & AI — current documentation reconciliation
- Source/test implementation observed merged; current exact checks PASS 11 files/76 tests. No new source/test/live service action.
- T001–T009 markers and old execution records preserved as historical baseline; Photo/AI T010–T014 await Human review/disposition.
- No new execution grant is fabricated. Baseline delivery READY below is historical, not approval for Photo/AI scope.
- Reports: [trace](../../reviews/trace-medicine-inventory-photo-ai.md), [post-code](../../reviews/post-code-medicine-inventory-photo-ai.md).


- Feature: `medicine-inventory`
- Last execution: T002 direct execution attempt
- Runtime identity/enforcement: UNVERIFIED — không có host-controlled execution claim; Markdown record là cooperative evidence בלבד.
- T001: COMPLETED — contract `alarm-occurrence-confirmation-v1` v1.0.0 `FROZEN`; trace/sync `APPLIED`.
- T002: COMPLETED — domain implementation trong boundary `src/domain/`; post-code review vẫn required.
- T006: COMPLETED — composition integration, approved validations, post-code review, trace disposition and `/sdd-sync` complete; behavioral tests accepted for T007.
- T007: COMPLETED — 9 domain/usecase unit tests pass; Human approved trace disposition and accepted persistence/concurrency integration tests requiring real Atlas as separate checkpointed work.
- T008: COMPLETED — all three approved commands pass; Vitest ran 2 files / 9 tests; no database connection or mutation.
- T009: COMPLETED — delivery report `.sdd/reviews/post-code-medicine-inventory-t009.md` Human-approved; residual Atlas/HTTP E2E gaps explicitly accepted for separately checkpointed future work.
- Baseline T001–T009 delivery: READY under historical reviewed scope; not a claim of live Atlas or HTTP E2E verification.
- Photo/AI T010–T014: retrospective implementation evidence only; no execution grants/checkpoints observed; pending artifact reviews and disposition.

## Execution Record — E-medicine-inventory-all-A2

- Coordinator: `/add-execute --feature=medicine-inventory --all` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: snapshot at preflight start: `T008`; sequential-handoff; RUNNING
- Task execution grant: T008; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: read-only validation/evidence in `TASKS.md`; `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; T008 checkpoint APPROVED; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`; Build N/A
- Actions and result: Ran exact approved validation commands after T002–T007 changes. TypeScript and lint completed without errors; Vitest reported 2 files / 9 tests passed. No database connection or mutation was performed.
- Validation result: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS, 2 files / 9 tests.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant is cooperative evidence only
- Validation route: all three exact approved commands PASS; Build N/A per profile
- Post-code review: T009 delivery review created; Human Final Review remains pending
- Residual blocker: No validation failures. MongoDB/Atlas transaction, persistence/concurrency and HTTP integration were not exercised; no connection or migration was performed.
- Sync-back decision: T001 frozen contract sync remains applied from T006; no contract changes in T008.

## Execution Record — E-medicine-inventory-all-A1

- Coordinator: `/add-execute --feature=medicine-inventory --all` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: snapshot at preflight start: `T007`; sequential; RUNNING
- Task execution grant: T007; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: `tests/` only; test-only scope; frozen `alarm-occurrence-confirmation-v1` v1.0.0
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED, test-only/no live DB; exact command `npx vitest run --passWithNoTests`
- Actions and result: Added `tests/medicine-domain.test.ts` (4 tests) and `tests/medicine-inventory-usecases.test.ts` (5 tests) for create/zero warning, validation, cumulative stock, unit mismatch, metadata lifecycle, occurrence duplicate callback semantics, clamp-to-zero, trash/list/restore.
- Validation result: `npx vitest run --passWithNoTests` PASS; 2 test files, 9 tests passed. No live DB or production data used.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant is cooperative evidence only
- Validation route: exact approved Vitest command; PASS (9 tests)
- Post-code review: required if behavior/public contract changed; not performed in this attempt
- Residual blocker: none for T007 under the Human-approved test-only scope; adapter/database concurrency and transaction integration coverage requiring real Atlas is deferred to separate work with its own checkpoint. Current tests use test-local in-memory ports and do not verify MongoDB atomicity or HTTP/composition behavior.
- Sync-back decision: `/sdd-trace` required; `/sdd-sync` only if a test exposes shared contract drift

## Execution Record — E-medicine-inventory-T006-A1

- Coordinator: `/add-execute` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: `task=T006`; sequential-handoff; RUNNING
- Task execution grant: T006; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: exact boundary `src/shared/medicine-inventory-composition.ts`, `src/shared/app.ts`, `src/shared/index.ts`; contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; `/sdd-sync` required during integration
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; Human file-boundary confirmation 2026-11-25; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Actions and result: Created `src/shared/medicine-inventory-composition.ts` and `src/shared/app.ts`; updated `src/shared/index.ts` exports. Composition wires the existing Mongoose repository, occurrence store, usecases, controller, router and error mapper. App factory installs `express.json()`, mounts routes at `/api`, returns the Express app without `listen()`, and does not connect to Atlas.
- Validation result: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS with no test files found.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant is cooperative evidence only
- Validation route: exact approved commands; all PASS; Vitest confirms runner invocation only because no test files exist
- Post-code review: APPROVED at `.sdd/reviews/post-code-medicine-inventory-t006.md`; trace `.sdd/reviews/trace-medicine-inventory-t006.md` APPROVED by Bin; behavioral tests accepted for T007.
- Residual blocker: none for T006; integration tests remain T007 scope; no live Atlas connection or migration occurred.
- Sync-back decision: `/sdd-trace` APPROVED; `/sdd-sync` APPLIED — frozen contract v1.0.0 producer/consumer mapping synchronized with no shape/version change

## Execution Record — E-medicine-inventory-T005-A1

- Coordinator: `/add-execute` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: `task=T005`; single-owned; RUNNING
- Task execution grant: T005; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: `src/infra/mongodb/`; `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; no contract mutation
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-25 recorded in PLAN.md: Replica Set transaction, Mongoose ClientSession + unique index on `alarmOccurrenceId`, URI via `process.env.MONGODB_URI`; no live connection or migration; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Actions and result: Created `mongoose-connection.ts`, `medicine-model.ts`, `mongoose-medicine-repository.ts`, and `alarm-occurrence-consumption-store.ts`. Persistence uses Decimal128 fields; occurrence insertion with unique `alarmOccurrenceId` and medicine deduction run under one Mongoose ClientSession transaction. Repository participates through transaction context. URI is read only from `process.env.MONGODB_URI`; no real connection was initiated and no migration was run.
- Validation result: Initial `npx tsc --noEmit` failed on a model type mismatch (`number` vs Decimal128); changed persistence document types to `Types.Decimal128`. Final `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS with no test files found.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant is cooperative evidence only
- Validation route: exact approved commands; all PASS; Vitest confirms runner invocation only because no test files exist
- Post-code review: APPROVED at `.sdd/reviews/post-code-medicine-inventory-t005.md`; trace `.sdd/reviews/trace-medicine-inventory-t005.md` APPROVED by Bin; behavioral tests accepted for T007.
- Residual blocker: none for T005; Atlas runtime behavior remains unverified because no live connection was made; tests remain T007 scope.
- Sync-back decision: `/sdd-trace` APPLIED; `/sdd-sync` DEFERRED TO T006 integration before delivery

## Execution Record — E-medicine-inventory-T004-A1

- Coordinator: `/add-execute` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: `task=T004`; sequential-handoff; RUNNING
- Task execution grant: T004; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: `src/interface/http/`; consume `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; no producer contract mutation
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Actions and result: Created `src/interface/http/medicine-schemas.ts`, `medicine-controller.ts`, `medicine-routes.ts`, `medicine-presenter.ts`, and `error-mapper.ts`. The first lint run found one unused `_next` parameter in `error-mapper.ts`; the handler was corrected within boundary and validation rerun.
- Validation result: `npx tsc --noEmit` PASS; `npx eslint .` PASS after the lint fix; `npx vitest run --passWithNoTests` PASS with no test files found.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant does not provide host-level replay prevention or enforcement
- Validation route: exact approved commands; all PASS; Vitest confirms runner invocation only because no test files exist
- Post-code review: APPROVED at `.sdd/reviews/post-code-medicine-inventory-t004.md`; trace `.sdd/reviews/trace-medicine-inventory-t004.md` APPROVED by Bin; behavioral test and composition gaps accepted as downstream work.
- Residual blocker: none for T004; tests remain T007 scope and route mounting remains T006 scope.
- Sync-back decision: `/sdd-trace` APPLIED; `/sdd-sync` NOT APPLICABLE for producer contract mutation in T004; re-evaluate at integration

## Execution Record — E-medicine-inventory-T003-A1

- Coordinator: `/add-execute` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: `task=T003`; single-owned; RUNNING
- Task execution grant: T003; grant state=RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: `src/usecase/`; consume contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; no contract mutation
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact command `npx vitest run --passWithNoTests`
- Actions and result: Reviewed all ten files in `src/usecase/`; added `@ears` traceability to each usecase business method. Ports retain the frozen occurrence-id semantics and expose no framework/database dependency.
- Validation result: `npx vitest run --passWithNoTests` exited 0; Vitest reported no test files found, so this confirms runner invocation only and not behavior.
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant does not provide replay prevention or atomic cross-session lock
- Validation route: exact approved Vitest command; PASS (no test files found)
- Post-code review: APPROVED at `.sdd/reviews/post-code-medicine-inventory-t003.md`; trace report `.sdd/reviews/trace-medicine-inventory-t003.md` APPROVED by Bin; documented test gaps accepted as downstream coverage items.
- Residual blocker: none for T003; behavioral tests remain planned in T007 and atomic persistence remains T005 scope.
- Sync-back decision: `/sdd-trace` APPLIED; `/sdd-sync` deferred until integration because T003 consumes but does not change the frozen producer contract

## Execution Record — E-medicine-inventory-T002-A1

- Coordinator: `/add-execute` direct trong session hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `medicine-inventory`
- Selection/tasks/state: `task=T002`; sequential; RUNNING
- Task execution grant: T002; grant state=DISPATCHED then RUNNING; consumption state=CONSUMED; consumer=session-issued direct reference; host claim=UNVERIFIED
- Ownership and frozen contracts: `src/domain/`; contract `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN, không mutate trong T002
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint Bin 2026-11-24 APPROVED; exact command `npx vitest run --passWithNoTests`
- Shadow Plan: Implement pure domain medicine/unit/quantity/error rules for REQ-001..005, REQ-009..010, NFR-001/NFR-003; no adapters, persistence, package changes or external side effects.
- Actions and result: domain files being implemented; validation pending
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED; Markdown grant does not provide replay prevention or atomic cross-session lock
- Validation route: exact approved Vitest command after edits
- Post-code review: required before delivery completion
- Residual blocker: none unless validation fails
- Sync-back decision: `/sdd-trace` for domain requirements; `/sdd-sync` N/A for T002


## Change Impact Record — Photo & AI Extraction

- **Changed intent, requirement, architecture, or task assumption:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Feature Lock boundary affected:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Material state-change classification:** Public response, persistence schema, runtime config, external processing; lần này chỉ sửa tài liệu.
- **Downstream artifacts invalidated:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Required trace, test, and sync actions:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 files, 76 tests; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Review follow-up:** Human review revised artifacts/reports; không tạo grant hồi tố.

## Previous Human Review — TASKS v0.1.0 baseline

- Status: APPROVED
- Decision: Phê duyệt TASKS.md v0.1.0 (T001-T009) cho feature medicine-inventory, xác nhận owner Bin và các file boundary.
- Reviewer: Bin
- Reviewed at: 2026-11-24T00:18:51+07:00
- Follow-up: /add-execute --feature=medicine-inventory --all

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** TASKS v1.0.0 — T010–T014
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Merged implementation, exact checks, Photo/AI trace/post-code reports.
- **Risks and assumptions:** No retrospective grants; source @ears for added requirements remains incomplete; VP8X retained.
- **Alternatives considered:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Required human decision:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Human Final Review

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
