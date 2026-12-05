import type { DoseLogAlarmReader } from './dose-log-alarm-reader.js';
import type { DoseLogInventoryDeduction } from './dose-log-inventory-deduction.js';
import type { DoseLogMedia } from './dose-log-media.js';
import type { DoseLogDocument, DoseLogRepository } from './dose-log-repository.js';
import type { MedicineDoseReader } from './medicine-dose-reader.js';
import { randomUUID } from 'node:crypto';

export interface CreateDoseLogRequest {
  medicineId: string;
  alarmOccurrenceId?: string;
  alarmId?: string;
  takenAt: Date;
  photo: { buffer: Buffer; mimeType: string };
}

const ERROR_DETAILS = {
  MEDICINE_NOT_FOUND: { status: 404, message: 'Medicine not found' },
  ALARM_NOT_FOUND: { status: 404, message: 'Alarm not found' },
  OCCURRENCE_MEDICINE_CONFLICT: { status: 409, message: 'Occurrence belongs to a different medicine' },
  ALARM_MEDICINE_MISMATCH: { status: 409, message: 'Alarm belongs to a different medicine' },
  OCCURRENCE_CONSUMED_WITHOUT_LOG: { status: 409, message: 'Occurrence was consumed without a dose log' },
  INTERNAL_ERROR: { status: 500, message: 'Unable to create dose log' },
} as const;

export class DoseLogCreationError extends Error {
  readonly status: 404 | 409 | 500;

  constructor(readonly code: keyof typeof ERROR_DETAILS) {
    super(ERROR_DETAILS[code].message);
    this.name = 'DoseLogCreationError';
    this.status = ERROR_DETAILS[code].status;
  }
}

export class CreateDoseLogUseCase {
  constructor(
    private readonly logs: DoseLogRepository,
    private readonly medicines: MedicineDoseReader,
    private readonly media: DoseLogMedia,
    private readonly inventory: DoseLogInventoryDeduction,
    private readonly isOccurrenceWriteConflict: (error: unknown) => boolean,
    private readonly alarms?: DoseLogAlarmReader,
  ) {}

  /**
   * @ears .sdd/features/dose-log/SPEC.md#REQ-002
   * @ears .sdd/features/dose-log/SPEC.md#REQ-004
   * @ears .sdd/features/dose-log/SPEC.md#REQ-005
   * @ears .sdd/features/dose-log/SPEC.md#REQ-006
   * @ears .sdd/features/dose-log/SPEC.md#NFR-001
   * @ears .sdd/features/dose-log/SPEC.md#NFR-002
   * @ears .sdd/features/dose-log/SPEC.md#NFR-007
   * @ears .sdd/features/medicine-alarms/SPEC.md#REQ-007
   */
  async execute(input: CreateDoseLogRequest): Promise<DoseLogDocument> {
    const medicineId = input.medicineId.trim();
    const occurrenceId = input.alarmOccurrenceId?.trim() || `manual-${randomUUID()}`;
    try {
      const existing = await this.logs.findByAlarmOccurrenceId(occurrenceId);
      if (existing) return this.forMedicine(existing, medicineId);

      const alarmId = await this.resolveAlarmId(input.alarmId, medicineId);

      if (!(await this.medicines.findMedicineWithDose(medicineId))) {
        throw new DoseLogCreationError('MEDICINE_NOT_FOUND');
      }
      const photo = await this.media.upload(input.photo.buffer, input.photo.mimeType);
      let recoverFromConflict = false;
      try {
        const deduction = await this.inventory.deduct(medicineId, occurrenceId);
        if (deduction.status === 'duplicate') {
          const winner = await this.logs.findByAlarmOccurrenceId(occurrenceId);
          if (!winner) throw new DoseLogCreationError('OCCURRENCE_CONSUMED_WITHOUT_LOG');
          const log = this.forMedicine(winner, medicineId);
          await this.cleanup(photo.publicId);
          return log;
        }
        return await this.logs.create({
          medicineId,
          alarmOccurrenceId: occurrenceId,
          alarmId,
          takenAt: input.takenAt,
          pillsTaken: deduction.pillsDeducted,
          photoUrl: photo.secureUrl,
          cloudinaryPublicId: photo.publicId,
        }).catch((error: unknown) => {
          recoverFromConflict = this.isOccurrenceWriteConflict(error);
          throw error;
        });
      } catch (error) {
        await this.cleanup(photo.publicId);
        if (!recoverFromConflict) throw error;
        const winner = await this.logs.findByAlarmOccurrenceId(occurrenceId);
        if (winner) return this.forMedicine(winner, medicineId);
        throw new DoseLogCreationError('INTERNAL_ERROR');
      }
    } catch (error) {
      if (error instanceof DoseLogCreationError) throw error;
      throw new DoseLogCreationError('INTERNAL_ERROR');
    }
  }

  /** @ears .sdd/features/medicine-alarms/SPEC.md#REQ-007 */
  private async resolveAlarmId(alarmId: string | undefined, medicineId: string): Promise<string | null> {
    const trimmed = alarmId?.trim();
    if (!trimmed) return null;
    const alarm = await this.alarms?.findById(trimmed);
    if (!alarm) throw new DoseLogCreationError('ALARM_NOT_FOUND');
    if (alarm.medicineId !== medicineId) throw new DoseLogCreationError('ALARM_MEDICINE_MISMATCH');
    return alarm.alarmId;
  }

  /** @ears .sdd/features/dose-log/SPEC.md#REQ-005 */
  private forMedicine(log: DoseLogDocument, medicineId: string): DoseLogDocument {
    if (log.medicineId !== medicineId) throw new DoseLogCreationError('OCCURRENCE_MEDICINE_CONFLICT');
    return log;
  }

  /** @ears .sdd/features/dose-log/SPEC.md#REQ-006 */
  private async cleanup(publicId: string): Promise<void> {
    try {
      await this.media.delete(publicId);
    } catch {
      // Cleanup is best-effort and cannot roll back a committed deduction.
    }
  }
}
