# Tasks — api-key-auth

- Version: 0.1.0
- Status: APPROVED
- Feature: `api-key-auth`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Specification: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Plan: `.sdd/features/api-key-auth/PLAN.md` v0.1.0 — `APPROVED`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`
- Project Ownership: `solo`
- Agent Execution: `direct`
- Decision owner: Human project owner — Bin
- Execution note: Task readiness does not issue an execution grant. Only `/add-execute` may issue a task-bound grant after preflight and Human checkpoint.

## Task order and dependency graph

```text
T001 ─┐
      ├──> T002 ───> T003 ───> T004 ───> T005
T001 ─┘
```

- `T001`: implement isolated API-key comparison and unauthorized response middleware.
- `T002`: validate runtime configuration and compose middleware before `/api`; add `.env.example`.
- `T003`: add focused tests for middleware, startup configuration and route coverage; blocked by T001 and T002.
- `T004`: run approved typecheck, lint and test validation; blocked by T003.
- `T005`: perform trace/sync decision and persisted post-code security review; blocked by T004.

- `[x]` T001 — Implement API-key authentication middleware.
- `[x]` T002 — Integrate fail-fast configuration and route guard.
- `[x]` T003 — Add authentication and composition tests.
- `[x]` T004 — Run approved verification commands.
- `[x]` T005 — Complete trace, sync decision and post-code security review.

## Human Execution Checkpoint

- **Status:** APPROVED
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-26T18:57:26+07:00
- **Approved tasks:** T001, T002, T003, T004, T005
- **Approved material scope:** Middleware bảo vệ `/api` bằng `x-api-key` và `crypto.timingSafeEqual`; runtime `API_KEY` fail-fast; `.env.example`; HTTP 401 contract theo ENG-02; bộ test Vitest; validation, trace/sync decision và post-code security review.
- **Boundary:** Chỉ các file/path và exact commands đã ghi trong từng task; không thêm package, secret, database mutation, deployment hoặc scope ngoài Feature Lock.

## Task records

### [x] T001 — Implement API-key authentication middleware
- Intent reference: Intent Packet WHAT/DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-002`, `#REQ-003`, `#REQ-004`, `#REQ-005`, `#NFR-003`, `#NFR-004`, `#NFR-005`.
- Input and expected outcome: Existing Express 5/TypeScript dependencies and approved ENG-02 contract; output is middleware that reads exact `x-api-key`, rejects missing/empty/invalid/different-length values with HTTP 401, uses `crypto.timingSafeEqual` only for equal-length buffers, and returns exactly `error_code`, `message`, `request_id`, `timestamp` using server UUID and UTC ISO-8601 timestamp.
- Layer and file boundary: Create `src/interface/http/api-key-auth-middleware.ts` only; no domain/usecase/infra changes and no logging of key material.
- Owner and dependencies: Human project owner — Bin; `blockedBy: none`.
- Estimated effort: 2–3 hours.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: TypeScript/Node.js/Express approved in Architecture Profile; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security + shared/public API contract.
- Human checkpoint: required; Human-approved Plan v0.1.0 and security review route; execution still requires a task-bound `/add-execute` grant.
- Shared contract and sync-back: Produce the new 401 HTTP contract from REQ-005; no existing `.sdd/shared_context.md` frozen contract is mutated. `/sdd-trace` required; `/sdd-sync` decision recorded at delivery.
- High-risk review route: Human project owner reviews constant-time comparison, exact matching, safe error fields and secret non-disclosure.
- Post-code review: required; persisted post-code security review after implementation and validation.
- Execution readiness: single-owned; direct; exclusive boundary `src/interface/http/api-key-auth-middleware.ts`.

### [x] T002 — Integrate fail-fast configuration and route guard
- Intent reference: Intent Packet WHAT/DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-001`, `#REQ-003`, `#REQ-006`, `#NFR-001`, `#NFR-002`, `#NFR-005`, `#NFR-006`; acceptance criterion 13.
- Input and expected outcome: T001 middleware and existing `src/shared/app.ts`; output validates non-empty `process.env.API_KEY` before returning the app, mounts middleware before `/api` routes, preserves non-`/api` behavior, and adds a blank `API_KEY=` runtime template.
- Layer and file boundary: Modify `src/shared/app.ts`; create `.env.example`; do not modify `.env`, route controllers, business usecases, persistence files, package manifests or lockfiles.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T001`.
- Estimated effort: 1–2 hours.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: TypeScript/Node.js/Express/npm approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security + runtime configuration + shared/public API contract.
- Human checkpoint: required; Human-approved Plan and runtime configuration decision; do not add a real secret.
- Shared contract and sync-back: Integrate the middleware producer at the `/api` composition boundary; no existing frozen contract change. `/sdd-trace` required; `/sdd-sync` is not required unless Human designates the 401 contract as a shared cross-feature contract.
- High-risk review route: Human project owner reviews fail-fast behavior, mount order, route coverage and `.env.example` secret safety.
- Post-code review: required; review app composition and runtime configuration with T001.
- Execution readiness: sequential-handoff; direct; exclusive boundary `src/shared/app.ts` and `.env.example`; handoff from T001.

### [x] T003 — Add authentication and composition tests
- Intent reference: Intent Packet DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-001` through `#REQ-006`, `#NFR-001` through `#NFR-006`; acceptance criteria 1–13.
- Input and expected outcome: T001/T002 implementation; output is tests proving missing/empty configuration fails safely, valid configuration initializes, missing/wrong/empty/whitespace/different-length keys return safe 401, equal-length values use timing-safe comparison path, valid keys reach inventory behavior, unknown `/api` paths are gated, and paths outside `/api` are not newly guarded.
- Layer and file boundary: Create/update only `tests/` test files and test fixtures; no source edits to make tests pass and no live database/external requests.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T001, T002`.
- Estimated effort: 3–4 hours.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Vitest/Express/TypeScript approved; `npx vitest run --passWithNoTests`, with `npx tsc --noEmit` and `npx eslint .` after test addition.
- Scope category: none; tests do not mutate production or live business data.
- Human checkpoint: required; test-only checkpoint under approved Plan; no live DB or real credential may be used. Test values must be synthetic and must not be printed in output.
- Shared contract and sync-back: Verify the new 401 contract and route boundary; do not mutate `.sdd/shared_context.md`. `/sdd-trace` required; `/sdd-sync` only if tests reveal contract drift, otherwise N/A with evidence.
- High-risk review route: Human project owner reviews coverage of fail-closed and secret non-disclosure cases.
- Post-code review: required because tests verify a security/public contract; include test discovery evidence.
- Execution readiness: single-owned; direct; exclusive boundary `tests/`.

### [x] T004 — Run approved verification commands
- Intent reference: Intent Packet DoD; all locked requirements and Plan Consistency Map evidence.
- Input and expected outcome: T004 source/test changes; output is recorded results for all approved commands, with confirmation that Vitest discovered and ran the new tests rather than relying only on `--passWithNoTests`.
- Layer and file boundary: No source, test, config or documentation edits; append execution/validation evidence only through the governed task handoff route.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T003`.
- Estimated effort: 1 hour.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Architecture Profile v1.0.0 approved commands exactly: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`; Build `N/A`.
- Scope category: none.
- Human checkpoint: required; approved validation commands do not grant execution authority; task-bound grant and preflight remain required.
- Shared contract and sync-back: Record verification against REQ/NFR trace; `/sdd-trace` required; `/sdd-sync` decision deferred to T005.
- High-risk review route: N/A for command execution; escalate any failure or unexpected secret output to Human owner.
- Post-code review: required after successful validation because source, runtime configuration and public security contract changed.
- Execution readiness: sequential-handoff; direct; exclusive validation evidence boundary; handoff from T003.

### [ ] T005 — Complete trace, sync decision and post-code security review
- Intent reference: Intent Packet DoD; locked Feature Lock, all `REQ-001`–`REQ-006` and `NFR-001`–`NFR-006`.
- Input and expected outcome: T004 validation evidence and implemented feature; output is persisted trace/review evidence, explicit `/sdd-sync` decision, residual-risk record and Human Final Review readiness for delivery.
- Layer and file boundary: `.sdd/reviews/post-code-api-key-auth-<delivery-or-timestamp>.md` and governed SDD trace/sync artifacts only; do not alter implementation to conceal findings and do not change frozen inventory contract.
- Owner and dependencies: Human project owner — Bin; `blockedBy: T004`.
- Estimated effort: 2–3 hours.
- Sizing signal: within-guideline.
- Profile binding and exact verification command: Use recorded approved results from `npx tsc --noEmit`, `npx eslint .`, and `npx vitest run --passWithNoTests`; no new command.
- Scope category: permission/security + runtime configuration + shared/public contract review evidence.
- Human checkpoint: required; post-code Human security review is mandatory before delivery completion or Git validation `READY`.
- Shared contract and sync-back: Confirm the new 401 contract producer/consumers and compatibility; record `/sdd-sync` as N/A with reason if it remains feature-local, otherwise update shared contract only with Human authorization. `/sdd-trace` required.
- High-risk review route: Human project owner reviews changed boundary, REQ/NFR coverage, exact command results, secret handling, residual risk and sync decision.
- Post-code review: required; this task creates the persisted `.sdd/reviews/post-code-api-key-auth-<delivery-or-timestamp>.md` report.
- Execution readiness: sequential-handoff; direct; exclusive review/evidence boundary; handoff from T004.

## Risks and delivery constraints

- No task may print, log, commit or persist a real API key or supplied credential.
- No task adds a package, database schema, migration, deployment command, health route, account system, key rotation or rate limiting.
- If tests cannot verify a requirement without changing the locked scope, stop and request Human review rather than weakening the requirement.
- If a verification command fails, preserve the failure evidence and do not claim delivery readiness.
- `/add-execute` must issue a fresh task-bound grant; task readiness and Human Final Review do not themselves authorize execution.

## Current Handoff State

- Last execution: `E-api-key-auth-T005-A1` — direct; T005 COMPLETED.
- Runtime identity/enforcement: UNVERIFIED — no host-controlled execution claim observed; Markdown grant is cooperative evidence only.
- T001: COMPLETED — API-key middleware implemented; see approved post-code review.
- T002: COMPLETED — fail-fast config and `/api` guard integrated; `.env.example` contains no secret.
- T003: COMPLETED — 24 tests across 4 files passed.
- T004: COMPLETED — exact approved typecheck, lint, and test commands passed with exit code 0.
- T005: COMPLETED — trace coverage, `/sdd-sync` N/A decision, approved post-code security review, and exact verification evidence are recorded.
- Feature delivery: READY for the approved API-key authentication scope; no claim of live deployment or host-level execution enforcement.

## Execution Record — E-api-key-auth-T005-A1

- Coordinator: `/add-execute --feature=api-key-auth --task=T005` direct in the current session
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `api-key-auth`
- Selection/tasks/state: `task=T005`; sequential-handoff; COMPLETED
- Task execution grants: T005; grant ID `G-api-key-auth-T005-A1`; attempt 1; route=direct; task grant state=RUNNING; consumption state=CONSUMED; consumer reference issued for this session; consumption evidence: matching grant persisted as RUNNING/CONSUMED before Shadow Plan/action
- Host execution-claim evidence: UNVERIFIED — no host-controlled atomic claim observed
- Ownership and frozen contracts: `.sdd/reviews/` and governed SDD trace/sync evidence only; no frozen contract mutation; feature-local 401 contract
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint APPROVED by Bin at 2026-11-26T18:57:26+07:00; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Runtime identity evidence: UNVERIFIED
- Runtime enforcement evidence: UNVERIFIED — Markdown evidence is cooperative only
- Worker/host task references: direct; no worker
- Attempt and retry count: attempt 1; consecutive failures 0; maximum 5
- Shadow Plan: reconcile locked REQ-001–REQ-006/NFR-001–NFR-006 trace against existing implementation/test evidence; confirm the Human-approved post-code security report and feature-local `/sdd-sync` N/A decision; do not edit source or frozen inventory contract.
- Results/integration/blocker/sync-back: T005 completed; post-code review APPROVED; exact commands PASS; `/sdd-trace` coverage PASS; `/sdd-sync` N/A because the 401 contract remains feature-local and no frozen shared contract changed; residual blocker none within approved scope.

## Action Record — T005

- Actor: Agent via `/add-execute --feature=api-key-auth --task=T005` (direct)
- Approved scope and file boundary: `.sdd/reviews/post-code-api-key-auth-t005.md` and governed SDD trace/sync evidence; no source changes and no frozen contract mutation
- Profile binding and exact commands: Architecture Profile v1.0.0 APPROVED; recorded exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- State-change category: permission/security + runtime configuration + shared/public contract review evidence
- Human checkpoint: `.sdd/features/api-key-auth/TASKS.md` Human Execution Checkpoint APPROVED by Bin at 2026-11-26T18:57:26+07:00
- Task execution grant: `G-api-key-auth-T005-A1`; route=direct; consumer reference issued for this session; consumption evidence persisted as RUNNING/CONSUMED before Shadow Plan/action
- Host execution-claim evidence: UNVERIFIED — no host-controlled atomic claim observed
- Actions and result: Reconciled approved post-code report, verified trace/sync disposition, and recorded T005 completion without source changes
- Validation route: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS — 4 test files, 24 tests; audit PASS; trace PASS; sync N/A
- Post-code review: `.sdd/reviews/post-code-api-key-auth-t005.md` — Human Final Review APPROVED by Bin
- Residual blocker: none within approved scope; runtime identity/enforcement remains UNVERIFIED
- Sync-back decision: `/sdd-trace` PASS; `/sdd-sync` N/A — no shared cross-feature contract was created or modified

## Definition of Done

- [ ] Tasks are atomic, ordered, bounded and verifiable.
- [ ] Every task identifies owner, dependencies, paths, layer, scope category, checkpoint, exact command, review route and execution readiness.
- [ ] All locked requirements and Plan acceptance criteria have task coverage.
- [ ] No task exceeds Feature Lock or Out of Scope.
- [ ] No secret, live DB mutation or deployment action is planned.
- [ ] Human Final Review for this TASKS artifact is `PENDING`.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/api-key-auth/TASKS.md` v0.1.0 — task decomposition for the approved Plan.
- **Recommendation:** Approve the five-task sequence: middleware, app/config integration, tests, approved validation, then trace/sync/post-code security review. Keep T001/T002 sequential due to composition dependency; keep tests isolated to `tests/`; require fresh `/add-execute` grants and Human checkpoint before execution.
- **Evidence:** Context `APPROVED`; Spec v0.1.0 `APPROVED & LOCKED`; Plan v0.1.0 `APPROVED`; Architecture Profile v1.0.0 with approved Express/TypeScript/Vitest bindings and exact commands; `.gitignore` preserves `.env` exclusion and `.env.example` inclusion.
- **Risks and assumptions:** Existing test layout is empty, so T003 must establish the approved test file convention without changing source boundaries. The test command permits no-test success, so T004 must confirm discovery. The 401 contract remains feature-local unless Human explicitly authorizes shared-context synchronization.
- **Alternatives considered:** No parallel source edits to shared `app.ts`; no task for database/infra because Plan requires none; no guessed security scan command; no execution grant embedded in this artifact.
- **Required human decision:** Human project owner reviews and persists `APPROVED`, `REVISE`, or `REJECTED` with `/sdd-review --feature=api-key-auth --artifact=tasks --status=<...> ...`. After `APPROVED`, the next eligible command is `/add-execute --feature=api-key-auth --all`.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt TASKS.md v0.1.0 cho api-key-auth: xác nhận ranh giới 5 task, thứ tự dependency, fail-fast API_KEY, .env.example, các lệnh kiểm tra (tsc, eslint, vitest) và yêu cầu post-code security review.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-26T18:32:10+07:00
- **Follow-up:** /add-execute --feature=api-key-auth --all
