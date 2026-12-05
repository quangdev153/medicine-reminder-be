# Nhiệm vụ — api-key-auth

- Phiên bản: 0.1.0
- Trạng thái: APPROVED
- Feature: `api-key-auth`
- Context: `.sdd/features/api-key-auth/CONTEXT.md` — `APPROVED`
- Specification: `.sdd/features/api-key-auth/SPEC.md` v0.1.0 — `APPROVED & LOCKED`
- Plan: `.sdd/features/api-key-auth/PLAN.md` v0.1.0 — `APPROVED`
- Architecture Profile: `.sdd/architecture-profile.md` v1.0.0 — `APPROVED`
- Project Ownership: `solo`
- Agent Execution: `direct`
- Người ra quyết định: Human project owner — Bin
- Lưu ý execution: Việc task sẵn sàng không cấp execution grant. Chỉ `/add-execute` mới có thể cấp grant gắn với task sau preflight và Human checkpoint.

## Thứ tự task và đồ thị phụ thuộc

```text
T001 ─┐
      ├──> T002 ───> T003 ───> T004 ───> T005
T001 ─┘
```

- `T001`: triển khai middleware so sánh API-key độc lập và trả unauthorized response.
- `T002`: validate runtime configuration và compose middleware trước `/api`; thêm `.env.example`.
- `T003`: thêm test tập trung cho middleware, cấu hình lúc khởi động và route coverage; bị chặn bởi T001 và T002.
- `T004`: chạy validation typecheck, lint và test đã approve; bị chặn bởi T003.
- `T005`: thực hiện quyết định trace/sync và post-code security review được persist; bị chặn bởi T004.

- `[x]` T001 — Triển khai API-key authentication middleware.
- `[x]` T002 — Tích hợp fail-fast configuration và route guard.
- `[x]` T003 — Thêm test xác thực và composition.
- `[x]` T004 — Chạy các lệnh verification đã approve.
- `[x]` T005 — Hoàn tất trace, quyết định sync và post-code security review.

## Điểm kiểm soát thực thi của con người

- **Trạng thái:** APPROVED
- **Người review:** Bin
- **Thời điểm review:** 2026-11-26T18:57:26+07:00
- **Task đã approve:** T001, T002, T003, T004, T005
- **Scope quan trọng đã approve:** Middleware bảo vệ `/api` bằng `x-api-key` và `crypto.timingSafeEqual`; runtime `API_KEY` fail-fast; `.env.example`; HTTP 401 contract theo ENG-02; bộ test Vitest; validation, trace/sync decision và post-code security review.
- **Ranh giới:** Chỉ các file/path và exact commands đã ghi trong từng task; không thêm package, secret, database mutation, deployment hoặc scope ngoài Feature Lock.

## Bản ghi task

### [x] T001 — Triển khai middleware xác thực API-key
- Tham chiếu intent: Intent Packet WHAT/DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-002`, `#REQ-003`, `#REQ-004`, `#REQ-005`, `#NFR-003`, `#NFR-004`, `#NFR-005`.
- Input và kết quả kỳ vọng: Các dependency Express 5/TypeScript hiện có và contract ENG-02 đã approve; output là middleware đọc `x-api-key` chính xác, từ chối giá trị thiếu/rỗng/không hợp lệ/khác độ dài bằng HTTP 401, chỉ dùng `crypto.timingSafeEqual` cho buffer cùng độ dài, và trả đúng `error_code`, `message`, `request_id`, `timestamp` với UUID do server sinh và timestamp UTC ISO-8601.
- Ranh giới layer và file: Chỉ tạo `src/interface/http/api-key-auth-middleware.ts`; không thay đổi domain/usecase/infra và không log key material.
- Người sở hữu và phụ thuộc: Human project owner — Bin; `blockedBy: none`.
- Ước lượng công sức: 2–3 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và lệnh verification chính xác: TypeScript/Node.js/Express đã approve trong Architecture Profile; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Loại scope: permission/security + shared/public API contract.
- Human checkpoint: bắt buộc; Plan v0.1.0 đã được Human approve và lộ trình security review; execution vẫn cần grant `/add-execute` gắn với task.
- Shared contract và sync-back: Tạo HTTP contract 401 mới từ REQ-005; không frozen contract nào trong `.sdd/shared_context.md` bị thay đổi. `/sdd-trace` bắt buộc; quyết định `/sdd-sync` được ghi nhận khi delivery.
- Lộ trình review rủi ro cao: Human project owner review constant-time comparison, exact matching, field error an toàn và việc không tiết lộ secret.
- Post-code review: bắt buộc; post-code security review được persist sau implementation và validation.
- Mức sẵn sàng execution: single-owned; direct; ranh giới độc quyền `src/interface/http/api-key-auth-middleware.ts`.

### [x] T002 — Tích hợp cấu hình fail-fast và guard route
- Tham chiếu intent: Intent Packet WHAT/DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-001`, `#REQ-003`, `#REQ-006`, `#NFR-001`, `#NFR-002`, `#NFR-005`, `#NFR-006`; acceptance criterion 13.
- Input và kết quả kỳ vọng: Middleware của T001 và `src/shared/app.ts` hiện có; output validate `process.env.API_KEY` không rỗng trước khi trả về app, mount middleware trước các route `/api`, giữ nguyên behavior ngoài `/api` và thêm template runtime `API_KEY=` để trống.
- Ranh giới layer và file: Sửa `src/shared/app.ts`; tạo `.env.example`; không sửa `.env`, route controller, business usecase, file persistence, package manifest hoặc lockfile.
- Người sở hữu và phụ thuộc: Human project owner — Bin; `blockedBy: T001`.
- Ước lượng công sức: 1–2 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và lệnh verification chính xác: TypeScript/Node.js/Express/npm đã approve; `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`.
- Loại scope: permission/security + runtime configuration + shared/public API contract.
- Human checkpoint: bắt buộc; Plan và quyết định runtime configuration đã được Human approve; không thêm secret thật.
- Shared contract và sync-back: Tích hợp producer middleware tại composition boundary `/api`; không thay đổi frozen contract hiện có. `/sdd-trace` bắt buộc; `/sdd-sync` không bắt buộc trừ khi Human chỉ định contract 401 là shared cross-feature contract.
- Lộ trình review rủi ro cao: Human project owner review fail-fast behavior, thứ tự mount, route coverage và tính an toàn secret của `.env.example`.
- Post-code review: bắt buộc; review app composition và runtime configuration cùng T001.
- Mức sẵn sàng execution: sequential-handoff; direct; ranh giới độc quyền `src/shared/app.ts` và `.env.example`; handoff từ T001.

### [x] T003 — Thêm kiểm thử xác thực và ghép nối
- Tham chiếu intent: Intent Packet DoD; `@ears .sdd/features/api-key-auth/SPEC.md#REQ-001` đến `#REQ-006`, `#NFR-001` đến `#NFR-006`; acceptance criteria 1–13.
- Input và kết quả kỳ vọng: Implementation T001/T002; output là test chứng minh cấu hình thiếu/rỗng fail an toàn, cấu hình hợp lệ khởi tạo được, key thiếu/sai/rỗng/có khoảng trắng/khác độ dài trả 401 an toàn, giá trị cùng độ dài đi qua đường so sánh timing-safe, key hợp lệ tới được behavior inventory, path `/api` không tồn tại bị gate và path ngoài `/api` không bị guard mới.
- Ranh giới layer và file: Chỉ tạo/cập nhật file test và test fixture trong `tests/`; không sửa source để test pass và không dùng live database/external request.
- Người sở hữu và phụ thuộc: Human project owner — Bin; `blockedBy: T001, T002`.
- Ước lượng công sức: 3–4 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và lệnh verification chính xác: Vitest/Express/TypeScript đã approve; `npx vitest run --passWithNoTests`, cùng `npx tsc --noEmit` và `npx eslint .` sau khi thêm test.
- Loại scope: none; test không mutate production hoặc live business data.
- Human checkpoint: bắt buộc; checkpoint chỉ cho test trong Plan đã approve; không được dùng live DB hoặc credential thật. Giá trị test phải là dữ liệu tổng hợp và không được in ra output.
- Shared contract và sync-back: Xác minh contract 401 mới và ranh giới route; không thay đổi `.sdd/shared_context.md`. `/sdd-trace` bắt buộc; `/sdd-sync` chỉ khi test phát hiện contract drift, ngược lại N/A kèm bằng chứng.
- Lộ trình review rủi ro cao: Human project owner review coverage của các trường hợp fail-closed và không tiết lộ secret.
- Post-code review: bắt buộc vì test xác minh security/public contract; bao gồm bằng chứng test được phát hiện.
- Mức sẵn sàng execution: single-owned; direct; ranh giới độc quyền `tests/`.

### [x] T004 — Chạy các lệnh kiểm chứng đã phê duyệt
- Tham chiếu intent: Intent Packet DoD; toàn bộ requirement đã lock và bằng chứng trong Plan Consistency Map.
- Input và kết quả kỳ vọng: Thay đổi source/test của T004; output là kết quả được ghi nhận cho mọi lệnh đã approve, cùng xác nhận rằng Vitest đã phát hiện và chạy các test mới thay vì chỉ dựa vào `--passWithNoTests`.
- Ranh giới layer và file: Không sửa source, test, config hay tài liệu; chỉ bổ sung bằng chứng execution/validation thông qua route handoff task được quản trị.
- Người sở hữu và phụ thuộc: Human project owner — Bin; `blockedBy: T003`.
- Ước lượng công sức: 1 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và lệnh verification chính xác: Đúng các lệnh đã approve của Architecture Profile v1.0.0: `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests`; Build `N/A`.
- Loại scope: none.
- Human checkpoint: bắt buộc; các lệnh validation đã approve không cấp quyền execution; grant gắn với task và preflight vẫn bắt buộc.
- Shared contract và sync-back: Ghi nhận verification đối chiếu trace REQ/NFR; `/sdd-trace` bắt buộc; quyết định `/sdd-sync` được chuyển sang T005.
- Lộ trình review rủi ro cao: N/A với việc chạy lệnh; escalate mọi lỗi hoặc output secret bất ngờ cho Human owner.
- Post-code review: bắt buộc sau khi validation thành công vì source, runtime configuration và public security contract đã thay đổi.
- Mức sẵn sàng execution: sequential-handoff; direct; ranh giới độc quyền là bằng chứng validation; handoff từ T003.

### [ ] T005 — Hoàn tất truy vết, quyết định đồng bộ và đánh giá bảo mật sau code
- Tham chiếu intent: Intent Packet DoD; Feature Lock đã lock, toàn bộ `REQ-001`–`REQ-006` và `NFR-001`–`NFR-006`.
- Input và kết quả kỳ vọng: Bằng chứng validation của T004 và feature đã triển khai; output là bằng chứng trace/review được persist, quyết định `/sdd-sync` tường minh, bản ghi rủi ro tồn dư và mức sẵn sàng Human Final Review cho delivery.
- Ranh giới layer và file: Chỉ `.sdd/reviews/post-code-api-key-auth-<delivery-or-timestamp>.md` và các artifact trace/sync SDD được quản trị; không sửa implementation để che giấu phát hiện và không thay đổi frozen inventory contract.
- Người sở hữu và phụ thuộc: Human project owner — Bin; `blockedBy: T004`.
- Ước lượng công sức: 2–3 giờ.
- Tín hiệu sizing: within-guideline.
- Binding profile và lệnh verification chính xác: Dùng kết quả đã approve được ghi nhận từ `npx tsc --noEmit`, `npx eslint .` và `npx vitest run --passWithNoTests`; không có lệnh mới.
- Loại scope: permission/security + runtime configuration + bằng chứng review shared/public contract.
- Human checkpoint: bắt buộc; post-code Human security review là bắt buộc trước khi hoàn tất delivery hoặc Git validation `READY`.
- Shared contract và sync-back: Xác nhận producer/consumer và tính tương thích của contract 401 mới; ghi `/sdd-sync` là N/A kèm lý do nếu contract vẫn cục bộ trong feature, ngược lại chỉ cập nhật shared contract khi có ủy quyền của Human. `/sdd-trace` bắt buộc.
- Lộ trình review rủi ro cao: Human project owner review ranh giới đã thay đổi, coverage REQ/NFR, kết quả exact command, secret handling, rủi ro tồn dư và quyết định sync.
- Post-code review: bắt buộc; task này tạo báo cáo `.sdd/reviews/post-code-api-key-auth-<delivery-or-timestamp>.md` được persist.
- Mức sẵn sàng execution: sequential-handoff; direct; ranh giới độc quyền review/bằng chứng; handoff từ T004.

## Rủi ro và ràng buộc bàn giao

- Không task nào được in, log, commit hoặc persist API key thật hay credential được gửi lên.
- Không task nào thêm package, database schema, migration, deployment command, health route, account system, key rotation hoặc rate limiting.
- Nếu test không thể xác minh một requirement mà không thay đổi scope đã lock, dừng lại và yêu cầu Human review thay vì làm yếu requirement.
- Nếu một lệnh verification thất bại, giữ nguyên bằng chứng lỗi và không tuyên bố delivery sẵn sàng.
- `/add-execute` phải cấp grant gắn với task mới; việc task sẵn sàng và Human Final Review tự chúng không cấp quyền execution.

## Trạng thái bàn giao hiện tại

- Execution gần nhất: `E-api-key-auth-T005-A1` — direct; T005 COMPLETED.
- Runtime identity/enforcement: UNVERIFIED — không quan sát thấy execution claim do host kiểm soát; grant dạng Markdown chỉ là bằng chứng hợp tác.
- T001: COMPLETED — API-key middleware đã triển khai; xem post-code review đã approve.
- T002: COMPLETED — fail-fast config và guard `/api` đã tích hợp; `.env.example` không chứa secret.
- T003: COMPLETED — 24 test trên 4 file đã pass.
- T004: COMPLETED — các lệnh typecheck, lint và test đã approve chính xác pass với exit code 0.
- T005: COMPLETED — trace coverage, quyết định `/sdd-sync` N/A, post-code security review đã approve và bằng chứng verification chính xác đã được ghi nhận.
- Feature delivery: READY cho scope API-key authentication đã approve; không tuyên bố về live deployment hoặc enforcement execution ở cấp host.

## Execution Record — E-api-key-auth-T005-A1

- Coordinator: `/add-execute --feature=api-key-auth --task=T005` direct trong phiên hiện tại
- Project ownership: solo
- Agent execution: direct
- Governance resolution: canonical; invocation axis overrides: none
- Feature: `api-key-auth`
- Selection/tasks/state: `task=T005`; sequential-handoff; COMPLETED
- Task execution grants: T005; grant ID `G-api-key-auth-T005-A1`; attempt 1; route=direct; task grant state=RUNNING; consumption state=CONSUMED; consumer reference được cấp cho phiên này; bằng chứng consumption: grant khớp được persist dưới dạng RUNNING/CONSUMED trước Shadow Plan/action
- Bằng chứng host execution-claim: UNVERIFIED — không quan sát thấy atomic claim do host kiểm soát
- Ownership và frozen contract: chỉ `.sdd/reviews/` và bằng chứng trace/sync SDD được quản trị; không thay đổi frozen contract; contract 401 cục bộ trong feature
- Profile/checkpoint/commands: Architecture Profile v1.0.0 APPROVED; Human checkpoint APPROVED bởi Bin lúc 2026-11-26T18:57:26+07:00; exact commands `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Bằng chứng runtime identity: UNVERIFIED
- Bằng chứng runtime enforcement: UNVERIFIED — bằng chứng Markdown chỉ mang tính hợp tác
- Worker/host task references: direct; không có worker
- Attempt và số lần retry: attempt 1; consecutive failures 0; maximum 5
- Shadow Plan: đối chiếu trace REQ-001–REQ-006/NFR-001–NFR-006 đã lock với bằng chứng implementation/test hiện có; xác nhận báo cáo post-code security đã được Human approve và quyết định `/sdd-sync` N/A cục bộ trong feature; không sửa source hay frozen inventory contract.
- Kết quả/tích hợp/blocker/sync-back: T005 hoàn tất; post-code review APPROVED; exact commands PASS; `/sdd-trace` coverage PASS; `/sdd-sync` N/A vì contract 401 vẫn cục bộ trong feature và không frozen shared contract nào bị thay đổi; không còn blocker tồn dư trong scope đã approve.

## Action Record — T005

- Actor: Agent thông qua `/add-execute --feature=api-key-auth --task=T005` (direct)
- Scope và ranh giới file đã approve: `.sdd/reviews/post-code-api-key-auth-t005.md` và bằng chứng trace/sync SDD được quản trị; không thay đổi source và không thay đổi frozen contract
- Binding profile và exact commands: Architecture Profile v1.0.0 APPROVED; exact commands được ghi nhận `npx tsc --noEmit`, `npx eslint .`, `npx vitest run --passWithNoTests`
- Loại thay đổi trạng thái: permission/security + runtime configuration + bằng chứng review shared/public contract
- Human checkpoint: Human Execution Checkpoint trong `.sdd/features/api-key-auth/TASKS.md` APPROVED bởi Bin lúc 2026-11-26T18:57:26+07:00
- Task execution grant: `G-api-key-auth-T005-A1`; route=direct; consumer reference được cấp cho phiên này; bằng chứng consumption được persist dưới dạng RUNNING/CONSUMED trước Shadow Plan/action
- Bằng chứng host execution-claim: UNVERIFIED — không quan sát thấy atomic claim do host kiểm soát
- Hành động và kết quả: Đối chiếu báo cáo post-code đã approve, xác minh trace/sync disposition và ghi nhận hoàn tất T005 mà không thay đổi source
- Lộ trình validation: `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run --passWithNoTests` PASS — 4 test file, 24 test; audit PASS; trace PASS; sync N/A
- Post-code review: `.sdd/reviews/post-code-api-key-auth-t005.md` — Human Final Review APPROVED bởi Bin
- Blocker tồn dư: không có trong scope đã approve; runtime identity/enforcement vẫn UNVERIFIED
- Quyết định sync-back: `/sdd-trace` PASS; `/sdd-sync` N/A — không shared cross-feature contract nào được tạo hoặc sửa

## Định nghĩa hoàn thành

- [ ] Các task là nguyên tử, có thứ tự, có ranh giới và có thể kiểm chứng.
- [ ] Mọi task xác định owner, phụ thuộc, path, layer, loại scope, checkpoint, exact command, lộ trình review và mức sẵn sàng execution.
- [ ] Mọi requirement đã lock và acceptance criteria của Plan đều có task bao phủ.
- [ ] Không task nào vượt quá Feature Lock hoặc Ngoài phạm vi.
- [ ] Không có secret, live DB mutation hoặc deployment action nào được dự kiến.
- [ ] Human Final Review cho artifact TASKS này là `PENDING`.

## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/features/api-key-auth/TASKS.md` v0.1.0 — phân rã task cho Plan đã approve.
- **Khuyến nghị:** Approve chuỗi năm task: middleware, tích hợp app/config, test, validation đã approve, sau đó trace/sync/post-code security review. Giữ T001/T002 tuần tự do phụ thuộc composition; giữ test tách biệt trong `tests/`; yêu cầu grant `/add-execute` mới và Human checkpoint trước execution.
- **Bằng chứng:** Context `APPROVED`; Spec v0.1.0 `APPROVED & LOCKED`; Plan v0.1.0 `APPROVED`; Architecture Profile v1.0.0 với các binding Express/TypeScript/Vitest đã approve và exact commands; `.gitignore` giữ việc loại trừ `.env` và bao gồm `.env.example`.
- **Rủi ro và giả định:** Layout test hiện tại đang trống, nên T003 phải thiết lập convention đặt tên file test đã approve mà không thay đổi ranh giới source. Lệnh test cho phép thành công khi không có test, nên T004 phải xác nhận việc phát hiện test. Contract 401 vẫn cục bộ trong feature trừ khi Human ủy quyền rõ ràng việc đồng bộ shared context.
- **Phương án đã cân nhắc:** Không sửa source song song trên `app.ts` dùng chung; không có task cho database/infra vì Plan không yêu cầu; không đoán lệnh security scan; không nhúng execution grant vào artifact này.
- **Quyết định con người bắt buộc:** Human project owner review và persist `APPROVED`, `REVISE` hoặc `REJECTED` bằng `/sdd-review --feature=api-key-auth --artifact=tasks --status=<...> ...`. Sau `APPROVED`, lệnh tiếp theo đủ điều kiện là `/add-execute --feature=api-key-auth --all`.

## Đánh giá cuối cùng của con người

- **Trạng thái:** APPROVED
- **Quyết định:** Phê duyệt TASKS.md v0.1.0 cho api-key-auth: xác nhận ranh giới 5 task, thứ tự dependency, fail-fast API_KEY, .env.example, các lệnh kiểm tra (tsc, eslint, vitest) và yêu cầu post-code security review.
- **Người review:** Bin
- **Thời điểm review:** 2026-11-26T18:32:10+07:00
- **Follow-up:** /add-execute --feature=api-key-auth --all
