# Đánh giá Bảo mật & Bàn giao Post-Code — dose-log T005–T008

## Phạm vi và kết quả đánh giá

- **Tính năng / Đặc tả:** `dose-log`, SPEC v0.1.0 (`APPROVED & LOCKED`).
- **Ranh giới thay đổi:** Các endpoint/composition HTTP được bảo vệ, các đường truy vấn lịch sử và tổng hợp theo ngày, xác thực upload và mapping lỗi của dose-log, chuẩn hoá phần trừ kho liều cố định, cùng kiểm thử trong `src/` và `tests/`.
- **Trạng thái đánh giá:** Chỉ là đánh giá của AI; Human Final Review đang chờ.
- **Contract đóng băng:** `alarm-occurrence-confirmation-v1` v1.0.0 vẫn là `FROZEN`, không đổi. `/sdd-sync: N/A`.

## Bằng chứng xác thực

Các lệnh chính xác đã duyệt được chạy trong worktree hiện tại và đều pass:

| Lệnh | Kết quả |
| :--- | :--- |
| `npx tsc --noEmit` | PASS |
| `npx eslint .` | PASS |
| `npx vitest run --passWithNoTests` | PASS — 8 file kiểm thử, 53 kiểm thử |

Kiểm thử dùng fake/double cục bộ và HTTP request. Không chạy kiểm thử tích hợp MongoDB Atlas hay Cloudinary thật.

## Đánh giá bảo mật và contract

- **Thứ tự xác thực:** `src/shared/app.ts` mount middleware API-key tại `/api` trước route `/api/dose-logs`; router dose-log chỉ đặt Multer trên handler POST. Kiểm thử route multipart chưa xác thực xác minh 401 và handler create không được gọi.
- **Ranh giới hình ảnh:** `src/interface/http/dose-log-upload.ts` giới hạn MIME ở JPEG/PNG/WebP, áp giới hạn 5 MB và một file của Multer, rồi kiểm tra cấu trúc container/chunk hoặc marker trước khi controller gọi use case create. Kiểm thử bao phủ signature sai/cắt cụt, cấu trúc tổng hợp được hỗ trợ, MIME không khớp và upload HTTP vượt giới hạn. Kiểm tra cấu trúc không phải bộ giải mã media đầy đủ và không thể chứng minh mọi hình ảnh được chấp nhận đều giải mã được hoàn toàn.
- **Chuẩn hoá định danh thuốc:** `src/usecase/deduct-medicine-dose.ts` trim `medicineId` một lần và dùng giá trị đã chuẩn hoá cho việc tiêu thụ occurrence và tra cứu repository. Một kiểm thử use-case bao phủ trường hợp có khoảng trắng bao quanh.
- **Lỗi ENG-02:** Lỗi route dose-log và mapper dùng chung phát ra đúng `error_code`, `message`, `request_id` và `timestamp`; thông điệp chung cố định được dùng cho lỗi bất ngờ. Kiểm thử xác minh các đường xác thực, validation, 404 và lỗi bất ngờ an toàn mà không phơi chi tiết provider giả lập.
- **Idempotency và liều cố định:** Occurrence cùng thuốc được replay mà không upload/trừ kho; thuốc khác thì xung đột; liều do lần trừ kho thành công trả về được lưu lại. Unit test bao phủ các nhánh này và nhánh phục hồi race unique-key bằng double duplicate-key. Không chạy kiểm thử race đồng thời trên Atlas.
- **Quyền riêng tư/lưu trữ:** Code không trả `public_id` của Cloudinary trong presenter API và không phơi thông điệp provider trong lỗi HTTP. Model không khai báo TTL; cấu hình lưu trữ Cloudinary thành công chưa được quan sát trên dịch vụ thật.

## Độ phủ yêu cầu và rủi ro còn lại

Xem `.sdd/reviews/trace-dose-log-delivery.md` cho RTM của REQ-001–REQ-009, NFR-001–NFR-007 và tiêu chí chấp nhận 1–13. Các kiểm tra cục bộ được ánh xạ và việc kiểm tra source hỗ trợ review implementation, nhưng không xác lập độ phủ tích hợp thật end-to-end.

Rủi ro và ranh giới còn lại:

1. **Không có tính nguyên tử phân tán:** Việc trừ kho có thể commit trước khi persistence DoseLog thất bại. Xoá Cloudinary là best-effort và không rollback một lần trừ tồn kho đã commit.
2. **Các vấn đề kiến trúc sẵn có ngoài ranh giới tính năng này:** Persistence thuốc dùng `Decimal128` của MongoDB trong khi domain/repository thuốc hiện có chuyển giá trị sang `number` của JavaScript; không có thiết kế lại độ chính xác ở đây. Dự án hiện có `connectMongo()` nhưng lần bàn giao này không thêm hay xác minh entrypoint khởi động ứng dụng gọi hàm đó.
3. **Không có kiểm thử dịch vụ thật:** Hành vi transaction, đồng thời unique-index và aggregation trên Atlas, cùng hành vi upload/delete/lưu trữ của Cloudinary chưa được thực thi với dịch vụ thật.
4. **Ranh giới xác thực hình ảnh:** Kiểm tra cấu trúc từ chối các cấu trúc container phổ biến bị sai/cắt cụt nhưng không phải bộ giải mã JPEG/PNG/WebP đầy đủ hay scanner an toàn nội dung.
5. **Khoảng trống kiểm thử:** Báo cáo trace ghi lại những tiêu chí chấp nhận ở trạng thái MỘT PHẦN vì bằng chứng dùng double hoặc kiểm tra source thay vì tích hợp end-to-end, gồm việc tạo/persist HTTP thành công, race unique-index thực tế, biên aggregation theo timezone của database và các tổ hợp nhiều file/không có side effect.
6. **Bản ghi thực thi:** Execution Record T004 đã lưu nêu rõ T005–T008 bị loại trừ. Không có task-specific execution grant, Action Record hay Execution Record `/add-execute` nào sau đó trong trạng thái TASKS được đánh giá. Báo cáo này ghi bằng chứng code và xác thực, không phải grant hay bản ghi uỷ quyền hồi tố.

## Sync và trace

- **`/sdd-trace`:** Đã lưu tại `.sdd/reviews/trace-dose-log-delivery.md`; Human Final Review của nó là `PENDING`.
- **`/sdd-sync`:** `N/A`; ID, version, trạng thái, quan hệ producer/consumer và ngữ nghĩa của contract đóng băng không bị thay đổi.
- **Tính nhất quán Plan/Spec:** Không có thay đổi ngữ nghĩa nào đối với Spec đã khoá hay contract đóng băng trong quá trình review này.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/reviews/post-code-dose-log-delivery.md` — post-code review bảo mật và bàn giao cho dose-log T005–T008.
- **Khuyến nghị:** Xem xét các phát hiện bảo mật, kết quả xác thực cục bộ, các mục trace MỘT PHẦN và rủi ro còn lại. Quyết định xem các ranh giới kiểm thử có chấp nhận được cho lần bàn giao này hay cần một nhiệm vụ kiểm thử tích hợp được duyệt riêng. Không coi báo cáo này là hoàn tất bằng chứng `/add-execute` còn thiếu.
- **Bằng chứng:** Ba lệnh chính xác PASS (8 file, 53 kiểm thử); source và kiểm thử liệt kê trong `.sdd/reviews/trace-dose-log-delivery.md`; bản ghi shared contract đóng băng trong `.sdd/shared_context.md`.
- **Rủi ro và giả định:** Không có kiểm thử Atlas/Cloudinary thật; việc commit inventory có thể xảy ra trước khi persistence DoseLog thất bại; sự lệch Decimal128/number và quyền sở hữu khởi động kết nối nằm ngoài ranh giới tính năng này.
- **Phương án thay thế đã cân nhắc:** Chấp nhận xác thực cục bộ hiện tại kèm các rủi ro tích hợp còn lại được nêu rõ, hoặc uỷ quyền thêm kiểm thử tích hợp và/hoặc các nhiệm vụ kiến trúc rộng hơn. Khuyến nghị này không tự quyết định việc chấp nhận phát hành thay con người.
- **Quyết định con người cần đưa ra:** Chủ dự án/chủ sở hữu contract là con người xem xét và lưu `APPROVED`, `REVISE` hoặc `REJECTED` qua `/sdd-review` cho báo cáo này và báo cáo trace liên kết.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt Post-Code Security & Delivery Review cho feature dose-log (tsc, eslint, vitest 8 files / 53 tests PASS; chấp nhận các residual risks đã ghi nhận)
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-12-01T09:11:15+07:00
- **Theo dõi tiếp:** COMPLETE
