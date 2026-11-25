import { DomainError } from '../domain/domain-error.js';
import type { Medicine } from '../domain/medicine.js';
import type { MedicineUnit } from '../domain/medicine-unit.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface UpdateMedicineInput {
  medicineId: string;
  name: string;
  unit: MedicineUnit;
  dose: number;
}

export class UpdateMedicineUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-005
   */
  async execute(input: UpdateMedicineInput): Promise<Medicine> {
    const medicine = await this.medicines.findById(input.medicineId);
    if (!medicine) throw new DomainError('medicine not found');
    medicine.updateMetadata(input.name, input.unit, input.dose);
    await this.medicines.save(medicine);
    return medicine;
  }
}
