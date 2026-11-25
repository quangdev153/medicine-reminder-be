import { DomainError } from '../domain/domain-error.js';
import type { Medicine } from '../domain/medicine.js';
import type { MedicineUnit } from '../domain/medicine-unit.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface AddMedicineStockInput {
  medicineId: string;
  amount: number;
  unit: MedicineUnit;
}

export class AddMedicineStockUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-004
   * @ears .sdd/features/medicine-inventory/SPEC.md#NFR-003
   */
  async execute(input: AddMedicineStockInput): Promise<Medicine> {
    const medicine = await this.medicines.findById(input.medicineId);
    if (!medicine) throw new DomainError('medicine not found');
    if (input.unit !== medicine.unit) throw new DomainError('unit is incompatible with medicine unit');
    medicine.addStock(input.amount);
    await this.medicines.save(medicine);
    return medicine;
  }
}
