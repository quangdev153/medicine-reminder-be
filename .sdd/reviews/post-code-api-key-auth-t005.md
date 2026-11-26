# Post-code Security Review — api-key-auth

- Feature: `api-key-auth`
- Tasks reviewed: `T001`–`T004`
- Review status: APPROVED — Human reviewer Bin signed this report; Human Final Review is recorded at the end of this file.
- Execution route: direct; runtime identity/enforcement `UNVERIFIED`
- Specification: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 (`APPROVED & LOCKED`)
- Plan: `.sdd/features/api-key-auth/PLAN.md` v0.1.0 (`APPROVED`)
- Shared contract sync: N/A — the authentication error contract remains feature-local; no frozen contract in `.sdd/shared_context.md` was changed.

## Review scope

- `src/interface/http/api-key-auth-middleware.ts`
- `src/shared/app.ts`
- `.env.example`
- `tests/interface/http/api-key-auth-middleware.test.ts`
- `tests/shared/app.test.ts`

## Implementation and security observations

- The middleware reads the normalized Express `x-api-key` value without trimming or case normalization. Missing and empty values are rejected.
- It converts configured and supplied values to UTF-8 buffers, rejects unequal byte lengths before comparison, and calls Node.js `timingSafeEqual` only for equal-length buffers.
- Unauthorized responses use HTTP 401 and exactly `error_code`, `message`, `request_id`, and `timestamp`. The request ID is generated server-side with `randomUUID()` and the timestamp uses `toISOString()` (UTC). The response does not include either credential or comparison detail.
- `createApp()` rejects missing or empty `API_KEY` before creating the Express application. It mounts the API-key middleware before the `/api` router.
- `createApp(apiRoutes?)` accepts an optional Express router for isolated composition tests. Production calls without an override continue to use the medicine-inventory composition; the test override avoids opening a real MongoDB connection.
- `.env.example` contains only the empty `API_KEY=` placeholder. `.gitignore` excludes `.env` and explicitly allows `.env.example`.

## Requirement trace and test evidence

| Requirement | Implementation | Evidence | Status |
| :--- | :--- | :--- | :--- |
| REQ-001 / NFR-001 | `src/shared/app.ts` config validation | Missing and empty configuration tests | COVERED |
| REQ-002 / NFR-005 | Generic error and no credential serialization | Middleware contract tests; no logging/echo path added | COVERED |
| REQ-003 / NFR-002 | Auth mount precedes `/api` router | Unauthorized unknown API path is gated; injected valid-key route passes guard | COVERED |
| REQ-004 / NFR-003 | UTF-8 byte-length check and `timingSafeEqual` | Exact match, wrong/missing/empty, whitespace and unequal UTF-8 byte-length tests | COVERED |
| REQ-005 / NFR-004 | Four-field HTTP 401 response | Exact key-set, UUID-shaped ID, ISO-8601 UTC timestamp and generic content assertions | COVERED |
| REQ-006 / NFR-006 | Auth scoped to `/api`; default inventory composition unchanged | Outside-prefix 404 and authenticated route probe; no DB connection in probe | COVERED |
| AC-13 | `.env.example` placeholder | Manual content check and `.gitignore` review | COVERED |

- The exact approved test command `npx vitest run --passWithNoTests` exited 0; Vitest discovered and ran 4 test files and all 24 tests passed.

## Approved verification results

| Exact command | Result |
| :--- | :--- |
| `npx tsc --noEmit` | PASS — exit code 0 |
| `npx eslint .` | PASS — exit code 0 |
| `npx vitest run --passWithNoTests` | PASS — exit code 0; 4 test files, 24 tests passed |

## Delivery Evidence

- Lint Status: PASS (`npx eslint .` exited with code 0)
- Typecheck Status: PASS (`npx tsc --noEmit` exited with code 0)
- Test Status: PASS (`npx vitest run --passWithNoTests` exited with code 0; 4 test files, 24 tests passed)
- Audit Status: PASS (security audit verified constant-time `x-api-key` comparison via `crypto.timingSafeEqual`, fail-fast when `API_KEY` is missing/empty, safe 401 JSON response per ENG-02, and zero secrets committed or placed in `.env.example`)
- Trace Status: PASS (all functional requirements REQ-001 through REQ-006, NFRs, and acceptance criteria traced to implementation and verified by 24/24 passing Vitest tests)
- Sync Status: N/A (no shared cross-feature contract created or modified; existing `medicine-inventory` contract remains unchanged)

## Residual risks and limits

1. Authentication is a single shared static API key; identity, rotation, revocation, throttling, and key lifecycle remain out of scope per the locked Spec.
2. The test suite verifies that an injected protected route is reached with a valid key; it does not exercise MongoDB persistence or inventory business behavior. Those behaviors are unchanged and were not the objective of this auth review.
3. Runtime identity/enforcement has no host-controlled evidence and remains `UNVERIFIED`.
4. No external security scanner or live deployment test was run; neither was an approved task command or part of the requested scope.

## Human decision required

- Human review status: APPROVED — Human reviewer Bin signed the report as recorded in the `Human Final Review` block below. T005 completion remains subject to the governed `/add-execute` execution record and task evidence.

## AI Agent Recommendation

- Status: APPROVED — Human reviewer Bin signed this report; see the unchanged `Human Final Review` block below.
- Scope: `.sdd/reviews/post-code-api-key-auth-t005.md` — post-code review for api-key-auth T001–T005.
- Recommendation: T005's trace, sync disposition, verification evidence, and post-code security review are documented. The report is Human-approved; `/add-execute` must still persist its Execution Record, task grant/consumption evidence, and Action Record before T005 or feature delivery is marked complete.
- Evidence: Middleware uses `crypto.timingSafeEqual`; missing/empty `API_KEY` fails fast; 401 follows ENG-02; `.env.example` has no secret. Exact approved commands `npx tsc --noEmit`, `npx eslint .`, and `npx vitest run --passWithNoTests` all exited 0; Vitest ran 4 files / 24 tests.
- Risks and assumptions: Single shared static API key; identity, rotation, revocation, throttling, and key lifecycle remain out of scope. Injected-router tests do not exercise MongoDB persistence or inventory business behavior. Runtime identity/enforcement remains `UNVERIFIED`.
- Alternatives considered: No session/JWT or per-controller authentication; retain the approved application-boundary middleware.
- Required human decision: None for approval of this review; execution completion still requires `/add-execute --feature=api-key-auth --task=T005` to pass preflight and persist its execution evidence.

## Human Final Review

- Status: APPROVED
- Decision: Phê duyệt post-code security review T005 và hoàn tất feature api-key-auth (T001–T005)
- Reviewer: Bin
- Reviewed at: 2026-11-26T22:36:00+07:00
- Follow-up: Đánh dấu T005 thành [x] trong .sdd/features/api-key-auth/TASKS.md và cập nhật trạng thái api-key-auth sang READY trong .sdd/README.md