# Tầng ràng buộc 3: Quy tắc an toàn (Constraint Layer 3)
# Phiên bản: 1.0.0
# Phạm vi: Mọi Agent — ngưỡng an toàn tuyệt đối, không có ngoại lệ
# Tham chiếu: Slide 10.4 — Phân cấp ràng buộc 3 lớp
# CRITICAL: Vi phạm tầng này làm CI/CD `FAIL` ngay lập tức.

---

## 1. An toàn DB (HARD BLOCK)

| Mã rule | Quy tắc | Cơ chế thực thi |
| :--- | :--- | :--- |
| DB-S-01 | Cấm `DROP TABLE`, `DROP DATABASE`, `TRUNCATE` trên production. | Hook pre-commit + CI |
| DB-S-02 | Cấm `DELETE FROM <table>` không có `WHERE` clause. | Phân tích tĩnh |
| DB-S-03 | Cấm `UPDATE <table>` không có `WHERE` clause. | Phân tích tĩnh |
| DB-S-04 | Cấm raw SQL string interpolation. | Gate code review |
| DB-S-05 | Phải có migration rollback plan trước khi chạy migration lên production. | Gate Human review |
| DB-S-06 | Phải xác minh backup trước schema migration có breaking change. | Gate Human review |

---

## 2. An toàn commit Git

| Mã rule | Quy tắc | Cơ chế thực thi |
| :--- | :--- | :--- |
| GIT-S-01 | Cấm commit `.env`, `.env.*` trừ `.env.example`. | `.gitignore` + hook |
| GIT-S-02 | Cấm commit file chứa `sk-ant-`, `sk-proj-`, `-----BEGIN`. | Công cụ/hook quét secret đã được project chọn |
| GIT-S-03 | Cấm `git push --force` lên `main`, `master` hoặc `production`. | Bảo vệ branch |
| GIT-S-04 | `Project Ownership: team` cấm commit trực tiếp lên `main`; phải qua PR + review. `Project Ownership: solo` cho phép Human-owned direct delivery sau validation và durable review. `Agent Execution` không thay đổi delivery policy; Agent vẫn không được `git push`. | Bảo vệ branch hoặc gate delivery của Human |
| GIT-S-05 | Commit message phải theo Conventional Commits. | Hook commit-msg |

---

## 3. An toàn secret và credential

Không được xuất ra (output), ghi, log hoặc commit:

- API key (`sk-ant-*`, `sk-proj-*`, `AKIA*`, `ghp_*`).
- JWT secret, private key (`-----BEGIN RSA/EC PRIVATE KEY-----`).
- Chuỗi kết nối DB chứa password.
- Password, PIN hoặc OTP dưới mọi hình thức.

Chỉ dùng công cụ/command quét secret đã được Architecture Profile hoặc CI chọn; không suy đoán rằng `gitleaks`, `trufflehog` hoặc một hook cụ thể tồn tại.

---

## 4. An toàn thực thi của Agent

| Mã rule | Quy tắc |
| :--- | :--- |
| AGT-S-01 | Agent không được self-approve recommendation. `Project Ownership: solo` chỉ Human project owner được persist Human Final Review; `team` cần Human collaborator được project ủy quyền. Template không tự xác thực identity hoặc membership. |
| AGT-S-02 | Agent phải dừng sau năm retry failure liên tiếp và escalate cho Human owner/collaborator được project giao decision. |
| AGT-S-03 | Agent không được `git push`, `npm publish` hoặc deploy production tự động. |
| AGT-S-04 | Agent không được xóa file ngoài permitted path khi chưa có Human confirmation. |
| AGT-S-05 | Mọi DB schema change phải qua Human Final Review trước execution. |
| AGT-S-06 | Material state change — shared/public contract, business-data mutation, security/permission/dependency/runtime configuration, external/irreversible side effect — cần Human checkpoint bền vững trước action. |
| AGT-S-07 | Self-heal chỉ là cơ chế recovery có giới hạn (opt-in) cho implementation defect trong phạm vi task/file đã approved; không self-approve, commit, push, deploy hoặc mutate phạm vi bị cấm/rủi ro cao. |
| AGT-S-08 | Execution retry không được mở rộng ranh giới task/file, frozen contract, profile binding, exact command, checkpoint hoặc chạm vào công việc material/cross-contract nếu chưa có Human checkpoint được persist. |

---

## 5. Phòng tránh hủy dữ liệu

- Xem trước số dòng bị ảnh hưởng trước thao tác xóa trên production.
- Xóa cascade phải explicit; không dùng `ON DELETE CASCADE` cho business data theo mặc định.
- Script migration phải ghi đường dẫn backup trong output log.
- DB production cần khả năng recovery phù hợp RTO/RPO đã được Spec hoặc operations policy chấp thuận.

---

## 6. Phản hồi khi vi phạm

1. **STOP** — dừng execution ngay.
2. **REVERT** — rollback action vừa thực hiện nếu an toàn và có thể.
3. **ESCALATE** — báo Human owner hoặc Human collaborator được project giao quyết định, kèm evidence.
4. **LOG** — ghi incident vào `.sdd/reviews/safety-incident-<timestamp>.md`.
