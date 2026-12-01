# Architecture Profile

# Version: 1.0.0
# Status: APPROVED
# Project: medicine-reminder-be

## 1. Evidence và thứ tự chọn binding

Repository hiện có `README.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và `src/shared/index.ts`. Human đã tự chuẩn bị tooling, cài dependency bằng npm và chạy các lệnh kiểm tra được ghi trong profile này. Chưa có application bootstrap, DB config, migration hoặc CI config.

Các lựa chọn công nghệ dưới đây là quyết định explicit của Human ngày 2026-11-17 và đã được Human Final Review `APPROVED`. Các binding/exact command được ghi `APPROVED` chỉ trong phạm vi profile; điều này không cấp execution grant ngoài các gate downstream.

Thứ tự: profile đã được Human approve → repository evidence rõ ràng → input explicit → core-only baseline. Khi evidence mâu thuẫn phải dừng; không tự chọn framework hoặc command.

## 2. Baseline chờ Human review

| Mối quan tâm | Giá trị | Status | Evidence |
| :--- | :--- | :--- | :--- |
| Ngôn ngữ | TypeScript | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package.json`, `tsconfig.json` và `src/shared/index.ts` là repository evidence |
| Runtime | Node.js v22.21.1 | APPROVED | quyết định explicit của Human ngày 2026-11-17 |
| Package manager | npm | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` hiện diện |
| Package versions | Khóa theo `package-lock.json` | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` là lockfile canonical |
| Kiến trúc | Clean Architecture / Hexagonal | APPROVED | Baseline template; `CONSTITUTION.md` ARCH-01 |
| Domain | `src/domain/`, không phụ thuộc adapter/third-party | APPROVED | Cấu trúc bootstrap, chưa có implementation |
| Usecase | `src/usecase/`, workflow và port | APPROVED | Cấu trúc bootstrap |
| Interface | `src/interface/`, transport adapter | APPROVED | Cấu trúc bootstrap |
| Infrastructure | `src/infra/`, external adapter | APPROVED | Cấu trúc bootstrap |
| Shared | `src/shared/`, tiện ích dùng chung | APPROVED | `src/shared/index.ts` hiện diện |
| Vị trí test | `tests/` | APPROVED | Cấu trúc bootstrap; hiện chưa có file test |

## 3. Technology binding

| Mối quan tâm | Giá trị | Status | Evidence |
| :--- | :--- | :--- | :--- |
| HTTP framework / transport | Express | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Database | MongoDB Atlas | APPROVED | quyết định explicit của Human ngày 2026-11-17; chưa có DB config hoặc kết nối |
| ODM / query layer | Mongoose | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Validation library | Zod | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Test framework | Vitest | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Upload service / SDK | Cloudinary Node.js SDK (`cloudinary`) | APPROVED | Human-approved for `dose-log`; installed version range `^2.11.0` in `package.json`, resolved in `package-lock.json` |
| Multipart middleware | Multer (`multer`) cho Express multipart/form-data | APPROVED | Human-approved for `dose-log`; installed version range `^2.5.0` in `package.json`, resolved in `package-lock.json`; `@types/multer` dev version range `^2.3.0` |
| Lint | ESLint | APPROVED | quyết định explicit của Human ngày 2026-11-17; `eslint.config.mjs` hiện diện và dependency được khóa trong `package-lock.json` |
| Typecheck | `tsc --noEmit` | APPROVED | quyết định explicit của Human ngày 2026-11-17; `tsconfig.json` hiện diện |
| Build | N/A | N/A | Chưa deploy ở giai đoạn này; chưa cần build command |
| Cache / message broker / deployment | Chưa chọn | PENDING | Chỉ quyết định nếu feature cần; MongoDB Atlas không xác định môi trường deploy ứng dụng |

MongoDB Atlas là binding, không phải xác nhận đã provision cluster, kết nối DB hoặc cấp credential. Runtime version là quyết định, không phải evidence độc lập rằng Node.js v22.21.1 đã cài trên máy.

## 4. Artifact generation gate

Sau khi profile và feature artifacts được Human review phù hợp, Context/Spec có thể technology-neutral và phải ghi unknown liên quan. Plan/Tasks/execution dừng khi thiếu binding cần thiết hoặc exact approved command. Methodology Profile không thay thế Architecture Profile gate.

Không tạo package, adapter, migration hoặc executable command theo suy đoán. Profile approval mất hiệu lực khi evidence hoặc phạm vi được duyệt thay đổi.

## Approved verification commands

Sau khi Human tự chuẩn bị tooling, các lệnh dưới đây đã được Human chạy và ghi nhận exit code 0. Ba command có `Status: APPROVED` theo Human Final Review; Build là `N/A` vì chưa deploy ở giai đoạn này.

| Mục kiểm tra | Exact command | Status | Evidence / kết quả |
| :--- | :--- | :--- | :--- |
| Typecheck | `npx tsc --noEmit` | APPROVED | Human đã chạy; exit code 0 |
| Lint | `npx eslint .` | APPROVED | Human đã chạy; exit code 0 |
| Test | `npx vitest run --passWithNoTests` | APPROVED | Human đã chạy; exit code 0; Vitest báo không có file test |
| Cloudinary upload + Multer multipart verification | `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests` | APPROVED | PASS — all three commands executed after installation; typecheck exit code 0, lint exit code 0, Vitest exit code 0 with 4 files and 24 tests passed. |
| Build | N/A | N/A | Chưa deploy ở giai đoạn này; chưa đặt build command |

`package-lock.json` là lockfile dùng để khóa phiên bản package cho npm. Ba exact command đã được Human chạy thành công và được approve trong profile; Build giữ `N/A` vì chưa deploy ở giai đoạn này. Việc tiếp tục Plan/Tasks vẫn cần review/gate riêng của từng artifact.

### Trình tự sau khi Human tự chuẩn bị tooling

1. Human đã duyệt Architecture Profile và các binding/command đã ghi nhận; approval không tự cấp execution grant ngoài các gate downstream.
2. Giữ `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và các file tooling hiện có làm repository evidence; không tạo lại hoặc sửa chúng trong cập nhật này.
3. Khi feature có Context/Spec đã được review và binding/command liên quan đủ điều kiện, mới lập Plan/Tasks theo Architecture Profile. Test hiện chỉ chứng minh runner cho phép không có test; chưa chứng minh behavior của ứng dụng.
4. Build là `N/A` ở giai đoạn chưa deploy. Khi scope deployment hoặc artifact build xuất hiện, Human cần quyết định build target, exact command và evidence trước khi đưa vào Plan/Tasks/execution.

## 5. Governance liên quan

- `../CONSTITUTION.md`: hard rules; Layer 1/2 cần approved RFC khi thay đổi.
- `../CLAUDE.md`: phản ánh profile, không tự chọn stack.
- `constraints/`: ràng buộc global, business và safety.
- `mcp-config.yaml`: policy metadata, không chứng minh host enforcement.

Downstream impact: Plan/Tasks tương lai phải dùng các binding và exact commands sau khi được approve. Chưa có feature/shared contract cần `/sdd-trace` hoặc `/sdd-sync`; lần cập nhật này chỉ thay đổi Architecture Profile.

## AI Agent Recommendation

- Status: PENDING HUMAN REVIEW
- Scope: `.sdd/architecture-profile.md` — add Cloudinary Node.js SDK and Multer bindings for the approved `dose-log` upload direction.
- Recommendation: Review and approve or revise the proposed package bindings and exact verification command set before any dependency installation or Plan/Tasks that rely on them. The packages are not currently present; no package or lockfile was changed in this update.
- Evidence: Human specified Cloudinary upload and Multer multipart/form-data handling for `dose-log`; `package.json`/`package-lock.json` now record `cloudinary` ^2.11.0, `multer` ^2.5.0 and `@types/multer` ^2.3.0. After installation, `npx tsc --noEmit`, `npx eslint .`, and `npx vitest run --passWithNoTests` all exited 0; Vitest ran 4 files / 24 tests.
- Risks and assumptions: The approved manifest ranges are recorded; exact resolved package versions are pinned by `package-lock.json`. Profile approval does not grant execution authority for later feature work.
- Alternatives considered: Keep binding status pending instead of claiming installed repository evidence or selecting unreviewed versions; defer package installation to a governed task.
- Required human decision: Review this profile and persist `APPROVED`, `REVISE`, or `REJECTED` via `/sdd-review --target=.sdd/architecture-profile.md --status=<...> --reviewer="Bin" --decision="..." --follow-up="..."`.

## Human Final Review

- Status: APPROVED
- Decision: Phê duyệt bổ sung binding cloudinary và multer kèm exact verification commands vào Architecture Profile cho feature dose-log.
- Reviewer: Bin
- Reviewed at: 2026-11-27T19:58:50+07:00
- Follow-up: Cấp version và cài `cloudinary` cùng `multer` trong task dependency riêng đã được duyệt; sau đó chạy ba exact verification commands trước khi dùng bindings trong Plan/Tasks.


