import type { MedicineAlarmDocument, MedicineAlarmRepository } from './medicine-alarm-repository.js';

export class ListMedicineAlarmsUseCase {
  constructor(private readonly alarms: MedicineAlarmRepository) {}

  /** @ears .sdd/features/medicine-alarms/SPEC.md#REQ-004 */
  execute(medicineId?: string): Promise<MedicineAlarmDocument[]> {
    return medicineId
      ? this.alarms.findByMedicineId(medicineId.trim())
      : this.alarms.listAll();
  }
}
