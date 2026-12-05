# Nhiệm vụ — dose-log

- Phiên bản: 0.1.0
- Trạng thái: APPROVED
- Feature: `dose-log`
- Context: `.sdd/features/dose-log/CONTEXT.md` — `APPROVED`
- Specification: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`; bằng chứng dependency cấp header và kết quả exact command đã được đối chiếu trong lần cập nhật được ủy quyền ngày 2026-11-27, block Human review không đổi.
- Plan: `.sdd/features/dose-log/PLAN.md` v0.1.0 — `APPROVED`; Human Final Review đã persist còn giải quyết thêm bốn quyết định thiết kế ghi ở cuối Plan.
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`; Express, Mongoose, Zod, Vitest, `cloudinary`, `multer`, `@types/multer`, và ba exact verification command được approved. Các package upload đã cài và baseline command đã PASS.
- Project Ownership: `solo`
- Agent Execution: `direct`
- Decision owner: Human project owner — Bin
- Execution note: Task readiness không cấp quyền thực thi. Chỉ `/add-execute` có thể cấp grant gắn với task sau preflight và Human checkpoint.

## Thứ tự task và đồ thị phụ thuộc

```text
T001 ──> T002 ──> T003 ──> T004 ──> T005 ──> T006 ──> T007 ──> T008
```

- `T001`: công bố fixed inventory dose qua một application port sạch mà không thay đổi contract alarm-occurrence đã frozen.
- `T002`: triển khai persistence dose-log và tính duy nhất theo alarm occurrence.
- `T003`: triển khai adapter upload/delete Cloudinary và validation upload Multer bounded trong memory.
- `T004`: triển khai orchestration create-dose-log, idempotency, fixed-dose snapshot và thứ tự side effect đã approved.
- `T005`: triển khai HTTP route được bảo vệ, ánh xạ DTO/lỗi và composition ứng dụng.
- `T006`: triển khai truy vấn lịch sử và bản tổng hợp ngày.
- `T007`: thêm test của feature cho hành vi, lỗi, duplicate/concurrency và boundary side effect.
- `T008`: chạy exact approved verification command, quyết định trace/sync và post-code security review đã persist.

## Điểm kiểm soát thực thi của con người

- **Status:** APPROVED
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-27T18:57:26+07:00
- **Approved tasks:** Implementation dose-log, sử dụng dependency, hành vi HTTP, persistence và external side effect Cloudinary, composition route được bảo vệ, test và post-code review trong phạm vi của SPEC v0.1.0 và PLAN v0.1.0.
- **Approved material scope:** Dose log bất biến với một ảnh JPEG/PNG/WebP tới 5 MB; fixed inventory `dose`; idempotency occurrence; Cloudinary standard public image upload vào `medicine-reminder/dose-logs`; cleanup best-effort; bản tổng hợp ngày mô tả; lỗi ENG-02.
- **Earlier persisted Plan decisions (nguồn liều T004 và integration inventory bị thay thế bởi checkpoint riêng của task bên dưới):** Kiểm tra idempotency đứng trước lookup medicine/upload; duplicate cùng medicine trả bản ghi hiện có (200), tái sử dụng khác medicine trả 409; rồi resolve medicine (404), upload, gọi trừ tồn kho idempotent, và persist DoseLog. Nếu trừ tồn hay persist thất bại, xóa ảnh vừa upload best-effort và trả ENG-02; retry không được trừ hai lần. Fixed dose được đọc qua Port/Adapter medicine-inventory, không bao giờ import Mongoose model của nó vào usecase dose-log. Dùng Cloudinary `resource_type=image`, `type=upload`, HTTPS `secure_url`, không signed URL trong MVP. Multer dùng `memoryStorage`, giới hạn 5 MB, whitelist MIME và kiểm tra magic-byte trước upload.
- **T002-specific checkpoint approval:** Bin, Human project owner, approve rõ cho T002 tạo standalone Mongoose schema/model cho `DoseLog` cùng các index của nó, gồm unique index trên `alarmOccurrenceId` và index truy vấn trên `medicineId` và thời điểm uống. Approval này không cho phép sửa schema hay contract đã frozen của `medicine-inventory` và không cho phép data migration hay thao tác trên dữ liệu hiện có.
- **Boundary:** Chỉ các đường dẫn theo task bên dưới; không migration DB/thao tác Atlas thật, deploy, thiết kế lại auth, thay đổi frozen contract, hay package/command chưa approved.

## Bản ghi task

### [x] T001 — Công bố lookup fixed-dose của medicine qua một application port
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-004`, `#REQ-005`, `#NFR-002`; Plan Q2 và giải pháp Human trong review Plan.
- Input và kết quả kỳ vọng: Domain/repository và composition medicine-inventory hiện có. Cung cấp interface cấp usecase cộng một phương thức adapter `src/infra/mongodb/` resolve sự tồn tại của medicine và `Medicine.dose` domain cho `medicineId`, với kết quả not-found ổn định. Dose-log không bao giờ import Mongoose model của inventory hay truy cập persistence trực tiếp; ánh xạ adapter vẫn nằm trong infra.
- Layer và file boundary: port/usecase lookup inventory trong `src/usecase/`, adapter đọc fixed-dose trong `src/infra/mongodb/`, và export/composition integration vừa đủ cần thiết trong `src/shared/medicine-inventory-composition.ts`; không thay đổi frozen contract hay schema. Verification command chỉ chạy typecheck/lint/unit test cục bộ; không kết nối DB thật hay thay đổi database.
- Owner và dependencies: Human project owner — Bin; `blockedBy: none`.
- Estimated effort: 2–3 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: TypeScript/Mongoose/Vitest approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: shared application boundary + business-data read.
- Human checkpoint: bắt buộc; feature checkpoint đã approved ở trên; không truy cập/thay đổi DB thật.
- Shared contract và sync-back: Giữ `alarm-occurrence-confirmation-v1` v1.0.0 FROZEN; `/sdd-trace` bắt buộc cho dose-log; `/sdd-sync` N/A trừ khi ngữ nghĩa dùng chung thay đổi (dừng nếu cần).
- High-risk review route: Human review hướng phụ thuộc boundary và nguồn fixed-dose.
- Post-code review: bắt buộc trong delivery security review.
- Execution readiness: sequential-handoff; direct; đường dẫn application-port/infra-adapter/composition độc quyền.

### [x] T002 — Thêm persistence port và model dose-log bất biến
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-002`, `#REQ-005`, `#REQ-007`, `#NFR-001`, `#NFR-005`.
- Input và kết quả kỳ vọng: Data contract dose-log đã approved và medicine port của T001. Persist các trường log bất biến và thực thi tính duy nhất/liên kết theo `alarmOccurrenceId`; hỗ trợ lookup, create và read mà không có thao tác update/delete.
- Layer và file boundary: `src/usecase/dose-log-repository.ts`, `src/infra/mongodb/dose-log-model.ts`, `src/infra/mongodb/mongoose-dose-log-repository.ts`; không migration, thao tác DB thật, sửa model inventory hay thay đổi frozen contract.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T001`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: Mongoose/MongoDB Atlas/Vitest approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: persistence schema/business-data mutation + trạng thái public API.
- Human checkpoint: bắt buộc; feature checkpoint đã approved; chỉ thay đổi schema/model, không DB thật hay migration.
- **Persisted Human Execution Checkpoint for T002:**
  - **Checkpoint Status:** `APPROVED`
  - **Reviewer:** `Bin`
  - **Approved Scope for T002:** Cho phép tạo standalone Mongoose schema/model `DoseLog` cùng các index (`alarmOccurrenceId` unique index và index truy vấn theo `medicineId` / thời gian uống); thực thi cục bộ (local code/types/tests), không thao tác live DB, không migration dữ liệu cũ, và không sửa frozen schema/contract của `medicine-inventory`.
- Shared contract và sync-back: DoseLog là feature-local; contract inventory đã frozen không đổi; `/sdd-trace` bắt buộc, `/sdd-sync` N/A kèm lý do.
- High-risk review route: Human review tính duy nhất, tính bất biến và cách xử lý URL/dữ liệu nhạy cảm.
- Post-code review: bắt buộc.
- Execution readiness: sequential-handoff; direct; đường dẫn repository/model dose-log độc quyền.

### [x] T003 — Thêm adapter Cloudinary và boundary upload ảnh có giới hạn
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-002`, `#REQ-003`, `#REQ-006`, `#NFR-003`, `#NFR-005`, `#NFR-006`, `#NFR-007`.
- Input và kết quả kỳ vọng: `cloudinary`, `multer`, `@types/multer` đã cài/khóa; triển khai port adapter upload và destroy best-effort dùng runtime config, folder đã approved và cấu hình ảnh public chuẩn; Multer memory storage giới hạn một file/5 MB và validate MIME cộng magic-byte JPEG/PNG/WebP trước khi gọi provider.
- Layer và file boundary: `src/usecase/dose-log-media.ts`, `src/infra/cloudinary/cloudinary-dose-log-media.ts`, `src/interface/http/dose-log-upload.ts`; `.env.example` chỉ được cập nhật thành placeholder rỗng cho `API_KEY` và ba tên Cloudinary; không bao giờ tiết lộ/copy giá trị hiện tại. Không gọi provider với credential thật trong test.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T002`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: Cloudinary `^2.11.0`, Multer `^2.5.0`, `@types/multer` `^2.3.0`, Express/TypeScript approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security + runtime configuration + external side effect.
- Human checkpoint: bắt buộc; feature checkpoint đã approved; không dùng Cloudinary thật hay secret trong test.
- Shared contract và sync-back: Không thay đổi contract inventory dùng chung; `/sdd-trace` bắt buộc; `/sdd-sync` N/A trừ khi có yêu cầu thay đổi contract.
- High-risk review route: Human security review về MIME/magic bytes, giới hạn kích thước, an toàn secret, URL ảnh public vĩnh viễn và hành vi cleanup.
- Post-code review: bắt buộc.
- Execution readiness: sequential-handoff; direct; đường dẫn media/upload/config độc quyền, phối hợp chỉ qua các port đã định nghĩa.

### [x] T004 — Orchestrate việc tạo dose-log và idempotency tồn kho
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-002`, `#REQ-004`, `#REQ-005`, `#REQ-006`, `#NFR-001`, `#NFR-002`, `#NFR-007`.
- Input và kết quả kỳ vọng: `MedicineDoseReader` của T001, repository của T002 và media port của T003. (1) Pre-check `findByAlarmOccurrenceId`: trả log cùng medicine không đổi hoặc 409 cho medicine khác, trước upload hay trừ tồn. (2) Kiểm tra medicine tồn tại qua reader; trả 404 trước upload nếu thiếu. (3) Upload ảnh. (4) Gọi trừ tồn kho inventory nội bộ; trả `{ status: 'applied', pillsDeducted: number } | { status: 'duplicate' }`. `pillsDeducted` là fixed `Medicine.dose` mà transaction trừ tồn thành công dùng, không phải lượt đọc trước upload, không phải biến động tồn kho sau khi kẹp về 0, hay giá trị client. (5) Khi `applied`, persist giá trị đó làm lượng của log (`pillsTaken` trong hình dạng persistence hiện có). Khi `duplicate`, đọc lại log một lần và cleanup ảnh mới best-effort; trả log cùng medicine, 409 cho medicine khác, hoặc 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` nếu vắng. Khi trừ tồn/persist thất bại sau upload, cleanup ảnh mới best-effort và trả ENG-02 an toàn. Khi có race ghi trên `alarmOccurrenceId` unique, cleanup trước, đọc bản thắng, trả nó nếu khớp hoặc 409 nếu thuộc medicine khác; nếu không đọc được bản thắng, trả lỗi an toàn. Không atomicity phân tán hay rollback tồn kho.
- Layer và file boundary: `src/usecase/create-dose-log.ts`, `src/usecase/dose-log-inventory-deduction.ts`, `src/infra/dose-log-inventory-adapter.ts`, `src/shared/dose-log-composition.ts`; các file inventory `src/usecase/deduct-medicine-dose.ts`, `src/usecase/confirm-medicine-taken.ts`, `src/shared/medicine-inventory-composition.ts` chỉ cho khả năng trừ tồn nội bộ, ủy quyền và wiring. Giữ nguyên input/output xác nhận hiện có và ngữ nghĩa occurrence; tái dùng transaction consumption hiện có. Không sửa schema inventory, repository, transport hay frozen-contract; không import infra vào usecase. Dừng nếu hành vi approved cần thêm file hay thay đổi khác.
- **T004 Design, Scope & Human Execution Checkpoint: APPROVED**
  - **Reviewer:** Bin, Human project and contract owner.
  - **Reviewed at:** 2026-11-30T18:56:27+07:00
  - **Decision:** Thay thế giả định và scope immutable-dose trước đó. Validate tồn tại trước upload, rồi persist fixed dose mà khoản trừ tồn nội bộ thành công báo về. Chỉ approve boundary file, idempotency và hành vi cleanup ở trên. `/sdd-sync: N/A`; giữ `alarm-occurrence-confirmation-v1` v1.0.0 và confirmation API hiện có.
  - **Boundary:** Không DB hay Cloudinary thật, migration, thay đổi schema/contract, hay deploy. Đây không phải grant hay chấp nhận post-code; review artifact mới, execution preflight và tiêu thụ grant mới vẫn bắt buộc.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T001, T002, T003`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: TypeScript/Mongoose/Cloudinary/Multer/Vitest approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: business-data mutation + hành vi shared/public API + external side effect.
- Human checkpoint: bắt buộc; feature checkpoint đã approved; không service bên ngoài thật hay DB production.
- Shared contract và sync-back: Tiêu thụ contract occurrence đã frozen mà không thay đổi; `/sdd-trace` bắt buộc; `/sdd-sync` N/A trừ khi integration phát hiện contract drift.
- High-risk review route: Human review retry, thứ tự, conflict duplicate và xử lý partial-failure.
- Post-code review: bắt buộc.
- Execution readiness: sequential-handoff; direct; boundary create-usecase/composition độc quyền.

### [x] T005 — Triển khai HTTP endpoint dose-log được bảo vệ
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-001`, `#REQ-002`, `#REQ-003`, `#REQ-004`, `#REQ-005`, `#REQ-006`, `#REQ-009`, `#NFR-003`, `#NFR-006`.
- Input và kết quả kỳ vọng: Upload middleware của T003 và usecase của T004; công bố POST `/api/dose-logs`, giữ thứ tự API-key guard hiện có, validate DTO request, trả 200/404/409 và lỗi an toàn ENG-02 không có credentials/provider details.
- Layer và file boundary: `src/interface/http/dose-log-routes.ts`, `src/interface/http/dose-log-controller.ts`, `src/interface/http/dose-log-schemas.ts`, cộng `src/shared/app.ts` và mount composition khi cần; interface không truy cập DB trực tiếp.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T003, T004`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: Express/Zod/Multer/TypeScript approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: permission/security + runtime configuration + shared/public API contract.
- Human checkpoint: bắt buộc; feature checkpoint đã approved và checkpoint riêng T005 bên dưới; không auth bypass hay secret thật.
- **Persisted Human Execution Checkpoint for T005:**
  - **Checkpoint Status:** `APPROVED`
  - **Reviewer:** `Bin`
  - **Approved Scope for T005:** Theo `PLAN.md:105`, cho phép tích hợp route `dose-log` vào router được bảo vệ dưới `/api`, chỉ trong boundary của T005. Middleware xác thực API-key phải chạy trước middleware upload Multer và mọi handler `dose-log`; request không qua xác thực phải bị từ chối trước khi Multer nhận file hoặc bất kỳ use case nào được gọi.
- Shared contract và sync-back: Tiêu thụ API-key auth và contract inventory đã frozen; không thay đổi; `/sdd-trace` bắt buộc, `/sdd-sync` N/A trừ khi drift.
- High-risk review route: Human kiểm tra thứ tự guard, từ chối multipart và hình dạng ENG-02 an toàn.
- Post-code review: bắt buộc.
- Execution readiness: sequential-handoff; direct; đường dẫn HTTP/composition độc quyền sau T004.

### [x] T006 — Thêm truy vấn lịch sử và bản tổng hợp ngày
- Intent reference: Intent Packet DoD; `@ears .sdd/features/dose-log/SPEC.md#REQ-007`, `#REQ-008`, `#REQ-009`, `#NFR-004`, `#NFR-006`.
- Input và kết quả kỳ vọng: Repository của T002 và composition HTTP của T005; trả lịch sử bất biến và `takenCount`/`totalPillsTaken` theo medicine nhóm theo ngày `Asia/Ho_Chi_Minh`; `date=YYYY-MM-DD` tùy chọn nghiêm ngặt, ngày không hợp lệ nhận lỗi an toàn.
- Layer và file boundary: `src/usecase/list-dose-logs.ts`, `src/usecase/get-daily-dose-summary.ts`, các phương thức truy vấn trong `src/usecase/dose-log-repository.ts`/`src/infra/mongodb/mongoose-dose-log-repository.ts`, route/controller/schema đọc tương ứng; không mẫu số theo lịch hay endpoint thay đổi.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T002, T005`.
- Estimated effort: 2–3 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: Mongoose/Express/Zod/Vitest approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Scope category: không có (chỉ đọc) + shared/public response contract.
- Human checkpoint: bắt buộc cho public response contract dưới feature checkpoint đã approved; không thay đổi DB.
- Shared contract và sync-back: Bản tổng hợp feature-local; `/sdd-trace` bắt buộc; `/sdd-sync` N/A.
- High-risk review route: Human review ranh giới timezone và không tuyên bố quá mức mức tuân thủ.
- Post-code review: bắt buộc.
- Execution readiness: sequential-handoff; direct; đường dẫn truy vấn/đọc độc quyền.

### [x] T007 — Thêm test hành vi và thất bại của dose-log
- Intent reference: Toàn bộ `REQ-001`–`REQ-009`, `NFR-001`–`NFR-007`, acceptance criteria 1–13.
- Input và kết quả kỳ vọng: Hành vi T001–T006; test phủ fixed dose, 404, occurrence cùng/khác medicine, payload duplicate thay đổi, không upload khi duplicate, validation MIME + magic-byte và kích thước, cấu hình/cleanup Cloudinary, retry inventory không trừ lần hai, persist thất bại, timezone/ngày bản tổng hợp, thứ tự auth và an toàn ENG-02. Phủ luồng uống thủ công SPEC v0.2.0 (thêm ngày 2026-12-02): `alarmOccurrenceId` bị bỏ trống và rỗng được chấp nhận end-to-end tại HTTP boundary, occurrence được persist là `manual-<uuid>` sinh ra, trừ tồn kho vẫn chạy, và ba lần uống thủ công liên tiếp không bao giờ dùng chung idempotency key.
- Layer và file boundary: chỉ file test/fixture trong `tests/`; buffer ảnh tổng hợp, port double cục bộ của test; không sửa source, request bên ngoài, secret thật hay truy cập DB.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T001, T002, T003, T004, T005, T006`.
- Estimated effort: 3–4 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: Vitest approved; `npx vitest run --passWithNoTests`; các exact command typecheck/lint cũng chạy sau test.
- Scope category: không có; không thay đổi state production.
- Human checkpoint: chỉ test dưới feature checkpoint đã approved; chỉ dữ liệu tổng hợp.
- Shared contract và sync-back: Xác minh hành vi occurrence đã frozen; `/sdd-trace` bắt buộc; `/sdd-sync` chỉ khi test phát hiện contract drift.
- High-risk review route: Human review phạm vi phủ duplicate/concurrency và an toàn secret/ảnh.
- Post-code review: bắt buộc vì test xác minh hành vi public/security.
- Execution readiness: sequential-handoff; direct; boundary `tests/` độc quyền.

### [x] T008 — Validate, trace, quyết định sync và security review
- Intent reference: Toàn bộ yêu cầu đã lock, consistency map của Plan, delivery DoD.
- Input và kết quả kỳ vọng: Implementation/test T001–T007; chạy exact approved command, xác nhận phát hiện test, hoàn tất trace và quyết định sync, persist post-code security review, và ghi rủi ro nhất quán/riêng tư còn lại.
- Layer và file boundary: chỉ `.sdd/reviews/`, bằng chứng handoff `.sdd/features/dose-log/TASKS.md`; không sửa source trừ khi tạo một task được approved riêng.
- Owner và dependencies: Human project owner — Bin; `blockedBy: T007`.
- Estimated effort: 2–3 giờ.
- Sizing signal: within-guideline.
- Profile binding và exact verification command: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`; Build N/A.
- Scope category: không có với artifact validation/review; bằng chứng delivery phủ security/runtime/API/business-data mutation/external side effect.
- Human checkpoint: bắt buộc Human review post-code rủi ro cao trước khi hoàn tất; bằng chứng checkpoint được persist trong Action Record.
- Shared contract và sync-back: `/sdd-trace` bắt buộc; `/sdd-sync` N/A nếu contract inventory đã frozen giữ nguyên; nếu không dừng để owner review.
- High-risk review route: Human project owner review exact command/kết quả, boundary thay đổi, phạm vi trace, xử lý secret/ảnh, giới hạn partial-failure và rủi ro còn lại.
- Post-code review: bắt buộc; persist `.sdd/reviews/post-code-dose-log-<delivery-or-timestamp>.md`.
- Execution readiness: sequential-handoff; direct; đường dẫn review/evidence độc quyền.

## Rủi ro và ràng buộc bàn giao

- Không bao giờ in, log, commit hay persist API key thật, Cloudinary credentials, hay nội dung ảnh trong diagnostics/test.
- Các task này không cho phép thay đổi DB thật, migration, upload Cloudinary production hay deploy.
- `.env.example` hiện chứa mẫu API_KEY không rỗng; task configuration được approved đầu tiên phải thay bằng placeholder rỗng và thêm biến Cloudinary rỗng mà không tiết lộ giá trị hiện tại.
- Nếu integration port không thể trả fixed dose và kết quả idempotency inventory mà không vi phạm contract đã frozen, dừng và yêu cầu Human/contract-owner review.
- Nếu khoản trừ tồn kho commit nhưng persist dose-log thất bại, xóa Cloudinary không thể khôi phục tồn kho; test và delivery review phải báo cáo điều này trung thực.
- Không package nào ngoài `cloudinary`, `multer`, và `@types/multer` đã cài/approved; không dependency hay command validation nào được đoán.

## Định nghĩa hoàn thành

- [ ] Mọi task atomic, có giới hạn, có thứ tự, có owner và kiểm chứng được; mọi dependency tường minh.
- [ ] Mọi task gồm layer/path, exact command, checkpoint, quyết định sync, lộ trình high-risk/post-code và execution readiness.
- [ ] Toàn bộ REQ/NFR/acceptance criteria đã lock có task/test phủ.
- [ ] Task đầu tiên xác minh bằng chứng dependency đã cài và chạy command đã approved; không cài lại package trừ khi phát hiện manifest/lock drift.
- [ ] Không có kế hoạch thay đổi frozen shared contract, thao tác DB thật, gọi production bên ngoài, hay lộ secret.
- [x] Human Final Review cho artifact TASKS này là `APPROVED`.

## Bản ghi tác động thay đổi — revised T004 scope

- **Change:** Thay snapshot trước upload bằng liều mà khoản trừ tồn inventory nội bộ thành công trả về. Mở rộng boundary T004 chỉ cho khả năng, ủy quyền và wiring này.
- **Impact:** Chỉ tài liệu; không thay đổi SPEC đã lock, public confirmation API hay contract đã frozen. T001–T003 vẫn hoàn tất. Preflight và report trước đó không cung cấp bằng chứng implementation hay chấp nhận T004.
- **Follow-up:** Giữ cùng các exact command và làm mới trace cùng post-code review sau implementation. T007 bao phủ sửa liều trong lúc upload, hành vi confirmation không đổi, duplicate/không-log, race unique-index và cleanup. `/sdd-sync: N/A` khi contract đã frozen không đổi.

## Khuyến nghị của AI Agent

- **Status:** APPROVED
- **Recommendation:** Scope PLAN/TASKS đã sửa, gồm checkpoint route được bảo vệ riêng cho T005, được Bin approved. Tiếp tục với follow-up đã persist `/add-execute --feature=dose-log --all`; block `Human Final Review` đã ký bên dưới giữ nguyên.

## Bản ghi tác động thay đổi trước đây — đã thay thế

- **Changed intent, requirement, architecture, or task assumption:** Khôi phục record T003 bị thiếu cùng boundary Cloudinary/Multer đã approved của nó, và khai báo T004 phụ thuộc tường minh vào T001, T002 và T003, khớp đồ thị tuần tự đã công bố.
- **Feature Lock boundary affected:** Không thay đổi; scope dose-log đã lock và contract inventory đã frozen giữ nguyên.
- **Material state-change classification:** không có; đây chỉ là bằng chứng phân rã task được governed.
- **Downstream artifacts invalidated:** Bản ghi lịch sử này ghi nhận việc review TASKS trước đó bị vô hiệu bởi lần sửa task-record/dependency khi đó; không có execution record hay grant nào tồn tại và chưa task source code nào bắt đầu tại thời điểm đó. Approval của Bin về sau được ghi trong block Human Final Review hiện tại.
- **Required trace, test, and sync actions:** Không command mới; giữ exact approved command theo từng task. `/sdd-trace` vẫn bắt buộc trong execution; `/sdd-sync` vẫn N/A trừ khi frozen contract thay đổi.
- **Review follow-up:** Follow-up lịch sử; approval của Bin nay được ghi trong block Human Final Review hiện tại trước `/add-execute --feature=dose-log --all`.
- **Scope:** `.sdd/features/dose-log/TASKS.md` v0.1.0 — danh sách task đã sửa và bằng chứng dependency.
- **Recommendation:** Heading T003 được khôi phục và dependency T004 đã sửa vẫn khớp trình tự đã approved. Giữ nguyên checkpoint execution đã ký và nội dung quyết định trước đó; approval TASKS cập nhật được ghi trong block Human Final Review hiện tại.
- **Evidence:** Đồ thị task liệt kê T001→T002→T003→T004; nội dung Cloudinary/Multer của T003 đã có nhưng heading bị thiếu; T004 yêu cầu cả ba task trước đó. Không grant execution nào được tạo và chưa task source code nào bị thay đổi.
- **Risks and assumptions:** Lần sửa này chỉ khôi phục nội dung task T003 đã approved sẵn có và khai báo dependency; không mở rộng scope. Persist thất bại sau một khoản trừ đã commit không thể hoàn tác bằng cách xóa ảnh Cloudinary; idempotency chỉ ngăn khoản trừ thứ hai.
- **Alternatives considered:** Không thêm shared schedule contract mới, không import trực tiếp Mongoose model vào usecase dose-log, không truy cập DB trực tiếp từ controller, không tuyên bố transaction phân tán.
- **Required human decision:** Follow-up lịch sử đã hoàn tất; approval của Bin được ghi trong block Human Final Review hiện tại trước execution.

## Khuyến nghị của AI Agent trước đây — đã thay thế

- **Status:** Được thay thế bởi recommendation đã approved hiện tại ở trên.
- **Scope:** `.sdd/features/dose-log/TASKS.md` v0.1.0 — khôi phục heading task T003 và sửa bằng chứng dependency T004.
- **Recommendation:** Phân rã task đã sửa khôi phục T003 ngay sau T002 với owner và file boundary của nó, và T004 khai báo `blockedBy: T001, T002, T003` nhất quán với dependency graph. Recommendation lịch sử này được thay thế bởi recommendation đã approved hiện tại ở trên.
- **Evidence:** Graph T001→T002→T003→T004; task record Cloudinary/Multer của T003; dòng dependency T004; không thay đổi grant hay source/test.
- **Risks and assumptions:** Không mở rộng scope. Lần cập nhật lịch sử này chỉ khôi phục bằng chứng task-record và tính đúng của dependency có sẵn; checkpoint execution trước đó vẫn được giữ. Approval của Bin về sau được ghi trong block Human Final Review hiện tại bên dưới.
- **Alternatives considered:** Không đánh lại số task, không đổi hành vi, không đổi shared contract, không đổi package, hay thay đổi implementation.
- **Required human decision:** Follow-up lịch sử đã được thay thế; approval của Bin được ghi trong block Human Final Review hiện tại trước execution.

## Đánh giá cuối cùng của con người

- **Status:** APPROVED
- **Decision:** Phê duyệt TASKS.md đã khôi phục đầy đủ record T003 (owner, file boundary) và khai báo đủ T001, T002, T003 trong blockedBy của T004
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-29T22:24:03+07:00

## Bản ghi tác động thay đổi — optional `alarmOccurrenceId` (SPEC v0.2.0 DRAFT)

- **Change:** SPEC v0.2.0 (DRAFT, chờ Human review) chuyển `alarmOccurrenceId` thành tùy chọn trên `POST /api/dose-logs`; khi bỏ trống hoặc rỗng, backend sinh `manual-<uuid>`. Code đã triển khai trong `src/interface/http/dose-log-schemas.ts` (`nonEmpty.optional()`) và `src/usecase/create-dose-log.ts` (`input.alarmOccurrenceId?.trim() || \`manual-${randomUUID()}\``).
- **Task impact:** Boundary T004 (orchestration) và T005 (DTO) không đổi — không file, package hay thay đổi contract mới. Phủ T007 thêm ngày 2026-12-02: test usecase cho occurrence bị bỏ trống/rỗng và test schema trong `tests/usecase/dose-log.test.ts` / `tests/interface/http/dose-log-schemas.test.ts`, cộng test integration HTTP-boundary trong `tests/interface/http/dose-log-routes.test.ts` cho chấp nhận, `manual-<uuid>` sinh ra, trừ tồn kho, và key khác nhau giữa các lần uống thủ công liên tiếp.
- **Downstream invalidated:** Lock SPEC v0.1.0, các tuyên bố REQ-002/REQ-005 trong `.sdd/reviews/trace-dose-log-delivery.md`, và mọi cách diễn đạt PLAN coi occurrence là bắt buộc nay đã lỗi thời với trường này.
- **Sync/validation:** `/sdd-sync: N/A` (frozen `alarm-occurrence-confirmation-v1` không đổi). Sau khi Human approve SPEC v0.2.0, chạy `/sdd-trace` và thêm test luồng thủ công; exact command vẫn là `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- **Review follow-up:** Không resume execution cho tới khi `/sdd-review --feature=dose-log --artifact=spec` ghi một quyết định.

## Trạng thái bàn giao hiện tại

## Bằng chứng giao hàng — T005–T008 — 2026-12-01

- **Actor:** Agent, thực thi dưới ủy quyền rõ ràng của Human từ Bin để hoàn tất artifact audit T005–T008; bản ghi này là bằng chứng delivery và không tạo hồi tố các grant `/add-execute`.
- **Approved scope và file boundary:** Các đường dẫn HTTP/composition T005; các đường dẫn query/usecase/repository T006; `tests/` của T007; `.sdd/reviews/` và bằng chứng task của T008. Không thay đổi frozen contract, database thật, Cloudinary thật, deploy hay secret.
- **Human authorization:** Ủy quyền người dùng trong yêu cầu delivery ngày 2026-12-01; Human Final Review cho hai delivery report vẫn chờ cho tới khi `/sdd-review` được thực hiện.
- **Frozen contract:** `alarm-occurrence-confirmation-v1` v1.0.0, `FROZEN`, không đổi; `/sdd-sync: N/A`.
- **Implementation result:** Route/composition được bảo vệ và ánh xạ ENG-02 của T005; lịch sử và bản tổng hợp ngày Asia/Ho_Chi_Minh của T006; test hành vi/security và regression ảnh sai định dạng của T007; report verification, trace và post-code của T008.
- **Exact verification:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS — 8 file test, 53 test.
- **Persisted reports:** `.sdd/reviews/trace-dose-log-delivery.md` và `.sdd/reviews/post-code-dose-log-delivery.md`; cả hai chứa `AI Agent Recommendation: PENDING HUMAN REVIEW` và `Human Final Review: PENDING`.
- **Coverage boundary:** Unit/use-case và HTTP test cục bộ PASS. Không có gọi MongoDB Atlas hay Cloudinary thật; trace report đánh dấu các mục bị ảnh hưởng là `PARTIAL` ở nơi thiếu bằng chứng integration.
- **Execution-grant evidence:** Không quan sát thấy grant riêng cho task `/add-execute` hay Execution Record của T005–T008; record T004 trước đó tường minh loại trừ T005–T008. Không grant nào bị bịa đặt ở đây.
- **Residual risks:** Cleanup Cloudinary best-effort không thể hoàn tác khoản trừ tồn kho đã commit; các quan ngại Decimal128/number và startup-entrypoint hiện có vẫn nằm ngoài boundary của feature này; hành vi Atlas/Cloudinary thật chưa được kiểm chứng.
- **Validation route:** `/sdd-trace` đã persist tại `.sdd/reviews/trace-dose-log-delivery.md`; `/sdd-sync: N/A`; exact command PASS; post-code report đã persist. Vẫn cần disposition của Human trước khi governance có thể coi các report là approved.
- **Task markers:** T005, T006, T007 và T008 được đánh dấu `[x]` theo chỉ dẫn Human rõ ràng ghi nhận implementation/verification đã hoàn tất. Marker này ghi trạng thái delivery; nó không chuyển Human Final Review đang chờ hay grant execution còn thiếu thành bằng chứng đã approved.

## Execution Record — E-dose-log-T004-A5

- **Coordinator:** `/add-execute --feature=dose-log --task=T004 --resume`.
- **Project ownership / Agent execution:** `solo` / `direct`, resolve từ các header canonical. Không override hay worker gọi ngoài.
- **Selection/state:** Chỉ T004, `sequential-handoff`, `COMPLETED`. T001–T004 hoàn tất; T005–T008 bị loại trừ.
- **Immutable inputs:** SPEC v0.1.0 đã lock; PLAN/TASKS v0.1.0 cùng approval scope đã sửa của Bin được persist và checkpoint T004; Architecture Profile v1.0.0 và Node v22.21.1 quan sát được; frozen `alarm-occurrence-confirmation-v1` v1.0.0 (owner Bin). Chỉ boundary T004 đã approved. Không thao tác provider/DB thật, schema, dependency hay bên ngoài nào.
- **Exact commands:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (4 file, 24 test).
- **Grant:** `G-dose-log-T004-A5`, attempt 5, `RUNNING` / `CONSUMED`, direct consumer `direct-dose-log-t004-a5-7c31`. Host claim, runtime identity và enforcement `UNVERIFIED`; chỉ là bằng chứng hợp tác.
- **Retry:** Không đếm lần thất bại implementation nào. Blocker runtime của A3 đã được giải quyết; A4 đã bị RETIRED trước khi hành động và không được tái sử dụng.
- **Integration/blocker/sync-back:** Implementation T004 nằm trong boundary đã approved và giữ kết quả confirmation/contract đã frozen. Test hành vi tự động riêng cho T004 vẫn giao cho T007. `/sdd-sync: N/A`; report trace và post-code được Bin `APPROVED`. Chưa bắt đầu công việc T005–T008 nào.

### Shadow Plan — T004 A5

- **Intent/DoD:** Triển khai orchestration create-dose-log và kết quả trừ tồn inventory nội bộ đã approved `{ status: 'applied', pillsDeducted } | { status: 'duplicate' }`, giữ confirmation API hiện có và ngữ nghĩa occurrence đã frozen.
- **Owned boundary:** `src/usecase/create-dose-log.ts`, `src/usecase/dose-log-inventory-deduction.ts`, `src/infra/dose-log-inventory-adapter.ts`, `src/shared/dose-log-composition.ts`, cộng ủy quyền/wiring inventory trong `src/usecase/deduct-medicine-dose.ts`, `src/usecase/confirm-medicine-taken.ts`, `src/shared/medicine-inventory-composition.ts`. Port/store occurrence hiện có và schema persistence inventory không bị thay đổi.
- **Profile/checkpoint:** TypeScript/Mongoose/Cloudinary/Multer/Vitest approved; T004 Human checkpoint được Bin approved; không DB/Cloudinary thật, migration, deploy, package hay thay đổi frozen contract.
- **State/change category:** business-data mutation + hành vi shared/public + orchestration external-side-effect; chỉ source cục bộ.
- **Risk:** Khoản trừ tồn kho có thể commit trước persist DoseLog; cleanup không thể rollback tồn kho. Giới hạn này được ghi; không tuyên bố atomicity phân tán.
- **Trace/sync/post-code:** `.sdd/reviews/trace-dose-log-t004.md` và `.sdd/reviews/post-code-dose-log-t004.md` ban đầu đang chờ và về sau được Bin `APPROVED`; xem Action Record bên dưới. `/sdd-sync: N/A` vì contract đã frozen không đổi.

### Action Record — T004 A5

- **Actor:** Agent, thực thi trực tiếp trong phiên hiện tại.
- **Approved scope và file boundary:** Bảy đường dẫn T004 ở trên, theo boundary task đã approved.
- **Profile binding và exact commands:** Architecture Profile v1.0.0; cả ba exact approved command PASS.
- **State-change category:** Business-data mutation + hành vi shared/public + orchestration external side effect; không thao tác bên ngoài thật nào.
- **Human checkpoint:** Checkpoint thiết kế/scope riêng T004 được Bin `APPROVED`, 2026-11-30T18:56:27+07:00.
- **Task execution grant:** `G-dose-log-T004-A5`; attempt 5; tiêu thụ trước khi hành động; direct consumer `direct-dose-log-t004-a5-7c31`; host enforcement `UNVERIFIED`.
- **Host execution-claim evidence:** `UNVERIFIED`.
- **Actions và result:** Thêm usecase trừ tồn nội bộ báo liều mà transaction thành công dùng, và ủy quyền usecase confirmation hiện có cho nó; thêm orchestration, adapter và composition dose-log. Lookup duplicate đứng trước upload; medicine thiếu được kiểm tra trước upload; giá trị trừ tồn thành công được persist; duplicate-không-log và race unique-index tuân theo disposition đã approved; cleanup là best-effort.
- **Validation route:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (4 file, 24 test). Suite test hiện có chưa gồm test hành vi riêng T004; các test đó vẫn giao cho T007.
- **Post-code review:** `.sdd/reviews/post-code-dose-log-t004.md` — Bin `APPROVED`, 2026-11-30T21:27:10+07:00.
- **Trace:** `.sdd/reviews/trace-dose-log-t004.md` — Bin `APPROVED`, 2026-11-30T21:27:10+07:00.
- **Residual blocker:** Không có cho T004. Test hành vi và concurrency đặc thù feature vẫn giao cho T007; T005 và các task về sau vẫn cần preflight và execution grant riêng.
- **Sync-back decision:** `/sdd-sync: N/A`; `alarm-occurrence-confirmation-v1` v1.0.0 không đổi.

### Execution Record — E-dose-log-T004-A4

- **Terminal disposition:** `RETIRED` trước khi có hành động source vì trạng thái dispatch hợp lệ của grant chưa được ghi. Không sửa source hay command nào dưới A4; không đếm lần retry thất bại. Không tái sử dụng.

## Execution Record — E-dose-log-T004-A3

- **Coordinator:** `/add-execute --feature=dose-log --task=T004 --resume`.
- **Project ownership / Agent execution:** `solo` / `direct`; canonical; không override gọi ngoài.
- **Selection/tasks/state:** `dose-log`, chỉ T004, `sequential-handoff`; `BLOCKED` tại runtime preflight. T001–T003 vẫn `[x]`; T004 vẫn `[ ]`.
- **Review và frozen contract:** Approval scope PLAN/TASKS đã sửa của Bin và checkpoint T004 là `APPROVED`; SPEC v0.1.0 vẫn `APPROVED & LOCKED`. `alarm-occurrence-confirmation-v1` v1.0.0 vẫn `FROZEN`, owner Bin. Scope đã sửa giải quyết blocker thiết kế A2; nó không miễn trừ gate runtime.
- **Task execution grants:** Không cấp hay tiêu thụ grant nào. A2 chỉ preflight; T004 A1 lịch sử vẫn `RETIRED` / `UNCONSUMED`.
- **Runtime identity/enforcement và host claim:** `UNVERIFIED`; không worker nào được khởi động hay quan sát thấy host-controlled claim. Attempt 3 chỉ preflight; không đếm lần thất bại implementation nào.

### Action Record — T004 runtime preflight

- **Evidence và residual blocker:** Worktree shell resolve `node --version` thành `v22.11.0`; Architecture Profile v1.0.0 approve `v22.21.1`. ESLint 10.15.0 đã khóa cũng yêu cầu tối thiểu `v22.13.0` trên dòng Node 22. Không tìm thấy executable Node nào được approved trên PATH của cả hai shell.
- **Actions/result:** Preflight chỉ đọc. Không Shadow Plan, thay đổi source hay test, cài dependency, truy cập DB/Cloudinary thật, hay khởi động task phụ thuộc nào. Exact approved command không chạy; trace và post-code review của T004 chưa bắt đầu.
- **Next action:** Kích hoạt Node.js `v22.21.1` đã approved, xác nhận `node --version`, rồi chạy lại `/add-execute --feature=dose-log --task=T004 --resume`.
- **Sync-back:** `/sdd-sync: N/A`; không thay đổi frozen contract.

### Earlier disposition — T004, 2026-11-30

- **Design, scope và Human Execution Checkpoint:** Bin `APPROVED`. Thiết kế trừ tồn nội bộ giải quyết blocker tương thích A2. Các review lịch sử chỉ còn là bằng chứng, không phải chấp nhận T004.
- **Current state:** T001–T003 `[x]`; T004 `[ ]`. Các review đã ký và header gốc được giữ.
- **Sync:** `/sdd-sync: N/A`; frozen contract cùng chữ ký/kết quả confirmation không đổi.

## Execution Record — E-dose-log-T004-A2

- **Coordinator:** `/add-execute --feature=dose-log --task=T004 --resume`
- **Project ownership:** `solo`; **Agent execution:** `direct`; canonical; không override.
- **Feature/selection/state:** Chỉ T004; `BLOCKED` tại preflight tương thích. T001–T003 hoàn tất; T004 chưa check.
- **Task grants:** Không cấp hay tiêu thụ grant nào; A1 lịch sử retired/unconsumed; không tái sử dụng.
- **Runtime identity/enforcement và host claim:** `UNVERIFIED`.
- **Immutable inputs:** SPEC v0.1.0 đã lock; PLAN/TASKS v0.1.0 được approved tại thời điểm đó; checkpoint T004 approved; Architecture Profile v1.0.0 approved; frozen contract không đổi.
- **Compatibility blocker quan sát lúc đó:** Inventory cho phép cập nhật liều; thiết kế trước đó sai lầm khi giả định liều không thể thay đổi giữa lúc đọc và lúc trừ tồn. Bị thay thế bởi scope T004 được Bin approved về sau: persist liều mà khoản trừ thành công dùng.
- **Actions/result:** Kiểm tra chỉ đọc; không Shadow Plan, thay đổi source/test/config, thao tác service thật, hay khởi động task phụ thuộc nào. Exact command chưa chạy lúc đó.
- **Sync-back:** `/sdd-sync: N/A`; không contract nào bị thay đổi.

### Cleanup và disposition integration do Human chỉ định — T004, 2026-11-30

- **Historical record:** Chỉ planning/cleanup tại thời điểm đó; T004 chưa được check. Disposition lịch sử này bị checkpoint T004 của Bin về sau thay thế.
- **Human authorization:** Người dùng tường minh yêu cầu xóa bản nháp chưa được grant và ghi lại thiết kế/checkpoint feature-local.
- **Integration disposition:** Dùng snapshot `Medicine.dose` khi `applied`; duplicate không có DoseLog là 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` sau cleanup best-effort; race unique-index đọc bản thắng và kiểm tra danh tính medicine. Frozen contract không đổi.
- **Grant status lúc đó:** Không grant nào được tạo hay tiêu thụ trong cleanup/ghi thiết kế; các lần gọi về sau cần bằng chứng mới.
- **Next route:** Chỉ resume T004 qua `/add-execute --feature=dose-log --task=T004 --resume`; chưa bắt đầu công việc T005–T008 nào.

### Earlier invalid execution evidence — T004

- **Status tại thời điểm đó:** `BLOCKED`; T004 chưa được check.
- **Historical issue:** Một bản nháp chưa hoàn chỉnh được ghi trước khi một grant tương ứng được persist. Nó không được validate hay chấp nhận, và không tuyên bố grant hồi tố nào.
- **Current status:** Bản nháp này bị implementation A5 được ủy quyền dưới một grant mới đã tiêu thụ thay thế. Giữ lịch sử này; nó không cấp quyền thực thi hay chấp nhận.

### Historical execution records — prior snapshots

Các record và grant T003/T002 trước đó được giữ bên dưới điểm này làm bằng chứng lịch sử; chúng không cho phép bất kỳ execution hiện tại nào.

- Historical T003 all-snapshot attempt A2: verification T003 đang chờ Human review tại thời điểm đó; record đó không cho phép công việc T004 nào. Approval review T003 về sau được ghi trong các report đã persist.
- Historical T002 A2 và record T001 A1 giữ nguyên và không cho phép replay.
- Các grant T001–T008 lịch sử từ các lần all-snapshot trước đã bị RETIRED hay CONSUMED như ghi trong lịch sử append-only gốc.

### Action Record — T001

- **Actor:** Agent, thực thi trực tiếp trong phiên hiện tại.
- **Approved scope và file boundary:** `src/usecase/medicine-dose-reader.ts`, `src/shared/medicine-inventory-composition.ts`.
- **Profile binding và exact commands:** TypeScript/Mongoose/Vitest approved; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- **State-change category:** shared application boundary + business-data read.
- **Human checkpoint:** Human Execution Checkpoint trong TASKS, Bin approved ngày 2026-11-27; không truy cập/thay đổi DB thật.
- **Task execution grant:** `G-dose-log-T001-A1`; attempt 1; tiêu thụ trước khi hành động; consumer `session-dose-log-direct-001`; host enforcement `UNVERIFIED`.
- **Actions/result:** Thêm usecase/port đọc liều medicine và công bố nó từ composition medicine-inventory; frozen contract và persistence schema không đổi.
- **Validation:** Cả ba exact command PASS; Vitest 4 file, 24 test.
- **Post-code review:** Bắt buộc khi delivery; đang chờ lúc đó.
- **Sync-back:** `/sdd-trace` bắt buộc; `/sdd-sync` N/A khi frozen contract không đổi.

### Action Record — T002

- **Actor:** Agent, thực thi trực tiếp trong phiên hiện tại.
- **Approved boundary:** `src/usecase/dose-log-repository.ts`, `src/infra/mongodb/dose-log-model.ts`, `src/infra/mongodb/mongoose-dose-log-repository.ts`.
- **Checkpoint:** Checkpoint schema/model riêng T002 được Bin approved; chỉ code/types/test cục bộ, không DB thật hay migration.
- **Task grant:** `G-dose-log-T002-A2`; attempt 2; đã tiêu thụ; host enforcement `UNVERIFIED`.
- **Result:** Thêm repository port DoseLog, standalone model, unique occurrence index, index truy vấn, và repository adapter. Không thao tác DB thật/migration nào.
- **Validation:** Exact command PASS; Vitest 4 file, 24 test.
- **Post-code review và trace:** `.sdd/reviews/post-code-dose-log-t002.md` và `.sdd/reviews/trace-dose-log-t002.md` được Human approved.
- **Sync-back:** `/sdd-sync: N/A`; frozen contract không đổi.

### Action Record — T003

- **Actor:** Agent, thực thi trực tiếp trong phiên hiện tại.
- **Approved boundary:** `src/usecase/dose-log-media.ts`, `src/infra/cloudinary/cloudinary-dose-log-media.ts`, `src/interface/http/dose-log-upload.ts`.
- **Checkpoint:** Feature Human Execution Checkpoint được Bin approved ngày 2026-11-27; không credential/gọi Cloudinary thật, thao tác DB, migration hay deploy.
- **Task grant:** `G-dose-log-T003-A2`; attempt 2; đã tiêu thụ; host enforcement `UNVERIFIED`.
- **Result:** Triển khai boundary Cloudinary/Multer đã approved; exact command PASS. Test hành vi đặc thù feature được hoãn cho T007.
- **Post-code review và trace:** Đã persist là `.sdd/reviews/post-code-dose-log-t003.md` và `.sdd/reviews/trace-dose-log-t003.md`; Human review đang chờ tại thời điểm lịch sử đó và về sau được Bin approved trong các report đó.
- **Sync-back:** `/sdd-sync: N/A`; frozen contract không đổi.

### Khuyến nghị của AI Agent — historical T003 state

- **Status:** Trạng thái review lịch sử; review về sau được approved trong các report T003 đã persist.
- **Scope:** Post-code review T003 và trace yêu cầu cho boundary media/upload ba file.
- **Recommendation:** Human reviewer disposition các report T003; test đặc thù feature vẫn thuộc T007.
- **Evidence:** Action Record T003, SPEC đã lock, PLAN đã approved, kết quả exact command, frozen contract không đổi.
- **Risks and assumptions:** Magic bytes không chứng minh ảnh giải mã được hoàn toàn; không có bằng chứng hành vi provider thật nào.
- **Required human decision:** Follow-up lịch sử đã hoàn tất; xem các report T003 đã persist cho disposition đã ghi.

### Bản ghi thực thi toàn ảnh chụp trước đây

- Historical E-dose-log-all-A1 ghi T001 hoàn tất và dừng ở T002 chờ checkpoint; mọi grant chưa tiêu thụ bị RETIRED.
- Historical E-dose-log-all-A2 ghi validation T003; scope gốc của nó được giữ và không cho phép T004.
