# Ngữ cảnh — dose-log

## Gói ý định

- **WHAT:** Ghi nhận mỗi lần người dùng uống thuốc kèm ảnh xác nhận, lưu được lịch sử và xem tiến độ uống thuốc trong ngày; mỗi lần uống gắn với một occurrence để tồn kho không bị trừ lặp.
- **WHY:** Người dùng cần bằng chứng và lịch sử uống thuốc đáng tin cậy, đồng thời duy trì số lượng tồn kho nhất quán với xác nhận đã uống.
- **Definition of Done:** Người dùng tạo được dose log gồm thuốc, thời điểm uống, alarm occurrence và ảnh bắt buộc; số viên được lấy từ `pillsPerDose` cố định trong medicine-inventory, không nhận override từ POST. Ảnh JPEG/PNG/WebP tối đa 5 MB được upload vào Cloudinary folder `medicine-reminder/dose-logs`; lưu HTTPS `secure_url` vào `photoUrl`. Ảnh được giữ vĩnh viễn cùng nhật ký bất biến, không TTL; chỉ best-effort delete khi lưu MongoDB hoặc trừ tồn thất bại sau upload. Mỗi `alarmOccurrenceId` chỉ tạo một dose log và trừ tồn tối đa một lần; duplicate cùng medicine trả HTTP 200 với bản ghi đã lưu, không upload/trừ lại; cùng occurrence nhưng medicine khác trả HTTP 409. Người dùng đọc được lịch sử và daily progress theo từng thuốc, gồm `takenCount` (số lần uống hợp lệ) và `totalPillsTaken` (tổng số viên đã uống, cộng theo fixed `pillsPerDose`) trong ngày; ngày mặc định theo `Asia/Ho_Chi_Minh`, GET hỗ trợ `date=YYYY-MM-DD`. Không có `dosesPerDay` hoặc tỷ lệ hoàn thành trong scope này. Medicine không tồn tại trả `404 Not Found`. Dose log không hỗ trợ sửa/xóa trong MVP. Lỗi tuân thủ ENG-02; secret/stack trace/provider detail không bị lộ.

- **Boundaries:** Ghi nhận intake và ảnh xác nhận; liên kết dose log với medicine và alarm occurrence; phối hợp trừ fixed dose qua medicine-inventory; upload và best-effort cleanup ảnh Cloudinary; truy vấn lịch sử/progress ngày theo từng thuốc; runtime configuration cho Cloudinary; API thuộc protected `/api` boundary hiện có.
- **Exclusions:** Thay đổi lịch/định nghĩa báo thức hoặc thêm schedule management; override `pillsPerDose` theo request; sửa/xóa dose log trong MVP; thiết kế lại API-key authentication; phân tích ảnh/nhận diện thuốc; chẩn đoán hoặc tư vấn điều trị; multi-user/account model; triển khai/deploy.
- **Decision owner:** Human project owner — Bin.

## Bản ghi mô tả lại

- **WHAT understood:** Khi người dùng xác nhận đã uống, hệ thống cần lưu thời điểm, thuốc, occurrence, lượng uống và ảnh làm bằng chứng; đồng thời bảo đảm occurrence chỉ tác động tồn kho một lần. Sau đó người dùng xem được các lần uống và tổng tiến độ trong ngày theo từng thuốc.
- **WHY understood:** Nhật ký cần phản ánh hoạt động uống thực tế, hỗ trợ theo dõi tuân thủ và không khiến tồn kho sai do gửi lại request hoặc retry.
- **Definition of Done understood:** Có luồng ghi nhận kèm ảnh, lưu liên kết ảnh, idempotency gắn với alarm occurrence, đọc được lịch sử/tiến độ ngày, được bảo vệ như API hiện tại và trả lỗi theo contract phù hợp.
- **Boundaries and exclusions understood:** Feature mới phụ thuộc `medicine-inventory` và `api-key-auth`; không thay đổi alarm scheduling, auth policy hoặc nghiệp vụ tồn kho ngoài phối hợp cần thiết. Chưa xác định retention, ảnh bắt buộc hay quy tắc ngày/tiến độ.
- **Assumptions and unknowns:** (1) `medicine-inventory` cung cấp consumption idempotent theo `medicineId` và `alarmOccurrenceId`; quyết định Human đã approved cố định lượng trừ bằng `pillsPerDose` của medicine, không bao giờ nhận override từ request. (2) Ngữ nghĩa duplicate đã approved: cùng occurrence + cùng medicine trả về dose log đầu tiên đã lưu với HTTP 200 và không upload hay trừ tồn lần hai; cùng occurrence + khác medicine trả HTTP 409. (3) Contract inventory đã frozen cố ý loại trừ schedule và doses-per-day. Do đó output ngày chỉ mang tính mô tả: `takenCount` đếm các log hợp lệ và `totalPillsTaken` cộng fixed `pillsPerDose` của các log đó. Nó không biểu diễn tỷ lệ hoàn thành so với lịch dùng thuốc kỳ vọng. (4) Báo cáo ngày dùng `Asia/Ho_Chi_Minh`, GET hỗ trợ `date=YYYY-MM-DD`. (5) Medicine không tồn tại trả 404. (6) Bắt buộc đúng một ảnh JPEG/PNG/WebP, tối đa 5 MB; upload vào Cloudinary folder `medicine-reminder/dose-logs`, lưu HTTPS `secure_url` làm `photoUrl`, giữ vĩnh viễn không TTL, và chỉ best-effort delete cho compensation khi persist/trừ tồn thất bại sau upload. (7) Cloudinary SDK và multer là binding do Human chọn trong Architecture Profile đã review; exact commands được liệt kê ở đó nhưng chưa từng được chạy riêng để xác thực các package còn thiếu này. (8) `.env.example` hiện chứa giá trị `API_KEY` không rỗng; phải thay bằng placeholder rỗng khi một task triển khai/config được ủy quyền cập nhật file đó; không bao giờ copy hoặc tiết lộ giá trị hiện tại của nó.
- **Material questions and disposition:** Fixed dose, hành vi duplicate, ràng buộc ảnh, tính bất biến, Cloudinary folder/HTTPS URL/giữ vĩnh viễn, `takenCount`/`totalPillsTaken` mô tả, timezone/tham số ngày và 404 cho medicine không tồn tại đã được giải quyết bằng quyết định Human. Contract medicine-inventory đã frozen loại trừ rõ ràng daily schedule và doses-per-day, nên feature này không công bố tỷ lệ hoàn thành hay tự tạo số liều kỳ vọng. Binding Cloudinary/multer và exact commands đã có trong Architecture Profile đã review; cài đặt package và chạy command là công việc governed nằm ở downstream. Plan/tests phải xét trường hợp inventory commit deduction nhưng báo thất bại; best-effort image deletion không thể rollback tồn kho.
- **Consistency check:** Contract inventory đã frozen `alarm-occurrence-confirmation-v1` loại trừ rõ ràng schedule và số liều mỗi ngày. Spec `medicine-inventory` v0.1.2 cung cấp fixed dose và consumption occurrence idempotent, nhưng không có `dosesPerDay`; Context nay căn chỉnh output ngày theo `takenCount` và `totalPillsTaken` mang tính mô tả, không phải tỷ lệ hoàn thành theo schedule. Các quyết định Human của dose-log giữ nguyên duplicate response/conflict, Cloudinary folder, HTTPS URL và giữ vĩnh viễn mà không sửa contract inventory đã frozen. `api-key-auth` READY cung cấp boundary `/api` được bảo vệ và contract ENG-02. Architecture Profile có đề xuất binding Cloudinary/multer được Human approved; các package vẫn chưa có cho tới khi có task dependency được approved riêng.

## Thuật ngữ nghiệp vụ

| Term | Nghĩa trong feature |
| :--- | :--- |
| Dose log | Bản ghi một lần uống thuốc được người dùng xác nhận |
| Medicine | Thuốc được quản lý bởi feature `medicine-inventory` |
| Alarm occurrence | Một lần phát sinh báo thức có định danh `alarmOccurrenceId` |
| Confirmation photo | Ảnh được gửi cùng lần uống để làm bằng chứng |
| `photoUrl` | HTTPS `secure_url` mà Cloudinary trả về cho một ảnh trong `medicine-reminder/dose-logs`; được giữ vĩnh viễn cùng log bất biến, không TTL |
| Daily summary | Số lần uống hợp lệ và tổng số viên cố định đã uống theo từng medicine/ngày (`takenCount`, `totalPillsTaken`); không phải tỷ lệ hoàn thành theo schedule |

| Idempotency | `alarmOccurrenceId` trùng cho cùng medicine trả về log gốc mà không upload lại hay trừ tồn; medicine khác gây conflict với HTTP 409 |

## Quy tắc nghiệp vụ và trạng thái

1. Một dose log tham chiếu medicine và alarm occurrence xác định.
2. Mỗi occurrence chỉ trừ tồn một lần theo fixed `pillsPerDose` của medicine-inventory; request không được override số viên trừ.
3. Daily summary cho từng medicine gồm `takenCount` (số log hợp lệ trong ngày đó) và `totalPillsTaken` (tổng fixed `pillsPerDose` của từng log). Đây chỉ là tổng mô tả, không phải tỷ lệ tuân thủ/hoàn thành so với lịch dùng thuốc kỳ vọng.
4. `takenAt` được ghi nhận cho intake; nhóm theo ngày dùng `Asia/Ho_Chi_Minh` làm mặc định và GET nhận `date=YYYY-MM-DD`.
5. `medicineId` không tồn tại trả `404 Not Found`.
6. Bắt buộc đúng một ảnh JPEG, PNG hoặc WebP, tối đa 5 MB; upload vào Cloudinary folder `medicine-reminder/dose-logs`; `photoUrl` lưu HTTPS `secure_url`.
7. Ảnh được giữ vĩnh viễn cùng log bất biến và không có TTL; xóa best-effort chỉ áp dụng cho ảnh vừa upload nếu lưu MongoDB hoặc trừ tồn thất bại.
8. Dose log bất biến trong MVP; không hỗ trợ sửa/xóa.
9. `alarmOccurrenceId` trùng cho cùng medicine trả HTTP 200 với log đã lưu, không upload lại hay trừ tồn lần hai; cùng occurrence cho medicine khác trả HTTP 409.
10. Upload diễn ra trước lưu MongoDB; nếu persist hoặc trừ tồn thất bại, chạy cleanup best-effort bằng `public_id` và API trả lỗi ENG-02. Đây không phải transaction phân tán và không thể rollback khoản trừ tồn đã commit.
11. Error response không tiết lộ credentials, Cloudinary secrets, stack traces hay provider details.

## Các bên liên quan và ràng buộc

- **Primary stakeholder:** Người dùng nội bộ theo dõi thuốc và người vận hành dịch vụ.
- **Decision maker:** Human project owner — Bin.
- **Technical input:** Human chọn Express, TypeScript, Mongoose, Zod, Vitest, Cloudinary SDK và multer; các endpoint là POST/GET dưới boundary `/api` được bảo vệ, với `x-api-key` và error contract ENG-02. Express, TypeScript, Mongoose, Zod và Vitest đã có binding profile được approved. Cloudinary SDK và multer vẫn cần mục profile với version/evidence và verification command được approved trước Plan/Tasks.
- **Security/privacy constraint:** Không log hay trả API key/Cloudinary secrets; chỉ nhận đúng một ảnh đã kiểm tra thuộc loại được hỗ trợ trong giới hạn 5 MB; không tiết lộ provider details của Cloudinary trong lỗi. Cloudinary `secure_url` được giữ vĩnh viễn cùng dose log bất biến, không TTL; xóa best-effort chỉ dành cho compensation khi persist/trừ tồn thất bại sau upload.

- **Architecture constraint:** Clean Architecture; HTTP/media adapter không được truy cập DB trực tiếp; không cài đặt hay sử dụng package nào trước khi binding của nó trong Architecture Profile được approved.
- **Cross-feature constraint:** Giữ nguyên ngữ nghĩa frozen `alarm-occurrence-confirmation-v1`; không thay đổi ngầm inventory. Trừ tồn dùng fixed `pillsPerDose` hiện có của medicine.
- **Runtime/configuration constraint:** Cloudinary secrets chỉ là runtime config; `.env.example` phải chứa placeholder rỗng. `.env.example` hiện tại có `API_KEY` không rỗng; không copy hay tiết lộ giá trị đó, và chỉ thay thế trong một task triển khai/config được ủy quyền.
- **Delivery constraint:** Hai feature phụ thuộc `medicine-inventory` và `api-key-auth` được ghi `READY` trong `.sdd/README.md`.

## Câu hỏi mở và hướng xử lý

| Trùng `alarmOccurrenceId` với cùng `medicineId` thì sao? | resolved | Trả HTTP 200 với dose log đã lưu; không upload lại và không trừ tồn lần hai. |
| Trùng `alarmOccurrenceId` nhưng khác `medicineId` thì sao? | resolved | Trả HTTP 409 Conflict; không thực hiện upload hoặc trừ tồn mới. |
| Daily summary và timezone thế nào? | resolved | Trả `takenCount` và `totalPillsTaken` theo từng medicine, không chia cho `dosesPerDay` hay biểu diễn tỷ lệ hoàn thành. `totalPillsTaken` cộng fixed `pillsPerDose` của log hợp lệ. Ngày mặc định `Asia/Ho_Chi_Minh`; GET hỗ trợ `date=YYYY-MM-DD`. Frozen inventory contract loại trừ schedule/doses-per-day. |
| Medicine không tồn tại thì sao? | resolved | Trả `404 Not Found`; không upload ảnh hoặc ghi log/trừ tồn. |
| Ảnh nào, folder, URL và retention? | resolved | Bắt buộc đúng một JPEG/PNG/WebP, tối đa 5 MB; upload vào `medicine-reminder/dose-logs`; lưu HTTPS `secure_url` làm `photoUrl`; giữ vĩnh viễn không TTL theo log bất biến; best-effort delete chỉ cho compensation khi persist/trừ tồn lỗi sau upload. |
| Nếu Cloudinary upload thành công nhưng persist hoặc trừ tồn thất bại thì sao? | resolved with residual consistency boundary | Upload trước; gọi xóa best-effort bằng `public_id` nếu persist hoặc trừ tồn thất bại, trả lỗi ENG-02. Không tuyên bố transaction phân tán; Plan/test phải xét trường hợp inventory đã commit deduction nhưng báo lỗi. |
| Cloudinary SDK và multer đã được bind chưa? | blocking decision | Human yêu cầu bổ sung vào Architecture Profile; profile hiện chưa có binding/version/evidence/command. Cần cập nhật và Human review profile trước Plan/Tasks. |
| API thuộc `/api`, được API-key auth bảo vệ và dùng ENG-02? | resolved | Giữ boundary đã approve; error object tương thích `{ error_code, message, request_id, timestamp }`. |
| Placeholder Cloudinary trong `.env.example`? | approved assumption | Chỉ ghi tên biến với giá trị rỗng; không đưa secret thật vào source-controlled template. |


## Hồ sơ phương pháp

- **Depth:** FORMAL
- **Rationale:** Feature kết hợp dữ liệu sức khỏe nhạy cảm, file upload external side effect, persistence, stock mutation/idempotency và public API contract; lỗi có thể làm sai lịch sử hoặc tồn kho hoặc lộ ảnh/secret.
- **Risk posture:** high
- **High-risk review route:** Human project owner review semantics trừ tồn/duplicate, media privacy/validation/lifecycle, external-service failure handling, daily progress contract, runtime secret handling và cross-feature contract trước Spec lock và execution; post-code security review trước delivery.
- **Unresolved-decision owner:** Human project owner — Bin.

## Bản ghi tác động thay đổi

- **Changed intent, requirement, architecture, or task assumption:** Thay thế mẫu số tiến độ theo schedule `dosesPerDay` trước đó (không tương thích) bằng output ngày mang tính mô tả, căn chỉnh với contract inventory đã frozen: `takenCount` và `totalPillsTaken`, trong đó tổng số viên dùng fixed `pillsPerDose` của từng medicine. Thay đổi này cũng ghi nhận rõ hành vi 404 cho medicine không tồn tại.
- **Spec revision required:** no — `dose-log` chưa có Spec; Spec khởi tạo phải mã hóa daily summary đã sửa. Không yêu cầu thay đổi contract inventory đã frozen.
- **Feature Lock boundary affected:** Chưa có Feature Lock; output ngày được thu hẹp về các số liệu mô tả và không thêm schedule/tỷ lệ hoàn thành.
- **Material state-change classification:** shared/public API contract + business-data mutation + external side effect + permission/security/runtime configuration.
- **Downstream artifacts invalidated:** Approval và recommendation Context trước đó bị vô hiệu; chưa có Spec/Plan/Tasks/source/tests nào của dose-log. Contract medicine-inventory hiện có vẫn giữ nguyên.
- **Required trace, test, and sync actions:** Spec khởi tạo phải trace `takenCount`, `totalPillsTaken`, tổng hợp fixed-dose, date/timezone, hành vi 404, ngữ nghĩa duplicate và compensation Cloudinary. `/sdd-sync` là N/A trừ khi sau này có thay đổi shared contract được ủy quyền. Review binding Architecture Profile đã được ghi nhận; cài đặt package và chạy command là công việc governed nằm ở downstream.
- **Review follow-up:** Human phải review Context đã sửa này bằng `/sdd-review --target=.sdd/features/dose-log/CONTEXT.md --status=APPROVED ...` trước `/sdd-spec --feature=dose-log`.



## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/CONTEXT.md` — daily summary đã sửa, căn chỉnh với contract medicine-inventory đã frozen.
- **Recommendation:** Review và approve Context đã sửa. Chỉ dùng `takenCount` và `totalPillsTaken` mang tính mô tả; không thêm `dosesPerDay`, ngữ nghĩa schedule hay tỷ lệ hoàn thành vào medicine-inventory. Spec dose-log khởi tạo có thể tiến hành sau khi Context được approved và phải giữ nguyên contract alarm-occurrence đã frozen.
- **Evidence:** `.sdd/shared_context.md` frozen `alarm-occurrence-confirmation-v1` loại trừ rõ ràng schedule và doses-per-day. Spec `medicine-inventory` v0.1.2 có fixed dose nhưng không có trường daily schedule; implementation model cũng chỉ có fixed dose, không có trường doses-per-day. Binding Cloudinary/multer do Human chỉ định đã được ghi trong review Architecture Profile.
- **Risks and assumptions:** `totalPillsTaken` mang tính mô tả và phản ánh tổng fixed-dose, không phải bằng chứng tuân thủ lịch dùng thuốc kỳ vọng. Cleanup Cloudinary best-effort không thể rollback khoản trừ tồn đã commit. `.env.example` có giá trị `API_KEY` không rỗng sẵn có; không tiết lộ/copy nó và chỉ sửa trong một task config được ủy quyền.
- **Alternatives considered:** Không mở rộng contract inventory đã frozen bằng trường schedule; căn chỉnh báo cáo dose-log với bằng chứng hiện có qua `takenCount` và `totalPillsTaken` theo fixed-dose.
- **Required human decision:** Review Context đã sửa này qua `/sdd-review --target=.sdd/features/dose-log/CONTEXT.md --status=APPROVED --reviewer="Bin" --decision="..." --follow-up="..."`.

## Đánh giá cuối cùng của con người

- **Status:** APPROVED
- **Decision:** Phê duyệt CONTEXT.md đã đồng bộ cho dose-log: dùng pillsPerDose cố định, giữ nguyên frozen contract medicine-inventory, daily summary trả về takenCount và totalPillsTaken (múi giờ Asia/Ho_Chi_Minh), ảnh upload Cloudinary folder medicine-reminder/dose-logs.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-27T20:00:17+07:00
- **Follow-up:** /sdd-spec --feature=dose-log

## Bản ghi tác động thay đổi — optional `alarmOccurrenceId` (SPEC v0.2.0 DRAFT)

- **Changed intent, requirement, architecture, or task assumption:** Luồng "Uống ngay" thủ công không còn bắt buộc `alarmOccurrenceId`; khi bỏ trống Backend tự sinh idempotency key `manual-<uuid>`. Intent Packet/DoD phía trên mô tả mỗi lần uống gắn với alarm occurrence — nay đúng cho luồng có báo thức, còn luồng thủ công dùng key do server sinh.
- **Spec revision required:** yes — đã thực hiện ở `.sdd/features/dose-log/SPEC.md` v0.2.0 (DRAFT, chờ Human review).
- **Feature Lock boundary affected:** Bổ sung phạm vi optional occurrence + `manual-<uuid>`; không đổi frozen `alarm-occurrence-confirmation-v1`, fixed dose, Cloudinary hay daily summary.
- **Material state-change classification:** shared/public API contract + business-data mutation (server-chosen occurrence identifier).
- **Downstream artifacts invalidated:** SPEC v0.1.0 lock, trace/plan wording coi occurrence là bắt buộc; test manual flow chưa có.
- **Required trace, test, and sync actions:** `/sdd-trace` sau khi SPEC được duyệt; thêm test cho omitted/blank occurrence; `/sdd-sync: N/A`.
- **Review follow-up:** `/sdd-review --feature=dose-log --artifact=spec --status=APPROVED --reviewer="Bin" --decision="..." --follow-up="..."`.

## Bản ghi tác động thay đổi — optional `alarmId` linkage (SPEC v0.3.0 DRAFT)

- **Changed intent, requirement, architecture, or task assumption:** Dose-log POST nhận thêm `alarmId` tùy chọn tham chiếu báo thức `medicine-alarms`; khi có, báo thức phải tồn tại (`404`) và thuộc đúng `medicineId` (`409`); `alarmId` được lưu trên log và trả lại trong response làm tín hiệu hoàn tất lượt nhắc. Bỏ trống giữ nguyên hành vi hiện tại.
- **Spec revision required:** yes — `.sdd/features/dose-log/SPEC.md` v0.3.0 (DRAFT).
- **Feature Lock boundary affected:** Bổ sung reference tùy chọn; không đổi frozen `alarm-occurrence-confirmation-v1`, fixed dose, Cloudinary, idempotency hay daily summary.
- **Material state-change classification:** shared/public API contract + persistence schema (nullable `alarmId`).
- **Downstream artifacts invalidated:** SPEC v0.2.0 lock và test manual flow chỉ phủ occurrence; cần test linkage.
- **Required trace, test, and sync actions:** đã thêm test `alarmId` ở schema và usecase; contract `medicine-alarm-schedule-v1` ghi DRAFT trong `shared_context.md`; `/sdd-sync: shared contract mới ở trạng thái DRAFT`.
- **Review follow-up:** `/sdd-review --feature=dose-log --artifact=spec --status=APPROVED --reviewer="Bin" --decision="..." --follow-up="..."`.
