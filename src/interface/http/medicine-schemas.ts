import { z } from 'zod';
import { MEDICINE_UNITS } from '../../domain/medicine-unit.js';

const finiteNumber = z.number().finite();
const medicineId = z.string().trim().min(1);
const name = z.string().trim().min(1);
const unit = z.enum(MEDICINE_UNITS);

export const medicineIdParamsSchema = z.object({ medicineId });

export const createMedicineSchema = z.object({
  name,
  quantity: finiteNumber.nonnegative(),
  unit,
  dose: finiteNumber.positive(),
});

export const addMedicineStockSchema = z.object({
  amount: finiteNumber.positive(),
  unit,
});

export const updateMedicineSchema = z.object({
  name,
  unit,
  dose: finiteNumber.positive(),
});

export const confirmMedicineTakenSchema = z.object({
  alarmOccurrenceId: medicineId,
});

export type CreateMedicineRequest = z.infer<typeof createMedicineSchema>;
export type AddMedicineStockRequest = z.infer<typeof addMedicineStockSchema>;
export type UpdateMedicineRequest = z.infer<typeof updateMedicineSchema>;
export type ConfirmMedicineTakenRequest = z.infer<typeof confirmMedicineTakenSchema>;
