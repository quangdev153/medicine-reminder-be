import { DomainError } from '../domain/domain-error.js';
import type { Medicine } from '../domain/medicine.js';
import type { MedicineRepository } from './medicine-repository.js';

export class MoveMedicineToTrashUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-009
   */
  async execute(medicineId: string): Promise<Medicine> {
    const medicine = await this.medicines.findById(medicineId);
    if (!medicine) throw new DomainError('medicine not found');
    if (medicine.state === 'trash') throw new DomainError('medicine is already in trash');
    medicine.moveToTrash();
    await this.medicines.save(medicine);
    return medicine;
  }
}
