import { z } from 'zod';

const nonEmpty = z.string().trim().min(1);

export const createDoseLogSchema = z.object({
  medicineId: nonEmpty,
  alarmOccurrenceId: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    nonEmpty.optional(),
  ),
  alarmId: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    nonEmpty.optional(),
  ),
  takenAt: z.string().datetime({ offset: true }).transform((value) => new Date(value)),
});

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const doseLogHistoryQuerySchema = z.object({
  medicineId: nonEmpty.optional(),
});

export const dailyDoseSummaryQuerySchema = z.object({
  date: z.string()
    .regex(datePattern, 'Invalid date')
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }, 'Invalid date')
    .optional(),
});

export type CreateDoseLogDto = z.infer<typeof createDoseLogSchema>;
