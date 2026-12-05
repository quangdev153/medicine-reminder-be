# Kế hoạch — medicine-alarms

- Phiên bản: 0.1.1
- Trạng thái: DRAFT
- Feature: `medicine-alarms`
- Ngữ cảnh: `.sdd/features/medicine-alarms/CONTEXT.md`
- Spec: `.sdd/features/medicine-alarms/SPEC.md` v0.2.0
- Architecture Profile: `.sdd/architecture-profile.md` — Express, TypeScript, Mongoose, Zod, Vitest `APPROVED`; không cần binding mới.

## 1. Vị trí kiến trúc

```text
src/
├── domain/
│   └── medicine-alarm.ts                 # validation + schedule invariants
├── usecase/
│   ├── medicine-alarm-repository.ts      # port
│   ├── create-medicine-alarm.ts          # REQ-002, REQ-003
│   ├── list-medicine-alarms.ts           # REQ-004
│   ├── update-medicine-alarm.ts          # REQ-005
│   ├── delete-medicine-alarm.ts          # REQ-006
│   └── dose-log-alarm-reader.ts          # port used by dose-log link
├── infra/mongodb/
│   ├── medicine-alarm-model.ts
│   └── mongoose-medicine-alarm-repository.ts
├── interface/http/
│   ├── medicine-alarm-schemas.ts
│   ├── medicine-alarm-controller.ts
│   └── medicine-alarm-routes.ts
└── shared/
    └── medicine-alarm-composition.ts
```

Phụ thuộc hướng vào trong: interface → usecase → domain; infra triển khai các port của usecase; domain chỉ import `DomainError`.

## 2. Luồng dữ liệu

### CRUD

```text
HTTP /api/alarms
  → api-key middleware
  → medicine-alarm-routes
  → MedicineAlarmController
  → Zod schema
  → UseCase
  → MedicineAlarm (domain validation)
  → MedicineAlarmRepository (Mongoose)
```

### Thứ tự middleware cấp app (ràng buộc cho `/api/alarms` và `/api/dose-logs`)

`createApp` lắp chuỗi theo đúng thứ tự này; các router parse JSON body KHÔNG ĐƯỢC mount trước `express.json()`:

```text
requestLoggingMiddleware
→ /api API-key guard (createApiKeyAuthMiddleware)
→ express.json()           # body parsing precedes all JSON-body routers
→ /api/dose-logs router
→ /api/alarms router
→ shared /api inventory router
→ requestErrorCaptureMiddleware (records error for the logger)
→ global errorMapper
```

Chính thứ tự này khiến validation Zod của báo thức báo đúng field lỗi thực tế (`details`) thay vì coi một body hợp lệ là vắng mặt.

### Liên kết xác nhận uống thuốc

```text
POST /api/dose-logs (multipart photo + optional alarmId)
  → CreateDoseLogUseCase
  → DoseLogAlarmReader.findById(alarmId)
      absent        → 404 ALARM_NOT_FOUND
      medicine ≠    → 409 ALARM_MEDICINE_MISMATCH
  → existing media/inventory/log flow unchanged
  → DoseLog.alarmId persisted
  → response includes alarmId (completion signal)
```

## 3. Thiết kế lưu trữ

Collection Mongoose `MedicineAlarm`:

| Trường | Kiểu | Ràng buộc |
| :--- | :--- | :--- |
| `alarmId` | String | bắt buộc, unique |
| `medicineId` | String | bắt buộc, có index |
| `time` | String | bắt buộc, `HH:mm` |
| `daysOfWeek` | `[Number]` | bắt buộc, ISO `1..7` |
| `enabled` | Boolean | bắt buộc |
| `repeatIntervalMinutes` | Number | bắt buộc |
| `maxRepeats` | Number | bắt buộc |
| timestamps | Date | tự động |

Index: `{ medicineId: 1, time: 1 }` phục vụ liệt kê theo thuốc.

Mở rộng `DoseLog`: thêm `alarmId: String | null` (mặc định `null`). Tài liệu hiện có vẫn hợp lệ; không cần migration vì field là tùy chọn.

## 4. Contract

- Port nội bộ `MedicineAlarmRepository` (create/findById/findByMedicineId/listAll/save/delete).
- Port nội bộ `DoseLogAlarmReader` (findById → `{ id, medicineId } | null`).
- Public HTTP contract được tài liệu hóa trong `.sdd/features/medicine-alarms/SPEC.md`.
- Cross-feature contract `medicine-alarm-schedule-v1` được ghi nhận trong `.sdd/shared_context.md` dạng DRAFT.
- Frozen `alarm-occurrence-confirmation-v1` giữ nguyên.

## 5. Kiểm tra hợp lệ

| Trường | Quy tắc |
| :--- | :--- |
| `time` | `/^([01]\d|2[0-3]):[0-5]\d$/` |
| `daysOfWeek` | không rỗng, duy nhất, số nguyên `1..7` |
| `repeatIntervalMinutes` | số nguyên `1..1440` |
| `maxRepeats` | số nguyên `1..50` |
| `enabled` | boolean |
| create `medicineId` | không rỗng, thuốc phải tồn tại |
| update | ít nhất một field có thể thay đổi; `medicineId` bị từ chối |

Domain validate lại để usecase không thể bypass invariant; Zod cung cấp lỗi ở ranh giới API.

## 6. Ánh xạ lỗi

`AlarmError` mới phản chiếu `DoseLogCreationError`:

| Code | Status | Message |
| :--- | :--- | :--- |
| `MEDICINE_NOT_FOUND` | 404 | Medicine not found |
| `ALARM_NOT_FOUND` | 404 | Alarm not found |
| `ALARM_MEDICINE_MISMATCH` | 409 | Alarm belongs to a different medicine |

Mapper cấp route trong `medicine-alarm-routes.ts`:

| Nguồn lỗi | Status | Body |
| :--- | :--- | :--- |
| `AlarmError` | status của nó (404/409) | `{ error_code, message, request_id, timestamp }` |
| `ZodError` | 400 | `{ error_code: 'BAD_REQUEST', message: 'Invalid request', details: [{ field, issue }], request_id, timestamp }` |
| `DomainError` | 400 | `{ error_code: 'BAD_REQUEST', message: 'Invalid request', request_id, timestamp }` (không có `details`) |
| mọi lỗi khác | 500 | `{ error_code: 'INTERNAL_ERROR', message: 'Internal server error', request_id, timestamp }` |

`details[].field` là đường dẫn Zod issue dạng dấu chấm (`'(root)'` cho issue không có path) và `details[].issue` là message validation của Zod. Mapper không bao giờ echo giá trị đã gửi, stack trace, thông tin xác thực hay chi tiết provider. `errorMapper` toàn cục và mapper của route dose-log giữ hình dạng ENG-02 bốn trường không có `details`; `details` chỉ là contract của `/api/alarms`.

## 7. Ghép nối và đấu dây

- `createMedicineAlarmComposition(medicines)` dựng repository, bốn usecase, controller, routes.
- `MedicineInventoryComposition` expose repository `medicines` để composition báo thức và dose-log dùng chung một nguồn.
- `createApp` mount `requestLoggingMiddleware`, guard auth `/api`, `express.json()`, rồi `/api/dose-logs`, `/api/alarms`, và router inventory `/api` dùng chung, tiếp theo là `requestErrorCaptureMiddleware` và `errorMapper`.
- `express.json()` PHẢI nằm trước cả `/api/alarms` và `/api/dose-logs`; dời một router có body lên trước nó sẽ làm hỏng việc báo field của Zod.
- `createDoseLogComposition` nhận alarm repository dưới dạng `DoseLogAlarmReader`.

## 8. Rủi ro và giảm thiểu

| Rủi ro | Giảm thiểu |
| :--- | :--- |
| Báo thức tồn tại lâu hơn thuốc đã bị chuyển vào trash | Known limitation đã tài liệu hóa; danh sách không yêu cầu thuốc còn hiện diện |
| `alarmId` tùy chọn làm hỏng client hiện có | Field là tùy chọn; response chỉ thêm `alarmId: null`, thuần bổ sung |
| Trùng lượt báo thức cho cùng một giờ | Feature cho phép nhiều báo thức; không có ràng buộc unique theo thiết kế |
| Coupling cross-feature | Port `DoseLogAlarmReader` hẹp giữ dose-log độc lập với các usecase báo thức |
| Nhập nhằng timezone | `time` là `HH:mm` theo giờ địa phương của client; backend không đặt lịch |

## 9. Chiến lược kiểm thử

- Domain: invariant lịch, giá trị mặc định, khoảng không hợp lệ.
- Usecase: tạo khi thiếu thuốc, filter danh sách, tính bất biến/ít nhất một field của update, xóa trả 404.
- Schema: `HH:mm`, tính duy nhất weekday, biên, update body rỗng.
- Routes: cổng 401, mapping 404/409/400, xóa 204, hình dạng ENG-02; 400 trên `/api/alarms` bao gồm `details` với (các) field lỗi và không bao giờ echo giá trị đã gửi.
- Wiring app: `express.json()` chạy trước routing báo thức, được chứng minh bằng việc gửi một JSON body hợp lệ nhưng có một field không hợp lệ và khẳng định `details` của 400 nêu đúng field đó.
- Dose-log: `alarmId` được lưu, báo thức không tồn tại trả 404, khác thuốc trả 409, bỏ qua `alarmId` vẫn chạy.

## 10. Hoàn tác

Feature mang tính bổ sung: gỡ mount `/api/alarms` và phần xử lý `alarmId` tùy chọn để hoàn tác. `alarmId` cho phép null, nên tài liệu đã lưu vẫn đọc được mà không cần đổi code.
