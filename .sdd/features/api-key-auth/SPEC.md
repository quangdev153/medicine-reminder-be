# Đặc tả — api-key-auth

- Phiên bản: 0.1.0
- Trạng thái: APPROVED & LOCKED
- Feature: `api-key-auth`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Phụ thuộc: `medicine-inventory` — `READY`
- Architecture Profile: `.sdd/architecture-profile.md` (Phiên bản 1.0.0, Trạng thái `APPROVED`)
- Binding bắt buộc: TypeScript, Node.js, Express, Vitest — `APPROVED`; không yêu cầu hoặc đề xuất package mới
- Độ sâu phương pháp: FORMAL
- Mức rủi ro: high
- Người ra quyết định: Human project owner — Bin
- Lộ trình review rủi ro cao: Human project owner review fail-closed configuration, route coverage, key comparison, unauthorized error contract và secret handling trước Plan/execution; post-code security review trước khi bàn giao.

## 1. Bối cảnh và mục tiêu

Bảo vệ mọi HTTP endpoint `medicine-inventory` hiện đang được mount dưới `/api` bằng một static API key duy nhất. Điều này đóng lại access boundary no-login hiện có trước khi public exposure lên Internet. Caller xác thực đúng vẫn giữ nguyên behavior inventory hiện tại; caller không được phép bị từ chối trước khi bất kỳ inventory controller hay usecase nào chạy.

Context đã được approve. Các kết quả Clarification-First được ghi nhận: so sánh header là exact (không trim hoặc normalize); response 401 tuân thủ Constitution ENG-02 với `error_code`, `message`, `request_id` và `timestamp`; mỗi response như vậy bắt buộc có request identifier và việc sinh/định dạng nó là vấn đề thiết kế ở cấp Plan. `API_KEY` thiếu hoặc rỗng là startup-fatal configuration error theo quyết định của Human.

## 2. Tác nhân và vai trò

- **API client:** Gửi static secret đã cấu hình trong request header `x-api-key`; chỉ được truy cập các route `/api` hiện có khi đã xác thực.
- **Application operator:** Cung cấp `API_KEY` không rỗng thông qua runtime environment configuration. Operator không được đưa secret thật vào source control.
- **Application:** Validate cấu hình bắt buộc lúc khởi động, xác thực request trước khi xử lý API route và trả unauthorized error an toàn.
- **Inventory controllers/usecases:** Tiếp tục xử lý request đã xác thực theo Spec `medicine-inventory` đã lock; chúng không triển khai API-key policy.

Feature này xác thực việc sở hữu một key dùng chung. Nó không thiết lập danh tính cá nhân và không cung cấp per-user authorization.

## 3. Yêu cầu chức năng

### Cấu hình và khởi động

**REQ-001 — Bắt buộc cấu hình API key**
- Hệ thống PHẢI đọc API key đã cấu hình từ environment variable runtime `API_KEY`.
- KHI application được khởi tạo, hệ thống PHẢI reject cấu hình `API_KEY` thiếu hoặc rỗng và PHẢI KHÔNG bắt đầu phục vụ request.
- Hệ thống PHẢI KHÔNG chứa giá trị API-key mặc định, fallback hoặc hardcode.
- NẾU `API_KEY` thiếu hoặc rỗng, THÌ startup PHẢI fail mà không làm lộ giá trị key kỳ vọng trong thông điệp lỗi.

**REQ-002 — Giữ bí mật key đã cấu hình**
- Hệ thống PHẢI KHÔNG đưa API key đã cấu hình vào configuration được quản lý trong source control, log, HTTP response hoặc diagnostic output.
- NẾU request hoặc runtime error được báo cáo, THÌ hệ thống PHẢI KHÔNG đưa key đã cấu hình hoặc giá trị `x-api-key` vào response hay log.

### Xác thực API

**REQ-003 — Xác thực mọi route API inventory**
- KHI một request nhắm tới bất kỳ route nào được mount dưới `/api`, hệ thống PHẢI xác thực request trước khi gọi route handler, controller hoặc usecase.
- KHI `x-api-key` khớp chính xác với `API_KEY` đã cấu hình, hệ thống PHẢI tiếp tục xử lý request theo behavior route hiện có.
- NẾU `x-api-key` không có, rỗng hoặc không khớp chính xác với key đã cấu hình, THÌ hệ thống PHẢI dừng xử lý request và trả HTTP `401 Unauthorized`.
- NẾU một request nhắm tới path không tồn tại dưới `/api`, THÌ request PHẢI vẫn đi qua authentication boundary trước khi bất kỳ response `/api` nào được tạo.

**REQ-004 — So sánh key an toàn**
- KHI cả hai giá trị key (đã cấu hình và được gửi lên) đều có mặt, hệ thống PHẢI so sánh chúng bằng `crypto.timingSafeEqual` của Node.js.
- Hệ thống PHẢI dùng so sánh giá trị exact và PHẢI KHÔNG trim, case-fold hoặc normalize theo cách khác đối với bất kỳ giá trị nào.
- NẾU giá trị được gửi lên và giá trị đã cấu hình có độ dài byte khác nhau hoặc không thể so sánh an toàn, THÌ hệ thống PHẢI từ chối request như unauthorized mà không gọi `timingSafeEqual` trên buffer có độ dài không tương thích và không làm lộ chi tiết so sánh.

### Phản hồi không được phép

**REQ-005 — Trả contract unauthorized an toàn**
- NẾU xác thực API thất bại, THÌ hệ thống PHẢI trả status `401` và một JSON object chứa đúng các field an toàn bắt buộc `error_code`, `message`, `request_id` và `timestamp`.
- `error_code` PHẢI nhận diện lỗi xác thực và `message` PHẢI generic; cả hai field PHẢI KHÔNG tiết lộ liệu có configured key tồn tại hay tiết lộ bất kỳ key material nào.
- `request_id` PHẢI nhận diện request thất bại cụ thể và PHẢI có mặt trong mọi response 401.
- `timestamp` PHẢI biểu diễn thời điểm response/request theo representation do implementation plan đã được approve quy định.
- Response 401 PHẢI KHÔNG chứa stack trace, key đã cấu hình hoặc được gửi lên, provider detail hoặc chi tiết so sánh.

### Ranh giới route và tương thích

**REQ-006 — Giữ nguyên ranh giới route và behavior đã xác thực**
- TRONG KHI xử lý request ngoài `/api`, hệ thống PHẢI KHÔNG áp dụng yêu cầu API-key này trừ khi một feature được approve sau này thay đổi rõ ràng ranh giới đó.
- KHI một request đã xác thực tới được route inventory hiện có, hệ thống PHẢI giữ nguyên request validation, business behavior và success/error semantics hiện tại của route đó.
- Hệ thống PHẢI KHÔNG miễn trừ một health route trong feature này; hiện không có health route nào tồn tại.

## 4. Yêu cầu phi chức năng

- **NFR-001 — Fail-closed startup:** Với `API_KEY` thiếu hoặc rỗng, application initialization PHẢI fail ở mọi lần khởi động; không có application instance phục vụ request nào PHẢI được trả về. Đây là bất biến bảo mật dạng functional và không có ngưỡng thời gian.
- **NFR-002 — Route coverage:** 100% route `/api` hiện được mount, bao gồm các path `/api` không tồn tại, PHẢI nằm sau authentication boundary.
- **NFR-003 — An toàn so sánh:** Với header và giá trị cấu hình có mặt và cùng độ dài byte, so sánh xác thực PHẢI dùng `crypto.timingSafeEqual`; độ dài khác nhau PHẢI bị từ chối mà không làm lộ độ dài hoặc giá trị qua response/log.
- **NFR-004 — Error contract:** Mọi lần từ chối xác thực PHẢI dùng HTTP 401 và đúng các field ENG-02 `error_code`, `message`, `request_id` và `timestamp`; không được có key hoặc stack trace.
- **NFR-005 — Secret handling:** Không giá trị secret nào PHẢI bị commit, log hoặc trả về cho caller. Runtime configuration documentation có thể nêu tên `API_KEY` nhưng PHẢI KHÔNG cung cấp giá trị thật.
- **NFR-006 — Tương thích:** Với request dùng key hợp lệ, behavior route inventory hiện có PHẢI không thay đổi. Không có authentication package, database schema hoặc persistence state mới được đưa vào.

## 5. Mô hình dữ liệu

Không đưa vào persistent data model hoặc database mutation nào.

### Cấu hình runtime

- `API_KEY`: runtime secret bắt buộc, không rỗng; giá trị của nó không thuộc Spec này hoặc bất kỳ file nào được commit.

### Contract request/response

- Input xác thực: một giá trị header `x-api-key`; so sánh exact, không normalize.
- Kết quả xác thực: authenticated hoặc unauthorized. Không tạo danh tính caller, role, scope hay user record nào.
- Field của unauthorized response: `error_code`, `message`, `request_id` và `timestamp`; error code/message literal chính xác và cách serialize timestamp là chi tiết implementation contract sẽ được chốt trong Plan trong khi vẫn giữ mọi requirement ở đây.

## 6. Xử lý lỗi

| Điều kiện | Behavior bắt buộc |
| :--- | :--- |
| `API_KEY` thiếu hoặc rỗng lúc application initialization | Fail startup; không phục vụ request; diagnostic không được tiết lộ bất kỳ giá trị secret nào |
| `x-api-key` thiếu hoặc rỗng trên `/api` | `401 Unauthorized` với các field JSON ENG-02 an toàn |
| `x-api-key` khác key đã cấu hình | `401 Unauthorized` với cùng safe response contract như trường hợp thiếu key |
| Độ dài byte của header và giá trị cấu hình khác nhau | Từ chối như unauthorized mà không so sánh timing-safe không an toàn; không lộ chi tiết |
| Header không thể biểu diễn thành một giá trị dùng được | Từ chối như unauthorized; không lộ chi tiết parsing/so sánh |
| Key hợp lệ trên một route API hiện có | Tiếp tục behavior route hiện có, không thay đổi |
| Bất kỳ lỗi bất ngờ nào không liên quan xác thực | Giữ nguyên xử lý lỗi an toàn hiện có của application; không bao giờ để lộ stack trace hoặc secret |

Mọi response 401 PHẢI là JSON và PHẢI tuân thủ Constitution ENG-02. Việc sinh `request_id` và serialize timestamp chính xác phải được quy định trong Plan đã approve; Plan có thể chọn chi tiết implementation nhưng không được bỏ sót field nào trong hai field này.

## 7. Tiêu chí chấp nhận

1. Khởi động/khởi tạo application với `API_KEY` đã cấu hình không rỗng thành công.
2. Khởi động/khởi tạo khi thiếu `API_KEY` thất bại và không trả về app phục vụ request; lỗi không tiết lộ key.
3. Khởi động/khởi tạo với `API_KEY` rỗng thất bại với cùng behavior an toàn.
4. Mỗi route `/api` hiện được mount từ chối request không có `x-api-key` bằng HTTP 401 và các field JSON bắt buộc.
5. Mỗi route `/api` hiện được mount từ chối key sai bằng cùng dạng 401 an toàn như trường hợp thiếu key.
6. Request dùng key đúng tới được route hiện có và giữ nguyên behavior trước đó.
7. Key chỉ khác bởi khoảng trắng đầu/cuối bị từ chối; giá trị không được trim hoặc normalize.
8. Giá trị được gửi lên có độ dài byte khác bị từ chối an toàn và không kích hoạt lời gọi `timingSafeEqual` với buffer độ dài không tương thích.
9. Các giá trị có mặt và cùng độ dài được so sánh bằng `crypto.timingSafeEqual`.
10. Path không tồn tại dưới `/api` không được phép bỏ qua xác thực và nhận response route chưa xác thực.
11. Response 401 chứa đúng `error_code`, `message`, `request_id` và `timestamp`; các field không rỗng/hợp lệ theo representation do Plan quy định và không chứa secret hoặc stack trace.
12. Route ngoài `/api` không bị áp dụng API-key authentication mới.
13. Tài liệu thiết lập runtime bao gồm tên biến `API_KEY` trong `.env.example` mà không có giá trị thật; `.env` vẫn không được commit.
14. Không có database schema, inventory business rule, alarm-occurrence contract hoặc dependency nào bị thay đổi.

## 8. Ngoài phạm vi

- User accounts, password, session, JWT/OAuth, nhiều API key, danh tính caller, role, scope và per-user authorization.
- Dịch vụ cấp phát, rotation, hết hạn, thu hồi hoặc lưu trữ key.
- Rate limiting, chống lạm dụng, audit history và policy monitoring/alerting.
- Route healthcheck hoặc miễn trừ; application hiện tại không có route như vậy.
- Behavior nghiệp vụ inventory, persistence schema, tích hợp alarm hoặc data migration.
- Thay đổi error contract cho lỗi không liên quan xác thực, trừ khi một scope được approve sau này yêu cầu rõ ràng.
- Nền tảng triển khai, quy trình cấp phát secret hoặc giá trị secret được commit.

## Đợt đánh giá chất lượng đối kháng

### Phân tích trước rủi ro

- **Phát hiện — Cấu hình API key vắng mặt âm thầm:** Một deployment khởi động mà không có key và nếu không có enforcement sẽ expose toàn bộ route. **Tác động:** truy cập đọc/ghi không xác thực vào inventory thuốc dùng chung. **Cách xử lý:** `clarified rule` — REQ-001/NFR-001 yêu cầu fail-fast với cấu hình thiếu hoặc rỗng, theo đúng Human đã approve.
- **Phát hiện — Một route được mount ngoài guard hoặc path không tồn tại bỏ qua guard:** **Tác động:** bypass access-control một phần hoặc dò route mà không cần xác thực. **Cách xử lý:** `clarified rule` — REQ-003/NFR-002 yêu cầu guard trước mount `/api` và xác thực trước mọi response `/api`.
- **Phát hiện — timing-safe API ném lỗi với buffer khác độ dài:** **Tác động:** request gây server error hoặc behavior so sánh làm lộ thông tin. **Cách xử lý:** `clarified rule` — REQ-004 yêu cầu byte-length guard và generic unauthorized response; so sánh exact với giá trị cùng độ dài dùng `crypto.timingSafeEqual`.
- **Phát hiện — Secret xuất hiện trong unauthorized response hoặc diagnostic:** **Tác động:** credential dùng chung duy nhất bị xâm phạm. **Cách xử lý:** `clarified rule` — REQ-002/REQ-005 cấm log hoặc trả về key đã cấu hình/được gửi lên và stack trace.
- **Phát hiện — 401 thiếu field tương quan request:** **Tác động:** vi phạm safe HTTP error contract và làm giảm khả năng hỗ trợ. **Cách xử lý:** `approved assumption` — Human chấp nhận dạng bốn field của ENG-02 và việc bổ sung behavior request-ID; cách sinh/định dạng chính xác được defer cho Plan, nhưng sự hiện diện của field là bắt buộc.

### Đi lại theo nghiệp vụ

- **Luồng bình thường:** Runtime có key không rỗng → caller gửi `x-api-key` khớp chính xác → guard pass → route inventory hiện có chạy không thay đổi.
- **Luồng lỗi:** Header thiếu/rỗng/sai/không hợp lệ → JSON 401 generic; runtime secret thiếu/rỗng → initialization fail trước khi phục vụ.
- **Ranh giới/chuyển trạng thái:** Guard được áp dụng tại mount `/api` dùng chung; mọi path hiện tại và tương lai được mount dưới prefix đó đều kế thừa nó. Path không thuộc `/api` không thay đổi.
- **Actor/authorization:** Một credential dùng chung chỉ chứng minh việc sở hữu; nó không nhận diện cá nhân và không cấp quyền theo role.
- **Trùng lặp/concurrency:** Không có authentication state khả biến, per-key counter hoặc persistence; các lần kiểm tra đồng thời so sánh cùng một key cấu hình bất biến và không tạo inventory mutation nào.
- **Vòng đời dữ liệu:** Không có bản ghi persistent nào được tạo; vòng đời cấp phát/rotation/thu hồi key vẫn ngoài phạm vi.

## Khóa tính năng

- **Scope đã khóa:** Runtime `API_KEY` không rỗng là bắt buộc; fail-fast initialization khi cấu hình thiếu/rỗng; khớp `x-api-key` chính xác bằng `crypto.timingSafeEqual` cho các giá trị cùng độ dài; từ chối an toàn key vắng mặt/không hợp lệ bằng HTTP 401 và các field ENG-02; mọi route `/api` được guard trước khi xử lý; giữ nguyên behavior inventory đã xác thực; tài liệu hóa tên biến mà không có secret thật.
- **Công việc deferred:** Accounts, session, nhiều key, vòng đời/rotation key, role/scope, rate limiting, miễn trừ healthcheck, audit, cấp phát theo deployment và thay đổi error contract không liên quan xác thực.
- **Đường thay đổi:** `/sdd-update --feature=api-key-auth --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Ranh giới lock:** Chỉ trong feature/sprint; không khóa công việc không liên quan của dự án.

## Lịch sử thay đổi

- **0.1.0:** Spec FORMAL ban đầu cho bảo vệ API `medicine-inventory` bằng shared API-key.

## Bản ghi tác động thay đổi

- **Intent, requirement, architecture hoặc task assumption đã thay đổi:** Chuyển Context đã approve thành các requirement có thể kiểm thử. Các câu trả lời clarification giải quyết exact header matching, các field 401 của ENG-02, sự hiện diện request-ID và cấu hình fail-fast do Human chọn.
- **Ranh giới Feature Lock bị ảnh hưởng:** Bản nháp đầu tiên; chưa có Spec nào từng được lock.
- **Phân loại thay đổi trạng thái quan trọng:** permission/security + runtime configuration + shared/public API contract.
- **Artifact downstream bị vô hiệu:** Không; Plan/Tasks chưa tồn tại.
- **Hành động trace, test và sync bắt buộc:** Plan/Tasks tương lai phải trace REQ-001–REQ-006 và NFR-001–NFR-006, test mọi trường hợp route/configuration/error, tạo `.env.example` không có secret và đánh giá `/sdd-sync` nếu một shared contract record được đưa vào. Không thay đổi database.
- **Follow-up review:** Human review Spec này. Không tạo Plan cho đến khi Spec được persist ở trạng thái `APPROVED & LOCKED`.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — bản nháp requirement FORMAL và authentication/error contract.
- **Khuyến nghị:** Review và approve/revise fail-fast startup behavior, enforcement `/api` trên toàn bộ route, exact header comparison, behavior `timingSafeEqual`, các field 401 của ENG-02 bao gồm sự hiện diện request-ID, secret handling và các loại trừ tường minh. Giữ trạng thái `DRAFT` cho đến khi Human review; chỉ sau `APPROVED & LOCKED` thì `/sdd-plan` mới được tiến hành.
- **Bằng chứng:** Context đã approve và Human Final Review ngày 2026-11-26; các câu trả lời clarification tường minh trong phiên này; Architecture Profile v1.0.0; `CONSTITUTION.md` SEC-01/SEC-02/ENG-02; các file hiện có `src/shared/app.ts`, `src/interface/http/error-mapper.ts` và các route `medicine-inventory` hiện được mount.
- **Rủi ro và giả định:** Việc sinh/định dạng request-ID và serialize timestamp vẫn là chi tiết implementation cho Plan, nhưng các field response là bắt buộc. Behavior của thông điệp lỗi cho cấu hình lúc khởi động phải giữ generic. Việc Node/Express xử lý giá trị header trùng lặp hoặc không hợp lệ phải được kiểm chứng trong implementation tests. Không có key encoding nào ngoài runtime string và giá trị header exact được quy định.
- **Phương án đã cân nhắc:** Không nhân bản auth ở từng controller; không fail-open/fallback lúc request vì Human đã chọn fail-fast; không lệch 401 contract khỏi ENG-02; không miễn trừ health khi chưa có route; không thêm package, data store, identity system hay cơ chế rotation mới.
- **Quyết định con người bắt buộc:** Human project owner review và persist `APPROVED`, `REVISE` hoặc `REJECTED` bằng `/sdd-review --feature=api-key-auth --artifact=spec --status=<...> ...`. Với `APPROVED`, `/sdd-review` chỉ có thể đặt `APPROVED & LOCKED` sau khi validate Spec DoD. Khi đó `/sdd-plan --feature=api-key-auth` mới đủ điều kiện.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED & LOCKED
- **Quyết định:** Phê duyệt và khóa SPEC.md v0.1.0 cho api-key-auth: xác nhận fail-fast khi thiếu/rỗng API_KEY, bảo vệ toàn bộ route dưới /api, exact match header x-api-key bằng crypto.timingSafeEqual, và trả HTTP 401 JSON chuẩn theo ENG-02 (format request_id và timestamp giao cho Plan chốt).
- **Người review:** Bin
- **Thời điểm review:** 2026-11-26T18:14:33+07:00
- **Follow-up:** /sdd-plan --feature=api-key-auth
