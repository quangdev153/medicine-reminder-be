# Context — dose-log

## Intent Packet

- **WHAT:** Ghi nhận mỗi lần người dùng uống thuốc kèm ảnh xác nhận, lưu được lịch sử và xem tiến độ uống thuốc trong ngày; mỗi lần uống gắn với một occurrence để tồn kho không bị trừ lặp.
- **WHY:** Người dùng cần bằng chứng và lịch sử uống thuốc đáng tin cậy, đồng thời duy trì số lượng tồn kho nhất quán với xác nhận đã uống.
- **Definition of Done:** Người dùng tạo được dose log gồm thuốc, thời điểm uống, alarm occurrence và ảnh bắt buộc; số viên được lấy từ `pillsPerDose` cố định trong medicine-inventory, không nhận override từ POST. Ảnh JPEG/PNG/WebP tối đa 5 MB được upload vào Cloudinary folder `medicine-reminder/dose-logs`; lưu HTTPS `secure_url` vào `photoUrl`. Ảnh được giữ vĩnh viễn cùng nhật ký bất biến, không TTL; chỉ best-effort delete khi lưu MongoDB hoặc trừ tồn thất bại sau upload. Mỗi `alarmOccurrenceId` chỉ tạo một dose log và trừ tồn tối đa một lần; duplicate cùng medicine trả HTTP 200 với bản ghi đã lưu, không upload/trừ lại; cùng occurrence nhưng medicine khác trả HTTP 409. Người dùng đọc được lịch sử và daily progress theo từng thuốc, gồm `takenCount` (số lần uống hợp lệ) và `totalPillsTaken` (tổng số viên đã uống, cộng theo fixed `pillsPerDose`) trong ngày; ngày mặc định theo `Asia/Ho_Chi_Minh`, GET hỗ trợ `date=YYYY-MM-DD`. Không có `dosesPerDay` hoặc tỷ lệ hoàn thành trong scope này. Medicine không tồn tại trả `404 Not Found`. Dose log không hỗ trợ sửa/xóa trong MVP. Lỗi tuân thủ ENG-02; secret/stack trace/provider detail không bị lộ.

- **Boundaries:** Ghi nhận intake và ảnh xác nhận; liên kết dose log với medicine và alarm occurrence; phối hợp trừ fixed dose qua medicine-inventory; upload và best-effort cleanup ảnh Cloudinary; truy vấn lịch sử/progress ngày theo từng thuốc; runtime configuration cho Cloudinary; API thuộc protected `/api` boundary hiện có.
- **Exclusions:** Thay đổi lịch/định nghĩa báo thức hoặc thêm schedule management; override `pillsPerDose` theo request; sửa/xóa dose log trong MVP; thiết kế lại API-key authentication; phân tích ảnh/nhận diện thuốc; chẩn đoán hoặc tư vấn điều trị; multi-user/account model; triển khai/deploy.
- **Decision owner:** Human project owner — Bin.

## Describe-back record

- **WHAT understood:** Khi người dùng xác nhận đã uống, hệ thống cần lưu thời điểm, thuốc, occurrence, lượng uống và ảnh làm bằng chứng; đồng thời bảo đảm occurrence chỉ tác động tồn kho một lần. Sau đó người dùng xem được các lần uống và tổng tiến độ trong ngày theo từng thuốc.
- **WHY understood:** Nhật ký cần phản ánh hoạt động uống thực tế, hỗ trợ theo dõi tuân thủ và không khiến tồn kho sai do gửi lại request hoặc retry.
- **Definition of Done understood:** Có luồng ghi nhận kèm ảnh, lưu liên kết ảnh, idempotency gắn với alarm occurrence, đọc được lịch sử/tiến độ ngày, được bảo vệ như API hiện tại và trả lỗi theo contract phù hợp.
- **Boundaries and exclusions understood:** Feature mới phụ thuộc `medicine-inventory` và `api-key-auth`; không thay đổi alarm scheduling, auth policy hoặc nghiệp vụ tồn kho ngoài phối hợp cần thiết. Chưa xác định retention, ảnh bắt buộc hay quy tắc ngày/tiến độ.
- **Assumptions and unknowns:** (1) `medicine-inventory` exposes idempotent consumption by `medicineId` and `alarmOccurrenceId`; approved Human decision fixes deducted quantity to medicine `pillsPerDose`, never a request override. (2) Approved duplicate semantics: same occurrence + same medicine returns the persisted first dose log with HTTP 200 and performs no upload or second deduction; same occurrence + different medicine returns HTTP 409. (3) The frozen inventory contract deliberately excludes schedule and doses-per-day. Daily output is therefore descriptive only: `takenCount` counts valid logs and `totalPillsTaken` sums fixed `pillsPerDose` for those logs. It does not represent completion against an expected schedule. (4) Daily reporting uses `Asia/Ho_Chi_Minh`, with GET `date=YYYY-MM-DD`. (5) Unknown medicine returns 404. (6) Exactly one JPEG/PNG/WebP image is required, maximum 5 MB; upload to Cloudinary folder `medicine-reminder/dose-logs`, save HTTPS `secure_url` as `photoUrl`, retain permanently without TTL, and best-effort delete only for failed persistence/deduction compensation after upload. (7) Cloudinary SDK and multer are Human-selected bindings in the reviewed Architecture Profile; exact commands are listed there but have not been run specifically to validate these absent packages. (8) `.env.example` currently contains a non-empty `API_KEY` value; it must be replaced with a blank placeholder when an authorized implementation/config task updates that file; never copy or disclose its current value.
- **Material questions and disposition:** Fixed dose, duplicate behavior, image constraints, immutability, Cloudinary folder/HTTPS URL/permanent retention, descriptive `takenCount`/`totalPillsTaken`, timezone/date parameter, and unknown-medicine 404 are resolved by Human decision. The frozen medicine-inventory contract explicitly excludes daily schedule and doses-per-day, so this feature does not expose completion ratio or invent an expected count. Cloudinary/multer bindings and exact commands are present in the reviewed Architecture Profile; package installation and command execution remain downstream governed work. Plan/tests must cover the failure case where inventory commits deduction but reports failure; best-effort image deletion cannot roll back stock.
- **Consistency check:** The frozen inventory contract `alarm-occurrence-confirmation-v1` explicitly excludes schedule and number of doses per day. `medicine-inventory` Spec v0.1.2 exposes fixed dose and idempotent occurrence consumption, but no `dosesPerDay`; Context now aligns daily output to descriptive `takenCount` and `totalPillsTaken`, not a schedule-based completion ratio. The dose-log Human decisions retain duplicate response/conflict, Cloudinary folder, HTTPS URL and permanent retention without modifying the frozen inventory contract. `api-key-auth` READY supplies the protected `/api` boundary and ENG-02 contract. Architecture Profile has a Human-approved Cloudinary/multer binding proposal; packages remain absent pending a separately approved dependency task.

## Domain glossary

| Term | Nghĩa trong feature |
| :--- | :--- |
| Dose log | Bản ghi một lần uống thuốc được người dùng xác nhận |
| Medicine | Thuốc được quản lý bởi feature `medicine-inventory` |
| Alarm occurrence | Một lần phát sinh báo thức có định danh `alarmOccurrenceId` |
| Confirmation photo | Ảnh được gửi cùng lần uống để làm bằng chứng |
| `photoUrl` | HTTPS `secure_url` returned by Cloudinary for an image in `medicine-reminder/dose-logs`; retained permanently with the immutable log, without TTL |
| Daily summary | Valid intake log count and total fixed pills taken per medicine/date (`takenCount`, `totalPillsTaken`); not a schedule-completion ratio |

| Idempotency | Duplicate `alarmOccurrenceId` for the same medicine returns the original log without repeated upload or stock deduction; a different medicine conflicts with HTTP 409 |

## Business rules and state

1. Một dose log tham chiếu medicine và alarm occurrence xác định.
2. Mỗi occurrence chỉ trừ tồn một lần theo fixed `pillsPerDose` của medicine-inventory; request không được override số viên trừ.
3. Daily summary for each medicine contains `takenCount` (valid logs in that date) and `totalPillsTaken` (sum of each log's fixed `pillsPerDose`). These are descriptive totals only, not adherence/completion ratio against an expected schedule.
4. `takenAt` is recorded for intake; daily grouping uses `Asia/Ho_Chi_Minh` by default and GET accepts `date=YYYY-MM-DD`.
5. Unknown `medicineId` returns `404 Not Found`.
6. Exactly one JPEG, PNG or WebP image is required, maximum 5 MB; upload into Cloudinary folder `medicine-reminder/dose-logs`; `photoUrl` stores HTTPS `secure_url`.
7. The image is retained permanently with the immutable log and has no TTL; best-effort deletion is only for a just-uploaded image if MongoDB persistence or stock deduction fails.
8. Dose logs are immutable in MVP; edits and deletions are unsupported.
9. A duplicate `alarmOccurrenceId` for the same medicine returns HTTP 200 with the persisted log, without re-upload or second deduction; the same occurrence for another medicine returns HTTP 409.
10. Upload precedes MongoDB persistence; if persistence or deduction fails, best-effort cleanup by `public_id` runs and the API returns ENG-02 error. This is not a distributed transaction and cannot roll back a stock deduction already committed.
11. Error responses do not reveal credentials, Cloudinary secrets, stack traces or provider details.

## Stakeholders and constraints

- **Primary stakeholder:** Người dùng nội bộ theo dõi thuốc và người vận hành dịch vụ.
- **Decision maker:** Human project owner — Bin.
- **Technical input:** Human selected Express, TypeScript, Mongoose, Zod, Vitest, Cloudinary SDK and multer; endpoints are POST/GET under protected `/api`, with `x-api-key` and ENG-02 error contract. Express, TypeScript, Mongoose, Zod and Vitest already have approved profile bindings. Cloudinary SDK and multer still require profile entries with versions/evidence and approved verification commands before Plan/Tasks.
- **Security/privacy constraint:** Do not log or return API key/Cloudinary secrets; accept exactly one verified supported image under the 5 MB limit; do not expose Cloudinary provider details in errors. Cloudinary `secure_url` is retained permanently with the immutable dose log, without TTL; best-effort deletion is only for failed post-upload persistence/deduction compensation.

- **Architecture constraint:** Clean Architecture; HTTP/media adapter must not access DB directly; do not install or use a package until its Architecture Profile binding is approved.
- **Cross-feature constraint:** Preserve frozen `alarm-occurrence-confirmation-v1` semantics; no implicit change to inventory. Dose deduction uses the medicine's existing fixed `pillsPerDose`.
- **Runtime/configuration constraint:** Cloudinary secrets are runtime-only config; `.env.example` must contain blank placeholders. Existing `.env.example` currently has a non-empty `API_KEY`; do not copy or expose its value, and replace it only in an authorized implementation/config task.
- **Delivery constraint:** Dependency features `medicine-inventory` and `api-key-auth` are recorded `READY` in `.sdd/README.md`.

## Open questions and disposition

| Trùng `alarmOccurrenceId` với cùng `medicineId` thì sao? | resolved | Trả HTTP 200 với dose log đã lưu; không upload lại và không trừ tồn lần hai. |
| Trùng `alarmOccurrenceId` nhưng khác `medicineId` thì sao? | resolved | Trả HTTP 409 Conflict; không thực hiện upload hoặc trừ tồn mới. |
| Daily summary và timezone thế nào? | resolved | Trả `takenCount` và `totalPillsTaken` theo từng medicine, không chia cho `dosesPerDay` hay biểu diễn tỷ lệ hoàn thành. `totalPillsTaken` cộng fixed `pillsPerDose` của log hợp lệ. Ngày mặc định `Asia/Ho_Chi_Minh`; GET hỗ trợ `date=YYYY-MM-DD`. Frozen inventory contract loại trừ schedule/doses-per-day. |
| Medicine không tồn tại thì sao? | resolved | Trả `404 Not Found`; không upload ảnh hoặc ghi log/trừ tồn. |
| Ảnh nào, folder, URL và retention? | resolved | Bắt buộc đúng một JPEG/PNG/WebP, tối đa 5 MB; upload vào `medicine-reminder/dose-logs`; lưu HTTPS `secure_url` làm `photoUrl`; giữ vĩnh viễn không TTL theo log bất biến; best-effort delete chỉ cho compensation khi persist/trừ tồn lỗi sau upload. |
| Nếu Cloudinary upload thành công nhưng persist hoặc trừ tồn thất bại thì sao? | resolved with residual consistency boundary | Upload trước; gọi xóa best-effort bằng `public_id` nếu persist hoặc trừ tồn thất bại, trả lỗi ENG-02. Không tuyên bố transaction phân tán; Plan/test phải xét trường hợp inventory đã commit deduction nhưng báo lỗi. |
| Cloudinary SDK và multer đã được bind chưa? | blocking decision | Human yêu cầu bổ sung vào Architecture Profile; profile hiện chưa có binding/version/evidence/command. Cần cập nhật và Human review profile trước Plan/Tasks. |
| API thuộc `/api`, được API-key auth bảo vệ và dùng ENG-02? | resolved | Giữ boundary đã approve; error object tương thích `{ error_code, message, request_id, timestamp }`. |
| Placeholder Cloudinary trong `.env.example`? | approved assumption | Chỉ ghi tên biến với giá trị rỗng; không đưa secret thật vào source-controlled template. |


## Methodology Profile

- **Depth:** FORMAL
- **Rationale:** Feature kết hợp dữ liệu sức khỏe nhạy cảm, file upload external side effect, persistence, stock mutation/idempotency và public API contract; lỗi có thể làm sai lịch sử hoặc tồn kho hoặc lộ ảnh/secret.
- **Risk posture:** high
- **High-risk review route:** Human project owner review semantics trừ tồn/duplicate, media privacy/validation/lifecycle, external-service failure handling, daily progress contract, runtime secret handling và cross-feature contract trước Spec lock và execution; post-code security review trước delivery.
- **Unresolved-decision owner:** Human project owner — Bin.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Replaced the previously incompatible schedule-based `dosesPerDay` progress denominator with descriptive daily outputs aligned to the frozen inventory contract: `takenCount` and `totalPillsTaken`, where total pills use each medicine's fixed `pillsPerDose`. The change also records the explicit unknown-medicine 404 behavior.
- **Spec revision required:** no — `dose-log` has no existing Spec; the initial Spec must encode the revised daily summary. No change to the frozen inventory contract is requested.
- **Feature Lock boundary affected:** No Feature Lock yet; daily output is narrowed to descriptive counts and no schedule/completion ratio is added.
- **Material state-change classification:** shared/public API contract + business-data mutation + external side effect + permission/security/runtime configuration.
- **Downstream artifacts invalidated:** Prior Context approval and recommendation are invalidated; no dose-log Spec/Plan/Tasks/source/tests exist. The existing medicine-inventory contract remains unchanged.
- **Required trace, test, and sync actions:** Initial Spec must trace `takenCount`, `totalPillsTaken`, fixed-dose aggregation, date/timezone, 404 behavior, duplicate semantics and Cloudinary compensation. `/sdd-sync` is N/A unless a shared contract change is later authorized. Architecture Profile binding review is already recorded; package installation and command execution remain downstream governed work.
- **Review follow-up:** Human must review this revised Context with `/sdd-review --target=.sdd/features/dose-log/CONTEXT.md --status=APPROVED ...` before `/sdd-spec --feature=dose-log`.



## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/dose-log/CONTEXT.md` — revised daily summary aligned with the frozen medicine-inventory contract.
- **Recommendation:** Review and approve the revised Context. Use descriptive `takenCount` and `totalPillsTaken` only; do not add `dosesPerDay`, schedule semantics or a completion ratio to medicine-inventory. The initial dose-log Spec may proceed after Context approval and should preserve the frozen alarm-occurrence contract.
- **Evidence:** `.sdd/shared_context.md` frozen `alarm-occurrence-confirmation-v1` explicitly excludes schedule and doses-per-day. `medicine-inventory` Spec v0.1.2 contains fixed dose but no daily schedule field; implementation model similarly exposes fixed dose and no doses-per-day field. Human-directed Cloudinary/multer bindings are recorded in the Architecture Profile review.
- **Risks and assumptions:** `totalPillsTaken` is descriptive and reflects fixed-dose totals, not proof of adherence to an expected schedule. Best-effort Cloudinary cleanup cannot roll back a stock deduction already committed. `.env.example` has an existing non-empty `API_KEY` value; do not disclose/copy it and correct it only in an authorized config task.
- **Alternatives considered:** Do not expand the frozen inventory contract with a schedule field; align dose-log reporting to existing evidence with `takenCount` and fixed-dose `totalPillsTaken`.
- **Required human decision:** Review this revised Context via `/sdd-review --target=.sdd/features/dose-log/CONTEXT.md --status=APPROVED --reviewer="Bin" --decision="..." --follow-up="..."`.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt CONTEXT.md đã đồng bộ cho dose-log: dùng pillsPerDose cố định, giữ nguyên frozen contract medicine-inventory, daily summary trả về takenCount và totalPillsTaken (múi giờ Asia/Ho_Chi_Minh), ảnh upload Cloudinary folder medicine-reminder/dose-logs.
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-27T20:00:17+07:00
- **Follow-up:** /sdd-spec --feature=dose-log




