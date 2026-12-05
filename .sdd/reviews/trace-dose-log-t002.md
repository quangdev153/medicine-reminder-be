# Báo cáo Truy vết — dose-log T002

- Tính năng: `dose-log`
- Phạm vi: `T002`
- Đặc tả: `.sdd/features/dose-log/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Kế hoạch: `.sdd/features/dose-log/PLAN.md` v0.1.0 — `APPROVED`
- Nhiệm vụ: `.sdd/features/dose-log/TASKS.md` T002
- Thực thi: `E-dose-log-T002-A2`; grant `G-dose-log-T002-A2`; direct; bằng chứng host `UNVERIFIED`
- Trạng thái trace: `PENDING HUMAN REVIEW`

## Truy vết yêu cầu T002

| Yêu cầu | Thành phần kế hoạch | Bằng chứng T002 | Kiểm thử/trạng thái | Độ phủ |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-002` | Port repository + persistence Mongoose | `src/usecase/dose-log-repository.ts`; `src/infra/mongodb/dose-log-model.ts`; `src/infra/mongodb/mongoose-dose-log-repository.ts` | Typecheck/lint/Vitest chính xác PASS; kiểm thử hành vi tính năng hoãn sang T007 | Một phần — đã có shape persistence; luồng create end-to-end thuộc T004 |
| `REQ-005` | Tra cứu occurrence/persistence duy nhất | `alarmOccurrenceId` bắt buộc với `unique: true`; phương thức port/adapter `findByAlarmOccurrenceId` | Chưa có kiểm thử trùng lặp/đồng thời riêng cho tính năng; T007 phụ trách độ phủ | Một phần — đã có ranh giới duy nhất; orchestration thuộc T004 |
| `REQ-007` | Repository lịch sử chỉ đọc | `findByAlarmOccurrenceId`, `listByMedicineId` và `create`; không có phương thức update/delete | Chưa có kiểm thử lịch sử riêng cho tính năng; T006/T007 phụ trách độ phủ | Một phần — đã có ranh giới repository; lịch sử HTTP thuộc T006 |
| `NFR-001` | Tính duy nhất của occurrence | Index occurrence duy nhất trong `dose-log-model.ts` | Không có bằng chứng Atlas/đồng thời trên môi trường thật; T007 phụ trách độ phủ kiểm thử | Một phần — chỉ có bằng chứng schema cục bộ |
| `NFR-005` | Lưu trữ vĩnh viễn/không TTL | Không có index TTL hay thao tác xoá; `cloudinaryPublicId` được giữ lại để hỗ trợ compensation | Không có bằng chứng index DB thật trong phạm vi đã duyệt | Đã phủ cho ranh giới model/repository cục bộ |

## Kiểm tra kiến trúc và contract

- Ranh giới Clean Architecture: port repository nằm trong `src/usecase/`; schema/model Mongoose và adapter nằm trong `src/infra/mongodb/`.
- Các file T002 không import hay chỉnh sửa model, schema Mongoose hoặc contract đóng băng của `medicine-inventory`.
- Contract đóng băng `alarm-occurrence-confirmation-v1` v1.0.0 vẫn là `FROZEN`; không có thay đổi nào đối với shared contract.
- Bằng chứng index: `alarmOccurrenceId` unique; `{ medicineId: 1, takenAt: -1 }`; `{ takenAt: -1 }`.
- Các lệnh chính xác đã duyệt: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (4 file, 24 kiểm thử).
- Không thực hiện thao tác DB thật, migration, lời gọi Cloudinary hay hành động nào trên dữ liệu production.

## Phát hiện về tính nhất quán

- Phần implementation T002 nằm trong ranh giới file đã duyệt và không tạo ra contract drift.
- Các kiểm thử trùng lặp, đồng thời, lịch sử và lỗi persistence riêng cho tính năng chưa có; phần này được giao rõ ràng cho T007 và không được ngầm tuyên bố là đã hoàn tất ở đây.
- Vì vậy trace là bằng chứng cho ranh giới persistence của T002, không phải bằng chứng cho toàn bộ hành vi của tính năng dose-log.

## Quyết định sync

- `/sdd-sync`: `N/A`
- Lý do: T002 chỉ thêm persistence DoseLog cục bộ trong tính năng; `alarm-occurrence-confirmation-v1` giữ nguyên, với cùng version, owner, ngữ nghĩa producer/consumer và quyết định tương thích.

## Khuyến nghị của AI Agent

- **Trạng thái:** `PENDING HUMAN REVIEW`
- **Phạm vi:** Bằng chứng trace và post-code của T002.
- **Khuyến nghị:** Người đánh giá con người Bin chỉ nên phê duyệt hoàn tất T002 sau khi xem báo cáo post-code đã lưu và chấp nhận phần kiểm thử behavior/concurrency được hoãn rõ ràng cho T007.
- **Bằng chứng:** SPEC đã khoá, PLAN/TASKS đã duyệt, ba file T002, các lệnh chính xác đã duyệt PASS, bản ghi contract đóng băng không đổi.
- **Rủi ro và giả định:** Không tuyên bố có bằng chứng index/đồng thời trên Atlas thật. Hành vi trùng lặp đầy đủ phụ thuộc vào orchestration của T004 và kiểm thử của T007.
- **Phương án thay thế đã cân nhắc:** Không chạy DB thật hay migration trong T002; không thay đổi contract inventory đóng băng; giữ kiểm thử ở T007 như đã duyệt.
- **Quyết định con người cần đưa ra:** Ghi `APPROVED`, `REVISE` hoặc `REJECTED` trong post-code review, sau đó quyết định có được đánh dấu T002 hoàn tất hay không.

## Đánh giá cuối cùng của con người

- **Trạng thái:** `APPROVED`
- **Quyết định:** Phê duyệt kết quả `/sdd-trace` của T002; xác nhận trace persistence boundary đầy đủ, frozen `medicine-inventory` contract giữ nguyên và các kiểm thử behavior/concurrency còn lại được giao cho T007.
- **Người đánh giá:** `Bin`
- **Thời điểm đánh giá:** `2026-11-29T23:01:10+07:00`
- **Theo dõi tiếp:** T002 đủ trace evidence để hoàn tất; không chạy T003 trong bước này.
