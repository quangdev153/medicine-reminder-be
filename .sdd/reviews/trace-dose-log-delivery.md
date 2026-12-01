# Requirement Trace — dose-log Delivery T005–T008

- **Feature / Spec:** `dose-log`, SPEC v0.1.0 (`APPROVED & LOCKED`)
- **Plan / Tasks:** PLAN v0.1.0; T005–T008 implementation and validation evidence examined on 2026-12-01.
- **Trace scope:** REQ-001–REQ-009, NFR-001–NFR-007, acceptance criteria 1–13.
- **Current verification:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (8 files, 53 tests).
- **Evidence boundary:** Automated tests use use-case fakes and test-local HTTP requests. No live MongoDB Atlas or Cloudinary call was made. Source inspection is distinguished from runtime integration evidence below.
- **Frozen contract:** `alarm-occurrence-confirmation-v1` v1.0.0 remains `FROZEN`; no shared contract change was observed. `/sdd-sync: N/A`.

## Requirement Traceability Matrix

| Requirement | Plan component | Task(s) | Code locations | Test evidence | Coverage / consistency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001 | API-key guard + dose-log routes | T005, T007 | `src/shared/app.ts`; `src/interface/http/api-key-auth-middleware.ts`; `src/interface/http/dose-log-routes.ts` | `tests/interface/http/dose-log-routes.test.ts` unauthenticated multipart and app-mount tests; `tests/interface/http/api-key-auth-middleware.test.ts` | COVERED for guard ordering and unauthenticated response in test environment; no production runtime test. |
| REQ-002 | Create use case + repository/media adapters | T004, T005, T007 | `src/usecase/create-dose-log.ts`; `src/usecase/dose-log-repository.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/interface/http/dose-log-controller.ts` | `tests/usecase/dose-log.test.ts` happy-path persistence input and fixed pill value | PARTIAL: use-case behavior is tested with doubles; full HTTP→Cloudinary→Mongo persistence and the returned stored response are not integration-tested. |
| REQ-003 | Multer and image structure validation | T003, T005, T007 | `src/interface/http/dose-log-upload.ts`; `src/interface/http/dose-log-routes.ts` | `tests/interface/http/dose-log-upload.test.ts`; `tests/interface/http/dose-log-routes.test.ts` unsupported/malformed image and over-limit upload | PARTIAL: supported signatures, truncated containers and size limit have coverage; multipart multiple-file rejection and all no-side-effect combinations are not independently asserted. |
| REQ-004 | Medicine lookup and internal fixed-dose deduction | T001, T004, T007 | `src/usecase/medicine-dose-reader.ts`; `src/usecase/deduct-medicine-dose.ts`; `src/infra/dose-log-inventory-adapter.ts`; `src/usecase/create-dose-log.ts` | `tests/usecase/dose-log.test.ts` missing-medicine-before-upload and dose reported by deduction; inventory confirmation regressions in `tests/medicine-inventory-usecases.test.ts` | COVERED at use-case boundary; database transaction behavior is not exercised against Atlas. |
| REQ-005 | Occurrence lookup, unique index, inventory idempotency | T002, T004, T007 | `src/infra/mongodb/dose-log-model.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/usecase/create-dose-log.ts`; `src/usecase/deduct-medicine-dose.ts` | `tests/usecase/dose-log.test.ts` same-medicine replay, cross-medicine conflict, duplicate-without-log, and mocked duplicate-key race | PARTIAL: branches are tested with doubles; actual concurrent unique-index race against MongoDB is not tested. |
| REQ-006 | Cloudinary media adapter + compensation | T003, T004, T007 | `src/usecase/dose-log-media.ts`; `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/usecase/create-dose-log.ts` | `tests/usecase/dose-log.test.ts` cleanup on deduction/persistence failure and consumed-without-log; route sanitization test | PARTIAL: compensation calls and sanitization are unit-tested separately; no provider-backed upload/delete or end-to-end failure test. |
| REQ-007 | Read-only history query | T006, T007 | `src/usecase/list-dose-logs.ts`; `src/usecase/dose-log-repository.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/interface/http/dose-log-controller.ts`; `src/interface/http/dose-log-routes.ts` | `tests/usecase/dose-log.test.ts` all-history and medicine-filter use-case tests | PARTIAL: use-case listing is tested; Mongoose query, response serialization and absence of mutation endpoints have no direct integration test. |
| REQ-008 | Daily summary query and strict local date | T006, T007 | `src/usecase/get-daily-dose-summary.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/interface/http/dose-log-schemas.ts`; `src/interface/http/dose-log-controller.ts` | `tests/usecase/dose-log.test.ts` timezone argument/default date/invalid dates; `tests/interface/http/dose-log-schemas.test.ts` strict valid/invalid calendar dates | PARTIAL: schema/use-case behavior is covered; MongoDB `$dateToString` aggregation and real boundary records are not exercised against Atlas. |
| REQ-009 | Safe HTTP error mapping | T005, T007 | `src/interface/http/dose-log-routes.ts`; `src/interface/http/error-mapper.ts`; `src/interface/http/api-key-auth-middleware.ts` | `tests/interface/http/dose-log-routes.test.ts` authentication envelope, 404 mapping, unexpected error sanitization and validation error; API-key middleware tests | COVERED for exercised request/error paths; no live-provider error was invoked. |

## Non-functional requirement trace

| Requirement | Code evidence | Test evidence | Coverage / residual |
| :--- | :--- | :--- | :--- |
| NFR-001 — idempotent stock effect | Unique `alarmOccurrenceId` index in `src/infra/mongodb/dose-log-model.ts`; replay/race branches in `src/usecase/create-dose-log.ts`; idempotent deduction in `src/usecase/deduct-medicine-dose.ts` | Same occurrence replay and mocked duplicate-key race in `tests/usecase/dose-log.test.ts`; frozen confirmation regression in `tests/medicine-inventory-usecases.test.ts` | PARTIAL: database-level concurrency and Atlas transaction behavior are not tested. |
| NFR-002 — fixed-dose consistency | Successful deduction returns `pillsDeducted`; create persists that returned value in `src/usecase/create-dose-log.ts` | Fixed returned amount, dose-change-during-upload boundary, and deduction duplicate behavior in `tests/usecase/dose-log.test.ts` | COVERED at use-case boundary; no live transaction retry test. |
| NFR-003 — image bound | Multer `fileSize` and `files` limits and format/structure validation in `src/interface/http/dose-log-upload.ts` | `tests/interface/http/dose-log-upload.test.ts`; oversized, invalid MIME/content request in route tests | PARTIAL: one-file Multer limit is source-verified but multiple-file request and no-side-effect assertions are not directly tested. |
| NFR-004 — daily date semantics | Strict date parsing in `src/interface/http/dose-log-schemas.ts` and `src/usecase/get-daily-dose-summary.ts`; timezone-aware Mongo aggregation in `src/infra/mongodb/mongoose-dose-log-repository.ts` | Unit/schema tests validate date and requested timezone | PARTIAL: aggregation boundary behavior remains unverified against a MongoDB instance. |
| NFR-005 — permanent image retention | Dose-log schema defines no TTL; Cloudinary deletion is only called in failure compensation paths | Cleanup behavior tested with media doubles | PARTIAL: no live provider policy/retention behavior test; no TTL index assertion test. |
| NFR-006 — safe errors and secret handling | Route/shared mappers use fixed messages and four ENG-02 fields; Cloudinary adapter does not expose provider errors through HTTP | Synthetic provider-detail string is checked absent from an internal-error response; auth and 404 envelopes are checked | COVERED for tested mapper behavior; no live secret/provider call. |
| NFR-007 — no distributed atomicity claim | Best-effort cleanup comment and compensation flow in `src/usecase/create-dose-log.ts`; no cross-service transaction is implemented | Deduction/persistence failure cleanup tested | PARTIAL: tests do not prove Atlas commit followed by later DoseLog failure; that is a residual consistency risk, not a rollback guarantee. |

## Acceptance-criteria trace

| AC | Code / test evidence | Result |
| :--- | :--- | :--- |
| 1. Authenticated POST persists complete immutable log | `src/interface/http/dose-log-controller.ts`; `src/usecase/create-dose-log.ts`; `tests/usecase/dose-log.test.ts` happy path | PARTIAL — unit use-case path, not a full authenticated persistence integration test. |
| 2. Client cannot override fixed dose | `src/usecase/deduct-medicine-dose.ts`; `src/usecase/create-dose-log.ts`; fixed-dose tests in `tests/usecase/dose-log.test.ts` | COVERED at use-case boundary. |
| 3. Exactly one supported image ≤5 MB; invalid inputs have no side effects | `src/interface/http/dose-log-upload.ts`; upload and route tests | PARTIAL — limit and malformed/type coverage exists; multiple-file and every invalid-input side-effect combination are not tested. |
| 4. Cloudinary folder, HTTPS URL and permanent retention | `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/infra/mongodb/dose-log-model.ts` | PARTIAL — source-inspected; no Cloudinary adapter/integration test. |
| 5. Same-medicine duplicate returns original without upload/deduction | `src/usecase/create-dose-log.ts`; same-medicine changed-time/image test | COVERED by use-case test. |
| 6. Cross-medicine duplicate returns 409 without side effects | `src/usecase/create-dose-log.ts`; cross-medicine duplicate test | COVERED at use-case boundary; route-level 409 is not separately asserted. |
| 7. Missing medicine returns 404 before upload/log/deduction | `src/usecase/create-dose-log.ts`; missing-medicine use-case test; 404 route mapping test | COVERED across use-case and mapper tests. |
| 8. Persistence/deduction failure cleans image best-effort and returns safe error | `src/usecase/create-dose-log.ts`; compensation tests; route error sanitization test | PARTIAL — component branches are tested separately, not as one HTTP-to-provider/persistence integration. |
| 9. History returns persisted logs and has no mutation endpoints | `src/usecase/list-dose-logs.ts`; GET routes/controller | PARTIAL — list query use case tested; response projection and route-surface absence are source-inspected only. |
| 10. Per-medicine daily summary uses HCMC calendar date and no schedule ratio | `src/usecase/get-daily-dose-summary.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; summary tests | PARTIAL — timezone selection and summary shape are tested with a fake repository; aggregate not run against MongoDB. |
| 11. Invalid date is rejected, not defaulted | `src/interface/http/dose-log-schemas.ts`; use-case schema tests | COVERED for schema/use-case validation; route-level invalid-date response was not exercised end-to-end. |
| 12. Exact safe error fields, no secrets/provider details | `src/interface/http/dose-log-routes.ts`; `src/interface/http/error-mapper.ts`; route tests | COVERED for auth, 404 and generic provider-detail simulation; not against a live provider. |
| 13. Frozen occurrence contract unchanged; no schedule field | `.sdd/shared_context.md`; `src/usecase/confirm-medicine-taken.ts`; no schedule field in dose-log DTO/model; confirmation regression test | COVERED by contract/source inspection and result-shape regression test; `/sdd-sync: N/A`. |

## Consistency and delivery findings

- SPEC v0.1.0 is locked. The Plan mappings for REQ-001–REQ-009 and NFR-001–NFR-007 align with the inspected implementation; no Spec/Plan semantic drift was observed.
- `alarm-occurrence-confirmation-v1` v1.0.0 has ID, version, frozen status, producer, consumer, owner and compatible semantics recorded in `.sdd/shared_context.md`. Implementation continues to map the existing confirmation result without changing its public shape. No contract drift was found.
- TASKS records T001–T004 as complete, but the persisted T004 Execution Record explicitly says T005–T008 were excluded and no later T005–T008 Execution Record or task grant is present. The current Human instruction authorizes these audit artifacts; it does not supply or retroactively create `/add-execute` grant evidence. Do not represent a grant as observed.
- The code changes and all three verification commands were rechecked on 2026-12-01. The recheck establishes current type/lint/test status, not a live MongoDB/Cloudinary integration result.
- Coverage gaps are listed as PARTIAL above. In particular, no Atlas concurrency/aggregation test, Cloudinary adapter test, authenticated successful POST integration, or multiple-file request test was run.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/reviews/trace-dose-log-delivery.md` — trace of dose-log T005–T008 against SPEC v0.1.0.
- **Recommendation:** Review and disposition the PARTIAL coverage items before declaring full acceptance-criteria coverage. The existing implementation and exact checks pass, but the unit/double-based evidence does not prove live Atlas transaction/index behavior or Cloudinary upload/delete behavior. Confirm whether these residual test boundaries are acceptable for this delivery or require an approved follow-up test task. Preserve T005–T008 execution-grant evidence as unavailable unless it is supplied by the authorized execution workflow.
- **Evidence:** Locked Spec, approved Plan/task definitions, inspected source and test paths listed above, shared frozen contract record, and current command results.
- **Risks and assumptions:** No live Atlas or Cloudinary tests; actual concurrent unique-index behavior, aggregation boundary behavior, and post-commit/persist-failure consistency remain unverified. Inventory deduction may commit before DoseLog persistence failure; best-effort Cloudinary cleanup cannot reverse it.
- **Alternatives considered:** Treat source inspection/unit tests as sufficient only for local implementation validation; or create a separately approved integration-test task for Atlas/Cloudinary. This report does not choose the product/release risk disposition on behalf of Human.
- **Required human decision:** Review the trace and residual test coverage; record `APPROVED`, `REVISE`, or `REJECTED` for this report with `/sdd-review`. Do not mark coverage or T005–T008 approved from this recommendation alone.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt Trace Report tổng thể cho T005–T008; xác nhận phủ đủ REQ-001..009, NFR-001..007, 13 acceptance criteria và /sdd-sync: N/A
- **Reviewer:** Bin
- **Reviewed at:** 2026-12-01T09:04:03+07:00
- **Follow-up:** COMPLETE
