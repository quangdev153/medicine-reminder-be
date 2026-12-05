# Kế hoạch — dose-log

- Phiên bản: 0.1.0
- Trạng thái: APPROVED
- Feature: `dose-log`
- Specification: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Context: `.sdd/features/dose-log/CONTEXT.md` — `APPROVED`
- Dependencies: `medicine-inventory` — `READY`; `api-key-auth` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — header `APPROVED`; binding Cloudinary/Multer `APPROVED`; package đã cài và exact profile commands PASS ngày 2026-11-27
- Methodology Depth: FORMAL
- Risk posture: high
- Decision owner: Human project owner — Bin
- High-risk review route: Human review trước execution về tính nhất quán persistence/idempotency, protected multipart boundary, giữ ảnh sức khỏe vĩnh viễn, compensation Cloudinary và ánh xạ lỗi an toàn; post-code security review trước delivery.

## 1. Hướng tiếp cận kiến trúc

Dùng Clean Architecture với một dose-log application service hẹp. Express/Multer xử lý multipart boundary trong `src/interface/http`; Zod validate các trường không phải file; usecase dose-log điều phối port medicine inventory hiện có, port dose-log repository và port Cloudinary media. Persistence Mongoose và Cloudinary SDK nằm sau các infrastructure adapter. Composition root mount các route dose-log dưới boundary `/api` hiện có, sau API-key guard hiện có.

Giữ nguyên contract `alarm-occurrence-confirmation-v1` đã frozen, cùng chữ ký và kết quả `confirm-medicine-taken` hiện có. Chỉ dùng `MedicineDoseReader` của T001 để kiểm tra medicine tồn tại trước upload. Thêm một usecase và port trừ tồn kho inventory nội bộ hẹp, trả về `{ status: 'applied', pillsDeducted: number } | { status: 'duplicate' }`. Usecase xác nhận hiện có ủy quyền cho cùng logic trừ tồn và ánh xạ kết quả trở lại đúng hình dạng kết quả hiện có.

Validate request và ảnh, sau đó resolve định danh occurrence: dùng `alarmOccurrenceId` do caller cung cấp khi có, ngược lại sinh key `manual-<uuid>` phía server cho luồng thủ công "Uống ngay" (SPEC v0.2.0). Pre-check `findByAlarmOccurrenceId`: trả log gốc cho cùng medicine hoặc 409 cho medicine khác. Nếu chưa có log, kiểm tra medicine tồn tại (404 nếu thiếu), upload Cloudinary, rồi gọi trừ tồn kho inventory nội bộ. Persist lượng của log bất biến từ `pillsDeducted`, không từ lượt tra cứu trước upload hay từ request. Với `duplicate`, đọc lại log một lần và cleanup ảnh vừa upload theo best-effort. Nếu không có log, trả 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`. Khi trừ tồn hoặc persist thất bại, cleanup ảnh mới theo best-effort; khi có race trên unique index của occurrence, đọc lại bản thắng và chỉ trả nó cho cùng medicine, trả 409 cho medicine khác, hoặc trả lỗi an toàn nếu không tìm thấy bản thắng. Cleanup không hoàn tác khoản trừ tồn kho đã commit.

Bản tổng hợp ngày chỉ được phái sinh từ dose log bất biến: `takenCount` đếm log và `totalPillsTaken` cộng fixed pill amount của chúng trong ngày lịch `Asia/Ho_Chi_Minh`. Không thêm mẫu số số liều kỳ vọng hay tỷ lệ hoàn thành.

## 2. Tham chiếu hồ sơ kiến trúc và bằng chứng

- Runtime/language/package manager: Node.js v22.21.1 / TypeScript / npm — APPROVED.
- HTTP: Express — APPROVED.
- Persistence: MongoDB Atlas + Mongoose — APPROVED; Plan này không ngụ ý kết nối DB thật hay migration.
- Validation/test/lint: Zod / Vitest / ESLint — APPROVED.
- Media: Cloudinary Node.js SDK `cloudinary` — APPROVED; manifest range `^2.11.0`, lockfile resolve version đã cài.
- Multipart: Multer `multer` — APPROVED; manifest range `^2.5.0`, lockfile resolve version đã cài; `@types/multer` dev range `^2.3.0`.
- Exact approved verification commands: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`.
- Bằng chứng cài đặt quan sát được: `package.json` và `package-lock.json` có `cloudinary`, `multer`, và `@types/multer`.
- Kiểm chứng quan sát ngày 2026-11-27 sau khi cài: cả ba exact command thoát 0; Vitest phát hiện 4 file và PASS 24 test. Đây là kiểm chứng baseline cấp repository, chưa phải bằng chứng hành vi của feature dose-log.
- Build: N/A; không có mục tiêu build/deploy trong scope.

## 3. Ánh xạ REQ sang Component

| Yêu cầu | Component trong Plan | Layer/đường dẫn | Trách nhiệm / bằng chứng |
| :--- | :--- | :--- | :--- |
| REQ-001 | API-key guard hiện có + dose-log router | interface/shared; `src/shared/app.ts`, `src/interface/http/dose-log-routes.ts` | Mount dưới `/api` được bảo vệ; auth vẫn đứng trước các handler của feature. |
| REQ-002 | Usecase create-dose-log + repository/media port | usecase/domain/infra | Persist log bất biến với fixed dose đã resolve và HTTPS URL của Cloudinary. |
| REQ-003 | Multer boundary + image validator | interface; `src/interface/http/dose-log-upload.ts`, `src/interface/http/dose-log-schemas.ts` | Thực thi đúng một file, giới hạn 5 MB và kiểm tra nội dung JPEG/PNG/WebP; từ chối trước side effect. |
| REQ-004 | Khả năng lookup/confirm medicine | usecase/interface integration | Kiểm tra medicine tồn tại trước upload (404 nếu vắng); dùng liều do khoản trừ tồn nội bộ thành công báo về; interface không truy cập DB trực tiếp. |
| REQ-005 | Lookup occurrence/persist duy nhất + idempotency inventory | usecase/infra | Duplicate cùng medicine trả log đầu tiên trước upload; conflict khác medicine 409; không trừ lần hai. |
| REQ-006 | Cloudinary media port + create workflow | infra/usecase | Upload vào folder đã approved; khi thất bại sau đó thì destroy best-effort bằng `public_id`; không ngụ ý rollback inventory đã commit. |
| REQ-007 | Usecase/repository truy vấn lịch sử | usecase/infra/interface | Response lịch sử log chỉ đọc; không có route thay đổi. |
| REQ-008 | Truy vấn bản tổng hợp ngày | usecase/infra | Tổng hợp `takenCount` và `totalPillsTaken` theo medicine và ngày địa phương; ngày tường minh nghiêm ngặt hoặc ngày địa phương hiện tại. |
| REQ-009 | Safe error mapper | interface/shared | Đúng hình dạng ENG-02 và ánh xạ status an toàn; không provider details, credentials, dữ liệu multipart thô hay stack traces. |
| NFR-001 | Điều phối occurrence | usecase/infra | Trừ tồn kho tối đa một lần và replay log gốc dưới request duplicate/đồng thời. |
| NFR-002 | Ánh xạ nguồn fixed-dose | usecase | Lưu và trừ fixed `pillsPerDose` của medicine, không bao giờ cho request override. |
| NFR-003 | Validation upload | interface | Một ảnh được hỗ trợ ≤5 MB; input không hợp lệ không gây upload, log hay trừ tồn. |
| NFR-004 | Chuyển đổi/truy vấn ngày | usecase/infra | `Asia/Ho_Chi_Minh`; `YYYY-MM-DD` nghiêm ngặt; từ chối ngày không hợp lệ. |
| NFR-005 | Vòng đời Cloudinary | infra | Giữ vĩnh viễn/không TTL; chỉ xóa bù best-effort khi luồng create thất bại. |
| NFR-006 | Boundary lỗi/log | interface/infra | Secret và provider/internal detail không bị lộ. |
| NFR-007 | Ngữ nghĩa phối hợp | usecase | Ghi rõ giới hạn compensation và rủi ro nhất quán còn lại; không tuyên bố atomicity phân tán. |

## 4. Component và quyền sở hữu file

Đây là các ranh giới ownership đề xuất cho phân rã task về sau, không phải quyền thực thi ngay. Bố cục file hiện có phải được kiểm tra lại trước `/sdd-tasks`; tránh thêm file khi một module gần đó có thể đảm nhận trách nhiệm thực sự mà không vượt giới hạn source 200 dòng đã approved.

### Giao diện

- `src/interface/http/dose-log-routes.ts` — route POST và lịch sử/bản tổng hợp ngày chỉ đọc dưới `/api/dose-logs`; không truy cập database.
- `src/interface/http/dose-log-controller.ts` — ánh xạ request sang usecase và serialize response.
- `src/interface/http/dose-log-schemas.ts` — validation Zod cho các trường và query ngày nghiêm ngặt.
- `src/interface/http/dose-log-upload.ts` — cấu hình Multer và validate ảnh được hỗ trợ, giới hạn một file và 5 MB.
- Boundary ánh xạ lỗi an toàn hiện có — ánh xạ lỗi dose-log sang ENG-02 mà không tiết lộ provider detail.

### Usecase/domain

- `src/usecase/create-dose-log.ts` — replay/conflict occurrence, kiểm tra tồn tại, upload, trừ tồn nội bộ, persist và compensation.
- `src/usecase/deduct-medicine-dose.ts` — trừ tồn kho inventory nội bộ; `src/usecase/confirm-medicine-taken.ts` ủy quyền mà không đổi chữ ký hay kết quả. Boundary T004 trong TASKS liệt kê port, adapter và các đường dẫn composition.
- `src/usecase/list-dose-logs.ts` — truy vấn lịch sử bất biến.
- `src/usecase/get-daily-dose-summary.ts` — tổng hợp `takenCount` và `totalPillsTaken` theo medicine và ngày địa phương.
- `src/usecase/dose-log-repository.ts` — port cho lookup occurrence, thao tác create và read.
- `src/usecase/dose-log-media.ts` — port cho upload và xóa best-effort, nếu nhất quán với quy ước port hiện có.
- `src/domain/dose-log.ts` — value/entity dose-log bất biến chỉ khi quy tắc domain biện minh cho một domain boundary riêng; không phụ thuộc framework.

### Hạ tầng/shared

- `src/infra/mongodb/dose-log-model.ts` và `src/infra/mongodb/mongoose-dose-log-repository.ts` — persist log bất biến và tính duy nhất occurrence.
- `src/infra/cloudinary/cloudinary-dose-log-media.ts` — adapter upload/destroy Cloudinary dùng runtime secrets; không bao giờ log chúng.
- `src/shared/dose-log-composition.ts` — composition port/usecase/controller nếu mẫu composition hiện tại cần.
- `src/shared/app.ts` — mount router của feature mà không làm yếu thứ tự auth; chỉ thay đổi qua một integration task đã approved.
- `.env.example` — thay placeholder `API_KEY` không rỗng hiện có bằng giá trị rỗng và thêm placeholder Cloudinary rỗng trong một task configuration được approved; không tiết lộ hay copy giá trị hiện tại.

### Kiểm thử

- `tests/interface/http/dose-log-routes.test.ts` — mount được bảo vệ, lỗi multipart, contract status/error.
- `tests/usecase/create-dose-log.test.ts` — fixed dose, replay/conflict duplicate, không side effect với medicine không hợp lệ/thiếu, các nhánh compensation.
- `tests/usecase/dose-log-summary.test.ts` — ranh giới ngày địa phương, `takenCount`, `totalPillsTaken`, ngày không hợp lệ.
- `tests/infra/cloudinary-dose-log-media.test.ts` — hành vi adapter với port double cục bộ của test nếu quy ước hiện có cho phép; không gọi Cloudinary thật.
- Không gọi Atlas/Cloudinary thật trong unit test; mọi integration test bên ngoài cần môi trường và checkpoint được approved riêng.

## 5. Luồng dữ liệu và thay đổi trạng thái

### Định tuyến request được bảo vệ — REQ-001

1. Express nhận request dưới `/api`.
2. API-key middleware hiện có xác thực trước khi xử lý route dose-log.
3. Adapter dose-log validate và dispatch; request chưa xác thực thoát qua ánh xạ 401 hiện có.

Nhóm trạng thái: permission/security và shared/public API contract. Human checkpoint hiện có bao phủ protected API scope; thay đổi integration vẫn cần checkpoint riêng theo task trước execution.

### Tạo dose log mới — REQ-002–REQ-006, NFR-001–NFR-003, NFR-005, NFR-007

1. Validate trường bắt buộc, `takenAt` ISO-8601, đúng một ảnh trong giới hạn, và loại ảnh được hỗ trợ thực tế trước side effect bên ngoài.
2. Kiểm tra `DoseLogRepository.findByAlarmOccurrenceId(alarmOccurrenceId)`: trả ngay log cùng medicine đã có; trả 409 cho medicine khác. Với request đồng thời, unique occurrence index phân xử lần ghi cuối cùng.
3. Chỉ dùng `MedicineDoseReader` của T001 để kiểm tra tồn tại; trả 404 trước upload nếu thiếu. Không dùng lượt đọc này làm snapshot liều.
4. Upload ảnh mới vào Cloudinary folder `medicine-reminder/dose-logs` và giữ HTTPS `secure_url` cùng `public_id` của nó trong process state để compensation.
5. Gọi port trừ tồn kho inventory nội bộ. Đọc `Medicine.dose` hiện tại bên trong transaction trừ tồn idempotent hiện có và ghi lại liều được lần thử transaction thành công dùng. Chỉ trả `{ status: 'applied', pillsDeducted }` khi `applied`; duplicate không mang liều. Lượng này là fixed dose dùng khi trừ tồn, không phải biến động tồn kho ròng khi inventory kẹp về 0.
6. Khi `applied`, persist `pillsDeducted` làm lượng fixed-dose của log (`pillsTaken` trong hình dạng persistence hiện có). Khi `duplicate`, đọc lại DoseLog một lần và cleanup ảnh mới best-effort, kể cả khi lookup thất bại. Trả log cùng medicine, 409 cho medicine khác, hoặc 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` nếu vắng.
7. Khi persist thất bại sau upload, chỉ destroy best-effort đúng ảnh vừa upload này. Nếu thất bại là race trên `alarmOccurrenceId` unique, đọc lại DoseLog thắng và trả nó khi medicine khớp, hoặc 409 khi khác. Các lỗi trừ tồn/persist khác trả ENG-02 đã làm sạch; cleanup không hoàn tác inventory đã commit.
8. Khi thành công, trả bản ghi bất biến vừa tạo cùng `photoUrl`.

Nhóm trạng thái: persistence/business-data mutation + permission/security/runtime configuration + shared/public API contract + external irreversible side effect. Cần Human checkpoint trước execution. Plan này không cho phép thao tác database hay Cloudinary thật nào.

### Đọc lịch sử và bản tổng hợp ngày — REQ-007–REQ-009, NFR-004, NFR-006

1. Xác thực qua `/api` guard hiện có.
2. Lịch sử chỉ trả các log bất biến đã persist.
3. Bản tổng hợp parse `date` tùy chọn nghiêm ngặt; không có ngày nghĩa là ngày lịch hiện tại theo `Asia/Ho_Chi_Minh`.
4. Nhóm log theo medicine và ngày địa phương; chỉ trả số đếm và tổng viên cố định. Không mẫu số theo lịch.
5. Ánh xạ lỗi qua ENG-02.

Nhóm trạng thái: không có với truy vấn chỉ đọc; public response contract là một phần của API dose-log và cần review. Không external side effect.

### Cấu hình runtime mẫu — REQ-002/NFR-006

Dùng `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` từ runtime environment. Giá trị trong `.env.example` phải là placeholder rỗng; chỉ sửa mẫu API_KEY không rỗng hiện có trong một task configuration được approved. Không secret nào được thêm vào source control.

Nhóm trạng thái: runtime configuration + security. Cần Human checkpoint trước khi đổi config.

## 6. Tác động lên shared contract

- Contract hiện có: `alarm-occurrence-confirmation-v1` v1.0.0 — `FROZEN`.
- Producer: feature Alarm; consumer: `ConfirmTakenUseCase` của medicine-inventory.
- Owner: Human project owner — Bin.
- Hình dạng: `alarm-occurrence-id` ổn định; xác nhận duplicate không trừ tồn lần hai; contract loại trừ schedule/doses-per-day.
- Dose-log tiêu thụ hành vi này và không thay đổi contract đã frozen. Response `takenCount`/`totalPillsTaken` của riêng nó là feature-local.
- Tương thích: Bin đã approve một kết quả trừ tồn kho inventory nội bộ hẹp, báo fixed dose được khoản trừ thành công dùng. Giữ nguyên input/output `confirm-medicine-taken` và hành vi occurrence đã frozen; không đổi schema hay public API. Kết quả `duplicate` không cung cấp liều lẫn owner, nên giữ lượt tra cứu thứ hai, cleanup và hành vi 409. `/sdd-sync: N/A` khi contract đã frozen không đổi.
- Chủ sở hữu đồng bộ ngược: Human project owner/contract owner; `/sdd-sync` N/A nếu không có thay đổi hình dạng/ngữ nghĩa dùng chung.

## 7. Bản đồ nhất quán

| Yêu cầu | Component trong Plan | Task dự kiến | Exact approved command | Bằng chứng test/trace | Kích hoạt sync/post-code |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001 | API guard hiện có + route composition | Mount route được bảo vệ | `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests` | Auth thất bại chặn route; contract 401 ENG-02 | Trace; sync N/A; post-code security review |
| REQ-002 | Usecase create, repository/media port | Persist log bất biến và tên config | Cùng ba command | Trường log, fixed dose, secure_url, không secret | Trace; sync nếu contract đổi; post-code review |
| REQ-003 | Multer upload boundary | Validate đúng một ảnh ≤5 MB | Cùng ba command | Các ca thiếu/nhiều/loại/kích thước/nội dung không side effect | Trace; security review |
| REQ-004 | Integration lookup medicine | Kiểm tra tồn tại / kết quả trừ tồn nội bộ | Cùng ba command | Medicine không tồn tại trước upload; sửa liều trong lúc upload không gây lệch; không request override | Trace; `/sdd-sync` nếu cần contract inventory |
| REQ-005 | Occurrence repository + inventory port | Replay/conflict/concurrency | Cùng ba command | Replay cùng medicine; 409 khác medicine; test duplicate đồng thời | Trace; sync chỉ khi thay đổi frozen contract được cho phép; post-code review |
| REQ-006 | Cloudinary adapter + coordinator | Upload/compensation | Cùng ba command | Upload lỗi, DB lỗi, trừ tồn lỗi, destroy best-effort; test rõ tính không chắc chắn khi deduction đã commit | Trace; audit/security; post-code review |
| REQ-007 | Usecase/repository lịch sử | Lịch sử chỉ đọc | Cùng ba command | Trường đã persist và không endpoint thay đổi | Trace; post-code review |
| REQ-008 | Usecase/repository tổng hợp | Tổng hợp mô tả theo ngày địa phương | Cùng ba command | Ranh giới TZ, validation ngày, count/sum | Trace; sync N/A; post-code review |
| REQ-009 | Shared error mapper | Lỗi an toàn ENG-02 | Cùng ba command | Đúng bộ trường; không credentials/provider/stack/nội dung file | Security audit và post-code review |
| NFR-001–NFR-007 | Boundary usecase/repository/media | Task integration và bất biến | Cùng ba command | Test duplicate/concurrency/compensation/security | Trace, quyết định sync, post-code review |

Các command đã approved và việc cài đặt đã được kiểm chứng trong repository, nhưng test của feature chưa tồn tại; baseline test PASS không phải bằng chứng hành vi dose-log.

## 8. Phụ thuộc và thứ tự triển khai

1. **Task baseline dependency (đầu tiên):** xác nhận bằng chứng cài đặt hiện có cho `cloudinary`, `multer`, `@types/multer`; chạy các exact approved command và ghi kết quả. Không cần cài thêm trừ khi phát hiện manifest/lockfile drift; không đoán version package.
2. **Task port và integration contract:** kiểm tra usecase/port public inventory hiện có. Cung cấp integration read/consume phạm vi hẹp trả fixed dose của medicine mà không đổi ngữ nghĩa occurrence đã frozen. Dừng để Human review contract nếu boundary hiện có không thỏa SPEC.
3. **Task persistence và usecase:** thêm DoseLog model/repository bất biến và xử lý liên kết/duplicate occurrence. Giữ thứ tự đã approved: kiểm tra occurrence, kiểm tra medicine, upload ảnh, trừ tồn kho idempotent, rồi persist DoseLog; không tuyên bố atomicity xuyên hệ thống.
4. **Task Cloudinary/upload:** triển khai media adapter và Multer boundary với giới hạn file/kiểm tra loại và cleanup best-effort.
5. **Task HTTP/composition:** công bố POST/lịch sử/tổng hợp đã xác thực dưới `/api`; giữ thứ tự auth và mapper ENG-02 hiện có.
6. **Task tests:** thêm unit/composition test, chỉ file tổng hợp, không secret/gọi bên ngoài thật.
7. **Task validation:** chạy đúng các exact approved command typecheck/lint/test và xác nhận Vitest phát hiện test của feature.
8. **Task trace/sync/post-code:** trace toàn bộ REQ/NFR; ghi quyết định `/sdd-sync`; lấy Human security review trước khi hoàn tất delivery.

Việc tạo Plan này không thực hiện cài dependency, sửa code, thay đổi database hay gọi Cloudinary thật nào.

## 9. Rủi ro và biện pháp giảm thiểu

| Rủi ro | Impact | Giảm thiểu |
| :--- | :--- | :--- |
| Khoản trừ tồn kho commit, rồi persist dose-log thất bại | Inventory thay đổi mà không có dose log; cleanup Cloudinary không hoàn tác được | Kiểm tra boundary transaction/kết quả usecase hiện tại trước các task; giữ idempotency inventory; làm lỗi hiển thị rõ và định nghĩa phục hồi/handoff mà không tuyên bố rollback. Cần Human review nếu nhất quán không thể giới hạn. |
| Request occurrence duplicate đồng thời | Ảnh/log trùng hoặc kết quả 200/409 không nhất quán | Thực thi liên kết occurrence duy nhất và kiểm tra conflict trước upload khi có thể; test các lần thử đồng thời; không dựa vào precheck chỉ ở application làm chốt duy nhất cuối cùng. |
| Ảnh multipart độc hại hoặc sai định dạng | Nội dung bất ngờ, cạn memory/tài nguyên, hoặc file lưu không an toàn | Cấu hình Multer limit một file và 5 MB; validate nội dung thực tế bằng cơ chế đã approved/native; từ chối trước Cloudinary. Library/cơ chế validate nội dung chính xác phải được xác nhận trong thiết kế task mà không thêm package chưa approved. |
| Lộ URL ảnh vĩnh viễn | Ảnh sức khỏe nhạy cảm có thể còn truy cập được vô thời hạn | Giữ URL ngoài log/lỗi, chỉ lưu URL cần thiết, giới hạn folder, review cấu hình delivery/truy cập Cloudinary trước execution; không tuyên bố truy cập riêng tư trừ khi đã kiểm chứng. |
| `.env.example` cũ chứa mẫu API_KEY không rỗng | Vô tình lộ hoặc copy credential không an toàn | Task config áp dụng đầu tiên thay nó bằng `API_KEY=` rỗng và biến Cloudinary rỗng; không bao giờ echo giá trị hiện tại. |
| Port inventory hiện có thiếu lookup fixed-dose | Dễ bị cám dỗ bỏ qua Clean Architecture hoặc sửa contract đã frozen | Dừng tại integration boundary; yêu cầu quyết định từ contract owner thay vì truy cập repository/DB trực tiếp từ interface hay thay đổi dùng chung chưa approved. |

## 10. Câu hỏi cho người đánh giá

### Q1: Thứ tự trừ tồn kho inventory so với persist dose-log
- **Disposition:** Quyết định ngày 2026-11-30 của Bin được ghi trong checkpoint T004: pre-check DoseLog, kiểm tra medicine tồn tại, upload, gọi trừ tồn idempotent nội bộ, rồi persist fixed dose do `pillsDeducted` báo về.
- **Boundary duplicate không có log:** Nếu inventory trả `duplicate` và lượt tra cứu DoseLog thứ hai vẫn rỗng, xóa ảnh mới best-effort và trả 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`; không persist mù vì contract đã frozen không xác định được medicine sở hữu.
- **Boundary race:** Nếu persist DoseLog đụng unique occurrence index, xóa ảnh mới best-effort, đọc lại log thắng và chỉ trả nó cho cùng medicine; trả 409 khi khác.
- **Boundary nhất quán còn lại:** Nếu khoản trừ tồn kho commit nhưng persist DoseLog thất bại mà không có log thắng, xóa Cloudinary best-effort không rollback inventory. Không tuyên bố atomicity phân tán.

### Q2: Boundary lookup fixed-dose của medicine
- **Disposition:** Đã giải quyết trong Plan đã approved và triển khai cho T001 qua `MedicineDoseReaderUseCase` và composition inventory; dose-log phải dùng port/adapter này và không được import trực tiếp Mongoose model của inventory.
- **Guard:** Nếu T004 cần bất kỳ hành vi shared-contract nào vượt boundary đã approved này, dừng để Human/contract-owner review và `/sdd-sync`.
### Q3: Truy cập URL Cloudinary vĩnh viễn
- **Disposition:** Đã giải quyết bởi Plan được Human approved: dùng upload ảnh Cloudinary public chuẩn và giữ HTTPS `secure_url`; không có hành vi signed URL trong MVP.
- **Rủi ro còn lại:** Cấu hình riêng tư/truy cập thực tế của account vận hành chưa được kiểm chứng; không tuyên bố delivery riêng tư.
### Q4: Cơ chế validate nội dung ảnh
- **Disposition:** Đã giải quyết bởi scope T003 được Human approved: validate MIME khai báo so với chữ ký magic-byte JPEG/PNG/WebP dùng upload boundary có giới hạn đã triển khai; không thêm dependency validate ảnh nào.
- **Rủi ro còn lại:** Kiểm tra magic-byte chỉ xác lập chữ ký, không xác nhận ảnh giải mã được hoàn toàn; phạm vi đối kháng đặc thù feature vẫn giao cho T007.
## 11. Định nghĩa hoàn thành

- [ ] Kế thừa depth FORMAL/rủi ro cao; không thêm scope schedule, tỷ lệ hoàn thành, sửa/xóa, TTL hay multi-user đã hoãn.
- [ ] Mọi REQ-001–REQ-009 và NFR-001–NFR-007 ánh xạ tới component, luồng và bằng chứng task/test tương lai.
- [ ] Phụ thuộc Clean Architecture và các đường dẫn ứng viên cụ thể được ghi; interface không truy cập DB trực tiếp.
- [ ] Validation upload, giữ vĩnh viễn và boundary compensation được nêu rõ mà không tuyên bố atomicity phân tán.
- [ ] `alarm-occurrence-confirmation-v1` đã frozen giữ nguyên; mọi thay đổi contract inventory cần thiết đều phải qua Human/contract-owner review.
- [ ] Nhóm trạng thái/checkpoint, consistency map, exact approved command, kích hoạt sync và post-code được nêu rõ.
- [ ] Ghi ít nhất ba rủi ro và biện pháp giảm thiểu.
- [ ] Câu hỏi và giả định cho Human được nêu rõ; Plan vẫn là DRAFT chờ Human review.

## Bản ghi tác động thay đổi — revised T004 scope

- **Change:** Bin approve kết quả trừ tồn nội bộ thay cho snapshot trước upload. T004 nay persist fixed dose được dùng tại thời điểm trừ tồn. Checkpoint T004 và boundary file chính xác nằm trong TASKS.
- **Impact:** Chỉ tài liệu; không thay đổi SPEC đã lock, public confirmation API hay contract đã frozen. Preflight và review report T004 cũ là lịch sử. T001–T003 vẫn hoàn tất.
- **Follow-up:** Sau implementation, chạy lại các command đã approved và làm mới trace cùng post-code review. T007 bao phủ việc sửa liều trong lúc upload, kết quả confirmation không đổi, duplicate, race và compensation. `/sdd-sync: N/A` khi contract đã frozen không đổi.

## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Recommendation:** Persist review artifact mới cho scope PLAN/TASKS đã sửa trước `/add-execute --feature=dose-log --task=T004 --resume`. Checkpoint task của Bin được approve riêng. Review đã ký bên dưới được giữ cho scope trước đó.

## Bản ghi tác động thay đổi trước đây — đã thay thế

- **Changed intent, requirement, architecture, or task assumption:** Ghi nhận quyết định tương thích T004 cuối cùng của Bin: cùng nguồn `Medicine.dose` bất biến xác thực snapshot khoản trừ đã áp dụng; duplicate không có DoseLog là 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` tường minh; race trên unique index đọc lại log thắng và so sánh danh tính medicine. Không thay đổi contract inventory.
- **Feature Lock boundary affected:** Không thay đổi Feature Lock, yêu cầu Spec hay contract inventory đã frozen; các boundary phục hồi và race cục bộ của dose-log được làm rõ trong scope T004 đã approved.
- **Material state-change classification:** không có với lần cập nhật planning artifact này; T004 vẫn là business-data mutation + permission/security/runtime configuration + shared/public API contract + external side effect và giữ checkpoint của nó.
- **Downstream artifacts invalidated:** Không ngoài ghi chú blocked-execution T004 trước đó; source và test không đổi. T004 vẫn phải lấy bằng chứng execution mới qua `/add-execute --task=T004 --resume`.
- **Required trace, test, and sync actions:** Implementation T004 phải phủ applied/duplicate, `OCCURRENCE_CONSUMED_WITHOUT_LOG`, race unique-index, cleanup và lỗi an toàn; chạy đúng các exact approved command, rồi `/sdd-trace`; `/sdd-sync: N/A` khi contract inventory đã frozen không đổi.
- **Review follow-up:** Checkpoint T004 do Human chỉ định là `APPROVED`; lộ trình execution hợp lệ tiếp theo là `/add-execute --feature=dose-log --task=T004 --resume`.

## Khuyến nghị của AI Agent trước đây — đã thay thế

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/PLAN.md` v0.1.0 — thứ tự thực thi T004 đã đối chiếu và boundary nhất quán còn lại.
- **Recommendation:** Chỉ tiến hành T004 qua adapter cục bộ dose-log đã approved: pre-check DoseLog, dùng snapshot `Medicine.dose` bất biến dùng chung, ánh xạ kết quả inventory, từ chối duplicate không có log bằng 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG`, và xử lý race unique-index bằng cách đọc lại DoseLog thắng. Giữ nguyên contract inventory đã frozen và không tuyên bố atomicity phân tán.
- **Evidence:** Quyết định tương thích rõ ràng của Bin và checkpoint T004 trong `.sdd/features/dose-log/TASKS.md`; data flow đã sửa, shared-contract impact và disposition Q1 ở trên; SPEC v0.1.0 đã lock; Architecture Profile đã approved; các approval review và trace T003.
- **Risks and assumptions:** Contract inventory đã frozen cố ý không thể xác định medicine sở hữu khi duplicate; boundary an toàn là cleanup cộng 409 thay vì persist mù. Nếu persist thất bại sau khi khoản trừ đã applied mà không có log thắng, tồn kho có thể vẫn bị thay đổi; cleanup không thể rollback. Không thao tác DB hay Cloudinary thật nào được cho phép.
- **Alternatives considered:** Không mở rộng frozen contract, không persist mù khi duplicate, không truy cập trực tiếp Mongoose inventory, và không tuyên bố transaction phân tán.
- **Required human decision:** Tương thích T004 và Human Execution Checkpoint được ghi `APPROVED` bởi Bin; dùng `/add-execute --feature=dose-log --task=T004 --resume` để có bằng chứng execution mới.

## Đánh giá cuối cùng của con người

- **Status:** APPROVED
- **Decision:** Phê duyệt PLAN.md đã đồng bộ toàn bộ thứ tự thực thi: kiểm tra alarm occurrence -> resolve medicine & pillsPerDose -> upload Cloudinary -> trừ tồn kho idempotent -> lưu DoseLog, kèm xóa ảnh best-effort khi lỗi sau upload và không tuyên bố distributed atomicity
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-30T17:29:53+07:00
- **Follow-up:** /add-execute --feature=dose-log --all

## Bản ghi tác động thay đổi — optional `alarmOccurrenceId` (SPEC v0.2.0 DRAFT)

- **Change:** Resolve luồng create nay chấp nhận `alarmOccurrenceId` bị bỏ trống và sinh `manual-<uuid>` trước pre-check duplicate (Mục 1). Tham chiếu Specification ở header vẫn là v0.1.0 cho tới khi SPEC v0.2.0 được approved.
- **Component impact:** Không ảnh hưởng port, adapter, file ownership, thứ tự, compensation hay ánh xạ ENG-02; chỉ nguồn định danh occurrence thay đổi.
- **State-change classification:** shared/public API contract + business-data mutation; không external side effect mới.
- **Downstream invalidated:** Approval của PLAN này có trước SPEC v0.2.0; cách diễn đạt T004/T005/T007 và trace delivery report cần được kiểm tra lại sau review SPEC. Cần review lại PLAN trước khi resume execution.
- **Trace/sync:** `/sdd-trace` sau khi SPEC được approved; `/sdd-sync: N/A` (frozen `alarm-occurrence-confirmation-v1` không đổi).
- **Review follow-up:** `/sdd-review --feature=dose-log --artifact=spec --status=APPROVED ...` rồi review lại PLAN/TASKS khi cần.
