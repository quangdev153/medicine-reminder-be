import { describe, expect, it } from 'vitest';
import {
  createMedicineAlarmSchema,
  medicineAlarmListQuerySchema,
  medicineAlarmParamsSchema,
  updateMedicineAlarmSchema,
} from '../../../src/interface/http/medicine-alarm-schemas.js';

describe('createMedicineAlarmSchema', () => {
  const base = { medicineId: 'med-1', time: '08:00' };

  it('accepts a minimal create request and applies no schema-level defaults', () => {
    expect(createMedicineAlarmSchema.parse(base)).toEqual(base);
  });

  it('accepts the full documented payload including all optional fields', () => {
    const payload = {
      medicineId: '333e7cbc-2682-4d78-bc1e-1870d70f3944',
      time: '20:59',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      repeatIntervalMinutes: 5,
      maxRepeats: 6,
    };
    expect(createMedicineAlarmSchema.parse(payload)).toEqual(payload);
  });

  it('trims identifiers', () => {
    expect(createMedicineAlarmSchema.parse({ medicineId: ' med-1 ', time: '08:00' }))
      .toEqual({ medicineId: 'med-1', time: '08:00' });
  });

  it.each(['24:00', '8:00', '08:60', '', '0800'])('rejects invalid time %s', (time) => {
    expect(createMedicineAlarmSchema.safeParse({ ...base, time }).success).toBe(false);
  });

  it.each([{ days: [0] }, { days: [8] }, { days: [1, 1] }, { days: [] }, { days: [1.5] }])('rejects invalid daysOfWeek $days', ({ days }) => {
    expect(createMedicineAlarmSchema.safeParse({ ...base, daysOfWeek: days }).success).toBe(false);
  });

  it('rejects out-of-range repeatIntervalMinutes and maxRepeats', () => {
    expect(createMedicineAlarmSchema.safeParse({ ...base, repeatIntervalMinutes: 0 }).success).toBe(false);
    expect(createMedicineAlarmSchema.safeParse({ ...base, repeatIntervalMinutes: 1441 }).success).toBe(false);
    expect(createMedicineAlarmSchema.safeParse({ ...base, maxRepeats: 0 }).success).toBe(false);
    expect(createMedicineAlarmSchema.safeParse({ ...base, maxRepeats: 51 }).success).toBe(false);
  });

  it('rejects non-boolean enabled', () => {
    expect(createMedicineAlarmSchema.safeParse({ ...base, enabled: 'yes' }).success).toBe(false);
  });
});

describe('updateMedicineAlarmSchema', () => {
  it('accepts any combination of mutable fields', () => {
    expect(updateMedicineAlarmSchema.parse({ time: '07:30', enabled: false })).toEqual({ time: '07:30', enabled: false });
    expect(updateMedicineAlarmSchema.parse({ daysOfWeek: [1, 2, 3] })).toEqual({ daysOfWeek: [1, 2, 3] });
    expect(updateMedicineAlarmSchema.parse({ maxRepeats: 10 })).toEqual({ maxRepeats: 10 });
  });

  it('rejects an empty update body', () => {
    expect(updateMedicineAlarmSchema.safeParse({}).success).toBe(false);
  });

  it('rejects attempts to change medicineId', () => {
    expect(updateMedicineAlarmSchema.safeParse({ medicineId: 'med-2', enabled: false }).success).toBe(false);
  });

  it('rejects invalid values', () => {
    expect(updateMedicineAlarmSchema.safeParse({ time: '99:99' }).success).toBe(false);
    expect(updateMedicineAlarmSchema.safeParse({ repeatIntervalMinutes: 9999 }).success).toBe(false);
  });
});

describe('alarm query and params schemas', () => {
  it('parses an optional medicineId filter and rejects a blank one', () => {
    expect(medicineAlarmListQuerySchema.parse({})).toEqual({});
    expect(medicineAlarmListQuerySchema.parse({ medicineId: ' med-1 ' })).toEqual({ medicineId: 'med-1' });
    expect(medicineAlarmListQuerySchema.safeParse({ medicineId: '   ' }).success).toBe(false);
  });

  it('requires a non-empty alarmId param', () => {
    expect(medicineAlarmParamsSchema.parse({ alarmId: 'a-1' })).toEqual({ alarmId: 'a-1' });
    expect(medicineAlarmParamsSchema.safeParse({ alarmId: '' }).success).toBe(false);
  });
});
