import type { Medicine } from '../../domain/medicine.js';

export interface MedicineResponse {
  id: string;
  name: string;
  quantity: number;
  unit: Medicine['unit'];
  dose: number;
  state: Medicine['state'];
  needsRestockWarning: boolean;
}

export function presentMedicine(medicine: Medicine): MedicineResponse {
  return {
    id: medicine.id,
    name: medicine.name,
    quantity: medicine.quantity,
    unit: medicine.unit,
    dose: medicine.dose,
    state: medicine.state,
    needsRestockWarning: medicine.needsRestockWarning,
  };
}

export function presentMedicines(medicines: Medicine[]): MedicineResponse[] {
  return medicines.map(presentMedicine);
}
