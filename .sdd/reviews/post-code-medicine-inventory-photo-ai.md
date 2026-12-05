# Đánh giá bảo mật & giao hàng sau code — medicine-inventory Ảnh & Trích xuất AI

## Phạm vi và bằng chứng

- **Feature:** medicine-inventory; [SPEC v1.0.0](../features/medicine-inventory/SPEC.md), [PLAN](../features/medicine-inventory/PLAN.md), [TASKS](../features/medicine-inventory/TASKS.md) đang chờ review phần mở rộng.
- **Changed boundary đã merge:** Medicine nullable name/photo fields; model/repository/presenter; create usecase upload/cleanup; shared image middleware và dynamic Cloudinary folder; Gemini port/adapter/extract usecase; controller/routes/composition; env template và mock tests.
- **Boundary đợt review này:** Chỉ .sdd README/profile, bốn artifact inventory và hai report Photo/AI. Không sửa src/, tests/, .sdd/features/dose-log/, không migration/kết nối provider thật.
- **Review state:** PENDING HUMAN REVIEW. Các review inventory/dose-log cũ giữ nguyên giá trị lịch sử; không tự approve phạm vi mới từ việc merge.

## Kiểm chứng chính xác

| Command | Kết quả quan sát |
| :--- | :--- |
| `npx tsc --noEmit` | PASS |
| `npx eslint .` | PASS |
| `npx vitest run` | PASS — 11 test files, 76/76 tests |

Đã chạy lại trên worktree hiện tại. Tests mock Gemini SDK, Cloudinary SDK, repository/media ports hoặc Mongoose queries. Không gọi live Gemini, Cloudinary hoặc Atlas. Lint/typecheck không thay thế review bảo mật hoặc live integration.

## Bảo mật và Clean Architecture

- API-key guard trong src/shared/app.ts chạy trước router; medicine-routes.ts dùng optionalImage cho create và requireImage cho extract. Auth thất bại trả 401 trước xử lý file/handler; tests assert không upload/gọi AI.
- Shared image-upload.ts kiểm MIME, cấu trúc JPEG/PNG/WebP và Multer 5 MB/one-file limit; dose-log-upload.ts giữ wrapper tương thích. Đây không phải full decoder.
- Medicine có ít nhất tên trim hoặc photoUrl; bản ghi cũ thiếu ảnh map null. Presenter trả nullable name/photoUrl nhưng không photoPublicId; repository giữ public ID qua stock save. Unit/dose/occurrence rules không được mở rộng bằng AI.
- Create photo dùng medicine-reminder/medicines; Cloudinary default vẫn medicine-reminder/dose-logs. Save lỗi sau upload => best-effort delete object mới. Không có distributed transaction; cleanup lỗi có thể để orphan.
- ExtractMedicineNameUseCase phụ thuộc MedicineNameExtractor port, adapter Gemini ở infra. Gemini nhận base64/mimeType trực tiếp; prompt yêu cầu chỉ tên/hàm lượng nhìn rõ, coi nội dung ảnh là data. Không có DB/media write ở extraction.
- Timeout AI 7000ms với abort signal và timer cleanup; thiếu key, provider/network/quota error, JSON lỗi fallback null. Warning cố định, không nối raw error/API key vào logs. Trim <=120 ký tự ở usecase. Model mặc định gemini-2.5-flash; config chỉ là tên GEMINI_API_KEY/GEMINI_MODEL, không ghi giá trị secret.
- ENG-02 exactly error_code/message/request_id/timestamp: 400 validation/upload, 401 auth, 500 storage/unexpected. AI operational failure sau valid image là HTTP200 suggestedName:null.
- Public response name=null là breaking compatibility cho client cũ dù JSON create chỉ có tên vẫn hoạt động. Migration/rollback và photo-only records cần Human disposition trước rollout/rollback thực tế.

## Truy vết / đồng bộ / kiểm toán

- [Trace Photo/AI](trace-medicine-inventory-photo-ai.md) map REQ-012–016, NFR-008–010, AC13–19 và tác động baseline REQ-001–011; liệt kê bằng chứng của ba test extension.
- `/sdd-sync: N/A`: frozen alarm-occurrence-confirmation-v1 v1.0.0 không đổi shape, producer/consumer hoặc duplicate-deduction semantics. Không sửa shared_context hoặc dose-log artifacts.
- Không chạy riêng /sdd-audit hoặc git-validate; review này không claim Git READY, live safety hay execution-grant compliance.
- Không quan sát grant/checkpoint SDD riêng cho T010–T014 trước implementation. Các task mới là reconciliation/evidence pending, không cấp grant hồi tố. Historical T001–T009 giữ nguyên.

## Rủi ro tồn dư / khoảng trống

1. **WebP VP8X:** Validator kế thừa chấp nhận extended-header-only WebP thiếu pixel payload. Giữ nguyên vì boundary docs-only và yêu cầu không đổi dose-log behavior; cần Human chấp nhận hoặc separate remediation có regression cả hai feature.
2. **Inline trace:** extract-medicine-name.execute chưa có @ears; REQ mới chưa được annotate trong source. RTM không thay thế inline annotation. Không sửa code trong review này.
3. **External privacy/quality:** Ảnh gửi Gemini và ảnh lưu Cloudinary là external processing; public HTTPS photoUrl không chứng minh private access. Không xác minh retention/provider compliance hoặc độ chính xác trên ảnh thật; suggestion không phải xác nhận thuốc/medical advice.
4. **Compensation:** Best-effort cleanup không atomic, orphan có thể tồn tại; tests không chứng minh deletion tại Cloudinary thật.
5. **Mock-only coverage:** Timeout unit test/fake timers và HTTP mocked AbortError không chứng minh live cancellation/total HTTP latency; không có riêng live 429 test, Atlas concurrency/index/transaction test.
6. **Existing precision:** Decimal128 storage với number domain vẫn là giới hạn trước đó, ngoài phạm vi Photo/AI docs. Không đổi precision rule hay dữ liệu.

## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Scope:** Post-code security/delivery reconciliation cho medicine-inventory Photo & AI Extraction.
- **Recommendation:** Review revised artifacts, trace và các giới hạn; quyết định chấp nhận hoặc remediation riêng cho VP8X/inline trace/client compatibility. Passing 76 tests không tự đủ để claim live readiness.
- **Evidence:** Current tsc/eslint/vitest PASS; ba test extension và baseline regression; inspected source/manifest/lockfile.
- **Risks and assumptions:** Các residual risks trên; không cấp grant hồi tố, không sửa code/live services trong đợt này.
- **Alternatives considered:** Không tự sửa validator, source annotations, client/schema hay thêm provider test trái boundary; ghi evidence và yêu cầu disposition.
- **Required human decision:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho report và revised artifacts, bao gồm risk disposition.

## Đánh giá cuối cùng của con người

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Review profile, Context/Spec/Plan/Tasks và trace Photo/AI trước downstream delivery.
