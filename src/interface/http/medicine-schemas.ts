import { z } from 'zod';
import { MEDICINE_UNITS } from '../../domain/medicine-unit.js';

const finiteNumber = z.number().finite();
const multipartNumber = z.preprocess(
  (value) => typeof value === 'string' && value.trim() ? value : typeof value === 'number' ? value : undefined,
  z.coerce.number().finite(),
);
const medicineId = z.string().trim().min(1);
const name = z.string().trim().min(1);
const optionalName = z.string().trim().transform((value) => value || null).nullable().optional();
const unit = z.enum(MEDICINE_UNITS);

export const medicineIdParamsSchema = z.object({ medicineId });

export const createMedicineSchema = z.object({
  name: optionalName,
  quantity: multipartNumber.refine((value) => value >= 0),
  unit,
  dose: multipartNumber.refine((value) => value > 0),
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
