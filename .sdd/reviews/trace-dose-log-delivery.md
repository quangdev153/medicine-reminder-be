# Truy vết Yêu cầu — Bàn giao dose-log T005–T008

> **Ghi chú phạm vi đã bị thay thế (2026-12-02):** SPEC v0.2.0 (DRAFT, đang chờ con người review) làm `alarmOccurrenceId` thành tuỳ chọn với `manual-<uuid>` do server sinh ra cho luồng nhập thuốc thủ công. Các dòng độ phủ REQ-002/REQ-005 bên dưới mô tả hành vi của SPEC v0.1.0 và đã lỗi thời đối với trường đó; chạy lại `/sdd-trace` sau khi review SPEC v0.2.0. Human Final Review đã ký ở cuối chỉ áp dụng cho trace v0.1.0.

- **Tính năng / Đặc tả:** `dose-log`, SPEC v0.1.0 (`APPROVED & LOCKED`)
- **Kế hoạch / Nhiệm vụ:** PLAN v0.1.0; bằng chứng implementation và xác thực T005–T008 được xem xét ngày 2026-12-01.
- **Phạm vi trace:** REQ-001–REQ-009, NFR-001–NFR-007, tiêu chí chấp nhận 1–13.
- **Xác thực hiện tại:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (8 file, 53 kiểm thử).
- **Ranh giới bằng chứng:** Kiểm thử tự động dùng fake ở mức use-case và HTTP request cục bộ trong test. Không có lời gọi MongoDB Atlas hay Cloudinary thật. Phần kiểm tra source được phân biệt với bằng chứng tích hợp runtime bên dưới.
- **Contract đóng băng:** `alarm-occurrence-confirmation-v1` v1.0.0 vẫn là `FROZEN`; không phát hiện thay đổi shared contract. `/sdd-sync: N/A`.

## Ma trận truy vết yêu cầu

| Yêu cầu | Thành phần kế hoạch | Nhiệm vụ | Vị trí code | Bằng chứng kiểm thử | Độ phủ / tính nhất quán |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-001 | Guard API-key + route dose-log | T005, T007 | `src/shared/app.ts`; `src/interface/http/api-key-auth-middleware.ts`; `src/interface/http/dose-log-routes.ts` | Kiểm thử multipart chưa xác thực và mount app trong `tests/interface/http/dose-log-routes.test.ts`; `tests/interface/http/api-key-auth-middleware.test.ts` | ĐÃ PHỦ cho thứ tự guard và phản hồi chưa xác thực trong môi trường test; không có kiểm thử runtime production. |
| REQ-002 | Use case create + adapter repository/media | T004, T005, T007 | `src/usecase/create-dose-log.ts`; `src/usecase/dose-log-repository.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/interface/http/dose-log-controller.ts` | `tests/usecase/dose-log.test.ts` happy-path cho input persistence và giá trị số viên cố định | MỘT PHẦN: hành vi use-case được kiểm thử bằng double; luồng đầy đủ HTTP→Cloudinary→Mongo persistence và phản hồi đã lưu trả về chưa được kiểm thử tích hợp. |
| REQ-003 | Multer và xác thực cấu trúc hình ảnh | T003, T005, T007 | `src/interface/http/dose-log-upload.ts`; `src/interface/http/dose-log-routes.ts` | `tests/interface/http/dose-log-upload.test.ts`; upload hình ảnh không hỗ trợ/sai cấu trúc và vượt giới hạn trong `tests/interface/http/dose-log-routes.test.ts` | MỘT PHẦN: signature được hỗ trợ, container bị cắt cụt và giới hạn kích thước đã có độ phủ; việc từ chối multipart nhiều file và mọi tổ hợp không có side effect chưa được khẳng định độc lập. |
| REQ-004 | Tra cứu thuốc và trừ liều cố định nội bộ | T001, T004, T007 | `src/usecase/medicine-dose-reader.ts`; `src/usecase/deduct-medicine-dose.ts`; `src/infra/dose-log-inventory-adapter.ts`; `src/usecase/create-dose-log.ts` | `tests/usecase/dose-log.test.ts` trường hợp thuốc không tồn tại trước upload và liều được phần trừ kho báo về; hồi quy xác nhận inventory trong `tests/medicine-inventory-usecases.test.ts` | ĐÃ PHỦ ở ranh giới use-case; hành vi transaction ở database chưa được thực thi với Atlas. |
| REQ-005 | Tra cứu occurrence, index duy nhất, idempotency inventory | T002, T004, T007 | `src/infra/mongodb/dose-log-model.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/usecase/create-dose-log.ts`; `src/usecase/deduct-medicine-dose.ts` | `tests/usecase/dose-log.test.ts` replay cùng thuốc, xung đột khác thuốc, trùng lặp nhưng không có log và race duplicate-key được mock | MỘT PHẦN: các nhánh được kiểm thử bằng double; race unique-index đồng thời thực tế với MongoDB chưa được kiểm thử. |
| REQ-006 | Adapter media Cloudinary + compensation | T003, T004, T007 | `src/usecase/dose-log-media.ts`; `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/usecase/create-dose-log.ts` | `tests/usecase/dose-log.test.ts` cleanup khi trừ kho/persistence thất bại và khi occurrence đã bị dùng nhưng không có log; kiểm thử làm sạch response ở route | MỘT PHẦN: lời gọi compensation và làm sạch được unit-test riêng; chưa có kiểm thử upload/delete qua provider thật hay kiểm thử lỗi end-to-end. |
| REQ-007 | Truy vấn lịch sử chỉ đọc | T006, T007 | `src/usecase/list-dose-logs.ts`; `src/usecase/dose-log-repository.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/interface/http/dose-log-controller.ts`; `src/interface/http/dose-log-routes.ts` | `tests/usecase/dose-log.test.ts` kiểm thử use-case liệt kê toàn bộ lịch sử và lọc theo thuốc | MỘT PHẦN: việc liệt kê ở use-case đã được kiểm thử; truy vấn Mongoose, tuần tự hoá response và việc không có endpoint mutation chưa có kiểm thử tích hợp trực tiếp. |
| REQ-008 | Truy vấn tổng hợp theo ngày và ngày cục bộ nghiêm ngặt | T006, T007 | `src/usecase/get-daily-dose-summary.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; `src/interface/http/dose-log-schemas.ts`; `src/interface/http/dose-log-controller.ts` | `tests/usecase/dose-log.test.ts` tham số timezone/ngày mặc định/ngày không hợp lệ; `tests/interface/http/dose-log-schemas.test.ts` ngày lịch hợp lệ/không hợp lệ ở chế độ nghiêm ngặt | MỘT PHẦN: hành vi schema/use-case đã có độ phủ; aggregation `$dateToString` của MongoDB và bản ghi biên thật chưa được thực thi với Atlas. |
| REQ-009 | Mapping lỗi HTTP an toàn | T005, T007 | `src/interface/http/dose-log-routes.ts`; `src/interface/http/error-mapper.ts`; `src/interface/http/api-key-auth-middleware.ts` | `tests/interface/http/dose-log-routes.test.ts` envelope xác thực, mapping 404, làm sạch lỗi bất ngờ và lỗi validation; kiểm thử middleware API-key | ĐÃ PHỦ cho các đường request/lỗi đã thực thi; không có lỗi provider thật nào được gọi. |

## Truy vết yêu cầu phi chức năng

| Yêu cầu | Bằng chứng code | Bằng chứng kiểm thử | Độ phủ / phần còn lại |
| :--- | :--- | :--- | :--- |
| NFR-001 — hiệu ứng tồn kho idempotent | Index `alarmOccurrenceId` duy nhất trong `src/infra/mongodb/dose-log-model.ts`; các nhánh replay/race trong `src/usecase/create-dose-log.ts`; trừ kho idempotent trong `src/usecase/deduct-medicine-dose.ts` | Replay cùng occurrence và race duplicate-key được mock trong `tests/usecase/dose-log.test.ts`; hồi quy xác nhận đóng băng trong `tests/medicine-inventory-usecases.test.ts` | MỘT PHẦN: tính đồng thời ở mức database và hành vi transaction trên Atlas chưa được kiểm thử. |
| NFR-002 — nhất quán liều cố định | Lần trừ kho thành công trả về `pillsDeducted`; phần create lưu đúng giá trị được trả về đó trong `src/usecase/create-dose-log.ts` | Số lượng trả về cố định, ranh giới đổi liều trong lúc upload và hành vi trùng lặp của phần trừ kho trong `tests/usecase/dose-log.test.ts` | ĐÃ PHỦ ở ranh giới use-case; không có kiểm thử retry transaction thật. |
| NFR-003 — giới hạn hình ảnh | Giới hạn `fileSize` và `files` của Multer cùng xác thực định dạng/cấu trúc trong `src/interface/http/dose-log-upload.ts` | `tests/interface/http/dose-log-upload.test.ts`; request quá cỡ, MIME/nội dung không hợp lệ trong kiểm thử route | MỘT PHẦN: giới hạn một file của Multer được xác minh từ source nhưng request nhiều file và các khẳng định không có side effect chưa được kiểm thử trực tiếp. |
| NFR-004 — ngữ nghĩa ngày theo ngày | Phân tích ngày nghiêm ngặt trong `src/interface/http/dose-log-schemas.ts` và `src/usecase/get-daily-dose-summary.ts`; aggregation Mongo có nhận biết timezone trong `src/infra/mongodb/mongoose-dose-log-repository.ts` | Kiểm thử unit/schema xác thực ngày và timezone được yêu cầu | MỘT PHẦN: hành vi biên của aggregation vẫn chưa được xác minh với một instance MongoDB. |
| NFR-005 — lưu trữ hình ảnh vĩnh viễn | Schema dose-log không định nghĩa TTL; xoá Cloudinary chỉ được gọi trong các nhánh compensation khi lỗi | Hành vi cleanup được kiểm thử bằng double media | MỘT PHẦN: không có kiểm thử hành vi policy/lưu trữ của provider thật; không có kiểm thử khẳng định không có index TTL. |
| NFR-006 — lỗi an toàn và xử lý secret | Mapper ở route/shared dùng thông điệp cố định và bốn trường ENG-02; adapter Cloudinary không phơi lỗi provider qua HTTP | Chuỗi chi tiết provider giả lập được kiểm tra là không xuất hiện trong phản hồi lỗi nội bộ; envelope auth và 404 được kiểm tra | ĐÃ PHỦ cho hành vi mapper đã kiểm thử; không có lời gọi secret/provider thật. |
| NFR-007 — không tuyên bố tính nguyên tử phân tán | Comment về cleanup best-effort và luồng compensation trong `src/usecase/create-dose-log.ts`; không triển khai transaction liên dịch vụ | Cleanup khi trừ kho/persistence thất bại đã được kiểm thử | MỘT PHẦN: kiểm thử không chứng minh được việc Atlas commit rồi DoseLog lỗi sau đó; đây là rủi ro nhất quán còn lại, không phải bảo đảm rollback. |

## Truy vết tiêu chí chấp nhận

| AC | Bằng chứng code / kiểm thử | Kết quả |
| :--- | :--- | :--- |
| 1. POST đã xác thực lưu log bất biến đầy đủ | `src/interface/http/dose-log-controller.ts`; `src/usecase/create-dose-log.ts`; happy path trong `tests/usecase/dose-log.test.ts` | MỘT PHẦN — đường use-case ở mức unit, không phải kiểm thử tích hợp persistence đã xác thực đầy đủ. |
| 2. Client không thể ghi đè liều cố định | `src/usecase/deduct-medicine-dose.ts`; `src/usecase/create-dose-log.ts`; kiểm thử liều cố định trong `tests/usecase/dose-log.test.ts` | ĐÃ PHỦ ở ranh giới use-case. |
| 3. Đúng một hình ảnh được hỗ trợ ≤5 MB; input không hợp lệ không có side effect | `src/interface/http/dose-log-upload.ts`; kiểm thử upload và route | MỘT PHẦN — đã có độ phủ về giới hạn và sai định dạng/sai kiểu; tổ hợp nhiều file và mọi tổ hợp side effect của input không hợp lệ chưa được kiểm thử. |
| 4. Folder Cloudinary, URL HTTPS và lưu trữ vĩnh viễn | `src/infra/cloudinary/cloudinary-dose-log-media.ts`; `src/infra/mongodb/dose-log-model.ts` | MỘT PHẦN — xác minh từ source; không có kiểm thử adapter/tích hợp Cloudinary. |
| 5. Trùng lặp cùng thuốc trả về bản ghi gốc mà không upload/trừ kho | `src/usecase/create-dose-log.ts`; kiểm thử cùng thuốc với thời gian/hình ảnh khác | ĐÃ PHỦ bằng kiểm thử use-case. |
| 6. Trùng lặp khác thuốc trả 409 mà không có side effect | `src/usecase/create-dose-log.ts`; kiểm thử trùng lặp khác thuốc | ĐÃ PHỦ ở ranh giới use-case; 409 ở mức route chưa được khẳng định riêng. |
| 7. Thuốc không tồn tại trả 404 trước upload/log/trừ kho | `src/usecase/create-dose-log.ts`; kiểm thử use-case thuốc không tồn tại; kiểm thử mapping 404 ở route | ĐÃ PHỦ qua kiểm thử use-case và mapper. |
| 8. Lỗi persistence/trừ kho dọn ảnh best-effort và trả lỗi an toàn | `src/usecase/create-dose-log.ts`; kiểm thử compensation; kiểm thử làm sạch lỗi ở route | MỘT PHẦN — các nhánh thành phần được kiểm thử riêng, không phải như một tích hợp HTTP-tới-provider/persistence. |
| 9. Lịch sử trả về log đã lưu và không có endpoint mutation | `src/usecase/list-dose-logs.ts`; route/controller GET | MỘT PHẦN — use case truy vấn danh sách đã được kiểm thử; phép chiếu response và việc vắng mặt bề mặt route chỉ được xác minh từ source. |
| 10. Tổng hợp theo ngày cho từng thuốc dùng ngày lịch HCMC và không có tỷ lệ lịch uống | `src/usecase/get-daily-dose-summary.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts`; kiểm thử summary | MỘT PHẦN — việc chọn timezone và shape summary được kiểm thử bằng repository giả; aggregate chưa chạy với MongoDB. |
| 11. Ngày không hợp lệ bị từ chối, không dùng giá trị mặc định | `src/interface/http/dose-log-schemas.ts`; kiểm thử schema của use-case | ĐÃ PHỦ cho xác thực schema/use-case; phản hồi ngày không hợp lệ ở mức route chưa được thực thi end-to-end. |
| 12. Đúng các trường lỗi an toàn, không có secret/chi tiết provider | `src/interface/http/dose-log-routes.ts`; `src/interface/http/error-mapper.ts`; kiểm thử route | ĐÃ PHỦ cho auth, 404 và mô phỏng chi tiết provider chung; chưa kiểm với provider thật. |
| 13. Contract occurrence đóng băng không đổi; không có trường lịch uống | `.sdd/shared_context.md`; `src/usecase/confirm-medicine-taken.ts`; không có trường lịch uống trong DTO/model dose-log; kiểm thử hồi quy xác nhận | ĐÃ PHỦ qua kiểm tra contract/source và kiểm thử hồi quy shape kết quả; `/sdd-sync: N/A`. |

## Phát hiện về tính nhất quán và bàn giao

- SPEC v0.1.0 đã khoá. Các mapping trong Plan cho REQ-001–REQ-009 và NFR-001–NFR-007 khớp với implementation được kiểm tra; không phát hiện lệch ngữ nghĩa Spec/Plan.
- `alarm-occurrence-confirmation-v1` v1.0.0 có ID, version, trạng thái đóng băng, producer, consumer, owner và ngữ nghĩa tương thích được ghi trong `.sdd/shared_context.md`. Implementation tiếp tục ánh xạ kết quả xác nhận hiện có mà không đổi shape công khai của nó. Không phát hiện contract drift.
- TASKS ghi T001–T004 là hoàn tất, nhưng Execution Record T004 đã lưu nói rõ T005–T008 bị loại trừ và không có Execution Record hay task grant T005–T008 nào sau đó. Chỉ thị hiện tại của con người uỷ quyền cho các artifact audit này; chỉ thị đó không cung cấp và không tạo hồi tố bằng chứng grant `/add-execute`. Không được trình bày một grant như thể đã được quan sát.
- Các thay đổi code và cả ba lệnh xác thực đã được kiểm tra lại ngày 2026-12-01. Việc kiểm tra lại xác lập trạng thái type/lint/test hiện tại, không phải kết quả tích hợp MongoDB/Cloudinary thật.
- Các khoảng trống độ phủ được liệt kê là MỘT PHẦN ở trên. Cụ thể, chưa chạy kiểm thử đồng thời/aggregation trên Atlas, kiểm thử adapter Cloudinary, tích hợp POST thành công đã xác thực hay kiểm thử request nhiều file.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/reviews/trace-dose-log-delivery.md` — trace của dose-log T005–T008 đối chiếu SPEC v0.1.0.
- **Khuyến nghị:** Xem xét và phân xử các mục độ phủ MỘT PHẦN trước khi tuyên bố đã phủ đầy đủ tiêu chí chấp nhận. Implementation hiện có và các kiểm tra chính xác đều pass, nhưng bằng chứng dựa trên unit/double không chứng minh được hành vi transaction/index trên Atlas thật hay hành vi upload/delete của Cloudinary. Xác nhận xem các ranh giới kiểm thử còn lại này có chấp nhận được cho lần bàn giao này hay cần một nhiệm vụ kiểm thử tiếp theo đã được duyệt. Giữ bằng chứng grant thực thi T005–T008 ở trạng thái không sẵn có trừ khi workflow thực thi được uỷ quyền cung cấp.
- **Bằng chứng:** Spec đã khoá, Plan/định nghĩa nhiệm vụ đã duyệt, các đường source và test được kiểm tra liệt kê ở trên, bản ghi shared contract đóng băng và kết quả lệnh hiện tại.
- **Rủi ro và giả định:** Không có kiểm thử Atlas hay Cloudinary thật; hành vi unique-index đồng thời thực tế, hành vi biên của aggregation và tính nhất quán sau commit/lỗi persistence vẫn chưa được xác minh. Việc trừ kho có thể commit trước khi persistence DoseLog thất bại; cleanup Cloudinary best-effort không thể đảo ngược điều đó.
- **Phương án thay thế đã cân nhắc:** Chỉ coi kiểm tra source/unit test là đủ cho xác thực implementation cục bộ; hoặc tạo một nhiệm vụ kiểm thử tích hợp được duyệt riêng cho Atlas/Cloudinary. Báo cáo này không tự thay con người quyết định mức chấp nhận rủi ro sản phẩm/phát hành.
- **Quyết định con người cần đưa ra:** Xem trace và độ phủ kiểm thử còn lại; ghi `APPROVED`, `REVISE` hoặc `REJECTED` cho báo cáo này bằng `/sdd-review`. Không đánh dấu độ phủ hay T005–T008 là đã duyệt chỉ dựa vào khuyến nghị này.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt Trace Report tổng thể cho T005–T008; xác nhận phủ đủ REQ-001..009, NFR-001..007, 13 acceptance criteria và /sdd-sync: N/A
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-12-01T09:04:03+07:00
- **Theo dõi tiếp:** COMPLETE
