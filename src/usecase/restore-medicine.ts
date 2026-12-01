import { DomainError } from '../domain/domain-error.js';
import type { Medicine } from '../domain/medicine.js';
import type { MedicineRepository } from './medicine-repository.js';

export class RestoreMedicineUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-010
   */
  async execute(medicineId: string): Promise<Medicine> {
    const medicine = await this.medicines.findById(medicineId);
    if (!medicine || medicine.state !== 'trash') throw new DomainError('trash medicine not found');
    medicine.restore();
    await this.medicines.save(medicine);
    return medicine;
  }
}
