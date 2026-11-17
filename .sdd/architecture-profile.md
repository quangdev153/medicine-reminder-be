# Architecture Profile

# Version: 1.0.0
# Status: PENDING
# Project: medicine-reminder-be

## 1. Evidence và thứ tự chọn binding

Repository hiện có `README.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và `src/shared/index.ts`. Human đã tự chuẩn bị tooling, cài dependency bằng npm và chạy các lệnh kiểm tra được ghi trong profile này. Chưa có application bootstrap, DB config, migration hoặc CI config.

Các lựa chọn công nghệ dưới đây là quyết định explicit của Human ngày 2026-11-17. Profile vẫn `PENDING`; ghi nhận evidence không đồng nghĩa với Human Final Review `APPROVED` hoặc execution grant.

Thứ tự: profile đã được Human approve → repository evidence rõ ràng → input explicit → core-only baseline. Khi evidence mâu thuẫn phải dừng; không tự chọn framework hoặc command.

## 2. Baseline chờ Human review

| Mối quan tâm | Giá trị | Status | Evidence |
| :--- | :--- | :--- | :--- |
| Ngôn ngữ | TypeScript | PENDING | quyết định explicit của Human ngày 2026-11-17; `package.json`, `tsconfig.json` và `src/shared/index.ts` là repository evidence |
| Runtime | Node.js v22.21.1 | PENDING | quyết định explicit của Human ngày 2026-11-17 |
| Package manager | npm | PENDING | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` hiện diện |
| Package versions | Khóa theo `package-lock.json` | PENDING | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` là lockfile canonical |
| Kiến trúc | Clean Architecture / Hexagonal | PENDING | Baseline template; `CONSTITUTION.md` ARCH-01 |
| Domain | `src/domain/`, không phụ thuộc adapter/third-party | PENDING | Cấu trúc bootstrap, chưa có implementation |
| Usecase | `src/usecase/`, workflow và port | PENDING | Cấu trúc bootstrap |
| Interface | `src/interface/`, transport adapter | PENDING | Cấu trúc bootstrap |
| Infrastructure | `src/infra/`, external adapter | PENDING | Cấu trúc bootstrap |
| Shared | `src/shared/`, tiện ích dùng chung | PENDING | `src/shared/index.ts` hiện diện |
| Vị trí test | `tests/` | PENDING | Cấu trúc bootstrap; hiện chưa có file test |

## 3. Technology binding

| Mối quan tâm | Giá trị | Status | Evidence |
| :--- | :--- | :--- | :--- |
| HTTP framework / transport | Express | PENDING | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Database | MongoDB Atlas | PENDING | quyết định explicit của Human ngày 2026-11-17; chưa có DB config hoặc kết nối |
| ODM / query layer | Mongoose | PENDING | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Validation library | Zod | PENDING | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Test framework | Vitest | PENDING | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Lint | ESLint | PENDING | quyết định explicit của Human ngày 2026-11-17; `eslint.config.mjs` hiện diện và dependency được khóa trong `package-lock.json` |
| Typecheck | `tsc --noEmit` | PENDING | quyết định explicit của Human ngày 2026-11-17; `tsconfig.json` hiện diện |
| Build | Chưa áp dụng ở giai đoạn này | PENDING | quyết định explicit của Human ngày 2026-11-17; chưa deploy nên chưa cần build command |
| Cache / message broker / deployment | Chưa chọn | PENDING | Chỉ quyết định nếu feature cần; MongoDB Atlas không xác định môi trường deploy ứng dụng |

MongoDB Atlas là binding, không phải xác nhận đã provision cluster, kết nối DB hoặc cấp credential. Runtime version là quyết định, không phải evidence độc lập rằng Node.js v22.21.1 đã cài trên máy.

## 4. Artifact generation gate

Sau khi profile và feature artifacts được Human review phù hợp, Context/Spec có thể technology-neutral và phải ghi unknown liên quan. Plan/Tasks/execution dừng khi thiếu binding cần thiết hoặc exact approved command. Methodology Profile không thay thế Architecture Profile gate.

Không tạo package, adapter, migration hoặc executable command theo suy đoán. Profile approval mất hiệu lực khi evidence hoặc phạm vi được duyệt thay đổi.

## Approved verification commands

Các lệnh dưới đây đã được Human tự chạy trước lần cập nhật này. Evidence là lời xác nhận của Human về exact command và exit code; Agent không chạy lại trong lần cập nhật này. Các command vẫn có `Status: PENDING` vì Architecture Profile và Human Final Review chưa được approve.

| Mục kiểm tra | Exact command | Status | Evidence / kết quả |
| :--- | :--- | :--- | :--- |
| Typecheck | `npx tsc --noEmit` | PENDING | Human đã chạy; exit code 0 |
| Lint | `npx eslint .` | PENDING | Human đã chạy; exit code 0 |
| Test | `npx vitest run --passWithNoTests` | PENDING | Human đã chạy; exit code 0; Vitest báo không có file test |
| Build | Không áp dụng ở giai đoạn này | PENDING | Chưa deploy nên chưa đặt build command; không được tự suy đoán command |

`package-lock.json` là lockfile dùng để khóa phiên bản package cho npm. Exact commands trên là evidence kiểm tra đã chạy, chưa phải approval tự động; việc tiếp tục Plan/Tasks vẫn cần các review/gate khác theo governance.

### Trình tự sau khi Human tự chuẩn bị tooling

1. Human tự duyệt Architecture Profile và các binding/command đã ghi nhận; approval không được Agent suy ra từ việc lệnh exit code 0.
2. Giữ `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và các file tooling hiện có làm repository evidence; không tạo lại hoặc sửa chúng trong cập nhật này.
3. Khi feature có Context/Spec đã được review và binding/command liên quan đủ điều kiện, mới lập Plan/Tasks theo Architecture Profile. Test hiện chỉ chứng minh runner cho phép không có test; chưa chứng minh behavior của ứng dụng.
4. Chưa tạo build command ở giai đoạn chưa deploy. Khi scope deployment hoặc artifact build xuất hiện, Human cần quyết định build target, exact command và evidence trước khi đưa vào Plan/Tasks/execution.

## 5. Governance liên quan

- `../CONSTITUTION.md`: hard rules; Layer 1/2 cần approved RFC khi thay đổi.
- `../CLAUDE.md`: phản ánh profile, không tự chọn stack.
- `constraints/`: ràng buộc global, business và safety.
- `mcp-config.yaml`: policy metadata, không chứng minh host enforcement.

Downstream impact: Plan/Tasks tương lai phải dùng các binding và exact commands sau khi được approve. Chưa có feature/shared contract cần `/sdd-trace` hoặc `/sdd-sync`; lần cập nhật này chỉ thay đổi Architecture Profile.

## AI Agent Recommendation

- Status: PENDING HUMAN REVIEW
- Scope: `.sdd/architecture-profile.md` — tooling và verification evidence sau khi Human tự chuẩn bị.
- Recommendation: Ghi nhận npm, lockfile authority, Node.js v22.21.1, Express, MongoDB Atlas, Mongoose, Zod, Vitest, ESLint, `npx tsc --noEmit`, `npx eslint .` và `npx vitest run --passWithNoTests`; giữ profile và exact command entries ở `PENDING` cho đến khi Human review.
- Evidence: Chỉ đọc `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `src/shared/index.ts`; Human xác nhận cả ba command exit code 0. Agent không chạy lệnh và không sửa package/code.
- Risks and assumptions: Test pass với `--passWithNoTests` chỉ cho biết runner kết thúc thành công khi chưa có test, không chứng minh behavior. Chưa có build command vì chưa deploy. MongoDB Atlas chưa có connection/config evidence.
- Alternatives considered: Không tạo manifest, không chạy lại lệnh, không đặt build command và không chuyển exit code 0 thành approval; giữ evidence do Human cung cấp là phù hợp với lựa chọn Human tự chuẩn bị tooling.
- Required human decision: Human review profile này và quyết định các binding/exact command còn `PENDING`; build chỉ cần quyết định khi scope deploy/build xuất hiện.

## Human Final Review

- Status: PENDING
- Decision:
- Reviewer:
- Reviewed at:
- Follow-up:
