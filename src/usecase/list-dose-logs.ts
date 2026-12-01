import type { DoseLogDocument, DoseLogRepository } from './dose-log-repository.js';

export class ListDoseLogsUseCase {
  constructor(private readonly logs: DoseLogRepository) {}

  /** @ears .sdd/features/dose-log/SPEC.md#REQ-007 */
  execute(medicineId?: string): Promise<DoseLogDocument[]> {
    return medicineId
      ? this.logs.listByMedicineId(medicineId.trim())
      : this.logs.listAll();
  }
}
