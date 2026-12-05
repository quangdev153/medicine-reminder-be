# Báo cáo đánh giá sau code — medicine-inventory T004

- Feature: `medicine-inventory`
- Task: `T004 — Implement Express và Zod interface`
- Review scope: 5 files trong `src/interface/http/`
- Review status: `PENDING HUMAN REVIEW`
- Execution mode: `direct`
- Runtime identity/enforcement: `UNVERIFIED`
- Frozen contract consumed: `alarm-occurrence-confirmation-v1` v1.0.0

## Ranh giới thay đổi

T004 thay đổi đúng boundary `src/interface/http/` và không mở rộng sang domain, usecase, infrastructure, package hoặc runtime configuration.

Files thuộc scope:

- `src/interface/http/medicine-schemas.ts`
- `src/interface/http/medicine-controller.ts`
- `src/interface/http/medicine-routes.ts`
- `src/interface/http/medicine-presenter.ts`
- `src/interface/http/error-mapper.ts`

Implementation gồm:

- Zod schemas cho create, add stock, update, confirm-taken và medicine id.
- Express controller mapping request DTO vào usecase T003.
- Routes cho active list, trash list, create, stock, update, confirm-taken, move-to-trash và restore.
- Presenter expose medicine fields và `needsRestockWarning`.
- Error mapper chuyển Zod/domain validation errors thành HTTP 400 an toàn; lỗi không xác định thành HTTP 500 không lộ stack trace/provider detail.

Interface giữ boundary internal shared instance và không thêm authentication, user/device partition hoặc public access control.

## Độ phủ yêu cầu

- `REQ-001`: `medicine-schemas.ts` kiểm tra name, quantity, unit và dose; controller create gọi `CreateMedicineUseCase`.
- `REQ-002`: schema từ chối name rỗng, quantity âm/không hữu hạn và dose không dương; `error-mapper.ts` map lỗi validation thành 400.
- `REQ-003`: route GET active gọi `ListActiveMedicinesUseCase`; presenter expose `needsRestockWarning` cho quantity bằng zero.
- `REQ-004`: schema yêu cầu amount dương và unit; controller add stock chuyển input tới `AddMedicineStockUseCase`.
- `REQ-005`: schema update kiểm tra name, unit và dose; controller gọi `UpdateMedicineUseCase`.
- `REQ-006`: confirm-taken route nhận medicine id và `alarmOccurrenceId`; controller gọi `ConfirmMedicineTakenUseCase`.
- `REQ-007`: interface giữ nguyên stable `alarmOccurrenceId` và không tạo fallback idempotency key.
- `REQ-008`: presenter expose warning state sau khi usecase/domain clamp quantity về zero.
- `REQ-009`: route move-to-trash gọi `MoveMedicineToTrashUseCase`.
- `REQ-010`: route list-trash và restore gọi các usecase tương ứng; không tạo edit route cho trash riêng.
- `REQ-011`: routes không nhận hoặc partition theo user/device, giữ shared-instance boundary.

Non-functional coverage:

- `NFR-001`: interface chỉ nhận quantity hợp lệ; invariant cuối cùng vẫn thuộc domain/persistence.
- `NFR-002`: interface truyền occurrence id ổn định tới usecase/port, không tự xử lý idempotency.
- `NFR-003`: schema yêu cầu unit trong request; compatibility với medicine unit thuộc usecase/domain.
- `NFR-004`: error mapper không trả stack trace, secret hoặc provider/driver detail.
- `NFR-005`: không thêm authentication hoặc multi-user separation; route là internal boundary theo locked scope.

## Lệnh đã phê duyệt chính xác và kết quả

| Command | Result | Evidence |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | PASS, exit code 0 | Không có output lỗi typecheck |
| `npx eslint .` | PASS, exit code 0 sau khi sửa lỗi | Lần đầu phát hiện unused `_next` tại `error-mapper.ts`; đã sửa trong boundary và chạy lại đạt |
| `npx vitest run --passWithNoTests` | PASS, exit code 0 | Vitest chạy thành công nhưng báo không tìm thấy test files |

Vitest hiện chỉ xác nhận test runner có thể chạy; chưa chứng minh behavior HTTP vì chưa có test files.

## Trạng thái lint / audit / trace / sync

- Lint: `PASS` — `npx eslint .` đạt sau khi sửa lỗi unused parameter.
- Audit: `PENDING HUMAN REVIEW` — report đang chờ quyết định Human; chưa có audit finding độc lập.
- Trace: `PENDING` — T004 source đã triển khai theo requirement mapping, nhưng persisted `/sdd-trace` cho T004 chưa được chạy.
- Sync: `NOT APPLICABLE` cho producer contract trong T004; interface chỉ consume `alarm-occurrence-id` theo contract frozen và không thay đổi producer shape. `/sdd-sync` cần xem xét ở integration nếu phát hiện drift.
- Post-code review: `PENDING HUMAN REVIEW`.

## Rủi ro tồn dư

1. `tests/` chưa có test files; route status, request validation, safe errors, presenter output và controller mapping chưa có behavioral evidence.
2. Error mapper trả HTTP 500 cho lỗi không xác định, nhưng chưa có integration test chứng minh response không lộ thông tin nhạy cảm.
3. Các route được tạo trong `createMedicineRoutes` nhưng việc mount vào application composition root thuộc task sau; runtime exposure chưa được integration verify.
4. Atomic idempotency và persistence behavior vẫn thuộc T005; interface chỉ chuyển stable `alarmOccurrenceId`.
5. No-login internal boundary là product decision, không phải authentication mechanism; public deployment vẫn deferred.
6. `request_id` và `timestamp` chưa được thêm vào response error vì exact transport error schema chưa được triển khai trong scope hiện tại; cần đối chiếu khi hoàn thiện interface contract/integration.

## Quyết định cần con người

Human reviewer cần xác nhận một trong các quyết định sau:

- `APPROVED`: T004 implementation và evidence đủ để chuyển task sang hoàn tất sau khi trace disposition được ghi nhận.
- `REVISE`: yêu cầu sửa source/report; nêu rõ phạm vi và điều kiện cần đạt.
- `REJECTED`: không chấp nhận implementation hiện tại; nêu rõ lý do và follow-up.

Khuyến nghị Human review tập trung vào safe 400 error contract, no-login internal boundary, route/controller mapping và việc chưa có behavioral tests.

## Khuyến nghị của AI Agent

- Status: `PENDING HUMAN REVIEW`
- Scope: Post-code review cho T004 và 5 file trong `src/interface/http/`.
- Recommendation: Xem xét implementation phù hợp với boundary Express/Zod đã approved và locked inventory requirements. Giữ interface không chứa persistence access, không thêm authentication/public exposure, và không tự xử lý atomic idempotency. Chỉ đánh dấu T004 hoàn tất sau khi Human review report này và trace disposition được ghi nhận.
- Evidence: 5 file interface; `npx tsc --noEmit` PASS; `npx eslint .` PASS sau một lần sửa lỗi lint; `npx vitest run --passWithNoTests` PASS nhưng không có test files.
- Risks and assumptions: Behavioral HTTP tests, composition mount, persistence atomicity và full integration error contract thuộc downstream tasks; no-login behavior chỉ áp dụng cho internal instance theo Spec.
- Alternatives considered: Không truy cập repository trực tiếp từ controller; không thêm framework/package; không thêm authentication; không tạo fallback idempotency key; không coi no-tests run là behavior evidence.
- Required human decision: Human owner quyết định `APPROVED`, `REVISE` hoặc `REJECTED` cho post-code review.

## Đánh giá cuối cùng của con người

- Status: `APPROVED`
- Decision: Phê duyệt post-code review cho T004 (Express và Zod interface)
- Reviewer: Bin
- Reviewed at: 2026-11-25T12:29:30+07:00
- Follow-up: Chạy `/sdd-trace` cho T004, sau đó đánh dấu T004 hoàn thành `[x]` trong TASKS.md nếu trace được chấp nhận
