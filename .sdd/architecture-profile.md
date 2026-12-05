# Hồ sơ kiến trúc (Architecture Profile)

# Phiên bản: 1.1.0
# Trạng thái: PENDING HUMAN REVIEW
# Dự án: medicine-reminder-be

## 1. Bằng chứng và thứ tự chọn binding

Repository hiện có `README.md`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và `src/shared/index.ts`. Human đã tự chuẩn bị tooling, cài dependency bằng npm và chạy các lệnh kiểm tra được ghi trong profile này. Đã có src/server.ts và MongoDB connection boundary; không xác nhận live DB/provider hoặc CI từ source. Không có migration trong extension này.

Các lựa chọn công nghệ dưới đây là quyết định explicit của Human ngày 2026-11-17 và đã được Human Final Review `APPROVED`. Các binding/exact command được ghi `APPROVED` chỉ trong phạm vi profile; điều này không cấp execution grant ngoài các gate downstream.

Thứ tự: profile đã được Human approve → repository evidence rõ ràng → input explicit → core-only baseline. Khi evidence mâu thuẫn phải dừng; không tự chọn framework hoặc command.

## 2. Baseline chờ đánh giá của con người

| Mối quan tâm | Giá trị | Trạng thái | Bằng chứng |
| :--- | :--- | :--- | :--- |
| Ngôn ngữ | TypeScript | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package.json`, `tsconfig.json` và `src/shared/index.ts` là repository evidence |
| Runtime | Node.js v22.21.1 | APPROVED | quyết định explicit của Human ngày 2026-11-17 |
| Trình quản lý package | npm | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` hiện diện |
| Phiên bản package | Khóa theo `package-lock.json` | APPROVED | quyết định explicit của Human ngày 2026-11-17; `package-lock.json` là lockfile canonical |
| Kiến trúc | Clean Architecture / Hexagonal | APPROVED | Baseline template; `CONSTITUTION.md` ARCH-01 |
| Domain | `src/domain/`, không phụ thuộc adapter/third-party | APPROVED | Medicine aggregate hiện có; nullable-name/photo extension chờ review |
| Usecase | `src/usecase/`, workflow và port | APPROVED | Cấu trúc bootstrap |
| Interface | `src/interface/`, transport adapter | APPROVED | Cấu trúc bootstrap |
| Infrastructure | `src/infra/`, external adapter | APPROVED | Cấu trúc bootstrap |
| Shared | `src/shared/`, tiện ích dùng chung | APPROVED | `src/shared/index.ts` hiện diện |
| Vị trí test | `tests/` | APPROVED | Hiện có 11 file/76 test PASS; mock provider/query, không integration live |

## 3. Binding công nghệ

| Mối quan tâm | Giá trị | Trạng thái | Bằng chứng |
| :--- | :--- | :--- | :--- |
| HTTP framework / transport | Express | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Database | MongoDB Atlas | APPROVED | Quyết định baseline 2026-11-17; ranh giới kết nối qua MONGODB_URI; không xác nhận kết nối live |
| ODM / query layer | Mongoose | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Thư viện validation | Zod | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Test framework | Vitest | APPROVED | quyết định explicit của Human ngày 2026-11-17; dependency được ghi trong `package.json` và `package-lock.json` |
| Upload service / SDK | Cloudinary Node.js SDK (`cloudinary`) | APPROVED | Được Human approved cho `dose-log`; khoảng version cài đặt `^2.11.0` trong `package.json`, đã resolve trong `package-lock.json` |
| Multipart middleware | Multer (`multer`) cho Express multipart/form-data | APPROVED | Được Human approved cho `dose-log`; khoảng version cài đặt `^2.5.0` trong `package.json`, đã resolve trong `package-lock.json`; `@types/multer` khoảng version dev `^2.3.0` |
| AI extraction SDK | @google/genai ^3.6.1; GeminiMedicineNameExtractor | PENDING HUMAN REVIEW | package.json/lockfile và src/infra/ai/gemini-medicine-name-extractor.ts; Human đã yêu cầu tích hợp, chưa có profile review extension |
| Lint | ESLint | APPROVED | quyết định explicit của Human ngày 2026-11-17; `eslint.config.mjs` hiện diện và dependency được khóa trong `package-lock.json` |
| Typecheck | `tsc --noEmit` | APPROVED | quyết định explicit của Human ngày 2026-11-17; `tsconfig.json` hiện diện |
| Build | N/A | N/A | Chưa deploy ở giai đoạn này; chưa cần build command |
| Cache / message broker / triển khai | Chưa chọn | PENDING | Chỉ quyết định nếu feature cần; MongoDB Atlas không xác định môi trường deploy ứng dụng |

MongoDB Atlas là binding, không phải xác nhận đã provision cluster, kết nối DB hoặc cấp credential. Runtime version là quyết định, không phải evidence độc lập rằng Node.js v22.21.1 đã cài trên máy.

## Photo & AI — binding extension đã quan sát

Các binding extension được quan sát từ evidence package/source đã merge; trạng thái vẫn chờ Human Final Review và không cấp quyền thực thi trong tương lai.

- Cloudinary adapter giữ tên CloudinaryDoseLogMedia, upload nhận folder tùy chọn: mặc định medicine-reminder/dose-logs; medicine truyền medicine-reminder/medicines. Binding SDK hiện có đã approved, việc dùng cho extension cần review mới.
- Shared image-upload.ts cung cấp requireImage/optionalImage, MIME/cấu trúc JPEG/PNG/WebP, 5 MB; dose-log-upload.ts giữ compatibility wrapper. Binding Multer hiện có đã approved.
- MedicineNameExtractor port → Gemini adapter, base64 inlineData + mimeType, JSON name|null; usecase trim <=120; không upload/ghi DB khi extract.
- GEMINI_API_KEY thiếu => safe null; GEMINI_MODEL mặc định gemini-2.5-flash; timeout 7000 ms + AbortController, fixed warnings, timer cleanup. Chất lượng/lưu trữ phía provider và khả năng hủy live chưa được kiểm chứng.
- Hạn chế đã biết: kế thừa việc chấp nhận header chỉ có WebP VP8X; không phải bộ giải mã đầy đủ.
- Chỉ ghi tên cấu hình runtime: API_KEY, MONGODB_URI, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, PORT, GEMINI_API_KEY, GEMINI_MODEL. Không đọc .env thật.

## 4. Cổng tạo artifact

Sau khi profile và feature artifacts được Human review phù hợp, Context/Spec có thể technology-neutral và phải ghi unknown liên quan. Plan/Tasks/execution dừng khi thiếu binding cần thiết hoặc exact approved command. Methodology Profile không thay thế Architecture Profile gate.

Không tạo package, adapter, migration hoặc executable command theo suy đoán. Profile approval mất hiệu lực khi evidence hoặc phạm vi được duyệt thay đổi.

## Các command kiểm chứng đã approved

Sau khi Human tự chuẩn bị tooling, các lệnh dưới đây đã được Human chạy và ghi nhận exit code 0. Ba command có `Status: APPROVED` theo Human Final Review; Build là `N/A` vì chưa deploy ở giai đoạn này.

| Mục kiểm tra | Exact command | Trạng thái | Bằng chứng / kết quả |
| :--- | :--- | :--- | :--- |
| Typecheck | `npx tsc --noEmit` | APPROVED | Human đã chạy; exit code 0 |
| Lint | `npx eslint .` | APPROVED | Human đã chạy; exit code 0 |
| Test | `npx vitest run --passWithNoTests` | APPROVED | Human đã chạy; exit code 0; Vitest báo không có file test |
| Kiểm chứng Cloudinary upload + Multer multipart | `npx tsc --noEmit`; `npx eslint .`; `npx vitest run --passWithNoTests` | APPROVED | PASS — cả ba command đã chạy sau khi cài đặt; typecheck exit code 0, lint exit code 0, Vitest exit code 0 với 4 files và 24 test pass. |
| Build | N/A | N/A | Chưa deploy ở giai đoạn này; chưa đặt build command |

`package-lock.json` là lockfile dùng để khóa phiên bản package cho npm. Ba exact command đã được Human chạy thành công và được approve trong profile; Build giữ `N/A` vì chưa deploy ở giai đoạn này. Việc tiếp tục Plan/Tasks vẫn cần review/gate riêng của từng artifact.

### Trình tự sau khi Human tự chuẩn bị tooling

1. Human đã duyệt Architecture Profile và các binding/command đã ghi nhận; approval không tự cấp execution grant ngoài các gate downstream.
2. Giữ `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` và các file tooling hiện có làm repository evidence; không tạo lại hoặc sửa chúng trong cập nhật này.
3. Baseline runner evidence ban đầu chưa có test là lịch sử. Hiện worktree có 11 test files/76 tests PASS; đây là local mock/regression evidence, không chứng minh live Atlas/Gemini/Cloudinary. Photo/AI artifacts hiện là draft reconciliation của implementation đã merge, cần Human review trước downstream work.
4. Build là `N/A` ở giai đoạn chưa deploy. Khi scope deployment hoặc artifact build xuất hiện, Human cần quyết định build target, exact command và evidence trước khi đưa vào Plan/Tasks/execution.

### Kiểm chứng extension hiện tại

| Exact command | Bằng chứng | Phạm vi approval |
| :--- | :--- | :--- |
| npx tsc --noEmit | PASS worktree hiện tại | Baseline command APPROVED |
| npx eslint . | PASS worktree hiện tại | Baseline command APPROVED |
| npx vitest run | PASS 11 files /76 tests | Extension command được Human explicit; formal profile extension PENDING HUMAN REVIEW |

Bằng chứng worktree hiện tại sau khi đối chiếu tài liệu medicine-alarms: `npx tsc --noEmit` PASS, `npx eslint .` PASS, `npx vitest run --passWithNoTests` PASS — 15 files, 157 tests. Các quy tắc thứ tự middleware và 400 `details` của `/api/alarms` được ghi trong contract `http-error-envelope-v1` của `shared_context.md`; chúng không thêm binding hay package mới.

Các số liệu baseline dưới/ở trên là bằng chứng runner lịch sử, không phải tổng số test hiện tại. Không gọi provider/Atlas trong Vitest.

## 5. Governance liên quan

- `../CONSTITUTION.md`: hard rules; Layer 1/2 cần approved RFC khi thay đổi.
- `../CLAUDE.md`: phản ánh profile, không tự chọn stack.
- `constraints/`: ràng buộc global, business và safety.
- `mcp-config.yaml`: policy metadata, không chứng minh host enforcement.

Tác động downstream: Context/SPEC/PLAN/TASKS revised của medicine-inventory, trace và post-code Photo/AI đang chờ Human review. `/sdd-trace` đã được ghi trong report Photo/AI; `/sdd-sync: N/A` vì frozen occurrence contract không đổi. Cập nhật profile không cấp execution grant hay xác nhận sẵn sàng production.


## Bản ghi tác động thay đổi — Photo & AI Extraction

- **Ý định, requirement, kiến trúc hoặc giả định task đã thay đổi:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Ranh giới Feature Lock bị ảnh hưởng:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Phân loại material state-change:** Public response, persistence schema, runtime config, xử lý bên ngoài; lần này chỉ sửa tài liệu.
- **Artifact downstream bị vô hiệu hóa:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Trace, test và sync action bắt buộc:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 files, 76 tests; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Theo dõi sau review:** Human review các artifact/report đã chỉnh sửa; không tạo grant hồi tố.

## Human Review trước đó — baseline profile v1.0.0, Cloudinary/Multer

- Trạng thái: APPROVED
- Quyết định: Phê duyệt bổ sung binding cloudinary và multer kèm exact verification commands vào Architecture Profile cho feature dose-log.
- Người review: Bin
- Thời điểm review: 2026-11-27T19:58:50+07:00
- Theo dõi tiếp: Cấp version và cài `cloudinary` cùng `multer` trong task dependency riêng đã được duyệt; sau đó chạy ba exact verification commands trước khi dùng bindings trong Plan/Tasks.



## Khuyến nghị của AI Agent

- **Trạng thái:** PENDING HUMAN REVIEW
- **Phạm vi:** `.sdd/architecture-profile.md` v1.1.0 — binding Photo/AI và bằng chứng kiểm chứng
- **Khuyến nghị:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Bằng chứng:** Manifest @google/genai ^3.6.1, đường dẫn source, tsc/eslint/vitest PASS 76 tests.
- **Rủi ro và giả định:** Xử lý bên ngoài qua provider; kế thừa VP8X; approval baseline không phải grant cho phạm vi mới.
- **Phương án khác đã cân nhắc:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Quyết định con người bắt buộc:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Đánh giá cuối cùng của con người

- **Trạng thái:** PENDING
- **Quyết định:**
- **Người review:**
- **Thời điểm review:**
- **Theo dõi tiếp:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
