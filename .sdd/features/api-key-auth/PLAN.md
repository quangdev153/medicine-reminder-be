# Kế hoạch — api-key-auth

- Version: 0.1.0
- Status: APPROVED
- Feature: `api-key-auth`
- Specification: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Dependency: `medicine-inventory` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`
- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human review of auth boundary, fail-fast configuration, error contract, and runtime configuration before execution; persisted post-code security review before delivery.

## 1. Architectural Approach

Use the existing Express composition root and Clean Architecture boundary. API-key authentication is an HTTP/interface concern, implemented as Express middleware under `src/interface/http/` and composed in `src/shared/app.ts` before the `/api` routes. Do not put transport credential parsing in domain or usecase code and do not add an authentication package or persistence.

`createApp()` reads `process.env.API_KEY`, validates that it exists and is non-empty, and fails before returning a request-serving app if invalid. The authentication middleware compares the exact UTF-8 header value and configured value. For equal-length buffers, use Node.js `crypto.timingSafeEqual`; reject absent, empty, malformed, or different-length values without calling it on incompatible buffers.

For an unauthorized response, produce the exact ENG-02 JSON fields. Proposed implementation details are an application-generated UUID for `request_id` (Node.js `crypto.randomUUID`) and an ISO-8601 UTC timestamp. Do not trust or reflect a caller-supplied request ID unless an approved request-context mechanism is later established. These are plan recommendations and require Human review before execution.

Create `.env.example` with the variable name and an empty placeholder only; never include an actual key. Keep `.env` untracked. No server listener, deployment configuration, or secret provisioning workflow is added.

## 2. Architecture Profile Reference and Approved Evidence

- Runtime: Node.js v22.21.1 — `APPROVED`.
- Language: TypeScript — `APPROVED`.
- HTTP: Express 5 — `APPROVED`, present in `package.json` and lockfile.
- Tests: Vitest — `APPROVED`, present in dev dependencies.
- Lint: ESLint — `APPROVED`.
- Exact typecheck command: `npx tsc --noEmit` — `APPROVED`.
- Exact lint command: `npx eslint .` — `APPROVED`.
- Exact test command: `npx vitest run --passWithNoTests` — `APPROVED`.
- Build: `N/A`; this feature does not add a build/deployment target.
- No new dependency, database binding, schema, migration, or external service is needed.

Repository evidence: `src/shared/app.ts` creates the Express app and mounts `/api`; `src/shared/medicine-inventory-composition.ts` provides the inventory router; `src/interface/http/error-mapper.ts` currently maps business errors to safe 400/500 responses but has no request ID support. No request-ID middleware/context exists in `src/`. Express and the approved runtime are sufficient for the proposed auth/error behavior.

## 3. REQ-to-Component Mapping

| Requirement | Component | Layer/path | Responsibility and evidence |
| :--- | :--- | :--- | :--- |
| REQ-001, NFR-001 | Runtime config validation in app factory | shared / `src/shared/app.ts` | Read `API_KEY`; fail before returning app when missing/empty; no fallback |
| REQ-002, NFR-005 | Auth middleware and safe startup error | interface / `src/interface/http/api-key-auth-middleware.ts` | Never log/return either credential; generic startup failure |
| REQ-003, NFR-002 | API-key middleware mounted before router | interface + shared / `src/shared/app.ts` | Protect every `/api` path, including unknown paths; run before controllers/usecases |
| REQ-004, NFR-003 | Constant-time comparator in middleware | interface / `src/interface/http/api-key-auth-middleware.ts` | Exact bytes; length check then `crypto.timingSafeEqual` only for equal lengths |
| REQ-005, NFR-004 | Unauthorized response helper or middleware response branch | interface / `src/interface/http/api-key-auth-middleware.ts` | HTTP 401 and exact four-field ENG-02 JSON; generic message and correlation/timestamp values |
| REQ-006, NFR-006 | Express mount order and regression tests | shared/interface / `src/shared/app.ts`, `tests/` | Keep non-`/api` behavior and authenticated inventory behavior intact |
| AC-13 | Runtime setup template | repository root / `.env.example` | Document variable name without a real secret; `.env` remains ignored/uncommitted |

No `domain/`, `usecase/`, or `infra/` component is required. Existing `errorMapper` remains responsible for current non-authentication behavior; do not widen unrelated error contracts in this feature.

## 4. Components and File Ownership

- `src/interface/http/api-key-auth-middleware.ts` — parse one usable `x-api-key` value, compare exact bytes safely, reject with HTTP 401 ENG-02 JSON. Keep helper behavior local unless a second real consumer appears.
- `src/shared/app.ts` — validate runtime configuration during app creation and mount authentication before the `/api` router so unknown paths under `/api` are also gated.
- `.env.example` — add `API_KEY=` placeholder only, no secret; do not create or modify `.env`.
- `tests/shared/app.test.ts` — exercise configuration fail-fast and app composition/route boundary.
- `tests/interface/http/api-key-auth-middleware.test.ts` — cover missing/empty/wrong/malformed key, exact match, unequal byte length, response contract, no leakage, and equal-length timing-safe comparison behavior as feasible without fragile timing assertions.

Test file names follow existing repository convention discovered during task decomposition; the paths above are proposed ownership boundaries, not permission to execute. If existing tests use a different naming layout, keep the same ownership and behavior under that convention.

## 5. Data Flow

### Startup configuration — REQ-001, REQ-002

1. Runtime provides `API_KEY` through environment configuration.
2. `createApp()` reads and validates it before constructing/returning a request-serving app.
3. If missing or empty, initialization throws a generic configuration error that contains no key material; no app is returned.
4. If valid, the value is retained only in the middleware closure for request checks; it is not logged or returned.

State-change category: permission/security + runtime configuration. Human checkpoint is required before implementation. No persistent state is changed.

### API request — REQ-003, REQ-004, REQ-006

1. Express receives a request.
2. Requests under `/api` enter the auth middleware before inventory router matching.
3. Middleware reads the single normalized `x-api-key` header as supplied by Express. Missing/empty/unusable values fail unauthorized.
4. Convert values to buffers without trimming or case normalization. Reject unequal byte lengths; otherwise call `crypto.timingSafeEqual`.
5. On match, continue to the existing inventory routes. On mismatch, stop with safe 401 JSON.
6. Non-`/api` requests do not pass through this auth middleware.

State-change category: permission/security + shared/public API contract. Human checkpoint required before execution. No business data changes occur in the middleware.

### Unauthorized response — REQ-005

1. Middleware handles auth failure without forwarding credential or comparison details.
2. Generate a request identifier for this rejection and capture a UTC timestamp at response generation.
3. Return HTTP 401 JSON containing exactly `error_code`, `message`, `request_id`, and `timestamp`.
4. Do not invoke controller/usecase or expose stack trace, key, or header value.

State-change category: shared/public API contract + security. Human checkpoint required before implementation; post-code security review required.

### Runtime setup documentation — AC-13

1. Add `.env.example` with `API_KEY=` and a brief safe indication that the operator supplies the value out-of-band.
2. Confirm `.env` remains ignored and is not staged/committed.

State-change category: runtime configuration documentation. Human checkpoint covered by approved feature scope; no real secret is used.

## 6. Shared-contract Impact

No existing frozen shared contract is changed. The API authentication response is a new public HTTP error contract already specified by REQ-005 and Constitution ENG-02.

- Producer: API authentication middleware.
- Consumers: API clients calling `/api` and operational/test tooling.
- Owner: Human project owner — Bin.
- Compatibility: authenticated callers must add `x-api-key`; unauthenticated callers intentionally receive 401. Existing authenticated success/error semantics remain unchanged.
- Sync-back: No `.sdd/shared_context.md` record is necessary unless Human designates this error contract as a cross-feature shared contract. Record that decision in delivery trace/sync review; do not edit unrelated alarm contract.

## 7. State-Change and Checkpoint Matrix

| Flow/component | State category | Human checkpoint before execution | Post-code review |
| :--- | :--- | :--- | :--- |
| Startup config validation | permission/security + runtime configuration | Required | Required |
| `/api` authentication middleware and mount order | permission/security + shared/public contract | Required | Required; security-focused |
| 401 JSON request ID/timestamp behavior | shared/public contract + security | Required | Required |
| `.env.example` variable placeholder | runtime configuration | Included in approved feature checkpoint; no secret value | Review with delivery |
| Unit/integration tests only | none; no production mutation | Test-only checkpoint; no live DB/external calls | Included in delivery review |

No database schema or business-data mutation is planned. Any scope change that adds persistence, package dependency, deployment integration, or a healthcheck exemption requires a new review/checkpoint.

## 8. Consistency Map

| Requirement | Plan component | Expected task | Exact verification command | Trace/test evidence | Sync/post-code trigger |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001, NFR-001 | App factory config validation | Fail fast for missing/empty config | `npx vitest run --passWithNoTests`; `npx tsc --noEmit` | App factory initialization tests for missing, empty, and configured values | Trace REQ; post-code review required |
| REQ-002, NFR-005 | Config + middleware | Prevent secret exposure | `npx vitest run --passWithNoTests`; `npx eslint .` | Assert safe errors; inspect logs/response paths for secret propagation | Security review; no sync unless contract changes |
| REQ-003, NFR-002 | Middleware mount in app factory | Protect current and unknown `/api` paths | `npx vitest run --passWithNoTests` | Route-level tests prove unauthorized requests stop before handler; inventory routes require valid key | Trace all routes; post-code review required |
| REQ-004, NFR-003 | Exact byte comparator | Constant-time equal-length compare; reject unequal length | `npx vitest run --passWithNoTests`; `npx tsc --noEmit` | Comparator tests for equal/unequal byte lengths and exact semantics | Security review; no sync unless shared shape changes |
| REQ-005, NFR-004 | 401 response branch | Four-field safe ENG-02 response | `npx vitest run --passWithNoTests` | Assert status, exact key set, request ID, timestamp, no secret/stack | Trace response contract; `/sdd-sync` decision recorded; post-code review required |
| REQ-006, NFR-006 | Middleware boundary and composition | Preserve non-API and authenticated inventory behavior | `npx vitest run --passWithNoTests` | Regression tests for outside-prefix route and representative valid-key inventory request | Trace compatibility; post-code review required |
| AC-13 | `.env.example` | Document blank variable only | `npx eslint .` plus manual secret-safe review | Confirm placeholder contains no value and `.env` is ignored | Include in security review; no shared sync |

All commands above are exact Architecture Profile commands; no new test filter, build, secret scan, or runtime command is introduced. Test command's `--passWithNoTests` behavior means the delivery must also inspect that Vitest actually discovers the new tests; exit code 0 alone is insufficient.

## 9. Dependencies and Implementation Order

1. Human approves this Plan and separately issues the task execution grant/checkpoint through the repository's `/add-execute` route; Plan approval alone grants no execution authority.
2. Add startup configuration validation at the existing app factory boundary.
3. Implement the API-key middleware and safe 401 contract, with application-generated request ID and UTC timestamp per this Plan recommendation.
4. Mount the middleware before the `/api` router and verify that unknown API paths are gated.
5. Add `.env.example` with a blank variable placeholder; verify `.env` remains ignored and no secret is introduced.
6. Add focused tests for config validation, middleware comparison/error behavior, route coverage, and compatibility.
7. Run exact approved typecheck, lint, and test commands; confirm test discovery and results.
8. Complete requirement trace, sync-back decision, and persisted post-code security review before marking delivery complete.

Dependencies: only the existing approved Express/Node runtime, TypeScript, and Vitest. No external service, database, or package addition.

## 10. Risks & Mitigations

- **Auth mount order bypass:** A later route could be mounted outside the guard. Mitigation: centralize guard at `/api` prefix before route mount and test current and unknown `/api` paths.
- **Timing-safe comparison throws or has byte/string mismatch:** Unequal byte lengths can throw; implicit normalization can change semantics. Mitigation: encode both exact strings as UTF-8 buffers, check equal byte lengths, then call `timingSafeEqual`; otherwise return indistinguishable 401.
- **Configuration fail-open or app constructed before validation:** A missing/empty secret could expose the router. Mitigation: validate synchronously before returning the app; test that `createApp()` throws and no request app is available.
- **Secret leaks through errors/logging:** Parser or startup errors may accidentally include raw values. Mitigation: use generic error messages and do not log headers/config values; add response/log inspection tests where feasible.
- **Request-ID spoofing or omission:** Echoing arbitrary caller IDs may allow forged correlation and field omission may violate ENG-02. Mitigation: generate a server-side UUID for each unauthorized response; do not rely on inbound request ID in this feature.
- **Runtime env template mistaken for a real secret:** A committed sample could be copied verbatim or populated accidentally. Mitigation: keep `.env.example` blank (`API_KEY=`), document out-of-band provision, and ensure `.env` is ignored.

## 11. Questions for Human reviewer

### Q1: Server-generated request identifier and timestamp
- **Điều chưa rõ:** Spec requires `request_id` and `timestamp` but does not define representation or whether a request ID may be client-provided. No request-ID context/middleware currently exists in `src/`.
- **Human decision:** Approved — Bin confirmed UUID generated by the server for each unauthorized response, ignore any client-supplied request ID, and use UTC ISO-8601 timestamp on 2026-11-26.
- **Assumption hiện tại:** Generate a fresh server-side UUID using the approved Node.js runtime for each unauthorized response; generate an ISO-8601 UTC timestamp at response time; do not trust or echo a client-supplied identifier.
- **Ảnh hưởng nếu assumption sai:** Changes the 401 public contract, correlation behavior, tests, and possibly future logging integration.
- **Câu hỏi cụ thể:** Resolved by Human approval; use server-generated UUID and UTC ISO-8601 timestamp, without accepting a client-supplied request ID.

## 12. Definition of Done

- [ ] Plan preserves FORMAL depth/high risk and the locked Spec scope.
- [ ] All REQs/NFRs map to concrete components, flows, tasks, and evidence.
- [ ] Middleware precedes `/api` router and also gates unknown `/api` paths.
- [ ] Startup fails before serving when `API_KEY` is missing or empty.
- [ ] Constant-time exact comparison handles unequal byte lengths safely.
- [ ] 401 response has exactly the ENG-02 fields with safe values.
- [ ] `.env.example` documents only a blank `API_KEY` variable; no real secret is added.
- [ ] Material state categories/checkpoints, compatibility, trace/sync, and post-code review are explicit.
- [ ] Exact verification commands match approved Architecture Profile; no new command/dependency is invented.
- [ ] At least three technical risks and mitigations are recorded.
- [x] Human question about request-ID/timestamp implementation is surfaced and dispositioned with Human approval.
- [ ] Human Final Review remains `PENDING`; this Plan grants no execution authority.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Plan decomposes locked Spec into interface middleware, app composition, runtime documentation, and tests; no Spec requirement or frozen inventory contract changed.
- **Feature Lock boundary affected:** None; implementation design remains within `.sdd/features/api-key-auth/SPEC.md` v0.1.0.
- **Material state-change classification:** permission/security + runtime configuration + shared/public contract.
- **Downstream artifacts invalidated:** None; Tasks do not exist.
- **Required trace, test, and sync actions:** Tasks must cover REQ-001–REQ-006/NFR-001–NFR-006 and AC-13. Delivery requires tests, exact approved commands, trace, a documented `/sdd-sync` decision, and post-code security review. No DB backup/migration applies because no DB changes are planned.
- **Review follow-up:** Human review the request-ID/timestamp recommendation, architecture, risk, file boundaries, and checkpoints. After persisted Plan `APPROVED`, `/sdd-tasks --feature=api-key-auth` is eligible.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/api-key-auth/PLAN.md` v0.1.0 — implementation architecture for locked API key authentication.
- **Recommendation:** Approve the app-factory fail-fast check, Express middleware before `/api`, exact UTF-8 byte comparison with length guard and `crypto.timingSafeEqual`, server-generated request ID/UTC timestamp, blank `.env.example`, and listed test/file boundaries. Confirm Q1 before task decomposition/execution.
- **Evidence:** Spec v0.1.0 `APPROVED & LOCKED`; Context `APPROVED`; approved Express/Node/TypeScript/Vitest bindings and exact commands in Architecture Profile; current `src/shared/app.ts`, `src/shared/medicine-inventory-composition.ts`, `src/interface/http/error-mapper.ts`, and current API route files; search found no request-ID mechanism in `src/`.
- **Risks and assumptions:** UUID and ISO-8601 UTC are recommended implementation representations from the already approved Node.js runtime, but Q1 remains open for Human confirmation. `API_KEY` values are not included in this artifact. Test command may exit successfully with no tests, so test discovery must be explicitly verified.
- **Alternatives considered:** No client-trusted request ID; no third-party request-ID package; no auth in each controller; no new dependency or persistence; no healthcheck exception; no fail-open behavior.
- **Required human decision:** Approve/revise/reject this Plan and answer Q1. Persist via `/sdd-review --feature=api-key-auth --artifact=plan --status=<APPROVED|REVISE|REJECTED> --decision="..." --reviewer="..." --follow-up="..."`. Plan approval permits task decomposition only; execution still requires its own approved task/grant/checkpoint.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt PLAN.md v0.1.0 cho api-key-auth. Chốt Q1: request_id dùng UUID do server tự sinh (bỏ qua request ID từ client) và timestamp dùng định dạng UTC ISO-8601.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-26T18:32:10+07:00
- **Follow-up:** /sdd-tasks --feature=api-key-auth
