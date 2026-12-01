# Post-Code Security & Delivery Review — dose-log T005–T008

## Review scope and result

- **Feature / Spec:** `dose-log`, SPEC v0.1.0 (`APPROVED & LOCKED`).
- **Changed boundary:** Protected HTTP endpoints/composition, history and daily-summary query paths, dose-log upload validation and error mapping, fixed-dose deduction normalization, and tests in `src/` and `tests/`.
- **Review state:** AI assessment only; Human Final Review is pending.
- **Frozen contract:** `alarm-occurrence-confirmation-v1` v1.0.0 remains `FROZEN`, unchanged. `/sdd-sync: N/A`.

## Verification evidence

The exact approved commands were run in the current worktree and passed:

| Command | Result |
| :--- | :--- |
| `npx tsc --noEmit` | PASS |
| `npx eslint .` | PASS |
| `npx vitest run --passWithNoTests` | PASS — 8 test files, 53 tests |

Tests use local fakes/doubles and HTTP requests. No live MongoDB Atlas or Cloudinary integration test was run.

## Security and contract assessment

- **Authentication order:** `src/shared/app.ts` mounts the API-key middleware at `/api` before the `/api/dose-logs` route; the dose-log router places Multer only on the POST handler. The unauthenticated multipart route test verifies 401 and that the create handler is not called.
- **Image boundary:** `src/interface/http/dose-log-upload.ts` restricts MIME to JPEG/PNG/WebP, applies Multer's 5 MB and one-file limits, then validates container/chunk or marker structure before the controller calls the create use case. Tests cover malformed/truncated signatures, supported synthetic structures, MIME mismatch, and an over-limit HTTP upload. Structural checks are not a full media decoder and cannot prove every accepted image is fully decodable.
- **Medicine identifier normalization:** `src/usecase/deduct-medicine-dose.ts` trims `medicineId` once and uses the normalized value for occurrence consumption and repository lookup. A use-case test covers surrounding whitespace.
- **ENG-02 errors:** Dose-log route errors and the shared mapper emit exactly `error_code`, `message`, `request_id`, and `timestamp`; fixed generic messages are used for unexpected errors. Tests verify safe authentication, validation, 404 and unexpected-error paths without exposing synthetic provider detail.
- **Idempotency and fixed dose:** Same-medicine occurrences replay without upload/deduction; a different medicine conflicts; the dose returned by the successful deduction is persisted. Unit tests cover these branches and the unique-key race recovery branch with a duplicate-key double. No concurrent Atlas race test was run.
- **Privacy/retention:** Code does not return Cloudinary `public_id` in the API presenter or expose provider messages in HTTP errors. The model has no TTL declaration; successful Cloudinary retention settings were not observed against the live service.

## Requirement coverage and residual risks

See `.sdd/reviews/trace-dose-log-delivery.md` for the RTM of REQ-001–REQ-009, NFR-001–NFR-007 and acceptance criteria 1–13. The mapped local checks and source inspection support implementation review, but do not establish end-to-end live integration coverage.

Residual risks and boundaries:

1. **No distributed atomicity:** Inventory deduction may commit before DoseLog persistence fails. Cloudinary deletion is best effort and does not roll back a committed stock deduction.
2. **Existing architecture concerns outside this feature boundary:** Medicine persistence uses MongoDB `Decimal128` while the existing medicine domain/repository converts values to JavaScript `number`; no precision redesign is included here. The existing project exposes `connectMongo()` but this delivery does not add or verify an application startup entrypoint that calls it.
3. **No live service tests:** Atlas transaction, unique-index concurrency and aggregation behavior, and Cloudinary upload/delete/retention behavior have not been exercised against live services.
4. **Image validation boundary:** Structural checks reject malformed/truncated common container structures but are not a complete JPEG/PNG/WebP decoder or content-safety scanner.
5. **Test gaps:** The trace report records which acceptance criteria are PARTIAL because their evidence uses doubles or source inspection rather than end-to-end integration, including successful HTTP creation/persistence, actual unique-index races, database timezone aggregation boundaries, and multiple-file/no-side-effect combinations.
6. **Execution records:** The persisted T004 Execution Record states T005–T008 were excluded. No subsequent task-specific execution grant, Action Record or `/add-execute` Execution Record is present in the reviewed TASKS state. This report records code and verification evidence, not a retroactive grant or authorization record.

## Sync and trace

- **`/sdd-trace`:** Persisted at `.sdd/reviews/trace-dose-log-delivery.md`; its Human Final Review is `PENDING`.
- **`/sdd-sync`:** `N/A`; the frozen contract's ID, version, status, producer/consumer relationship and semantics were not changed.
- **Plan/Spec consistency:** No semantic change to the locked Spec or frozen contract was made during this review.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/reviews/post-code-dose-log-delivery.md` — post-code security and delivery review for dose-log T005–T008.
- **Recommendation:** Review the security findings, local verification results, trace PARTIAL items and residual risks. Decide whether the test boundaries are acceptable for this delivery or require a separately approved integration-test task. Do not treat this report as completion of missing `/add-execute` evidence.
- **Evidence:** Three exact commands PASS (8 files, 53 tests); source and tests listed in `.sdd/reviews/trace-dose-log-delivery.md`; frozen shared-contract record in `.sdd/shared_context.md`.
- **Risks and assumptions:** No live Atlas/Cloudinary test; inventory commit can precede DoseLog persistence failure; Decimal128/number mismatch and connection-startup ownership are outside this feature boundary.
- **Alternatives considered:** Accept current local verification with explicit residual integration risks, or authorize additional integration tests and/or broader architecture tasks. This recommendation does not decide release acceptance for Human.
- **Required human decision:** Human project owner/contract owner to review and persist `APPROVED`, `REVISE`, or `REJECTED` through `/sdd-review` for this report and the linked trace report.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt Post-Code Security & Delivery Review cho feature dose-log (tsc, eslint, vitest 8 files / 53 tests PASS; chấp nhận các residual risks đã ghi nhận)
- **Reviewer:** Bin
- **Reviewed at:** 2026-12-01T09:11:15+07:00
- **Follow-up:** COMPLETE
