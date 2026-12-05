# Bối cảnh — api-key-auth

## Gói ý định

- **WHAT (là gì):** Bảo vệ mọi endpoint API thuộc `/api` của `medicine-inventory` bằng một cơ chế xác thực thống nhất; request không có credential hợp lệ hoặc dùng credential sai phải bị từ chối với lỗi HTTP 401 an toàn.
- **WHY (vì sao):** Ứng dụng không có đăng nhập người dùng nhưng có khả năng được triển khai trên Internet; cần giảm truy cập trái phép vào inventory dùng chung trước khi mở exposure ngoài nội bộ.
- **Định nghĩa hoàn thành:** Mọi route hiện có dưới `/api` yêu cầu credential hợp lệ; credential được lấy từ runtime configuration, không hardcode hoặc commit; thiếu cấu hình bắt buộc khiến server fail-closed; request thiếu/sai credential nhận HTTP 401 với JSON error contract an toàn; giá trị credential và stack trace không xuất hiện trong response/log; route ngoài `/api` không bị thay đổi ngoài boundary đã duyệt; có test cho success, missing, invalid và configuration-missing behavior.
- **Boundaries (ranh giới):** Authentication boundary tại application/interface layer trước khi mount API routes; bảo vệ các thao tác đọc và ghi inventory; runtime configuration cho secret; unauthorized response; constant-time credential comparison nếu cơ chế được approved; verification của route coverage và error safety.
- **Exclusions (loại trừ):** User accounts, session management, token expiry/rotation, role/scope authorization, key issuance/rotation service, rate limiting, audit history, multi-tenant separation, healthcheck behavior chưa tồn tại, và thay đổi business rules/persistence của `medicine-inventory`.
- **Decision owner (người ra quyết định):** Human project owner — Bin.

## Bản ghi mô tả lại

- **WHAT đã hiểu:** Thêm một lớp bảo vệ ở trước toàn bộ API inventory hiện có để chỉ caller sở hữu credential runtime hợp lệ mới có thể gọi các route dưới `/api`; mọi caller khác bị từ chối đồng nhất và không làm lộ bí mật.
- **WHY đã hiểu:** Inventory hiện là dữ liệu dùng chung và boundary no-login trước đây chỉ phù hợp nội bộ. Public exposure tạo rủi ro bất kỳ caller nào cũng có thể đọc hoặc thay đổi dữ liệu.
- **Definition of Done đã hiểu:** Có enforcement thật tại application boundary, fail-closed khi secret runtime thiếu, unauthorized response HTTP 401 theo error contract chuẩn, constant-time comparison cho credential, không có secret trong source/config/log/response, và có evidence kiểm tra các trường hợp chính.
- **Ranh giới và loại trừ đã hiểu:** Scope chỉ là protection cho `/api` và runtime configuration; không xây dựng hệ thống account/session/role hoặc thay đổi inventory workflow. `/health` chưa tồn tại nên chưa được coi là ngoại lệ được triển khai.
- **Giả định và điều chưa biết:** (1) `medicine-inventory` đã READY và `src/shared/app.ts` là composition boundary hiện tại; impact là middleware phải đứng trước route mount. (2) Architecture Profile đã approve Express, TypeScript và Vitest; exact test/lint/typecheck commands có thể dùng ở Plan/Tasks. (3) Tên runtime configuration `API_KEY`, header `x-api-key` và `crypto.timingSafeEqual` là input kỹ thuật explicit của Human nhưng cần được chuyển thành executable contract trong Spec và kiểm tra độ dài/encoding trong Plan; không tự suy đoán format ngoài đó. (4) Fail-fast khi thiếu cấu hình hay khởi động nhưng reject mọi request là một lựa chọn vận hành cần Human chốt trong Spec; cả hai đều phải fail-closed.
- **Câu hỏi quan trọng và cách xử lý:** Phạm vi bảo vệ `/api`: resolved từ yêu cầu; unauthorized status 401 và safe JSON: resolved từ yêu cầu; secret source/header/comparison: approved technical direction từ input Human, downstream Spec phải lock observable contract; missing configuration behavior (startup failure hoặc request rejection): **blocking decision** cho Human; `/health` exemption: deferred vì route chưa tồn tại; key rotation/expiry/rate limit: deferred/out of scope.
- **Kiểm tra tính nhất quán:** Intent tập trung vào observable access-control outcome; solution details được ghi như technical direction/open decision, không mở rộng thành account system. Context phù hợp `SEC-01`, `SEC-02`, `ENG-02`, không thay đổi `medicine-inventory` business contract. Không có mâu thuẫn với Architecture Profile; downstream Plan/Tasks phải dùng approved Express/Vitest bindings và exact commands. Chưa được chuyển sang Spec cho đến khi Human disposition missing-configuration behavior.

## Thuật ngữ nghiệp vụ

| Thuật ngữ | Nghĩa trong feature |
| :--- | :--- |
| API | Endpoint hiện được mount dưới `/api` của application |
| API caller | Client gửi HTTP request tới application |
| Credential | Giá trị bí mật dùng để chứng minh caller được phép gọi API |
| Configured secret | Credential do runtime cung cấp, không nằm trong source hoặc artifact |
| Protected route | Route dưới `/api` phải qua authentication boundary trước khi xử lý |
| Unauthorized request | Request thiếu hoặc có credential không khớp configured secret |
| Fail-closed | Khi không có configured secret, không request API nào được phép thành công |
| Safe error contract | JSON error response không chứa secret, stack trace hoặc provider detail |

## Quy tắc nghiệp vụ và trạng thái

1. Mọi request tới protected route phải cung cấp credential hợp lệ; thiếu hoặc sai credential không được đi vào controller/usecase.
2. Unauthorized request trả HTTP 401 và JSON error contract chuẩn, không phân biệt thiếu hay sai theo cách làm lộ configured secret.
3. Configured secret không được hardcode, commit, log hoặc trả về client.
4. Khi runtime không có configured secret, hệ thống phải fail-closed; behavior khởi động hay reject request là quyết định cần Human chốt trước Spec lock.
5. So sánh credential phải tránh timing leak theo technical direction đã được Human nêu; representation/normalization phải được lock trong Spec/Plan.
6. Authentication boundary không thay đổi inventory state, business validation, persistence schema hoặc alarm occurrence contract.
7. Tất cả route hiện có dưới `/api` đều nằm trong boundary; không có ngoại lệ healthcheck trong scope hiện tại vì chưa có route healthcheck.

## Các bên liên quan và ràng buộc

- **Stakeholder chính:** Human project owner và người vận hành instance medicine-inventory.
- **Người ra quyết định:** Human project owner — Bin.
- **Ràng buộc bảo mật:** Tuân thủ `CONSTITUTION.md` SEC-01/SEC-02 và ENG-02; không output hoặc commit secret; unauthorized response phải safe.
- **Ràng buộc kiến trúc:** Middleware thuộc interface/application composition boundary; không đưa authentication logic vào domain/usecase business rules. Express là approved binding trong `.sdd/architecture-profile.md`.
- **Ràng buộc runtime:** Secret chỉ được đọc từ runtime configuration; không commit `.env`. `.sdd/constraints/global.md` yêu cầu mô tả biến bắt buộc trong `.env.example` khi project chọn environment variable, nhưng file `.env.example` hiện chưa có và cần được xử lý trong downstream plan/review.
- **Ràng buộc tương thích:** API caller hợp lệ phải tiếp tục sử dụng các route và response business hiện có sau khi gửi credential đúng; caller không hợp lệ bị chặn trước business layer.
- **Ràng buộc bàn giao:** Feature phụ thuộc `medicine-inventory` đã READY; không sửa business contract của feature phụ thuộc.

## Câu hỏi mở và cách xử lý

| Câu hỏi | Disposition | Quyết định / follow-up |
| :--- | :--- | :--- |
| Những endpoint nào cần bảo vệ? | resolved | Tất cả route dưới `/api` hiện tại; middleware đặt trước route mount |
| Credential truyền bằng cách nào? | approved technical direction | Human yêu cầu static API key qua header `x-api-key`; Spec phải lock exact missing/invalid behavior |
| Secret lấy từ đâu? | approved technical direction | Human yêu cầu runtime `API_KEY`; không hardcode/commit; Plan phải mô tả configuration boundary |
| So sánh credential thế nào? | approved technical direction | Human yêu cầu constant-time comparison bằng `crypto.timingSafeEqual`; Spec/Plan lock safe length handling |
| Thiếu `API_KEY` khi server khởi động xử lý ra sao? | blocking decision | Human phải chọn fail-fast startup hoặc server vẫn chạy nhưng reject toàn bộ API request; không được fail-open |
| Unauthorized response shape? | resolved direction | HTTP 401 JSON error chuẩn, không secret/stack trace; Spec phải map vào approved `{ error_code, message, request_id, timestamp }` contract |
| Có chừa `/health` không? | deferred | Chưa có healthcheck route; nếu thêm sau này cần decision riêng về public exemption |
| Rotation/expiry/rate limit/roles? | deferred | Ngoài scope; cần feature/review riêng nếu mở |

## Hồ sơ phương pháp

- **Độ sâu:** FORMAL
- **Lý do:** Đây là feature security/authorization, thay đổi runtime configuration và public API boundary; lỗi fail-open hoặc secret leakage có thể expose toàn bộ inventory.
- **Mức rủi ro:** high
- **Lộ trình review rủi ro cao:** Human project owner review unauthorized behavior, configuration-missing behavior, route coverage, secret handling, timing-safe comparison và safe error contract trước Spec lock và technical execution; post-code security review bắt buộc.
- **Người sở hữu quyết định chưa chốt:** Human project owner — Bin.

## Bản ghi tác động thay đổi

- **Intent, requirement, architecture hoặc task assumption đã thay đổi:** Feature mới bổ sung security boundary cho API hiện đang no-login; không thay đổi inventory business rules hoặc frozen alarm contract.
- **Ranh giới Feature Lock bị ảnh hưởng:** Chưa có Feature Lock; security boundary và configuration-missing behavior sẽ được lock trong Spec.
- **Phân loại thay đổi trạng thái quan trọng:** permission/security + runtime configuration + shared/public API contract.
- **Cần sửa Spec:** no — đây là feature mới, cần tạo Spec sau Context được Human approve và blocking decision được disposition.
- **Artifact downstream bị vô hiệu:** Không có artifact downstream của `api-key-auth`; `medicine-inventory` artifacts vẫn giữ nguyên.
- **Hành động trace, test và sync bắt buộc:** Spec phải trace unauthorized/configuration behavior; tests phải bao phủ route guard và safe errors; `/sdd-sync` chỉ cần nếu shared/public contract record được tạo hoặc thay đổi. Không mutate DB.
- **Follow-up review:** Human review Context và quyết định startup-vs-request fail-closed. Sau `APPROVED`, chạy `/sdd-spec --feature=api-key-auth`; không tạo Plan hoặc implementation trước approval.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/api-key-auth/CONTEXT.md` — intent và security boundary bảo vệ API inventory.
- **Khuyến nghị:** Human approve Context sau khi xác nhận toàn bộ `/api` là protected, giữ static runtime credential/header/constant-time direction, và chọn behavior khi `API_KEY` bị thiếu. Giữ account/session/rotation/rate-limit/healthcheck exemption ngoài scope hiện tại.
- **Bằng chứng:** Human feature brief; `.sdd/features/medicine-inventory/SPEC.md` REQ-011/NFR-005 ghi no-login internal boundary và public deployment deferred; `.sdd/architecture-profile.md` v1.0.0 APPROVED với Express/Vitest/TypeScript; `src/shared/app.ts` mount `/api` tại application boundary; `CONSTITUTION.md` SEC-01, SEC-02 và ENG-02.
- **Rủi ro và giả định:** Missing `API_KEY` behavior chưa được chọn; nếu chọn request-time rejection cần đảm bảo mọi API request bị reject trước route handling. Header value, encoding, length mismatch và error response fields cần được lock để tránh timing-safe implementation lỗi hoặc leakage. `.env.example` chưa tồn tại dù global constraint yêu cầu mô tả biến khi dùng environment variable.
- **Phương án đã cân nhắc:** Không thêm login/session/token service vì ngoài mục tiêu; không bảo vệ từng controller riêng vì dễ bỏ sót route; không cho phép fail-open khi thiếu secret; không thêm `/health` exemption khi route chưa tồn tại.
- **Quyết định con người bắt buộc:** Chọn một trong hai behavior khi runtime thiếu `API_KEY`: (A) fail-fast và không khởi động server, hoặc (B) cho phép app tạo nhưng reject toàn bộ request tới `/api` với 401. Human review phải persist bằng `/sdd-review --feature=api-key-auth --artifact=context --status=APPROVED ...` trước `/sdd-spec`.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt Context cho api-key-auth. Chọn phương án (A): fail-fast khi runtime thiếu hoặc rỗng API_KEY (không khởi tạo/chạy được server nếu thiếu secret); giữ nguyên hướng x-api-key, crypto.timingSafeEqual, HTTP 401 safe JSON contract và bổ sung .env.example ở giai đoạn Plan/Execute.
- **Người review:** Bin
- **Thời điểm review:** 2026-11-26T15:54:33+07:00
- **Follow-up:** Tiến hành /sdd-spec --feature=api-key-auth
