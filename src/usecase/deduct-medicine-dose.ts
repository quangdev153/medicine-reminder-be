import { DomainError } from '../domain/domain-error.js';
import type { AlarmOccurrenceConsumption } from './alarm-occurrence-consumption.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface DeductMedicineDoseInput {
  medicineId: string;
  alarmOccurrenceId: string;
}

export type DeductMedicineDoseResult =
  | { status: 'applied'; pillsDeducted: number }
  | { status: 'duplicate' };

export class DeductMedicineDoseUseCase {
  constructor(
    private readonly medicines: MedicineRepository,
    private readonly consumption: AlarmOccurrenceConsumption,
  ) {}

  /**
   * @ears .sdd/features/dose-log/SPEC.md#REQ-004
   * @ears .sdd/features/dose-log/SPEC.md#NFR-002
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-006
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-007
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-008
   * @ears .sdd/features/medicine-inventory/SPEC.md#NFR-002
   */
  async execute(input: DeductMedicineDoseInput): Promise<DeductMedicineDoseResult> {
    const occurrenceId = input.alarmOccurrenceId.trim();
    const medicineId = input.medicineId.trim();
    if (!occurrenceId) throw new DomainError('alarm-occurrence-id is invalid');
    if (!medicineId) throw new DomainError('medicine id is invalid');

    let pillsDeducted: number | undefined;
    const outcome = await this.consumption.consumeOnce(occurrenceId, medicineId, async () => {
      const medicine = await this.medicines.findById(medicineId);
      if (!medicine) throw new DomainError('medicine not found');
      const dose = medicine.dose;
      medicine.confirmTaken();
      await this.medicines.save(medicine);
      // Transaction retries replace this with the dose from the successful attempt.
      pillsDeducted = dose;
    });

    if (outcome === 'duplicate') return { status: 'duplicate' };
    if (pillsDeducted === undefined) throw new Error('Applied deduction did not report a dose');
    return { status: 'applied', pillsDeducted };
  }
}
