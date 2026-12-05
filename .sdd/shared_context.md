# Ngữ cảnh ownership, execution và API contract

# Phiên bản: 2.0.0
# Cập nhật lần cuối: 2026-09-16
# Agent dẫn dắt: Orchestrator (@main-agent)
# Quyền sở hữu dự án: solo
# Thực thi agent: direct

> `Project Ownership` là nguồn canonical cho human governance và delivery: `solo` có một Human project owner; `team` có nhiều Human collaborator và là mặc định. `Agent Execution` là nguồn canonical cho cách thực thi: `direct` chạy task trong session hiện tại; `orchestrated` cho phép `/add-execute` điều phối một hoặc nhiều worker sau khi runtime capability được quan sát. Hai trục độc lập; không suy số Human từ số Agent hoặc ngược lại.
>
> Trong một transition release, legacy `# Collaboration Mode: solo|team` chỉ được đọc khi **cả hai** header mới không tồn tại: `solo` map thành `solo/direct`, `team` map thành `team/orchestrated`. Legacy state phải báo migration warning và không được tự rewrite. Invocation mới không nhận `--team-size`, `--project-ownership` hoặc `--agent-execution`.
>
> **Resolver bắt buộc cho mọi consumer:** (1) chỉ dùng canonical khi có đúng một header hợp lệ cho mỗi trục. (2) Khi cả hai canonical header vắng mặt, chỉ dùng đúng một legacy header `# Collaboration Mode: solo|team`; header duplicate hoặc malformed là `BLOCKED`. Map header hợp lệ thành legacy pair rồi báo migration warning. (3) Thiếu, trùng hoặc malformed canonical header là `BLOCKED`; không fallback legacy. (4) Khi có canonical header, legacy header không được dùng để resolve và phải được ghi migration cleanup. `/add-execute` persist source của resolution trong Execution Record, không ghi invocation override.

---

## 1. Human ownership và Agent execution

| Project ownership | Trách nhiệm của Human | Chính sách delivery |
| :--- | :--- | :--- |
| `solo` | Một Human project owner; họ có thể tự persist Human Final Review. | Delivery trực tiếp do Human sở hữu sau validation/review; không bắt buộc PR. |
| `team` | Nhiều Human collaborator; collaborator được project ủy quyền có thể persist Human Final Review. | Luồng remote PR/review. |

| Agent execution | Hành vi |
| :--- | :--- |
| `direct` | Agent hiện tại thực thi `/add-execute`; vẫn cần Shadow Plan, Action Record, checkpoint, exact command và validation. |
| `orchestrated` | `/add-execute` điều phối worker sau khi runtime Claude Code `Agent` availability được quan sát; unavailable là `BLOCKED`, không fallback sang direct. |

Human Final Review, Architecture Profile, quyền sở hữu shared contract, checkpoint material-state, validation và an toàn delivery không được nới lỏng bởi bất kỳ kết hợp nào. Agent không self-approve hoặc `git push`.

---

## 2. Agent roles và ownership boundary

Các role dưới đây là mẫu cho `Agent Execution: orchestrated`, dùng được trong cả `solo` và `team`. Project ownership chỉ quyết định trách nhiệm của Human; không giới hạn số Agent.

| Tên Agent | Vai trò / chuyên môn | Ownership boundary |
| :--- | :--- | :--- |
| `@lead-architect` | Governance Plan và shared contract | `.sdd/`, `CLAUDE.md`; sau khi template phát hành, `CONSTITUTION.md` chỉ thay đổi qua RFC đã `APPROVED` |
| `@backend-agent` | Usecase và domain | `src/domain/`, `src/usecase/` |
| `@infra-agent` | DB, cache và integration | `src/infra/`, `tests/integration/` |
| `@interface-agent` | HTTP/event adapter, DTO và presenter | `src/interface/` |
| `@tester-agent` | Verification và E2E | `tests/unit/`, `tests/e2e/` |

`/add-execute` tạo Execution Record, chọn task hoặc feature snapshot, cấp task execution grant, gọi worker khi route orchestrated đã được persist và runtime capability đã được quan sát, rồi validate integration. Chỉ contract owner được thay đổi shared artifact. Mỗi grant có opaque consumer reference do `/add-execute` cấp trước direct action hoặc handoff; mỗi worker nhận feature, task ID, task execution grant ID/attempt, consumer reference, trạng thái vòng đời `DISPATCHED`, trạng thái tiêu thụ `UNCONSUMED`, bằng chứng host execution-claim gắn với feature/task/grant/route/consumer khi có, frozen contract version, profile version, binding liên quan, evidence, exact command được phép chạy, ranh giới ownership/file, allowed action/checkpoint, audit evidence reference và MCP policy profile. Markdown record chỉ là bằng chứng hợp tác (cooperative evidence); consumer reference không chứng minh host đã ngăn replay. Khi host claim không khả dụng, runtime enforcement phải ghi `UNVERIFIED` và không được claim khả năng ngăn replay ở mức host; claim đã ghi bị stale hoặc không khớp là `BLOCKED`. Worker trả consumer và consumption evidence; chỉ `/add-execute` được allocate, revoke, retire hoặc renew grant. Worker chỉ được yêu cầu thay đổi contract, không tự áp dụng; Agent không được thêm package, adapter, path hoặc command ngoài profile đã approved.

Execution evidence lưu dưới `## Trạng thái bàn giao hiện tại` của feature `TASKS.md`. Runtime identity/enforcement phải ghi `VERIFIED` hoặc `UNVERIFIED` theo bằng chứng host đã quan sát; `.sdd/mcp-config.yaml` là đặc tả policy, không phải chứng cứ enforcement. Historical Dispatch Record giữ bằng chứng immutable nhưng không cấp authority cho invocation mới.

## 2. Quy tắc thay đổi shared contract (Shared-contract mutation rule)

1. Mọi agent đọc frozen contract record trước khi đổi interface, event, DTO, state hoặc hành vi dùng chung.
2. Chỉ contract owner hoặc Lead được sửa contract. Sub-agent phát hiện drift hoặc cần thay đổi ngoài ownership phải dừng, ghi evidence và gửi change request cho owner.
3. Shared contract chỉ dùng shape trung lập công nghệ (technology-neutral) cho đến khi adapter binding được Architecture Profile approve.
4. Contract change phải cập nhật producer, consumers, compatibility và evidence liên kết; sau đó quyết định `/sdd-trace` và `/sdd-sync` theo Action Record.

## 3. Bản ghi shared contract đã đóng băng (Frozen shared-contract record)

Dùng một record cho từng contract đã fixed. Giữ placeholder khi chưa có contract thay vì suy đoán API syntax.

```markdown
### Contract: <contract-id>
- Version: <version>
- Status: DRAFT | FROZEN | SUPERSEDED
- Producer: <feature or component>
- Consumers: <feature/component list or none>
- Owner: <Lead or named role>
- Shape and semantics: <technology-neutral data/behavior contract>
- Compatibility: compatible | migration required | pending decision
- Linked requirements/tasks: <REQ-XXX, T00X>
- Review and execution evidence: <review/action-record reference>
- Last sync: <date and reason>
- Unresolved decision: <none or decision owner>
```

*(Đã có contract `alarm-occurrence-confirmation-v1` được Human owner Bin phê duyệt và đóng băng ngày 2026-11-24. Các contract mới tiếp theo ghi theo mẫu dưới đây.)*

### Contract: alarm-occurrence-confirmation-v1
- Phiên bản: 1.0.0
- Trạng thái: FROZEN
- Bên sản xuất: Feature Alarm
- Bên tiêu thụ: Feature Inventory / `ConfirmTakenUseCase`
- Chủ sở hữu: Human project owner — Bin
- Shape và ngữ nghĩa: `alarm-occurrence-id` là định danh ổn định, duy nhất cho từng lần phát sinh báo thức; request xác nhận “Đã uống” trùng cùng identifier phải trả về thành công nhưng không trừ tồn lần thứ hai. Contract giữ technology-neutral và không bao gồm lịch báo thức hoặc số lần/ngày.
- Tương thích: compatible; producer phải cung cấp stable `alarm-occurrence-id` trước integration.
- Yêu cầu/task liên kết: `REQ-006`, `REQ-007`, `REQ-008`, `NFR-002`, `T001`, `T003`, `T005`, `T006`, `T007`, `T009`
- Bằng chứng review và thực thi: Human checkpoint Bin 2026-11-24; T001 đóng băng và đồng bộ contract; Spec v0.1.2 `APPROVED & LOCKED`; Plan v0.1.0 `APPROVED`; T003/T004/T005 hoàn tất với post-code review và trace review đã approved; tích hợp composition T006 trong Execution Record `E-medicine-inventory-T006-A1` của `TASKS.md`; đối chiếu delivery T009 trong `E-medicine-inventory-all-A2`; Human ủy quyền sync 2026-11-25.
- Đồng bộ lần cuối: 2026-11-25 — đồng bộ tích hợp producer/consumer T006, đối chiếu tại T009; shape/version của contract không đổi; stable occurrence-id được composition của Inventory tiêu thụ.
- Quyết định chưa giải quyết: không còn cho định danh occurrence ổn định, ngữ nghĩa xác nhận trùng lặp hoặc mapping consumer T006; T007 có chín unit test domain/usecase, trong khi việc persist/concurrency thực tế trên Atlas vẫn chưa được xác minh và cần một task test có checkpoint riêng nếu tiếp tục theo hướng này.

### Contract: medicine-alarm-schedule-v1
- Phiên bản: 1.0.0
- Trạng thái: DRAFT
- Bên sản xuất: Feature Alarm / `medicine-alarms`
- Bên tiêu thụ: Feature dose-log (liên kết `alarmId`), lập lịch nhắc nhở phía Frontend
- Chủ sở hữu: Human project owner — Bin
- Shape và ngữ nghĩa: Mỗi alarm thuộc đúng một `medicine-id`, có `time` (`HH:mm`), `days-of-week` (ISO `1..7`, mặc định đủ 7 ngày), `enabled`, `repeat-interval-minutes` (mặc định `5`, `1..1440`) và `max-repeats` (mặc định `6`, `1..50`). `medicine-id` bất biến sau khi tạo. Một intake confirmation có thể tham chiếu `alarm-id` tùy chọn; `alarm-id` phải tồn tại và thuộc đúng `medicine-id`, nếu không trả `404`/`409`. Xác nhận intake không mutate alarm; response trả `alarm-id` làm tín hiệu hoàn tất lượt nhắc. Không bao gồm scheduler/push server-side.
- Tương thích: additive; `alarm-id` trên dose log là optional nên log cũ vẫn hợp lệ và frozen `alarm-occurrence-confirmation-v1` không đổi.
- Yêu cầu/task liên kết: `REQ-002`–`REQ-008`, `T001`–`T008`
- Bằng chứng review và thực thi: implementation `src/domain/medicine-alarm.ts` … `src/shared/medicine-alarm-composition.ts`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` PASS 15 files/157 tests; contract 400 `details` của `/api/alarms` và thứ tự middleware của app được chứng minh trong `src/interface/http/medicine-alarm-routes.ts`, `src/shared/app.ts` cùng các test route/app tương ứng.
- Đồng bộ lần cuối: tài liệu được đối chiếu với thứ tự middleware và error envelope đã triển khai; shape/version của contract không đổi.
- Quyết định chưa giải quyết: Human Final Review cho contract DRAFT và các artifact.

### Contract: http-error-envelope-v1
- Phiên bản: 1.0.0
- Trạng thái: DRAFT — implementation đã được quan sát; chờ Human review
- Bên sản xuất: Tầng interface HTTP (`src/shared/app.ts`, error mapper cấp route)
- Bên tiêu thụ: Mọi feature `/api` và xử lý lỗi phía Frontend
- Chủ sở hữu: Human project owner — Bin
- Shape và ngữ nghĩa:
  - **Thứ tự middleware (canonical):** request logging → `/api` API-key guard → `express.json()` → router `/api/dose-logs` → router `/api/alarms` → router inventory `/api` dùng chung → request error capture → global error mapper. `express.json()` MUST chạy trước router `/api/alarms` và `/api/dose-logs` để validation JSON thấy được body đã gửi.
  - **Error envelope cơ sở (ENG-02):** `{ error_code, message, request_id, timestamp }` cho 401, 404, 409, 400 từ `DomainError` và 500. `request_id` là UUID do server sinh; `timestamp` là thời điểm ISO-8601.
  - **Envelope validation của alarm:** một `ZodError` trên `/api/alarms` trả HTTP 400 với `error_code: "BAD_REQUEST"`, `message: "Invalid request"` và `details: [{ field, issue }]`, trong đó `field` là đường dẫn issue của Zod dạng dấu chấm (`"(root)"` khi rỗng) và `issue` là thông điệp validation của Zod. Mỗi trường lỗi có một entry.
  - **Không tiết lộ thông tin:** error body không bao giờ lặp lại giá trị đã gửi, stack trace, credential, chi tiết provider hoặc raw request body. Request log làm sạch `data:` URI và cắt thông điệp lỗi còn 500 ký tự.
  - **Phạm vi của `details`:** chỉ `/api/alarms`; error mapper của route dose-log và `errorMapper` toàn cục giữ shape ENG-02 bốn trường, không có `details`.
- Tương thích: additive cho client alarm vốn bỏ qua các trường lạ; shape ENG-02 cơ sở không đổi với mọi route khác.
- Yêu cầu/task liên kết: `REQ-001`, `REQ-008`, `AC9`–`AC12`, `T004`, `T005`, `T008`, `T009`
- Bằng chứng review và thực thi: `src/shared/app.ts`; `src/interface/http/medicine-alarm-routes.ts`; `tests/interface/http/medicine-alarm-routes.test.ts`; `tests/shared/app.test.ts`; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` PASS 15 files/157 tests.
- Đồng bộ lần cuối: tài liệu được đối chiếu với implementation hiện tại; không thay đổi application code.
- Quyết định chưa giải quyết: Human Final Review cho contract DRAFT.

