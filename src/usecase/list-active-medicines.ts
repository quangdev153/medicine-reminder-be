import type { Medicine } from '../domain/medicine.js';
import type { MedicineRepository } from './medicine-repository.js';

export class ListActiveMedicinesUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-003
   */
  execute(): Promise<Medicine[]> {
    return this.medicines.findActive();
  }
}
