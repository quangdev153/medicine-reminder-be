# Tầng ràng buộc 2: Quy tắc nghiệp vụ (Constraint Layer 2)
# Phiên bản: 1.0.0
# Phạm vi: Agent xử lý business logic — domain và usecase layer
# Tham chiếu: Slide 10.4 — Phân cấp ràng buộc 3 lớp

---

## 1. Xác thực và phân quyền

Các quy tắc dưới đây chỉ áp dụng khi feature và Architecture Profile đã chọn adapter xác thực/phân quyền:

- Mọi action thay đổi trạng thái phải xác thực danh tính (identity) và kiểm tra quyền (authorization) trong usecase hoặc policy boundary.
- Thời hạn token, luân chuyển token, giới hạn đăng nhập sai liên tiếp, thu hồi session và policy scope/role phải được xác định trong `SPEC.md` hoặc binding đã approved; không tự áp thời lượng, package hoặc storage cụ thể.
- Interface adapter chuyển identity đã xác thực vào usecase; controller không tự thực thi phân quyền nghiệp vụ.

---

## 2. Che giấu PII

PII phải được mask trong log ứng dụng và error response:

| Loại dữ liệu | Mẫu mask | Ví dụ |
| :--- | :--- | :--- |
| Email | `usr_***@domain.com` | `usr_***@gmail.com` |
| Số điện thoại | `***-***-1234` | `***-***-5678` |
| Thẻ thanh toán | `****-****-****-1234` | `****-****-****-5678` |
| Mật khẩu | `[REDACTED]` | — |
| JWT token | `[TOKEN]` | — |
| API key | `sk-***...{last4}` | `sk-***...abcd` |

Logger/adapter làm sạch phải sanitize request body và header trước khi ghi log. Không dùng `JSON.stringify(req.body)` nguyên trạng.

---

## 3. Giới hạn tần suất (Rate limiting)

Khi feature cần rate limiting, `SPEC.md` phải xác định endpoint/action, giới hạn, cửa sổ thời gian, key và hành vi khi vượt ngưỡng. Chỉ chọn storage/thuật toán sau khi cache hoặc persistence binding được approved.

- Không dựa vào state in-memory cho policy cần tồn tại qua restart, trừ khi Spec chấp thuận rõ ràng.
- Key phải được giới hạn theo identity hoặc nguồn request phù hợp với mô hình lạm dụng đã mô tả trong Spec.
- Response khi vượt giới hạn phải dùng error contract đã approved.

---

## 4. Bảo vệ vòng đời dữ liệu

Khi feature dùng persistence đã approved:

- Core business data phải có chính sách lưu trữ, khôi phục, phân quyền và xóa theo `CONSTITUTION.md` DATA-01.
- Policy soft-delete chỉ dùng khi `SPEC.md`, database/ORM binding và review đã xác định cách biểu diễn field cùng hành vi query.
- Hard delete chỉ dùng cho dữ liệu được Spec và safety review cho phép.
- Hành vi cascade phải explicit; không tự suy đoán từ ORM hoặc default của DB.

---

## 5. Logic nghiệp vụ chung

- Mutation phải xét tính idempotent khi request trùng lặp có thể gây sai dữ liệu; hành vi nằm trong `SPEC.md`.
- Cập nhật đồng thời phải có policy concurrency được Spec nêu rõ.
- Giá trị tiền tệ không dùng floating-point; chọn đơn vị nguyên trong contract.
- Timestamp lưu theo UTC; chỉ chuyển đổi khi trình bày nếu cần.
