# Architecture Profile

# Version: 1.1.0
# Status: PENDING HUMAN REVIEW
# Project: medicine-reminder-be

## 1. Evidence và thứ tự chọn binding

Repository hiện có `README.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và `src/shared/index.ts`. Human đã tự chuẩn bị tooling, cài dependency bằng npm và chạy các lệnh kiểm tra được ghi trong profile này. Đã có src/server.ts và MongoDB connection boundary; không xác nhận live DB/provider hoặc CI từ source. Không có migration trong extension này.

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
| Domain | `src/domain/`, không phụ thuộc adapter/third-party | APPROVED | Medicine aggregate hiện có; nullable-name/photo extension chờ review |
| Usecase | `src/usecase/`, workflow và port | APPROVED | Cấu trúc bootstrap |
| Interface | `src/interface/`, transport adapter | APPROVED | Cấu trúc bootstrap |
| Infrastructure | `src/infra/`, external adapter | APPROVED | Cấu trúc bootstrap |
| Shared | `src/shared/`, tiện ích dùng chung | APPROVED | `src/shared/index.ts` hiện diện |
| Vị trí test | `tests/` | APPROVED | Hiện có 11 files/76 tests PASS; provider/query mocks, không live integration |

## 3. Technology binding

| Mối quan tâm | Giá trị | Status | Evidence |
| :--- | :--- | :--- | :--- |
| HTTP framework / transport | Express | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Database | MongoDB Atlas | APPROVED | Baseline decision 2026-11-17; connection boundary qua MONGODB_URI; không xác nhận live connection |
| ODM / query layer | Mongoose | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Validation library | Zod | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Test framework | Vitest | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Upload service / SDK | Cloudinary Node.js SDK (`cloudinary`) | APPROVED | Human-approved for `dose-log`; installed version range `^2.11.0` in `package.json`, resolved in `package-lock.json` |
| Multipart middleware | Multer (`multer`) cho Express multipart/form-data | APPROVED | Human-approved for `dose-log`; installed version range `^2.5.0` in `package.json`, resolved in `package-lock.json`; `@types/multer` dev version range `^2.3.0` |
| AI extraction SDK | @google/genai ^3.6.1; GeminiMedicineNameExtractor | PENDING HUMAN REVIEW | package.json/lockfile và src/infra/ai/gemini-medicine-name-extractor.ts; Human đã yêu cầu tích hợp, chưa có profile review extension |
| Lint | ESLint | APPROVED | quyết định explicit của Human ngày 2026-11-17; `eslint.config.mjs` hiện diện và dependency được khóa trong `package-lock.json` |
| Typecheck | `tsc --noEmit` | APPROVED | quyết định explicit của Human ngày 2026-11-17; `tsconfig.json` hiện diện |
| Build | N/A | N/A | Chưa deploy ở giai đoạn này; chưa cần build command |
| Cache / message broker / deployment | Chưa chọn | PENDING | Chỉ quyết định nếu feature cần; MongoDB Atlas không xác định môi trường deploy ứng dụng |

MongoDB Atlas là binding, không phải xác nhận đã provision cluster, kết nối DB hoặc cấp credential. Runtime version là quyết định, không phải evidence độc lập rằng Node.js v22.21.1 đã cài trên máy.

## Photo & AI — observed extension binding

Extension bindings are observed from merged package/source evidence; status remains pending Human Final Review and does not authorize future execution.

- Cloudinary adapter giữ tên CloudinaryDoseLogMedia, upload nhận folder tùy chọn: mặc định medicine-reminder/dose-logs; medicine truyền medicine-reminder/medicines. Existing SDK binding approved, extension use cần review mới.
- Shared image-upload.ts cung cấp requireImage/optionalImage, MIME/structure JPEG/PNG/WebP, 5 MB; dose-log-upload.ts giữ compatibility wrapper. Existing Multer binding approved.
- MedicineNameExtractor port → Gemini adapter, base64 inlineData + mimeType, JSON name|null; usecase trim <=120; không upload/ghi DB khi extract.
- GEMINI_API_KEY thiếu => safe null; GEMINI_MODEL mặc định gemini-2.5-flash; timeout 7000 ms + AbortController, fixed warnings, timer cleanup. Provider quality/retention và live cancellation chưa được kiểm chứng.
- Known limitation: inherited WebP VP8X-only header acceptance; không phải full decoder.
- Runtime config names only: API_KEY, MONGODB_URI, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, PORT, GEMINI_API_KEY, GEMINI_MODEL. Không đọc .env thật.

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
3. Baseline runner evidence ban đầu chưa có test là lịch sử. Hiện worktree có 11 test files/76 tests PASS; đây là local mock/regression evidence, không chứng minh live Atlas/Gemini/Cloudinary. Photo/AI artifacts hiện là draft reconciliation của implementation đã merge, cần Human review trước downstream work.
4. Build là `N/A` ở giai đoạn chưa deploy. Khi scope deployment hoặc artifact build xuất hiện, Human cần quyết định build target, exact command và evidence trước khi đưa vào Plan/Tasks/execution.

### Current extension verification

| Exact command | Evidence | Approval scope |
| :--- | :--- | :--- |
| npx tsc --noEmit | PASS current worktree | Baseline command APPROVED |
| npx eslint . | PASS current worktree | Baseline command APPROVED |
| npx vitest run | PASS 11 files /76 tests | Explicit Human extension command; formal profile extension PENDING HUMAN REVIEW |

Baseline counts below/above are historical runner evidence, not current test totals. No provider/Atlas calls in Vitest.

## 5. Governance liên quan

- `../CONSTITUTION.md`: hard rules; Layer 1/2 cần approved RFC khi thay đổi.
- `../CLAUDE.md`: phản ánh profile, không tự chọn stack.
- `constraints/`: ràng buộc global, business và safety.
- `mcp-config.yaml`: policy metadata, không chứng minh host enforcement.

Downstream impact: revised medicine-inventory Context/SPEC/PLAN/TASKS, trace và post-code Photo/AI đang pending Human review. `/sdd-trace` đã được ghi trong report Photo/AI; `/sdd-sync: N/A` vì frozen occurrence contract không đổi. Profile update không cấp execution grant hay xác nhận production readiness.


## Change Impact Record — Photo & AI Extraction

- **Changed intent, requirement, architecture, or task assumption:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Feature Lock boundary affected:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Material state-change classification:** Public response, persistence schema, runtime config, external processing; lần này chỉ sửa tài liệu.
- **Downstream artifacts invalidated:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Required trace, test, and sync actions:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 files, 76 tests; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Review follow-up:** Human review revised artifacts/reports; không tạo grant hồi tố.

## Previous Human Review — profile v1.0.0 baseline, Cloudinary/Multer

- Status: APPROVED
- Decision: Phê duyệt bổ sung binding cloudinary và multer kèm exact verification commands vào Architecture Profile cho feature dose-log.
- Reviewer: Bin
- Reviewed at: 2026-11-27T19:58:50+07:00
- Follow-up: Cấp version và cài `cloudinary` cùng `multer` trong task dependency riêng đã được duyệt; sau đó chạy ba exact verification commands trước khi dùng bindings trong Plan/Tasks.



## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/architecture-profile.md` v1.1.0 — Photo/AI bindings and verification evidence
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Manifest @google/genai ^3.6.1, source paths, tsc/eslint/vitest PASS 76 tests.
- **Risks and assumptions:** Provider external processing; inherited VP8X; baseline approvals not grants for new scope.
- **Alternatives considered:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Required human decision:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Human Final Review

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
