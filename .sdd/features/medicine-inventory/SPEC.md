# Specification — medicine-inventory

- Version: 0.1.2
- Status: APPROVED & LOCKED
- Feature: `medicine-inventory`
- Context: `.sdd/features/medicine-inventory/CONTEXT.md`
- Architecture Profile: `.sdd/architecture-profile.md` (Version 1.0.0, Status `APPROVED`)
- Methodology Depth: FORMAL
- Risk posture: elevated
- Decision owner: Human project owner — Bin
- High-risk review route: Human review invariant quantity, idempotency/cross-feature contract, persistence lifecycle và no-login internal boundary trước technical execution.

## 1. Context & Goal

Feature quản lý danh sách thuốc và tồn kho dùng chung trên một instance cho một người dùng duy nhất. Người dùng có thể tạo và cập nhật thuốc, cộng thêm lượng thuốc vào tồn hiện tại, xem thuốc đã hết trên danh sách chính, đưa thuốc chủ động Xóa/Ngưng uống vào thùng rác, khôi phục thuốc từ thùng rác, và xác nhận đã uống theo một lần báo thức để giảm tồn đúng một lần.

Feature không sở hữu lịch báo thức, số lần/ngày hoặc notification. Báo thức cung cấp `alarm-occurrence-id` cho mỗi lần phát sinh; inventory xử lý xác nhận đã uống dựa trên định danh này.

## 2. Actors & Roles

- **Single internal user:** Tạo, xem, cập nhật, bổ sung, xác nhận đã uống, Xóa/Ngưng uống và khôi phục medicine.
- **Alarm feature:** Cung cấp `alarm-occurrence-id`, medicine reference và dose context cần thiết cho confirm-taken. Alarm feature không thuộc implementation của Spec này.
- **Any API caller in the internal instance:** Nhìn thấy cùng inventory toàn cục. Scope hiện tại không phân biệt user/device và không yêu cầu login.
- **System:** Duy trì invariant quantity không âm, idempotency theo alarm occurrence và trạng thái active/trash.

Authorization hiện tại là product boundary một instance nội bộ, không phải cơ chế authentication/authorization đã được triển khai hoặc phê duyệt cho public exposure. Public deployment là deferred.

## 3. Functional Requirements

### Medicine records and units

**REQ-001 — Create medicine**
- The system SHALL create a medicine record with a non-empty name, initial quantity, unit and fixed dose per intake.
- Initial quantity MAY be `0`; an active medicine with initial quantity `0` SHALL be created and shown with the red warning defined by REQ-003.
- Fixed dose SHALL be greater than `0`.
- Unit SHALL be one of `viên`, `gói`, `ml`, or `tuýp`.
- Quantity and dose SHALL support decimal values including `0.5`, SHALL be non-negative, and SHALL use the same unit for one medicine.

**REQ-002 — Reject invalid medicine quantities**
- IF initial quantity is negative, malformed, non-finite, or otherwise fails the approved decimal validation, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- IF dose is zero, negative, malformed, non-finite, or otherwise fails the approved decimal validation, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- IF name is empty or unit is not one of the allowed units, THEN the system SHALL return `400 Bad Request` and SHALL NOT create or mutate the medicine record.
- Initial quantity `0` SHALL NOT be rejected; it is a valid starting state and SHALL produce the red warning in REQ-003.

**REQ-003 — List active medicines**
- The system SHALL return all medicines that are not in the trash, including medicines whose quantity is `0`.
- WHILE an active medicine has quantity `0`, the system SHALL expose a red warning state indicating that the quantity must be updated.
- The red warning SHALL also apply when the medicine was created with initial quantity `0`.

**REQ-004 — Add stock cumulatively**
- WHEN a valid positive quantity is added to an active medicine, the system SHALL increase the existing quantity by the added quantity without replacing the existing quantity.
- IF the added quantity is negative, zero, malformed, non-finite, or incompatible with the medicine unit, THEN the system SHALL return `400 Bad Request` and SHALL leave the existing quantity unchanged.

**REQ-005 — Update medicine metadata**
- The system SHALL allow the active medicine's name, unit and fixed dose to be updated only when the submitted values satisfy the same validation rules as REQ-001.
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
- Authentication, public access control and multi-user separation are deferred and SHALL NOT be inferred from this requirement.

## 4. Non-functional Requirements

- **NFR-001 — Quantity invariant:** At every observable state, each medicine quantity SHALL be greater than or equal to `0`.
- **NFR-002 — Idempotency invariant:** For each `alarm-occurrence-id`, at most one successful stock deduction SHALL be applied. Duplicate confirmation SHALL be safe and successful without a second deduction.
- **NFR-003 — Unit consistency:** Quantity addition and dose deduction SHALL not combine incompatible units. No implicit conversion between `viên`, `gói`, `ml` and `tuýp` is defined by this Spec.
- **NFR-004 — Error safety:** `400 Bad Request` responses SHALL not expose stack traces, secrets, credentials or provider/driver details.
- **NFR-005 — Internal boundary:** The first delivery targets one internal instance and one shared inventory. Public exposure, authentication and multi-user isolation are deferred.
- **NFR-006 — Performance/concurrency:** Concrete latency, throughput, retry and concurrency thresholds are deferred from Spec v1 as explicitly accepted by Human. Implementations SHALL still preserve REQ-007 and NFR-002; Plan must not invent thresholds.
- **NFR-007 — Audit:** Complex audit history is out of scope for the internal delivery. This does not waive safety, secret or material-state review requirements.

## 5. Data Model

Technology-neutral conceptual records only. ORM decorators, framework schemas and database-specific types are deferred to the approved Plan.

### Medicine

- `medicine-id`: stable record identifier.
- `name`: medicine display name.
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
| Missing/empty name | `400 Bad Request`; no mutation |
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

All boundary errors SHALL use a safe error contract compatible with the approved transport binding. Express is selected in Architecture Profile but remains `PENDING`; the exact HTTP response schema is a planning/implementation gate, not created here.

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

## 8. Out of Scope

- Creating, editing or scheduling alarms.
- Number of doses per day and notification delivery.
- Medication expiry tracking.
- Permanent deletion from trash.
- Complex audit history.
- Authentication, authorization, multi-user accounts or device partitioning.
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

- **Locked scope:** Single-instance shared medicine inventory with supported units, fixed dose, cumulative stock addition, idempotent alarm-occurrence deduction, zero floor/red warning, active/trash/restore lifecycle, and safe 400 validation errors.
- **Deferred work:** Alarm scheduling and number of doses per day, notifications, expiry, permanent deletion, complex audit, authentication/multi-user/device separation, public deployment, performance/concurrency thresholds, AI lookup and medical advice.
- **Change path:** `/sdd-update --feature=medicine-inventory --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Lock boundary:** Feature/sprint only; this does not lock unrelated project work.

## Changelog

- **0.1.2:** Removed the obsolete initial-zero contradiction note from REQ-003 and aligned the recommendation with the resolved initial-zero rule.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Human resolved the initial-zero contradiction: initial quantity `0` is valid and warns; added stock `0`/negative/malformed is rejected; dose `0`/negative is rejected.
- **Feature Lock boundary affected:** Clarification only; locked scope is unchanged.
- **Material state-change classification:** Business-data mutation and validation contract; no source, dependency, DB or runtime state was changed by this artifact update.
- **Downstream artifacts invalidated:** No Plan/Tasks/code/tests exist; current Spec draft recommendation is replaced. Human Final Review remains pending.
- **Required trace, test, and sync actions:** No command was run; no trace/sync needed until implementation. Implementation must cover initial-zero, invalid additions, invalid dose, and zero warning.
- **Review follow-up:** Human must review this Spec and persist `APPROVED`; only then may it become `APPROVED & LOCKED` and proceed to `/sdd-plan --feature=medicine-inventory` when Architecture Profile gates are satisfied.
## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/medicine-inventory/SPEC.md` version 0.1.2, formal behavior and contract draft.
- **Recommendation:** Review the EARS requirements, quantity/unit invariants, idempotent `alarm-occurrence-id`, zero-stock warning, initial-zero creation rule, invalid zero/negative additions, positive-dose rule, trash/restore lifecycle, shared-instance boundary and deferred work. Keep status `DRAFT` until Human review; do not create Plan or implementation from this draft.
- **Evidence:** Approved Context review (`.sdd/features/medicine-inventory/CONTEXT.md`, Human reviewer Bin, 2026-11-18); Human clarification explicitly accepted the assumptions, deferred v1 performance/concurrency NFRs, specified edge cases, and resolved initial-zero behavior in the latest decision.
- **Risks and assumptions:** Architecture Profile remains `PENDING`; Express, Mongoose, MongoDB Atlas, Zod and exact commands are not approved for Plan/execution by this Spec. Initial quantity `0` is valid at creation and produces the red warning; stock addition `0` and negative/malformed values are invalid; dose `0` or negative is invalid.
- **Alternatives considered:** No framework-specific schema/route or database design was invented; no performance threshold was fabricated; no public authentication model was added to an internal-only v1.
- **Required human decision:** Review and approve/revise this Spec. After `/sdd-review` records `APPROVED`, the Spec lock may be applied by the review route; the next eligible command is `/sdd-plan --feature=medicine-inventory` only when Architecture Profile bindings and exact commands are also approved.

## Human Final Review

- **Status:** APPROVED & LOCKED
- **Decision:** Phê duyệt Spec v0.1.2; initial quantity 0 hợp lệ và hiển thị cảnh báo đỏ; stock addition 0/âm/sai định dạng và dose 0/âm trả 400 Bad Request
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-23T22:47:19+07:00
- **Follow-up:** /sdd-plan --feature=medicine-inventory
