# Báo cáo truy vết yêu cầu — medicine-inventory T004

- Tính năng: `medicine-inventory`
- Phạm vi: T004; `REQ-001`–`REQ-011`, `NFR-004`–`NFR-005`, 5 file trong `src/interface/http/`
- Spec: v0.1.2 (`APPROVED & LOCKED`)
- Plan: v0.1.0 (`APPROVED`)
- Task: T004 hiện `[ ]`; báo cáo post-code đã được con người đánh giá `APPROVED`
- Shared contract: `alarm-occurrence-confirmation-v1` v1.0.0 (`FROZEN`)

## Ma trận truy vết yêu cầu

| Yêu cầu | Phiên bản Spec | Thành phần Plan | Task ID | Vị trí code | Trạng thái test | Độ phủ/Nhất quán |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-001` | v0.1.2 | Schema create, controller, presenter | T004 | `medicine-schemas.ts:10-15`; `medicine-controller.ts:32-35` | MISSING TEST | Validation request và mapping create có mặt; không có test hành vi HTTP |
| `REQ-002` | v0.1.2 | Validation Zod, error mapper | T004 | `medicine-schemas.ts:3-15`; `error-mapper.ts:6-11` | MISSING TEST | Đầu vào không hợp lệ được ánh xạ thành 400 qua boundary handler; không có bằng chứng test |
| `REQ-003` | v0.1.2 | Danh sách active, presenter cảnh báo 0 | T004 | `medicine-controller.ts:38-41`; `medicine-presenter.ts:12-21` | MISSING TEST | Danh sách active và trường cảnh báo được phơi bày; không có test HTTP |
| `REQ-004` | v0.1.2 | Schema/controller bổ sung tồn | T004 | `medicine-schemas.ts:17-20`; `medicine-controller.ts:43-47` | MISSING TEST | Số lượng dương và đơn vị được validate và truyền cho usecase; không có test HTTP |
| `REQ-005` | v0.1.2 | Schema/controller cập nhật | T004 | `medicine-schemas.ts:22-26`; `medicine-controller.ts:50-54` | MISSING TEST | Mapping cập nhật metadata có mặt; không có test HTTP |
| `REQ-006` | v0.1.2 | Controller confirm-taken | T004 | `medicine-schemas.ts:28-30`; `medicine-controller.ts:57-65` | MISSING TEST | Occurrence id ổn định được truyền cho usecase T003; không có test HTTP |
| `REQ-007` | v0.1.2 | Ranh giới confirm-taken | T004 | `medicine-controller.ts:59-63` | MISSING TEST | Không thêm khóa idempotency fallback; hành vi nguyên tử vẫn ở downstream |
| `REQ-008` | v0.1.2 | Trường cảnh báo của presenter | T004 | `medicine-presenter.ts:20` | MISSING TEST | Trường cảnh báo được phơi bày; không có test HTTP |
| `REQ-009` | v0.1.2 | Route/controller thùng rác | T004 | `medicine-routes.ts:14`; `medicine-controller.ts:67-71` | MISSING TEST | Chuyển trạng thái thùng rác tường minh được ánh xạ; không có test HTTP |
| `REQ-010` | v0.1.2 | Route xem/khôi phục thùng rác | T004 | `medicine-routes.ts:10,15`; `medicine-controller.ts:73-82` | MISSING TEST | Mapping xem và khôi phục có mặt; không có test HTTP |
| `REQ-011` | v0.1.2 | Ranh giới interface instance dùng chung nội bộ | T004 | `medicine-routes.ts:3-18` | MISSING TEST | Không thêm phân vùng người dùng/thiết bị hay auth; composition/runtime chưa được kiểm chứng |
| `NFR-004` | v0.1.2 | Error mapper an toàn | T004 | `error-mapper.ts:4-18` | MISSING TEST | Lỗi validation/domain đã biết trả 400 an toàn; không có test response |
| `NFR-005` | v0.1.2 | Ranh giới nội bộ không đăng nhập | T004 | `medicine-routes.ts:3-18` | MISSING TEST | Không thêm xác thực theo đặc tả; phơi bày công khai vẫn được hoãn |

## Bằng chứng kiểm chứng và thực thi

- Phụ thuộc T003: `COMPLETED`.
- Checkpoint T004 của con người: `APPROVED` — Bin, 2026-11-24.
- Đánh giá post-code T004: `APPROVED` — `.sdd/reviews/post-code-medicine-inventory-t004.md`, Bin, 2026-11-25.
- `npx tsc --noEmit`: PASS, exit code 0.
- `npx eslint .`: PASS, exit code 0 sau khi sửa tham số `_next` không dùng trong `error-mapper.ts`.
- `npx vitest run --passWithNoTests`: PASS, exit code 0; không tìm thấy file test.
- Danh tính/thực thi runtime: `UNVERIFIED`.

## Phát hiện

- **MISSING TEST:** `tests/` chỉ có `.gitkeep`; schema request, mapping controller, đăng ký route, output presenter và response lỗi không có bằng chứng test hành vi.
- **Phụ thuộc chéo tầng:** Việc mount route vào composition root của ứng dụng được hoãn sang T006; T004 tạo router nhưng chưa thiết lập phơi bày runtime.
- **Nhất quán contract:** `alarm-occurrence-confirmation-v1` v1.0.0 vẫn `FROZEN` với `alarm-occurrence-id` ổn định; không quan sát thấy drift contract producer.
- **Trạng thái sync:** T004 không thay đổi contract producer đã frozen, nên `/sdd-sync` là `NOT APPLICABLE` cho task này trừ khi tích hợp sau phát hiện drift.
- **Trạng thái trace:** Các yêu cầu interface được ánh xạ trong báo cáo này; không bắt buộc chú thích `@ears` theo ranh giới task vì các business method nằm trong usecase T003. Trace của T004 dựa trên mapping component và vị trí source cụ thể.

## Khuyến nghị của AI Agent

- Trạng thái: `PENDING HUMAN REVIEW`
- Phạm vi: Trace yêu cầu cho interface Express/Zod T004 so với Spec medicine-inventory v0.1.2.
- Khuyến nghị: Chấp nhận mapping implementation của T004 như độ phủ interface, đồng thời giữ khoảng trống `MISSING TEST` đã ghi cho T007 và khoảng trống composition runtime cho T006. Không tuyên bố độ phủ hành vi HTTP từ lần chạy Vitest không có test. Con người nên quyết định các khoảng trống thuộc downstream này có chấp nhận được cho việc hoàn tất T004 hay không.
- Bằng chứng: Các file source T004, Execution Record T004 trong `TASKS.md`, đánh giá post-code đã phê duyệt, kết quả typecheck/lint/test chính xác và shared contract frozen.
- Rủi ro và giả định: Hành vi HTTP chưa được test chạy; mount route và tích hợp persistence thuộc downstream; idempotency nguyên tử vẫn là trách nhiệm của T005; không đăng nhập là ranh giới sản phẩm nội bộ, không phải kiểm soát truy cập công khai.
- Phương án thay thế đã cân nhắc: Không thêm test ngoài ranh giới T004; không mount route trong task này; không thêm xác thực; không triển khai persistence hoặc idempotency trong tầng interface.
- Quyết định cần con người: Phê duyệt trace và chấp nhận các khoảng trống test/composition là công việc downstream, hoặc yêu cầu khắc phục trước khi đánh dấu T004 hoàn tất.

## Đánh giá cuối cùng của con người

- Trạng thái: APPROVED
- Quyết định: Hoàn tất T004; chấp nhận các khoảng trống test/composition được ghi nhận là công việc downstream
- Người đánh giá: Bin
- Thời điểm đánh giá: 2026-11-25T12:35:45+07:00
- Theo dõi tiếp: Làm tiếp T005
