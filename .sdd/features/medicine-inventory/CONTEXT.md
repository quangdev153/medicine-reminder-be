# Context — medicine-inventory

## Intent Packet

- **WHAT:** Quản lý danh sách thuốc và tồn kho dùng chung toàn cục trên một instance cho một người dùng duy nhất; cộng dồn khi bổ sung thuốc, giảm tồn đúng một lần cho mỗi lần báo thức được xác nhận “Đã uống”, giữ thuốc hết trên danh sách chính và hỗ trợ thùng rác có khôi phục.
- **WHY:** Giúp người dùng biết lượng thuốc còn lại để mua thêm, đồng thời giữ thông tin thuốc đã ngưng dùng để tham khảo sau này.
- **Definition of Done:** Human xác nhận các boundary, thuộc tính, dose/unit, cộng tồn, trừ tồn idempotent, cảnh báo zero, vòng đời thùng rác và dữ liệu dùng chung; Context được review `APPROVED` trước Spec. Spec phải chuyển các quyết định này thành invariant và acceptance criteria, không tự thêm scope.
- **Boundaries:** Danh sách chính; tên, lượng tồn, đơn vị và dose cố định của thuốc; cộng dồn khi bổ sung; trừ tồn theo xác nhận đã uống từ luồng báo thức; cảnh báo đỏ khi tồn bằng zero; chủ động Xóa/Ngưng uống vào thùng rác; xem và khôi phục thuốc từ thùng rác.
- **Exclusions:** Tạo/sửa lịch báo thức, số lần/ngày và notification delivery thuộc feature báo thức. Chưa bao gồm hạn sử dụng, xóa vĩnh viễn, audit history phức tạp, đăng nhập, phân tách user/device, public deployment, AI lookup, chẩn đoán hoặc tư vấn điều trị.
- **Decision owner:** Human project owner — Bin.

## Describe-back record

- **WHAT understood:** Một inventory dùng chung cho mọi bên gọi API trên cùng instance, không đăng nhập hay chia dữ liệu theo thiết bị/user. Mỗi thuốc có tên, lượng tồn, unit và dose cố định mỗi lần dùng. Bổ sung thuốc là cộng tồn, không ghi đè tổng tồn.
- **WHY understood:** Người dùng cần theo dõi thuốc còn lại, nhận biết thuốc hết và giữ lại thông tin thuốc ngưng dùng.
- **Definition of Done understood:** Context ghi đầy đủ các quyết định đã được Human cung cấp; chưa có quyền thực thi source, DB hoặc mở API ra public.
- **Boundaries and exclusions understood:** Báo thức sở hữu số lần/ngày và lịch nhắc. Inventory nhận xác nhận đã uống, không tự trừ theo thời gian. Cùng một lần báo thức được xác nhận nhiều lần chỉ trừ một lần. Thuốc hết vẫn trên danh sách chính; thuốc chủ động Xóa/Ngưng uống mới vào thùng rác, nơi chỉ xem hoặc khôi phục, không chỉnh sửa.
- **Assumptions and unknowns:** Spec cần làm rõ định danh từng lần báo thức để không nhầm các lần lặp khác nhau, acceptance cho request đồng thời, và chi tiết validation/precision. Không tự coi “cho phép 0.5” là quyết định chỉ cho phép bội số của 0.5. Không thêm bảng quy đổi hoặc taxonomy dạng thuốc ngoài bốn unit đã chốt. Cập nhật thuốc là cộng dồn; cảnh báo zero hiển thị trên danh sách chính; dữ liệu không phân biệt device/user trong instance.
- **Material questions and disposition:** Các câu hỏi nghiệp vụ đã được Human quyết định hoặc deferred. Dose cố định; số lần/ngày thuộc báo thức; bổ sung cộng dồn; confirm cùng một alarm chỉ trừ một lần; zero giữ trên danh sách chính và cảnh báo đỏ; thùng rác chỉ chứa thuốc chủ động Xóa/Ngưng uống, cho xem/khôi phục nhưng không sửa; dữ liệu dùng chung toàn cục trên một instance.
- **Consistency check:** Intent, glossary, behavior và disposition trong Context thống nhất theo quyết định mới. Architecture Profile vẫn `PENDING`; không chọn thêm adapter, schema hoặc exact command. Các trường hợp Spec phát hiện thiếu business decision phải đưa về Human, không tự mặc định.

## Domain glossary

| Term | Nghĩa trong feature |
| :--- | :--- |
| Medicine | Bản ghi thuốc có tên, tồn kho, unit và dose cố định cho một lần dùng |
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

## Business rules and state

1. App phục vụ một người dùng duy nhất, không yêu cầu đăng nhập. Dữ liệu dùng chung toàn cục trên một instance: ai gọi API cũng thấy cùng dữ liệu, không chia theo user hay device.
2. Mỗi thuốc có tên, lượng tồn, unit và dose cố định cho một lần dùng. Unit hợp lệ là `viên`, `gói`, `ml`, `tuýp`. Cho phép số thập phân như `0.5`; không suy ra giới hạn chỉ nhận bước `0.5`.
3. Số lần/ngày thuộc feature báo thức, không phải thuộc tính do inventory quản lý trong scope này.
4. Khi bổ sung thuốc, lượng nhập thêm được cộng vào tồn hiện tại. Chưa quản lý hạn sử dụng.
5. Tại báo thức, xác nhận “Đã uống” làm giảm tồn theo dose. Cùng một lần báo thức được xác nhận nhiều lần chỉ trừ tồn một lần. Lịch báo thức lặp phải phân biệt từng lần phát sinh khi Spec xác định contract.
6. Xác nhận vẫn được chấp nhận khi tồn không đủ, kể cả bằng zero; tồn mới không âm: `max(0, tồn hiện tại - dose)`. Khi thiếu tồn, hiện cảnh báo đỏ nhắc cập nhật số lượng.
7. Thuốc tồn bằng `0` vẫn ở danh sách chính và có cảnh báo đỏ ngay trên danh sách để nhắc mua/cập nhật lại lượng tồn. Cảnh báo áp dụng cả khi nhập tồn ban đầu bằng `0`, không chỉ sau khi trừ tồn.
8. Chỉ thao tác chủ động Xóa/Ngưng uống mới chuyển thuốc vào thùng rác; hết tồn không tự chuyển vào thùng rác.
9. Trong thùng rác chỉ được xem và khôi phục về danh sách chính; không chỉnh sửa. Quyết định này thay thế quyết định trước đó là không cho khôi phục. Xóa vĩnh viễn không thuộc scope.
10. Triển khai trước mắt chỉ phục vụ nội bộ; public deployment deferred. Không thêm audit hoặc cơ chế bảo mật y tế phức tạp. Các hard rules về secret, safety và review vẫn áp dụng; nội bộ không đồng nghĩa có cơ chế kiểm soát truy cập đã được xác minh.

## Stakeholders and constraints

- **Primary stakeholder:** Một người dùng cá nhân; mọi bên truy cập instance dùng chung inventory.
- **Decision maker:** Human project owner — Bin.
- **Product constraint:** Inventory không sở hữu lịch báo thức hoặc số lần/ngày; chỉ sở hữu tồn kho và xử lý xác nhận đã uống theo boundary đã chốt.
- **Deployment constraint:** Chỉ nội bộ hiện tại. Không đăng nhập và không phân tách dữ liệu là quyết định product explicit, không phải lời khẳng định dữ liệu được cô lập. Public exposure sau này cần quyết định/review riêng.
- **Safety constraint:** Dose là dữ liệu được cấu hình, không phải tư vấn liều dùng y khoa. Không hardcode/log secret; không suy ra quyền thay đổi DB hay deploy từ Context.
- **Architecture constraint:** Architecture Profile vẫn `PENDING`. Context technology-neutral; không thay đổi profile, framework, schema hoặc commands.

## Open questions and disposition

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

## Methodology Profile

- **Depth:** FORMAL
- **Rationale:** Tồn kho là business state có mutation, cộng/trừ lượng, invariant không âm, idempotency giữa inventory và báo thức, và lifecycle thùng rác/khôi phục.
- **Risk posture:** elevated
- **High-risk review route:** Human project owner review invariant, idempotency/cross-feature contract, persistence, lifecycle và boundary không đăng nhập trước technical execution. Public exposure hoặc thay đổi retention/deletion cần review riêng khi mở scope.
- **Unresolved-decision owner:** Human project owner — Bin.

## Change Impact Record

- **Changed intent, requirement, architecture, or task assumption:** Theo quyết định Human mới nhất, dose cố định; số lần/ngày chuyển sang báo thức; bổ sung là cộng dồn; không expiry; confirm idempotent theo cùng một alarm; zero vẫn trên danh sách chính và cảnh báo đỏ cả lúc khởi tạo; dữ liệu toàn cục không chia user/device. Khôi phục từ thùng rác thay thế quyết định không khôi phục trước đó. Thùng rác không cho sửa. Làm rõ “cho phép 0.5” không tự đồng nghĩa giới hạn bước 0.5. Cảnh báo zero, trash visibility/restore và global instance boundary được ghi rõ trong Context.
- **Feature Lock boundary affected:** Context thay đổi lifecycle và bổ sung behavior/invariant; chưa có Feature Lock được ghi nhận trong Context.
- **Material state-change classification:** Lần sửa này chỉ cập nhật artifact, không thực thi state mutation. Behavior dự kiến gồm business-data mutation, shared contract với báo thức và permission/security boundary không đăng nhập.
- **Spec revision required:** yes — các quyết định mới phải có requirements, invariants và acceptance trong Spec trước delivery. Nếu chưa có Spec thì tạo mới sau Context approval; nếu đã có Spec, phải review tác động và cập nhật qua route phù hợp trước downstream execution.
- **Downstream artifacts invalidated:** Recommendation Context cũ được thay thế; Human Final Review giữ `PENDING`. Không coi Spec/Plan/Tasks hoặc implementation nào là ready dựa trên Context cũ.
- **Required trace, test, and sync actions:** Không chạy test hoặc mutate dữ liệu cho thay đổi docs này. Khi có Spec/contract, đánh giá trace/sync và acceptance cho cộng tồn, clamp zero, duplicate confirm, cảnh báo zero và trash/restore. Chưa đóng băng shared contract trong cập nhật Context.
- **Review follow-up:** Human duyệt Context mới; sau `APPROVED`, follow-up dự kiến `/sdd-spec --feature=medicine-inventory`, chỉ khi chưa có approved Spec cần route update. Không cấp execution grant.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** `.sdd/features/medicine-inventory/CONTEXT.md` — các quyết định làm rõ inventory và thay đổi lifecycle thùng rác.
- **Recommendation:** Human review Context mới, đặc biệt dose cố định, cộng tồn, idempotency, cảnh báo zero, khôi phục từ thùng rác và inventory toàn cục không đăng nhập. Giữ expiry, hard delete và public deployment ngoài scope.
- **Evidence:** Các câu trả lời explicit của Human ngày 2026-11-18; Context trước đó. Quyết định mới cho phép khôi phục thay thế quyết định cũ. Chỉ cập nhật Context, không chạy test hoặc sửa source/DB.
- **Risks and assumptions:** Shared instance không cô lập dữ liệu giữa caller. Idempotency cần phân biệt từng lần báo thức và xử lý request đồng thời. Precision/validation không được suy đoán từ ví dụ 0.5. Public deployment chưa được cho phép.
- **Alternatives considered:** Không giữ rule cũ cấm khôi phục; không tự thêm login, user/device partition, expiry, audit, hard delete, quy đổi unit hoặc giới hạn precision không được Human chỉ định.
- **Required human decision:** Human duyệt hoặc yêu cầu sửa Context. Sau approval mới chuyển sang Spec; thay đổi này không tự approve Architecture Profile hoặc commands.

## Human Final Review

- **Status:** APPROVED
- **Decision:** APPROVED
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-18T17:54:04+07:00
- **Follow-up:** /sdd-spec --feature=medicine-inventory
