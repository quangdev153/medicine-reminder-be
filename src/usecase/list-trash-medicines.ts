import type { Medicine } from '../domain/medicine.js';
import type { MedicineRepository } from './medicine-repository.js';

export class ListTrashMedicinesUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-010
   */
  execute(): Promise<Medicine[]> {
    return this.medicines.findTrash();
  }
}
