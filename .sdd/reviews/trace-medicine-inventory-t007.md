# Requirement Traceability Report — medicine-inventory T007

- Feature: `medicine-inventory`
- Scope: T007 unit tests in `tests/`; `REQ-001`–`REQ-011`, `NFR-001`–`NFR-007`
- Spec: v0.1.2 (`APPROVED & LOCKED`)
- Plan: v0.1.0 (`APPROVED`)
- Task: T007 `[x]` — test-only validation scope; no live Atlas access
- Contract: `alarm-occurrence-confirmation-v1` v1.0.0 (`FROZEN`)

## Requirement Traceability Matrix

| Requirement | Spec Version | Plan Component | Task ID | Test Location | Test Status | Coverage/Consistency |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-001` | v0.1.2 | Create medicine/domain | T002, T003, T007 | `tests/medicine-domain.test.ts`; `tests/medicine-inventory-usecases.test.ts` | PASS | Zero-quantity medicine creation and create/list workflow tested |
| `REQ-002` | v0.1.2 | Domain validation/usecase | T002, T003, T004, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Empty name, negative quantity, zero/negative add rejected; HTTP 400 mapping not tested here |
| `REQ-003` | v0.1.2 | Active list/warning | T003, T004, T007 | `tests/medicine-domain.test.ts`; `tests/medicine-inventory-usecases.test.ts` | PASS | Zero warning and active-list behavior tested |
| `REQ-004` | v0.1.2 | Add stock/domain/repository | T003, T005, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Cumulative positive addition and incompatible unit rejection tested with in-memory repository |
| `REQ-005` | v0.1.2 | Update metadata | T003, T004, T007 | `tests/medicine-inventory-usecases.test.ts` | PASS (unit scope) | Active update and trash edit rejection tested |
| `REQ-006` | v0.1.2 | Confirm taken/domain/persistence | T003, T005, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Deduction/clamp tested; no persisted adapter path tested |
| `REQ-007` | v0.1.2 | Occurrence store/idempotency | T001, T003, T005, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Duplicate semantics tested with in-memory test double; MongoDB unique index/transaction/concurrency unverified |
| `REQ-008` | v0.1.2 | Clamp/warning | T002, T003, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Clamp to zero and warning tested |
| `REQ-009` | v0.1.2 | Trash transition | T002, T003, T007 | Both test files | PASS | Active-to-trash transition and repeated transition rejection tested |
| `REQ-010` | v0.1.2 | Trash list/restore | T003, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Trash list, restore and retained fields tested; adapter persistence untested |
| `REQ-011` | v0.1.2 | Shared repository boundary | T005, T006, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Shared repository behavior has no user/device partition in test double; runtime global visibility not integration-tested |
| `NFR-001` | v0.1.2 | Non-negative quantity | T002, T005, T007 | `tests/medicine-domain.test.ts` | PASS (domain unit scope) | Domain clamp and negative input rejection tested; database invariant unverified |
| `NFR-002` | v0.1.2 | Atomic idempotency | T003, T005, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Usecase duplicate contract tested with memory double; at-most-one under MongoDB concurrency not tested |
| `NFR-003` | v0.1.2 | Unit consistency | T002, T003, T007 | `tests/medicine-domain.test.ts`; usecase test file | PASS (unit scope) | Incompatible stock unit rejected; no implicit conversion |
| `NFR-004` | v0.1.2 | Safe error mapping | T004, T007 | No T007 test | MISSING TEST | HTTP error mapper response is not exercised |
| `NFR-005` | v0.1.2 | Internal shared boundary | T004, T006, T007 | No T007 runtime test | MISSING TEST | No public/auth behavior tested; deployment boundary remains a product constraint |
| `NFR-006` | v0.1.2 | Deferred thresholds/idempotency invariant | T003, T005, T007 | No performance/concurrency test | DEFERRED | No numerical threshold; Mongo concurrency behavior remains unverified |
| `NFR-007` | v0.1.2 | Audit out of scope | T007 | Not applicable | N/A | Complex audit remains out of scope |

## Validation and execution evidence

- `npx tsc --noEmit`: PASS, exit code 0.
- `npx eslint .`: PASS, exit code 0.
- `npx vitest run --passWithNoTests`: PASS, 2 test files and 9 tests passed.
- Tests use in-memory test doubles only. No Atlas connection, migration or production data access was performed.
- T007 execution uses resumed test-only scope after the prior partial attempt; runtime identity/enforcement remains `UNVERIFIED`.

## Findings and residual gaps

- Domain and usecase unit coverage exists for core inventory rules and lifecycle.
- Persistence behavior is not covered: Mongoose repository mapping, Decimal128 round-trip, unique index creation, transaction commit/rollback and concurrent duplicate requests were not tested.
- No HTTP-level tests cover route wiring, Zod boundary or safe error mapping.
- Therefore the 9 passing unit tests are not evidence that MongoDB atomicity or end-to-end delivery is verified. No claim of actual Atlas transaction behavior is made.
- The contract remains `alarm-occurrence-confirmation-v1` v1.0.0 `FROZEN`, with stable occurrence id and duplicate semantics; no contract drift was observed.
- Sync-back is not applicable to test-only changes because no shared contract or producer/consumer mapping changed.

## AI Agent Recommendation

- Status: `PENDING HUMAN REVIEW`
- Scope: Traceability disposition for test-only T007 against medicine-inventory Spec v0.1.2.
- Recommendation: Accept the 9 passing unit tests as T007 test-only completion evidence under the existing no-live-DB checkpoint. Keep MongoDB persistence, Atlas transaction and real concurrency testing unverified and do not infer atomicity from the in-memory double. Any future live Atlas tests require a separate task, approved test environment and persisted checkpoint. Continue to T008 only after Human disposition of this trace and residual gaps.
- Evidence: `tests/medicine-domain.test.ts`, `tests/medicine-inventory-usecases.test.ts`; exact approved TypeScript, ESLint and Vitest results; T007 checkpoint and execution record; frozen shared contract.
- Risks and assumptions: Unit tests verify domain/usecase behavior only. Persistence atomicity, HTTP integration and shared runtime visibility have not been exercised. The real cluster configuration remains unverified.
- Alternatives considered: Do not connect Atlas under the test-only checkpoint; do not fabricate persistence/concurrency evidence; do not expand this task to production or live DB testing.
- Required human decision: Approve T007 as complete for its test-only scope while accepting the documented Atlas/HTTP integration gaps for future explicitly approved work, or request a new bounded task/checkpoint before T008.

## Human Final Review

- Status: APPROVED
- Decision: Phê duyệt trace report T007 (9 test pass); đồng ý tách phần test persistence/concurrency cần Atlas thật sang task có checkpoint riêng
- Reviewer: Bin
- Reviewed at: 2026-11-25T20:04:43+07:00
- Follow-up: Đánh dấu T007 thành [x] trong TASKS.md và chuyển sang T008
