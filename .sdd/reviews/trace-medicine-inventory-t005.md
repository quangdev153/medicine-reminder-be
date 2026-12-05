# Báo cáo truy vết yêu cầu — medicine-inventory T005

- Tính năng: `medicine-inventory`
- Phạm vi: T005; `REQ-001`, `REQ-004`, `REQ-006`–`REQ-011`, `NFR-001`, `NFR-002`
- Spec: v0.1.2 (`APPROVED & LOCKED`)
- Plan: v0.1.0 (`APPROVED`); contract v1.0.0 `FROZEN`; quyết định transaction/URI Atlas được ghi 2026-11-25
- Task: T005 hiện `[/]` / `IMPLEMENTED`
- Contract frozen: `alarm-occurrence-confirmation-v1` v1.0.0

## Ma trận truy vết yêu cầu

| Yêu cầu | Phiên bản Spec | Thành phần Plan | Task ID | Vị trí code | Trạng thái test | Độ phủ/Nhất quán |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-001` | v0.1.2 | MedicineRepository, model Medicine | T003, T005 | `src/infra/mongodb/medicine-model.ts`; `mongoose-medicine-repository.ts` | MISSING TEST | Biểu diễn persistence và mapping repository đã triển khai; hành vi chưa test |
| `REQ-004` | v0.1.2 | AddStockUseCase, repository | T003, T005 | `src/infra/mongodb/mongoose-medicine-repository.ts` | MISSING TEST | Repository lưu số lượng domain; không có test adapter |
| `REQ-006` | v0.1.2 | ConfirmTakenUseCase, occurrence store | T003, T005 | `src/infra/mongodb/alarm-occurrence-consumption-store.ts`; `mongoose-medicine-repository.ts` | MISSING TEST | Transaction context được thiết kế bao insert occurrence và callback apply; không có test hành vi/DB |
| `REQ-007` | v0.1.2 | AlarmOccurrenceConsumptionPort/store | T003, T005 | `src/infra/mongodb/alarm-occurrence-consumption-store.ts` | MISSING TEST | Unique index occurrence và đường trùng lặp đã triển khai; ngữ nghĩa trùng lặp đồng thời chưa kiểm chứng |
| `REQ-008` | v0.1.2 | Clamp domain + occurrence store | T002, T003, T005 | `src/infra/mongodb/alarm-occurrence-consumption-store.ts` gọi callback apply | MISSING TEST | Adapter phối hợp callback, nhưng clamp về 0 là hành vi domain; không có bằng chứng tích hợp |
| `REQ-009` | v0.1.2 | Repository vòng đời thùng rác | T003, T005 | `src/infra/mongodb/mongoose-medicine-repository.ts` | MISSING TEST | Trạng thái được lưu; không có test hành vi repository |
| `REQ-010` | v0.1.2 | Repository ListTrash/Restore | T003, T005 | `src/infra/mongodb/mongoose-medicine-repository.ts` | MISSING TEST | Truy vấn thùng rác và lưu trạng thái đã triển khai; không có test hành vi |
| `REQ-011` | v0.1.2 | Ranh giới repository toàn cục dùng chung | T003, T005 | `src/infra/mongodb/mongoose-medicine-repository.ts` | MISSING TEST | Không có khóa người dùng/thiết bị trong schema/truy vấn; hiển thị runtime toàn cục chưa kiểm chứng |
| `NFR-001` | v0.1.2 | Bất biến số lượng thuốc | T002, T005 | `src/infra/mongodb/medicine-model.ts`; `mongoose-medicine-repository.ts` | MISSING TEST | Dùng persistence Decimal128, nhưng không có ràng buộc DB hay kiểm chứng tích hợp |
| `NFR-002` | v0.1.2 | Tiêu thụ occurrence nguyên tử | T003, T005 | `src/infra/mongodb/alarm-occurrence-consumption-store.ts`; `mongoose-connection.ts` | MISSING TEST | Chiến lược transaction + unique index có mặt; không có bằng chứng Atlas thật hay test tích hợp |

## Bằng chứng kiểm chứng và thực thi

- Phụ thuộc T001 và T003: được ghi `COMPLETED` trong `TASKS.md`.
- Quyết định của con người: giả định transaction Replica Set MongoDB Atlas, `ClientSession` Mongoose + unique index `alarmOccurrenceId`, URI qua `process.env.MONGODB_URI`; không có kết nối thật hay migration trong T005.
- `npx tsc --noEmit`: PASS, exit code 0 sau khi sửa kiểu dữ liệu document Decimal128.
- `npx eslint .`: PASS, exit code 0.
- `npx vitest run --passWithNoTests`: PASS, exit code 0; Vitest báo không có file test.
- Danh tính/thực thi runtime: `UNVERIFIED`.

## Phát hiện

- **MISSING TEST:** `tests/` chỉ có `.gitkeep`; không tìm thấy test adapter, transaction, occurrence trùng lặp, đồng thời hay Decimal128. Lệnh Vitest chỉ là bằng chứng runner.
- **Khoảng trống bằng chứng tích hợp:** Không có kết nối database thật theo thiết kế. Hành vi transaction Replica Set và unique index phải được kiểm chứng bằng test trong T007 hoặc phạm vi tích hợp được phê duyệt sau; không đưa ra tuyên bố runtime Atlas ở đây.
- **Sync-back:** `/sdd-sync` được hoãn sang tích hợp T006 theo yêu cầu. T005 tiêu thụ contract producer frozen mà không đổi shape; giữ mapping `alarm-occurrence-id` ổn định và kiểm chứng tích hợp producer/consumer tại T006.
- **Nhất quán contract:** `alarm-occurrence-confirmation-v1` v1.0.0 ở trạng thái `FROZEN` trong `.sdd/shared_context.md` và `PLAN.md`; không phát hiện drift trạng thái trong các bản ghi đó.
- **Nhất quán Plan/quyết định của con người:** Plan vẫn `APPROVED`; ranh giới transaction, unique index và nguồn URI đã chọn được ghi lại. Cấu hình cluster thực tế chưa được kiểm chứng qua kết nối thật.

## Khuyến nghị của AI Agent

- Trạng thái: `PENDING HUMAN REVIEW`
- Phạm vi: Trace yêu cầu cho adapter Mongoose/MongoDB T005 so với Spec medicine-inventory v0.1.2.
- Khuyến nghị: Chấp nhận mapping source cho T005 trong khi giữ khoảng trống test hành vi/tích hợp còn thiếu cho T007 và sync-back contract cho T006. Không tuyên bố hành vi nguyên tử được kiểm chứng chỉ từ source adapter hay lần chạy Vitest không test. Con người nên quyết định thời điểm test/sync đã ghi có chấp nhận được cho việc hoàn tất T005 hay không.
- Bằng chứng: Bốn file adapter T005, Plan v0.1.0 và quyết định persistence được con người phê duyệt, shared contract frozen v1.0.0, execution record T005 và ba kết quả kiểm chứng đã phê duyệt.
- Rủi ro và giả định: Cấu hình Replica Set MongoDB Atlas thực tế vẫn chưa được kiểm chứng; không có kết nối thật hay migration. Tính nguyên tử transaction, xử lý duplicate key và round trip Decimal128 thiếu bằng chứng hành vi vì không có file test.
- Phương án thay thế đã cân nhắc: Không kết nối Atlas trong T005; không chạy migration; không thêm fallback idempotency store in-memory; hoãn kiểm chứng tích hợp sang T006/T007 theo kế hoạch.
- Quyết định cần con người: Phê duyệt trace và chấp nhận bằng chứng test hành vi ở T007 cùng `/sdd-sync` ở T006, hoặc yêu cầu khắc phục trước khi đánh dấu T005 hoàn tất.

## Đánh giá cuối cùng của con người

- Trạng thái: APPROVED
- Quyết định: Phê duyệt T005; chấp nhận bằng chứng test hành vi ở T007 và hoãn `/sdd-sync` sang tích hợp T006 như đã ghi
- Người đánh giá: Bin
- Thời điểm đánh giá: 2026-11-25T14:32:27+07:00
- Theo dõi tiếp: Đánh dấu T005 hoàn tất [x] trong TASKS.md và chuyển sang T006
