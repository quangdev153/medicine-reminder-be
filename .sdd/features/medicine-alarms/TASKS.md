# Nhiệm vụ — medicine-alarms

- Phiên bản: 0.1.1
- Trạng thái: DRAFT — đã triển khai xong; PENDING HUMAN REVIEW
- Kế hoạch: `.sdd/features/medicine-alarms/PLAN.md` v0.1.1
- Spec: `.sdd/features/medicine-alarms/SPEC.md` v0.2.0
- Profile: `.sdd/architecture-profile.md` — TS/Express/Mongoose/Zod/Vitest `APPROVED`
- Kiểm chứng: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run` — lần chạy gần nhất được quan sát: cả ba PASS (15 test file, 157 test).

## Danh mục nhiệm vụ

| ID | Tiêu đề | Phụ thuộc | Phạm vi sở hữu | Kích thước | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T001 | Domain `MedicineAlarm` | — | `src/domain/` | S | Implemented |
| T002 | Port repository + Mongoose model/repository | T001 | `src/usecase/`, `src/infra/mongodb/` | S | Implemented |
| T003 | CRUD usecases | T001, T002 | `src/usecase/` | M | Implemented |
| T004 | HTTP schemas, controller, routes | T003 | `src/interface/http/` | M | Implemented |
| T005 | Composition và wiring app | T002, T004 | `src/shared/` | S | Implemented |
| T006 | Liên kết `alarmId` trong dose-log | T002 | `src/usecase/`, `src/interface/http/`, `src/infra/mongodb/`, `src/shared/` | M | Implemented |
| T007 | Tests: domain + usecases + schemas | T001–T004 | `tests/` | M | Implemented |
| T008 | Tests: routes + app + liên kết dose-log | T005, T006 | `tests/` | M | Implemented |
| T009 | SDD sync: registry, shared context, bump dose-log SPEC | T001–T008 | `.sdd/` | S | Implemented |

Trạng thái triển khai chỉ ghi nhận sự hiện diện của code/test; đây không phải Human Final Review hay phê duyệt delivery.

## T001 — Miền `MedicineAlarm`

- **Tệp:** `src/domain/medicine-alarm.ts`
- **Công việc:** Value object với validation trong `create`: `time` `HH:mm`, `daysOfWeek` duy nhất `1..7`, `repeatIntervalMinutes` `1..1440`, `maxRepeats` `1..50`, `enabled` boolean; giá trị mặc định cho `daysOfWeek`, `enabled`, `repeatIntervalMinutes`, `maxRepeats`; getter và `snapshot()`.
- **Chấp nhận:** Giá trị không hợp lệ ném `DomainError`; giá trị mặc định khớp SPEC REQ-002.
- **Kiểm chứng:** `npx vitest run tests/domain/medicine-alarm.test.ts`

## T002 — Port repository và persistence

- **Tệp:** `src/usecase/medicine-alarm-repository.ts`, `src/infra/mongodb/medicine-alarm-model.ts`, `src/infra/mongodb/mongoose-medicine-alarm-repository.ts`
- **Công việc:** Port với `create`, `findById`, `findByMedicineId`, `listAll`, `save`, `delete`. Mongoose model với `alarmId` unique, `medicineId` có index, timestamps. Repository map document thành `MedicineAlarm`.
- **Chấp nhận:** Mapping round-trip bảo toàn mọi field và ngày tháng.
- **Kiểm chứng:** được bao phủ bởi test usecase ở T007 với repository in-memory và các kiểm tra kiểu integration ở T008.

## T003 — Usecase CRUD

- **Tệp:** `src/usecase/create-medicine-alarm.ts`, `list-medicine-alarms.ts`, `update-medicine-alarm.ts`, `delete-medicine-alarm.ts`
- **Công việc:** `AlarmError` với các code trong PLAN §6. Create kiểm tra sự tồn tại của thuốc. List filter theo `medicineId` sau khi trim. Update từ chối thay đổi `medicineId` và tập thay đổi rỗng. Delete trả 404 khi không có.
- **Chấp nhận:** SPEC REQ-002–REQ-006 và AC1–AC5.
- **Kiểm chứng:** `npx vitest run tests/usecase/medicine-alarm.test.ts`

## T004 — Tầng HTTP

- **Tệp:** `src/interface/http/medicine-alarm-schemas.ts`, `medicine-alarm-controller.ts`, `medicine-alarm-routes.ts`
- **Công việc:** Zod schema theo PLAN §5; presenter ở controller; routes `POST /`, `GET /`, `PATCH /:alarmId`, `DELETE /:alarmId`; route error mapper cho `AlarmError` → ENG-02, `ZodError` → 400 `BAD_REQUEST` kèm `details: [{ field, issue }]`, `DomainError` → 400 không có `details`, còn lại 500.
- **Chấp nhận:** REQ-001, REQ-008, AC9–AC11; các status 201/200/204/404/409/400; `details` nêu từng field lỗi và không bao giờ echo giá trị đã gửi.
- **Kiểm chứng:** `npx vitest run tests/interface/http/medicine-alarm-routes.test.ts`

## T005 — Ghép nối và đấu dây

- **Tệp:** `src/shared/medicine-alarm-composition.ts`, `src/shared/medicine-inventory-composition.ts`, `src/shared/app.ts`
- **Công việc:** Dựng usecase/controller/routes với `MedicineRepository` dùng chung. Expose `medicines` từ inventory composition. Mount `/api/alarms` sau guard `/api` hiện có, sau `express.json()` và sau mount `/api/dose-logs`, theo chuỗi trong PLAN §2/§7.
- **Chấp nhận:** `/api/alarms` không xác thực trả 401 với hình dạng ENG-02; JSON body được parse trước routing báo thức để validation báo đúng field. AC12.
- **Kiểm chứng:** `npx vitest run tests/shared/app.test.ts`

## T006 — Liên kết `alarmId` trong dose-log

- **Tệp:** `src/usecase/dose-log-alarm-reader.ts`, `src/usecase/create-dose-log.ts`, `src/usecase/dose-log-repository.ts`, `src/infra/mongodb/dose-log-model.ts`, `src/infra/mongodb/mongoose-dose-log-repository.ts`, `src/interface/http/dose-log-schemas.ts`, `src/interface/http/dose-log-controller.ts`, `src/shared/dose-log-composition.ts`
- **Công việc:** `alarmId` tùy chọn trên request và schema; port `DoseLogAlarmReader`; validate sự tồn tại và khớp thuốc trước khi upload; lưu `alarmId`; trình bày nó trong response.
- **Chấp nhận:** SPEC REQ-007 và AC6–AC8; bỏ qua `alarmId` giữ hành vi hiện tại.
- **Kiểm chứng:** `npx vitest run tests/usecase/dose-log.test.ts tests/interface/http/dose-log-schemas.test.ts`

## T007 — Kiểm thử: miền, usecase, schema

- **Tệp:** `tests/domain/medicine-alarm.test.ts`, `tests/usecase/medicine-alarm.test.ts`, `tests/interface/http/medicine-alarm-schemas.test.ts`
- **Công việc:** Bao phủ giá trị mặc định, từng biên không hợp lệ, thuốc không tồn tại, filter danh sách, tính bất biến của update, xóa trả 404, chuẩn hóa schema.
- **Kiểm chứng:** `npx vitest run` cho ba tệp.

## T008 — Kiểm thử: route, app, liên kết dose-log

- **Tệp:** `tests/interface/http/medicine-alarm-routes.test.ts`, `tests/shared/app.test.ts`, `tests/usecase/dose-log.test.ts`
- **Công việc:** Cổng 401, mapping lỗi, xóa 204, mount app, liên kết báo thức 404/409/lưu; các ca 400 `details` một field và nhiều field; khẳng định parse body trước routing.
- **Kiểm chứng:** `npx vitest run tests/interface/http/medicine-alarm-routes.test.ts tests/shared/app.test.ts tests/usecase/dose-log.test.ts`

## T009 — Đồng bộ SDD

- **Trạng thái:** Implemented (đối soát tài liệu); PENDING HUMAN REVIEW.
- **Tệp:** `.sdd/README.md`, `.sdd/shared_context.md`, `.sdd/features/dose-log/SPEC.md`, `.sdd/features/dose-log/CONTEXT.md`, `.sdd/features/medicine-alarms/SPEC.md`, `PLAN.md`, `TASKS.md`
- **Công việc:** Đăng ký `medicine-alarms`; thêm `medicine-alarm-schedule-v1` DRAFT; bump dose-log SPEC lên v0.3.0 với `alarmId` tùy chọn; thêm Change Impact Record; ghi nhận thứ tự middleware cấp app và contract `details` của `400 BAD_REQUEST` trên `/api/alarms`; đánh dấu trạng thái task triển khai.
- **Kiểm chứng:** Kiểm tra nhất quán thủ công với `src/shared/app.ts`, `src/interface/http/medicine-alarm-routes.ts`, và các route/app test; chạy toàn bộ `npx vitest run`.

## Bằng chứng kiểm chứng — đối soát triển khai

- **Lệnh chính xác:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS — 15 test file, 157 test.
- **Bằng chứng thứ tự middleware:** `src/shared/app.ts` mount request logging → guard `/api` → `express.json()` → `/api/dose-logs` → `/api/alarms` → router `/api` dùng chung → bắt lỗi → mapper toàn cục; `tests/shared/app.test.ts` khẳng định việc parse JSON diễn ra trước routing báo thức.
- **Bằng chứng `details` của 400:** `src/interface/http/medicine-alarm-routes.ts` map `ZodError` thành `400 BAD_REQUEST` kèm `details: [{ field, issue }]`; `tests/interface/http/medicine-alarm-routes.test.ts` bao phủ lỗi một field và nhiều field; 404/409/500 giữ bốn trường ENG-02 không có `details`.
- **Ranh giới:** Test là mock/regression evidence cục bộ; không có lời gọi tới MongoDB Atlas, Cloudinary hay Gemini thực tế.

## Bản ghi tác động thay đổi — đối soát thứ tự middleware và `details` của 400

- **Ý định, yêu cầu, kiến trúc hoặc giả định task đã thay đổi:** SPEC v0.2.0 ghi nhận thứ tự middleware cấp app đã triển khai và response `400 BAD_REQUEST` trên `/api/alarms` với `details: [{ field, issue }]`; PLAN v0.1.1 ghi nhận cùng chuỗi và bảng mapper. Tiêu chí chấp nhận của T004/T005/T008 và phạm vi sync của T009 được cập nhật. Không application code, schema, package hay contract frozen nào bị thay đổi.
- **Ranh giới Feature Lock bị ảnh hưởng:** Không có gì ngoài HTTP error contract đã tài liệu hóa; `alarm-occurrence-confirmation-v1` v1.0.0 vẫn FROZEN.
- **Phân loại thay đổi trạng thái quan trọng:** Bằng chứng shared/public API error contract + chỉ tài liệu.
- **Artifact downstream bị vô hiệu:** Trạng thái review DRAFT trước đó của SPEC/PLAN/TASKS medicine-alarms vẫn là `PENDING HUMAN REVIEW`; không có review đã approve nào bị vô hiệu vì chưa từng có.
- **Hành động trace, test và sync bắt buộc:** Kiểm tra nhất quán thủ công với `src/shared/app.ts` và `src/interface/http/medicine-alarm-routes.ts`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` PASS 15 file/157 test. `/sdd-sync` đã ghi nhận qua contract `http-error-envelope-v1` trong `shared_context.md` (DRAFT).
- **Theo dõi review:** Human review các artifact đã sửa qua `/sdd-review`; trạng thái triển khai không phải phê duyệt delivery.

## Cổng giao hàng

- Chạy `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`.
- Post-code review public contract, mapping lỗi, và việc bảo toàn frozen contract trước Git `READY`.
- Không commit/push/deploy nếu không có chỉ đạo tường minh từ Human.
