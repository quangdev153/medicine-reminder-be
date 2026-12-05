# Báo cáo đánh giá sau code — medicine-inventory T003

- Feature: `medicine-inventory`
- Task: `T003 — Implement inventory usecases và ports`
- Review scope: 10 files trong `src/usecase/`
- Review status: `PENDING HUMAN REVIEW`
- Execution mode: `direct`
- Runtime identity/enforcement: `UNVERIFIED`
- Frozen contract consumed: `alarm-occurrence-confirmation-v1` v1.0.0

## Ranh giới thay đổi

T003 thay đổi đúng boundary `src/usecase/` và không mở rộng sang interface, infrastructure, package hoặc configuration.

Files thuộc scope:

- `src/usecase/medicine-repository.ts`
- `src/usecase/alarm-occurrence-consumption.ts`
- `src/usecase/create-medicine.ts`
- `src/usecase/list-active-medicines.ts`
- `src/usecase/add-medicine-stock.ts`
- `src/usecase/update-medicine.ts`
- `src/usecase/confirm-medicine-taken.ts`
- `src/usecase/move-medicine-to-trash.ts`
- `src/usecase/list-trash-medicines.ts`
- `src/usecase/restore-medicine.ts`

Các usecase chỉ phụ thuộc vào domain và ports. Không có truy cập trực tiếp Express, Mongoose, MongoDB, Zod hoặc database. `AlarmOccurrenceConsumption` giữ semantics idempotency theo stable `alarm-occurrence-id`; cơ chế atomic check–apply–record thuộc adapter persistence ở task sau.

## Độ phủ yêu cầu

- `REQ-001`: `CreateMedicineUseCase` tạo medicine active qua `Medicine.create` và lưu qua `MedicineRepository`.
- `REQ-002`: validation name, unit, quantity và dose được ủy quyền cho domain; lỗi xảy ra trước khi repository save.
- `REQ-003`: `ListActiveMedicinesUseCase` trả về toàn bộ medicine active, bao gồm quantity bằng zero và `needsRestockWarning` từ domain.
- `REQ-004`: `AddMedicineStockUseCase` kiểm tra medicine tồn tại, kiểm tra unit tương thích và gọi domain cộng tồn dương theo cách cumulative.
- `REQ-005`: `UpdateMedicineUseCase` cập nhật metadata qua domain; domain từ chối medicine trong trash và unit không tương thích.
- `REQ-006`: `ConfirmMedicineTakenUseCase` xác nhận occurrence hợp lệ và gọi domain trừ dose cho medicine active.
- `REQ-007`: `AlarmOccurrenceConsumption.consumeOnce` định nghĩa hợp đồng duplicate occurrence trả về `duplicate` mà không chạy apply.
- `REQ-008`: domain `confirmTaken` clamp quantity về zero; usecase không bỏ qua warning state.
- `REQ-009`: `MoveMedicineToTrashUseCase` chỉ chuyển medicine active vào trash và từ chối bản ghi không tồn tại hoặc đã ở trash.
- `REQ-010`: `ListTrashMedicinesUseCase` đọc trash; `RestoreMedicineUseCase` chỉ restore bản ghi đang ở trash và giữ nguyên fields.
- `REQ-011`: `MedicineRepository` là port cho một inventory dùng chung, không thêm user/device partition.

Non-functional coverage:

- `NFR-001`: quantity invariant được thực thi bởi domain và usecase không bypass domain.
- `NFR-002`: idempotency contract được biểu diễn qua `AlarmOccurrenceConsumption`; atomic persistence implementation còn thuộc T005.
- `NFR-003`: add-stock kiểm tra unit trước mutation; domain bảo vệ unit và quantity rules.
- `NFR-004`: usecase dùng `DomainError` an toàn, không expose stack trace hoặc provider detail; HTTP mapping thuộc T004.
- `NFR-005`: không thêm authentication, authorization hoặc user/device partition; giữ boundary internal shared instance.

## Lệnh đã phê duyệt chính xác và kết quả

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | PASS, exit code 0 | Không có output lỗi typecheck |
| `npx eslint .` | PASS, exit code 0 | Không có output lỗi lint |
| `npx vitest run --passWithNoTests` | PASS, exit code 0 | Vitest chạy thành công nhưng báo không tìm thấy test files |

Vitest hiện chỉ xác nhận test runner có thể chạy; chưa chứng minh behavior vì chưa có test files.

## Trạng thái lint / audit / trace / sync

- Lint: `PASS` — `npx eslint .` exit code 0.
- Audit: `PENDING HUMAN REVIEW` — post-code review này đang chờ quyết định Human; chưa có security/audit finding độc lập.
- Trace: `APPLIED` — trace report `.sdd/reviews/trace-medicine-inventory-t003.md` đã được Human reviewer Bin `APPROVED`; các gap test và cross-layer trace được chấp nhận là downstream coverage items.
- Sync: `NOT APPLICABLE` cho việc mutate producer contract trong T003; T003 chỉ consume frozen contract. `/sdd-sync` vẫn cần xem xét sau integration theo TASKS.md.
- Post-code review: `PENDING HUMAN REVIEW`.

## Rủi ro tồn dư

1. `AlarmOccurrenceConsumption` chỉ là port. At-most-one deduction chưa được bảo đảm ở usecase nếu adapter không thực hiện check–apply–record một cách atomic; cần được triển khai và kiểm thử trong T005/T007.
2. Chưa có test files, nên chưa có evidence hành vi cho duplicate confirmation, concurrent confirmation, decimal `0.5`, cumulative stock, zero warning hoặc trash lifecycle.
3. Safe HTTP error mapping và request validation chưa nằm trong T003; cần hoàn tất trong T004.
4. Repository adapter chưa được triển khai, nên chưa có evidence persistence hoặc shared global inventory runtime.
5. T003 chưa thay đổi contract producer; integration phải tiếp tục dùng stable `alarm-occurrence-id` theo contract v1.0.0.

## Quyết định cần con người

Human reviewer cần xác nhận một trong các quyết định sau:

- `APPROVED`: T003 implementation và evidence đủ để chuyển task sang hoàn tất sau khi cập nhật task state theo governance.
- `REVISE`: yêu cầu sửa source/report; nêu rõ phạm vi và điều kiện cần đạt.
- `REJECTED`: không chấp nhận implementation hiện tại; nêu rõ lý do và follow-up.

Khuyến nghị Human review tập trung vào idempotency boundary, state lifecycle, dependency direction, và việc validation hiện chưa có behavioral test coverage.

## Khuyến nghị của AI Agent

- Status: `PENDING HUMAN REVIEW`
- Scope: Post-code review cho T003 và 10 file trong `src/usecase/`.
- Recommendation: Xem xét implementation phù hợp với Clean Architecture và locked Spec trong boundary T003; giữ `AlarmOccurrenceConsumption` là port technology-neutral và không coi interface port là bằng chứng atomicity cho đến khi T005 triển khai adapter. Chỉ đánh dấu T003 hoàn tất sau khi Human review report này và các evidence trace/sync cần thiết được ghi nhận.
- Evidence: 10 file usecase/port; `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS nhưng không có test files.
- Risks and assumptions: Atomic idempotency, persistence behavior, HTTP-safe error mapping và behavioral test coverage thuộc downstream tasks; T003 không tự thêm framework hoặc adapter.
- Alternatives considered: Không đưa Mongoose/Express/Zod vào usecase; không dùng in-memory idempotency fallback; không tự thêm authentication hoặc user partition.
- Required human decision: Human owner quyết định `APPROVED`, `REVISE` hoặc `REJECTED` cho post-code review.

## Đánh giá cuối cùng của con người

- Status: `APPROVED`
- Decision: Phê duyệt post-code review cho T003 (usecase & ports)
- Reviewer: Bin
- Reviewed at: 2026-11-25T01:06:37+07:00
- Follow-up: Đánh dấu T003 hoàn thành [x] trong TASKS.md và chuyển sang T004
