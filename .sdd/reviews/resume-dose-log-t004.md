# Đánh giá Resume — dose-log T004

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** Preflight tương thích chỉ cho T004. Xem [Execution Record và Action Record](../features/dose-log/TASKS.md#execution-record--e-dose-log-t004-a2). Không có grant nào được phát hành hay tiêu thụ; không chạy lệnh implementation hay xác thực nào.
- **Bằng chứng:** [SPEC inventory REQ-005](../features/medicine-inventory/SPEC.md) cho phép chỉnh sửa liều cố định. [`Medicine.updateMetadata`](../../src/domain/medicine.ts#L45) thay đổi liều đó, [`UpdateMedicineUseCase`](../../src/usecase/update-medicine.ts#L19) lưu nó, và một [kiểm thử hiện có](../../tests/medicine-inventory-usecases.test.ts#L88) khẳng định hành vi này. [`MedicineDoseReader`](../../src/usecase/medicine-dose-reader.ts#L15) đọc giá trị trước khi upload. [`ConfirmMedicineTakenUseCase`](../../src/usecase/confirm-medicine-taken.ts#L26) sau đó đọc lại thuốc và chỉ trả `applied` hoặc `duplicate` trong outcome. Điều này bác bỏ giả định ở checkpoint T004 rằng cả hai lần đọc phải thấy cùng một liều.
- **Rủi ro:** Một thay đổi liều được cho phép giữa hai lần đọc có thể khiến phần trừ kho dùng liều mới hơn trong khi log bất biến ghi liều cũ hơn. Một lần đọc khác ngoài transaction trừ kho sẽ không xác lập được lượng thực tế đã dùng.
- **Khuyến nghị:** Giữ nguyên việc chỉnh liều phía inventory và ngữ nghĩa occurrence đóng băng. Xem xét một năng lực nội bộ phía inventory báo về liều đã dùng trong lần trừ kho thành công, giữ nguyên shape API xác nhận hiện có. Cập nhật và phê duyệt plan, ranh giới nhiệm vụ và checkpoint T004 trước khi resume. Giữ nguyên phân xử 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` đã duyệt.
- **Phương án thay thế:** Nếu snapshot trước upload phải là nguồn chuẩn, hãy xem xét một cơ chế trừ kho có điều kiện phía inventory, kiểm tra liều kỳ vọng bên trong transaction trừ kho và thất bại mà không trừ khi không khớp. Phương án này cần interface và hành vi xử lý không khớp được review. Cả hai phương án đều không được uỷ quyền bởi ranh giới T004 hiện tại.
- **Quyết định con người cần đưa ra:** Bin, chủ sở hữu contract, phải chọn và uỷ quyền hành vi tích hợp cùng ranh giới. Chỉ resume qua `/add-execute --feature=dose-log --task=T004 --resume` sau khi các phê duyệt sửa đổi được lưu và preflight pass.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt phạm vi cập nhật PLAN.md & TASKS.md cho T004 (internal deduction trả về pillsDeducted lưu vào pillsTaken; giữ nguyên confirm-medicine-taken và frozen contract alarm-occurrence-confirmation-v1 v1.0.0; /sdd-sync: N/A).
- **Người đánh giá:** Bin
- **Thời điểm đánh giá:** 2026-11-30T19:35:27+07:00
- **Theo dõi tiếp:** /add-execute --feature=dose-log --task=T004 --resume
