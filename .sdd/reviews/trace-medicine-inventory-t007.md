# Báo cáo truy vết yêu cầu — medicine-inventory T007

- Tính năng: `medicine-inventory`
- Phạm vi: unit test T007 trong `tests/`; `REQ-001`–`REQ-011`, `NFR-001`–`NFR-007`
- Spec: v0.1.2 (`APPROVED & LOCKED`)
- Plan: v0.1.0 (`APPROVED`)
- Task: T007 `[x]` — phạm vi kiểm chứng chỉ-test; không truy cập Atlas thật
- Contract: `alarm-occurrence-confirmation-v1` v1.0.0 (`FROZEN`)

## Ma trận truy vết yêu cầu

| Yêu cầu | Phiên bản Spec | Thành phần Plan | Task ID | Vị trí test | Trạng thái test | Độ phủ/Nhất quán |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-001` | v0.1.2 | Tạo thuốc/domain | T002, T003, T007 | `tests/medicine-domain.test.ts`; `tests/medicine-inventory-usecases.test.ts` | PASS | Đã test việc tạo thuốc số lượng 0 và workflow create/list |
| `REQ-002` | v0.1.2 | Validation domain/usecase | T002, T003, T004, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Từ chối tên rỗng, số lượng âm, bổ sung 0/âm; mapping HTTP 400 không test ở đây |
| `REQ-003` | v0.1.2 | Danh sách active/cảnh báo | T003, T004, T007 | `tests/medicine-domain.test.ts`; `tests/medicine-inventory-usecases.test.ts` | PASS | Đã test cảnh báo số lượng 0 và hành vi danh sách active |
| `REQ-004` | v0.1.2 | Bổ sung tồn/domain/repository | T003, T005, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Đã test cộng dồn dương và từ chối đơn vị không tương thích với repository in-memory |
| `REQ-005` | v0.1.2 | Cập nhật metadata | T003, T004, T007 | `tests/medicine-inventory-usecases.test.ts` | PASS (phạm vi unit) | Đã test cập nhật active và từ chối chỉnh sửa trong thùng rác |
| `REQ-006` | v0.1.2 | Confirm taken/domain/persistence | T003, T005, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Đã test trừ tồn/clamp; không test đường adapter persistence |
| `REQ-007` | v0.1.2 | Occurrence store/idempotency | T001, T003, T005, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Đã test ngữ nghĩa trùng lặp bằng test double in-memory; unique index/transaction/đồng thời MongoDB chưa kiểm chứng |
| `REQ-008` | v0.1.2 | Clamp/cảnh báo | T002, T003, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Đã test clamp về 0 và cảnh báo |
| `REQ-009` | v0.1.2 | Chuyển trạng thái thùng rác | T002, T003, T007 | Cả hai file test | PASS | Đã test chuyển active sang thùng rác và từ chối chuyển lặp |
| `REQ-010` | v0.1.2 | Xem/khôi phục thùng rác | T003, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Đã test xem thùng rác, khôi phục và giữ nguyên trường; persistence adapter chưa test |
| `REQ-011` | v0.1.2 | Ranh giới repository dùng chung | T005, T006, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Hành vi repository dùng chung không có phân vùng người dùng/thiết bị trong test double; hiển thị toàn cục runtime chưa test tích hợp |
| `NFR-001` | v0.1.2 | Số lượng không âm | T002, T005, T007 | `tests/medicine-domain.test.ts` | PASS (phạm vi unit domain) | Đã test clamp domain và từ chối đầu vào âm; bất biến database chưa kiểm chứng |
| `NFR-002` | v0.1.2 | Idempotency nguyên tử | T003, T005, T007 | `tests/medicine-inventory-usecases.test.ts` | PARTIAL | Đã test contract trùng lặp của usecase bằng double in-memory; tối đa một lần dưới đồng thời MongoDB chưa test |
| `NFR-003` | v0.1.2 | Nhất quán đơn vị | T002, T003, T007 | `tests/medicine-domain.test.ts`; file test usecase | PASS (phạm vi unit) | Từ chối đơn vị tồn không tương thích; không chuyển đổi ngầm |
| `NFR-004` | v0.1.2 | Ánh xạ lỗi an toàn | T004, T007 | Không có test T007 | MISSING TEST | Response của error mapper HTTP chưa được chạy |
| `NFR-005` | v0.1.2 | Ranh giới nội bộ dùng chung | T004, T006, T007 | Không có test runtime T007 | MISSING TEST | Không test hành vi công khai/auth; ranh giới triển khai vẫn là ràng buộc sản phẩm |
| `NFR-006` | v0.1.2 | Ngưỡng hoãn lại/bất biến idempotency | T003, T005, T007 | Không có test hiệu năng/đồng thời | DEFERRED | Không có ngưỡng số; hành vi đồng thời Mongo vẫn chưa kiểm chứng |
| `NFR-007` | v0.1.2 | Kiểm toán ngoài phạm vi | T007 | Không áp dụng | N/A | Kiểm toán phức tạp vẫn ngoài phạm vi |

## Bằng chứng kiểm chứng và thực thi

- `npx tsc --noEmit`: PASS, exit code 0.
- `npx eslint .`: PASS, exit code 0.
- `npx vitest run --passWithNoTests`: PASS, 2 file test và 9 test đã pass.
- Test chỉ dùng test double in-memory. Không thực hiện kết nối Atlas, migration hay truy cập dữ liệu production.
- T007 dùng phạm vi chỉ-test được khôi phục sau lần thử một phần trước đó; danh tính/thực thi runtime vẫn `UNVERIFIED`.

## Phát hiện và khoảng trống tồn dư

- Đã có độ phủ unit cho domain và usecase đối với các quy tắc tồn kho và vòng đời cốt lõi.
- Hành vi persistence chưa được bao phủ: mapping repository Mongoose, round-trip Decimal128, tạo unique index, commit/rollback transaction và request trùng lặp đồng thời chưa được test.
- Không có test cấp HTTP cho đấu dây route, ranh giới Zod hay ánh xạ lỗi an toàn.
- Vì vậy 9 unit test PASS không phải bằng chứng rằng tính nguyên tử MongoDB hoặc giao hàng end-to-end đã được kiểm chứng. Không đưa ra tuyên bố về hành vi transaction Atlas thật.
- Contract vẫn là `alarm-occurrence-confirmation-v1` v1.0.0 `FROZEN`, với occurrence id ổn định và ngữ nghĩa trùng lặp; không quan sát thấy drift contract.
- Sync-back không áp dụng cho thay đổi chỉ-test vì không có shared contract hay mapping producer/consumer nào thay đổi.

## Khuyến nghị của AI Agent

- Trạng thái: `PENDING HUMAN REVIEW`
- Phạm vi: Hướng xử lý trace cho T007 chỉ-test so với Spec medicine-inventory v0.1.2.
- Khuyến nghị: Chấp nhận 9 unit test PASS làm bằng chứng hoàn tất chỉ-test cho T007 trong checkpoint không-DB-thật hiện có. Giữ persistence MongoDB, transaction Atlas và kiểm thử đồng thời thật ở trạng thái chưa kiểm chứng và không suy ra tính nguyên tử từ double in-memory. Mọi test Atlas thật trong tương lai cần task riêng, môi trường test được phê duyệt và checkpoint được lưu. Chỉ chuyển sang T008 sau khi con người xử lý trace này và các khoảng trống tồn dư.
- Bằng chứng: `tests/medicine-domain.test.ts`, `tests/medicine-inventory-usecases.test.ts`; kết quả TypeScript, ESLint và Vitest chính xác đã phê duyệt; checkpoint và execution record T007; shared contract frozen.
- Rủi ro và giả định: Unit test chỉ kiểm chứng hành vi domain/usecase. Tính nguyên tử persistence, tích hợp HTTP và hiển thị runtime dùng chung chưa được chạy. Cấu hình cluster thật vẫn chưa kiểm chứng.
- Phương án thay thế đã cân nhắc: Không kết nối Atlas trong checkpoint chỉ-test; không bịa bằng chứng persistence/đồng thời; không mở rộng task này sang kiểm thử production hoặc DB thật.
- Quyết định cần con người: Phê duyệt T007 hoàn tất cho phạm vi chỉ-test trong khi chấp nhận các khoảng trống tích hợp Atlas/HTTP đã ghi cho công việc được phê duyệt rõ ràng trong tương lai, hoặc yêu cầu task/checkpoint giới hạn mới trước T008.

## Đánh giá cuối cùng của con người

- Trạng thái: APPROVED
- Quyết định: Phê duyệt báo cáo trace T007 (9 test pass); đồng ý tách phần test persistence/đồng thời cần Atlas thật sang task có checkpoint riêng
- Người đánh giá: Bin
- Thời điểm đánh giá: 2026-11-25T20:04:43+07:00
- Theo dõi tiếp: Đánh dấu T007 thành [x] trong TASKS.md và chuyển sang T008
