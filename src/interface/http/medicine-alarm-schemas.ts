import { z } from 'zod';

const nonEmpty = z.string().trim().min(1);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time must be HH:mm');
const daysOfWeek = z.array(z.number().int().min(1).max(7)).min(1)
  .refine((days) => new Set(days).size === days.length, 'daysOfWeek must not contain duplicates');
const repeatIntervalMinutes = z.number().int().min(1).max(1440);
const maxRepeats = z.number().int().min(1).max(50);

export const createMedicineAlarmSchema = z.object({
  medicineId: nonEmpty,
  time,
  daysOfWeek: daysOfWeek.optional(),
  enabled: z.boolean().optional(),
  repeatIntervalMinutes: repeatIntervalMinutes.optional(),
  maxRepeats: maxRepeats.optional(),
});

const mutableAlarmFields = {
  time: time.optional(),
  daysOfWeek: daysOfWeek.optional(),
  enabled: z.boolean().optional(),
  repeatIntervalMinutes: repeatIntervalMinutes.optional(),
  maxRepeats: maxRepeats.optional(),
};

export const updateMedicineAlarmSchema = z.object({
  medicineId: z.never({ message: 'medicineId is immutable' }).optional(),
  ...mutableAlarmFields,
}).refine((value) => Object.keys(value).length > 0, { message: 'at least one mutable field is required' });

export const medicineAlarmListQuerySchema = z.object({
  medicineId: nonEmpty.optional(),
});

export const medicineAlarmParamsSchema = z.object({
  alarmId: nonEmpty,
});

export type CreateMedicineAlarmDto = z.infer<typeof createMedicineAlarmSchema>;
export type UpdateMedicineAlarmDto = z.infer<typeof updateMedicineAlarmSchema>;
