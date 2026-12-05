# Đặc tả — medicine-inventory

- Phiên bản: 1.0.0
- Trạng thái: DRAFT
- Tính năng: `medicine-inventory`
- Ngữ cảnh: `.sdd/features/medicine-inventory/CONTEXT.md`
- Hồ sơ kiến trúc: `.sdd/architecture-profile.md` (Phiên bản 1.1.0, phần mở rộng `PENDING HUMAN REVIEW`; các phê duyệt baseline được giữ làm lịch sử)
- Độ sâu phương pháp: FORMAL
- Mức rủi ro: cao
- Người ra quyết định: Chủ dự án (Human) — Bin
- Lộ trình đánh giá rủi ro cao: đánh giá của con người đối với bất biến số lượng, idempotency/contract liên feature, vòng đời persistence và ranh giới nội bộ không đăng nhập trước khi thực thi kỹ thuật.

## 1. Ngữ cảnh & Mục tiêu

Tính năng quản lý danh sách thuốc, ảnh minh họa và tồn kho dùng chung trên một instance. Người dùng tạo thuốc bằng tên hoặc ảnh; AI chỉ gợi ý tên/hàm lượng đọc rõ trên nhãn. Các workflow tồn kho, alarm occurrence, cảnh báo số lượng bằng 0 và vòng đời thùng rác giữ nguyên.
Tính năng không sở hữu lịch báo thức, số lần/ngày hoặc notification. Báo thức cung cấp `alarm-occurrence-id` cho mỗi lần phát sinh; inventory xử lý xác nhận đã uống dựa trên định danh này.

## 2. Tác nhân & Vai trò

- **Một người dùng nội bộ duy nhất:** Tạo, xem, cập nhật, bổ sung tồn, xác nhận đã uống, Xóa/Ngưng uống và khôi phục thuốc.
- **Tính năng báo thức:** Cung cấp `alarm-occurrence-id`, tham chiếu thuốc và ngữ cảnh liều cần thiết cho confirm-taken. Tính năng báo thức không thuộc phạm vi triển khai của Đặc tả này.
- **Bất kỳ bên gọi API nào trong instance nội bộ:** Đều thấy cùng một inventory toàn cục. Phạm vi hiện tại không phân biệt người dùng/thiết bị và không yêu cầu đăng nhập.
- **Hệ thống:** Duy trì bất biến số lượng không âm, idempotency theo alarm occurrence và trạng thái active/trash.
Ranh giới API-key của tính năng api-key-auth bảo vệ instance; không có danh tính người dùng hoặc phân vùng. Triển khai công khai vẫn được hoãn lại.

## 3. Yêu cầu chức năng

### Hồ sơ thuốc và đơn vị

**REQ-001 — Tạo thuốc**
- KHI tạo thuốc, hệ thống PHẢI yêu cầu số lượng ban đầu, đơn vị, liều cố định và tối thiểu một tên đã trim không rỗng HOẶC ảnh hợp lệ; tên CÓ THỂ là null.
- Request `application/json` legacy chỉ có tên PHẢI tiếp tục được hỗ trợ. Tạo bằng multipart PHẢI nhận các trường text `name` (tùy chọn), `quantity`, `unit`, `dose` và một file `photo` tùy chọn.
- Số lượng ban đầu CÓ THỂ là `0`; một thuốc active có số lượng ban đầu `0` PHẢI được tạo và hiển thị cảnh báo đỏ theo REQ-003.
- Liều cố định PHẢI lớn hơn `0`.
- Đơn vị PHẢI là một trong `viên`, `gói`, `ml`, hoặc `tuýp`.
- Số lượng và liều PHẢI hỗ trợ giá trị thập phân bao gồm `0.5`, PHẢI không âm, và PHẢI dùng cùng một đơn vị cho một thuốc.

**REQ-002 — Từ chối số lượng thuốc không hợp lệ**
- NẾU số lượng ban đầu âm, sai định dạng, không hữu hạn hoặc không vượt qua validation thập phân đã phê duyệt, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG tạo hoặc thay đổi bản ghi thuốc.
- NẾU cả tên đã trim và ảnh hợp lệ đều vắng mặt, THÌ hệ thống PHẢI trả `400 Bad Request` với ENG-02 và PHẢI KHÔNG upload hoặc lưu.
- NẾU liều bằng không, âm, sai định dạng, không hữu hạn hoặc không vượt qua validation thập phân đã phê duyệt, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG tạo hoặc thay đổi bản ghi thuốc.
- NẾU cả tên và ảnh đều vắng mặt/rỗng, hoặc đơn vị không thuộc danh sách cho phép, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG tạo hoặc thay đổi bản ghi thuốc.
- Số lượng ban đầu `0` PHẢI KHÔNG bị từ chối; đây là trạng thái khởi đầu hợp lệ và PHẢI tạo cảnh báo đỏ trong REQ-003.

**REQ-003 — Liệt kê thuốc active**
- Hệ thống PHẢI trả tất cả thuốc không nằm trong thùng rác, bao gồm thuốc có số lượng `0`.
- TRONG KHI một thuốc active có số lượng `0`, hệ thống PHẢI hiển thị trạng thái cảnh báo đỏ cho biết cần cập nhật số lượng.
- Cảnh báo đỏ PHẢI cũng áp dụng khi thuốc được tạo với số lượng ban đầu `0`.

**REQ-004 — Bổ sung tồn kho lũy kế**
- KHI một số lượng dương hợp lệ được thêm vào thuốc active, hệ thống PHẢI tăng số lượng hiện có thêm đúng số lượng được thêm mà không thay thế số lượng hiện có.
- NẾU số lượng được thêm âm, bằng không, sai định dạng, không hữu hạn hoặc không tương thích với đơn vị của thuốc, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI giữ nguyên số lượng hiện có.

**REQ-005 — Cập nhật metadata thuốc**
- KHI cập nhật metadata của thuốc active, hệ thống PHẢI giữ nguyên PATCH DTO hiện có, yêu cầu tên không rỗng, đơn vị hợp lệ và liều dương; việc cho phép tên null khi tạo không bổ sung hành vi PATCH tên-null hoặc thay thế ảnh.
- Hệ thống PHẢI KHÔNG quản lý ngày hết hạn trong tính năng này.
- NẾU một cập nhật chứa tên không hợp lệ, đơn vị không hợp lệ, liều bằng không hoặc âm, hoặc metadata số lượng không tương thích, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI giữ nguyên bản ghi hiện có.

### Xác nhận đã uống và trừ tồn kho

**REQ-006 — Trừ tồn cho một alarm occurrence hợp lệ**
- KHI hệ thống nhận một xác nhận “Đã uống” hợp lệ chứa tham chiếu thuốc và `alarm-occurrence-id` duy nhất, THÌ hệ thống PHẢI giảm số lượng thuốc đúng bằng liều cố định cho lần uống đó.
- Số lượng kết quả PHẢI là `max(0, số lượng hiện tại - liều)` và PHẢI không bao giờ âm.
- NẾU tham chiếu thuốc không tồn tại, alarm occurrence sai định dạng, hoặc ngữ cảnh liều/đơn vị không hợp lệ, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG thay đổi inventory.

**REQ-007 — Xác nhận trùng lặp idempotent**
- KHI hệ thống nhận xác nhận “Đã uống” lần thứ hai hoặc muộn hơn với cùng `alarm-occurrence-id`, THÌ hệ thống PHẢI trả thành công và PHẢI KHÔNG trừ tồn lần nữa.
- Bản ghi idempotency PHẢI phân biệt các alarm occurrence khác nhau ngay cả khi chúng tham chiếu cùng một thuốc.
- NẾU `alarm-occurrence-id` bị thiếu hoặc không thể xác định một occurrence, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG thay đổi inventory.

**REQ-008 — Xác nhận khi tồn kho không đủ**
- KHI một alarm occurrence mới hợp lệ được xác nhận và số lượng hiện tại thấp hơn liều cố định, THÌ hệ thống PHẢI chấp nhận xác nhận, đặt số lượng về `0`, và hiển thị cảnh báo đỏ yêu cầu người dùng cập nhật số lượng.
- KHI số lượng hiện tại đã là `0` và một alarm occurrence mới hợp lệ được xác nhận, THÌ hệ thống PHẢI chấp nhận xác nhận, giữ số lượng ở `0`, và hiển thị cảnh báo đỏ.
- Hệ thống PHẢI không bao giờ cho phép thao tác này tạo ra số lượng âm.

### Vòng đời thùng rác

**REQ-009 — Chuyển thuốc vào thùng rác**
- KHI người dùng chủ động Xóa/Ngưng uống một thuốc active, THÌ hệ thống PHẢI chuyển thuốc vào thùng rác trong khi giữ nguyên tên, số lượng, đơn vị và liều.
- Hệ thống PHẢI KHÔNG chuyển một thuốc active vào thùng rác chỉ vì số lượng là `0`.
- NẾU thuốc không tồn tại hoặc đã nằm trong thùng rác, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG tạo lần chuyển thùng rác thứ hai.

**REQ-010 — Xem và khôi phục thuốc trong thùng rác**
- Hệ thống PHẢI cho phép người dùng xem các thuốc trong thùng rác.
- KHI người dùng khôi phục một thuốc trong thùng rác, THÌ hệ thống PHẢI đưa thuốc trở lại danh sách active với tên, số lượng, đơn vị và liều đã giữ nguyên.
- Hệ thống PHẢI KHÔNG cho phép chỉnh sửa thuốc khi thuốc đang nằm trong thùng rác.
- Việc khôi phục một thuốc trùng tên với một thuốc active hoặc thuốc khác trong thùng rác PHẢI được cho phép; người dùng phân biệt các bản ghi bằng hình ảnh.
- NẾU thuốc trong thùng rác được yêu cầu không tồn tại, THÌ hệ thống PHẢI trả `400 Bad Request` và PHẢI KHÔNG thay đổi inventory.

**REQ-011 — Hiển thị toàn cục theo instance**
- Hệ thống PHẢI cung cấp một inventory dùng chung cho instance nội bộ.
- Hệ thống PHẢI KHÔNG phân vùng inventory theo người dùng hoặc thiết bị trong tính năng này.
- Cổng API-key hiện có PHẢI được giữ; tài khoản người dùng, triển khai công khai và tách biệt đa người dùng vẫn được hoãn lại.

### Ảnh & Trích xuất AI

**REQ-012 — Ảnh tùy chọn và tạo tương thích**
- KHI tạo thuốc bằng JSON có tên hoặc multipart có tên và/hoặc ảnh, hệ thống PHẢI chấp nhận cả hai hình thức và số lượng/liều dạng số trong multipart mà không thay đổi bất biến số lượng/đơn vị/liều.
- KHI trả về thuốc, hệ thống PHẢI bao gồm tên nullable và photoUrl và PHẢI loại trừ photoPublicId.
- KHI đọc các bản ghi legacy không có trường ảnh, hệ thống PHẢI phân giải các trường đó thành null.

**REQ-013 — Đầu vào ảnh được bảo vệ và giới hạn**
- KHI yêu cầu upload, hệ thống PHẢI xác thực x-api-key trước khi parse multipart và xử lý handler.
- NẾU ảnh được cung cấp không vượt qua validation MIME/cấu trúc JPEG/PNG/WebP hoặc vượt quá 5 MB, THÌ hệ thống PHẢI trả 400 an toàn trước khi lưu trữ hoặc gọi AI.
- KHI trích xuất tên, hệ thống PHẢI yêu cầu đúng một ảnh; thao tác tạo CÓ THỂ bỏ qua ảnh khi đã có tên.

**REQ-014 — Lưu trữ ảnh và bù trừ**
- KHI thao tác tạo bao gồm ảnh, hệ thống PHẢI upload lên medicine-reminder/medicines và lưu HTTPS photoUrl cùng photoPublicId nội bộ.
- NẾU việc lưu thất bại sau khi upload, THÌ hệ thống PHẢI nỗ lực tối đa xóa chỉ đối tượng mới, không tuyên bố tính nguyên tử phân tán.

**REQ-015 — Gợi ý tên hiển thị**
- KHI yêu cầu trích xuất từ ảnh hợp lệ, hệ thống PHẢI trả 200 `{ suggestedName: string | null }` mà không upload Cloudinary hoặc ghi DB.
- KHI văn bản trong ảnh đọc rõ ràng, bộ trích xuất PHẢI chỉ yêu cầu tên/hàm lượng thuốc in trên nhãn, không đoán, trim kết quả và ánh xạ tên rỗng hoặc dài hơn 120 ký tự thành null.

**REQ-016 — AI an toàn khi lỗi**
- NẾU thiếu cấu hình, lỗi nhà cung cấp/mạng/hạn mức, timeout hoặc JSON không hợp lệ xảy ra, THÌ hệ thống PHẢI fallback về null với cảnh báo cố định an toàn.
- KHI request AI vượt quá 7 giây, hệ thống PHẢI hủy request và fallback về null; điều này không giới hạn tổng độ trễ multipart/mạng.

## 4. Yêu cầu phi chức năng

- **NFR-001 — Bất biến số lượng:** Ở mọi trạng thái quan sát được, số lượng của mỗi thuốc PHẢI lớn hơn hoặc bằng `0`.
- **NFR-002 — Bất biến idempotency:** Với mỗi `alarm-occurrence-id`, tối đa một lần trừ tồn thành công PHẢI được áp dụng. Xác nhận trùng lặp PHẢI an toàn và thành công mà không trừ lần hai.
- **NFR-003 — Nhất quán đơn vị:** Việc cộng số lượng và trừ liều PHẢI không kết hợp các đơn vị không tương thích. Đặc tả này không định nghĩa chuyển đổi ngầm giữa `viên`, `gói`, `ml` và `tuýp`.
- **NFR-004 — An toàn lỗi:** Response `400 Bad Request` PHẢI không lộ stack trace, secret, thông tin xác thực hoặc chi tiết nhà cung cấp/driver.
- **NFR-005 — Ranh giới nội bộ:** Lần giao hàng đầu tiên nhắm tới một instance nội bộ và một inventory dùng chung. Xác thực API-key hiện có được giữ; phơi bày công khai và tách biệt đa người dùng được hoãn lại.
- **NFR-006 — Hiệu năng/đồng thời:** Các ngưỡng thông lượng, retry và đồng thời chung vẫn được hoãn lại. REQ-016 chỉ bổ sung rõ ràng timeout 7 giây cho lời gọi AI; idempotency của REQ-007/NFR-002 vẫn bắt buộc.
- **NFR-007 — Kiểm toán:** Lịch sử kiểm toán phức tạp nằm ngoài phạm vi giao hàng nội bộ. Điều này không miễn trừ các yêu cầu đánh giá an toàn, secret hay thay đổi trạng thái vật chất.
- **NFR-008 — Ranh giới ảnh/quyền riêng tư:** Response lỗi và DTO thuốc PHẢI loại trừ secret, chi tiết nhà cung cấp và photoPublicId. Xác thực API-key PHẢI diễn ra trước khi parse upload.
- **NFR-009 — Cô lập tác động phụ của AI:** Trích xuất tên PHẢI không ghi dữ liệu thuốc hoặc upload lên Cloudinary; gợi ý là văn bản hiển thị không đáng tin cậy, không phải lời khuyên y tế.
- **NFR-010 — Chống hồi quy:** Các thay đổi image helper/media PHẢI giữ nguyên hành vi dose-log và ngữ nghĩa frozen alarm-occurrence-confirmation-v1; mọi test nhà cung cấp PHẢI mock SDK bên ngoài.

## 5. Mô hình dữ liệu

Chỉ các bản ghi khái niệm, không phụ thuộc công nghệ. ORM decorator, schema framework và kiểu dữ liệu đặc thù database được hoãn lại cho Kế hoạch đã phê duyệt.

### Medicine

- `medicine-id`: định danh bản ghi ổn định.
- `name`: tên hiển thị thuốc đã trim hoặc null.
- `photoUrl`: URL ảnh HTTPS hoặc null; tên HOẶC photoUrl phải tồn tại.
- `photoPublicId`: định danh vận hành nullable tùy chọn, chỉ dùng nội bộ; không bao giờ xuất hiện trong HTTP DTO. Các trường ảnh legacy bị thiếu được đọc là null.
- `quantity`: số lượng thập phân không âm hiện tại.
- `unit`: một trong `viên`, `gói`, `ml`, `tuýp`.
- `dose`: liều thập phân dương cố định cho mỗi lần uống, dùng cùng đơn vị với `quantity`.
- `state`: `active` hoặc `trash`.
- `created-at`, `updated-at`: timestamp nếu thiết kế persistence đã phê duyệt yêu cầu; cách biểu diễn được hoãn lại.

### Tiêu thụ alarm occurrence

- `alarm-occurrence-id`: định danh duy nhất cho một alarm occurrence, dùng làm khóa idempotency.
- `medicine-id`: tham chiếu thuốc.
- `consumption-state`: ghi nhận occurrence đã được áp dụng hay chưa.
- `processed-at`: timestamp xử lý tùy chọn; cách biểu diễn được hoãn lại.

### Bất biến và chuyển trạng thái

- `active(quantity >= 0)` → `active(quantity + added-quantity)` khi bổ sung tồn dương hợp lệ.
- `active(quantity)` → `active(max(0, quantity - dose))` ở lần confirm-taken hợp lệ đầu tiên.
- `active(quantity)` → `active(quantity)` ở alarm occurrence confirm-taken trùng lặp.
- `active` → `trash` khi chủ động Xóa/Ngưng uống.
- `trash` → `active` khi khôi phục, giữ nguyên các trường.
- `trash` không chấp nhận chuyển trạng thái chỉnh sửa.
- `quantity = 0` không đồng nghĩa với `trash`.

## 6. Xử lý lỗi

| Tình huống | Hành vi bắt buộc |
| :--- | :--- |
| Tên thiếu/rỗng VÀ thiếu ảnh | `400 Bad Request`; không thay đổi |
| Đơn vị không được hỗ trợ | `400 Bad Request`; không thay đổi |
| Số lượng được thêm âm, bằng không hoặc sai định dạng | `400 Bad Request`; không thay đổi |
| Số lượng/liều ban đầu không hợp lệ | `400 Bad Request`; không thay đổi; số lượng ban đầu `0` hợp lệ, trong khi liều `0` hoặc âm không hợp lệ |
| Đơn vị số lượng/liều không tương thích | `400 Bad Request`; không thay đổi |
| `alarm-occurrence-id` thiếu/không hợp lệ | `400 Bad Request`; không thay đổi |
| Thuốc không tồn tại | `400 Bad Request`; không thay đổi |
| Confirm-taken cho thuốc trong thùng rác | `400 Bad Request`; không thay đổi |
| `alarm-occurrence-id` trùng lặp | Thành công; không trừ lần hai |
| Tồn kho không đủ hoặc bằng 0 khi xác nhận mới hợp lệ | Thành công; kẹp về 0; cảnh báo đỏ |
| Bản ghi thùng rác không tồn tại khi khôi phục | `400 Bad Request`; không thay đổi |
| Yêu cầu chỉnh sửa thuốc trong thùng rác | `400 Bad Request`; không thay đổi |

Mọi lỗi ranh giới PHẢI dùng đúng ENG-02 `{ error_code, message, request_id, timestamp }`; đầu vào/ảnh không hợp lệ trả 400, xác thực thất bại trả 401, lỗi lưu trữ bất ngờ trả 500. Lỗi vận hành AI sau đầu vào hợp lệ trả 200 với null.

## 7. Tiêu chí chấp nhận

1. Một thuốc hợp lệ với đơn vị được hỗ trợ, số lượng thập phân dương và liều cố định có thể được biểu diễn trong danh sách active.
2. Thêm một số lượng tương thích dương sẽ tăng số lượng hiện tại thay vì thay thế nó.
3. Một thuốc có số lượng ban đầu `0` có thể được tạo, vẫn nằm trong danh sách active và hiển thị cảnh báo đỏ.
4. Thêm một số lượng tương thích dương sẽ tăng số lượng hiện tại thay vì thay thế nó.
5. Một alarm occurrence mới hợp lệ trừ đúng một liều và không bao giờ tạo số lượng âm.
6. Lặp lại cùng `alarm-occurrence-id` trả thành công mà không trừ lần hai.
7. Một xác nhận hợp lệ với số lượng không đủ hoặc bằng 0 thành công, kẹp số lượng về `0` và hiển thị cảnh báo đỏ.
8. Số lượng được thêm âm, bằng không hoặc sai định dạng trả `400 Bad Request` mà không thay đổi; liều bằng không hoặc âm cũng trả `400 Bad Request` mà không thay đổi.
9. Xác nhận một thuốc trong thùng rác trả `400 Bad Request` mà không thay đổi.
10. Thuốc trong thùng rác có thể được xem và khôi phục, không thể chỉnh sửa khi đang ở thùng rác, và có thể khôi phục ngay cả khi bản ghi khác trùng tên.
11. Mọi bên gọi của instance nội bộ đều thấy cùng một inventory; không có phân vùng theo người dùng/thiết bị.
12. Không có hành vi hết hạn, xóa vĩnh viễn, kiểm toán phức tạp, lập lịch báo thức hoặc triển khai công khai nào được triển khai theo Đặc tả này.
13. Tạo bằng JSON/form-data legacy chỉ có tên, chỉ có ảnh và có cả hai trường đều thành công; không trường hợp nào trả 400 an toàn.
14. Các trường ảnh legacy bị thiếu được đọc là null; response loại trừ photoPublicId.
15. Cả hai endpoint upload đều từ chối ảnh không hợp lệ/quá lớn với 400 và thiếu key với 401 trước khi có tác động bên ngoài.
16. Lưu DB thất bại sau upload sẽ cố gắng dọn ảnh mới.
17. Trích xuất trả gợi ý đã trim <=120 ký tự hoặc null, không ghi DB/media.
18. Thiếu cấu hình Gemini, JSON sai định dạng, lỗi nhà cung cấp và timeout 7 giây đều fallback an toàn.
19. Thư mục/validation dose-log và xác nhận frozen giữ nguyên độ phủ hồi quy.

## 8. Ngoài phạm vi

- Tạo, chỉnh sửa hoặc lập lịch báo thức.
- Số lần uống mỗi ngày và gửi notification.
- Theo dõi hạn sử dụng thuốc.
- Xóa vĩnh viễn khỏi thùng rác.
- Lịch sử kiểm toán phức tạp.
- Thiết kế xác thực mới, tài khoản người dùng hoặc phân vùng thiết bị; cổng API-key hiện có được giữ.
- Triển khai công khai hoặc kiểm soát truy cập công khai.
- Tra cứu thuốc bằng AI, kiểm tra tương tác thuốc, chẩn đoán, kê đơn hoặc lời khuyên điều trị.
- Schema đặc thù database, ORM decorator, route Express, thay đổi package và lệnh triển khai.
- Ngưỡng hiệu năng, thông lượng, độ trễ và đồng thời ngoài việc giữ idempotency và bất biến số lượng.

## Đợt đánh giá chất lượng đối kháng

### Phân tích trước rủi ro

- **Phát hiện:** Các request xác nhận trùng lặp hoặc đồng thời có thể trừ hai lần nếu khóa idempotency được ghi sau khi thay đổi.
  - **Tác động:** Số lượng inventory không chính xác.
  - **Hướng xử lý:** `clarified rule` — REQ-007/NFR-002 yêu cầu một lần trừ thành công cho mỗi `alarm-occurrence-id`; triển khai phải biến thao tác kiểm tra-và-áp dụng thành nguyên tử theo thiết kế persistence đã phê duyệt.
- **Phát hiện:** Đơn vị không khớp có thể trừ `ml` khỏi số lượng `gói`.
  - **Tác động:** Trạng thái tồn kho không hợp lệ.
  - **Hướng xử lý:** `clarified rule` — REQ-004/REQ-006/NFR-003 từ chối các đơn vị không tương thích; không chuyển đổi ngầm.
- **Phát hiện:** Instance dùng chung không đăng nhập có thể bị phơi bày công khai mà không có cô lập.
  - **Tác động:** Bất kỳ bên gọi nào cũng có thể quan sát hoặc thay đổi inventory duy nhất.
  - **Hướng xử lý:** `deferred item` — triển khai chỉ nội bộ được khóa cho v1; triển khai công khai cần đánh giá mới về xác thực, phân quyền và tách biệt dữ liệu.
- **Phát hiện:** Một bản ghi trong thùng rác có thể bị chỉnh sửa hoặc xác nhận đã uống.
  - **Tác động:** Bản ghi ẩn có thể bị thay đổi hoặc mất ý nghĩa vòng đời.
  - **Hướng xử lý:** `clarified rule` — REQ-009/REQ-010 và bảng lỗi từ chối các thao tác đó.

### Đi lại theo nghiệp vụ

- **Luồng bình thường:** Tạo thuốc active → bổ sung tồn lũy kế → alarm occurrence xác nhận đã uống → trừ một liều → hiển thị danh sách active và cảnh báo số lượng bằng 0 khi áp dụng.
- **Luồng lỗi:** Từ chối số lượng/đơn vị/id/request không hợp lệ với `400` và không thay đổi; occurrence trùng lặp thành công mà không trừ thêm.
- **Ranh giới/chuyển trạng thái:** Active ↔ trash chỉ qua thao tác xóa/khôi phục tường minh; số lượng bằng 0 không kích hoạt thùng rác.
- **Tác nhân/phân quyền:** Một instance nội bộ dùng chung; không đăng nhập hoặc phân vùng trong v1; truy cập công khai được hoãn lại.
- **Trùng lặp/đồng thời:** `alarm-occurrence-id` là khóa idempotency; các ngưỡng hiệu năng/đồng thời cụ thể được hoãn lại, nhưng bất biến trừ tối đa một lần là bắt buộc.
- **Vòng đời dữ liệu:** Bản ghi active có thể chuyển vào thùng rác và khôi phục; không có vòng đời xóa vĩnh viễn hoặc hết hạn.

## Khóa tính năng

- **Phạm vi đã khóa:** Inventory thuốc dùng chung một instance với các đơn vị được hỗ trợ, liều cố định, bổ sung tồn lũy kế, trừ tồn idempotent theo alarm occurrence, sàn 0/cảnh báo đỏ, vòng đời active/trash/khôi phục, lỗi ENG-02 an toàn, ảnh tùy chọn và gợi ý tên từ nhãn hiển thị.
- **Công việc hoãn lại:** Lập lịch báo thức và số lần uống mỗi ngày, notification, hết hạn, xóa vĩnh viễn, kiểm toán phức tạp, phân vùng người dùng/thiết bị, triển khai công khai, ngưỡng hiệu năng/đồng thời, tra cứu thuốc, chẩn đoán và lời khuyên y tế. Cổng API-key tĩnh hiện có được giữ; phần mở rộng này không tạo cơ chế xác thực mới.
- **Đường thay đổi:** `/sdd-update --feature=medicine-inventory --artifact=spec --bump=<patch|minor|major> --reason="..."`
- **Ranh giới khóa:** Chỉ feature/sprint; điều này không khóa công việc dự án không liên quan.

## Di chuyển và hoàn tác

- Thay đổi phá vỡ tương thích ở response: client phải hỗ trợ name=null và photoUrl nullable; request JSON chỉ có tên vẫn tương thích. Không chạy migration/backfill; các trường ảnh cũ mặc định khi đọc.
- Trước khi migration thật cần backup/checkpoint. Hoàn tác về code/client yêu cầu tên cần xác định các bản ghi chỉ có ảnh và quyết định của con người (cung cấp tên hoặc giữ reader tương thích); không bao giờ âm thầm xóa bản ghi/ảnh.
- Hạn chế kế thừa đã biết: đầu vào WebP chỉ có header VP8X có thể vượt qua kiểm tra cấu trúc; không giải mã toàn bộ ảnh. Đây vẫn là rủi ro đánh giá, không phải bằng chứng rằng mọi ảnh sai định dạng đều bị từ chối.

## Lịch sử thay đổi

- **1.0.0:** Ghi nhận phần mở rộng Ảnh/AI sau triển khai; response tên nullable là thay đổi DTO công khai phá vỡ tương thích; REQ-012–016, NFR-008–010, AC13–19; các ID trước đó được giữ.
- **0.1.2:** Xóa ghi chú mâu thuẫn lỗi thời về số lượng ban đầu bằng 0 khỏi REQ-003 và căn chỉnh khuyến nghị với quy tắc số lượng ban đầu bằng 0 đã giải quyết.

## Bản ghi tác động thay đổi — Ảnh & Trích xuất AI

- **Ý định, yêu cầu, kiến trúc hoặc giả định nhiệm vụ đã thay đổi:** Đối chiếu phần mở rộng đã merge: tên-hoặc-ảnh, upload chung, trích xuất Gemini an toàn khi lỗi.
- **Ranh giới Khóa tính năng bị ảnh hưởng:** Thêm ảnh và trích xuất tên hiển thị; không đổi tồn kho/vòng đời/ngữ nghĩa occurrence.
- **Phân loại thay đổi trạng thái vật chất:** Response công khai, schema persistence, cấu hình runtime, xử lý bên ngoài; lần này chỉ sửa tài liệu.
- **Artifact downstream bị vô hiệu:** Phê duyệt mới cho phần mở rộng ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Hành động trace, test và sync bắt buộc:** Trace và post-code Ảnh/AI; tsc/eslint/vitest PASS 11 file, 76 test; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Theo dõi đánh giá:** Đánh giá của con người đối với artifact/report đã sửa; không tạo grant hồi tố.

## Đánh giá trước đây của con người — phạm vi cũ (chỉ SPEC v0.1.2)

- **Trạng thái:** APPROVED & LOCKED
- **Quyết định:** Phê duyệt Spec v0.1.2; số lượng ban đầu 0 hợp lệ và hiển thị cảnh báo đỏ; bổ sung tồn 0/âm/sai định dạng và liều 0/âm trả 400 Bad Request
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-11-23T22:47:19+07:00
- **Theo dõi tiếp:** /sdd-plan --feature=medicine-inventory

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** SPEC v1.0.0 — Ảnh & AI
- **Khuyến nghị:** Đánh giá phần mở rộng Ảnh & Trích xuất AI và các giới hạn đã ghi; implementation đã merge không tự cấp phê duyệt cho artifact mới.
- **Bằng chứng:** Source/tests đã merge; hiện tại 76/76 PASS.
- **Rủi ro và giả định:** Tương thích tên nullable; hạn chế VP8X; không có tích hợp thật.
- **Phương án thay thế đã cân nhắc:** Ghi phần mở rộng trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Quyết định cần con người:** Con người ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước khi thực thi downstream.

## Đánh giá cuối cùng của con người

- **Trạng thái:** PENDING
- **Quyết định:**
- **Người đánh giá:**
- **Thời điểm đánh giá:**
- **Theo dõi tiếp:** Đánh giá cùng trace/post-code Ảnh & AI; không cấp execution grant từ tài liệu này.
