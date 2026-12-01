# Ảnh thuốc và gợi ý tên từ ảnh

## Cấu hình

Điền `GEMINI_API_KEY` trong môi trường server; `GEMINI_MODEL` không bắt buộc, mặc định `gemini-2.5-flash`. Ba biến Cloudinary hiện có vẫn dùng cho ảnh thuốc. Không đưa API key vào client hoặc Git.

## API

Mọi endpoint dùng header `x-api-key`. Middleware xác thực của ứng dụng chạy trước Multer.

- `POST /api/medicines/extract-name`: multipart/form-data, đúng một file `photo` JPEG/PNG/WebP, tối đa 5 MB. Response 200: `{ "suggestedName": "Paracetamol 500mg" }` hoặc `{ "suggestedName": null }`. Thiếu ảnh/ảnh không hợp lệ trả 400; thiếu/sai API key trả 401, theo ENG-02.
- Endpoint nhận diện gửi buffer trực tiếp tới Gemini, không upload Cloudinary hoặc ghi MongoDB. Timeout 7 giây, thiếu cấu hình/lỗi provider/JSON sai fallback null. Tên được trim và giới hạn 120 ký tự. Đây là gợi ý văn bản nhìn thấy, không phải xác minh thuốc hoặc tư vấn sử dụng.
- `POST /api/medicines`: giữ JSON cho thuốc chỉ có tên; hỗ trợ multipart với `name` không bắt buộc, `photo` không bắt buộc, `quantity`, `unit`, `dose`. `quantity` và `dose` nhận số từ form-data. Phải có ít nhất tên không rỗng hoặc ảnh hợp lệ. Các unit vẫn là `viên`, `gói`, `ml`, `tuýp`.
- Tạo thuốc vẫn trả 201; danh sách trả 200. Medicine response bổ sung `photoUrl: string | null`, `name: string | null`; không trả `photoPublicId`. Ví dụ thêm vào response hiện có: `{ "name": null, "photoUrl": "https://..." }`.

Ảnh thuốc lưu trong `medicine-reminder/medicines`; dose-log giữ folder `medicine-reminder/dose-logs`. Lỗi lưu sau upload dẫn tới best-effort xóa ảnh mới. Cleanup có thể thất bại và không phải distributed transaction. Dữ liệu thuốc cũ thiếu ảnh được đọc thành null, không cần backfill. Không chạy migration hoặc thay đổi dữ liệu live trong triển khai này.

Shared image helper giữ kiểm tra cấu trúc JPEG/PNG/WebP sẵn có của dose-log; đây không phải full image decoder. Review độc lập xác nhận validator cũ có thể chấp nhận WebP chỉ gồm VP8X header mà thiếu pixel payload. Đợt này giữ nguyên validator để không đổi hành vi dose-log; việc siết cấu trúc WebP cần xử lý riêng cùng regression cho cả hai feature. Frozen contract `alarm-occurrence-confirmation-v1` không thay đổi.

## Kiểm chứng

Chạy `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`. Tests mock Gemini và media/repository ports; không gửi ảnh hay credentials tới dịch vụ thật. Tests persistence mock Mongoose queries để kiểm tra record cũ và public ID vẫn được giữ khi lưu tồn kho.
