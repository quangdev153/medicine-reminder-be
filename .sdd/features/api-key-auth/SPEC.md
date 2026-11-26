# Specification — api-key-auth

- Version: 0.1.0
- Status: APPROVED & LOCKED
- Feature: `api-key-auth`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Dependency: `medicine-inventory` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` (Version 1.0.0, Status `APPROVED`)
- Required bindings: TypeScript, Node.js, Express, Vitest — `APPROVED`; no new package required or proposed
- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human project owner review of fail-closed configuration, route coverage, key comparison, unauthorized error contract, and secret handling before Plan/execution; post-code security review before delivery.

## 1. Context & Goal

Protect every currently mounted `medicine-inventory` HTTP endpoint under `/api` with a single static API key. This closes the existing no-login access boundary before Internet exposure. A correctly authenticated caller retains existing inventory behavior; unauthorized callers are rejected before any inventory controller or usecase runs.

The Context is approved. Clarification-First outcomes are recorded: header comparison is exact (no trimming or normalization); 401 responses conform to Constitution ENG-02 with `error_code`, `message`, `request_id`, and `timestamp`; a request identifier is required for each such response and its generation/format is a Plan-level design concern. Missing or empty `API_KEY` is a startup-fatal configuration error by Human decision.

## 2. Actors & Roles

- **API client:** Sends the configured static secret in the `x-api-key` request header; may access existing `/api` routes only when authenticated.
- **Application operator:** Supplies non-empty `API_KEY` through runtime environment configuration. The operator must not put the actual secret in source control.
- **Application:** Validates required configuration at startup, authenticates requests before API route handling, and returns safe unauthorized errors.
- **Inventory controllers/usecases:** Continue handling authenticated requests according to the locked `medicine-inventory` Spec; they do not implement API-key policy.

This feature authenticates possession of one shared key. It does not establish individual identity or provide per-user authorization.

## 3. Functional Requirements

### Configuration and startup

**REQ-001 — Require API key configuration**
- The system SHALL read its configured API key from the runtime environment variable `API_KEY`.
- WHEN the application is initialized, the system SHALL reject missing or empty `API_KEY` configuration and SHALL NOT start serving requests.
- The system SHALL NOT contain a default, fallback, or hardcoded API-key value.
- IF `API_KEY` is missing or empty, THEN startup SHALL fail without exposing the expected key value in the failure message.

**REQ-002 — Keep the configured key secret**
- The system SHALL NOT include the configured API key in source-controlled configuration, logs, HTTP responses, or diagnostic output.
- IF a request or runtime error is reported, THEN the system SHALL NOT include the configured key or `x-api-key` value in its response or logs.

### API authentication

**REQ-003 — Authenticate every inventory API route**
- WHEN a request targets any route mounted under `/api`, the system SHALL authenticate it before invoking a route handler, controller, or usecase.
- WHEN `x-api-key` exactly matches the configured `API_KEY`, the system SHALL continue processing the request using existing route behavior.
- IF `x-api-key` is absent, empty, or does not exactly match the configured key, THEN the system SHALL stop processing the request and return HTTP `401 Unauthorized`.
- IF a request targets an unknown path under `/api`, THEN the request SHALL still pass through the authentication boundary before any `/api` response is produced.

**REQ-004 — Compare key values safely**
- WHEN both configured and supplied key values are present, the system SHALL compare them using Node.js `crypto.timingSafeEqual`.
- The system SHALL use exact value comparison and SHALL NOT trim, case-fold, or otherwise normalize either value.
- IF supplied and configured values have different byte lengths or cannot be compared safely, THEN the system SHALL reject the request as unauthorized without invoking `timingSafeEqual` on incompatible-length buffers or exposing comparison details.

### Unauthorized response

**REQ-005 — Return a safe unauthorized contract**
- IF API authentication fails, THEN the system SHALL return status `401` and a JSON object containing exactly the required safe fields `error_code`, `message`, `request_id`, and `timestamp`.
- The `error_code` SHALL identify an authentication failure and `message` SHALL be generic; neither field SHALL reveal whether a configured key exists or disclose any key material.
- The `request_id` SHALL identify the individual failed request and SHALL be present for every 401 response.
- The `timestamp` SHALL represent the response/request time using the representation fixed by the approved implementation plan.
- The 401 response SHALL NOT contain a stack trace, configured or supplied key, provider detail, or comparison detail.

### Route boundary and compatibility

**REQ-006 — Preserve route boundary and authenticated behavior**
- WHILE processing requests outside `/api`, the system SHALL NOT impose this API-key requirement unless a later approved feature explicitly changes that boundary.
- WHEN an authenticated request reaches an existing inventory route, the system SHALL preserve that route's current request validation, business behavior, and success/error semantics.
- The system SHALL NOT exempt a health route in this feature; no health route currently exists.

## 4. Non-functional Requirements

- **NFR-001 — Fail-closed startup:** With missing or empty `API_KEY`, application initialization SHALL fail on every startup attempt; no request-serving application instance SHALL be returned. This is a functional security invariant and has no timing threshold.
- **NFR-002 — Route coverage:** 100% of currently mounted `/api` routes, including unknown `/api` paths, SHALL be behind the authentication boundary.
- **NFR-003 — Comparison safety:** For present header and configured values of equal byte length, authentication comparison SHALL use `crypto.timingSafeEqual`; unequal lengths SHALL be rejected without leaking length or value through response/log.
- **NFR-004 — Error contract:** Every authentication rejection SHALL use HTTP 401 and exactly the ENG-02 fields `error_code`, `message`, `request_id`, and `timestamp`; no key or stack trace may be present.
- **NFR-005 — Secret handling:** No secret value SHALL be committed, logged, or returned to a caller. Runtime configuration documentation may name `API_KEY` but SHALL NOT provide a real value.
- **NFR-006 — Compatibility:** For valid-key requests, existing inventory route behavior SHALL remain unchanged. No new authentication package, database schema, or persistence state is introduced.

## 5. Data Model

No persistent data model or database mutation is introduced.

### Runtime configuration

- `API_KEY`: required non-empty runtime secret; its value is not part of this Spec or any committed file.

### Request/response contract

- Authentication input: one `x-api-key` header value; exact comparison without normalization.
- Authentication result: authenticated or unauthorized. No caller identity, roles, scopes, or user records are created.
- Unauthorized response fields: `error_code`, `message`, `request_id`, and `timestamp`; exact literal error code/message and timestamp serialization are implementation contract details to be fixed in Plan while preserving all requirements here.

## 6. Error Handling

| Condition | Required behavior |
| :--- | :--- |
| `API_KEY` missing or empty during application initialization | Fail startup; do not serve requests; diagnostic must not reveal any secret value |
| `x-api-key` missing or empty on `/api` | `401 Unauthorized` with safe ENG-02 JSON fields |
| `x-api-key` differs from configured key | `401 Unauthorized` with same safe response contract as missing key |
| Header/configured byte lengths differ | Reject as unauthorized without unsafe timing-safe comparison; no details leaked |
| Header cannot be represented as one usable value | Reject as unauthorized; no parsing/comparison details leaked |
| Valid key on an existing API route | Continue existing route behavior unchanged |
| Any non-authentication unexpected error | Preserve the application's existing safe error handling; never expose stack traces or secrets |

All 401 responses SHALL be JSON and SHALL conform to Constitution ENG-02. Exact `request_id` generation and timestamp serialization must be specified in the approved Plan; Plan may choose implementation details but cannot omit either field.

## 7. Acceptance Criteria

1. Starting/initializing the application with a non-empty configured `API_KEY` succeeds.
2. Starting/initializing with missing `API_KEY` fails and does not return a request-serving app; the error does not disclose a key.
3. Starting/initializing with empty `API_KEY` fails with the same safe behavior.
4. Each currently mounted `/api` route rejects a request with no `x-api-key` using HTTP 401 and the required JSON fields.
5. Each currently mounted `/api` route rejects an incorrect key using the same safe 401 response shape as a missing key.
6. A correctly keyed request reaches the existing route and preserves its prior behavior.
7. A key differing only by leading/trailing whitespace is rejected; values are not trimmed or normalized.
8. A supplied value with a different byte length is rejected safely and does not trigger an incompatible-length `timingSafeEqual` call.
9. Equal-length present values are compared using `crypto.timingSafeEqual`.
10. An unknown path under `/api` is not allowed to bypass authentication and receive an unauthenticated route response.
11. A 401 contains exactly `error_code`, `message`, `request_id`, and `timestamp`; fields are non-empty/valid according to the Plan-defined representation and contain no secret or stack trace.
12. A route outside `/api` is not newly subject to API-key authentication.
13. Runtime setup documentation includes the `API_KEY` variable name in `.env.example` without a real value; `.env` remains uncommitted.
14. No database schema, inventory business rule, alarm-occurrence contract, or dependency is changed.

## 8. Out of Scope

- User accounts, passwords, sessions, JWT/OAuth, multiple API keys, caller identity, roles, scopes, and per-user authorization.
- Key issuance, rotation, expiration, revocation, or storage service.
- Rate limiting, abuse throttling, audit history, and monitoring/alerting policy.
- Healthcheck route or exemption; no such route exists in the current application.
- Inventory business behavior, persistence schema, alarm integration, or data migration.
- Changing error contracts for non-authentication errors except where a later approved scope explicitly requires it.
- Deployment platform, secret provisioning workflow, or committed secret values.

## Adversarial Quality Pass

### Pre-mortem

- **Finding — API key configuration silently absent:** A deployment starts without a key and would otherwise expose all routes. **Impact:** unauthenticated read/write access to shared medicine inventory. **Disposition:** `clarified rule` — REQ-001/NFR-001 require fail-fast for missing or empty configuration, as explicitly approved by Human.
- **Finding — One route is mounted outside the guard or unknown paths bypass it:** **Impact:** partial access-control bypass or route discovery without authentication. **Disposition:** `clarified rule` — REQ-003/NFR-002 require guard before `/api` mount and authentication before any `/api` response.
- **Finding — Timing-safe API throws on different-length buffers:** **Impact:** request causes server error or comparison behavior leaks information. **Disposition:** `clarified rule` — REQ-004 requires byte-length guard and generic unauthorized response; exact equal-length comparison uses `crypto.timingSafeEqual`.
- **Finding — Secret appears in unauthorized response or diagnostics:** **Impact:** compromise of the sole shared credential. **Disposition:** `clarified rule` — REQ-002/REQ-005 prohibit logging or returning configured/supplied key and stack traces.
- **Finding — 401 omits request correlation field:** **Impact:** violates the safe HTTP error contract and weakens supportability. **Disposition:** `approved assumption` — Human accepted ENG-02's four-field shape and adding request-ID behavior; exact generation/format is deferred to Plan, but field presence is mandatory.

### Domain walkthrough

- **Normal flow:** Runtime has a non-empty key → caller sends exact matching `x-api-key` → guard passes → existing inventory route executes unchanged.
- **Error flow:** Missing/empty/wrong/malformed header → generic JSON 401; missing/empty runtime secret → initialization fails before serving.
- **Boundary/state transition:** Guard is applied at the shared `/api` mount; all current and future paths mounted under that prefix inherit it. Non-`/api` paths are unchanged.
- **Actor/authorization:** A single shared credential proves possession only; it does not identify a person or authorize roles.
- **Duplicate/concurrency:** There is no mutable authentication state, per-key counter, or persistence; concurrent checks compare the same immutable configured key and introduce no inventory mutation.
- **Data lifecycle:** No persistent record is created; key provisioning/rotation/revocation lifecycle remains out of scope.

## Feature Lock

- **Locked scope:** Required non-empty runtime `API_KEY`; fail-fast initialization on missing/empty configuration; exact `x-api-key` matching using `crypto.timingSafeEqual` for equal-length values; safe rejection of absent/invalid key with HTTP 401 and ENG-02 fields; all `/api` routes guarded before handling; preserve authenticated inventory behavior; document the variable name without a real secret.
- **Deferred work:** Accounts, sessions, multiple keys, key lifecycle/rotation, roles/scopes, rate limiting, healthcheck exemption, audit, deployment-specific provisioning, and non-authentication error contract changes.
- **Change path:** `/sdd-update --feature=api-key-auth --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Lock boundary:** Feature/sprint only; this does not lock unrelated project work.

## Changelog

- **0.1.0:** Initial FORMAL Spec for shared API-key protection of the `medicine-inventory` API.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Converts the approved Context into testable requirements. Clarification answers resolve exact header matching, ENG-02 401 fields, request-ID presence, and Human-selected fail-fast configuration.
- **Feature Lock boundary affected:** Initial draft; no previously locked Spec exists.
- **Material state-change classification:** permission/security + runtime configuration + shared/public API contract.
- **Downstream artifacts invalidated:** None; Plan/Tasks do not exist.
- **Required trace, test, and sync actions:** Future Plan/Tasks must trace REQ-001–REQ-006 and NFR-001–NFR-006, test all route/configuration/error cases, create `.env.example` without a secret, and assess `/sdd-sync` if a shared contract record is introduced. No database change.
- **Review follow-up:** Human reviews this Spec. Do not create Plan until it is persisted `APPROVED & LOCKED`.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — FORMAL requirements and authentication/error contract draft.
- **Recommendation:** Review and approve/revise fail-fast startup behavior, all-route `/api` enforcement, exact header comparison, `timingSafeEqual` behavior, ENG-02 401 fields including request-ID presence, secret handling, and explicit exclusions. Keep status `DRAFT` until Human review; only after `APPROVED & LOCKED` may `/sdd-plan` proceed.
- **Evidence:** Approved Context and Human Final Review dated 2026-11-26; explicit clarification answers in this session; Architecture Profile v1.0.0; `CONSTITUTION.md` SEC-01/SEC-02/ENG-02; existing `src/shared/app.ts`, `src/interface/http/error-mapper.ts`, and currently mounted `medicine-inventory` routes.
- **Risks and assumptions:** Request-ID generation/format and timestamp serialization remain implementation details for Plan, but response fields are mandatory. Failure-message behavior for startup configuration must remain generic. Node/Express handling of duplicate or malformed header values must be verified in implementation tests. No exact key encoding beyond the runtime string and exact header value is specified.
- **Alternatives considered:** No per-controller auth duplication; no fail-open/request-time fallback because Human selected fail-fast; no 401 contract deviation from ENG-02; no health exemption absent an existing route; no new package, data store, identity system, or rotation mechanism.
- **Required human decision:** Human project owner reviews and persists `APPROVED`, `REVISE`, or `REJECTED` using `/sdd-review --feature=api-key-auth --artifact=spec --status=<...> ...`. For `APPROVED`, `/sdd-review` may set `APPROVED & LOCKED` only after validating Spec DoD. Then `/sdd-plan --feature=api-key-auth` is eligible.

## Human Final Review

- **Status:** APPROVED & LOCKED
- **Decision:** Phê duyệt và khóa SPEC.md v0.1.0 cho api-key-auth: xác nhận fail-fast khi thiếu/rỗng API_KEY, bảo vệ toàn bộ route dưới /api, exact match header x-api-key bằng crypto.timingSafeEqual, và trả HTTP 401 JSON chuẩn theo ENG-02 (format request_id và timestamp giao cho Plan chốt).
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-26T18:14:33+07:00
- **Follow-up:** /sdd-plan --feature=api-key-auth
