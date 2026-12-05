import { AlarmError } from './alarm-error.js';
import type { MedicineAlarmRepository } from './medicine-alarm-repository.js';

export class DeleteMedicineAlarmUseCase {
  constructor(private readonly alarms: MedicineAlarmRepository) {}

  /** @ears .sdd/features/medicine-alarms/SPEC.md#REQ-006 */
  async execute(alarmId: string): Promise<void> {
    const deleted = await this.alarms.delete(alarmId.trim());
    if (!deleted) throw new AlarmError('ALARM_NOT_FOUND');
  }
}
