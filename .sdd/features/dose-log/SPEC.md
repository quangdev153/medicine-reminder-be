# Đặc tả — dose-log

- Phiên bản: 0.3.0
- Trạng thái: DRAFT
- Feature: `dose-log`
- Context: `.sdd/features/dose-log/CONTEXT.md` — `APPROVED` bởi Human reviewer Bin, 2026-11-27.
- Dependencies: `medicine-inventory` và `api-key-auth` — READY theo `.sdd/README.md`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED` bởi Human Final Review; `cloudinary`, `multer`, và `@types/multer` đã được cài trong `package.json`/`package-lock.json` và ba exact verification command đã PASS ngày 2026-11-27. Cài đặt dependency đã hoàn tất và không phải task đầu tiên trong `TASKS.md`.
- Required bindings: TypeScript, Express, Mongoose, Zod, Vitest, Cloudinary Node.js SDK (`cloudinary`) `^2.11.0`, Multer (`multer`) `^2.5.0`, và `@types/multer` `^2.3.0` — đã approved và ghi trong `package.json`/`package-lock.json`.
- Exact verification: `npx tsc --noEmit` — PASS; `npx eslint .` — PASS; `npx vitest run --passWithNoTests` — PASS (4 file, 24 test).

- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human review tính nhất quán tồn kho/idempotency, kiểm tra/riêng tư/retention của ảnh, compensation Cloudinary, protected API boundary và error contract trước execution; post-code security review đã persist trước delivery.

## 1. Ngữ cảnh & Mục tiêu

Ghi nhận mỗi lần uống thuốc đã xác nhận cùng occurrence, thời điểm và ảnh bằng chứng bắt buộc; giữ nguyên việc trừ tồn kho idempotent qua contract `alarm-occurrence-confirmation-v1` đã frozen; và cung cấp tổng số liệu mô tả theo từng medicine mỗi ngày. Bản tổng hợp báo cáo số lần uống quan sát được và số viên đã uống, không phải mức tuân thủ so với lịch. Feature này không thêm lập lịch báo thức hay mục tiêu số liều mỗi ngày.

## 2. Tác nhân & Vai trò

- **Internal API caller:** Tạo dose log và đọc lịch sử/bản tổng hợp ngày của dose-log. Request nằm dưới `/api` và đi qua boundary xác thực `x-api-key` hiện có.
- **Medicine inventory:** Cung cấp sự tồn tại của medicine và fixed `pillsPerDose`, đồng thời sở hữu việc trừ tồn kho idempotent theo `medicineId` + `alarmOccurrenceId` dưới contract đã frozen.
- **Cloudinary:** Lưu ảnh bắt buộc trong folder `medicine-reminder/dose-logs`; trả về HTTPS `secure_url` và `public_id` để persist/compensation.
- **System:** Lưu dose log bất biến, thực thi hành vi duplicate, nhóm bản tổng hợp ngày theo `Asia/Ho_Chi_Minh`, và phát lỗi ENG-02 an toàn.

Feature này không thiết lập danh tính riêng của caller hay thêm phân quyền ngoài API-key gate hiện có.

## 3. Yêu cầu chức năng

### Protected API và hành vi dùng chung

**REQ-001 — Giữ nguyên protected API boundary**
- KHI một request nhắm tới endpoint dose-log dưới `/api`, hệ thống PHẢI yêu cầu boundary xác thực API-key hiện có trước khi xử lý dose-log.
- NẾU xác thực thất bại, THÌ hành vi `api-key-auth` hiện có PHẢI trả HTTP 401 với đúng các trường ENG-02 `error_code`, `message`, `request_id`, và `timestamp`, không tiết lộ credentials hay provider details.

### Tạo dose log

**REQ-002 — Tạo dose log bất biến kèm ảnh bắt buộc**
- KHI một caller đã xác thực gửi request dose-log hợp lệ chứa `medicineId`, `takenAt`, `alarmOccurrenceId` tùy chọn, và đúng một ảnh, hệ thống PHẢI tạo bản ghi dose-log bất biến chứa tham chiếu medicine, định danh occurrence, thời điểm uống, số viên cố định dùng cho lần uống, và HTTPS `secure_url` của Cloudinary làm `photoUrl`.
- KHI request bỏ trống `alarmOccurrenceId` hoặc cung cấp giá trị rỗng/chỉ khoảng trắng (luồng thủ công "Uống ngay"), hệ thống PHẢI coi định danh occurrence là vắng mặt và PHẢI sinh idempotency key phía server có dạng `manual-<uuid>` cho log mới. Key được sinh PHẢI là định danh occurrence lưu trên log và PHẢI KHÔNG được dùng để thỏa mãn occurrence do caller cung cấp.
- Key `manual-<uuid>` được sinh PHẢI duy nhất tại thời điểm sinh; do đó request thủ công không bao giờ replay một log trước đó và luôn đại diện cho một lần uống mới.
- Request PHẢI KHÔNG tự chọn hay override lượng trừ tồn kho; lượng đó PHẢI là fixed `pillsPerDose` hiện có của medicine.
- KHI request cung cấp `alarmId` tùy chọn, hệ thống PHẢI resolve báo thức đó và PHẢI lưu nó làm tham chiếu báo thức của lần uống; NẾU báo thức không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found mà không upload, persist hay trừ tồn; NẾU báo thức thuộc `medicineId` khác, THÌ hệ thống PHẢI trả HTTP 409 Conflict mà không có các side effect đó.
- KHI `alarmId` bị bỏ trống hoặc rỗng, hệ thống PHẢI coi là vắng mặt và giữ nguyên hành vi uống thủ công hiện có.
- Response thành công PHẢI bao gồm `alarmId` (hoặc `null`) làm tín hiệu hoàn tất để Frontend hủy các lượt nhắc lặp còn lại; việc xác nhận lần uống PHẢI KHÔNG làm thay đổi bản ghi báo thức.
- Ảnh PHẢI được upload vào Cloudinary folder `medicine-reminder/dose-logs` và giữ vĩnh viễn cùng log bất biến; không áp dụng xóa theo TTL.
- Service credentials PHẢI được đọc từ runtime configuration tên `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, và `CLOUDINARY_API_SECRET`; không secret nào PHẢI được lưu trong source-controlled configuration.

**REQ-003 — Kiểm tra dữ liệu ảnh đầu vào**
- KHI tạo dose log mới, caller PHẢI cung cấp đúng một ảnh có định dạng được hỗ trợ phát hiện/khai báo là JPEG, PNG, hoặc WebP và kích thước tối đa 5 MB.
- NẾU ảnh bị thiếu, có nhiều ảnh, không được hỗ trợ, sai định dạng, hoặc vượt 5 MB, THÌ hệ thống PHẢI từ chối request bằng lỗi ENG-02 an toàn và PHẢI KHÔNG upload ảnh, persist dose log hay trừ tồn kho.
- Hệ thống PHẢI KHÔNG chỉ dựa vào phần mở rộng tên file để xác định loại ảnh được hỗ trợ.

**REQ-004 — Resolve medicine và fixed dose**
- KHI xử lý dose log mới, hệ thống PHẢI resolve medicine tương ứng và fixed `pillsPerDose` của nó qua boundary medicine-inventory.
- NẾU `medicineId` không tồn tại, THÌ hệ thống PHẢI trả HTTP 404 Not Found và PHẢI KHÔNG upload ảnh, persist dose log hay trừ tồn kho.
- Hệ thống PHẢI dùng lượng viên cố định đã resolve cho cả việc trừ tồn kho và lượng của dose-log; lượng do client cung cấp PHẢI KHÔNG override giá trị đó.

**REQ-005 — Idempotency theo alarm occurrence**
- KHI request cung cấp `alarmOccurrenceId` đã được lưu cho cùng `medicineId`, hệ thống PHẢI trả HTTP 200 với dose log gốc đã lưu và PHẢI KHÔNG upload lại ảnh của request hay trừ tồn kho lần nữa.
- NẾU `alarmOccurrenceId` được cung cấp đã gắn với `medicineId` khác, THÌ hệ thống PHẢI trả HTTP 409 Conflict và PHẢI KHÔNG upload ảnh mới, persist dose log khác hay trừ tồn kho.
- KHI request bỏ trống `alarmOccurrenceId` (luồng thủ công "Uống ngay"), key `manual-<uuid>` do server sinh từ REQ-002 PHẢI là định danh occurrence, nên idempotency replay chỉ áp dụng cho caller về sau dùng lại đúng key đã sinh đó.
- Quy tắc duplicate PHẢI được đánh giá trước khi upload ảnh mới.
- Với duplicate cùng medicine nhưng `takenAt` hoặc ảnh thay đổi, hệ thống PHẢI trả log gốc không đổi và bỏ qua giá trị mới; đây là giả định làm rõ đã approved.

**REQ-006 — Phối hợp upload Cloudinary với lỗi persist/trừ tồn**
- KHI request mới vượt qua validation và resolve medicine, hệ thống PHẢI upload ảnh trước khi persist dose-log và trừ tồn kho.
- NẾU persist MongoDB hoặc trừ tồn kho báo thất bại sau upload, THÌ hệ thống PHẢI gửi yêu cầu xóa Cloudinary best-effort cho object vừa upload bằng `public_id` của nó và PHẢI trả lỗi ENG-02 an toàn.
- Hệ thống PHẢI KHÔNG tuyên bố rằng các thao tác Cloudinary và MongoDB/inventory cùng tham gia một transaction phân tán nguyên tử.
- Xóa ảnh best-effort PHẢI KHÔNG được trình bày như rollback của một khoản trừ tồn kho đã commit.

### Lịch sử và bản tổng hợp ngày

**REQ-007 — Đọc lịch sử dose-log**
- KHI caller đã xác thực yêu cầu lịch sử dose-log, hệ thống PHẢI trả các dose log đã lưu cùng tham chiếu medicine, định danh occurrence, thời điểm uống, số viên cố định đã uống và `photoUrl`.
- Dose log PHẢI bất biến trong MVP; feature này PHẢI KHÔNG công bố hành vi cập nhật hay xóa.

**REQ-008 — Trả bản tổng hợp ngày mang tính mô tả**
- KHI caller đã xác thực yêu cầu bản tổng hợp ngày cho một ngày, hệ thống PHẢI trả theo từng medicine `takenCount` (số dose log hợp lệ của medicine/ngày đó) và `totalPillsTaken` (tổng fixed `pillsPerDose` do các log đó ghi nhận).
- Ngày mặc định PHẢI là ngày lịch hiện tại theo `Asia/Ho_Chi_Minh`.
- TRONG TRƯỜNG HỢP caller cung cấp `date=YYYY-MM-DD`, hệ thống PHẢI tổng hợp đúng ngày lịch đó dùng cùng timezone.
- Bản tổng hợp ngày PHẢI chỉ mang tính mô tả; nó PHẢI KHÔNG chia cho số liều kỳ vọng hay tuyên bố tỷ lệ hoàn thành/tuân thủ.
- NẾU `date` sai định dạng hoặc đại diện ngày lịch không hợp lệ, THÌ hệ thống PHẢI trả lỗi validation ENG-02 an toàn và PHẢI KHÔNG lặng lẽ thay bằng ngày khác.

### Error contract và an toàn secret

**REQ-009 — Trả lỗi an toàn**
- NẾU validation request, resolve medicine, trừ tồn kho, persist, hoặc xử lý image-provider thất bại, THÌ hệ thống PHẢI trả HTTP error đã làm sạch dùng đúng `{ error_code, message, request_id, timestamp }`.
- Response PHẢI KHÔNG tiết lộ stack traces, Cloudinary credentials, provider details, `public_id` đã upload, hay nội dung multipart thô.
- Medicine không tồn tại ánh xạ sang HTTP 404; conflict occurrence khác medicine ánh xạ sang HTTP 409; hành vi xác thực giữ HTTP 401 theo feature hiện có.

## 4. Yêu cầu phi chức năng

- **NFR-001 — Hiệu ứng tồn kho idempotent:** Với mỗi `alarmOccurrenceId`, tối đa một khoản trừ tồn kho PHẢI được áp dụng; request duplicate cùng medicine trả log đã persist đầu tiên mà không upload/trừ lần nữa.
- **NFR-002 — Nhất quán fixed-dose:** Phần đóng góp `totalPillsTaken` và khoản trừ tồn kho của mọi log mới PHẢI dùng `pillsPerDose` đã resolve của medicine; trường lượng do client gửi không thể override.
- **NFR-003 — Giới hạn ảnh:** Một dose log mới PHẢI nhận đúng một ảnh JPEG/PNG/WebP không quá 5 MB; ảnh không hợp lệ PHẢI không gây upload, ghi log hay trừ tồn.
- **NFR-004 — Ngữ nghĩa ngày:** Nhóm theo ngày PHẢI dùng `Asia/Ho_Chi_Minh`; input ngày tường minh PHẢI khớp chặt `YYYY-MM-DD` và ngày không hợp lệ PHẢI bị từ chối. Spec này không đưa ra ngưỡng hiệu năng hay độ trễ nào.
- **NFR-005 — Giữ ảnh vĩnh viễn:** Ảnh dose-log đã persist thành công PHẢI không bị xóa tự động theo TTL; việc xóa chỉ giới hạn ở compensation best-effort sau lỗi persist/trừ tồn sau upload.
- **NFR-006 — Xử lý lỗi và secret an toàn:** Response API và log PHẢI không tiết lộ API key, Cloudinary secrets, provider details, hay stack traces.
- **NFR-007 — Trung thực về external side effect:** Implementation PHẢI ghi rõ cleanup Cloudinary là best-effort và không thể rollback khoản trừ tồn kho đã commit; không tuyên bố bảo đảm transaction phân tán.

## 5. Mô hình dữ liệu

Bản ghi khái niệm trung lập với công nghệ; schema và adapter cụ thể của implementation được hoãn sang Plan sau khi profile sẵn sàng.

### DoseLog

- `dose-log-id`: định danh ổn định cho log đã persist.
- `medicine-id`: tham chiếu medicine.
- `alarm-occurrence-id`: định danh occurrence duy nhất dùng cho idempotency; do caller cung cấp khi có, ngược lại do server sinh dạng `manual-<uuid>` cho luồng thủ công "Uống ngay" (REQ-002).
- `alarm-id`: tham chiếu tùy chọn tới định nghĩa `medicine-alarms` mà lần uống này hoàn tất lượt nhắc; vắng mặt với lần uống thủ công hoặc không liên kết.
- `taken-at`: thời điểm uống do caller cung cấp, biểu diễn dạng timestamp ISO-8601; đây là giả định làm rõ đã approved.
- `pills-taken`: fixed `pillsPerDose` đã resolve từ medicine-inventory, không phải override của caller.
- `photo-url`: HTTPS `secure_url` của Cloudinary.
- `cloudinary-public-id`: định danh tạm/ vận hành chỉ giữ khi cần cho compensation best-effort; việc có persist nó sau thành công hay không là quyết định implementation cho Plan và PHẢI KHÔNG bị lộ qua response API.
- `created-at`: timestamp persist nếu thiết kế persistence đã approved yêu cầu.

Quy tắc duy nhất/nhất quán: `alarm-occurrence-id` xác định tối đa một dose log; nếu duplicate ánh xạ tới medicine khác, trả conflict. Duplicate cùng medicine trả log đầu tiên không đổi. Khi caller bỏ trống `alarm-occurrence-id`, server gán giá trị `manual-<uuid>` mới và không xảy ra replay.

### DailySummary (response phái sinh)

- `medicine-id`
- `taken-count`: số log hợp lệ được nhóm vào ngày lịch địa phương được yêu cầu.
- `total-pills-taken`: tổng fixed `pills-taken` của từng log.

Bản tổng hợp này không có mẫu số số liều kỳ vọng và không phải phần trăm hoàn thành.

## 6. Xử lý lỗi

| Tình huống | Hành vi bắt buộc |
| :--- | :--- |
| API key thiếu/không hợp lệ | HTTP 401; response ENG-02 của feature auth hiện có |
| Thiếu/không hợp lệ trường bắt buộc hoặc `takenAt` không hợp lệ | Lỗi validation ENG-02 an toàn; không upload, persist hay trừ tồn |
| Ảnh thiếu/nhiều/không hỗ trợ/quá 5 MB | Lỗi validation ENG-02 an toàn; không upload, persist hay trừ tồn |
| `medicineId` không tồn tại | HTTP 404 Not Found; không upload, persist hay trừ tồn |
| `alarmId` không tồn tại khi tạo | HTTP 404 Not Found; không upload, persist hay trừ tồn |
| `alarmId` thuộc medicine khác | HTTP 409 Conflict; không upload, persist hay trừ tồn |
| Occurrence đã tồn tại cho cùng medicine | HTTP 200 với dose log gốc; không upload hay trừ tồn lần hai |
| Occurrence đã tồn tại cho medicine khác | HTTP 409 Conflict; không upload, log hay trừ tồn mới |
| Bỏ trống `alarmOccurrenceId` (lần uống thủ công) | Được chấp nhận; server sinh `manual-<uuid>` duy nhất; coi là lần uống mới |
| Query `date` không hợp lệ | Lỗi validation ENG-02 an toàn; không lặng lẽ fallback ngày khác |
| Upload Cloudinary thất bại | Lỗi ENG-02 an toàn; không log hay trừ tồn |
| Persist hoặc trừ tồn kho thất bại sau upload | Xóa best-effort object vừa upload bằng `public_id`; lỗi ENG-02 an toàn; không tuyên bố atomicity chéo service |
| Bất kỳ lỗi provider/database bất ngờ | Response ENG-02 đã làm sạch; không provider detail, credential, dữ liệu file thô hay stack trace |

Ánh xạ HTTP status cho lỗi validation chung và lỗi provider PHẢI tuân theo ánh xạ lỗi ENG-02/application đã approved trong Plan; Spec này cố định các trường hợp 401, 404, và 409 ở trên.

## 7. Tiêu chí chấp nhận

1. POST hợp lệ đã xác thực dưới `/api/dose-logs` persist log bất biến với medicine, occurrence, thời điểm uống, lượng viên cố định và HTTPS `photoUrl`; `alarmOccurrenceId` bị bỏ trống được chấp nhận và persist thành key `manual-<uuid>` do server sinh.
2. Request không thể override `pillsPerDose`; khoản trừ tồn kho và lượng viên được lưu dùng fixed dose đã resolve của medicine.
3. Chấp nhận đúng một ảnh JPEG/PNG/WebP không lớn hơn 5 MB; ảnh thiếu, nhiều, không hỗ trợ, sai định dạng hoặc quá cỡ không gây upload, persist hay trừ tồn kho.
4. Ảnh được upload vào `medicine-reminder/dose-logs`; HTTPS `secure_url` của nó được lưu làm `photoUrl` và được giữ không TTL sau khi tạo log thành công.
5. Occurrence duplicate cùng medicine trả HTTP 200 với log đã lưu đầu tiên, kể cả khi `takenAt` hoặc ảnh về sau khác; ảnh về sau không được upload và tồn kho không bị trừ lần nữa.
6. Occurrence duplicate gắn với medicine khác trả HTTP 409 mà không có upload, dose log hay khoản trừ mới.
7. Medicine không tồn tại trả HTTP 404 và không gây upload ảnh, persist log hay trừ tồn kho.
8. Persist/trừ tồn thất bại sau khi upload ảnh kích hoạt xóa best-effort bằng `public_id` và response ENG-02 đã làm sạch; không tuyên bố transaction phân tán hay rollback tồn kho đã commit.
9. Lịch sử trả các dose log đã lưu mà không có endpoint thay đổi.
10. Bản tổng hợp ngày trả `takenCount` và `totalPillsTaken` theo từng medicine, dùng ngày lịch `Asia/Ho_Chi_Minh` và `date=YYYY-MM-DD` tùy chọn nghiêm ngặt; nó không báo cáo mức hoàn thành theo lịch.
11. Query ngày không hợp lệ bị từ chối an toàn thay vì lặng lẽ mặc định.
12. Error response chứa đúng các trường an toàn đã approved và không bao giờ tiết lộ API key, Cloudinary credentials, provider detail, dữ liệu file thô hay stack traces.
13. Ngữ nghĩa frozen `alarm-occurrence-confirmation-v1` hiện có giữ nguyên; không có trường `dosesPerDay` hay lịch báo thức nào được thêm.

## 8. Ngoài phạm vi

- Thêm lập lịch báo thức, gửi thông báo, hay lịch số liều kỳ vọng mỗi ngày.
- Thêm `dosesPerDay`/`doses_per_day` vào medicine-inventory hoặc thay đổi contract đã frozen của nó.
- Client override fixed `pillsPerDose`.
- Sửa/xóa dose-log, cleanup theo TTL, hay retention ảnh do người dùng cấu hình.
- Phân tích ảnh, OCR, chẩn đoán, tư vấn thuốc, hay nhận diện.
- Tài khoản người dùng, phân quyền theo người dùng, phân vùng multi-tenant, hay thiết kế lại API-key authentication.
- Tuyên bố transaction nguyên tử giữa Cloudinary và MongoDB/inventory.
- Triển khai hoặc cung cấp secret cho production.

## Đợt đánh giá chất lượng đối kháng

### Phân tích trước rủi ro

- **Thất bại:** Request duplicate upload nhiều ảnh hoặc trừ tồn kho lặp lại. **Impact:** dữ liệu riêng bị mồ côi và tồn kho sai. **Disposition:** `clarified rule` — tra cứu duplicate diễn ra trước upload; cùng medicine trả log đầu tiên, medicine khác gây conflict.
- **Thất bại:** Metadata multipart được tin cậy mà không kiểm tra định dạng/kích thước ảnh được hỗ trợ thực tế. **Impact:** nội dung bất ngờ bị lưu hoặc dùng tài nguyên vượt giới hạn approved. **Disposition:** `clarified rule` — đúng một JPEG/PNG/WebP tối đa 5 MB; không chỉ dựa vào phần mở rộng tên file. Cơ chế phát hiện nội dung file chính xác là quyết định Plan trong ràng buộc các package đã approved.
- **Thất bại:** Khoản trừ tồn kho commit nhưng về sau báo thất bại, kích hoạt xóa ảnh trong khi tồn kho đã thay đổi. **Impact:** log/ảnh và tồn kho lệch nhau. **Disposition:** `deferred implementation consistency risk` — Plan phải kiểm tra kết quả/boundary transaction của inventory usecase và định nghĩa thứ tự/bằng chứng lỗi an toàn; không hứa atomicity chéo service.
- **Thất bại:** Tỷ lệ hoàn thành theo lịch bị tự tạo từ fixed dose hoặc alarm occurrence. **Impact:** dữ liệu tuân thủ gây hiểu nhầm. **Disposition:** `clarified rule` — chỉ trả `takenCount`/`totalPillsTaken` mang tính mô tả; không mẫu số theo lịch.
- **Thất bại:** Cloudinary credential/lỗi provider hoặc dữ liệu ảnh thô lọt tới client/log. **Impact:** lộ credential hoặc lộ ảnh nhạy cảm. **Disposition:** `clarified rule` — credentials chỉ ở runtime và lỗi ENG-02 đã làm sạch; logging vận hành và boundary truy cập phải được kiểm chứng trong Plan/review.
- **Thất bại:** Giữ ảnh vĩnh viễn xung đột với yêu cầu xóa về sau hoặc chính sách vận hành. **Impact:** ảnh sức khỏe nhạy cảm còn truy cập được lâu hơn dự kiến. **Disposition:** `approved decision` — Human chọn rõ giữ vĩnh viễn cùng log bất biến và không TTL; thay đổi điều này cần review/cập nhật scope mới.

### Đi lại theo nghiệp vụ

- **Luồng bình thường:** Validate request và ảnh → resolve medicine và fixed dose → phát hiện occurrence duplicate → upload Cloudinary → thực hiện trừ tồn kho idempotent và persist dose log bất biến → trả log. Plan phải chốt thứ tự persist/trừ tồn chính xác trong khi giữ ngữ nghĩa duplicate và cleanup đã approved.
- **Luồng lỗi:** Input/ảnh không hợp lệ bị từ chối trước side effect; medicine thiếu trả 404 trước upload; duplicate khác medicine trả 409 trước upload; lỗi provider hoặc thao tác về sau trả ENG-02 đã làm sạch, kèm cleanup ảnh best-effort khi đã có upload.
- **Boundary/chuyển trạng thái:** API vẫn nằm dưới `/api` đã xác thực hiện có; dose log chỉ create/read; inventory dùng contract occurrence fixed-dose của nó; không thêm trạng thái schedule.
- **Actor/authorization:** API-key hiện có chỉ chứng minh việc nắm shared key; không đưa vào danh tính người dùng hay phân vùng sở hữu.
- **Duplicate/concurrency:** Tính duy nhất của occurrence và trừ tồn kho tối đa một lần là bắt buộc; duplicate cùng medicine trả log gốc; xử lý duplicate đồng thời phải tránh upload trùng và log trùng. Chiến lược persist chính xác ở cấp Plan.
- **Vòng đời dữ liệu:** Log và ảnh thành công là bất biến/vĩnh viễn, không TTL. Chỉ cho phép cleanup best-effort ảnh vừa upload sau luồng create thất bại.

## Khóa tính năng

- **Locked scope:** Hành vi POST/GET dose-log được bảo vệ; ảnh bắt buộc có giới hạn; `alarmOccurrenceId` tùy chọn với `manual-<uuid>` do server sinh cho luồng uống thủ công; Cloudinary folder và HTTPS URL; fixed inventory dose; hành vi occurrence idempotent; log bất biến vĩnh viễn; bản tổng hợp ngày mô tả (`takenCount`, `totalPillsTaken`) theo `Asia/Ho_Chi_Minh`; lỗi ENG-02 an toàn; không mẫu số theo lịch.
- **Deferred work:** Lập lịch báo thức/liều mục tiêu, tỷ lệ hoàn thành theo lịch, log sửa được/xóa được, TTL, danh tính multi-user, phân tích ảnh, triển khai, và tuyên bố transaction nguyên tử xuyên service.
- **Change path:** `/sdd-update --feature=dose-log --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Lock boundary:** Chỉ feature/sprint; điều này không khóa công việc dự án không liên quan.

## Lịch sử thay đổi

- **0.2.0:** `alarmOccurrenceId` nay là tùy chọn; khi bỏ trống (luồng thủ công "Uống ngay") backend sinh idempotency key `manual-<uuid>` duy nhất. REQ-002, REQ-005, data model, bảng lỗi, acceptance criterion 1 và Feature Lock được cập nhật tương ứng. Phần mở rộng tương thích, giữ tương thích ngược.
- **0.1.0:** Spec FORMAL khởi tạo cho dose log bất biến kèm bằng chứng Cloudinary, idempotency tồn kho fixed-dose, và bản tổng hợp ngày mô tả.

## Bản ghi tác động thay đổi — 0.2.0

- **Changed intent, requirement, architecture, or task assumption:** `alarmOccurrenceId` đổi từ bắt buộc sang tùy chọn trên `POST /api/dose-logs`. Khi vắng/rỗng, backend sinh `manual-<uuid>` và persist nó làm định danh occurrence, nên các lần uống thủ công "Uống ngay" không bao giờ đụng nhau và không bao giờ replay. Đã triển khai trong `src/interface/http/dose-log-schemas.ts` (`alarmOccurrenceId: nonEmpty.optional()`) và `src/usecase/create-dose-log.ts` (`input.alarmOccurrenceId?.trim() || \`manual-${randomUUID()}\``).
- **Feature Lock boundary affected:** Cách diễn đạt locked scope được cập nhật để gồm occurrence tùy chọn và key `manual-<uuid>` do server sinh. Không thay đổi deferred work, contract `alarm-occurrence-confirmation-v1` đã frozen, ngữ nghĩa fixed-dose, hành vi Cloudinary, hay bản tổng hợp ngày.
- **Material state-change classification:** shared/public API contract (trường request được chuyển thành tùy chọn) + business-data mutation (định danh occurrence do server chọn). Không có external side effect hay thay đổi quyền mới.
- **Downstream artifacts invalidated:** Review `APPROVED & LOCKED` của SPEC v0.1.0 bị DRAFT này vô hiệu. Các luồng PLAN v0.1.0 giả định occurrence bắt buộc và cách diễn đạt TASKS T004/T005/T007 tham chiếu occurrence bắt buộc cần được review để căn chỉnh cách diễn đạt (hành vi implementation đã khớp). Các tuyên bố phủ REQ-002/REQ-005 trong `/sdd/reviews/trace-dose-log-delivery.md` có trước thay đổi này. Test trong `tests/usecase/dose-log.test.ts` và `tests/interface/http/dose-log-routes.test.ts` hiện chỉ chạy với occurrence được cung cấp; test luồng thủ công chưa có.
- **Required trace, test, and sync actions:** Sau khi Human approve, chạy `/sdd-trace` và thêm test khẳng định `alarmOccurrenceId` bị bỏ trống/rỗng tạo ra occurrence `manual-` đã persist mà không dùng lại key do caller cung cấp. Exact approved commands: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`. `/sdd-sync: N/A` — `alarm-occurrence-confirmation-v1` đã frozen không đổi.
- **Review follow-up:** Human reviewer phải disposition DRAFT này qua `/sdd-review --feature=dose-log --artifact=spec --status=<APPROVED|REVISE|REJECTED> --reviewer="Bin" --decision="..." --follow-up="..."` trước mọi downstream resume. Agent không tự approve.

## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/SPEC.md` v0.2.0 — `alarmOccurrenceId` tùy chọn với `manual-<uuid>` do server sinh.
- **Recommendation:** Approve thay đổi trường tùy chọn tương thích ngược, sau đó căn chỉnh cách diễn đạt PLAN/TASKS ở chỗ nói occurrence là bắt buộc và thêm test luồng thủ công còn thiếu. Xác nhận request schema chấp nhận trường bị bỏ trống (không chỉ chuỗi rỗng) và rằng giá trị rỗng được coi là vắng mặt.
- **Evidence:** Schema tùy chọn trong `src/interface/http/dose-log-schemas.ts`; sinh fallback trong `src/usecase/create-dose-log.ts`; suite hiện tại PASS 76 test trên 11 file ngày 2026-12-02, không có test luồng thủ công.
- **Risks and assumptions:** Caller cố ý bỏ trống trường luôn tạo lần uống mới, nên idempotency không bảo vệ request thủ công; đó là hành vi "Uống ngay" dự kiến. Không thay đổi frozen contract.
- **Alternatives considered:** Giữ `alarmOccurrenceId` bắt buộc và để client sinh key; bị loại vì luồng uống thủ công do server khởi tạo.
- **Required human decision:** Persist `APPROVED`, `REVISE`, hoặc `REJECTED` bằng `/sdd-review`; execution downstream vẫn bị chặn cho tới khi đó.

## Đánh giá cuối cùng của con người

- **Status:** APPROVED
- **Decision:** Approve alarmOccurrenceId tùy chọn với fallback manual-<uuid> do backend sinh cho luồng uống thủ công
- **Reviewer:** Bin
- **Reviewed at:** 2026-12-02T22:25:03+07:00
- **Follow-up:** Thêm unit/integration test cho alarmOccurrenceId bị bỏ trống/rỗng và chạy /sdd-trace

## Bản ghi tác động thay đổi trước đây — đã thay thế

- **Changed intent, requirement, architecture, or task assumption:** Spec khởi tạo phái sinh từ Context đã approved và các quyết định Human đã persist; nó giữ nguyên ngữ nghĩa inventory đã frozen và cố ý loại trừ `dosesPerDay`/hoàn thành theo lịch.
- **Feature Lock boundary affected:** Đề xuất lock khởi tạo chỉ cho dose-log; không thay đổi `alarm-occurrence-confirmation-v1`.
- **Material state-change classification:** permission/security + runtime configuration + shared/public API contract + business-data mutation + external side effect.
- **Downstream artifacts invalidated:** Chưa có artifact Plan, Tasks, source, tests hay contract dose-log nào.
- **Required trace, test, and sync actions:** Plan/Tasks phải trace REQ-001–REQ-009 và NFR-001–NFR-007, chỉ rõ adapter/command đã approved và các checkpoint quan trọng, và test duplicate/concurrency cùng các boundary compensation. `/sdd-sync` là N/A trừ khi Human cho phép thay đổi shared contract.
- **Review follow-up:** Human review Spec này; version/cài đặt package và xác thực command Cloudinary/multer vẫn là task dependency được governed riêng vì package chưa được cài và trạng thái header/review của Architecture Profile cần được đối chiếu.

## Khuyến nghị của AI Agent trước đây — đã thay thế

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/SPEC.md` v0.1.0 — yêu cầu FORMAL cho dose log bất biến và bản tổng hợp ngày mô tả.
- **Recommendation:** Review các yêu cầu fixed-dose, duplicate, ảnh, compensation, bản tổng hợp ngày, date/timezone, 404/409, tính bất biến và ENG-02. Giữ nguyên contract inventory đã frozen. Không tạo Plan/Tasks cho tới khi trạng thái tổng thể của Architecture Profile và binding Cloudinary/Multer được đối chiếu, cùng bằng chứng version/cài đặt package được xử lý qua một task dependency đã approved.
- **Evidence:** Review Context đã approved; `.sdd/shared_context.md` frozen `alarm-occurrence-confirmation-v1`; Spec medicine-inventory v0.1.2; trạng thái API-key-auth READY; các dòng binding và bản ghi Human review trong `.sdd/architecture-profile.md`; package manifest hiện thiếu `cloudinary` và `multer`.
- **Risks and assumptions:** Giả định làm rõ: `takenAt` là thời điểm ISO-8601 do client cung cấp; input ngày nghiêm ngặt `YYYY-MM-DD`; duplicate cùng medicine với thời điểm/ảnh khác trả log đã lưu đầu tiên không đổi. Cleanup Cloudinary là best effort và không thể hoàn tác inventory đã commit. `totalPillsTaken` không phải chỉ số hoàn thành theo lịch. Giữ ảnh vĩnh viễn là quyết định sản phẩm được Human approved.
- **Alternatives considered:** Không thêm dữ liệu schedule vào contract inventory đã frozen; chỉ báo số liệu quan sát được. Không tuyên bố transaction phân tán; dùng compensation có giới hạn và ghi rõ các kiểu thất bại còn lại trong Plan.
- **Required human decision:** Persist `APPROVED`, `REVISE`, hoặc `REJECTED` bằng `/sdd-review --feature=dose-log --artifact=spec --status=<...> --decision="..." --reviewer="Bin" --follow-up="..."`. Approval chỉ có thể lock Spec sau khi DoD được thỏa; planning vẫn bị chặn cho tới khi các gate profile/package được đối chiếu.

## Đánh giá cuối cùng của con người trước đây — đã thay thế (v0.1.0)

- **Status:** APPROVED & LOCKED (lịch sử; bị DRAFT v0.2.0 vô hiệu)
- **Decision:** Phê duyệt và khóa SPEC.md v0.1.0 cho feature dose-log: chốt đầy đủ EARS requirements, hợp đồng API upload ảnh Cloudinary, trừ tồn kho idempotent theo alarmOccurrenceId, daily summary (takenCount, totalPillsTaken) và error contract ENG-02.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-27T20:25:20+07:00
- **Follow-up:** /sdd-plan --feature=dose-log
