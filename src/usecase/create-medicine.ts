import { randomUUID } from 'node:crypto';
import { Medicine } from '../domain/medicine.js';
import type { MedicineUnit } from '../domain/medicine-unit.js';
import type { MedicineRepository } from './medicine-repository.js';

export interface CreateMedicineInput {
  name: string;
  quantity: number;
  unit: MedicineUnit;
  dose: number;
}

export class CreateMedicineUseCase {
  constructor(private readonly medicines: MedicineRepository) {}

  /**
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-001
   * @ears .sdd/features/medicine-inventory/SPEC.md#REQ-002
   */
  async execute(input: CreateMedicineInput): Promise<Medicine> {
    const medicine = Medicine.create({ id: randomUUID(), ...input });
    await this.medicines.save(medicine);
    return medicine;
  }
}
