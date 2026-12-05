# Đánh giá Post-Code — dose-log T002

- Tính năng: `dose-log`
- Nhiệm vụ: `T002`
- Trạng thái đánh giá: `PENDING HUMAN REVIEW`
- Người đánh giá: chủ dự án (con người) — Bin
- Phạm vi đánh giá:
  - `src/usecase/dose-log-repository.ts`
  - `src/infra/mongodb/dose-log-model.ts`
  - `src/infra/mongodb/mongoose-dose-log-repository.ts`
- Đặc tả: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Kế hoạch: `.sdd/features/dose-log/PLAN.md` v0.1.0 — `APPROVED`
- Thực thi: `E-dose-log-T002-A2`; grant `G-dose-log-T002-A2`; direct; consumer `session-dose-log-direct-002-A2`; bằng chứng host `UNVERIFIED`

## Phát hiện và bằng chứng đánh giá

### Phạm vi và Clean Architecture

- Tầng usecase định nghĩa port `DoseLogRepository` và các data shape mà không import phần implementation của model Mongoose.
- Schema/model Mongoose và adapter repository vẫn nằm dưới `src/infra/mongodb/` và triển khai port của usecase.
- Không thay đổi interface/controller, schema inventory, contract đóng băng, migration hay thao tác database thật.
- Ranh giới khớp với T002 trong `.sdd/features/dose-log/TASKS.md` và quyền sở hữu thành phần trong `PLAN.md`.

### Hợp đồng persistence và bất biến

- `alarmOccurrenceId` là bắt buộc và có `unique: true` trong `src/infra/mongodb/dose-log-model.ts`, bảo đảm ranh giới duy nhất ở mức database mà `REQ-005` và `NFR-001` yêu cầu.
- Các trường bất biến bắt buộc của bản ghi đều được thể hiện: `medicineId`, `alarmOccurrenceId`, `takenAt`, `pillsTaken`, `photoUrl` và `cloudinaryPublicId`.
- Port repository chỉ mở ra các thao tác tra cứu occurrence, create và đọc theo thuốc; không mở update hay delete, đúng với `REQ-007` và quy tắc bất biến của MVP.
- `versionKey: false` và timestamps được cấu hình thống nhất với ranh giới model; không có TTL hay index xoá, nên giữ hành vi lưu trữ vĩnh viễn trong `REQ-002`/`NFR-005`.

### Index truy vấn

- Compound index `{ medicineId: 1, takenAt: -1 }` hỗ trợ truy vấn lịch sử theo thuốc và truy vấn theo ngày mà `REQ-007`/`REQ-008` yêu cầu.
- Index `{ takenAt: -1 }` hỗ trợ sắp xếp/truy vấn theo thời điểm uống và nằm trong phạm vi index T002 đã duyệt.
- Index occurrence duy nhất là ràng buộc duy nhất được thêm vào; không có index/schema inventory nào bị chỉnh sửa.

### Ranh giới lỗi và an toàn dữ liệu

- Adapter không chứa logging, lời gọi provider, xử lý credential hay tuần tự hoá lỗi, nên không tạo ra nguy cơ rò rỉ bí mật/chi tiết provider.
- `cloudinaryPublicId` được giữ như dữ liệu persistence nội bộ để hỗ trợ compensation và không bị bất kỳ HTTP adapter nào trong phạm vi nhiệm vụ này phơi ra. Việc phơi qua API vẫn nằm ngoài phạm vi.

## Bằng chứng xác thực

- `npx tsc --noEmit` — PASS
- `npx eslint .` — PASS
- `npx vitest run --passWithNoTests` — PASS; 4 file, 24 kiểm thử
- Không thực hiện kết nối MongoDB thật, migration hay thao tác database nào.
- Các kiểm thử hành vi riêng cho T002 chưa có; T007 là nhiệm vụ đã duyệt cho những kiểm thử đó. Đây là khoảng trống xác thực còn lại, không phải thay đổi source trong T002.

## Kết luận đánh giá

Phần implementation nằm trong ranh giới T002 đã duyệt và nhất quán với SPEC đã khoá cùng PLAN đã duyệt về tính duy nhất, index truy vấn, tách biệt Clean Architecture, quyền create/read bất biến và việc giữ nguyên contract `medicine-inventory` đóng băng. Việc hoàn tất vẫn chờ con người phê duyệt post-code review này và bằng chứng trace đã ghi trong `TASKS.md`.

## Khuyến nghị của AI Agent

- **Trạng thái:** `PENDING HUMAN REVIEW`
- **Phạm vi:** Đánh giá post-code phần implementation T002 cùng bằng chứng trace.
- **Khuyến nghị:** Phê duyệt đánh giá nếu con người xác nhận ranh giới port/model/index của persistence và chấp nhận rằng độ phủ behavior/concurrency được hoãn sang T007.
- **Bằng chứng:** Ba file T002 đã được đánh giá; SPEC đã khoá/PLAN đã duyệt; các lệnh typecheck, lint và Vitest chính xác PASS; không có DB thật hay migration.
- **Rủi ro và giả định:** Việc thực thi unique index ở database và hành vi đồng thời cần độ phủ kiểm thử/tích hợp T007 trong tương lai; không tuyên bố có bằng chứng Atlas thật. Hiện adapter lưu `cloudinaryPublicId` để hỗ trợ compensation nhưng không phơi nó qua API.
- **Phương án thay thế đã cân nhắc:** Không thêm migration hay thao tác index thật trong T002; không chỉnh sửa contract inventory đóng băng; hoãn kiểm thử behavior/concurrency sang T007 như kế hoạch.
- **Quyết định con người cần đưa ra:** Người đánh giá con người Bin ghi `APPROVED`, `REVISE` hoặc `REJECTED` bên dưới.

## Đánh giá cuối cùng của con người

- **Trạng thái:** `APPROVED`
- **Quyết định:** Phê duyệt kết quả Post-Code Review của T002; xác nhận implementation đúng boundary đã duyệt, giữ nguyên frozen `medicine-inventory` contract và chấp nhận phần behavior/concurrency coverage được giao cho T007.
- **Người đánh giá:** `Bin`
- **Thời điểm đánh giá:** `2026-11-29T23:01:10+07:00`
- **Theo dõi tiếp:** T002 đủ evidence để hoàn tất; không chạy T003 trong bước này.
