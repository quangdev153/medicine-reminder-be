# Resume Review — dose-log T004

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** Compatibility preflight for T004 only. See [Execution Record and Action Record](../features/dose-log/TASKS.md#execution-record--e-dose-log-t004-a2). No grant was issued or consumed; no implementation or verification command ran.
- **Evidence:** [Inventory SPEC REQ-005](../features/medicine-inventory/SPEC.md) allows editing the fixed dose. [`Medicine.updateMetadata`](../../src/domain/medicine.ts#L45) changes it, [`UpdateMedicineUseCase`](../../src/usecase/update-medicine.ts#L19) saves it, and an [existing test](../../tests/medicine-inventory-usecases.test.ts#L88) asserts this behavior. [`MedicineDoseReader`](../../src/usecase/medicine-dose-reader.ts#L15) reads the pre-upload value. [`ConfirmMedicineTakenUseCase`](../../src/usecase/confirm-medicine-taken.ts#L26) later re-reads the medicine and returns only `applied` or `duplicate` in the outcome. This disproves the T004 checkpoint assumption that both reads must observe the same dose.
- **Risk:** An authorized dose edit between those reads could make stock deduction use a newer dose while the immutable log records the older dose. Another read outside the deduction transaction would not establish what amount was used.
- **Recommendation:** Keep inventory dose editing and the frozen occurrence semantics. Review an inventory-side internal capability that reports the dose used by a successful deduction, preserving the existing confirmation API shape. Update and approve the T004 plan, task boundary and checkpoint before resuming. Keep the approved 409 `OCCURRENCE_CONSUMED_WITHOUT_LOG` disposition unchanged.
- **Alternative:** If the pre-upload snapshot must be authoritative, review an inventory-side conditional deduction that verifies the expected dose inside the deduction transaction and fails without deducting on a mismatch. This requires a reviewed interface and mismatch behavior. Neither option is authorized by the current T004 boundary.
- **Required human decision:** Bin, the contract owner, must select and authorize the integration behavior and boundary. Resume via `/add-execute --feature=dose-log --task=T004 --resume` only after revised approvals are persisted and preflight passes.

## Human Final Review

- **Status:** APPROVED
- **Decision:** Phê duyệt phạm vi cập nhật PLAN.md & TASKS.md cho T004 (internal deduction trả về pillsDeducted lưu vào pillsTaken; giữ nguyên confirm-medicine-taken và frozen contract alarm-occurrence-confirmation-v1 v1.0.0; /sdd-sync: N/A).
- **Reviewer:** Bin
- **Reviewed at:** 2026-11-30T19:35:27+07:00
- **Follow-up:** /add-execute --feature=dose-log --task=T004 --resume
