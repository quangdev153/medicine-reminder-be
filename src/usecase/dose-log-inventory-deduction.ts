export type DoseLogDeductionResult =
  | { status: 'applied'; pillsDeducted: number }
  | { status: 'duplicate' };

export interface DoseLogInventoryDeduction {
  deduct(medicineId: string, alarmOccurrenceId: string): Promise<DoseLogDeductionResult>;
}
