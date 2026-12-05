# Vòng đời SDD và sổ đăng ký nhiều feature

> **Lần đầu dùng template?** Làm theo [Bắt đầu nhanh SDD + ADD](../docs/sdd-add-quickstart.md). Đây là lộ trình chính từ Context đến delivery.

## Governance dùng chung

- [`CONSTITUTION.md`](../CONSTITUTION.md): quy tắc chất lượng/bảo mật nghiêm ngặt.
- [`AGENTS.md`](../AGENTS.md): phạm vi và quyền của Agent.
- [`CLAUDE.md`](../CLAUDE.md): bộ nhớ kiến trúc cho con người.
- [`architecture-profile.md`](./architecture-profile.md): binding công nghệ, evidence và exact verification command canonical.
- [`shared_context.md`](./shared_context.md): shared contract/state dùng chung.
- [`constraints/`](./constraints/): ràng buộc toàn cục, nghiệp vụ và an toàn.
- [`mcp-config.yaml`](./mcp-config.yaml): policy MCP/thực thi worker, không phải bằng chứng enforcement runtime.

## Sổ đăng ký feature

| Slug feature | Tên feature | Chủ sở hữu | Trạng thái | Đường dẫn |
| :--- | :--- | :--- | :--- | :--- |
| medicine-inventory | Quản lý danh mục/tồn thuốc, ảnh và gợi ý tên Gemini | Bin | Baseline T001–T009 READY; triển khai Photo/AI đã merge, 76 test PASS; SDD đã chỉnh sửa PENDING HUMAN REVIEW | `.sdd/features/medicine-inventory/CONTEXT.md` |
| api-key-auth | Bảo vệ API inventory bằng static API key | Bin | READY — phạm vi đã approved được xác minh; vòng đời static-key và triển khai live nằm ngoài phạm vi | `.sdd/features/api-key-auth/CONTEXT.md` |
| dose-log | Nhật ký uống thuốc kèm ảnh xác nhận và tiến độ hằng ngày | Bin | TASKS APPROVED — ranh giới T001/T004 và thứ tự lỗi đã approved đã được đối chiếu | `.sdd/features/dose-log/CONTEXT.md` |
| medicine-alarms | Báo thức nhắc uống thuốc theo từng thuốc và liên kết xác nhận bằng ảnh | Bin | SPEC v0.2.0 / PLAN v0.1.1 / TASKS v0.1.1 DRAFT — triển khai hoàn tất, tài liệu đã đối chiếu (thứ tự middleware + `/api/alarms` 400 `details`), 157 test PASS; PENDING HUMAN REVIEW | `.sdd/features/medicine-alarms/CONTEXT.md` |

## Cấu trúc feature

Mỗi feature nằm trong `.sdd/features/{feature-slug}/`:

- `CONTEXT.md`: Intent Packet, Describe-back, Methodology Profile, glossary và question disposition (xử lý câu hỏi).
- `SPEC.md`: executable requirements, Feature Lock và review/lock.
- `PLAN.md`: architecture/data flow, profile evidence, tính nhất quán và rủi ro.
- `TASKS.md`: atomic tasks, owner, command, checkpoint, sizing và delivery trigger.

Context/Spec có thể core-only. Plan/Tasks cần binding/command liên quan từ Architecture Profile đã `APPROVED`.

## Cập nhật artifact

Dùng `/sdd-update --feature=<slug> --artifact=<context|spec|plan|tasks> --bump=<patch|minor|major> --reason="..."` để cập nhật artifact đã approved. `--bump` bắt buộc khi `--artifact=spec`. Cập nhật material sẽ vô hiệu hóa review bị ảnh hưởng, tạo recommendation mới và cần Human review trước downstream work.

## Photo & AI Extraction — bằng chứng hiện tại

- Inventory SPEC v1.0.0 bổ sung REQ-012–016, NFR-008–010, AC13–19; T001–T009 giữ nguyên, extension T010–T014 đang chờ review. Response nullable-name là breaking change cần tương thích phía client.
- AI adapter: src/infra/ai/gemini-medicine-name-extractor.ts (@google/genai), timeout 7s, fail-safe null; shared image-upload.ts và các folder Cloudinary động medicines/dose-logs.
- [Trace Photo/AI](reviews/trace-medicine-inventory-photo-ai.md) và [Post-code Photo/AI](reviews/post-code-medicine-inventory-photo-ai.md) chờ Human review.
- Đối chiếu tài liệu medicine-alarms: SPEC v0.2.0 ghi thứ tự middleware (`request logging → /api auth → express.json() → /api/dose-logs → /api/alarms → shared /api → error capture → errorMapper`) và contract `400 BAD_REQUEST` kèm `details: [{ field, issue }]` chỉ trên `/api/alarms`; 404/409/500 giữ bốn trường ENG-02. Contract `http-error-envelope-v1` (DRAFT) nằm trong `shared_context.md`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` PASS 15 files/157 tests.
- `/sdd-sync: N/A` — `alarm-occurrence-confirmation-v1` v1.0.0 không đổi. Không thay dose-log artifacts; trạng thái chi tiết dose-log xem Human Final Review trong các report delivery hiện có.
- `.sdd/features/medicine-inventory/PLAN.md` tiếp tục là design artifact; không tạo thêm DESIGN.md trùng nội dung. Profile v1.1.0 và các feature artifact v1.0.0 đang chờ review cho phạm vi Photo/AI; các approval lịch sử được giữ riêng.
