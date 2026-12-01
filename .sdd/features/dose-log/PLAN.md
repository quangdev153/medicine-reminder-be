# Kế hoạch — dose-log

- Version: 0.1.0
- Status: APPROVED
- Feature: `dose-log`
- Specification: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Context: `.sdd/features/dose-log/CONTEXT.md` — `APPROVED`
- Dependencies: `medicine-inventory` — `READY`; `api-key-auth` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — header `APPROVED`; Cloudinary/Multer bindings `APPROVED`; packages installed and exact profile commands PASS on 2026-11-27
- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human review before execution for persistence/idempotency consistency, protected multipart boundary, permanent health-image retention, Cloudinary compensation and safe error mapping; post-code security review before delivery.

## 1. Architectural Approach

Use Clean Architecture with a narrow dose-log application service. Express/Multer handles the multipart boundary in `src/interface/http`; Zod validates non-file fields; a dose-log usecase coordinates the existing medicine inventory port, a dose-log repository port, and a Cloudinary media port. Mongoose persistence and the Cloudinary SDK live behind infrastructure adapters. The composition root mounts the dose-log routes under the existing `/api` boundary after the existing API-key guard.

Keep the frozen `alarm-occurrence-confirmation-v1` contract and the existing `confirm-medicine-taken` signature and result unchanged. Use T001 `MedicineDoseReader` only to check medicine existence before upload. Add a narrow internal inventory deduction usecase and port returning `{ status: 'applied', pillsDeducted: number } | { status: 'duplicate' }`. The existing confirmation usecase delegates to the same deduction logic and maps the result back to its existing outcome shape.

Validate the request and image, then pre-check `findByAlarmOccurrenceId`: return the original log for the same medicine or 409 for a different medicine. If no log exists, check that the medicine exists (404 if missing), upload to Cloudinary, then call internal inventory deduction. Persist the immutable log amount from `pillsDeducted`, not from the pre-upload lookup or request. On `duplicate`, re-read the log once and clean up the newly uploaded image best-effort. If no log exists, return 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`. On deduction or persistence failure, clean up the new image best-effort; on an occurrence unique-index race, re-read the winner and return it only for the same medicine, return 409 for another medicine, or return a safe error if no winner is found. Cleanup does not undo committed inventory deduction.

Daily summary is derived from immutable dose logs only: `takenCount` counts logs and `totalPillsTaken` sums their fixed pill amounts in the `Asia/Ho_Chi_Minh` calendar day. No expected-dose denominator or completion ratio is added.

## 2. Architecture Profile Reference and Evidence

- Runtime/language/package manager: Node.js v22.21.1 / TypeScript / npm — APPROVED.
- HTTP: Express — APPROVED.
- Persistence: MongoDB Atlas + Mongoose — APPROVED; no live DB connection or migration is implied by this Plan.
- Validation/test/lint: Zod / Vitest / ESLint — APPROVED.
- Media: Cloudinary Node.js SDK `cloudinary` — APPROVED; manifest range `^2.11.0`, lockfile resolves installed version.
- Multipart: Multer `multer` — APPROVED; manifest range `^2.5.0`, lockfile resolves installed version; `@types/multer` dev range `^2.3.0`.
- Exact approved verification commands: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`.
- Observed installation evidence: `package.json` and `package-lock.json` include `cloudinary`, `multer`, and `@types/multer`.
- Observed validation on 2026-11-27 after installation: all three exact commands exited 0; Vitest discovered 4 files and passed 24 tests. This is repository-level baseline verification, not yet dose-log feature behavior evidence.
- Build: N/A; no build/deployment target is in scope.

## 3. REQ-to-Component Mapping

| Requirement | Plan component | Layer/path | Responsibility / evidence |
| :--- | :--- | :--- | :--- |
| REQ-001 | Existing API-key guard + dose-log router | interface/shared; `src/shared/app.ts`, `src/interface/http/dose-log-routes.ts` | Mount under protected `/api`; auth remains before feature handlers. |
| REQ-002 | Create-dose-log usecase + repository/media ports | usecase/domain/infra | Persist immutable log with resolved fixed dose and Cloudinary HTTPS URL. |
| REQ-003 | Multer boundary + image validator | interface; `src/interface/http/dose-log-upload.ts`, `src/interface/http/dose-log-schemas.ts` | Enforce one file, 5 MB cap and JPEG/PNG/WebP content validation; reject before side effects. |
| REQ-004 | Medicine lookup/confirm capability | usecase/interface integration | Verify medicine existence before upload (404 if absent); use the dose reported by successful internal deduction; no direct DB access from interface. |
| REQ-005 | Occurrence lookup/unique persistence + inventory idempotency | usecase/infra | Same medicine duplicate returns first log before upload; different medicine conflict 409; no second deduction. |
| REQ-006 | Cloudinary media port + create workflow | infra/usecase | Upload to approved folder; on subsequent failure best-effort destroy by `public_id`; do not imply rollback of committed inventory. |
| REQ-007 | History query usecase/repository | usecase/infra/interface | Read-only log history response; no mutation route. |
| REQ-008 | Daily summary query | usecase/infra | Aggregate `takenCount` and `totalPillsTaken` by medicine and local date; explicit strict date or current local date. |
| REQ-009 | Safe error mapper | interface/shared | Exact ENG-02 shape and safe status mapping; no provider details, credentials, raw multipart data or stack traces. |
| NFR-001 | Occurrence coordination | usecase/infra | At-most-once inventory deduction and original-log replay under duplicate/concurrent requests. |
| NFR-002 | Fixed-dose source mapping | usecase | Store and deduct the fixed medicine `pillsPerDose`, never request override. |
| NFR-003 | Upload validation | interface | One supported image ≤5 MB; invalid inputs cause no upload, log or deduction. |
| NFR-004 | Daily date conversion/query | usecase/infra | `Asia/Ho_Chi_Minh`; strict `YYYY-MM-DD`; reject invalid dates. |
| NFR-005 | Cloudinary lifecycle | infra | Permanent retention/no TTL; only best-effort compensating deletion on failed create flow. |
| NFR-006 | Error/log boundary | interface/infra | Secrets and provider/internal details are not exposed. |
| NFR-007 | Coordination semantics | usecase | Document compensation limitations and residual consistency risk; no distributed atomicity claim. |

## 4. Components and File Ownership

These are proposed ownership boundaries for later task decomposition, not permission to execute now. Existing file layout must be rechecked before `/sdd-tasks`; avoid adding files where a nearby module can own a real responsibility without exceeding the approved 200-line source limit.

### Interface

- `src/interface/http/dose-log-routes.ts` — POST and read-only history/daily-summary routes under `/api/dose-logs`; no database access.
- `src/interface/http/dose-log-controller.ts` — request-to-usecase mapping and response serialization.
- `src/interface/http/dose-log-schemas.ts` — Zod validation for fields and strict date query.
- `src/interface/http/dose-log-upload.ts` — Multer configuration and supported image validation, bounded to one file and 5 MB.
- Existing safe error-mapping boundary — map dose-log failures to ENG-02 without revealing provider detail.

### Usecase/domain

- `src/usecase/create-dose-log.ts` — occurrence replay/conflict, existence check, upload, internal deduction, persistence and compensation.
- `src/usecase/deduct-medicine-dose.ts` — internal inventory deduction; `src/usecase/confirm-medicine-taken.ts` delegates without changing its signature or result. The T004 boundary in TASKS lists the port, adapter and composition paths.
- `src/usecase/list-dose-logs.ts` — immutable history query.
- `src/usecase/get-daily-dose-summary.ts` — per-medicine `takenCount` and `totalPillsTaken` aggregation by local date.
- `src/usecase/dose-log-repository.ts` — port for occurrence lookup, create and read operations.
- `src/usecase/dose-log-media.ts` — port for upload and best-effort deletion, if consistent with existing port conventions.
- `src/domain/dose-log.ts` — immutable dose-log value/entity only if domain rules justify a distinct domain boundary; no framework dependencies.

### Infrastructure/shared

- `src/infra/mongodb/dose-log-model.ts` and `src/infra/mongodb/mongoose-dose-log-repository.ts` — immutable log persistence and occurrence uniqueness.
- `src/infra/cloudinary/cloudinary-dose-log-media.ts` — Cloudinary upload/destroy adapter using runtime secrets; never log them.
- `src/shared/dose-log-composition.ts` — composition of ports/usecases/controllers if needed by the current composition pattern.
- `src/shared/app.ts` — mount feature router without weakening auth order; only changed through an approved integration task.
- `.env.example` — replace existing non-empty API_KEY placeholder with blank and add blank Cloudinary placeholders in an approved configuration task; do not expose or copy the current value.

### Tests

- `tests/interface/http/dose-log-routes.test.ts` — protected mount, multipart errors, status/error contract.
- `tests/usecase/create-dose-log.test.ts` — fixed dose, duplicate replay/conflict, no side effects for invalid/missing medicine, compensation branches.
- `tests/usecase/dose-log-summary.test.ts` — local-day boundaries, `takenCount`, `totalPillsTaken`, invalid dates.
- `tests/infra/cloudinary-dose-log-media.test.ts` — adapter behavior with test-local port doubles if existing conventions allow; do not call live Cloudinary.
- No live Atlas/Cloudinary calls in unit tests; any external integration test requires separate approved environment and checkpoint.

## 5. Data Flow and State Changes

### Protected request routing — REQ-001

1. Express receives request under `/api`.
2. Existing API-key middleware authenticates before dose-log route handling.
3. Dose-log adapter validates and dispatches; unauthenticated request exits via existing 401 mapping.

State category: permission/security and shared/public API contract. Existing Human checkpoint covers protected API scope; integration changes still need a task-specific checkpoint before execution.

### Create new dose log — REQ-002–REQ-006, NFR-001–NFR-003, NFR-005, NFR-007

1. Validate required fields, ISO-8601 `takenAt`, exactly one bounded image, and actual supported image type before external effects.
2. Check `DoseLogRepository.findByAlarmOccurrenceId(alarmOccurrenceId)`: return the existing same-medicine log immediately; return 409 for a different medicine. For concurrent requests, the unique occurrence index arbitrates the final write.
3. Use T001 `MedicineDoseReader` only to verify existence; return 404 before upload if missing. Do not use this read as the dose snapshot.
4. Upload a new image to Cloudinary folder `medicine-reminder/dose-logs` and retain its HTTPS `secure_url` and `public_id` for compensation in process state.
5. Invoke the internal inventory deduction port. Read the current `Medicine.dose` inside the existing idempotent deduction transaction and capture the dose used by the successful transaction attempt. Return `{ status: 'applied', pillsDeducted }` only on `applied`; a duplicate carries no dose. This amount is the fixed dose used by deduction, not the net stock change when inventory clamps to zero.
6. On `applied`, persist `pillsDeducted` as the log's fixed-dose amount (`pillsTaken` in the existing repository shape). On `duplicate`, re-read the DoseLog once and clean up the new image best-effort, including if the lookup fails. Return the same-medicine log, 409 for another medicine, or 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` if absent.
7. On persistence failure after upload, best-effort destroy only this newly uploaded image. If the failure is the unique `alarmOccurrenceId` race, re-read the winning DoseLog and return it when the medicine matches, or 409 when it differs. Other deduction/persistence failures return sanitized ENG-02; cleanup does not revert committed inventory.
8. On success, return the created immutable record with `photoUrl`.

State category: persistence/business-data mutation + permission/security/runtime configuration + shared/public API contract + external irreversible side effect. Human checkpoint required before execution. No live database or Cloudinary action is authorized by this Plan.

### Read history and daily summary — REQ-007–REQ-009, NFR-004, NFR-006

1. Authenticate through existing `/api` guard.
2. History returns persisted immutable logs only.
3. Summary parses strict optional `date`; absent date means current calendar date in `Asia/Ho_Chi_Minh`.
4. Group logs by medicine and local day; return count and fixed-pill sum only. No schedule denominator.
5. Map errors through ENG-02.

State category: none for read-only queries; public response contract is part of dose-log API and requires review. No external side effect.

### Runtime config template — REQ-002/NFR-006

Use `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` from runtime environment. `.env.example` values must be blank placeholders; correct the existing non-empty API_KEY sample only in an authorized config task. No secret is added to source control.

State category: runtime configuration + security. Human checkpoint required before config change.

## 6. Shared-contract Impact

- Existing contract: `alarm-occurrence-confirmation-v1` v1.0.0 — `FROZEN`.
- Producer: Alarm feature; consumer: medicine-inventory `ConfirmTakenUseCase`.
- Owner: Human project owner — Bin.
- Shape: stable `alarm-occurrence-id`; duplicate confirmation does not deduct stock a second time; contract excludes schedule/doses-per-day.
- Dose-log consumes this behavior and does not mutate the frozen contract. Its own `takenCount`/`totalPillsTaken` response is feature-local.
- Compatibility: Bin approved a narrow internal inventory deduction result reporting the fixed dose used by the successful deduction. Keep `confirm-medicine-taken` input/output and the frozen occurrence behavior unchanged; no schema or public API change. The `duplicate` result provides neither a dose nor an owner, so preserve the second lookup, cleanup and 409 behavior. `/sdd-sync: N/A` while the frozen contract remains unchanged.
- Sync-back owner: Human project owner/contract owner; `/sdd-sync` N/A if no shared shape/semantics change.

## 7. Consistency Map

| Requirement | Plan component | Expected task | Exact approved command | Test/trace evidence | Sync/post-code trigger |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001 | Existing API guard + route composition | Mount protected routes | `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests` | Auth failure blocks route; ENG-02 401 contract | Trace; sync N/A; post-code security review |
| REQ-002 | Create usecase, repository/media ports | Persist immutable log and config names | Same three commands | Log fields, fixed dose, secure_url, no secret | Trace; sync if contract changes; post-code review |
| REQ-003 | Multer upload boundary | Validate exactly one image ≤5 MB | Same three commands | Missing/multiple/type/size/content cases have no side effects | Trace; security review |
| REQ-004 | Medicine lookup integration | Existence check / internal deduction result | Same three commands | Unknown medicine before upload; a dose edit during upload does not cause a mismatch; no request override | Trace; `/sdd-sync` if inventory contract needed |
| REQ-005 | Occurrence repository + inventory port | Replay/conflict/concurrency | Same three commands | Same-medicine replay; cross-medicine 409; concurrent duplicate test | Trace; sync only if frozen contract mutation authorized; post-code review |
| REQ-006 | Cloudinary adapter + coordinator | Upload/compensation | Same three commands | Upload failure, DB failure, deduction failure, destroy best-effort; explicitly test committed-deduction uncertainty | Trace; audit/security; post-code review |
| REQ-007 | History usecase/repository | Read-only history | Same three commands | Persisted fields and no mutation endpoints | Trace; post-code review |
| REQ-008 | Summary usecase/repository | Local-date descriptive aggregation | Same three commands | TZ boundary, date validation, count/sum | Trace; sync N/A; post-code review |
| REQ-009 | Shared error mapper | ENG-02 safe failures | Same three commands | Exact field set; no credentials/provider/stack/file content | Security audit and post-code review |
| NFR-001–NFR-007 | Usecase/repository/media boundaries | Integration and invariant tasks | Same three commands | Duplicate/concurrency/compensation/security tests | Trace, sync decision, post-code review |

The commands are approved and installation has been verified in the repository, but feature tests do not yet exist; passing baseline tests is not evidence of dose-log behavior.

## 8. Dependencies and Implementation Order

1. **Dependency baseline task (first):** confirm existing install evidence for `cloudinary`, `multer`, `@types/multer`; run the exact approved commands and record results. No further install is needed unless manifest/lockfile drift is detected; no package versions are guessed.
2. **Ports and integration contract task:** inspect existing inventory public usecase/port. Provide a narrowly scoped read/consume integration that returns medicine fixed dose without changing frozen occurrence semantics. Stop for Human contract review if the existing boundary cannot satisfy SPEC.
3. **Persistence and usecase task:** add immutable DoseLog model/repository and occurrence association/duplicate handling. Preserve the approved order: occurrence check, medicine check, image upload, idempotent inventory deduction, then DoseLog persistence; do not claim cross-system atomicity.
4. **Cloudinary/upload task:** implement media adapter and Multer boundary with file limits/type checks and best-effort cleanup.
5. **HTTP/composition task:** expose authenticated POST/history/summary under `/api`; retain existing auth order and ENG-02 mapper.
6. **Tests task:** add unit/composition tests, synthetic files only, no real secrets/external calls.
7. **Validation task:** run exact approved typecheck/lint/test commands and verify Vitest discovers feature tests.
8. **Trace/sync/post-code task:** trace all REQs/NFRs; record `/sdd-sync` decision; obtain Human security review before delivery completion.

No dependency installation, code edit, database mutation, or live Cloudinary request is performed by creating this Plan.

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Inventory deduction commits, then dose-log persistence fails | Inventory changes without a dose log; Cloudinary cleanup cannot undo it | Inspect current transaction/usecase result boundaries before tasks; preserve inventory idempotency; make failure visible and define recovery/handoff without claiming rollback. Human review required if consistency cannot be bounded. |
| Concurrent duplicate occurrence requests | Duplicate images/logs or inconsistent 200/409 outcomes | Enforce unique occurrence association and check conflict before upload where possible; test concurrent attempts; do not rely on application-only precheck as the final uniqueness guard. |
| Malicious or malformed multipart image | Unexpected content, memory/resource exhaustion, or unsafe stored file | Configure Multer limits for one file and 5 MB; validate actual content using approved/native mechanisms; reject before Cloudinary. Exact content validation library/mechanism must be confirmed in task design without adding unapproved packages. |
| Permanent photo URL exposure | Sensitive health image may remain reachable indefinitely | Keep URL out of logs/errors, store only required URL, scope folder, review Cloudinary delivery/access settings before execution; do not claim private access unless verified. |
| Stale `.env.example` contains non-empty API_KEY sample | Accidental disclosure or insecure copied credential | First applicable config task replaces it with blank `API_KEY=` and blank Cloudinary variables; never echo current value. |
| Existing inventory port lacks fixed-dose lookup | Temptation to bypass Clean Architecture or alter frozen contract | Stop at integration boundary; request contract-owner decision rather than direct repository/DB access from interface or unapproved shared mutation. |

## 10. Questions for Human reviewer

### Q1: Inventory deduction versus dose-log persistence ordering
- **Disposition:** Bin's 2026-11-30 decision is recorded in the T004 checkpoint: pre-check DoseLog, verify medicine existence, upload, invoke internal idempotent deduction, then persist the fixed dose reported by `pillsDeducted`.
- **Duplicate-without-log boundary:** If inventory returns `duplicate` and the second DoseLog lookup is still empty, best-effort delete the new image and return 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`; do not persist blindly because the frozen contract does not identify the owner medicine.
- **Race boundary:** If DoseLog persistence hits the unique occurrence index, delete the new image best-effort, re-read the winning log and return it only for the same medicine; return 409 when it differs.
- **Residual consistency boundary:** If inventory deduction commits but DoseLog persistence fails without a winning log, best-effort Cloudinary deletion does not roll back inventory. No distributed atomicity is claimed.

### Q2: Medicine fixed-dose lookup boundary
- **Disposition:** Resolved in the approved Plan and implemented for T001 through `MedicineDoseReaderUseCase` and the inventory composition; dose-log must use this port/adapter and must not import the inventory Mongoose model directly.
- **Guard:** If T004 requires any additional shared-contract behavior beyond this approved boundary, stop for Human/contract-owner review and `/sdd-sync`.
### Q3: Permanent Cloudinary URL access
- **Disposition:** Resolved by Human-approved Plan: use standard public Cloudinary image upload and retain HTTPS `secure_url`; no signed URL behavior is in MVP.
- **Residual risk:** Actual operational account privacy/access settings have not been verified; do not claim private delivery.
### Q4: Image content validation mechanism
- **Disposition:** Resolved by Human-approved T003 scope: validate the declared MIME type against the JPEG/PNG/WebP magic-byte signatures using the implemented bounded upload boundary; no additional image-validation dependency is added.
- **Residual risk:** Magic-byte checks establish signatures, not full image decodability; feature-specific adversarial coverage remains assigned to T007.
## 11. Definition of Done

- [ ] FORMAL depth/high risk inherited; no deferred schedule, completion ratio, editing/deletion, TTL, or multi-user scope added.
- [ ] Every REQ-001–REQ-009 and NFR-001–NFR-007 maps to a component, flow, and future task/test evidence.
- [ ] Clean Architecture dependencies and concrete candidate paths are recorded; interface does not access DB directly.
- [ ] Upload validation, permanent retention and compensation boundary are explicit without distributed atomicity claims.
- [ ] Frozen `alarm-occurrence-confirmation-v1` remains unchanged; any required inventory contract change is gated to Human/contract-owner review.
- [ ] State-change categories/checkpoints, consistency map, exact approved commands, sync and post-code triggers are explicit.
- [ ] At least three risks and mitigations recorded.
- [ ] Human questions and assumptions are explicit; Plan remains DRAFT pending Human review.

## Change Impact Record — revised T004 scope

- **Change:** Bin approved the internal deduction result in place of the pre-upload snapshot. T004 now persists the fixed dose used at deduction time. The T004 checkpoint and exact file boundary are in TASKS.
- **Impact:** Documentation only; no change to locked SPEC, public confirmation API or frozen contract. The old T004 preflight and review reports are historical. T001–T003 stay complete.
- **Follow-up:** After implementation, run the same approved commands and refresh trace and post-code review. T007 covers a dose edit during upload, unchanged confirmation result, duplicates, race and compensation. `/sdd-sync: N/A` while the frozen contract remains unchanged.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Recommendation:** Persist fresh artifact review for the revised PLAN/TASKS scope before `/add-execute --feature=dose-log --task=T004 --resume`. Bin's task checkpoint is approved separately. The signed review below is preserved for the previous scope.

## Previous Change Impact Record — superseded

- **Changed intent, requirement, architecture, or task assumption:** Recorded Bin's final T004 compatibility decision: same immutable `Medicine.dose` source validates the applied deduction snapshot; duplicate without a DoseLog is an explicit 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`; unique-index races re-read the winning log and compare medicine identity. No inventory contract change.
- **Feature Lock boundary affected:** No Feature Lock, Spec requirement, or frozen inventory contract change; the dose-log-local recovery and race boundaries are clarified within approved T004 scope.
- **Material state-change classification:** none for this planning artifact update; T004 remains business-data mutation + permission/security/runtime configuration + shared/public API contract + external side effect and retains its checkpoint.
- **Downstream artifacts invalidated:** None beyond the prior T004 blocked-execution note; source and tests are unchanged. T004 must still obtain fresh execution evidence through `/add-execute --task=T004 --resume`.
- **Required trace, test, and sync actions:** T004 implementation must cover applied/duplicate, `OCCURRENCE_CONSUMED_WITHOUT_LOG`, unique-index race, cleanup and safe errors; run exact approved commands, then `/sdd-trace`; `/sdd-sync: N/A` while the frozen inventory contract remains unchanged.
- **Review follow-up:** Human-directed T004 checkpoint is `APPROVED`; next eligible execution route is `/add-execute --feature=dose-log --task=T004 --resume`.

## Previous AI Agent Recommendation — superseded

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/PLAN.md` v0.1.0 — reconciled T004 execution order and residual consistency boundary.
- **Recommendation:** Proceed with T004 only through the approved dose-log-local adapter: pre-check DoseLog, use the shared immutable `Medicine.dose` snapshot, map inventory results, reject duplicate-without-log as 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`, and handle unique-index races by re-reading the winning DoseLog. Preserve the frozen inventory contract and do not claim distributed atomicity.
- **Evidence:** Bin's explicit compatibility decision and T004 checkpoint in `.sdd/features/dose-log/TASKS.md`; revised data flow, shared-contract impact and Q1 disposition above; locked SPEC v0.1.0; approved Architecture Profile; T003 review and trace approvals.
- **Risks and assumptions:** The frozen inventory contract intentionally cannot identify the owner medicine on a duplicate; the safe boundary is cleanup plus 409 rather than blind persistence. If persistence fails after applied deduction without a winning log, stock may remain changed; cleanup cannot roll it back. No live DB or Cloudinary operation is authorized.
- **Alternatives considered:** No frozen-contract extension, no blind persistence on duplicate, no direct inventory Mongoose access, and no distributed transaction claim.
- **Required human decision:** T004 compatibility and Human Execution Checkpoint are recorded as `APPROVED` by Bin; use `/add-execute --feature=dose-log --task=T004 --resume` for fresh execution evidence.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt PLAN.md đã đồng bộ toàn bộ thứ tự thực thi: kiểm tra alarm occurrence -> resolve medicine & pillsPerDose -> upload Cloudinary -> trừ tồn kho idempotent -> lưu DoseLog, kèm xóa ảnh best-effort khi lỗi sau upload và không tuyên bố distributed atomicity
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-30T17:29:53+07:00
- **Follow-up:** /add-execute --feature=dose-log --all

