import { DeductMedicineDoseUseCase } from './deduct-medicine-dose.js';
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
  private readonly deduction: DeductMedicineDoseUseCase;

  constructor(medicines: MedicineRepository, consumption: AlarmOccurrenceConsumption) {
    this.deduction = new DeductMedicineDoseUseCase(medicines, consumption);
  }

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-006
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-007
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-008
   * @ears .sdd/features/medicine-inventory/SPEC.md#NFR-002
   */
  async execute(input: ConfirmMedicineTakenInput): Promise<ConfirmMedicineTakenResult> {
    const result = await this.deduction.execute(input);
    return { outcome: result.status };
  }
}
