# Báo cáo Truy vết — dose-log T004

- **Kết quả:** `PENDING HUMAN REVIEW`. Phạm vi chỉ gồm T004, đối chiếu với [TASKS](../features/dose-log/TASKS.md#task-records), [SPEC v0.1.0](../features/dose-log/SPEC.md) đã khoá và [PLAN v0.1.0](../features/dose-log/PLAN.md) đã duyệt.

| Yêu cầu | Thành phần theo kế hoạch | Bằng chứng T004 hiện có | Kết quả |
| --- | --- | --- | --- |
| `REQ-002` | Usecase create và persistence bất biến | `CreateDoseLogUseCase` ghi thuốc, occurrence, thời điểm uống, số viên do phần trừ kho báo về, secure URL và provider ID qua port repository. | Đã triển khai; kiểm thử riêng cho hành vi vẫn được giao cho T007. |
| `REQ-004`, `NFR-002` | Tra cứu thuốc và nhất quán liều cố định | Kiểm tra tồn tại trước khi upload bằng `MedicineDoseReader`; `DeductMedicineDoseUseCase` ghi lại `Medicine.dose` trong transaction occurrence hiện có sau khi lưu thành công. Dose-log lưu đúng lượng trả về đó. | Đã triển khai; hành vi race/transaction cần độ phủ của T007. |
| `REQ-005`, `NFR-001` | Replay, xung đột và idempotency của occurrence | Kiểm tra log đã tồn tại trước khi upload. Trùng lặp phía inventory kích hoạt đọc lại log một lần và dọn dẹp; log không tồn tại trả về 409 đã duyệt. Phân loại duplicate-key trong composition hỗ trợ đọc lại bản ghi thắng unique index và so sánh thuốc. | Đã triển khai; hành vi trùng lặp và race đồng thời vẫn chưa được kiểm thử ở đây. |
| `REQ-006`, `NFR-007` | Upload, trừ kho, persistence và compensation | Upload diễn ra trước trừ kho và persistence. Lỗi sau upload kích hoạt delete best-effort; không tuyên bố rollback tồn kho hay tính nguyên tử phân tán. | Đã triển khai; độ phủ fault-injection vẫn được giao cho T007. |
| Contract đóng băng `alarm-occurrence-confirmation-v1` v1.0.0 | Giữ nguyên contract xác nhận | `ConfirmMedicineTakenUseCase` chuyển tiếp sang usecase trừ kho nội bộ và ánh xạ `applied`/`duplicate` trở lại kết quả `{ outcome }` hiện có. Không có bản ghi contract đóng băng hay schema persistence nào bị thay đổi. | Không phát hiện thay đổi contract. |

- **Ranh giới implementation thay đổi:** `src/usecase/create-dose-log.ts`, `src/usecase/dose-log-inventory-deduction.ts`, `src/usecase/deduct-medicine-dose.ts`, `src/infra/dose-log-inventory-adapter.ts`, `src/shared/dose-log-composition.ts`, `src/usecase/confirm-medicine-taken.ts` và `src/shared/medicine-inventory-composition.ts`.
- **Xác thực chính xác đã duyệt:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS (4 file, 24 kiểm thử). Đây là các kiểm tra ở mức repository; chưa có kiểm thử riêng cho T004 vì kiểm thử hành vi tính năng được giao cho T007.
- **Sync:** `/sdd-sync: N/A` trong khi `alarm-occurrence-confirmation-v1` v1.0.0 còn nguyên. `/sdd-trace` được ghi tại đây. Không truy cập MongoDB hay Cloudinary thật.
- **Rủi ro còn lại:** Inventory có thể commit một lần trừ kho trước khi persistence DoseLog thất bại. Việc xoá Cloudinary best-effort không đảo ngược tồn kho; không tuyên bố có transaction phân tán. Danh tính/thực thi ở runtime và tuyên bố thực thi trên host vẫn là `UNVERIFIED`.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** Chỉ implementation T004 và truy vết yêu cầu.
- **Khuyến nghị:** Xem phần implementation T004 và báo cáo post-code của nó. Giữ T004 ở trạng thái chưa đánh dấu cho đến khi con người phân xử và các kiểm thử behavior/concurrency hạ nguồn của T007 hoàn tất.
- **Bằng chứng:** Action Record và grant T004 trong [TASKS](../features/dose-log/TASKS.md#current-handoff-state); checkpoint nhiệm vụ đã duyệt; ranh giới source và kết quả lệnh chính xác ở trên; contract đóng băng không đổi.
- **Rủi ro và giả định:** Lệnh Vitest PASS đã chạy bốn file kiểm thử hiện có, không phải kiểm thử orchestration dose-log. Lỗi persistence sau khi trừ kho đã commit vẫn là hạn chế về tính nhất quán. Không có dịch vụ bên ngoài nào được thực thi.
- **Phương án thay thế đã cân nhắc:** Không thay đổi schema inventory hay contract đóng băng; không đọc liều lần hai ngoài transaction trừ kho; không tuyên bố rollback sau khi tồn kho đã commit.
- **Quyết định con người cần đưa ra:** Xem xét và ghi phân xử cho implementation/trace T004. T004 vẫn chưa hoàn tất cho đến khi con người review và có bằng chứng bàn giao cần thiết.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt Trace Review cho T004 và xác nhận /sdd-sync: N/A
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-11-30T21:27:10+07:00
- **Theo dõi tiếp:** /add-execute --feature=dose-log --all
