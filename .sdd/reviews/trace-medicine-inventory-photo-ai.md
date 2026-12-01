# Trace Report — medicine-inventory Photo & AI Extraction

- **Result:** PENDING HUMAN REVIEW; retrospective reconciliation of merged implementation, not execution authorization.
- **Spec / Plan / Tasks:** [SPEC v1.0.0](../features/medicine-inventory/SPEC.md), [PLAN v1.0.0](../features/medicine-inventory/PLAN.md), [TASKS v1.0.0](../features/medicine-inventory/TASKS.md); all revised scopes pending Human review.
- **Exact verification:** `npx tsc --noEmit` PASS; `npx eslint .` PASS; `npx vitest run` PASS — 11 files, 76/76 tests. Current rerun, not inferred from previous chat.

## Requirement Traceability Matrix

All paths below are relative to repository root. Test names refer to actual assertions, not live-service evidence.

| Requirement / AC | Design / code | Tests | Coverage / task |
| :--- | :--- | :--- | :--- |
| REQ-001/002/012; AC13 | domain/medicine.ts name-or-photo; usecase/create-medicine.ts; interface/http/medicine-schemas.ts and medicine-controller.ts (all under src/) | tests/medicine-photo-ai.test.ts: JSON/form name-only, photo-only, both, whitespace name, neither | COVERED local route/domain; T010/T011/T013 |
| REQ-012; AC14 | src/infra/mongodb/medicine-model.ts, mongoose-medicine-repository.ts; src/interface/http/medicine-presenter.ts | tests/medicine-photo-persistence.test.ts: legacy fields null, retain public ID on stock save; photo-ai test: HTTP excludes public ID and GET matches create | COVERED with mocked queries; T010/T013 |
| REQ-013; AC15 | src/shared/app.ts guard before routes; src/interface/http/image-upload.ts requireImage/optionalImage, MIME/structure/5 MB; medicine-routes.ts | tests/medicine-photo-ai.test.ts: unauthenticated both routes, missing extraction photo, malformed/MIME/oversize both routes | COVERED exercised paths; VP8X limitation below; T011/T013 |
| REQ-014; AC16 | src/usecase/create-medicine.ts upload/save/cleanup; src/infra/cloudinary/cloudinary-dose-log-media.ts optional folder | tests/medicine-photo-ai.test.ts: DB save failure cleanup; tests/medicine-photo-cloudinary.test.ts: SDK mock folder options | COVERED local mocks; cleanup success/live provider not guaranteed; T010/T011/T013 |
| REQ-015; AC17 | src/usecase/medicine-name-extractor.ts port, extract-medicine-name.ts trim/length; src/infra/ai/gemini-medicine-name-extractor.ts prompt/inlineData; controller.extractName | tests/medicine-photo-ai.test.ts: name/null, no media upload/repository write, trim and >120 rejection | COVERED mocks; prompt fidelity/real-image quality not proven; T012/T013 |
| REQ-016; AC18 | Gemini adapter missing config, JSON validation, catch/fixed warnings, 7000ms timer + AbortController/finally | tests/medicine-photo-ai.test.ts: missing key, malformed JSON/null/number, provider rejection, mocked AbortError HTTP200, fake-timer 7s null/timer cleanup | COVERED listed cases; no distinct live 429/cancellation test; T012/T013 |
| NFR-004/008 | src/interface/http/error-mapper.ts ENG-02 incl MulterError; presenter excludes internal ID; Gemini adapter fixed logs | photo-ai tests assert four error keys and absent photoPublicId; source inspection verifies no provider message concatenation | COVERED local responses; no live secret/log audit; T011/T012/T013 |
| NFR-009 | Extract usecase only depends on extractor port, never repository/media | photo-ai extraction tests assert no upload/save | COVERED mocks; T012/T013 |
| NFR-010; AC19 | shared image validation extracted from dose-log validator; dynamic media default remains medicine-reminder/dose-logs; frozen confirm result unchanged | tests/medicine-photo-cloudinary.test.ts default folder; existing dose-log test suite and inventory confirmation regressions pass | COVERED local regressions; no Atlas concurrency proof; T011/T013 |
| Baseline REQ-003–011, NFR-001–003/005–007; AC1–12 | Existing list/add/update/confirm/trash/restore paths remain; nullable photo/name preservation handled by repository | tests/medicine-domain.test.ts, medicine-inventory-usecases.test.ts; tests/usecase/dose-log.test.ts plus persistence photo regression | Baseline regression PASS; prior historical review remains scoped to original delivery, not new approval |

## Consistency, gaps and orphan detection

- Existing REQ-001–011 and NFR-001–007 IDs preserved. REQ-001/002 identity validation is intentionally revised; original name-required clause cannot remain current alongside photo-only creation. New REQ-012–016 / NFR-008–010 / AC13–19 extend the same feature.
- T001–T009 completion markers and execution records preserved. T010–T014 describe observed extension and pending audit disposition; no grants fabricated or source rerun requested.
- **Trace gap:** src/usecase/extract-medicine-name.ts.execute has no `@ears`; newly added REQ-012–016 are mapped by this matrix but are not annotated in source. User prohibits source edits in this task; document this as missing inline trace, not silently claim full source annotation compliance.
- **Validation limitation:** inherited WebP VP8X-only header may pass; no full pixel decoding. REQ-013's malformed-image intent therefore has a known implementation limitation requiring Human disposition.
- Provider failure tests use SDK mocks. Fake timeout tests prove fallback/timer cleanup, not live Gemini cancellation or a total HTTP latency guarantee. MongoDB query mocks prove mapping only; no Atlas schema/index/migration test.
- Frozen `alarm-occurrence-confirmation-v1` v1.0.0 is unchanged; `/sdd-sync: N/A`. Revised profile/feature approvals pending; no code/tests or dose-log artifacts modified in this docs task.
- Registry/profile previously lagged merged implementation; current update records observed bindings without transferring old Human approval to Gemini/new scope.

## AI Agent Recommendation

- **Status:** PENDING HUMAN REVIEW
- **Scope:** Photo/AI extension trace for medicine-inventory, SPEC v1.0.0.
- **Recommendation:** Review matrix, nullable-name compatibility, VP8X limitation and missing inline @ears; accept documented limits or authorize a separate remediation task. Do not claim every malformed image or real provider result verified.
- **Evidence:** Source inspection, three named extension test files, baseline regressions and exact verification PASS 76/76.
- **Risks and assumptions:** External AI/media processing and no live provider/Atlas tests; source annotation gap; no retrospective grants.
- **Alternatives considered:** Source edits are prohibited; preserve evidence of gaps instead of inventing tests or annotations.
- **Required human decision:** Record APPROVED, REVISE or REJECTED through /sdd-review for this report and revised artifacts.

## Human Final Review

- **Status:** PENDING
- **Decision:**
- **Reviewer:**
- **Reviewed at:**
- **Follow-up:** Disposition VP8X and inline trace gaps; review Photo/AI post-code report.
