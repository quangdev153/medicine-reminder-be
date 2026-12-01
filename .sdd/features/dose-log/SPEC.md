# Specification — dose-log

- Version: 0.1.0
- Status: APPROVED & LOCKED
- Feature: `dose-log`
- Context: `.sdd/features/dose-log/CONTEXT.md` — `APPROVED` by Human reviewer Bin, 2026-11-27.
- Dependencies: `medicine-inventory` and `api-key-auth` — READY per `.sdd/README.md`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED` by Human Final Review; `cloudinary`, `multer`, and `@types/multer` are installed in `package.json`/`package-lock.json` and the three exact verification commands passed on 2026-11-27. Dependency installation is complete and is not a first task in `TASKS.md`.
- Required bindings: TypeScript, Express, Mongoose, Zod, Vitest, Cloudinary Node.js SDK (`cloudinary`) `^2.11.0`, Multer (`multer`) `^2.5.0`, and `@types/multer` `^2.3.0` — approved and recorded in `package.json`/`package-lock.json`.
- Exact verification: `npx tsc --noEmit` — PASS; `npx eslint .` — PASS; `npx vitest run --passWithNoTests` — PASS (4 files, 24 tests).

- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human review of stock/idempotency consistency, image validation/privacy/retention, Cloudinary compensation, protected API boundary, and error contract before execution; persisted post-code security review before delivery.

## 1. Context & Goal

Record each confirmed medicine intake with its occurrence, time, and required evidence image; preserve idempotent inventory deduction through the existing frozen `alarm-occurrence-confirmation-v1` contract; and expose per-medicine daily descriptive totals. The summary reports observed intake counts and pills taken, not adherence against a schedule. This feature does not add alarm scheduling or a daily dose target.

## 2. Actors & Roles

- **Internal API caller:** Creates dose logs and reads dose-log history/daily summaries. Requests are under `/api` and pass the existing `x-api-key` authentication boundary.
- **Medicine inventory:** Supplies medicine existence and fixed `pillsPerDose`, and owns idempotent stock deduction by `medicineId` + `alarmOccurrenceId` under the frozen contract.
- **Cloudinary:** Stores the required image in folder `medicine-reminder/dose-logs`; returns HTTPS `secure_url` and `public_id` for persistence/compensation.
- **System:** Stores immutable dose logs, enforces duplicate behavior, groups daily summaries in `Asia/Ho_Chi_Minh`, and emits safe ENG-02 errors.

This feature does not establish individual caller identity or add authorization beyond the existing API-key gate.

## 3. Functional Requirements

### Protected API and shared behavior

**REQ-001 — Preserve protected API boundary**
- WHEN a request targets a dose-log endpoint under `/api`, the system SHALL require the existing API-key authentication boundary before dose-log handling.
- IF authentication fails, THEN the existing `api-key-auth` behavior SHALL return HTTP 401 with exactly the ENG-02 fields `error_code`, `message`, `request_id`, and `timestamp`, without exposing credentials or provider details.

### Create dose log

**REQ-002 — Create an immutable dose log with required image**
- WHEN an authenticated caller submits a valid dose-log request containing `medicineId`, `takenAt`, `alarmOccurrenceId`, and exactly one image, the system SHALL create an immutable dose-log record containing the medicine reference, occurrence identifier, taken time, fixed pill amount used for the intake, and HTTPS Cloudinary `secure_url` as `photoUrl`.
- The request SHALL NOT choose or override the inventory deduction amount; the amount SHALL be the medicine's existing fixed `pillsPerDose`.
- The image SHALL be uploaded to Cloudinary folder `medicine-reminder/dose-logs` and retained permanently with the immutable log; no TTL deletion SHALL apply.
- The service credentials SHALL be read from runtime configuration named `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`; no secret SHALL be stored in source-controlled configuration.

**REQ-003 — Validate image input**
- WHEN creating a new dose log, the caller SHALL provide exactly one image whose detected/declared supported format is JPEG, PNG, or WebP and whose size is at most 5 MB.
- IF the image is missing, multiple, unsupported, malformed, or exceeds 5 MB, THEN the system SHALL reject the request with a safe ENG-02 error and SHALL NOT upload an image, persist a dose log, or deduct inventory.
- The system SHALL NOT rely solely on the filename extension to establish supported image type.

**REQ-004 — Resolve medicine and fixed dose**
- WHEN processing a new dose log, the system SHALL resolve the corresponding medicine and its fixed `pillsPerDose` through the medicine-inventory boundary.
- IF `medicineId` does not exist, THEN the system SHALL return HTTP 404 Not Found and SHALL NOT upload an image, persist a dose log, or deduct inventory.
- The system SHALL use the resolved fixed pill amount both for inventory deduction and the dose-log amount; a client-supplied amount SHALL NOT override it.

**REQ-005 — Idempotency by alarm occurrence**
- WHEN a request uses an `alarmOccurrenceId` already stored for the same `medicineId`, the system SHALL return HTTP 200 with the original persisted dose log and SHALL NOT upload the request image again or deduct inventory again.
- IF an `alarmOccurrenceId` is already associated with a different `medicineId`, THEN the system SHALL return HTTP 409 Conflict and SHALL NOT upload a new image, persist another dose log, or deduct inventory.
- The duplicate rule SHALL be evaluated before a new image upload.
- For a same-medicine duplicate with changed `takenAt` or image, the system SHALL return the original log unchanged and ignore the new values; this is the approved clarification assumption.

**REQ-006 — Coordinate Cloudinary upload and persistence/deduction failures**
- WHEN a new request passes validation and medicine resolution, the system SHALL upload the image before dose-log persistence and inventory deduction.
- IF MongoDB persistence or inventory deduction reports failure after upload, THEN the system SHALL make a best-effort Cloudinary deletion request for the newly uploaded object using its `public_id` and SHALL return a safe ENG-02 error.
- The system SHALL NOT claim that Cloudinary and MongoDB/inventory operations participate in one atomic distributed transaction.
- Best-effort image deletion SHALL NOT be represented as rollback of a stock deduction that has already committed.

### History and daily summary

**REQ-007 — Read dose-log history**
- WHEN an authenticated caller requests dose-log history, the system SHALL return persisted dose logs with their medicine reference, occurrence identifier, taken time, fixed pills taken, and `photoUrl`.
- Dose logs SHALL be immutable in MVP; no update or delete behavior SHALL be exposed by this feature.

**REQ-008 — Return descriptive daily summary**
- WHEN an authenticated caller requests the daily summary for a date, the system SHALL return per-medicine `takenCount` (number of valid dose logs for that medicine/date) and `totalPillsTaken` (sum of fixed `pillsPerDose` recorded by those logs).
- The default date SHALL be the current calendar date in `Asia/Ho_Chi_Minh`.
- WHERE the caller supplies `date=YYYY-MM-DD`, the system SHALL summarize that calendar date using the same timezone.
- Daily summary SHALL be descriptive only; it SHALL NOT divide by an expected number of doses or claim a completion/adherence ratio.
- IF `date` is malformed or represents an invalid calendar date, THEN the system SHALL return a safe ENG-02 validation error and SHALL NOT silently substitute another date.

### Error contract and secret safety

**REQ-009 — Return safe errors**
- IF request validation, medicine resolution, inventory deduction, persistence, or image-provider processing fails, THEN the system SHALL return a sanitized HTTP error using exactly `{ error_code, message, request_id, timestamp }`.
- The response SHALL NOT expose stack traces, Cloudinary credentials, provider details, uploaded `public_id`, or raw multipart contents.
- Unknown medicine maps to HTTP 404; cross-medicine occurrence conflict maps to HTTP 409; authentication behavior remains HTTP 401 per the existing feature.

## 4. Non-functional Requirements

- **NFR-001 — Idempotent stock effect:** For each `alarmOccurrenceId`, at most one stock deduction SHALL be applied; same-medicine duplicate requests return the first persisted log without another upload/deduction.
- **NFR-002 — Fixed-dose consistency:** Every new log's `totalPillsTaken` contribution and inventory deduction SHALL use the resolved medicine `pillsPerDose`; client amount fields cannot override it.
- **NFR-003 — Image bound:** A new dose log SHALL accept exactly one JPEG/PNG/WebP image of no more than 5 MB; invalid images SHALL cause no upload, log write, or deduction.
- **NFR-004 — Daily date semantics:** Date grouping SHALL use `Asia/Ho_Chi_Minh`; explicit date input SHALL match strict `YYYY-MM-DD` and invalid dates SHALL be rejected. No performance or latency threshold is introduced by this Spec.
- **NFR-005 — Permanent image retention:** Successfully persisted dose-log images SHALL have no automatic TTL deletion; deletion is limited to best-effort compensation after post-upload persistence/deduction failure.
- **NFR-006 — Safe error and secret handling:** API responses and logs SHALL not disclose API key, Cloudinary secrets, provider details, or stack traces.
- **NFR-007 — External side-effect honesty:** The implementation SHALL document that Cloudinary cleanup is best-effort and cannot roll back an already committed inventory deduction; no distributed transaction guarantee is claimed.

## 5. Data Model

Technology-neutral conceptual records; implementation-specific schema and adapters are deferred to Plan after profile readiness.

### DoseLog

- `dose-log-id`: stable identifier for the persisted log.
- `medicine-id`: medicine reference.
- `alarm-occurrence-id`: unique occurrence identifier used for idempotency.
- `taken-at`: caller-supplied intake instant represented as an ISO-8601 timestamp; this is the approved clarification assumption.
- `pills-taken`: fixed `pillsPerDose` resolved from medicine-inventory, not a caller override.
- `photo-url`: HTTPS Cloudinary `secure_url`.
- `cloudinary-public-id`: transient/operational identifier retained only as needed for best-effort compensation; whether it is persisted after success is an implementation decision for Plan and SHALL not be exposed by API responses.
- `created-at`: persistence timestamp if required by approved persistence design.

Uniqueness/consistency rule: `alarm-occurrence-id` identifies at most one dose log; if a duplicate maps to another medicine, return conflict. A same-medicine duplicate returns the first log unchanged.

### DailySummary (derived response)

- `medicine-id`
- `taken-count`: count of valid logs grouped into the requested local calendar date.
- `total-pills-taken`: sum of each log's fixed `pills-taken` amount.

This summary has no expected-dose denominator and is not a completion percentage.

## 6. Error Handling

| Condition | Required behavior |
| :--- | :--- |
| Missing/invalid API key | HTTP 401; existing auth feature's ENG-02 response |
| Missing/invalid required fields or invalid `takenAt` | Safe ENG-02 validation error; no upload, persistence, or deduction |
| Missing/multiple/unsupported/over-5-MB image | Safe ENG-02 validation error; no upload, persistence, or deduction |
| Unknown `medicineId` | HTTP 404 Not Found; no upload, persistence, or deduction |
| Existing occurrence for same medicine | HTTP 200 with original dose log; no upload or second deduction |
| Existing occurrence for another medicine | HTTP 409 Conflict; no new upload, log, or deduction |
| Invalid `date` query | Safe ENG-02 validation error; no silent date fallback |
| Cloudinary upload failure | Safe ENG-02 error; no log or inventory deduction |
| Persistence or inventory deduction failure after upload | Best-effort delete newly uploaded object by `public_id`; safe ENG-02 error; no claim of cross-service atomicity |
| Any unexpected provider/database error | Sanitized ENG-02 response; no provider detail, credential, raw file data, or stack trace |

HTTP status mapping for general validation and provider failures SHALL follow the approved ENG-02/application error mapping in Plan; this Spec fixes 401, 404, and 409 cases above.

## 7. Acceptance Criteria

1. Authenticated valid POST under `/api/dose-logs` persists an immutable log with medicine, occurrence, taken time, fixed pill amount, and HTTPS `photoUrl`.
2. A request cannot override `pillsPerDose`; the inventory deduction and stored pill amount use the medicine's resolved fixed dose.
3. Exactly one JPEG/PNG/WebP image no larger than 5 MB is accepted; missing, multiple, unsupported, malformed, or oversized images cause no upload, persistence, or inventory deduction.
4. The image is uploaded into `medicine-reminder/dose-logs`; its HTTPS `secure_url` is stored as `photoUrl` and is retained without TTL after successful log creation.
5. A same-medicine duplicate occurrence returns HTTP 200 with the first stored log, even if the later `takenAt` or image differs; the later image is not uploaded and stock is not deducted again.
6. A duplicate occurrence associated with another medicine returns HTTP 409 with no new upload, dose log, or deduction.
7. Unknown medicine returns HTTP 404 and causes no image upload, log persistence, or inventory deduction.
8. A failed persistence/deduction after image upload triggers best-effort deletion by `public_id` and a sanitized ENG-02 response; no distributed transaction or rollback of committed stock is claimed.
9. History returns persisted dose logs without mutation endpoints.
10. Daily summary returns `takenCount` and `totalPillsTaken` per medicine, using `Asia/Ho_Chi_Minh` calendar dates and strict optional `date=YYYY-MM-DD`; it does not report schedule completion.
11. Invalid date query is rejected safely rather than silently defaulted.
12. Error responses contain exactly the approved safe fields and never disclose API key, Cloudinary credentials, provider detail, raw file data, or stack traces.
13. Existing frozen `alarm-occurrence-confirmation-v1` semantics remain unchanged; no `dosesPerDay` field or alarm schedule is introduced.

## 8. Out of Scope

- Adding alarm scheduling, notification delivery, or an expected doses-per-day schedule.
- Adding `dosesPerDay`/`doses_per_day` to medicine-inventory or changing its frozen contract.
- Client override of fixed `pillsPerDose`.
- Dose-log editing/deletion, TTL cleanup, or user-configurable image retention.
- Image analysis, OCR, diagnosis, drug advice, or recognition.
- User accounts, per-user authorization, multi-tenant partitioning, or redesign of API-key authentication.
- Claiming an atomic transaction across Cloudinary and MongoDB/inventory.
- Deployment or production secret provisioning.

## Adversarial Quality Pass

### Pre-mortem

- **Failure:** Duplicate requests upload multiple images or deduct inventory repeatedly. **Impact:** orphaned private data and incorrect stock. **Disposition:** `clarified rule` — duplicate lookup precedes upload; same medicine returns first log, different medicine conflicts.
- **Failure:** Multipart metadata is trusted without validating actual supported image format/size. **Impact:** unexpected content is stored or resource use exceeds the approved bound. **Disposition:** `clarified rule` — exactly one JPEG/PNG/WebP up to 5 MB; do not rely only on filename extension. Exact file-content detection mechanism is a Plan decision constrained by approved packages.
- **Failure:** Inventory deduction commits but later reports failure, triggering image deletion while stock has changed. **Impact:** log/photo and inventory diverge. **Disposition:** `deferred implementation consistency risk` — Plan must inspect inventory usecase result/transaction boundary and define safe ordering/error evidence; no cross-service atomicity is promised.
- **Failure:** A schedule completion ratio is invented from fixed dose or alarm occurrences. **Impact:** misleading adherence data. **Disposition:** `clarified rule` — return descriptive `takenCount`/`totalPillsTaken` only; no schedule denominator.
- **Failure:** Cloudinary credentials/provider error or raw image data reaches a client/log. **Impact:** credential compromise or sensitive-image disclosure. **Disposition:** `clarified rule` — runtime-only credentials and sanitized ENG-02 errors; operational logging and access boundaries must be verified in Plan/review.
- **Failure:** Permanent image retention conflicts with a later deletion request or operational policy. **Impact:** sensitive health image remains accessible longer than intended. **Disposition:** `approved decision` — Human explicitly selected permanent retention with immutable logs and no TTL; changing this requires a new review/scope update.

### Domain walkthrough

- **Normal flow:** Validate request and image → resolve medicine and fixed dose → detect occurrence duplicate → upload to Cloudinary → perform idempotent inventory deduction and persist immutable dose log → return log. Plan must settle the exact persistence/deduction ordering while preserving the approved duplicate and cleanup semantics.
- **Error flow:** Invalid input/image is rejected before side effects; missing medicine is 404 before upload; cross-medicine duplicate is 409 before upload; provider or later-operation failure returns sanitized ENG-02, with best-effort image cleanup when an upload has occurred.
- **Boundary/state transition:** API remains under existing authenticated `/api`; dose logs are create/read only; inventory uses its fixed-dose occurrence contract; no schedule state is added.
- **Actor/authorization:** Existing API-key proves shared-key possession only; no user identity or ownership partition is introduced.
- **Duplicate/concurrency:** Occurrence uniqueness and inventory at-most-once deduction are mandatory; same-medicine duplicate returns original log; concurrent duplicate handling must avoid duplicate upload and duplicate log. Exact persistence strategy is Plan-level.
- **Data lifecycle:** Successful logs and images are immutable/permanent with no TTL. Only best-effort cleanup of the newly uploaded image is permitted after a failed create flow.

## Feature Lock

- **Locked scope:** Protected POST/GET dose-log behavior; required bounded image; Cloudinary folder and HTTPS URL; fixed inventory dose; idempotent occurrence behavior; immutable permanent logs; descriptive daily summary (`takenCount`, `totalPillsTaken`) in `Asia/Ho_Chi_Minh`; safe ENG-02 errors; no schedule denominator.
- **Deferred work:** Alarm scheduling/target doses, schedule completion ratios, mutable/deletable logs, TTL, multi-user identity, image analysis, deployment, and atomic transaction claims across services.
- **Change path:** `/sdd-update --feature=dose-log --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Lock boundary:** Feature/sprint only; this does not lock unrelated project work.

## Changelog

- **0.1.0:** Initial FORMAL Spec for immutable dose logs with Cloudinary evidence, fixed-dose inventory idempotency, and descriptive daily summary.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Initial Spec derives from approved Context and persisted Human decisions; it preserves frozen inventory semantics and deliberately excludes `dosesPerDay`/schedule completion.
- **Feature Lock boundary affected:** Initial lock proposal for dose-log only; no mutation of `alarm-occurrence-confirmation-v1`.
- **Material state-change classification:** permission/security + runtime configuration + shared/public API contract + business-data mutation + external side effect.
- **Downstream artifacts invalidated:** No Plan, Tasks, source, tests, or dose-log contract artifacts exist yet.
- **Required trace, test, and sync actions:** Plan/Tasks must trace REQ-001–REQ-009 and NFR-001–NFR-007, specify exact approved adapters/commands and material checkpoints, and test duplicate/concurrency and compensation boundaries. `/sdd-sync` is N/A unless Human authorizes a shared-contract change.
- **Review follow-up:** Human review this Spec; package versions/install and Cloudinary/multer command verification remain a separately governed dependency task because packages are not installed and the Architecture Profile header/review state needs reconciliation.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/SPEC.md` v0.1.0 — FORMAL requirements for immutable dose logs and descriptive daily summaries.
- **Recommendation:** Review the fixed-dose, duplicate, image, compensation, daily summary, date/timezone, 404/409, immutability, and ENG-02 requirements. Preserve the frozen inventory contract. Do not create Plan/Tasks until the Architecture Profile's overall status and Cloudinary/Multer bindings are reconciled and package versions/installation evidence are handled through an approved dependency task.
- **Evidence:** Approved Context review; `.sdd/shared_context.md` frozen `alarm-occurrence-confirmation-v1`; medicine-inventory Spec v0.1.2; API-key-auth READY status; `.sdd/architecture-profile.md` binding rows and Human review record; package manifest currently lacks `cloudinary` and `multer`.
- **Risks and assumptions:** Clarification assumption: `takenAt` is a client-provided ISO-8601 instant; date input is strict `YYYY-MM-DD`; same-medicine duplicate with differing time/image returns the first stored log unchanged. Cloudinary cleanup is best effort and cannot undo committed inventory. `totalPillsTaken` is not a schedule-completion metric. Permanent image retention is a Human-approved product decision.
- **Alternatives considered:** Do not add schedule data to the frozen inventory contract; report observed counts/totals only. Do not claim distributed transactionality; use bounded compensation and document residual failure modes in Plan.
- **Required human decision:** Persist `APPROVED`, `REVISE`, or `REJECTED` using `/sdd-review --feature=dose-log --artifact=spec --status=<...> --decision="..." --reviewer="Bin" --follow-up="..."`. Approval may lock the Spec only after DoD is satisfied; planning remains blocked until profile/package gates are reconciled.

## Human Final Review

- **Status:** APPROVED & LOCKED
- **Decision:** Phê duyệt và khóa SPEC.md v0.1.0 cho feature dose-log: chốt đầy đủ EARS requirements, hợp đồng API upload ảnh Cloudinary, trừ tồn kho idempotent theo alarmOccurrenceId, daily summary (takenCount, totalPillsTaken) và error contract ENG-02.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-27T20:25:20+07:00
- **Follow-up:** /sdd-plan --feature=dose-log

