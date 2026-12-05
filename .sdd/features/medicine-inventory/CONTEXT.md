# Ngữ cảnh — medicine-inventory

- Version: 1.0.0
- Status: DRAFT

## Gói ý định

- **WHAT:** Quản lý danh sách thuốc và tồn kho dùng chung trên một instance; tạo thuốc bằng tên và/hoặc ảnh, gợi ý tên/hàm lượng nhìn rõ trên nhãn; cộng dồn khi bổ sung, giảm tồn đúng một lần cho mỗi lần báo thức được xác nhận “Đã uống”, giữ thuốc hết trên danh sách chính và hỗ trợ thùng rác có khôi phục.
- **WHY:** Giúp người dùng biết lượng thuốc còn lại để mua thêm, đồng thời giữ thông tin thuốc đã ngưng dùng để tham khảo sau này.
- **Definition of Done:** Human xác nhận các boundary, thuộc tính, dose/unit, cộng tồn, trừ tồn idempotent, cảnh báo zero, vòng đời thùng rác và dữ liệu dùng chung; Context được review `APPROVED` trước Spec. Spec phải chuyển các quyết định này thành invariant và acceptance criteria, không tự thêm scope.
- **Boundaries:** Danh sách chính; tên hoặc ảnh, lượng tồn, đơn vị và dose cố định; gợi ý tên in trên hộp/vỉ từ ảnh; cộng dồn khi bổ sung; trừ tồn theo xác nhận đã uống từ luồng báo thức; cảnh báo đỏ khi tồn bằng zero; chủ động Xóa/Ngưng uống vào thùng rác; xem và khôi phục thuốc từ thùng rác.
- **Exclusions:** Tạo/sửa lịch báo thức, số lần/ngày và notification delivery thuộc feature báo thức. Chưa bao gồm hạn sử dụng, xóa vĩnh viễn, audit history phức tạp, tài khoản/người dùng hoặc phân tách device, public deployment, AI drug lookup, chẩn đoán hoặc tư vấn điều trị. Photo-based visible-name suggestion chỉ trích xuất nhãn nhìn thấy, không xác minh thuốc hay đưa advice.
- **Decision owner:** Human project owner — Bin.

## Bản ghi mô tả lại

- **WHAT understood:** Một inventory dùng chung cho mọi bên gọi API trên cùng instance, không đăng nhập hay chia dữ liệu theo thiết bị/user. Mỗi thuốc có tên không rỗng hoặc ảnh, lượng tồn, unit và dose cố định mỗi lần dùng. Bổ sung thuốc là cộng tồn, không ghi đè tổng tồn.
- **WHY understood:** Người dùng cần theo dõi thuốc còn lại, nhận biết thuốc hết và giữ lại thông tin thuốc ngưng dùng.
- **Definition of Done understood:** Context ghi đầy đủ các quyết định đã được Human cung cấp; chưa có quyền thực thi source, DB hoặc mở API ra public.
- **Boundaries and exclusions understood:** Báo thức sở hữu số lần/ngày và lịch nhắc. Inventory nhận xác nhận đã uống, không tự trừ theo thời gian. Cùng một lần báo thức được xác nhận nhiều lần chỉ trừ một lần. Thuốc hết vẫn trên danh sách chính; thuốc chủ động Xóa/Ngưng uống mới vào thùng rác, nơi chỉ xem hoặc khôi phục, không chỉnh sửa.
- **Assumptions and unknowns:** Spec cần làm rõ định danh từng lần báo thức để không nhầm các lần lặp khác nhau, acceptance cho request đồng thời, và chi tiết validation/precision. Không tự coi “cho phép 0.5” là quyết định chỉ cho phép bội số của 0.5. Không thêm bảng quy đổi hoặc taxonomy dạng thuốc ngoài bốn unit đã chốt. Cập nhật thuốc là cộng dồn; cảnh báo zero hiển thị trên danh sách chính; dữ liệu không phân biệt device/user trong instance.
- **Material questions and disposition:** Các câu hỏi nghiệp vụ đã được Human quyết định hoặc deferred. Dose cố định; số lần/ngày thuộc báo thức; bổ sung cộng dồn; confirm cùng một alarm chỉ trừ một lần; zero giữ trên danh sách chính và cảnh báo đỏ; thùng rác chỉ chứa thuốc chủ động Xóa/Ngưng uống, cho xem/khôi phục nhưng không sửa; dữ liệu dùng chung toàn cục trên một instance.
- **Consistency check:** Intent, glossary, behavior và disposition trong Context thống nhất theo quyết định mới. Architecture Profile v1.1.0 đang chờ review extension (baseline bindings có lịch sử approval); không chọn thêm adapter, schema hoặc exact command. Các trường hợp Spec phát hiện thiếu business decision phải đưa về Human, không tự mặc định.

## Thuật ngữ nghiệp vụ

| Term | Nghĩa trong feature |
| :--- | :--- |
| Medicine | Bản ghi thuốc có tên hoặc ảnh, tồn kho, unit và dose cố định cho một lần dùng |
| Inventory | Danh sách thuốc và lượng tồn dùng chung toàn cục trên một instance |
| Quantity | Lượng tồn không âm; hỗ trợ thập phân, gồm giá trị 0.5 |
| Unit | Một trong `viên`, `gói`, `ml`, `tuýp`; tồn và dose của cùng thuốc dùng cùng đơn vị |
| Dose | Lượng cố định cho một lần dùng, có thể là số thập phân như 0.5 viên |
| Bổ sung thuốc | Cộng lượng nhập thêm vào tồn hiện tại, không ghi đè tổng tồn |
| Confirm taken | Xác nhận “Đã uống” gắn với một lần báo thức cụ thể |
| Idempotency | Xác nhận lặp cùng một lần báo thức không làm trừ tồn lần nữa |
| Danh sách chính | Thuốc chưa bị chủ động Xóa/Ngưng uống; bao gồm thuốc tồn bằng zero |
| Thùng rác | Thuốc bị chủ động Xóa/Ngưng uống; chỉ được xem và khôi phục, không chỉnh sửa |
| Khôi phục | Đưa thuốc từ thùng rác về danh sách chính |

## Quy tắc nghiệp vụ và trạng thái

1. App phục vụ một người dùng duy nhất, API-key gate bảo vệ instance nhưng không cung cấp user identity; dữ liệu dùng chung toàn cục: ai gọi API hợp lệ cũng thấy cùng dữ liệu, không chia theo user hay device.
2. Mỗi thuốc có tên không rỗng hoặc ảnh (có thể có cả hai), lượng tồn, unit và dose cố định cho một lần dùng. Unit hợp lệ là `viên`, `gói`, `ml`, `tuýp`. Cho phép số thập phân như `0.5`; không suy ra giới hạn chỉ nhận bước `0.5`.
2a. `POST /api/medicines` giữ JSON name-only compatibility và hỗ trợ multipart field `photo`; upload/storage chỉ thuộc create flow, lỗi DB sau upload gọi best-effort cleanup. `photoPublicId` là internal-only và response không được lộ field này.
2b. `POST /api/medicines/extract-name` chỉ đưa ảnh tới AI adapter, trả `200 { suggestedName: string | null }`, không upload Cloudinary hoặc ghi DB; lỗi/timeout fallback null. Gợi ý không phải xác minh thuốc hay tư vấn điều trị.
3. Số lần/ngày thuộc feature báo thức, không phải thuộc tính do inventory quản lý trong scope này.
4. Khi bổ sung thuốc, lượng nhập thêm được cộng vào tồn hiện tại. Chưa quản lý hạn sử dụng.
5. Tại báo thức, xác nhận “Đã uống” làm giảm tồn theo dose. Cùng một lần báo thức được xác nhận nhiều lần chỉ trừ tồn một lần. Lịch báo thức lặp phải phân biệt từng lần phát sinh khi Spec xác định contract.
6. Xác nhận vẫn được chấp nhận khi tồn không đủ, kể cả bằng zero; tồn mới không âm: `max(0, tồn hiện tại - dose)`. Khi thiếu tồn, hiện cảnh báo đỏ nhắc cập nhật số lượng.
7. Thuốc tồn bằng `0` vẫn ở danh sách chính và có cảnh báo đỏ ngay trên danh sách để nhắc mua/cập nhật lại lượng tồn. Cảnh báo áp dụng cả khi nhập tồn ban đầu bằng `0`, không chỉ sau khi trừ tồn.
8. Chỉ thao tác chủ động Xóa/Ngưng uống mới chuyển thuốc vào thùng rác; hết tồn không tự chuyển vào thùng rác.
9. Trong thùng rác chỉ được xem và khôi phục về danh sách chính; không chỉnh sửa. Quyết định này thay thế quyết định trước đó là không cho khôi phục. Xóa vĩnh viễn không thuộc scope.
10. Triển khai trước mắt chỉ phục vụ nội bộ; public deployment deferred. Không thêm audit hoặc cơ chế bảo mật y tế phức tạp. Các hard rules về secret, safety và review vẫn áp dụng; nội bộ không đồng nghĩa có cơ chế kiểm soát truy cập đã được xác minh.

## Các bên liên quan và ràng buộc

- **Primary stakeholder:** Một người dùng cá nhân; mọi bên truy cập instance dùng chung inventory.
- **Decision maker:** Human project owner — Bin.
- **Product constraint:** Inventory không sở hữu lịch báo thức hoặc số lần/ngày; chỉ sở hữu tồn kho và xử lý xác nhận đã uống theo boundary đã chốt.
- **Deployment constraint:** Chỉ nội bộ hiện tại. Không đăng nhập và không phân tách dữ liệu là quyết định product explicit, không phải lời khẳng định dữ liệu được cô lập. Public exposure sau này cần quyết định/review riêng.
- **Safety constraint:** Dose là dữ liệu được cấu hình, không phải tư vấn liều dùng y khoa. Không hardcode/log secret; không suy ra quyền thay đổi DB hay deploy từ Context.
- **Architecture constraint:** Architecture Profile v1.1.0 và Photo/AI binding đang `PENDING HUMAN REVIEW`. Context ghi intent/constraints; profile/Plan mới quyết định binding, schema và commands sau review.

## Câu hỏi mở và hướng xử lý

| Câu hỏi | Disposition | Quyết định / follow-up |
| :--- | :--- | :--- |
| Inventory có theo dõi tồn không? | resolved | Có danh sách và lượng tồn |
| Ai sở hữu dữ liệu, có đăng nhập không? | resolved | Một người dùng duy nhất, một instance, toàn cục, không login/user/device separation |
| Thuộc tính và dose? | resolved | Tên, lượng tồn, unit, dose cố định mỗi lần; cho phép thập phân như 0.5 |
| Unit nào hợp lệ? | resolved | Viên, gói, ml, tuýp; không tự bổ sung quy đổi |
| Số lần/ngày ở đâu? | resolved | Thuộc feature báo thức |
| Mua thêm cập nhật thế nào? | resolved | Cộng dồn vào tồn hiện tại; chưa quản lý expiry |
| Xác nhận đã uống lặp? | resolved | Cùng một lần báo thức chỉ trừ một lần; Spec xác định contract định danh từng lần và acceptance cho duplicate/concurrent request |
| Không đủ tồn? | resolved | Vẫn chấp nhận confirm; clamp tồn về zero và cảnh báo đỏ yêu cầu cập nhật |
| Tồn zero ở đâu, cảnh báo lúc nào? | resolved | Giữ trên danh sách chính, cảnh báo đỏ cả khi nhập tồn ban đầu zero |
| Thùng rác có gì, cho thao tác nào? | resolved | Chỉ thuốc chủ động Xóa/Ngưng uống; xem và khôi phục, không sửa |
| Audit và bảo mật y tế phức tạp? | resolved | Không thêm cho delivery nội bộ; hard safety rules vẫn giữ |
| Hard delete, expiry, public deployment? | deferred | Ngoài delivery hiện tại; cần review khi mở scope |

Không còn câu hỏi blocking ở mức intent hiện đã được nêu. Các chi tiết validation/precision, lỗi, concurrency và contract sẽ được phân tích trong Spec; nếu cần thêm quyết định nghiệp vụ phải hỏi Human, không tự đặt rule.

## Ảnh & Trích xuất AI — ý định bổ sung

- **WHAT:** Tạo thuốc chỉ có tên, chỉ có ảnh hoặc cả hai; giữ JSON name-only cũ; gợi ý tên/hàm lượng nhìn rõ từ ảnh trước khi người dùng lưu.
- **WHY:** Giảm nhập tay và vẫn lưu được thuốc khi chưa đọc rõ tên; không tự suy luận công dụng/liều.
- **Definition of Done:** JSON compatibility và multipart tạo được thuốc; nullable fields/legacy compatibility; extraction fail-safe; API-key auth trước Multer; ENG-02 bốn field; provider mocks và regression dose-log; source/Plan/Tasks/report review riêng trước delivery acceptance.
- **Describe-back:** Extraction không lưu DB/upload Cloudinary; tạo thuốc có ảnh mới upload và cleanup best-effort khi save lỗi. Thiếu cả tên/ảnh là 400.
- **Business gaps:** Đã resolved bởi yêu cầu Human: name-or-photo, internal public ID, không đổi occurrence/dose-log.
- **Technical constraints:** Đã resolved: 5 MB, JPEG/PNG/WebP, Gemini 7 giây, tên trim <=120 ký tự; model mặc định gemini-2.5-flash.
- **Edge cases:** Legacy thiếu ảnh => null; lỗi AI => null; lỗi save => cleanup; VP8X-only là giới hạn validator kế thừa cần Human disposition. Không sửa validator trong đợt docs.
- **Security:** API-key từ feature api-key-auth, không có tài khoản/user partition. Buffer gửi Gemini là external processing; không claim ảnh private hoặc retention tại provider đã được kiểm chứng.
- **Exclusions:** AI lookup/medical advice, tự sửa lịch/dose, image replacement/delete/TTL, deploy/migration/live tests.

## Hồ sơ phương pháp

- **Depth:** FORMAL
- **Rationale:** Tồn kho là business state có mutation, cộng/trừ lượng, invariant không âm, idempotency giữa inventory và báo thức, và lifecycle thùng rác/khôi phục.
- **Risk posture:** elevated
- **High-risk review route:** Human project owner review invariant, idempotency/cross-feature contract, persistence, lifecycle và boundary không đăng nhập trước technical execution. Public exposure hoặc thay đổi retention/deletion cần review riêng khi mở scope.
- **Unresolved-decision owner:** Human project owner — Bin.


## Bản ghi tác động thay đổi — Photo & AI Extraction

- **Changed intent, requirement, architecture, or task assumption:** Đối chiếu extension đã merge: name-or-photo, upload chung, Gemini extraction fail-safe.
- **Feature Lock boundary affected:** Thêm ảnh và visible-name extraction; không đổi tồn kho/lifecycle/occurrence semantics.
- **Material state-change classification:** Public response, persistence schema, runtime config, external processing; lần này chỉ sửa tài liệu.
- **Downstream artifacts invalidated:** Approval mới cho phần extension ở Context/Spec/Plan/Tasks/profile đang PENDING; lịch sử cũ không bị xóa. Không thay source/tests.
- **Required trace, test, and sync actions:** Trace và post-code Photo/AI; tsc/eslint/vitest PASS 11 files, 76 tests; /sdd-sync: N/A vì frozen contract giữ nguyên.
- **Review follow-up:** Human review revised artifacts/reports; không tạo grant hồi tố.

- **Spec revision required:** yes — SPEC 1.0.0 ghi nullable-name response và REQ-012–016.

## Previous Human Review — phạm vi cũ (CONTEXT before Photo/AI)

- **Status:** APPROVED
- **Decision:** APPROVED
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-18T17:54:04+07:00
- **Follow-up:** /sdd-spec --feature=medicine-inventory

## Khuyến nghị của AI Agent

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/medicine-inventory/CONTEXT.md` v1.0.0 — Photo & AI
- **Recommendation:** Review phần mở rộng Photo & AI Extraction và các giới hạn đã ghi; implementation đã merge không tự cấp approval cho artifact mới.
- **Evidence:** Human extension request; merged implementation, tests.
- **Risks and assumptions:** Image external processing; best-effort cleanup, VP8X; no live test.
- **Alternatives considered:** Ghi extension trong feature hiện có để tránh chia đôi contract; giữ requirement/task ID cũ và lịch sử hoàn thành.
- **Required human decision:** Human ghi APPROVED, REVISE hoặc REJECTED qua /sdd-review cho artifact này trước downstream execution.

## Đánh giá cuối cùng của con người

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Review cùng trace/post-code Photo & AI; không cấp execution grant từ tài liệu này.
