import type { Medicine } from '../domain/medicine.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface MedicineDoseReader {
  findMedicineWithDose(medicineId: string): Promise<Medicine | null>;
}

export class MedicineDoseReaderUseCase implements MedicineDoseReader {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/dose-log/SPEC.md#REQ-004
   * @ears .sdd/features/dose-log/SPEC.md#NFR-002
   */
  async findMedicineWithDose(medicineId: string): Promise<Medicine | null> {
    const id = medicineId.trim();
    if (!id) return null;
    return this.medicines.findById(id);
  }
}
