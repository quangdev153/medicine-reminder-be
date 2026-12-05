import { randomUUID } from 'node:crypto';
import { MedicineAlarm } from '../domain/medicine-alarm.js';
import { AlarmError } from './alarm-error.js';
import type { MedicineRepository } from './medicine-repository.js';
import type {
  MedicineAlarmDocument,
  MedicineAlarmRepository,
} from './medicine-alarm-repository.js';

export interface CreateMedicineAlarmRequest {
  medicineId: string;
  time: string;
  daysOfWeek?: readonly number[];
  enabled?: boolean;
  repeatIntervalMinutes?: number;
  maxRepeats?: number;
}

export class CreateMedicineAlarmUseCase {
  constructor(
    private readonly alarms: MedicineAlarmRepository,
    private readonly medicines: MedicineRepository,
  ) {}

  /** @ears .sdd/features/medicine-alarms/SPEC.md#REQ-002 */
  async execute(input: CreateMedicineAlarmRequest): Promise<MedicineAlarmDocument> {
    const medicineId = input.medicineId.trim();
    if (!(await this.medicines.findById(medicineId))) throw new AlarmError('MEDICINE_NOT_FOUND');

    const alarm = MedicineAlarm.create({ ...input, id: randomUUID(), medicineId });
    return this.alarms.create({
      id: alarm.id,
      medicineId: alarm.medicineId,
      time: alarm.time,
      daysOfWeek: alarm.daysOfWeek,
      enabled: alarm.enabled,
      repeatIntervalMinutes: alarm.repeatIntervalMinutes,
      maxRepeats: alarm.maxRepeats,
    });
  }
}
