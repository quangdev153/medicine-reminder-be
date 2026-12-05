# Truy vết Yêu cầu — dose-log SPEC v0.2.0 (`alarmOccurrenceId` tuỳ chọn)

- **Tính năng / Đặc tả:** `dose-log`, SPEC v0.2.0 (`APPROVED & LOCKED` bởi Bin, 2026-12-02T22:25:03+07:00)
- **Phạm vi trace:** Phân tích tác động của thay đổi v0.1.0 → v0.2.0 (`alarmOccurrenceId` thành tuỳ chọn; `manual-<uuid>` do server sinh cho luồng "Uống ngay" thủ công), cùng việc làm mới toàn bộ RTM.
- **Xác thực hiện tại (2026-12-02T22:43):** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run` PASS (11 file, 84 kiểm thử).
- **Contract đóng băng:** `alarm-occurrence-confirmation-v1` v1.0.0 vẫn là `FROZEN` và không bị đụng tới; `/sdd-sync: N/A`.

## Phân tích Tác động Yêu cầu — thay đổi v0.2.0

| Bề mặt bị ảnh hưởng | Trạng thái | Bằng chứng |
| :--- | :--- | :--- |
| `src/interface/http/dose-log-schemas.ts` | ĐÃ CẬP NHẬT | `alarmOccurrenceId` được bọc trong `z.preprocess` chuẩn hoá chuỗi rỗng thành `undefined`, rồi `nonEmpty.optional()`. Khớp REQ-002 (bỏ trống hoặc chuỗi rỗng = không có). |
| `src/usecase/create-dose-log.ts` | ĐÃ KHỚP TỪ TRƯỚC | `input.alarmOccurrenceId?.trim() || \`manual-${randomUUID()}\`` (dòng 51) đã triển khai việc sinh key phía server và chuẩn hoá chuỗi rỗng; không thay đổi trong lượt này. |
| `tests/interface/http/dose-log-schemas.test.ts` | ĐÃ CẬP NHẬT | Bộ kiểm thử mới `createDoseLogSchema alarmOccurrenceId`: các trường hợp có truyền/bỏ trống/chuỗi rỗng (3 kiểm thử). |
| `tests/usecase/dose-log.test.ts` | ĐÃ CẬP NHẬT | Kiểm thử mới: sinh `manual-<uuid>` duy nhất khi bỏ trống (2 lần gọi, key khác nhau, không replay `occ-1`) và coi chuỗi rỗng như không có (2 kiểm thử). |
| `tests/interface/http/dose-log-routes.test.ts` | ĐÃ CẬP NHẬT | Khối tích hợp mới `dose-log manual intake flow`: controller thật + `CreateDoseLogUseCase` thật với double repository/media/inventory trong bộ nhớ. Khẳng định chấp nhận 200, `manual-<uuid>` được sinh, trừ kho inventory với key được sinh, chuỗi rỗng được chấp nhận như không có, và ba lần nhập thủ công liên tiếp cho ra ba key khác nhau. |
| PLAN.md / TASKS.md | ĐÃ ĐỒNG BỘ | Phần create-flow của PLAN được viết lại cho việc giải quyết occurrence; cả hai đều mang Change Impact Record v0.2.0; các review lịch sử được giữ lại như bằng chứng đã bị thay thế. |
| Contract inventory đóng băng | KHÔNG DRIFT | `deduct-medicine-dose.ts` và `confirm-medicine-taken.ts` không đổi; không thêm trường schedule/contract. |

Không còn trace hỏng nào cho thay đổi v0.2.0: schema, usecase và kiểm thử giờ đều thể hiện cùng ngữ nghĩa xử lý chuỗi rỗng.

## Ma trận truy vết yêu cầu

| Mã Yêu cầu | Phiên bản Spec | Thành phần Plan | Mã Nhiệm vụ | Vị trí Code (@ears) | Trạng thái Kiểm thử | Độ phủ/Tính nhất quán |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001 | v0.2.0 | Guard API-key + route dose-log | T005, T007 | `src/shared/app.ts`; `src/interface/http/api-key-auth-middleware.ts`; `src/interface/http/dose-log-routes.ts` | PASS (kiểm thử xác thực route) | ĐÃ PHỦ (không có kiểm thử runtime thật) |
| REQ-002 | v0.2.0 (MODIFIED) | Usecase create-dose-log + occurrence tuỳ chọn | T004, T005, T007 | `src/usecase/create-dose-log.ts:41`; `src/interface/http/dose-log-schemas.ts:5` | PASS (5 unit + 3 tích hợp HTTP) | ĐÃ PHỦ — luồng thủ công `manual-<uuid>` được kiểm thử ở mức schema, usecase và ranh giới HTTP |
| REQ-003 | v0.2.0 | Ranh giới Multer + trình kiểm tra hình ảnh | T003, T005 | `src/interface/http/dose-log-upload.ts` | PASS (kiểm thử upload + route) | ĐÃ PHỦ |
| REQ-004 | v0.2.0 | Tra cứu thuốc + trừ kho nội bộ | T001, T004 | `src/usecase/medicine-dose-reader.ts:12`; `src/usecase/deduct-medicine-dose.ts:21` | PASS | ĐÃ PHỦ |
| REQ-005 | v0.2.0 (MODIFIED) | Replay/xung đột occurrence + idempotency | T002, T004, T007 | `src/usecase/create-dose-log.ts:42,94` | PASS (replay, xung đột, trùng lặp không có log, race, luồng thủ công, key khác nhau) | ĐÃ PHỦ — request thủ công luôn tạo lần nhập mới theo spec |
| REQ-006 | v0.2.0 | Port media Cloudinary + compensation | T003, T004 | `src/usecase/dose-log-media.ts`; `src/usecase/create-dose-log.ts:43,100` | PASS (kiểm thử cleanup) | ĐÃ PHỦ |
| REQ-007 | v0.2.0 | Truy vấn lịch sử | T006 | `src/usecase/list-dose-logs.ts:6` | PASS | ĐÃ PHỦ |
| REQ-008 | v0.2.0 | Truy vấn tổng hợp theo ngày | T006 | `src/usecase/get-daily-dose-summary.ts:15` | PASS (timezone + ngày không hợp lệ) | ĐÃ PHỦ |
| REQ-009 | v0.2.0 | Mapping lỗi an toàn | T005 | `src/interface/http/error-mapper.ts`; `src/interface/http/dose-log-routes.ts` | PASS (kiểm thử mapper ở route) | ĐÃ PHỦ |
| NFR-001 | v0.2.0 | Điều phối occurrence | T004 | `src/usecase/create-dose-log.ts:45` | PASS (kiểm thử race/replay) | ĐÃ PHỦ (không có kiểm thử đồng thời trên Atlas thật) |
| NFR-002 | v0.2.0 | Nhất quán liều cố định | T004 | `src/usecase/create-dose-log.ts:46`; `src/usecase/deduct-medicine-dose.ts:22` | PASS | ĐÃ PHỦ |
| NFR-003 | v0.2.0 | Giới hạn xác thực upload | T003 | `src/interface/http/dose-log-upload.ts` | PASS | ĐÃ PHỦ |
| NFR-004 | v0.2.0 | Ngữ nghĩa ngày theo ngày | T006 | `src/usecase/get-daily-dose-summary.ts` | PASS | ĐÃ PHỦ |
| NFR-005 | v0.2.0 | Lưu trữ vĩnh viễn | T003 | Schema dose-log (không TTL); chỉ xoá trong nhánh cleanup | PASS (double media) | ĐÃ PHỦ (không có kiểm thử policy provider thật) |
| NFR-006 | v0.2.0 | Lỗi an toàn/secret | T005 | `src/interface/http/error-mapper.ts` | PASS | ĐÃ PHỦ |
| NFR-007 | v0.2.0 | Không tuyên bố tính nguyên tử phân tán | T004 | `src/usecase/create-dose-log.ts:47` | PASS (kiểm thử cleanup) | ĐÃ PHỦ |

## Phát hiện về tính nhất quán, khoảng trống và code mồ côi

- **Artifact lỗi thời:** Không còn. PLAN và TASKS được cập nhật cùng SPEC; báo cáo trace v0.1.0 đã bị thay thế (`.sdd/reviews/trace-dose-log-delivery.md`) có ghi chú phạm vi. Bằng chứng grant T005–T008 trước đây vẫn không sẵn có về mặt lịch sử như đã ghi — không thay đổi bởi trace này.
- **Code mồ côi:** Không. Mọi phương thức nghiệp vụ của usecase đều mang tham chiếu `@ears` hợp lệ. Không có `REQ-XXX` nào được tham chiếu trong code mà thiếu trong SPEC v0.2.0.
- **Yêu cầu chưa được truy vết:** Không. REQ-001–REQ-009 và NFR-001–NFR-007 đều ánh xạ tới thành phần, nhiệm vụ, code và kiểm thử.
- **Contract drift:** Không. Bản ghi `alarm-occurrence-confirmation-v1` còn nguyên và không bị thay đổi bởi thay đổi này.
- **Khoảng trống còn lại (không đổi so với trace bàn giao trước):** không có kiểm thử đồng thời/aggregation trên MongoDB Atlas thật, không có kiểm thử adapter Cloudinary thật, không có kiểm thử tích hợp persistence đã xác thực end-to-end. Đây là ranh giới của môi trường kiểm thử, không phải hồi quy của v0.2.0.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/reviews/trace-dose-log-spec-v0.2.0.md` — trace thay đổi `alarmOccurrenceId` tuỳ chọn của SPEC v0.2.0 và việc làm mới toàn bộ RTM.
- **Khuyến nghị:** Phê duyệt trace: thay đổi v0.2.0 được truy vết đầy đủ (schema + usecase + 5 kiểm thử mới, 81 pass), không có trace hỏng, không có code mồ côi, không có contract drift. Review được lưu tại đây hoàn tất bước theo dõi tiếp từ việc phê duyệt SPEC.
- **Bằng chứng:** Các lệnh chính xác PASS ngày 2026-12-02 (11 file, 84 kiểm thử); vị trí code và bộ kiểm thử liệt kê trong RTM ở trên; TASKS T007 được cập nhật với độ phủ luồng nhập thủ công.
- **Rủi ro và giả định:** Idempotency không bảo vệ các lần gửi thủ công theo thiết kế (mỗi lần bỏ trống tạo một lần nhập mới); hành vi Atlas/Cloudinary thật vẫn chưa được kiểm thử như trước.
- **Phương án thay thế đã cân nhắc:** Yêu cầu client tự sinh key cho luồng thủ công — bị từ chối trong review SPEC.
- **Quyết định con người cần đưa ra:** Ghi phân xử bằng `/sdd-review --target=.sdd/reviews/trace-dose-log-spec-v0.2.0.md --status=APPROVED --reviewer="Bin" --decision="..." --follow-up="..."`.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt báo cáo trace cho dose-log v0.2.0 với độ phủ tích hợp đầy đủ cho luồng nhập thủ công (84 kiểm thử pass)
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-12-02T22:46:42+07:00
- **Theo dõi tiếp:** Tiến hành kiểm thử E2E trên thiết bị thật và Tính năng 3 (alarm-schedule)
