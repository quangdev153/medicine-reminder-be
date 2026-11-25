# Kế hoạch — medicine-inventory

- Version: 0.1.0
- Status: APPROVED
- Feature: `medicine-inventory`
- Specification: `.sdd/features/medicine-inventory/SPEC.md` v0.1.2 — `APPROVED & LOCKED`
- Context: `.sdd/features/medicine-inventory/CONTEXT.md` — `APPROVED`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`
- Methodology Depth: FORMAL
- Risk posture: elevated
- Decision owner: Human project owner — Bin
- Review route: Human review bắt buộc cho persistence/business-data mutation, cross-feature contract idempotent, lifecycle và boundary nội bộ không đăng nhập trước khi thực thi.

## 1. Phương án kiến trúc

Sử dụng Clean Architecture / Hexagonal Architecture với hướng phụ thuộc từ interface đến usecase, từ usecase đến domain và port, và từ adapter infrastructure đến các port mà chúng triển khai.

- `src/domain/` chứa trạng thái medicine, invariant quantity, tính tương thích unit và state transition, không phụ thuộc framework hoặc third-party.
- `src/usecase/` chứa workflow ứng dụng và port cho quản lý medicine, bổ sung tồn, xác nhận đã uống, thùng rác/khôi phục và xử lý alarm occurrence dùng chung.
- `src/interface/` chứa adapter vận chuyển Express, validation request bằng Zod, ánh xạ DTO và error response an toàn. Layer này không truy cập trực tiếp Mongoose.
- `src/infra/` chứa adapter persistence Mongoose và boundary kết nối/cấu hình MongoDB Atlas. Layer này triển khai các port của usecase.
- `src/shared/` chứa error type dùng chung, helper ánh xạ result/error và primitive dùng chung khi thật sự cần cho scope đã khóa.

Thiết kế giữ alarm scheduler bên ngoài feature này. Inventory usecase tiêu thụ contract `alarm-occurrence-id` từ alarm feature và sở hữu invariant mỗi occurrence chỉ trừ tồn tối đa một lần.

## 2. Tham chiếu Architecture Profile và binding đã duyệt

- Runtime: Node.js v22.21.1 — `APPROVED`.
- Ngôn ngữ: TypeScript — `APPROVED`.
- Package manager/quyền ưu tiên version: npm và `package-lock.json` — `APPROVED`.
- Transport: Express — `APPROVED`.
- Persistence: MongoDB Atlas với Mongoose — `APPROVED`.
- Validation: Zod — `APPROVED`.
- Test: Vitest — `APPROVED`.
- Lint: ESLint — `APPROVED`.
- Lệnh typecheck: `npx tsc --noEmit` — `APPROVED`, exit code 0 do Human báo cáo.
- Lệnh lint: `npx eslint .` — `APPROVED`, exit code 0 do Human báo cáo.
- Lệnh test: `npx vitest run --passWithNoTests` — `APPROVED`, exit code 0 do Human báo cáo khi chưa có file test.
- Build: `N/A` trong scope hiện tại chưa triển khai.

Plan không được thêm build command, alarm scheduler, authentication, public access control, expiry tracking, hard delete, audit phức tạp hoặc unit conversion.

## 3. Mapping REQ-to-Component

| Requirement | Component | Layer/path | Luồng và ownership |
| :--- | :--- | :--- | :--- |
| REQ-001 | CreateMedicineUseCase, Medicine aggregate, create schema | domain/usecase/interface | Validate input, create active medicine, persist through port |
| REQ-002 | MedicineInputSchema, quantity/dose value rules | interface/domain | Reject invalid values with 400 mapping and no mutation |
| REQ-003 | ListActiveMedicinesUseCase, zero-warning presenter | usecase/interface | Read active records, expose zero warning |
| REQ-004 | AddStockUseCase, quantity invariant | domain/usecase/infra | Validate compatible positive quantity, add cumulatively, persist |
| REQ-005 | UpdateMedicineUseCase | usecase/domain/interface | Update active metadata with domain validation |
| REQ-006 | ConfirmTakenUseCase, AlarmOccurrencePort | usecase/domain/infra | Validate occurrence, atomically consume occurrence and deduct dose |
| REQ-007 | AlarmOccurrenceConsumptionPort | usecase/infra | Ensure duplicate occurrence succeeds without second deduction |
| REQ-008 | Medicine quantity policy, zero-warning presenter | domain/usecase/interface | Clamp deduction at zero and expose red warning |
| REQ-009 | MoveMedicineToTrashUseCase | usecase/domain/infra | Explicit active-to-trash transition |
| REQ-010 | ListTrash/RestoreUseCase | usecase/domain/interface | View and restore; reject edits while trash |
| REQ-011 | Shared inventory repository boundary | infra/interface | One global instance collection; no user/device partition |
| NFR-001 | Medicine quantity invariant | domain/persistence | Enforce non-negative quantity at domain and persistence boundary |
| NFR-002 | Alarm occurrence consumption | usecase/infra | Atomic check-and-apply or equivalent persistence-safe operation |
| NFR-003 | Unit compatibility policy | domain | Reject incompatible unit arithmetic; no implicit conversion |
| NFR-004 | Safe error mapper | interface/shared | Return sanitized 400 responses without sensitive details |
| NFR-005 | Internal boundary | interface/infra/config | Keep no-login shared-instance behavior; public auth deferred |
| NFR-006 | Deferred performance/concurrency thresholds | plan boundary | Preserve idempotency, do not invent thresholds |
| NFR-007 | Audit boundary | plan boundary | No complex audit implementation in this scope |

## 4. Component và ownership file

### Domain

- `src/domain/medicine.ts`: entity/aggregate medicine và các state transition active/trash.
- `src/domain/medicine-unit.ts`: kiểu unit được phép và policy tương thích cho `viên`, `gói`, `ml`, `tuýp`.
- `src/domain/quantity.ts`: validation decimal dương, trạng thái quantity zero, phép tính không âm và clamp.
- `src/domain/domain-error.ts`: lỗi domain an toàn cho validation/state, không phụ thuộc transport.

### Usecase

- `src/usecase/create-medicine.ts`: tạo medicine active; initial quantity zero hợp lệ, dose phải dương.
- `src/usecase/list-active-medicines.ts`: trả medicine active và zero-warning state.
- `src/usecase/add-medicine-stock.ts`: cộng dồn quantity tương thích và strictly positive.
- `src/usecase/update-medicine.ts`: chỉ cập nhật metadata medicine active.
- `src/usecase/confirm-medicine-taken.ts`: consume alarm occurrence và trừ đúng một lần.
- `src/usecase/list-trash-medicines.ts`: đọc bản ghi trong thùng rác.
- `src/usecase/restore-medicine.ts`: khôi phục field đã giữ lại và cho phép trùng tên.
- `src/usecase/move-medicine-to-trash.ts`: chuyển active sang trash theo thao tác explicit.
- `src/usecase/medicine-repository.ts`: persistence port cho medicine.
- `src/usecase/alarm-occurrence-consumption.ts`: port/contract cho consume occurrence idempotent.

### Interface

- `src/interface/http/medicine-routes.ts`: ghép Express route cho behavior inventory đã khóa.
- `src/interface/http/medicine-controller.ts`: ánh xạ request DTO vào usecase; không truy cập database trực tiếp.
- `src/interface/http/medicine-schemas.ts`: Zod schema cho request boundary.
- `src/interface/http/error-mapper.ts`: ánh xạ domain/application error thành response 400 đã sanitize.
- `src/interface/http/medicine-presenter.ts`: trả record active/trash và zero-warning state.

### Infrastructure

- `src/infra/mongodb/mongoose-connection.ts`: boundary kết nối MongoDB Atlas; URI được đọc từ `process.env.MONGODB_URI`, không ghi credential trong source và không kết nối thật trong T005.
- `src/infra/mongodb/medicine-model.ts`: Mongoose persistence model sau task implementation đã được duyệt.
- `src/infra/mongodb/mongoose-medicine-repository.ts`: medicine repository adapter.
- `src/infra/mongodb/alarm-occurrence-consumption-store.ts`: persistence adapter cho idempotency occurrence.

### Shared

- `src/shared/index.ts`: giữ entry point shared hiện có.
- `src/shared/application-error.ts`: primitive error an toàn dùng chung nếu cần ở boundary interface/usecase.

Các path trên là ownership target của Plan, chưa phải file được tạo trong bước lập kế hoạch.

## 5. Data Flow

### Create medicine — REQ-001, REQ-002, REQ-003

1. Client sends medicine name, initial quantity, unit and fixed dose to the Express adapter.
2. Zod validates shape and numeric input at the interface boundary.
3. CreateMedicineUseCase applies domain rules: initial quantity may be zero; dose must be positive; unit must be allowed.
4. Medicine aggregate creates `active` state and zero-warning state when quantity is zero.
5. MedicineRepository persists the record through Mongoose to MongoDB Atlas.
6. Presenter returns the medicine and warning state.

State-change category: persistence schema/business-data mutation. Human checkpoint required before implementation execution and before any live data/schema mutation.

### Add stock — REQ-004

1. Client sends medicine reference and added quantity.
2. Zod and domain quantity policy reject zero, negative, malformed or incompatible values.
3. AddStockUseCase loads active medicine through the repository port.
4. Domain adds the positive quantity without replacing current quantity.
5. Repository persists the new quantity and presenter returns the result.

State-change category: business-data mutation. No mutation occurs on validation failure.

### Update metadata — REQ-005

1. Client sends active medicine reference and allowed metadata changes.
2. Interface validates shape; usecase verifies active state and domain constraints.
3. Domain updates name/unit/dose while preserving quantity unless an explicitly supported update contract says otherwise.
4. Repository persists and presenter returns the active record.

State-change category: business-data mutation. Editing trash is rejected before persistence.

### Confirm taken — REQ-006, REQ-007, REQ-008, NFR-002

1. Alarm feature sends medicine reference and `alarm-occurrence-id` to the inventory transport/usecase boundary.
2. Interface validates the occurrence identifier and request shape.
3. ConfirmTakenUseCase verifies the medicine exists and is active.
4. The occurrence consumption port atomically checks whether the identifier was already consumed and coordinates one deduction only.
5. On first valid occurrence, domain computes `max(0, quantity - dose)`; on duplicate, the usecase returns success without a second deduction.
6. When quantity reaches zero, presenter exposes the red warning.

State-change category: persistence schema/business-data mutation plus shared/public contract with the alarm feature. Human checkpoint and post-code review are required. Atomicity uses a Mongoose `ClientSession` transaction and a unique index on `alarmOccurrenceId` in the consumption store; T005 does not connect to a live database or run migrations.

### Trash and restore — REQ-009, REQ-010

1. Client requests explicit Xóa/Ngưng uống or restore.
2. Usecase verifies current state and applies active-to-trash or trash-to-active transition.
3. Trash list returns read-only records; edit requests against trash are rejected.
4. Restore retains record fields and allows duplicate names.
5. Repository persists state and presenter returns the resulting list/record.

State-change category: business-data mutation and persistence lifecycle change. Human checkpoint is required; no hard delete is planned.

## 6. Shared-contract Impact

### Contract: alarm-occurrence-confirmation-v1

- Version: 1.0.0
- Status: FROZEN
- Producer: Alarm feature
- Consumers: `ConfirmTakenUseCase` and inventory transport boundary
- Owner: Human project owner — Bin, with alarm feature owner responsible for producer semantics
- Shape and semantics: A unique `alarm-occurrence-id` identifies one concrete occurrence for one medicine; a repeated request for the same identifier is successful and has no additional stock effect.
- Compatibility: compatible; producer phải cung cấp stable `alarm-occurrence-id` trước integration.
- Persistence/atomicity decision (Human-approved 2026-11-25): MongoDB Atlas cluster chạy mặc định dạng Replica Set và hỗ trợ multi-document transaction. T005 dùng Mongoose `ClientSession` transaction kết hợp unique index trên `alarmOccurrenceId` trong consumption store để đảm bảo mỗi occurrence chỉ áp dụng một lần trừ tồn. Connection URI chỉ đọc từ `process.env.MONGODB_URI`; không hardcode credential/secret, không chạy migration và không kết nối thật trong T005.
- Linked requirements/tasks: REQ-006, REQ-007, REQ-008, NFR-002, T001, T003, T005, T006, T007, T009
- Review and execution evidence: Human checkpoint Bin 2026-11-24 cho contract; xác nhận persistence/atomicity Bin 2026-11-25; Spec v0.1.2 `APPROVED & LOCKED`; Plan remains `APPROVED`.
- Last sync: 2026-11-25 — synchronized Plan contract state with `.sdd/shared_context.md`; atomicity and connection boundary confirmed for T005.
- Unresolved decision: none for stable occurrence identity, replica-set transaction assumption, Mongoose ClientSession + unique-index strategy, or URI source; verify cluster configuration before any future real connection, which is out of scope for T005.

Shared-contract change requires producer/consumer review and sync-back before delivery. The inventory Plan does not plan alarm scheduling or number-of-doses-per-day behavior.

## 7. State-Change and Checkpoint Matrix

| Flow | State category | Human checkpoint | Post-code review |
| :--- | :--- | :--- | :--- |
| Create medicine | persistence schema/business-data mutation | Required before execution | Required |
| Add stock | business-data mutation | Required before execution | Required |
| Update active metadata | business-data mutation | Required before execution | Required |
| Confirm taken | business-data mutation + shared contract | Required before execution and contract sync | Required |
| Move to trash | persistence/business-data mutation | Required before execution | Required |
| Restore from trash | persistence/business-data mutation | Required before execution | Required |
| Read active/trash lists | none | N/A | N/A |
| Invalid input/error response | none if rejected before mutation | N/A | N/A |
| Public exposure/authentication | deferred permission/runtime change | Out of scope | N/A |

Human checkpoint for T005 is APPROVED on 2026-11-25: use Replica Set transaction + unique occurrence index; read URI only from `process.env.MONGODB_URI`; no live connection or migration during implementation.

## 8. Consistency Map

| Requirement | Plan component | Expected task | Exact verification | Trace/test evidence | Sync/post-code |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001/002 | domain + create usecase + Zod schema | Create and validate medicine | `npx vitest run --passWithNoTests` | Unit tests for zero initial quantity, positive dose and invalid values | `/sdd-sync` if shared contract changes; post-code review required |
| REQ-003 | list usecase + presenter | List active and zero warning | `npx vitest run --passWithNoTests` | Unit/adapter tests for zero warning | no shared sync; post-code review if code changes |
| REQ-004 | add-stock usecase + repository | Cumulative stock update | `npx vitest run --passWithNoTests` | Unit/integration evidence for addition and rejection | post-code review required |
| REQ-005 | update usecase | Active metadata update and trash rejection | `npx vitest run --passWithNoTests` | Unit tests for state boundary | post-code review required |
| REQ-006/008 | confirm usecase + domain | Deduct/clamp and warning | `npx vitest run --passWithNoTests` | Unit/integration tests for insufficient/zero stock | post-code review + contract sync if producer shape changes |
| REQ-007/NFR-002 | occurrence port/store | Idempotent duplicate handling | `npx vitest run --passWithNoTests` | Concurrency/duplicate behavior tests; performance thresholds deferred | shared contract review and `/sdd-sync`; post-code review required |
| REQ-009/010 | trash/restore usecases + repository | Lifecycle and read-only trash | `npx vitest run --passWithNoTests` | Unit/integration tests for transitions and duplicate names | post-code review required |
| REQ-011/NFR-005 | repository/interface boundary | Shared global instance behavior | `npx vitest run --passWithNoTests` | Integration evidence for no partitioning | security/public review if scope changes |
| NFR-003/004 | domain + error mapper | Unit/error contract | `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests` | Type/lint/unit evidence | post-code review required |

The approved commands are repository checks; they do not authorize deployment or database mutation. Build remains `N/A`.

## 9. Dependencies and Implementation Order

1. Confirm Plan approval and execution checkpoint; no code before persisted approval/grant.
2. Freeze the alarm-occurrence-confirmation-v1 producer/consumer contract and record `/sdd-sync` decision.
3. Implement domain value rules and medicine state transitions without third-party imports.
4. Implement usecase ports and workflows against domain abstractions.
5. Implement Zod interface schemas, Express controllers/routes and safe error mapping.
6. Implement Mongoose models/repositories and MongoDB Atlas configuration boundary; use only `process.env.MONGODB_URI`, with no hardcoded credentials, real connection or migration in T005. Use Mongoose `ClientSession` transaction plus a unique index on `alarmOccurrenceId` for atomic consumption.
7. Add tests for domain, usecase, adapter and idempotency behavior under the approved test command.
8. Run the three approved verification commands, then complete post-code review and trace/sync evidence.

Dependency constraints: interface depends on usecases; usecases depend on domain/ports; infrastructure implements ports; domain must not import Express, Mongoose, Zod or other adapters.

## 10. Risks and Mitigations

- **Idempotency race:** Two requests with the same occurrence could both deduct. Mitigation: use the Human-approved Mongoose `ClientSession` transaction and unique index on `alarmOccurrenceId`; test duplicate and concurrent attempts.
- **MongoDB connection boundary:** T005 reads the URI only from `process.env.MONGODB_URI`; do not hardcode credentials, establish a real connection or run migrations during T005. The Replica Set assumption must be verified before any future real connection/transaction operation.
- **Unit/decimal mismatch:** Floating-point or incompatible units could corrupt quantity. Mitigation: centralize quantity/unit policy in domain, preserve decimal representation deliberately, reject incompatible arithmetic and test 0.5 and other supported decimals.
- **Shared no-login exposure:** Any caller on the internal instance can observe/mutate the global inventory. Mitigation: keep public deployment out of scope and require a new security/authorization review before exposure.
- **Trash lifecycle mutation:** Editing or confirming a trash medicine could violate lifecycle rules. Mitigation: state checks in usecases plus adapter tests for edit/confirm rejection.
- **Persistence migration risk:** Mongoose schema changes could affect business data. Mitigation: no migration in this Plan; require backup evidence, rollback plan and Human checkpoint before any future migration.
- **Alarm contract drift:** Producer may not provide stable occurrence identity. Mitigation: freeze contract before implementation and block integration if the required identifier is unavailable.

## 11. Questions for Human reviewer

### Q1: Alarm occurrence producer contract
- **Điều chưa rõ:** Spec requires `alarm-occurrence-id`, but the alarm feature is outside this Plan and its payload/lifecycle is not yet defined.
- **Human decision:** Approved — alarm feature will provide a stable unique identifier per concrete occurrence.
- **Assumption hiện tại:** Alarm feature supplies a stable unique identifier per concrete occurrence and a medicine reference; inventory rejects missing identifiers.
- **Ảnh hưởng nếu assumption sai:** Confirm-taken interface, idempotency store and cross-feature integration change.
- **Câu hỏi cụ thể:** Resolved by Human approval; stable `alarm-occurrence-id` is mandatory before integration.

### Q2: Decimal representation
- **Điều chưa rõ:** Spec allows decimal values including `0.5` but does not select a storage representation or precision/scale.
- **Human decision:** Approved — implementation may choose the representation when it preserves exact values such as `0.5` and does not change the business contract.
- **Assumption hiện tại:** Domain owns decimal arithmetic policy and persistence uses a representation that preserves required values; exact Mongoose/MongoDB representation is selected in implementation review.
- **Ảnh hưởng nếu assumption sai:** Quantity arithmetic, schema, validation and migration behavior change.
- **Câu hỏi cụ thể:** Resolved by Human approval; preserve exact decimal business values.

### Q3: Mongoose/MongoDB atomicity mechanism
- **Điều chưa rõ:** Spec requires at-most-one deduction but does not choose transaction, unique key or conditional update mechanism.
- **Human decision:** Approved — use MongoDB Atlas Replica Set transactions with Mongoose `ClientSession` and a unique index on `alarmOccurrenceId` in the consumption store; URI from `process.env.MONGODB_URI`; no real connection or migration during T005.
- **Assumption hiện tại:** The target Atlas cluster is configured as a Replica Set supporting multi-document transactions; verify before any future real connection. T005 implements the approved transaction + unique-index strategy without connecting to Atlas.
- **Ảnh hưởng nếu assumption sai:** Transaction execution would not work on a deployment that does not satisfy the Replica Set prerequisite; this must be resolved before any live use.
- **Câu hỏi cụ thể:** Resolved by Human approval on 2026-11-25; no further decision is required for T005 implementation boundary.

## 12. Definition of Done

- [ ] Domain/usecase/interface/infra boundaries follow ARCH-01.
- [ ] Every locked REQ-XXX has a component, flow and expected task.
- [ ] Quantity, unit, zero warning, trash lifecycle and idempotency state changes have checkpoints.
- [ ] Alarm occurrence contract has owner, compatibility and sync-back decision.
- [ ] No deferred scope is included in implementation tasks.
- [ ] Exact approved verification commands are recorded and used only after task approval.
- [ ] At least three technical risks have mitigations.
- [ ] Human questions are surfaced without silently deciding implementation details.
- [ ] Human Final Review is `PENDING`; this Plan does not grant execution authority.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/medicine-inventory/PLAN.md` v0.1.0 — locked inventory behavior and Clean Architecture implementation boundary.
- **Recommendation:** Plan is approved for downstream task decomposition. Keep the alarm-occurrence shared contract, exact decimal preservation and atomic idempotency invariant within the approved implementation boundary. Keep deferred alarm scheduling, public access, expiry, hard delete, audit and build out of scope.
- **Evidence:** Context `APPROVED`; Spec v0.1.2 `APPROVED & LOCKED`; Architecture Profile v1.0.0 `APPROVED`; approved bindings and exact verification commands are recorded in `.sdd/architecture-profile.md`.
- **Risks and assumptions:** Alarm producer contract is frozen v1.0.0; decimal persistence representation remains constrained to preserve exact values. Human confirmed the Atlas Replica Set/transaction assumption and selected Mongoose `ClientSession` + unique-index atomicity; `process.env.MONGODB_URI` is the connection source. No live connection or migration is allowed in T005.
- **Alternatives considered:** No direct DB access from Express, no framework-specific domain model, no invented build command, no authentication/public exposure and no fallback idempotency key. Atomicity mechanism is explicitly selected as the approved transaction plus unique-index strategy.
- **Required human decision:** Plan remains `APPROVED`; Human confirmed T005 connection and atomicity assumptions on 2026-11-25. Verify the actual cluster configuration before any future live connection; this confirmation does not authorize connecting or migrating in T005.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt PLAN.md. Q1: Đồng ý, alarm feature sẽ cung cấp stable alarm-occurrence-id. Q2: Đồng ý để implementation tự chọn cách biểu diễn số thập phân miễn bảo toàn chính xác giá trị như 0.5 và giữ nguyên business contract. Q3: Đồng ý để implementation chọn cơ chế atomicity cho idempotency sau khi kiểm tra cấu hình MongoDB Atlas.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-24T00:04:47+07:00
- **Follow-up:** /sdd-tasks --feature=medicine-inventory
