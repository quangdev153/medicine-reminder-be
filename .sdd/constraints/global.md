# Tầng ràng buộc 1: Kỹ thuật dùng chung (Constraint Layer 1)
# Phiên bản: 1.0.0
# Phạm vi: Mọi Agent, mọi feature — baseline không thể tự suy đoán
# Tham chiếu: Slide 10.4 — Phân cấp ràng buộc 3 lớp

---

## 1. Tech stack và package

`.sdd/architecture-profile.md` là nguồn sự thật duy nhất cho runtime, HTTP framework, database, ORM/query layer, cache, message broker, validation, test framework và runnable command.

- Agent chỉ dùng binding có `APPROVED` và evidence trong Architecture Profile.
- Không suy đoán stack từ tên thư mục, convention hay package quen thuộc.
- Package mới cần phù hợp binding đã approved và Human approval trước khi thêm dependency.
- `eval` và `Function()` constructor bị cấm vì rủi ro bảo mật.
- Không dùng package deprecated khi có native platform API phù hợp, trừ khi Architecture Profile hoặc RFC đã approved nêu rõ lý do.

---

## 2. Quy ước tên

| Loại | Quy ước | Ví dụ |
| :--- | :--- | :--- |
| File nguồn | kebab-case | `order-repository.ts` |
| Class / type | PascalCase | `OrderRepository` |
| Hằng số | SCREAMING_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Biến môi trường | SCREAMING_SNAKE_CASE | `DATABASE_URL` |
| File test | Theo test framework đã approved | `order-service.spec.ts` |
| SDD artifact | UPPERCASE.md | `SPEC.md`, `PLAN.md` |
| Script | kebab-case | `self-heal.sh` |

---

## 3. Giới hạn kích thước code

- File nguồn tối đa **200 dòng**; tách module khi vượt ngưỡng.
- SDD artifact `SPEC.md` và `PLAN.md` tối đa **300 dòng**.
- Body function/method tối đa **50 dòng**; tách helper nếu cần.

---

## 4. Secret và cấu hình runtime

- Secret chỉ dùng qua cơ chế secret/configuration đã được Architecture Profile hoặc operations policy chấp thuận; không ghi inline.
- Khi project chọn environment variable, mô tả biến bắt buộc trong `.env.example`; không commit `.env`.
- Khi implementation bootstrap runtime đã được chọn, phải validate cấu hình bắt buộc và trả về application error phù hợp; không tự áp class hoặc API chưa có trong binding.
