import { DomainError } from '../domain/domain-error.js';
import type { AlarmOccurrenceConsumption, ConsumptionOutcome } from './alarm-occurrence-consumption.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface ConfirmMedicineTakenInput {
  medicineId: string;
  alarmOccurrenceId: string;
}

export interface ConfirmMedicineTakenResult {
  outcome: ConsumptionOutcome;
}

export class ConfirmMedicineTakenUseCase {
  constructor(
    private readonly medicines: MedicineRepository,
    private readonly consumption: AlarmOccurrenceConsumption,
  ) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-006
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-007
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-008
   * @ears .sdd/features/medicine-inventory/SPEC.md#NFR-002
   */
  async execute(input: ConfirmMedicineTakenInput): Promise<ConfirmMedicineTakenResult> {
    const occurrenceId = input.alarmOccurrenceId.trim();
    if (!occurrenceId) throw new DomainError('alarm-occurrence-id is invalid');
    if (!input.medicineId.trim()) throw new DomainError('medicine id is invalid');

    const outcome = await this.consumption.consumeOnce(occurrenceId, input.medicineId, async () => {
      const medicine = await this.medicines.findById(input.medicineId);
      if (!medicine) throw new DomainError('medicine not found');
      medicine.confirmTaken();
      await this.medicines.save(medicine);
    });

    return { outcome };
  }
}
