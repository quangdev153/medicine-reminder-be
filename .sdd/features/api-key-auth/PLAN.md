# Kế hoạch — api-key-auth

- Phiên bản: 0.1.0
- Trạng thái: APPROVED
- Feature: `api-key-auth`
- Specification: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Phụ thuộc: `medicine-inventory` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`
- Độ sâu phương pháp: FORMAL
- Mức rủi ro: high
- Người ra quyết định: Human project owner — Bin
- Lộ trình review rủi ro cao: Human review auth boundary, fail-fast configuration, error contract và runtime configuration trước execution; post-code security review được persist trước khi bàn giao.

## 1. Hướng tiếp cận kiến trúc

Dùng composition root Express hiện có và ranh giới Clean Architecture. API-key authentication là mối quan tâm của HTTP/interface, được triển khai dưới dạng Express middleware trong `src/interface/http/` và được compose trong `src/shared/app.ts` trước các route `/api`. Không đặt việc parse credential ở tầng transport vào code domain hoặc usecase và không thêm authentication package hay persistence.

`createApp()` đọc `process.env.API_KEY`, validate rằng biến tồn tại và không rỗng, và fail trước khi trả về app phục vụ request nếu không hợp lệ. Middleware xác thực so sánh giá trị header UTF-8 chính xác với giá trị đã cấu hình. Với buffer cùng độ dài, dùng `crypto.timingSafeEqual` của Node.js; từ chối giá trị vắng mặt, rỗng, không hợp lệ hoặc khác độ dài mà không gọi nó trên buffer không tương thích.

Với unauthorized response, tạo đúng các field JSON ENG-02. Chi tiết implementation đề xuất là UUID do application sinh cho `request_id` (`crypto.randomUUID` của Node.js) và timestamp ISO-8601 UTC. Không tin hoặc phản chiếu request ID do caller cung cấp trừ khi có cơ chế request-context được approve sau này. Đây là các khuyến nghị của plan và cần Human review trước execution.

Tạo `.env.example` chỉ với tên biến và placeholder rỗng; không bao giờ đưa key thật vào. Giữ `.env` không được track. Không thêm server listener, deployment configuration hoặc quy trình cấp phát secret nào.

## 2. Tham chiếu hồ sơ kiến trúc và bằng chứng đã phê duyệt

- Runtime: Node.js v22.21.1 — `APPROVED`.
- Ngôn ngữ: TypeScript — `APPROVED`.
- HTTP: Express 5 — `APPROVED`, có trong `package.json` và lockfile.
- Test: Vitest — `APPROVED`, có trong dev dependencies.
- Lint: ESLint — `APPROVED`.
- Lệnh typecheck chính xác: `npx tsc --noEmit` — `APPROVED`.
- Lệnh lint chính xác: `npx eslint .` — `APPROVED`.
- Lệnh test chính xác: `npx vitest run --passWithNoTests` — `APPROVED`.
- Build: `N/A`; feature này không thêm build/deployment target.
- Không cần dependency, database binding, schema, migration hoặc external service mới.

Bằng chứng repository: `src/shared/app.ts` tạo Express app và mount `/api`; `src/shared/medicine-inventory-composition.ts` cung cấp inventory router; `src/interface/http/error-mapper.ts` hiện map business error thành response 400/500 an toàn nhưng không hỗ trợ request ID. Không có request-ID middleware/context nào trong `src/`. Express và runtime đã approve là đủ cho behavior auth/error đề xuất.

## 3. Ánh xạ REQ sang Component

| Requirement | Component | Layer/path | Trách nhiệm và bằng chứng |
| :--- | :--- | :--- | :--- |
| REQ-001, NFR-001 | Validate runtime config trong app factory | shared / `src/shared/app.ts` | Đọc `API_KEY`; fail trước khi trả về app khi thiếu/rỗng; không fallback |
| REQ-002, NFR-005 | Auth middleware và safe startup error | interface / `src/interface/http/api-key-auth-middleware.ts` | Không bao giờ log/trả về bất kỳ credential nào; startup failure generic |
| REQ-003, NFR-002 | API-key middleware mount trước router | interface + shared / `src/shared/app.ts` | Bảo vệ mọi path `/api`, kể cả path không tồn tại; chạy trước controllers/usecases |
| REQ-004, NFR-003 | Bộ so sánh constant-time trong middleware | interface / `src/interface/http/api-key-auth-middleware.ts` | Byte chính xác; kiểm tra độ dài rồi chỉ gọi `crypto.timingSafeEqual` với độ dài bằng nhau |
| REQ-005, NFR-004 | Helper unauthorized response hoặc nhánh response trong middleware | interface / `src/interface/http/api-key-auth-middleware.ts` | HTTP 401 và JSON ENG-02 đúng bốn field; message generic cùng các giá trị correlation/timestamp |
| REQ-006, NFR-006 | Thứ tự mount Express và regression test | shared/interface / `src/shared/app.ts`, `tests/` | Giữ nguyên behavior ngoài `/api` và behavior inventory đã xác thực |
| AC-13 | Template thiết lập runtime | repository root / `.env.example` | Tài liệu hóa tên biến mà không có secret thật; `.env` vẫn bị ignore/không commit |

Không cần component `domain/`, `usecase/` hoặc `infra/`. `errorMapper` hiện có vẫn chịu trách nhiệm behavior không liên quan xác thực; không mở rộng error contract không liên quan trong feature này.

## 4. Component và quyền sở hữu file

- `src/interface/http/api-key-auth-middleware.ts` — parse một giá trị `x-api-key` dùng được, so sánh byte chính xác an toàn, từ chối bằng HTTP 401 JSON ENG-02. Giữ helper cục bộ trừ khi xuất hiện consumer thật thứ hai.
- `src/shared/app.ts` — validate runtime configuration lúc tạo app và mount authentication trước router `/api` để các path không tồn tại dưới `/api` cũng bị gate.
- `.env.example` — chỉ thêm placeholder `API_KEY=`, không có secret; không tạo hoặc sửa `.env`.
- `tests/shared/app.test.ts` — kiểm tra configuration fail-fast cùng app composition/route boundary.
- `tests/interface/http/api-key-auth-middleware.test.ts` — bao phủ key thiếu/rỗng/sai/không hợp lệ, khớp chính xác, độ dài byte khác nhau, response contract, không rò rỉ và behavior so sánh timing-safe với giá trị cùng độ dài trong giới hạn khả thi, không dùng timing assertion dễ vỡ.

Tên file test theo convention hiện có của repository được phát hiện trong lúc phân rã task; các path trên là ranh giới sở hữu đề xuất, không phải quyền thực thi. Nếu test hiện có dùng layout đặt tên khác, giữ nguyên quyền sở hữu và behavior dưới convention đó.

## 5. Luồng dữ liệu

### Cấu hình lúc khởi động — REQ-001, REQ-002

1. Runtime cung cấp `API_KEY` qua environment configuration.
2. `createApp()` đọc và validate nó trước khi dựng/trả về app phục vụ request.
3. Nếu thiếu hoặc rỗng, initialization ném generic configuration error không chứa key material; không app nào được trả về.
4. Nếu hợp lệ, giá trị chỉ được giữ trong closure của middleware để kiểm tra request; nó không bị log hoặc trả về.

Phân loại thay đổi trạng thái: permission/security + runtime configuration. Cần Human checkpoint trước implementation. Không persistent state nào bị thay đổi.

### Request API — REQ-003, REQ-004, REQ-006

1. Express nhận request.
2. Request dưới `/api` đi vào auth middleware trước khi khớp inventory router.
3. Middleware đọc header `x-api-key` đã normalize duy nhất như Express cung cấp. Giá trị thiếu/rỗng/không dùng được fail unauthorized.
4. Chuyển giá trị thành buffer mà không trim hoặc normalize chữ hoa/thường. Từ chối độ dài byte khác nhau; ngược lại gọi `crypto.timingSafeEqual`.
5. Khi khớp, tiếp tục tới các route inventory hiện có. Khi không khớp, dừng với JSON 401 an toàn.
6. Request không thuộc `/api` không đi qua auth middleware này.

Phân loại thay đổi trạng thái: permission/security + shared/public API contract. Cần Human checkpoint trước execution. Không có thay đổi business data nào xảy ra trong middleware.

### Phản hồi không được phép — REQ-005

1. Middleware xử lý auth failure mà không chuyển tiếp credential hoặc chi tiết so sánh.
2. Sinh request identifier cho lần từ chối này và ghi nhận timestamp UTC tại thời điểm tạo response.
3. Trả HTTP 401 JSON chứa đúng `error_code`, `message`, `request_id` và `timestamp`.
4. Không gọi controller/usecase và không để lộ stack trace, key hoặc giá trị header.

Phân loại thay đổi trạng thái: shared/public API contract + security. Cần Human checkpoint trước implementation; post-code security review bắt buộc.

### Tài liệu thiết lập runtime — AC-13

1. Thêm `.env.example` với `API_KEY=` và một chỉ dẫn an toàn ngắn rằng operator cung cấp giá trị ngoài kênh này.
2. Xác nhận `.env` vẫn bị ignore và không được stage/commit.

Phân loại thay đổi trạng thái: tài liệu runtime configuration. Human checkpoint đã được bao phủ bởi feature scope đã approve; không dùng secret thật.

## 6. Tác động lên shared contract

Không có frozen shared contract hiện có nào bị thay đổi. Response xác thực API là một public HTTP error contract mới đã được quy định bởi REQ-005 và Constitution ENG-02.

- Producer: API authentication middleware.
- Consumer: API client gọi `/api` và tooling vận hành/kiểm thử.
- Chủ sở hữu: Human project owner — Bin.
- Tương thích: caller đã xác thực phải thêm `x-api-key`; caller chưa xác thực cố ý nhận 401. Success/error semantics hiện có của caller đã xác thực vẫn không thay đổi.
- Sync-back: Không cần bản ghi `.sdd/shared_context.md` trừ khi Human chỉ định error contract này là cross-feature shared contract. Ghi nhận quyết định đó trong delivery trace/sync review; không sửa alarm contract không liên quan.

## 7. Ma trận thay đổi trạng thái và checkpoint

| Luồng/component | Loại trạng thái | Human checkpoint trước execution | Post-code review |
| :--- | :--- | :--- | :--- |
| Validate config lúc khởi động | permission/security + runtime configuration | Bắt buộc | Bắt buộc |
| Middleware xác thực `/api` và thứ tự mount | permission/security + shared/public contract | Bắt buộc | Bắt buộc; tập trung bảo mật |
| Behavior request ID/timestamp của JSON 401 | shared/public contract + security | Bắt buộc | Bắt buộc |
| Placeholder biến trong `.env.example` | runtime configuration | Nằm trong checkpoint feature đã approve; không có giá trị secret | Review cùng delivery |
| Chỉ unit/integration test | none; không mutation production | Checkpoint chỉ cho test; không có live DB/external call | Nằm trong delivery review |

Không có database schema hoặc business-data mutation nào được dự kiến. Mọi thay đổi scope bổ sung persistence, package dependency, deployment integration hoặc miễn trừ healthcheck đều cần review/checkpoint mới.

## 8. Bản đồ nhất quán

| Requirement | Component trong Plan | Task dự kiến | Lệnh verification chính xác | Bằng chứng trace/test | Kích hoạt sync/post-code |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001, NFR-001 | Validate config trong app factory | Fail fast khi config thiếu/rỗng | `npx vitest run --passWithNoTests`; `npx tsc --noEmit` | Test khởi tạo app factory cho giá trị thiếu, rỗng và đã cấu hình | Trace REQ; post-code review bắt buộc |
| REQ-002, NFR-005 | Config + middleware | Ngăn lộ secret | `npx vitest run --passWithNoTests`; `npx eslint .` | Assert error an toàn; kiểm tra đường đi log/response xem có lan truyền secret không | Security review; không sync trừ khi contract thay đổi |
| REQ-003, NFR-002 | Mount middleware trong app factory | Bảo vệ path `/api` hiện có và không tồn tại | `npx vitest run --passWithNoTests` | Test ở mức route chứng minh request unauthorized dừng trước handler; route inventory yêu cầu key hợp lệ | Trace toàn bộ route; post-code review bắt buộc |
| REQ-004, NFR-003 | Bộ so sánh byte chính xác | So sánh constant-time với độ dài bằng nhau; từ chối độ dài khác nhau | `npx vitest run --passWithNoTests`; `npx tsc --noEmit` | Test comparator cho độ dài byte bằng/khác nhau và semantics chính xác | Security review; không sync trừ khi shared shape thay đổi |
| REQ-005, NFR-004 | Nhánh response 401 | Response ENG-02 an toàn bốn field | `npx vitest run --passWithNoTests` | Assert status, tập field chính xác, request ID, timestamp, không secret/stack | Trace response contract; ghi nhận quyết định `/sdd-sync`; post-code review bắt buộc |
| REQ-006, NFR-006 | Ranh giới middleware và composition | Giữ nguyên behavior ngoài API và inventory đã xác thực | `npx vitest run --passWithNoTests` | Regression test cho route ngoài prefix và request inventory đại diện dùng key hợp lệ | Trace tương thích; post-code review bắt buộc |
| AC-13 | `.env.example` | Chỉ tài liệu hóa biến để trống | `npx eslint .` cùng review thủ công về an toàn secret | Xác nhận placeholder không có giá trị và `.env` bị ignore | Nằm trong security review; không shared sync |

Mọi lệnh trên là exact command của Architecture Profile; không đưa vào test filter, build, secret scan hoặc runtime command mới. Hành vi `--passWithNoTests` của lệnh test nghĩa là delivery cũng phải kiểm tra rằng Vitest thực sự phát hiện các test mới; exit code 0 một mình là không đủ.

## 9. Phụ thuộc và thứ tự triển khai

1. Human approve Plan này và tách biệt cấp task execution grant/checkpoint thông qua route `/add-execute` của repository; approve Plan một mình không cấp quyền execution.
2. Thêm validate cấu hình lúc khởi động tại ranh giới app factory hiện có.
3. Triển khai API-key middleware và contract 401 an toàn, với request ID do application sinh và timestamp UTC theo khuyến nghị của Plan này.
4. Mount middleware trước router `/api` và xác nhận các path API không tồn tại cũng bị gate.
5. Thêm `.env.example` với placeholder biến để trống; xác nhận `.env` vẫn bị ignore và không có secret nào được đưa vào.
6. Thêm test tập trung cho validate config, behavior so sánh/error của middleware, route coverage và tương thích.
7. Chạy các lệnh typecheck, lint và test đã approve chính xác; xác nhận test được phát hiện và kết quả.
8. Hoàn tất requirement trace, quyết định sync-back và post-code security review được persist trước khi đánh dấu delivery hoàn tất.

Phụ thuộc: chỉ runtime Express/Node đã approve hiện có, TypeScript và Vitest. Không thêm external service, database hoặc package nào.

## 10. Rủi ro và biện pháp giảm thiểu

- **Bypass do thứ tự mount auth:** Một route về sau có thể được mount ngoài guard. Giảm thiểu: tập trung guard tại prefix `/api` trước route mount và test các path `/api` hiện có và không tồn tại.
- **So sánh timing-safe ném lỗi hoặc lệch byte/string:** Độ dài byte khác nhau có thể gây ném lỗi; việc normalize ngầm có thể làm thay đổi semantics. Giảm thiểu: encode cả hai chuỗi chính xác thành buffer UTF-8, kiểm tra độ dài byte bằng nhau rồi mới gọi `timingSafeEqual`; ngược lại trả 401 không phân biệt được.
- **Config fail-open hoặc app được dựng trước khi validate:** Secret thiếu/rỗng có thể expose router. Giảm thiểu: validate đồng bộ trước khi trả về app; test rằng `createApp()` ném lỗi và không có app phục vụ request nào khả dụng.
- **Secret rò rỉ qua error/logging:** Lỗi parser hoặc lỗi khởi động có thể vô tình chứa giá trị thô. Giảm thiểu: dùng thông điệp lỗi generic và không log header/giá trị config; thêm test kiểm tra response/log khi khả thi.
- **Giả mạo hoặc thiếu request-ID:** Phản chiếu ID tùy ý từ caller có thể cho phép correlation giả và việc thiếu field có thể vi phạm ENG-02. Giảm thiểu: sinh UUID phía server cho mỗi unauthorized response; không dựa vào request ID gửi đến trong feature này.
- **Template env runtime bị nhầm là secret thật:** Một mẫu được commit có thể bị sao chép nguyên văn hoặc bị điền nhầm. Giảm thiểu: giữ `.env.example` trống (`API_KEY=`), tài liệu hóa việc cấp phát ngoài kênh và đảm bảo `.env` bị ignore.

## 11. Câu hỏi cho người đánh giá

### Q1: Request identifier và timestamp do server sinh
- **Điều chưa rõ:** Spec yêu cầu `request_id` và `timestamp` nhưng không định nghĩa representation hoặc liệu request ID có thể do client cung cấp hay không. Hiện không có request-ID context/middleware nào trong `src/`.
- **Quyết định của Human:** Approved — Bin xác nhận UUID do server sinh cho mỗi unauthorized response, bỏ qua mọi request ID do client cung cấp và dùng timestamp UTC ISO-8601 vào 2026-11-26.
- **Giả định hiện tại:** Sinh UUID mới phía server bằng runtime Node.js đã approve cho mỗi unauthorized response; sinh timestamp UTC ISO-8601 tại thời điểm response; không tin hoặc phản chiếu identifier do client cung cấp.
- **Ảnh hưởng nếu giả định sai:** Thay đổi public contract 401, behavior correlation, test và có thể cả tích hợp logging trong tương lai.
- **Câu hỏi cụ thể:** Đã được giải quyết bằng approve của Human; dùng UUID do server sinh và timestamp UTC ISO-8601, không chấp nhận request ID do client cung cấp.

## 12. Định nghĩa hoàn thành

- [ ] Plan giữ độ sâu FORMAL/mức rủi ro cao và scope Spec đã lock.
- [ ] Mọi REQ/NFR ánh xạ tới component, luồng, task và bằng chứng cụ thể.
- [ ] Middleware đứng trước router `/api` và cũng gate các path `/api` không tồn tại.
- [ ] Startup fail trước khi phục vụ khi `API_KEY` thiếu hoặc rỗng.
- [ ] So sánh exact constant-time xử lý an toàn độ dài byte khác nhau.
- [ ] Response 401 có đúng các field ENG-02 với giá trị an toàn.
- [ ] `.env.example` chỉ tài liệu hóa biến `API_KEY` để trống; không có secret thật được thêm.
- [ ] Các loại trạng thái/checkpoint quan trọng, tương thích, trace/sync và post-code review được nêu rõ.
- [ ] Exact verification command khớp Architecture Profile đã approve; không phát minh command/dependency mới.
- [ ] Ghi nhận ít nhất ba rủi ro kỹ thuật và biện pháp giảm thiểu.
- [x] Câu hỏi của Human về implementation request-ID/timestamp được nêu ra và xử lý với approve của Human.
- [ ] Human Final Review vẫn `PENDING`; Plan này không cấp quyền execution.

## Bản ghi tác động thay đổi

- **Intent, requirement, architecture hoặc task assumption đã thay đổi:** Plan phân rã Spec đã lock thành interface middleware, app composition, tài liệu runtime và test; không requirement nào của Spec hay frozen inventory contract bị thay đổi.
- **Ranh giới Feature Lock bị ảnh hưởng:** Không; thiết kế implementation vẫn nằm trong `.sdd/features/api-key-auth/SPEC.md` v0.1.0.
- **Phân loại thay đổi trạng thái quan trọng:** permission/security + runtime configuration + shared/public contract.
- **Artifact downstream bị vô hiệu:** Không; Tasks chưa tồn tại.
- **Hành động trace, test và sync bắt buộc:** Tasks phải bao phủ REQ-001–REQ-006/NFR-001–NFR-006 và AC-13. Delivery yêu cầu test, exact command đã approve, trace, quyết định `/sdd-sync` được ghi nhận và post-code security review. Không áp dụng DB backup/migration vì không dự kiến thay đổi DB.
- **Follow-up review:** Human review khuyến nghị request-ID/timestamp, kiến trúc, rủi ro, ranh giới file và checkpoint. Sau khi Plan được persist `APPROVED`, `/sdd-tasks --feature=api-key-auth` mới đủ điều kiện.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/api-key-auth/PLAN.md` v0.1.0 — kiến trúc implementation cho API key authentication đã lock.
- **Khuyến nghị:** Approve kiểm tra fail-fast trong app factory, Express middleware trước `/api`, so sánh byte UTF-8 chính xác với length guard và `crypto.timingSafeEqual`, request ID do server sinh/timestamp UTC, `.env.example` để trống và các ranh giới test/file đã liệt kê. Xác nhận Q1 trước khi phân rã task/execution.
- **Bằng chứng:** Spec v0.1.0 `APPROVED & LOCKED`; Context `APPROVED`; các binding Express/Node/TypeScript/Vitest đã approve và exact command trong Architecture Profile; các file hiện tại `src/shared/app.ts`, `src/shared/medicine-inventory-composition.ts`, `src/interface/http/error-mapper.ts` và các file API route hiện có; tìm kiếm không thấy cơ chế request-ID nào trong `src/`.
- **Rủi ro và giả định:** UUID và ISO-8601 UTC là representation implementation được khuyến nghị từ runtime Node.js đã approve, nhưng Q1 vẫn mở cho Human xác nhận. Giá trị `API_KEY` không nằm trong artifact này. Lệnh test có thể exit thành công khi không có test, nên việc phát hiện test phải được xác minh tường minh.
- **Phương án đã cân nhắc:** Không tin request ID từ client; không dùng package request-ID bên thứ ba; không đặt auth trong từng controller; không thêm dependency hay persistence; không có ngoại lệ healthcheck; không có behavior fail-open.
- **Quyết định con người bắt buộc:** Approve/revise/reject Plan này và trả lời Q1. Persist bằng `/sdd-review --feature=api-key-auth --artifact=plan --status=<APPROVED|REVISE|REJECTED> --decision="..." --reviewer="..." --follow-up="..."`. Approve Plan chỉ cho phép phân rã task; execution vẫn cần task/grant/checkpoint đã approve riêng.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt PLAN.md v0.1.0 cho api-key-auth. Chốt Q1: request_id dùng UUID do server tự sinh (bỏ qua request ID từ client) và timestamp dùng định dạng UTC ISO-8601.
- **Người review:** Bin
- **Thời điểm review:** 2026-11-26T18:32:10+07:00
- **Follow-up:** /sdd-tasks --feature=api-key-auth
