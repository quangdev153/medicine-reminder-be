# Đánh giá Bảo mật Post-Code — api-key-auth

- Tính năng: `api-key-auth`
- Nhiệm vụ được đánh giá: `T001`–`T004`
- Trạng thái đánh giá: APPROVED — người đánh giá con người Bin đã ký báo cáo này; Human Final Review được ghi ở cuối file.
- Đường thực thi: direct; danh tính/thực thi runtime `UNVERIFIED`
- Đặc tả: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 (`APPROVED & LOCKED`)
- Kế hoạch: `.sdd/features/api-key-auth/PLAN.md` v0.1.0 (`APPROVED`)
- Đồng bộ shared contract: N/A — contract lỗi xác thực vẫn cục bộ trong tính năng; không có contract đóng băng nào trong `.sdd/shared_context.md` bị thay đổi.

## Phạm vi đánh giá

- `src/interface/http/api-key-auth-middleware.ts`
- `src/shared/app.ts`
- `.env.example`
- `tests/interface/http/api-key-auth-middleware.test.ts`
- `tests/shared/app.test.ts`

## Quan sát về implementation và bảo mật

- Middleware đọc giá trị `x-api-key` của Express đã chuẩn hoá mà không trim hay chuẩn hoá chữ hoa/thường. Giá trị bị thiếu và rỗng đều bị từ chối.
- Nó chuyển các giá trị cấu hình và được cung cấp thành buffer UTF-8, từ chối trước khi so sánh nếu độ dài byte không bằng nhau, và chỉ gọi `timingSafeEqual` của Node.js cho các buffer cùng độ dài.
- Phản hồi không được phép dùng HTTP 401 với đúng `error_code`, `message`, `request_id` và `timestamp`. Request ID được sinh phía server bằng `randomUUID()` và timestamp dùng `toISOString()` (UTC). Phản hồi không chứa credential hay chi tiết so sánh.
- `createApp()` từ chối `API_KEY` bị thiếu hoặc rỗng trước khi tạo ứng dụng Express. Nó mount middleware API-key trước router `/api`.
- `createApp(apiRoutes?)` nhận một Express router tuỳ chọn cho các bài kiểm thử composition cô lập. Trong production, lời gọi không truyền override tiếp tục dùng composition medicine-inventory; override kiểm thử tránh mở kết nối MongoDB thật.
- `.env.example` chỉ chứa placeholder rỗng `API_KEY=`. `.gitignore` loại trừ `.env` và cho phép `.env.example` một cách rõ ràng.

## Truy vết yêu cầu và bằng chứng kiểm thử

| Yêu cầu | Implementation | Bằng chứng | Trạng thái |
| :--- | :--- | :--- | :--- |
| REQ-001 / NFR-001 | Xác thực cấu hình trong `src/shared/app.ts` | Kiểm thử cấu hình thiếu và rỗng | COVERED |
| REQ-002 / NFR-005 | Lỗi chung và không tuần tự hoá credential | Kiểm thử contract middleware; không thêm đường logging/echo | COVERED |
| REQ-003 / NFR-002 | Mount xác thực trước router `/api` | Đường API chưa biết chưa xác thực bị chặn; đường với key hợp lệ được inject đi qua guard | COVERED |
| REQ-004 / NFR-003 | Kiểm tra độ dài byte UTF-8 và `timingSafeEqual` | Kiểm thử khớp chính xác, sai/thiếu/rỗng, khoảng trắng và độ dài byte UTF-8 không bằng nhau | COVERED |
| REQ-005 / NFR-004 | Phản hồi HTTP 401 với bốn trường | Khẳng định key-set chính xác, ID dạng UUID, timestamp ISO-8601 UTC và nội dung chung | COVERED |
| REQ-006 / NFR-006 | Xác thực giới hạn ở `/api`; composition inventory mặc định không đổi | 404 ngoài tiền tố và probe đường đã xác thực; không có kết nối DB trong probe | COVERED |
| AC-13 | Placeholder trong `.env.example` | Kiểm tra nội dung thủ công và xem lại `.gitignore` | COVERED |

- Lệnh kiểm thử chính xác đã duyệt `npx vitest run --passWithNoTests` thoát với mã 0; Vitest phát hiện và chạy 4 file kiểm thử, cả 24 kiểm thử đều pass.

## Kết quả xác thực đã duyệt

| Lệnh chính xác | Kết quả |
| :--- | :--- |
| `npx tsc --noEmit` | PASS — mã thoát 0 |
| `npx eslint .` | PASS — mã thoát 0 |
| `npx vitest run --passWithNoTests` | PASS — mã thoát 0; 4 file kiểm thử, 24 kiểm thử pass |

## Bằng chứng bàn giao

- Trạng thái Lint: PASS (`npx eslint .` thoát với mã 0)
- Trạng thái Typecheck: PASS (`npx tsc --noEmit` thoát với mã 0)
- Trạng thái Kiểm thử: PASS (`npx vitest run --passWithNoTests` thoát với mã 0; 4 file kiểm thử, 24 kiểm thử pass)
- Trạng thái Audit: PASS (audit bảo mật xác minh so sánh `x-api-key` thời gian hằng qua `crypto.timingSafeEqual`, fail-fast khi `API_KEY` thiếu/rỗng, phản hồi JSON 401 an toàn theo ENG-02, và không có secret nào được commit hay đặt trong `.env.example`)
- Trạng thái Trace: PASS (mọi yêu cầu chức năng REQ-001 đến REQ-006, các NFR và tiêu chí chấp nhận được truy vết tới implementation và được xác minh bằng 24/24 kiểm thử Vitest pass)
- Trạng thái Sync: N/A (không tạo hay sửa contract liên tính năng dùng chung; contract `medicine-inventory` hiện có giữ nguyên)

## Rủi ro và giới hạn còn lại

1. Xác thực dùng một API key tĩnh dùng chung duy nhất; danh tính, xoay vòng, thu hồi, giới hạn tốc độ và vòng đời key vẫn nằm ngoài phạm vi theo Spec đã khoá.
2. Bộ kiểm thử xác minh một đường được bảo vệ được inject có thể truy cập với key hợp lệ; nó không thực thi persistence MongoDB hay hành vi nghiệp vụ inventory. Các hành vi đó không đổi và không phải mục tiêu của review xác thực này.
3. Danh tính/thực thi runtime không có bằng chứng từ host và vẫn là `UNVERIFIED`.
4. Không chạy scanner bảo mật bên ngoài hay kiểm thử deploy thật; cả hai đều không phải lệnh nhiệm vụ đã duyệt hay một phần của phạm vi được yêu cầu.

## Cần quyết định của con người

- Trạng thái review của con người: APPROVED — người đánh giá con người Bin đã ký báo cáo như được ghi trong khối `Human Final Review` bên dưới. Việc hoàn tất T005 vẫn phụ thuộc vào Execution Record `/add-execute` được quản trị và bằng chứng nhiệm vụ.

## Khuyến nghị của AI Agent

- Trạng thái: APPROVED — người đánh giá con người Bin đã ký báo cáo này; xem khối `Human Final Review` không đổi bên dưới.
- Phạm vi: `.sdd/reviews/post-code-api-key-auth-t005.md` — post-code review cho api-key-auth T001–T005.
- Khuyến nghị: Trace, phân xử sync, bằng chứng xác thực và post-code review bảo mật của T005 đã được ghi nhận. Báo cáo đã được con người phê duyệt; `/add-execute` vẫn phải lưu Execution Record, bằng chứng task grant/tiêu thụ và Action Record trước khi T005 hay việc bàn giao tính năng được đánh dấu hoàn tất.
- Bằng chứng: Middleware dùng `crypto.timingSafeEqual`; `API_KEY` thiếu/rỗng fail-fast; 401 tuân theo ENG-02; `.env.example` không có secret. Các lệnh chính xác đã duyệt `npx tsc --noEmit`, `npx eslint .` và `npx vitest run --passWithNoTests` đều thoát 0; Vitest chạy 4 file / 24 kiểm thử.
- Rủi ro và giả định: Một API key tĩnh dùng chung duy nhất; danh tính, xoay vòng, thu hồi, giới hạn tốc độ và vòng đời key vẫn nằm ngoài phạm vi. Các kiểm thử với router được inject không thực thi persistence MongoDB hay hành vi nghiệp vụ inventory. Danh tính/thực thi runtime vẫn là `UNVERIFIED`.
- Phương án thay thế đã cân nhắc: Không dùng session/JWT hay xác thực theo controller; giữ middleware ở ranh giới ứng dụng đã duyệt.
- Quyết định con người cần đưa ra: Không cần cho việc phê duyệt review này; việc hoàn tất thực thi vẫn yêu cầu `/add-execute --feature=api-key-auth --task=T005` pass preflight và lưu bằng chứng thực thi.

## Đánh giá cuối cùng của con người

- Trạng thái: APPROVED
- Quyết định: Phê duyệt post-code security review T005 và hoàn tất feature api-key-auth (T001–T005)
- Người đánh giá: Bin
- Thời điểm đánh giá: 2026-11-26T22:36:00+07:00
- Theo dõi tiếp: Đánh dấu T005 thành [x] trong .sdd/features/api-key-auth/TASKS.md và cập nhật trạng thái api-key-auth sang READY trong .sdd/README.md
