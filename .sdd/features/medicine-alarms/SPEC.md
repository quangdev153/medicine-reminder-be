# Đặc tả — medicine-alarms

- Phiên bản: 0.2.0
- Trạng thái: DRAFT
- Tính năng: `medicine-alarms`
- Ngữ cảnh: `.sdd/features/medicine-alarms/CONTEXT.md` — `PENDING HUMAN REVIEW`
- Phụ thuộc: `medicine-inventory`, `api-key-auth`, `dose-log` — READY theo `.sdd/README.md`
- Hồ sơ kiến trúc: `.sdd/architecture-profile.md` — Express, TypeScript, Mongoose, Zod, Vitest `APPROVED`; feature này không yêu cầu binding hay package mới.
- Kiểm chứng chính xác: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`. Lần chạy gần nhất được quan sát: tsc PASS, eslint PASS, vitest 15 file / 157 test PASS.

- Độ sâu phương pháp: FORMAL
- Mức rủi ro: medium
- Người ra quyết định: Chủ dự án (Human) — Bin
- Lộ trình review rủi ro cao: Human review contract báo thức, ràng buộc `alarmId`/`medicineId`, và contract occurrence đã frozen không đổi; post-code review trước delivery.

## 1. Ngữ cảnh & Mục tiêu

Cung cấp lịch nhắc theo từng loại thuốc và cho phép một xác nhận uống thuốc chỉ ra báo thức mà nó hoàn tất. Mỗi thuốc có thể sở hữu nhiều báo thức. Một lượt xác nhận bằng ảnh vẫn là `dose-log`; `alarmId` tùy chọn ghi lại định nghĩa nhắc mà lượt uống thuộc về, và việc nó xuất hiện trong response thành công là tín hiệu để Frontend hủy các mốc nhắc lặp còn lại. Feature này không chạy scheduler phía server hay push delivery.

## 2. Tác nhân & Vai trò

- **Internal API caller:** Tạo, liệt kê, cập nhật và xóa báo thức; gửi xác nhận uống thuốc. Request đi qua ranh giới `x-api-key` hiện có dưới `/api`.
- **Medicine inventory:** Nguồn chuẩn về sự tồn tại của thuốc cho `medicineId`.
- **Dose-log feature:** Nhận `alarmId` tùy chọn và lưu bản ghi uống thuốc.
- **System:** Validate dữ liệu báo thức, lưu báo thức và phát lỗi ENG-02 an toàn.

## 3. Yêu cầu chức năng

### API được bảo vệ và hành vi dùng chung

**REQ-001 — Giữ nguyên ranh giới API protected**
- KHI một request hướng tới endpoint báo thức dưới `/api`, hệ thống PHẢI yêu cầu ranh giới xác thực API-key hiện có.
- NẾU xác thực thất bại, THÌ hệ thống PHẢI trả HTTP 401 dùng đúng các trường ENG-02 `error_code`, `message`, `request_id`, và `timestamp`.
- Chuỗi Express middleware PHẢI chạy theo thứ tự: request logging → guard API-key `/api` → parse body `express.json()` → router `/api/dose-logs` → router `/api/alarms` → router inventory dùng chung `/api` → bắt lỗi → error mapper toàn cục.
- Việc parse JSON body PHẢI chạy trước các router `/api/alarms` và `/api/dose-logs` để validation báo thức quan sát được body đã gửi và báo đúng trường lỗi thực tế; mount các router này trước `express.json()` PHẢI được coi là defect.

### Tạo báo thức

**REQ-002 — Tạo báo thức cho thuốc đã tồn tại**
- KHI một caller đã xác thực gửi request tạo hợp lệ chứa `medicineId` và `time`, hệ thống PHẢI lưu một báo thức mới gắn với thuốc đó và PHẢI trả HTTP 201 kèm báo thức vừa tạo.
- Hệ thống PHẢI resolve `medicineId` qua ranh giới medicine-inventory; NẾU thuốc không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found và PHẢI KHÔNG lưu báo thức.
- KHI caller bỏ qua các field tùy chọn, hệ thống PHẢI áp dụng `daysOfWeek=[1,2,3,4,5,6,7]`, `enabled=true`, `repeatIntervalMinutes=5`, và `maxRepeats=6`.

**REQ-003 — Validate dữ liệu lịch báo thức**
- `time` PHẢI được cung cấp dạng `HH:mm` trong khoảng `00:00`–`23:59`.
- `daysOfWeek` KHI được cung cấp PHẢI là danh sách không rỗng gồm các số nguyên duy nhất trong `1..7`, trong đó `1` là Thứ Hai và `7` là Chủ Nhật.
- `repeatIntervalMinutes` KHI được cung cấp PHẢI là số nguyên trong `1..1440`.
- `maxRepeats` KHI được cung cấp PHẢI là số nguyên trong `1..50`.
- `enabled` KHI được cung cấp PHẢI là boolean.
- NẾU bất kỳ field nào thiếu, sai định dạng hoặc ngoài phạm vi, THÌ hệ thống PHẢI trả lỗi validation ENG-02 an toàn và PHẢI KHÔNG lưu báo thức.

### Đọc báo thức

**REQ-004 — Liệt kê báo thức theo thuốc hoặc toàn bộ báo thức**
- KHI một caller đã xác thực yêu cầu danh sách báo thức không kèm filter, hệ thống PHẢI trả toàn bộ báo thức đã lưu.
- KHI caller cung cấp `medicineId`, hệ thống PHẢI chỉ trả các báo thức gắn với thuốc đó.
- NẾU filter `medicineId` có mặt nhưng rỗng, THÌ hệ thống PHẢI trả lỗi validation ENG-02 an toàn.
- Response danh sách PHẢI KHÔNG yêu cầu thuốc được tham chiếu vẫn còn tồn tại.

### Cập nhật báo thức

**REQ-005 — Cập nhật lịch hoặc trạng thái bật/tắt**
- KHI một caller đã xác thực cập nhật báo thức hiện có với bất kỳ field nào trong `time`, `daysOfWeek`, `enabled`, `repeatIntervalMinutes`, hoặc `maxRepeats`, hệ thống PHẢI validate báo thức sau khi thay đổi và lưu thay đổi, trả HTTP 200 kèm báo thức đã cập nhật.
- `medicineId` PHẢI bất biến; request cố thay đổi nó PHẢI bị từ chối như dữ liệu không hợp lệ.
- NẾU báo thức không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found.
- NẾU body cập nhật không chứa field nào có thể thay đổi, THÌ hệ thống PHẢI trả lỗi validation ENG-02 an toàn.

### Xóa báo thức

**REQ-006 — Xóa báo thức**
- KHI một caller đã xác thực xóa báo thức hiện có, hệ thống PHẢI xóa nó và trả HTTP 204 không có body.
- NẾU báo thức không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found.

### Liên kết xác nhận uống thuốc với báo thức

**REQ-007 — Liên kết báo thức tùy chọn khi tạo dose-log**
- KHI một request tạo dose-log cung cấp `alarmId`, hệ thống PHẢI resolve báo thức và PHẢI lưu `alarmId` trên dose log vừa tạo.
- NẾU `alarmId` được cung cấp không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found và PHẢI KHÔNG upload ảnh, không lưu log, không trừ tồn kho.
- NẾU `alarmId` được cung cấp thuộc về `medicineId` khác, THÌ hệ thống PHẢI trả HTTP 409 Conflict và PHẢI KHÔNG upload ảnh, không lưu log, không trừ tồn kho.
- KHI `alarmId` bị bỏ qua hoặc rỗng, hệ thống PHẢI coi như không có và PHẢI giữ nguyên hành vi dose-log hiện tại.
- Response dose-log thành công PHẢI bao gồm `alarmId` (hoặc `null`) làm tín hiệu hoàn tất; việc xác nhận uống thuốc PHẢI KHÔNG mutate chính bản ghi báo thức.

### Contract lỗi và an toàn bí mật

**REQ-008 — Trả lỗi an toàn**
- NẾU validation, resolve thuốc, resolve báo thức hoặc persistence thất bại, THÌ hệ thống PHẢI trả lỗi HTTP đã được làm sạch dùng đúng `{ error_code, message, request_id, timestamp }`.
- KHI thất bại là validation hình dạng request (một `ZodError`) trên endpoint báo thức, response 400 `BAD_REQUEST` PHẢI bổ sung `details`, một mảng các mục `{ field, issue }` nêu từng field lỗi và quy tắc validation bị vi phạm; request có nhiều field lỗi PHẢI nhận một mục cho mỗi field lỗi.
- Mảng `details` PHẢI chỉ chứa đường dẫn field và thông báo validation; PHẢI KHÔNG echo giá trị payload đã gửi, stack trace, thông tin xác thực hay chi tiết provider.
- Response PHẢI KHÔNG lộ stack trace, thông tin xác thực, chi tiết provider hay raw request body.
- Thuốc không tồn tại và báo thức không tồn tại map tới HTTP 404; báo thức/thuốc không khớp map tới HTTP 409.
- Lỗi không lường trước map tới HTTP 500 `INTERNAL_ERROR` với cùng bốn trường ENG-02, không kèm stack trace hay chi tiết nội bộ.

## 4. Yêu cầu phi chức năng

- **NFR-001 — Biên đầu vào:** `time` đúng dạng `HH:mm`; `daysOfWeek` duy nhất trong `1..7`; `repeatIntervalMinutes` trong `1..1440`; `maxRepeats` trong `1..50`.
- **NFR-002 — Toàn vẹn ràng buộc thuốc:** Mọi báo thức đã lưu tham chiếu một thuốc tồn tại tại thời điểm tạo; `medicineId` không bao giờ thay đổi sau khi tạo.
- **NFR-003 — Bảo toàn contract frozen:** Hình dạng và ngữ nghĩa của frozen `alarm-occurrence-confirmation-v1` PHẢI KHÔNG thay đổi; `alarmId` là một tham chiếu tùy chọn riêng.
- **NFR-004 — Xử lý lỗi an toàn:** Response API PHẢI KHÔNG tiết lộ secret, stack trace hay raw payload.
- **NFR-005 — Phạm vi response có giới hạn:** Không đưa vào package mới, scheduler hay background worker; lịch và nhắc lặp do client điều khiển.

## 5. Mô hình dữ liệu

### MedicineAlarm

- `alarm-id`: định danh ổn định.
- `medicine-id`: tham chiếu tới thuốc sở hữu; bất biến sau khi tạo.
- `time`: giờ nhắc địa phương `HH:mm`.
- `days-of-week`: danh sách ISO weekday `1..7` không rỗng, không trùng.
- `enabled`: boolean.
- `repeat-interval-minutes`: số nguyên `1..1440`.
- `max-repeats`: số nguyên `1..50`.
- `created-at`, `updated-at`: timestamp persistence.

### DoseLog (mở rộng)

- `alarm-id`: tham chiếu tùy chọn tới báo thức mà lượt uống thuốc hoàn tất; vắng mặt với luồng thủ công "Uống ngay".

## 6. Xử lý lỗi

| Tình huống | Hành vi bắt buộc |
| :--- | :--- |
| API key thiếu/không hợp lệ | HTTP 401; response ENG-02 của feature auth hiện có |
| `time`, `daysOfWeek`, `repeatIntervalMinutes`, `maxRepeats`, `enabled` thiếu/không hợp lệ | HTTP 400 `BAD_REQUEST`; các trường ENG-02 cộng thêm `details: [{ field, issue }]`; không lưu |
| Body cập nhật không có field nào có thể thay đổi | HTTP 400 `BAD_REQUEST`; các trường ENG-02 cộng thêm `details: [{ field, issue }]`; không lưu |
| Cố thay đổi `medicineId` | HTTP 400 `BAD_REQUEST`; các trường ENG-02 cộng thêm `details: [{ field, issue }]`; không lưu |
| Domain invariant từ chối, không do hình dạng request | HTTP 400 `BAD_REQUEST`; chỉ các trường ENG-02, không có `details` |
| `medicineId` không tồn tại khi tạo báo thức | HTTP 404 Not Found; chỉ các trường ENG-02; không lưu |
| Báo thức không tồn tại khi cập nhật/xóa | HTTP 404 Not Found; chỉ các trường ENG-02 |
| `alarmId` không tồn tại khi tạo dose-log | HTTP 404 Not Found; không upload, không ghi log, không trừ tồn |
| `alarmId` thuộc về thuốc khác | HTTP 409 Conflict; không upload, không ghi log, không trừ tồn |
| Bất kỳ lỗi database không lường trước | HTTP 500 `INTERNAL_ERROR`; chỉ các trường ENG-02; không stack trace hay chi tiết nội bộ |

## 7. Tiêu chí chấp nhận (BDD)

- **AC1:** Cho trước một thuốc đã tồn tại, khi bên gọi tạo báo thức với `time="08:00"`, thì response là 201 và báo thức có `daysOfWeek=[1..7]`, `enabled=true`, `repeatIntervalMinutes=5`, `maxRepeats=6`.
- **AC2:** Cho trước không có thuốc nào với `medicineId="missing"`, khi bên gọi tạo báo thức, thì response là 404 và không báo thức nào được lưu.
- **AC3:** Cho trước hai thuốc đều có báo thức, khi bên gọi liệt kê báo thức với `medicineId` của một thuốc, thì chỉ báo thức của thuốc đó được trả về.
- **AC4:** Cho trước một báo thức đã tồn tại, khi bên gọi patch `enabled=false` và `repeatIntervalMinutes=10`, thì response là 200 với các giá trị đó và `medicineId` không đổi.
- **AC5:** Cho trước một báo thức đã tồn tại, khi bên gọi xóa nó, thì response là 204 và lần liệt kê sau không còn chứa nó.
- **AC6:** Cho trước một báo thức của thuốc A, khi dose log được tạo với `alarmId` đó và thuốc A, thì response bao gồm `alarmId` đó.
- **AC7:** Cho trước một báo thức của thuốc A, khi dose log được tạo với `alarmId` đó nhưng là thuốc B, thì response là 409.
- **AC8:** Cho trước `alarmId` không tồn tại, khi dose log được tạo với nó, thì response là 404 và không có upload ảnh hay trừ tồn.
- **AC9:** Cho trước body tạo báo thức không hợp lệ với `time="99:99"`, khi request tới `POST /api/alarms`, thì response là 400 với `error_code="BAD_REQUEST"` và `details=[{ field: "time", issue: "time must be HH:mm" }]`, và usecase không được gọi.
- **AC10:** Cho trước body tạo lỗi ở `maxRepeats` và `daysOfWeek`, khi request tới `POST /api/alarms`, thì response 400 liệt kê cả hai đường dẫn field lỗi trong `details`, và không giá trị field nào đã gửi bị echo lại.
- **AC11:** Cho trước một lỗi báo thức 404 hoặc lỗi không lường trước 500, khi response được trả về, thì nó chứa đúng `error_code`, `message`, `request_id`, và `timestamp`, không có mảng `details`.
- **AC12:** Cho trước app đã được compose, khi một request tạo báo thức JSON hợp lệ được gửi, thì việc parse body diễn ra trước routing báo thức để validation báo đúng field lỗi thực tế thay vì coi body là vắng mặt.

## 8. Định nghĩa hoàn thành

- Toàn bộ REQ và AC được triển khai với unit test và integration test.
- `npx tsc --noEmit`, `npx eslint .`, và `npx vitest run` đều pass.
- `dose-log` SPEC được cập nhật lên phiên bản bao gồm `alarmId` tùy chọn.
- `shared_context.md` ghi nhận contract `medicine-alarm-schedule-v1` và các quy tắc thứ tự HTTP middleware/error envelope.
- Không contract frozen, auth policy hay inventory semantics nào bị thay đổi.

## 9. Truy vết

| REQ | Domain / Usecase | Interface | Test |
| :--- | :--- | :--- | :--- |
| REQ-001 | API-key middleware; chuỗi middleware `createApp` | routes dưới `/api` | routes tests; test thứ tự parse body trong `tests/shared/app.test.ts` |
| REQ-002 | `CreateMedicineAlarmUseCase` | `POST /api/alarms` | usecase + schema tests |
| REQ-003 | Domain `MedicineAlarm` | schema create/update | domain + schema tests |
| REQ-004 | `ListMedicineAlarmsUseCase` | `GET /api/alarms` | usecase + schema tests |
| REQ-005 | `UpdateMedicineAlarmUseCase` | `PATCH /api/alarms/:alarmId` | usecase + schema tests |
| REQ-006 | `DeleteMedicineAlarmUseCase` | `DELETE /api/alarms/:alarmId` | usecase tests |
| REQ-007 | `CreateDoseLogUseCase` + alarm reader | `POST /api/dose-logs` | dose-log tests |
| REQ-008 | `AlarmError` + route error mapper | response lỗi | routes tests (400 `details`, hình dạng ENG-02 cho 404/409/500) |

## Lịch sử thay đổi

- **0.2.0:** Thêm quy tắc thứ tự HTTP middleware (request logging → guard API-key `/api` → `express.json()` → router dose-log → router alarm → router `/api` dùng chung → bắt lỗi → error mapper toàn cục) và làm rõ contract response `400 BAD_REQUEST`: `details: [{ field, issue }]` chỉ áp dụng cho lỗi ZodError trên `/api/alarms`, trong khi các response 400 `DomainError`, 404, 409 và 500 giữ bốn trường ENG-02 không có `details`. Thêm AC9–AC12. Thay đổi chỉ ở tài liệu; không thay đổi application code.
- **0.1.0:** Spec FORMAL ban đầu cho báo thức theo từng thuốc và linkage `alarmId` tùy chọn trong dose-log.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/medicine-alarms/SPEC.md` v0.2.0
- **Khuyến nghị:** Approve CRUD theo thuốc, linkage `alarmId` tùy chọn, thứ tự middleware canonical, và contract `details` của 400 trên `/api/alarms`; giữ scheduling/push ngoài scope backend.
- **Bằng chứng:** `.sdd/features/dose-log/SPEC.md` v0.3.0 occurrence tùy chọn; chuỗi middleware `src/shared/app.ts`; error mapper `src/interface/http/medicine-alarm-routes.ts`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` PASS 15 file/157 test.
- **Rủi ro và giả định:** `alarmId` là tùy chọn nên log hiện có vẫn hợp lệ; không có repeat engine phía server; `details` chỉ áp dụng cho `/api/alarms`.
- **Quyết định cần Human:** `/sdd-review`.

## Đánh giá cuối cùng của con người

- **Trạng thái:** PENDING
- **Quyết định:**
- **Người review:**
- **Thời điểm review:**
- **Theo dõi tiếp:**
