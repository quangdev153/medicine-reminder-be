import type { DeductMedicineDoseUseCase } from '../usecase/deduct-medicine-dose.js';
import type { DoseLogDeductionResult, DoseLogInventoryDeduction } from '../usecase/dose-log-inventory-deduction.js';

export class DoseLogInventoryAdapter implements DoseLogInventoryDeduction {
  constructor(private readonly deduction: DeductMedicineDoseUseCase) {}

  deduct(medicineId: string, alarmOccurrenceId: string): Promise<DoseLogDeductionResult> {
    return this.deduction.execute({ medicineId, alarmOccurrenceId });
  }
}
