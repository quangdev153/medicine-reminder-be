import { MedicineAlarm } from '../domain/medicine-alarm.js';
import { AlarmError } from './alarm-error.js';
import type { MedicineAlarmDocument, MedicineAlarmRepository } from './medicine-alarm-repository.js';

export interface UpdateMedicineAlarmRequest {
  alarmId: string;
  time?: string;
  daysOfWeek?: readonly number[];
  enabled?: boolean;
  repeatIntervalMinutes?: number;
  maxRepeats?: number;
}

export class UpdateMedicineAlarmUseCase {
  constructor(private readonly alarms: MedicineAlarmRepository) {}

  /** @ears .sdd/features/medicine-alarms/SPEC.md#REQ-005 */
  async execute(input: UpdateMedicineAlarmRequest): Promise<MedicineAlarmDocument> {
    const existing = await this.alarms.findById(input.alarmId.trim());
    if (!existing) throw new AlarmError('ALARM_NOT_FOUND');

    const alarm = MedicineAlarm.create({
      id: existing.alarmId,
      medicineId: existing.medicineId,
      time: input.time ?? existing.time,
      daysOfWeek: input.daysOfWeek ?? existing.daysOfWeek,
      enabled: input.enabled ?? existing.enabled,
      repeatIntervalMinutes: input.repeatIntervalMinutes ?? existing.repeatIntervalMinutes,
      maxRepeats: input.maxRepeats ?? existing.maxRepeats,
      createdAt: existing.createdAt,
    });
    return this.alarms.save(alarm);
  }
}
