# Kế hoạch — medicine-inventory

- Phiên bản: 1.0.0
- Trạng thái: DRAFT
- Feature: `medicine-inventory`
- Đặc tả: `.sdd/features/medicine-inventory/SPEC.md` v1.0.0 — `DRAFT`
- Ngữ cảnh: `.sdd/features/medicine-inventory/CONTEXT.md` — extension `DRAFT`
- Architecture Profile: `.sdd/architecture-profile.md` v1.1.0 — extension `PENDING HUMAN REVIEW`
- Độ sâu phương pháp: FORMAL
- Mức rủi ro: cao
- Chủ sở hữu quyết định: Chủ dự án (Human) — Bin
- Tuyến review: Human review bắt buộc cho persistence/business-data mutation, cross-feature contract idempotent, lifecycle và boundary nội bộ không đăng nhập trước khi thực thi.

## 1. Phương án kiến trúc

Sử dụng Clean Architecture / Hexagonal Architecture với hướng phụ thuộc từ interface đến usecase, từ usecase đến domain và port, và từ adapter infrastructure đến các port mà chúng triển khai.
- `src/domain/` chứa trạng thái medicine, invariant quantity, tính tương thích unit và state transition, không phụ thuộc framework hoặc third-party.
- `src/usecase/` chứa workflow ứng dụng và port cho quản lý medicine, bổ sung tồn, xác nhận đã uống, thùng rác/khôi phục và xử lý alarm occurrence dùng chung.
- `src/interface/` chứa adapter vận chuyển Express, validation request bằng Zod, ánh xạ DTO và error response an toàn. Layer này không truy cập trực tiếp Mongoose.
- `src/infra/` chứa adapter persistence Mongoose và boundary kết nối/cấu hình MongoDB Atlas. Layer này triển khai các port của usecase.
- `src/shared/` chứa error type dùng chung, helper ánh xạ result/error và primitive dùng chung khi thật sự cần cho scope đã khóa.
Thiết kế giữ alarm scheduler bên ngoài feature này. Inventory usecase tiêu thụ contract `alarm-occurrence-id` từ alarm feature và sở hữu invariant mỗi occurrence chỉ trừ tồn tối đa một lần.

## 2. Tham chiếu Architecture Profile và binding đã duyệt

Các phê duyệt profile baseline chỉ áp dụng cho T001–T009 gốc. Tích hợp `@google/genai` mới và exact command `npx vitest run` vẫn đang chờ Human review profile.
- Runtime: Node.js v22.21.1 — `APPROVED`.
- Ngôn ngữ: TypeScript — `APPROVED`.
- Package manager/quyền ưu tiên version: npm và `package-lock.json` — `APPROVED`.
- Transport: Express — `APPROVED`.
- Persistence: MongoDB Atlas với Mongoose — `APPROVED`.
- Validation: Zod — `APPROVED`.
- Test: framework Vitest — `APPROVED`; exact command mở rộng `npx vitest run` vẫn chờ review profile.
- Lint: ESLint — `APPROVED`.
- Lệnh typecheck: `npx tsc --noEmit` — `APPROVED`, exit code 0 do Human báo cáo.
- Lệnh lint: `npx eslint .` — `APPROVED`, exit code 0 do Human báo cáo.
- Lệnh test baseline: `npx vitest run --passWithNoTests` — `APPROVED`, exit code 0 do Human báo cáo; verification cho extension hiện dùng `npx vitest run` và cần Architecture Profile extension review.
- Build: `N/A` trong scope hiện tại chưa triển khai.
Plan không được thêm build command, alarm scheduler, authentication, public access control, expiry tracking, hard delete, audit phức tạp hoặc unit conversion.

## 3. Ánh xạ REQ sang Component

| Yêu cầu | Component | Layer/path | Luồng và ownership |
| :--- | :--- | :--- | :--- |
| REQ-001 | CreateMedicineUseCase, Medicine aggregate, create schema | domain/usecase/interface | Kiểm tra hợp lệ input name-or-photo, tạo medicine active, persist qua port |
| REQ-002 | MedicineInputSchema, quantity/dose value rules | interface/domain | Từ chối giá trị không hợp lệ với ánh xạ 400 và không mutate |
| REQ-003 | ListActiveMedicinesUseCase, zero-warning presenter | usecase/interface | Đọc các bản ghi active, phơi bày cảnh báo zero |
| REQ-004 | AddStockUseCase, quantity invariant | domain/usecase/infra | Kiểm tra quantity dương tương thích, cộng dồn, persist |
| REQ-005 | UpdateMedicineUseCase | usecase/domain/interface | Cập nhật metadata active với domain validation |
| REQ-006 | ConfirmTakenUseCase, AlarmOccurrencePort | usecase/domain/infra | Kiểm tra occurrence, tiêu thụ occurrence và trừ dose một cách atomic |
| REQ-007 | AlarmOccurrenceConsumptionPort | usecase/infra | Bảo đảm occurrence trùng lặp thành công mà không trừ lần hai |
| REQ-008 | Medicine quantity policy, zero-warning presenter | domain/usecase/interface | Clamp phép trừ tại zero và phơi bày cảnh báo đỏ |
| REQ-009 | MoveMedicineToTrashUseCase | usecase/domain/infra | Chuyển trạng thái explicit từ active sang trash |
| REQ-010 | ListTrash/RestoreUseCase | usecase/domain/interface | Xem và khôi phục; từ chối chỉnh sửa khi đang ở trash |
| REQ-011 | Shared inventory repository boundary | infra/interface | Một collection instance toàn cục duy nhất; không phân vùng theo user/device |
| NFR-001 | Medicine quantity invariant | domain/persistence | Ép quantity không âm tại domain và persistence boundary |
| NFR-002 | Alarm occurrence consumption | usecase/infra | Check-and-apply atomic hoặc thao tác persistence-safe tương đương |
| NFR-003 | Unit compatibility policy | domain | Từ chối phép tính giữa các unit không tương thích; không quy đổi ngầm |
| NFR-004 | Safe error mapper | interface/shared | Trả response 400 đã sanitize, không chứa chi tiết nhạy cảm |
| NFR-005 | Internal boundary | interface/infra/config | Static API-key gate hiện có; không phân vùng theo user/device; phơi bày công khai được hoãn lại |
| NFR-006 | Deferred performance/concurrency thresholds | plan boundary | Giữ idempotency, không tự đặt ra threshold |
| NFR-007 | Audit boundary | plan boundary | Không triển khai audit phức tạp trong scope này |

## 4. Component và ownership file

### Domain

- `src/domain/medicine.ts`: entity/aggregate medicine và các state transition active/trash.
- `src/domain/medicine-unit.ts`: kiểu unit được phép và policy tương thích cho `viên`, `gói`, `ml`, `tuýp`.
- `src/domain/quantity.ts`: validation decimal dương, trạng thái quantity zero, phép tính không âm và clamp.
- `src/domain/domain-error.ts`: lỗi domain an toàn cho validation/state, không phụ thuộc transport.

### Usecase

- `src/usecase/create-medicine.ts`: tạo medicine active; initial quantity zero hợp lệ, dose phải dương; upload ảnh tùy chọn vào medicine folder và cleanup best-effort.
- `src/usecase/list-active-medicines.ts`: trả medicine active và zero-warning state.
- `src/usecase/add-medicine-stock.ts`: cộng dồn quantity tương thích và strictly positive.
- `src/usecase/update-medicine.ts`: chỉ cập nhật metadata medicine active.
- `src/usecase/confirm-medicine-taken.ts`: tiêu thụ alarm occurrence và trừ đúng một lần.
- `src/usecase/list-trash-medicines.ts`: đọc bản ghi trong thùng rác.
- `src/usecase/restore-medicine.ts`: khôi phục field đã giữ lại và cho phép trùng tên.
- `src/usecase/move-medicine-to-trash.ts`: chuyển active sang trash theo thao tác explicit.
- `src/usecase/medicine-repository.ts`: persistence port cho medicine.
- `src/usecase/alarm-occurrence-consumption.ts`: port/contract cho consume occurrence idempotent.

### Giao diện

- `src/interface/http/medicine-routes.ts`: ghép Express route cho inventory, optional/required photo upload và extract-name endpoint; API-key guard được mount trước route ở app composition.
- `src/interface/http/medicine-controller.ts`: ánh xạ request DTO vào usecase; không truy cập database trực tiếp.
- `src/interface/http/medicine-schemas.ts`: Zod schema cho request boundary.
- `src/interface/http/error-mapper.ts`: ánh xạ domain/application error thành response 400 đã sanitize.
- `src/interface/http/medicine-presenter.ts`: trả record active/trash và zero-warning state.

### Hạ tầng

- `src/infra/mongodb/mongoose-connection.ts`: boundary kết nối MongoDB Atlas; URI được đọc từ `process.env.MONGODB_URI`, không ghi credential trong source và không kết nối thật trong T005.
- `src/infra/mongodb/medicine-model.ts`: Mongoose persistence model sau task implementation đã được duyệt.
- `src/infra/mongodb/mongoose-medicine-repository.ts`: medicine repository adapter, ánh xạ photo nullable cho dữ liệu legacy và bảo toàn internal ID.
- `src/infra/ai/gemini-medicine-name-extractor.ts`: external AI adapter; không phụ thuộc domain, fallback null an toàn.
- `src/infra/mongodb/alarm-occurrence-consumption-store.ts`: persistence adapter cho idempotency occurrence.

### Dùng chung

- `src/shared/index.ts`: giữ entry point shared hiện có.
- `src/shared/application-error.ts`: primitive error an toàn dùng chung nếu cần ở boundary interface/usecase.
- `src/interface/http/image-upload.ts`: shared bounded image middleware với `requireImage`/`optionalImage`; wrapper dose-log giữ nguyên boundary route gốc.
Các path trên là ownership target của Plan, chưa phải file được tạo trong bước lập kế hoạch.

## 5. Luồng dữ liệu

### Tạo medicine — REQ-001, REQ-002, REQ-003, REQ-012–014

1. Client có thể gửi JSON name-only legacy hoặc multipart với name tùy chọn và photo.
2. API-key guard chạy trước route Multer; Zod xử lý input số và yêu cầu name hoặc photo đã kiểm tra hợp lệ.
3. Khi có photo, media port upload vào medicine folder trước khi repository save; nếu save thất bại thì cố gắng cleanup best-effort.
4. Medicine aggregate yêu cầu name đã trim hoặc photoUrl; các bản ghi DB cũ thiếu field photo được ánh xạ thành null.
5. Presenter trả name/photoUrl nullable và không bao giờ trả public ID. Không có live migration trong Plan này.
Loại thay đổi trạng thái: persistence schema/business-data mutation. Cần Human checkpoint trước khi thực thi implementation và trước mọi thao tác mutate dữ liệu/schema trên môi trường thật.

### Bổ sung tồn — REQ-004

1. Client gửi tham chiếu medicine và quantity cần thêm.
2. Zod và domain quantity policy từ chối giá trị zero, âm, sai định dạng hoặc không tương thích.
3. AddStockUseCase tải medicine active qua repository port.
4. Domain cộng quantity dương mà không thay thế quantity hiện tại.
5. Repository persist quantity mới và presenter trả kết quả.
Loại thay đổi trạng thái: business-data mutation. Không có mutation khi validation thất bại.

### Cập nhật metadata — REQ-005

1. Client gửi tham chiếu medicine active và các thay đổi metadata được phép.
2. Interface kiểm tra hợp lệ shape; usecase xác minh trạng thái active và các ràng buộc domain.
3. Domain cập nhật name/unit/dose trong khi giữ nguyên quantity, trừ khi một contract cập nhật được hỗ trợ tường minh quy định khác.
4. Repository persist và presenter trả bản ghi active.
Loại thay đổi trạng thái: business-data mutation. Chỉnh sửa medicine trong trash bị từ chối trước khi persist.

### Xác nhận đã uống — REQ-006, REQ-007, REQ-008, NFR-002

1. Alarm feature gửi tham chiếu medicine và `alarm-occurrence-id` đến boundary transport/usecase của inventory.
2. Interface kiểm tra hợp lệ định danh occurrence và shape của request.
3. ConfirmTakenUseCase xác minh medicine tồn tại và đang active.
4. Occurrence consumption port kiểm tra atomic xem định danh đã được tiêu thụ chưa và chỉ điều phối một lần trừ.
5. Với occurrence hợp lệ đầu tiên, domain tính `max(0, quantity - dose)`; với bản trùng lặp, usecase trả thành công mà không trừ lần hai.
6. Khi quantity về zero, presenter phơi bày cảnh báo đỏ.
Loại thay đổi trạng thái: persistence schema/business-data mutation cộng shared/public contract với alarm feature. Bắt buộc có Human checkpoint và post-code review. Tính atomic dùng transaction Mongoose `ClientSession` và unique index trên `alarmOccurrenceId` trong consumption store; T005 không kết nối database thật và không chạy migration.

### Trash và khôi phục — REQ-009, REQ-010

1. Client yêu cầu explicit Xóa/Ngưng uống hoặc khôi phục.
2. Usecase xác minh trạng thái hiện tại và áp dụng transition active-to-trash hoặc trash-to-active.
3. Danh sách trash trả các bản ghi chỉ đọc; yêu cầu chỉnh sửa nhắm vào trash bị từ chối.
4. Khôi phục giữ nguyên field của bản ghi và cho phép trùng tên.
5. Repository persist trạng thái và presenter trả danh sách/bản ghi kết quả.
Loại thay đổi trạng thái: business-data mutation và thay đổi persistence lifecycle. Cần Human checkpoint; không có kế hoạch hard delete.

## 6. Tác động shared-contract

### Contract: alarm-occurrence-confirmation-v1

- Phiên bản: 1.0.0
- Trạng thái: FROZEN
- Bên sản xuất: Alarm feature
- Bên tiêu thụ: `ConfirmTakenUseCase` và boundary transport của inventory
- Chủ sở hữu: Chủ dự án (Human) — Bin, với owner của alarm feature chịu trách nhiệm về producer semantics
- Shape và semantics: Một `alarm-occurrence-id` duy nhất định danh một occurrence cụ thể cho một medicine; request lặp lại với cùng định danh vẫn thành công và không có tác động tồn kho thêm.
- Compatibility: tương thích; producer phải cung cấp stable `alarm-occurrence-id` trước integration.
- Quyết định persistence/atomicity (Human-approved 2026-11-25): MongoDB Atlas cluster chạy mặc định dạng Replica Set và hỗ trợ multi-document transaction. T005 dùng Mongoose `ClientSession` transaction kết hợp unique index trên `alarmOccurrenceId` trong consumption store để đảm bảo mỗi occurrence chỉ áp dụng một lần trừ tồn. Connection URI chỉ đọc từ `process.env.MONGODB_URI`; không hardcode credential/secret, không chạy migration và không kết nối thật trong T005.
- Requirement/task liên quan: REQ-006, REQ-007, REQ-008, NFR-002, T001, T003, T005, T006, T007, T009
- Review và evidence thực thi: Human checkpoint Bin 2026-11-24 cho contract; xác nhận persistence/atomicity Bin 2026-11-25; Spec v0.1.2 `APPROVED & LOCKED`; Plan vẫn `APPROVED`.
- Đồng bộ lần cuối: 2026-11-25 — đồng bộ trạng thái contract của Plan với `.sdd/shared_context.md`; atomicity và connection boundary đã được xác nhận cho T005.
- Quyết định chưa chốt: none cho stable occurrence identity, giả định replica-set transaction, chiến lược Mongoose ClientSession + unique-index, hoặc nguồn URI; cần xác minh cấu hình cluster trước mọi kết nối thật trong tương lai, việc này nằm ngoài scope của T005.
Thay đổi shared contract yêu cầu producer/consumer review và sync-back trước delivery. Plan inventory không lập kế hoạch alarm scheduling hoặc hành vi số lần uống mỗi ngày.

## 7. Ma trận State-Change và Checkpoint

| Luồng | Loại thay đổi trạng thái | Human checkpoint | Post-code review |
| :--- | :--- | :--- | :--- |
| Tạo medicine | persistence schema/business-data mutation | Bắt buộc trước khi thực thi | Bắt buộc |
| Bổ sung tồn | business-data mutation | Bắt buộc trước khi thực thi | Bắt buộc |
| Cập nhật metadata active | business-data mutation | Bắt buộc trước khi thực thi | Bắt buộc |
| Xác nhận đã uống | business-data mutation + shared contract | Bắt buộc trước khi thực thi và trước contract sync | Bắt buộc |
| Chuyển vào trash | persistence/business-data mutation | Bắt buộc trước khi thực thi | Bắt buộc |
| Khôi phục từ trash | persistence/business-data mutation | Bắt buộc trước khi thực thi | Bắt buộc |
| Đọc danh sách active/trash | none | N/A | N/A |
| Input không hợp lệ/error response | none nếu bị từ chối trước mutation | N/A | N/A |
| Route photo/extract | permission/runtime + xử lý ảnh/AI bên ngoài | API-key hiện có chạy trước Multer; photo retention/fail-safe đã review | Bắt buộc; Human review phần extension đang PENDING |
Human checkpoint cho T005 đã `APPROVED` ngày 2026-11-25: dùng Replica Set transaction + unique index cho occurrence; chỉ đọc URI từ `process.env.MONGODB_URI`; không kết nối thật hoặc migration trong quá trình implementation.

## 8. Bản đồ nhất quán

| Yêu cầu | Component trong Plan | Task dự kiến | Exact verification | Trace/test evidence | Sync/post-code |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001/002 | domain + create usecase + Zod schema | Tạo và kiểm tra hợp lệ medicine | `npx vitest run --passWithNoTests` | Unit test cho initial quantity zero, dose dương và giá trị không hợp lệ | `/sdd-sync` nếu shared contract thay đổi; post-code review bắt buộc |
| REQ-003 | list usecase + presenter | Liệt kê active và cảnh báo zero | `npx vitest run --passWithNoTests` | Unit/adapter test cho cảnh báo zero | không sync shared; post-code review nếu code thay đổi |
| REQ-004 | add-stock usecase + repository | Cập nhật tồn cộng dồn | `npx vitest run --passWithNoTests` | Unit/integration evidence cho phép cộng và từ chối | post-code review bắt buộc |
| REQ-005 | update usecase | Cập nhật metadata active và từ chối khi ở trash | `npx vitest run --passWithNoTests` | Unit test cho state boundary | post-code review bắt buộc |
| REQ-006/008 | confirm usecase + domain | Trừ/clamp và cảnh báo | `npx vitest run --passWithNoTests` | Unit/integration test cho tồn không đủ/zero | post-code review + contract sync nếu producer shape thay đổi |
| REQ-007/NFR-002 | occurrence port/store | Xử lý trùng lặp idempotent | `npx vitest run --passWithNoTests` | Test hành vi concurrency/trùng lặp; threshold hiệu năng được hoãn | shared contract review và `/sdd-sync`; post-code review bắt buộc |
| REQ-009/010 | trash/restore usecase + repository | Lifecycle và trash chỉ đọc | `npx vitest run --passWithNoTests` | Unit/integration test cho transition và tên trùng lặp | post-code review bắt buộc |
| REQ-011/NFR-005 | repository/interface boundary | Hành vi instance toàn cục dùng chung | `npx vitest run --passWithNoTests` | Integration evidence cho việc không phân vùng | security/public review nếu scope thay đổi |
| NFR-003/004 | domain + error mapper | Contract unit/error | `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests` | Type/lint/unit evidence | post-code review bắt buộc |
Các command đã duyệt là repository check; chúng không cấp quyền deploy hoặc mutation database. Build vẫn `N/A`.

## 9. Phụ thuộc và thứ tự implementation

1. Xác nhận Plan approval và execution checkpoint; không viết code trước khi approval/grant được persist.
2. Đóng băng contract producer/consumer alarm-occurrence-confirmation-v1 và ghi quyết định `/sdd-sync`.
3. Implement domain value rules và medicine state transition không import third-party.
4. Implement usecase port và workflow dựa trên domain abstraction.
5. Implement Zod interface schema, Express controller/route và ánh xạ error an toàn.
6. Implement Mongoose model/repository và boundary cấu hình MongoDB Atlas; chỉ dùng `process.env.MONGODB_URI`, không hardcode credential, không kết nối thật hoặc migration trong T005. Dùng transaction Mongoose `ClientSession` cùng unique index trên `alarmOccurrenceId` cho việc tiêu thụ atomic.
7. Thêm test cho domain, usecase, adapter và hành vi idempotency dưới test command đã duyệt.
8. Chạy ba verification command đã duyệt, sau đó hoàn tất post-code review và trace/sync evidence.
Ràng buộc phụ thuộc: interface phụ thuộc usecase; usecase phụ thuộc domain/port; infrastructure triển khai port; domain không được import Express, Mongoose, Zod hoặc adapter khác.

## 10. Rủi ro và cách giảm thiểu

- **Race điều kiện idempotency:** Hai request với cùng occurrence có thể cùng trừ tồn. Giảm thiểu: dùng transaction Mongoose `ClientSession` và unique index trên `alarmOccurrenceId` đã được Human phê duyệt; test cả trường hợp trùng lặp và đồng thời.
- **Connection boundary MongoDB:** T005 chỉ đọc URI từ `process.env.MONGODB_URI`; không hardcode credential, không thiết lập kết nối thật hoặc chạy migration trong T005. Giả định Replica Set phải được xác minh trước mọi thao tác kết nối/transaction thật trong tương lai.
- **Lệch unit/decimal:** Floating-point hoặc unit không tương thích có thể làm hỏng quantity. Giảm thiểu: tập trung policy quantity/unit trong domain, giữ biểu diễn decimal một cách có chủ đích, từ chối phép tính không tương thích và test `0.5` cùng các decimal được hỗ trợ khác.
- **Phơi bày shared không đăng nhập:** Bất kỳ caller nào trên instance nội bộ đều có thể quan sát/mutate inventory toàn cục. Giảm thiểu: giữ triển khai công khai ngoài scope và yêu cầu security/authorization review mới trước khi phơi bày.
- **Mutation lifecycle của trash:** Chỉnh sửa hoặc xác nhận một medicine trong trash có thể vi phạm lifecycle rule. Giảm thiểu: kiểm tra trạng thái trong usecase cùng adapter test cho việc từ chối edit/confirm.
- **Rủi ro persistence migration:** Thay đổi Mongoose schema có thể ảnh hưởng business data. Giảm thiểu: không migration trong Plan này; yêu cầu backup evidence, rollback plan và Human checkpoint trước mọi migration trong tương lai.
- **Alarm contract drift:** Producer có thể không cung cấp occurrence identity ổn định. Giảm thiểu: đóng băng contract trước implementation và chặn integration nếu thiếu định danh bắt buộc.

## Ảnh & Trích xuất AI — thiết kế bổ sung

Human approval cho kiến trúc/profile Photo/AI và scope extension đang chờ; phần dưới là đối chiếu quan sát từ implementation đã merge, không phải authorization thực thi trước đó.
| Yêu cầu | Design / ownership | Task |
| :--- | :--- | :--- |
| REQ-001/002/012 | Medicine name/photo nullable; default của Mongoose; presenter loại trừ internal public ID | T010 |
| REQ-013, NFR-008/010 | image-upload.ts requireImage/optionalImage; API-key guard chạy trước Multer; ENG-02 | T011 |
| REQ-014 | CreateMedicineUseCase media port + adapter folder động; xóa best-effort object vừa upload khi save thất bại | T010/T011 |
| REQ-015/016, NFR-009 | MedicineNameExtractor port; ExtractMedicineNameUseCase; GeminiMedicineNameExtractor | T012 |
| NFR-010 | Wrapper dose-log hiện có dùng validation chung; folder mặc định của media không đổi | T011/T013 |
- **Path mới:** src/usecase/medicine-name-extractor.ts, extract-medicine-name.ts; src/infra/ai/gemini-medicine-name-extractor.ts; src/interface/http/image-upload.ts. Controller/routes/schema/presenter/composition/model/repository hiện có được cập nhật tại chỗ.
- **Luồng create:** x-api-key → JSON parser hoặc optionalImage(photo) → Zod ép kiểu multipart dạng số và kiểm tra name-or-photo → usecase upload (medicine-reminder/medicines) → domain → repository save → presenter trả 201. Thất bại sau khi upload => xóa best-effort; không có atomicity phân tán.
- **Luồng extract:** x-api-key → requireImage(photo) → usecase → extractor(image base64 + mimeType) → 200 suggestedName; không gọi media/repository. Prompt coi văn bản trong ảnh là dữ liệu, chỉ hỏi tên và nồng độ nhìn thấy được, trả null thay vì đoán.
- **AI boundary:** @google/genai ^3.6.1 đã cài/lockfile; GEMINI_API_KEY; GEMINI_MODEL || gemini-2.5-flash; Promise.race 7000 ms + AbortController + dọn timer, cảnh báo cố định và fallback null. trim/<=120 tại usecase boundary.
- **Compatibility:** field photo legacy ánh xạ null; internal ID được giữ khi save tồn. PATCH giữ DTO yêu cầu name hiện có; response name nullable được version hóa trong SPEC. Không đổi semantics alarm/confirmation/dose-log.
- **An toàn:** quyền riêng tư của xử lý bên ngoài/public photo URL, bất định của provider, không bảo đảm retry/chi phí. Kiểm tra cấu trúc ảnh không phải giải mã; điểm yếu VP8X-only kế thừa được giữ nguyên và nêu ra để Human review. Không tuyên bố delivery Cloudinary riêng tư hay tuân thủ provider theo thời gian thực.
- **Migration/rollback:** không thao tác dữ liệu thật; trước khi migrate schema phải có backup/checkpoint; rollback phải xử lý các bản ghi chỉ có photo trước khi khôi phục reader/client cũ yêu cầu name.
- **Verification:** tsc/eslint/vitest PASS 11 file /76 test. Test mới: medicine-photo-ai, medicine-photo-persistence, medicine-photo-cloudinary. Mọi provider đều được mock; hành vi thật của Atlas/Gemini/Cloudinary chưa được xác minh.
- **Sync:** /sdd-sync: N/A; alarm-occurrence-confirmation-v1 v1.0.0 không đổi. Đây là đối chiếu design hồi tố, không cấp grant hay thực thi mới.

## 11. Các câu hỏi thiết kế đã giải quyết trước đó

Q1–Q3 quyết định baseline vẫn nằm trong phần frozen-contract và risk: stable occurrence ID, bảo toàn decimal, Atlas Replica Set/ClientSession atomicity. Review lịch sử PLAN v0.1.0 được giữ lại bên dưới.

## 12. Định nghĩa hoàn thành

- [ ] Boundary domain/usecase/interface/infra tuân theo ARCH-01.
- [ ] Mọi REQ-XXX đã khóa đều có component, luồng và task dự kiến.
- [ ] Quantity, unit, cảnh báo zero, lifecycle của trash và idempotency đều có checkpoint cho thay đổi trạng thái.
- [ ] Contract alarm occurrence có owner, compatibility và quyết định sync-back.
- [ ] Không đưa scope bị hoãn vào task implementation.
- [ ] Các exact verification command đã duyệt được ghi lại và chỉ dùng sau khi task được duyệt.
- [ ] Ít nhất ba rủi ro kỹ thuật có biện pháp giảm thiểu.
- [ ] Câu hỏi dành cho Human được nêu ra, không tự quyết chi tiết implementation một cách âm thầm.
- [ ] Human Final Review đang `PENDING`; Plan này không cấp quyền thực thi.

## Bản ghi tác động thay đổi — Photo & AI Extraction

- **Thay đổi intent, requirement, kiến trúc hoặc giả định task:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Boundary Feature Lock bị ảnh hưởng:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Phân loại state-change quan trọng:** Public response, persistence schema, runtime config, xử lý bên ngoài; lần này chỉ sửa tài liệu.
- **Artifact downstream bị vô hiệu hóa:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Hành động trace, test và sync bắt buộc:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 file, 76 test; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Theo dõi sau review:** Human review các artifact/report đã chỉnh; không tạo grant hồi tố.

## Review Human trước đó — PLAN v0.1.0, phạm vi baseline

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt PLAN.md. Q1: Đồng ý, alarm feature sẽ cung cấp stable alarm-occurrence-id. Q2: Đồng ý để implementation tự chọn cách biểu diễn số thập phân miễn bảo toàn chính xác giá trị như 0.5 và giữ nguyên business contract. Q3: Đồng ý để implementation chọn cơ chế atomicity cho idempotency sau khi kiểm tra cấu hình MongoDB Atlas.
- **Người review:** Bin
- **Thời điểm review:** 2026-11-24T00:04:47+07:00
- **Follow-up:** /sdd-tasks --feature=medicine-inventory

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/medicine-inventory/PLAN.md` v1.0.0 — design extension Photo/AI
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Source path và report trace/post-code Photo/AI.
- **Rủi ro và giả định:** VP8X, client nullable, không provider thật; profile extension đang chờ.
- **Phương án thay thế đã cân nhắc:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Quyết định Human bắt buộc:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Review cuối cùng của Human

- **Trạng thái:** PENDING
- **Quyết định:**
- **Người review:**
- **Thời điểm review:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
