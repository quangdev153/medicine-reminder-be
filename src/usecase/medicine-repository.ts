import type { Medicine } from '../domain/medicine.js';

export interface MedicineRepository {
  findById(id: string): Promise<Medicine | null>;
  findActive(): Promise<Medicine[]>;
  findTrash(): Promise<Medicine[]>;
  save(medicine: Medicine): Promise<void>;
}
