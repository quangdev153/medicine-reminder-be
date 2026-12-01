# Specification — medicine-inventory

- Version: 1.0.0
- Status: DRAFT
- Feature: `medicine-inventory`
- Context: `.sdd/features/medicine-inventory/CONTEXT.md`
- Architecture Profile: `.sdd/architecture-profile.md` (Version 1.1.0, extension `PENDING HUMAN REVIEW`; baseline approvals giữ lịch sử)
- Methodology Depth: FORMAL
- Risk posture: elevated
- Decision owner: Human project owner — Bin
- High-risk review route: Human review invariant quantity, idempotency/cross-feature contract, persistence lifecycle và no-login internal boundary trước technical execution.

## 1. Context & Goal

Feature quản lý danh sách thuốc, ảnh minh họa và tồn kho dùng chung trên một instance. Người dùng tạo thuốc bằng tên hoặc ảnh; AI chỉ gợi ý tên/hàm lượng đọc rõ trên nhãn. Các workflow tồn kho, alarm occurrence, zero warning và trash lifecycle giữ nguyên.
Feature không sở hữu lịch báo thức, số lần/ngày hoặc notification. Báo thức cung cấp `alarm-occurrence-id` cho mỗi lần phát sinh; inventory xử lý xác nhận đã uống dựa trên định danh này.

## 2. Actors & Roles

- **Single internal user:** Tạo, xem, cập nhật, bổ sung, xác nhận đã uống, Xóa/Ngưng uống và khôi phục medicine.
- **Alarm feature:** Cung cấp `alarm-occurrence-id`, medicine reference và dose context cần thiết cho confirm-taken. Alarm feature không thuộc implementation của Spec này.
- **Any API caller in the internal instance:** Nhìn thấy cùng inventory toàn cục. Scope hiện tại không phân biệt user/device và không yêu cầu login.
- **System:** Duy trì invariant quantity không âm, idempotency theo alarm occurrence và trạng thái active/trash.
API-key boundary của feature api-key-auth bảo vệ instance; không có user identity hoặc partition. Public deployment vẫn deferred.

## 3. Functional Requirements

### Medicine records and units

**REQ-001 — Create medicine**
- WHEN creating medicine, the system SHALL require initial quantity, unit, fixed dose and at least a trimmed non-empty name OR valid photo; name MAY be null.
- The legacy `application/json` name-only request SHALL remain supported. Multipart creation SHALL accept text fields `name` (optional), `quantity`, `unit`, `dose`, and one optional `photo` file.
- Initial quantity MAY be `0`; an active medicine with initial quantity `0` SHALL be created and shown with the red warning defined by REQ-003.
- Fixed dose SHALL be greater than `0`.
- Unit SHALL be one of `viên`, `gói`, `ml`, or `tuýp`.
- Quantity and dose SHALL support decimal values including `0.5`, SHALL be non-negative, and SHALL use the same unit for one medicine.

**REQ-002 — Reject invalid medicine quantities**
- IF initial quantity is negative, malformed, non-finite, or otherwise fails the approved decimal validation, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- IF both trimmed name and validated photo are absent, THEN the system SHALL return `400 Bad Request` with ENG-02 and SHALL NOT upload or persist.
- IF dose is zero, negative, malformed, non-finite, or otherwise fails the approved decimal validation, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- IF both name and photo are absent/empty, or unit is not one of the allowed units, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- Initial quantity `0` SHALL NOT be rejected; it is a valid starting state and SHALL produce the red warning in REQ-003.

**REQ-003 — List active medicines**
- The system SHALL return all medicines that are not in the trash, including medicines whose quantity is `0`.
- WHILE an active medicine has quantity `0`, the system SHALL expose a red warning state indicating that the quantity must be updated.
- The red warning SHALL also apply when the medicine was created with initial quantity `0`.

**REQ-004 — Add stock cumulatively**
- WHEN a valid positive quantity is added to an active medicine, the system SHALL increase the existing quantity by the added quantity without replacing the existing quantity.
- IF the added quantity is negative, zero, malformed, non-finite, or incompatible with the medicine unit, THEN the system SHALL return `400 Bad Request` and SHALL leave the existing quantity unchanged.

**REQ-005 — Update medicine metadata**
- WHEN updating active medicine metadata, the system SHALL retain the existing PATCH DTO requiring a non-empty name, valid unit and positive dose; nullable creation does not add nullable-name PATCH or photo replacement behavior.
- The system SHALL NOT manage expiry dates in this feature.
- IF an update contains invalid name, unit, zero or negative dose, or incompatible quantity metadata, THEN the system SHALL return `400 Bad Request` and SHALL leave the existing record unchanged.

### Taken confirmation and stock deduction

**REQ-006 — Deduct stock for a valid alarm occurrence**
- WHEN the system receives a valid “Đã uống” confirmation containing a medicine reference and a unique `alarm-occurrence-id`, THEN the system SHALL reduce the medicine quantity by its fixed dose for that intake.
- The resulting quantity SHALL be `max(0, current quantity - dose)` and SHALL never be negative.
- IF the medicine reference is unknown, the alarm occurrence is malformed, or the dose/unit context is invalid, THEN the system SHALL return `400 Bad Request` and SHALL NOT mutate inventory.

**REQ-007 — Idempotent duplicate confirmation**
- WHEN the system receives a second or later “Đã uống” confirmation with the same `alarm-occurrence-id`, THEN the system SHALL return success and SHALL NOT deduct stock again.
- The idempotency record SHALL distinguish separate alarm occurrences even when they refer to the same medicine.
- IF an `alarm-occurrence-id` is missing or cannot identify one occurrence, THEN the system SHALL return `400 Bad Request` and SHALL NOT mutate inventory.

**REQ-008 — Confirm when stock is insufficient**
- WHEN a valid new alarm occurrence is confirmed and current quantity is lower than the fixed dose, THEN the system SHALL accept the confirmation, set quantity to `0`, and expose a red warning requiring the user to update quantity.
- WHEN current quantity is already `0` and a valid new alarm occurrence is confirmed, THEN the system SHALL accept the confirmation, keep quantity at `0`, and expose the red warning.
- The system SHALL never allow this operation to produce a negative quantity.

### Trash lifecycle

**REQ-009 — Move medicine to trash**
- WHEN the user explicitly Xóa/Ngưng uống an active medicine, THEN the system SHALL move the medicine to the trash while retaining its name, quantity, unit and dose.
- The system SHALL NOT move an active medicine to trash solely because quantity is `0`.
- IF the medicine is unknown or already in the trash, THEN the system SHALL return `400 Bad Request` and SHALL NOT create a second trash transition.

**REQ-010 — View and restore trash medicine**
- The system SHALL allow the user to view medicines in the trash.
- WHEN the user restores a trash medicine, THEN the system SHALL return it to the active list with its retained name, quantity, unit and dose.
- The system SHALL NOT allow editing a medicine while it is in the trash.
- Restoring a medicine with the same name as another active or trash medicine SHALL be allowed; the user distinguishes records visually.
- IF the requested trash medicine does not exist, THEN the system SHALL return `400 Bad Request` and SHALL NOT mutate inventory.

**REQ-011 — Global instance visibility**
- The system SHALL expose one shared inventory for the internal instance.
- The system SHALL NOT partition inventory by user or device in this feature.
- The existing API-key gate SHALL remain; user accounts, public deployment and multi-user separation remain deferred.

### Photo & AI Extraction

**REQ-012 — Optional photo and compatible creation**
- WHEN creating medicine with JSON name or multipart name and/or photo, the system SHALL accept both forms and numeric multipart quantity/dose without changing quantity/unit/dose invariants.
- WHEN returning medicine, the system SHALL include nullable name and photoUrl and SHALL exclude photoPublicId.
- WHEN reading legacy records without photo fields, the system SHALL resolve those fields to null.

**REQ-013 — Protected bounded image input**
- WHEN upload is requested, the system SHALL authenticate x-api-key before multipart parsing and handlers.
- IF a supplied image fails JPEG/PNG/WebP MIME/structure validation or exceeds 5 MB, THEN the system SHALL return safe 400 before storage/AI effects.
- WHEN extracting a name, the system SHALL require exactly one photo; creation MAY omit photo when name exists.

**REQ-014 — Photo storage and compensation**
- WHEN creation includes photo, the system SHALL upload to medicine-reminder/medicines and persist HTTPS photoUrl plus internal photoPublicId.
- IF persistence fails after upload, THEN the system SHALL best-effort delete only the new object, without claiming distributed atomicity.

**REQ-015 — Visible-name suggestion**
- WHEN valid image extraction is requested, the system SHALL return 200 { suggestedName: string | null } without Cloudinary upload or DB write.
- WHEN image text is clearly readable, the extractor SHALL request only printed medicine name/strength, never guess, trim output and map empty or >120-character names to null.

**REQ-016 — Fail-safe AI**
- IF configuration is missing, provider/network/quota error, timeout or invalid JSON occurs, THEN the system SHALL fall back to null with a safe fixed warning.
- WHEN the AI request exceeds 7 seconds, the system SHALL abort the request and fall back to null; this does not bound multipart/network total latency.

## 4. Non-functional Requirements

- **NFR-001 — Quantity invariant:** At every observable state, each medicine quantity SHALL be greater than or equal to `0`.
- **NFR-002 — Idempotency invariant:** For each `alarm-occurrence-id`, at most one successful stock deduction SHALL be applied. Duplicate confirmation SHALL be safe and successful without a second deduction.
- **NFR-003 — Unit consistency:** Quantity addition and dose deduction SHALL not combine incompatible units. No implicit conversion between `viên`, `gói`, `ml` and `tuýp` is defined by this Spec.
- **NFR-004 — Error safety:** `400 Bad Request` responses SHALL not expose stack traces, secrets, credentials or provider/driver details.
- **NFR-005 — Internal boundary:** The first delivery targets one internal instance and one shared inventory. Existing API-key authentication remains; public exposure and multi-user isolation are deferred.
- **NFR-006 — Performance/concurrency:** General throughput, retry and concurrency thresholds remain deferred. REQ-016 explicitly adds a 7-second AI-call timeout only; REQ-007/NFR-002 idempotency remains mandatory.
- **NFR-007 — Audit:** Complex audit history is out of scope for the internal delivery. This does not waive safety, secret or material-state review requirements.
- **NFR-008 — Image/privacy boundary:** Error responses and medicine DTOs SHALL exclude secrets, provider details and photoPublicId. API-key authentication SHALL precede upload parsing.
- **NFR-009 — AI side-effect isolation:** Name extraction SHALL not write medicine data or upload to Cloudinary; suggestions are untrusted display text, not medical advice.
- **NFR-010 — Regression:** Image helper/media changes SHALL preserve dose-log behavior and frozen alarm-occurrence-confirmation-v1 semantics; all provider tests SHALL mock external SDKs.

## 5. Data Model

Technology-neutral conceptual records only. ORM decorators, framework schemas and database-specific types are deferred to the approved Plan.

### Medicine

- `medicine-id`: stable record identifier.
- `name`: trimmed medicine display name or null.
- `photoUrl`: HTTPS image URL or null; name OR photoUrl must exist.
- `photoPublicId`: optional nullable operational identifier, internal-only; never in HTTP DTO. Missing legacy photo fields read as null.
- `quantity`: current non-negative decimal amount.
- `unit`: one of `viên`, `gói`, `ml`, `tuýp`.
- `dose`: fixed positive decimal amount per intake, using the same unit as `quantity`.
- `state`: `active` or `trash`.
- `created-at`, `updated-at`: timestamps if required by the approved persistence design; representation is deferred.

### Alarm occurrence consumption

- `alarm-occurrence-id`: unique identifier for one alarm occurrence, used as idempotency key.
- `medicine-id`: medicine reference.
- `consumption-state`: records whether the occurrence has already been applied.
- `processed-at`: optional processing timestamp; representation is deferred.

### Invariants and transitions

- `active(quantity >= 0)` → `active(quantity + added-quantity)` on valid positive stock addition.
- `active(quantity)` → `active(max(0, quantity - dose))` on first valid confirm-taken occurrence.
- `active(quantity)` → `active(quantity)` on duplicate confirm-taken occurrence.
- `active` → `trash` on explicit Xóa/Ngưng uống.
- `trash` → `active` on restore, retaining fields.
- `trash` does not accept edit transitions.
- `quantity = 0` does not imply `trash`.

## 6. Error Handling

| Condition | Required behavior |
| :--- | :--- |
| Missing/empty name AND missing photo | `400 Bad Request`; no mutation |
| Unsupported unit | `400 Bad Request`; no mutation |
| Negative, zero or malformed added quantity | `400 Bad Request`; no mutation |
| Invalid initial quantity/dose | `400 Bad Request`; no mutation; initial quantity `0` is valid, while dose `0` or negative is invalid |
| Incompatible quantity/dose unit | `400 Bad Request`; no mutation |
| Missing/invalid `alarm-occurrence-id` | `400 Bad Request`; no mutation |
| Unknown medicine | `400 Bad Request`; no mutation |
| Confirm-taken for trash medicine | `400 Bad Request`; no mutation |
| Duplicate `alarm-occurrence-id` | Success; no second deduction |
| Insufficient or zero stock on valid new confirmation | Success; clamp to zero; red warning |
| Unknown trash record for restore | `400 Bad Request`; no mutation |
| Edit request against trash medicine | `400 Bad Request`; no mutation |
All boundary errors SHALL use ENG-02 exactly `{ error_code, message, request_id, timestamp }`; invalid input/image 400, failed auth 401, unexpected storage failure 500. AI operational failure after valid input returns 200 with null.

## 7. Acceptance Criteria

1. A valid medicine with a supported unit, positive decimal quantity and fixed dose can be represented in the active list.
2. Adding a positive compatible quantity increases, rather than replaces, current quantity.
3. A medicine with initial quantity `0` can be created, remains in the active list, and displays a red warning.
4. Adding a positive compatible quantity increases, rather than replaces, current quantity.
5. A valid new alarm occurrence deducts exactly one dose and never produces a negative quantity.
6. Repeating the same `alarm-occurrence-id` returns success without a second deduction.
7. A valid confirmation with insufficient or zero quantity succeeds, clamps quantity to `0`, and displays the red warning.
8. Negative, zero or malformed stock additions return `400 Bad Request` without mutation; zero or negative dose values also return `400 Bad Request` without mutation.
9. Confirming a trash medicine returns `400 Bad Request` without mutation.
10. Trash medicine can be viewed and restored, cannot be edited while in trash, and can be restored even when another record has the same name.
11. All callers of the internal instance observe the same inventory; no user/device partition is introduced.
12. No expiry, hard delete, complex audit, alarm scheduling or public deployment behavior is implemented under this Spec.
13. Name-only legacy JSON/form-data, photo-only and both-field creation succeed; neither returns safe 400.
14. Legacy missing photo fields read as null; response excludes photoPublicId.
15. Both upload endpoints reject invalid/oversize images with 400 and missing key with 401 before external effects.
16. Failed DB save after upload attempts cleanup of the new photo.
17. Extraction returns trimmed <=120-character suggestion or null, without DB/media write.
18. Missing Gemini config, malformed JSON, provider failure and 7-second timeout fall back safely.
19. Dose-log folder/validation and frozen confirmation retain regression coverage.

## 8. Out of Scope

- Creating, editing or scheduling alarms.
- Number of doses per day and notification delivery.
- Medication expiry tracking.
- Permanent deletion from trash.
- Complex audit history.
- New authentication design, user accounts or device partitioning; existing API-key gate remains.
- Public deployment or public access control.
- AI drug lookup, drug interaction checking, diagnosis, prescription or treatment advice.
- Database-specific schema, ORM decorators, Express routes, package changes and implementation commands.
- Performance, throughput, latency and concurrency thresholds beyond preserving idempotency and quantity invariants.

## Adversarial Quality Pass

### Pre-mortem

- **Finding:** Duplicate or concurrent confirm requests could deduct twice if the idempotency key is recorded after mutation.
  - **Impact:** Incorrect inventory quantity.
  - **Disposition:** `clarified rule` — REQ-007/NFR-002 require one successful deduction per `alarm-occurrence-id`; implementation must make the check-and-apply operation atomic according to the approved persistence design.
- **Finding:** Unit mismatch could subtract `ml` from a `gói` quantity.
  - **Impact:** Invalid stock state.
  - **Disposition:** `clarified rule` — REQ-004/REQ-006/NFR-003 reject incompatible units; no implicit conversion.
- **Finding:** Shared no-login instance could be exposed publicly without isolation.
  - **Impact:** Any caller could observe or mutate the single inventory.
  - **Disposition:** `deferred item` — internal-only deployment is locked for v1; public deployment requires a new review of authentication, authorization and data separation.
- **Finding:** A trash record could be edited or confirmed as taken.
  - **Impact:** Hidden records could mutate or lose lifecycle meaning.
  - **Disposition:** `clarified rule` — REQ-009/REQ-010 and error table reject those operations.

### Domain walkthrough

- **Normal flow:** Create active medicine → add stock cumulatively → alarm occurrence confirms taken → deduct one dose → show active list and zero warning when applicable.
- **Error flow:** Reject invalid quantity/unit/id/request with `400` and no mutation; duplicate occurrence succeeds without another deduction.
- **Boundary/state transition:** Active ↔ trash only through explicit trash/restore actions; zero quantity does not trigger trash.
- **Actor/authorization:** One internal shared instance; no login or partitioning in v1; public access is deferred.
- **Duplicate/concurrency:** `alarm-occurrence-id` is the idempotency key; concrete performance/concurrency thresholds are deferred, but the at-most-one deduction invariant is mandatory.
- **Data lifecycle:** Active record can move to trash and restore; no permanent delete or expiry lifecycle.

## Feature Lock

- **Locked scope:** Single-instance shared medicine inventory with supported units, fixed dose, cumulative stock addition, idempotent alarm-occurrence deduction, zero floor/red warning, active/trash/restore lifecycle, safe ENG-02 errors, optional photo and visible-label name suggestion.
- **Deferred work:** Alarm scheduling and number of doses per day, notifications, expiry, permanent deletion, complex audit, user/device partitioning, public deployment, performance/concurrency thresholds, drug lookup, diagnosis and medical advice. The existing static API-key gate is retained; this extension does not create a new authentication scheme.
- **Change path:** `/sdd-update --feature=medicine-inventory --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Lock boundary:** Feature/sprint only; this does not lock unrelated project work.

## Migration and rollback

- Breaking response: clients must support name=null and nullable photoUrl; JSON name-only requests remain compatible. No migration/backfill was run; old image fields default at read.
- Before live migration require backup/checkpoint. Rollback to name-required code/clients needs identifying photo-only records and Human disposition (supply names or retain compatible reader); never silently drop records/photos.
- Known inherited limitation: WebP VP8X-header-only input may pass structural checks; not full image decoding. This remains a review risk, not proof that every malformed image is rejected.

## Changelog

- **1.0.0:** Photo/AI extension recorded after implementation; nullable-name response is a breaking public DTO change; REQ-012–016, NFR-008–010, AC13–19; prior IDs retained.
- **0.1.2:** Removed the obsolete initial-zero contradiction note from REQ-003 and aligned the recommendation with the resolved initial-zero rule.

## Change Impact Record — Photo & AI Extraction

- **Changed intent, requirement, architecture, or task assumption:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Feature Lock boundary affected:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Material state-change classification:** Public response, persistence schema, runtime config, external processing; lần này chỉ sửa tài liệu.
- **Downstream artifacts invalidated:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Required trace, test, and sync actions:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 files, 76 tests; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Review follow-up:** Human review revised artifacts/reports; không tạo grant hồi tố.

## Previous Human Review — phạm vi cũ (SPEC v0.1.2 only)

- **Status:** APPROVED & LOCKED
- **Decision:** Phê duyệt Spec v0.1.2; initial quantity 0 hợp lệ và hiển thị cảnh báo đỏ; stock addition 0/âm/sai định dạng và dose 0/âm trả 400 Bad Request
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-23T22:47:19+07:00
- **Follow-up:** /sdd-plan --feature=medicine-inventory

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** SPEC v1.0.0 — Photo & AI
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Merged source/tests; current 76/76 PASS.
- **Risks and assumptions:** Nullable-name compatibility; VP8X limitation; no live integration.
- **Alternatives considered:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Required human decision:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Human Final Review

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
