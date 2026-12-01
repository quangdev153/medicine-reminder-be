# Vòng đời SDD và sổ đăng ký nhiều feature

> **Lần đầu dùng template?** Làm theo [Bắt đầu nhanh SDD + ADD](../docs/sdd-add-quickstart.md). Đây là lộ trình chính từ Context đến delivery.

## Governance dùng chung

- [`CONSTITUTION.md`](../CONSTITUTION.md): hard quality/security rules.
- [`AGENTS.md`](../AGENTS.md): phạm vi và quyền của Agent.
- [`CLAUDE.md`](../CLAUDE.md): bộ nhớ kiến trúc cho con người.
- [`architecture-profile.md`](./architecture-profile.md): tech binding, evidence và exact verification command canonical.
- [`shared_context.md`](./shared_context.md): shared contract/state.
- [`constraints/`](./constraints/): global, business và safety constraints.
- [`mcp-config.yaml`](./mcp-config.yaml): MCP/worker-execution policy, không phải runtime enforcement evidence.

## Sổ đăng ký feature

| Feature slug | Tên feature | Owner | Status | Path |
| :--- | :--- | :--- | :--- | :--- |
| medicine-inventory | Quản lý danh mục/tồn thuốc, ảnh và gợi ý tên Gemini | Bin | Baseline T001–T009 READY; Photo/AI implementation merged, 76 tests PASS; revised SDD PENDING HUMAN REVIEW | `.sdd/features/medicine-inventory/CONTEXT.md` |
| api-key-auth | Bảo vệ API inventory bằng static API key | Bin | READY — approved scope verified; static-key lifecycle and live deployment remain out of scope | `.sdd/features/api-key-auth/CONTEXT.md` |
| dose-log | Nhật ký uống thuốc kèm ảnh xác nhận và tiến độ hằng ngày | Bin | TASKS APPROVED — T001/T004 boundaries and approved failure ordering reconciled | `.sdd/features/dose-log/CONTEXT.md` |

## Cấu trúc feature

Mỗi feature nằm trong `.sdd/features/{feature-slug}/`:

- `CONTEXT.md`: Intent Packet, Describe-back, Methodology Profile, glossary và question disposition.
- `SPEC.md`: executable requirements, Feature Lock và review/lock.
- `PLAN.md`: architecture/data flow, profile evidence, consistency và risk.
- `TASKS.md`: atomic tasks, owner, command, checkpoint, sizing và delivery trigger.

Context/Spec có thể core-only. Plan/Tasks cần binding/command liên quan từ Architecture Profile đã `APPROVED`.

## Cập nhật artifact

Dùng `/sdd-update --feature=<slug> --artifact=<context|spec|plan|tasks> --bump=<patch|minor|major> --reason="..."` để cập nhật artifact đã approved. `--bump` bắt buộc khi `--artifact=spec`. Update material invalidate review bị ảnh hưởng, tạo recommendation mới và cần Human review trước downstream work.

## Photo & AI Extraction — current evidence

- Inventory SPEC v1.0.0 bổ sung REQ-012–016, NFR-008–010, AC13–19; T001–T009 giữ nguyên, extension T010–T014 pending review. Nullable-name response là breaking change cần client compatibility.
- AI adapter: src/infra/ai/gemini-medicine-name-extractor.ts (@google/genai), timeout 7s, fail-safe null; shared image-upload.ts và dynamic Cloudinary folders medicines/dose-logs.
- [Trace Photo/AI](reviews/trace-medicine-inventory-photo-ai.md) và [Post-code Photo/AI](reviews/post-code-medicine-inventory-photo-ai.md) chờ Human review.
- `/sdd-sync: N/A` — `alarm-occurrence-confirmation-v1` v1.0.0 unchanged. Không thay dose-log artifacts; trạng thái chi tiết dose-log xem Human Final Review trong các report delivery hiện có.
- `.sdd/features/medicine-inventory/PLAN.md` tiếp tục là design artifact; không tạo thêm DESIGN.md trùng nội dung. Profile v1.1.0 và các feature artifact v1.0.0 đang pending review cho phạm vi Photo/AI; historical approvals được giữ riêng.
