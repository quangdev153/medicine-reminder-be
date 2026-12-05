# Ngữ cảnh — medicine-alarms

## Gói ý định

- **MỤC TIÊU (WHAT):** Quản lý báo thức nhắc uống thuốc theo từng loại thuốc. Mỗi báo thức thuộc đúng một `medicineId`, có giờ báo `time` (`HH:mm`), lịch lặp `daysOfWeek` (mặc định hằng ngày, hoặc chọn các thứ trong tuần), trạng thái `enabled`, khoảng lặp nhắc lại `repeatIntervalMinutes` (mặc định `5`) và số lần nhắc lặp tối đa `maxRepeats` (mặc định `6`). Người dùng xác nhận đã uống bằng ảnh qua luồng `dose-log` hiện có; khi xác nhận thành công kèm `alarmId`, lượt nhắc hiện tại được coi là hoàn tất để Frontend hủy các mốc lặp còn lại.
- **LÝ DO (WHY):** Người dùng cần lịch nhắc gắn đúng thuốc và có cơ chế nhắc lại khi chưa uống, đồng thời cần một API tường minh để xác nhận hoàn tất lượt nhắc thay vì Frontend tự suy đoán. Việc liên kết `dose-log` với `alarmId` cho phép lịch sử uống thuốc truy vết được báo thức nguồn.
- **Định nghĩa hoàn thành (Definition of Done):** CRUD báo thức theo thuốc hoạt động đầy đủ: tạo, lấy danh sách theo một thuốc hoặc tất cả, cập nhật giờ/lịch lặp/khoảng lặp/số lần lặp/bật-tắt, xóa. Tạo báo thức yêu cầu `medicineId` tồn tại trong `medicine-inventory`, nếu không trả `404`. `dose-log` POST nhận `alarmId` tùy chọn; khi có, hệ thống kiểm tra báo thức tồn tại và thuộc đúng `medicineId` (`404`/`409` nếu sai), lưu `alarmId` vào nhật ký và trả lại trong response. Mọi endpoint nằm dưới `/api` và qua `x-api-key`; lỗi theo ENG-02 `{ error_code, message, request_id, timestamp }`, không lộ secret/stack trace. Lỗi validation `ZodError` trên `/api/alarms` trả `400 BAD_REQUEST` kèm `details: [{ field, issue }]` (chỉ đường dẫn trường và thông báo validation, không echo giá trị đã gửi); lỗi 404/409/500 giữ nguyên bốn trường ENG-02 không có `details`.

- **Ranh giới (Boundaries):** Cấu hình lịch báo thức theo thuốc; kiểm tra thuộc tính thuộc `medicine-inventory`; liên kết tùy chọn `alarmId` vào `dose-log`; API thuộc protected `/api`.
- **Ngoài phạm vi (Exclusions):** Không triển khai bộ đếm thời gian/push notification thực tế trên server; không thay đổi frozen `alarm-occurrence-confirmation-v1`, fixed-dose, Cloudinary hay daily summary; không có multi-user/account model; không deploy; không đổi API-key policy.

## Bản ghi mô tả lại

- **WHAT đã hiểu:** Mỗi thuốc có thể có nhiều báo thức; mỗi báo thức có giờ, các thứ lặp, trạng thái bật/tắt, khoảng lặp lại và số lần lặp tối đa. Khi xác nhận đã uống bằng ảnh, FE gửi kèm `alarmId` để BE ghi nhận và xác nhận lượt nhắc hiện tại đã xong.
- **WHY đã hiểu:** Nhắc lặp thúc đẩy tuân thủ uống thuốc; liên kết nhật ký với báo thức giúp truy vết và cho FE tín hiệu hủy mốc lặp.
- **Definition of Done đã hiểu:** CRUD chạy đúng contract; tạo báo thức kiểm tra thuốc tồn tại; dose-log nhận `alarmId` tùy chọn và lưu lại; auth và error contract giữ nguyên toàn dự án.
- **Ranh giới và ngoài phạm vi đã hiểu:** Không xây scheduler/push; không đổi contract đã frozen; chỉ mở rộng `dose-log` với field tùy chọn.
- **Giả định và điểm chưa biết:** (1) Định dạng ngày dùng ISO weekday `1`=Thứ Hai … `7`=Chủ Nhật, mặc định `[1,2,3,4,5,6,7]`. (2) `time` là giờ địa phương định dạng `HH:mm`, không kèm timezone; việc đặt lịch thực tế do client/hệ thống nhắc bên ngoài đảm nhiệm. (3) `repeatIntervalMinutes` trong `1..1440`; `maxRepeats` trong `1..50`. (4) `medicineId` bất biến sau khi tạo báo thức; muốn đổi thuốc phải xóa và tạo lại. (5) `alarmId` trong `dose-log` là tùy chọn để luồng "Uống ngay" không bắt buộc báo thức.

## Bảng thuật ngữ nghiệp vụ

| Thuật ngữ | Nghĩa trong feature |
| :--- | :--- |
| Medicine alarm | Định nghĩa lịch nhắc uống thuốc gắn với một `medicineId` |
| `time` | Giờ báo thức theo giờ địa phương, định dạng `HH:mm` |
| `daysOfWeek` | Các thứ lặp theo ISO weekday `1..7`; mặc định đủ 7 ngày |
| `repeatIntervalMinutes` | Khoảng phút giữa các lần nhắc lại khi chưa xác nhận uống |
| `maxRepeats` | Số lần nhắc lặp tối đa cho mỗi lượt báo |
| `enabled` | Báo thức có đang hoạt động hay không |
| Alarm occurrence | Một lượt phát sinh báo thức; dùng ở `dose-log` cho idempotency |
| Completion link | `alarmId` tùy chọn lưu trên dose log xác nhận lượt nhắc đã hoàn tất |

## Quy tắc nghiệp vụ và trạng thái

1. Mỗi báo thức thuộc đúng một `medicineId`; tạo báo thức với thuốc không tồn tại trả `404 Not Found`.
2. `time` bắt buộc, hợp lệ `HH:mm` (00:00–23:59).
3. `daysOfWeek` không rỗng, chỉ chứa số nguyên `1..7`, không trùng; mặc định đủ 7 ngày.
4. `repeatIntervalMinutes` mặc định `5`, phạm vi `1..1440`.
5. `maxRepeats` mặc định `6`, phạm vi `1..50`.
6. `enabled` mặc định `true`.
7. `medicineId` không đổi qua cập nhật; chỉ đổi giờ/lịch/khoảng lặp/số lần lặp/trạng thái.
8. Xóa báo thức không tồn tại trả `404`; xóa thành công trả `204`.
9. `dose-log` nhận `alarmId` tùy chọn; nếu có, báo thức phải tồn tại (`404`) và thuộc đúng `medicineId` (`409`), ngược lại không ghi log/trừ tồn.
10. Xác nhận dose log thành công là tín hiệu hoàn tất lượt nhắc: response trả `alarmId` để Frontend hủy các mốc lặp còn lại. Không có trạng thái báo thức nào bị mutate bởi việc xác nhận.
11. Lỗi không lộ secret, stack trace hay chi tiết provider.

## Các bên liên quan và ràng buộc

- **Bên liên quan chính:** Người dùng theo dõi lịch uống thuốc.
- **Người ra quyết định:** Chủ dự án (Human) — Bin.
- **Đầu vào kỹ thuật:** Express, TypeScript, Mongoose, Zod, Vitest — đã có binding trong Architecture Profile. Không thêm package mới.
- **Ràng buộc bảo mật/riêng tư:** Không trả/ghi secret; lỗi theo ENG-02.
- **Ràng buộc kiến trúc:** Clean Architecture; HTTP adapter không truy cập DB trực tiếp; domain không phụ thuộc adapter.
- **Ràng buộc cross-feature:** Giữ nguyên frozen `alarm-occurrence-confirmation-v1`; chỉ mở rộng `dose-log` với field tùy chọn.
- **Ràng buộc delivery:** `medicine-inventory`, `api-key-auth`, `dose-log` đã `READY`.

## Câu hỏi mở và hướng xử lý

| Câu hỏi | Trạng thái | Quyết định |
| :--- | :--- | :--- |
| Định dạng ngày lặp? | resolved | ISO weekday `1..7`, mặc định đủ 7 ngày. |
| Giá trị mặc định và biên? | resolved | `repeatIntervalMinutes=5` (`1..1440`), `maxRepeats=6` (`1..50`), `enabled=true`. |
| Đổi thuốc của báo thức? | resolved | Không hỗ trợ; `medicineId` bất biến. |
| Xác nhận uống có mutate báo thức? | resolved | Không; dose log lưu `alarmId` và response trả `alarmId` làm tín hiệu hoàn tất. |
| Báo thức của thuốc đã bị xóa? | out of scope | Feature không quản lý vòng đời báo thức khi thuốc vào trash; ghi nhận là known limitation. |

## Hồ sơ phương pháp

- **Độ sâu:** FORMAL
- **Lý do:** Thay đổi public API contract, persistence schema mới và mở rộng contract `dose-log`; ảnh hưởng lịch sử uống thuốc.
- **Mức rủi ro:** medium
- **Lộ trình review rủi ro cao:** Human review contract báo thức, ràng buộc `alarmId` với `medicineId`, và tính bất biến của frozen contract trước khi lock Spec; post-code review trước delivery.
- **Người sở hữu quyết định chưa chốt:** Chủ dự án (Human) — Bin.

## Bản ghi tác động thay đổi

- **Ý định, yêu cầu, kiến trúc hoặc giả định task đã thay đổi:** Tạo mới feature quản lý báo thức theo thuốc và mở rộng `dose-log` với `alarmId` tùy chọn.
- **Cần sửa Spec:** có — tạo `medicine-alarms` SPEC mới và cập nhật `dose-log` SPEC lên v0.3.0.
- **Ranh giới Feature Lock bị ảnh hưởng:** N/A (feature mới). Mở rộng phạm vi `dose-log` với linkage tùy chọn; không đổi frozen occurrence contract.
- **Phân loại thay đổi trạng thái quan trọng:** shared/public API contract + persistence schema + cross-feature contract.
- **Artifact downstream bị vô hiệu:** `dose-log` SPEC v0.2.0 chưa phản ánh `alarmId`; cần bump.
- **Hành động trace, test và sync bắt buộc:** test CRUD, validation, linkage; cập nhật `shared_context.md` contract `medicine-alarm-schedule-v1` (DRAFT).
- **Theo dõi review:** Human review SPEC/PLAN/TASKS trước execution.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/medicine-alarms/` — Context/Spec/Plan/Tasks và mở rộng `dose-log`.
- **Khuyến nghị:** Approve contract CRUD theo thuốc và linkage tùy chọn `alarmId`; giữ scheduler/push ngoài scope backend.
- **Bằng chứng:** `.sdd/README.md` registry; `dose-log` SPEC v0.2.0; composition hiện có trong `src/shared/app.ts`.
- **Rủi ro và giả định:** Không có push delivery; báo thức của thuốc bị xóa không được dọn; `alarmId` trên dose log là optional nên lịch sử cũ vẫn hợp lệ.
- **Phương án đã cân nhắc:** Không thêm field `alarmId` vào `dose-log` (bị loại vì user yêu cầu liên kết và tín hiệu hoàn tất tường minh).
- **Quyết định cần Human:** `/sdd-review` cho Context/Spec/Plan/Tasks.

## Đánh giá cuối cùng của con người

- **Trạng thái:** PENDING
- **Quyết định:**
- **Người review:**
- **Thời điểm review:**
- **Theo dõi tiếp:**
