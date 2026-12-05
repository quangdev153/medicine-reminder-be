# Báo cáo Truy vết — dose-log T003

- Tính năng: `dose-log`
- Phạm vi: `T003`
- Đặc tả: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Kế hoạch: `.sdd/features/dose-log/PLAN.md` v0.1.0 — `APPROVED`
- Nhiệm vụ: `.sdd/features/dose-log/TASKS.md` T003
- Thực thi: `E-dose-log-all-A2`; grant `G-dose-log-T003-A2`; direct; bằng chứng host `UNVERIFIED`
- Trạng thái trace: `PENDING HUMAN REVIEW`

## Truy vết yêu cầu

| Yêu cầu | Thành phần kế hoạch | Bằng chứng code T003 | Trạng thái kiểm thử | Kết quả trace T003 |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-002` | Port media + adapter Cloudinary | `src/usecase/dose-log-media.ts`; adapter Cloudinary cấu hình folder `medicine-reminder/dose-logs`, `resource_type=image`, `type=upload`, kiểm tra HTTPS `secure_url`, đọc credential từ runtime | Không có kiểm thử provider riêng cho T003; các lệnh baseline chính xác PASS; T007 phụ trách kiểm thử tính năng | Một phần: hành vi adapter đã triển khai; tích hợp workflow thuộc T004 |
| `REQ-003` | Ranh giới Multer + trình kiểm tra hình ảnh | `src/interface/http/dose-log-upload.ts`: `memoryStorage()`, giới hạn một file, giới hạn 5 MiB, whitelist MIME và magic bytes JPEG/PNG/WebP | Không có kiểm thử xác thực file riêng cho T003; T007 phụ trách | Một phần: đã có validator; tích hợp request và xác nhận không có side effect vẫn cần T005/T007 |
| `REQ-006` | Port media upload/delete Cloudinary | Adapter upload và hỗ trợ destroy qua `public_id`; các tuỳ chọn upload khớp loại image/public đã duyệt | Không có kiểm thử lỗi/dọn dẹp provider riêng cho T003; T007 phụ trách | Một phần: đã có các thao tác adapter; orchestration/compensation diễn ra ở T004 |
| `REQ-009` | Ranh giới provider an toàn | Adapter phát sinh lỗi upload/cleanup chung và không đưa payload provider vào nội dung lỗi trả về | Không có kiểm thử contract lỗi riêng cho T003; mapping ở interface thuộc các nhiệm vụ tích hợp sau | Một phần: adapter tránh trả về chi tiết provider; mapping end-to-end ENG-02 không thuộc T003 |
| `NFR-003` | Giới hạn upload hình ảnh | Giới hạn Multer 5 MiB và một file; MIME khai báo và signature phát hiện được kiểm tra | Chưa có kiểm thử riêng cho tính năng; T007 | Một phần: chỉ có bằng chứng cấu hình/xác thực cục bộ |
| `NFR-005` | Vòng đời Cloudinary | Adapter hỗ trợ xoá theo `public_id`; không giới thiệu hành vi TTL tự động | Không xác minh Cloudinary thật | Một phần: không tuyên bố xác minh cấu hình lưu trữ của provider |
| `NFR-006` | Xử lý secret/lỗi provider | Credential được đọc từ môi trường runtime; lỗi adapter dạng chung | Không có kiểm thử tích hợp secret/provider | Một phần: chỉ có review code tĩnh |

## Tính nhất quán kiến trúc và contract

- Port media của usecase không chứa import Cloudinary SDK; adapter provider nằm dưới `src/infra/cloudinary/`; xử lý Multer nằm dưới `src/interface/http/`.
- `.sdd/shared_context.md` vẫn ghi `alarm-occurrence-confirmation-v1` v1.0.0 là `FROZEN`, với cùng owner, producer, consumer, shape và phát biểu tương thích. T003 không thay đổi schema hay contract của inventory.
- Không thực hiện lời gọi Cloudinary thật, thao tác database thật, migration hay deploy.
- Không phát hiện thay đổi phạm vi hay `DRIFT` contract đóng băng nào cho T003.

## Bằng chứng xác thực chính xác

- `npx tsc --noEmit` — PASS
- `npx eslint .` — PASS
- `npx vitest run --passWithNoTests` — PASS; 4 file, 24 kiểm thử. Đây là các kiểm thử hiện có của repository, không phải độ phủ hành vi riêng cho T003.

## Quyết định sync

- `/sdd-sync`: `N/A`
- Lý do: implementation mang tính cục bộ trong tính năng và ID/version/owner/producer/consumer/shape/tương thích của contract `medicine-inventory` đóng băng không đổi.

## Khoảng trống còn lại

- Các kiểm thử tự động riêng cho T003 về MIME được hỗ trợ/không được hỗ trợ, magic bytes tương ứng, thiếu file, giới hạn một file/kích thước, mapping tuỳ chọn Cloudinary, xử lý URL HTTPS và xử lý lỗi upload/delete vẫn được giao cho T007.
- Thứ tự side effect đầy đủ của request, mapping transport của ENG-02 và điều phối compensation thuộc phần việc phụ thuộc T004/T005 và không được tuyên bố là bằng chứng hoàn tất T003.
- Signature magic bytes không khẳng định hình ảnh có thể giải mã hoàn toàn; không tuyên bố bảo đảm parsing hình ảnh rộng hơn.

## Khuyến nghị của AI Agent

- **Trạng thái:** `PENDING HUMAN REVIEW`
- **Phạm vi:** Truy vết yêu cầu T003 và quyết định sync.
- **Khuyến nghị:** Người đánh giá con người Bin nên phân xử trace và chấp nhận rằng độ phủ hành vi tự động vẫn còn ở T007 trước khi T003 được đánh dấu hoàn tất.
- **Bằng chứng:** SPEC v0.1.0 đã khoá, PLAN v0.1.0 đã duyệt, ranh giới nhiệm vụ T003, ba file implementation, kết quả lệnh chính xác hiện tại và bản ghi contract đóng băng không đổi.
- **Rủi ro và giả định:** Không có bằng chứng hành vi provider hay Atlas thật. Bộ kiểm thử hiện tại không có kiểm thử riêng cho T003. Tích hợp T004/T005 vẫn chưa thực hiện.
- **Phương án thay thế đã cân nhắc:** Không thêm package content-sniffing chưa duyệt, không gọi Cloudinary production, không migration và không thay đổi contract đóng băng.
- **Quyết định con người cần đưa ra:** Xem báo cáo post-code và trace đã lưu; ghi các phân xử review qua workflow review của con người được uỷ quyền.

## Đánh giá cuối cùng của con người

- **Trạng thái:** `APPROVED`
- **Quyết định:** Phê duyệt Trace Review cho T003 và xác nhận /sdd-sync: N/A
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-11-30T16:33:38+07:00
- **Theo dõi tiếp:** /add-execute --feature=dose-log --all
