# Báo cáo đánh giá sau code — medicine-inventory T005

- Feature: `medicine-inventory`
- Task: `T005 — Implement Mongoose và MongoDB Atlas adapters`
- Review scope: 4 files trong `src/infra/mongodb/`
- Review status: `PENDING HUMAN REVIEW`
- Execution mode: `direct`
- Runtime identity/enforcement: `UNVERIFIED`
- Frozen contract consumed: `alarm-occurrence-confirmation-v1` v1.0.0 (`FROZEN`)
- Plan: v0.1.0 (`APPROVED`), including Human decision dated 2026-11-25 for transaction strategy and URI source

## Ranh giới thay đổi

T005 thay đổi đúng boundary `src/infra/mongodb/` và không thêm package, migration, live database operation hoặc credential.

Files thuộc scope:

- `src/infra/mongodb/mongoose-connection.ts`
- `src/infra/mongodb/medicine-model.ts`
- `src/infra/mongodb/mongoose-medicine-repository.ts`
- `src/infra/mongodb/alarm-occurrence-consumption-store.ts`

Implementation summary:

- `mongoose-connection.ts` đọc connection URI từ `process.env.MONGODB_URI`, cung cấp `connectMongo()` chỉ khi caller gọi tường minh, và helper mở `ClientSession` transaction khi connection đã sẵn sàng. T005 không gọi `connectMongo()` và không tạo kết nối thật.
- `medicine-model.ts` lưu quantity/dose bằng `Decimal128`, giữ state `active | trash`, và unique medicine id.
- `mongoose-medicine-repository.ts` triển khai `MedicineRepository`; query/save có thể tham gia transaction context hiện tại.
- `alarm-occurrence-consumption-store.ts` tạo unique index trên `alarmOccurrenceId`; trong transaction, kiểm tra duplicate, insert occurrence và gọi apply callback để repository lưu deduction trong cùng transaction. Duplicate-key của occurrence được diễn giải là `duplicate`; lỗi khác propagate.

## Độ phủ yêu cầu

- `REQ-001`: Medicine schema lưu name, quantity, unit, dose, state; repository lưu medicine qua `medicineId`.
- `REQ-004`: Repository persist thay đổi quantity do domain/usecase tính toán; không thay thế quy tắc cộng dồn của domain.
- `REQ-006`: Store gọi apply callback trong transaction để deduction và occurrence record cùng commit/rollback.
- `REQ-007`: Unique index trên `alarmOccurrenceId` cùng transaction check/insert bảo vệ duplicate occurrence; chưa có behavioral/concurrency test.
- `REQ-008`: Store phối hợp callback deduction; clamp zero vẫn thuộc domain. Chưa có integration test chứng minh end-to-end.
- `REQ-009`: Repository lưu state trash cùng các medicine fields.
- `REQ-010`: Repository query trash và persist state restore.
- `REQ-011`: Schema/query không có user/device partition field.
- `NFR-001`: Persistence lưu Decimal128 và usecase/domain giữ quantity invariant; chưa xác minh constraint tại DB thật.
- `NFR-002`: Transaction + unique-index strategy được implement; chưa có test/live Atlas evidence để xác minh runtime atomicity.

## Lệnh đã phê duyệt chính xác và kết quả

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | PASS, exit code 0 | Chạy lại đạt sau khi đổi `MedicineDocument.quantity/dose` sang `Types.Decimal128`; lần đầu báo type mismatch |
| `npx eslint .` | PASS, exit code 0 | Không có lỗi lint |
| `npx vitest run --passWithNoTests` | PASS, exit code 0 | Vitest báo không tìm thấy test files |

Vitest chỉ xác nhận runner có thể chạy; không xác minh adapter, transaction, unique index, concurrency hoặc Decimal128 round-trip behavior.

## Trạng thái lint / audit / trace / sync

- Lint: `PASS` — `npx eslint .` exit code 0.
- Audit: `PENDING HUMAN REVIEW` — report này chờ Human disposition; chưa có security scan command được profile approve.
- Trace: `APPROVED` — `.sdd/reviews/trace-medicine-inventory-t005.md` đã được người đánh giá Bin phê duyệt; khoảng trống test được chấp nhận cho T007 và `/sdd-sync` được hoãn sang tích hợp T006.
- Sync: `DEFERRED TO T006` — T005 consumes frozen occurrence contract without changing producer shape; complete `/sdd-sync` during integration before delivery.
- Post-code review: `APPROVED` — Bin, 2026-11-25.

## Rủi ro tồn dư

1. Chưa có test files; atomicity, duplicate race, rollback, adapter mapping và Decimal128 round-trip chưa có behavioral evidence.
2. Không kết nối Atlas thật trong T005; Replica Set và transaction capability được ghi nhận theo Human confirmation nhưng chưa được runtime-verified.
3. `connectMongo()` có thể kết nối khi caller gọi; composition/configuration safety và không gọi nó ngoài internal deployment boundary cần được xác minh trong T006. T005 không gọi hàm này.
4. Repository chuyển Decimal128 về JavaScript `number` cho domain; precision policy đã được Human chấp thuận ở Plan nhưng các giá trị ngoài ví dụ đã chọn cần được kiểm thử trước delivery.
5. `/sdd-sync` được deferred đến T006 theo dependency/integration sequence; phải hoàn tất trước delivery.
6. Runtime identity/enforcement không có host-controlled claim; giữ `UNVERIFIED`.

## Quyết định cần con người

Human reviewer cần xác nhận một trong các quyết định sau:

- `APPROVED`: T005 implementation và evidence đủ để chấp nhận các gap test/sync đã nêu là downstream work.
- `REVISE`: yêu cầu sửa source/report; nêu rõ phạm vi và điều kiện cần đạt.
- `REJECTED`: không chấp nhận implementation hiện tại; nêu rõ lý do và follow-up.

Khuyến nghị review tập trung vào transaction atomicity boundary, unique occurrence index, Decimal128 representation, secret/connection boundary, việc không kết nối thật/migrate trong T005, và kế hoạch test/sync downstream.

## Khuyến nghị của AI Agent

- Status: `PENDING HUMAN REVIEW`
- Scope: Post-code review cho T005 và 4 adapter files trong `src/infra/mongodb/`.
- Recommendation: Xem xét implementation phù hợp với Mongoose/MongoDB binding đã approve và Human decision được ghi trong Plan. Giữ connection URI trong `process.env.MONGODB_URI`, không kết nối thật hoặc chạy migration trong T005. Chỉ đánh dấu T005 complete sau Human approval, trace disposition và sync-back theo integration sequence.
- Evidence: 4 infra files; `npx tsc --noEmit` PASS sau khi sửa type mismatch; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS nhưng không có test files; contract v1.0.0 FROZEN; Plan v0.1.0 APPROVED.
- Risks and assumptions: Actual Atlas Replica Set chưa runtime-verified; integration/duplicate/concurrency tests chưa có; transaction atomicity được xác định từ source nhưng chưa chứng minh qua test.
- Alternatives considered: Không kết nối Atlas thật; không chạy migration; không thêm in-memory fallback; không đổi shared producer contract; hoãn sync-back đến T006 integration.
- Required human decision: Human owner quyết định `APPROVED`, `REVISE` hoặc `REJECTED`, đồng thời chấp nhận hoặc yêu cầu remediation cho test gap và sync timing.

## Đánh giá cuối cùng của con người

- Status: `APPROVED`
- Decision: Phê duyệt post-code review cho T005 (MongoDB/Mongoose adapters & atomic consumption store)
- Reviewer: Bin
- Reviewed at: 2026-11-25T14:27:21+07:00
- Follow-up: Đánh dấu T005 thành `[x]` trong TASKS.md và chuyển sang T006
