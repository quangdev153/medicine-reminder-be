import { describe, expect, it } from 'vitest';
import {
  createDoseLogSchema,
  dailyDoseSummaryQuerySchema,
} from '../../../src/interface/http/dose-log-schemas.js';

describe('dailyDoseSummaryQuerySchema', () => {
  it('accepts only a real calendar date in YYYY-MM-DD form', () => {
    expect(dailyDoseSummaryQuerySchema.parse({ date: '2024-02-29' })).toEqual({ date: '2024-02-29' });
    for (const date of ['2026-02-29', '2026-13-01', '26-01-01', '2026-2-01']) {
      expect(dailyDoseSummaryQuerySchema.safeParse({ date }).success).toBe(false);
    }
  });
});

describe('createDoseLogSchema alarmId', () => {
  const base = {
    medicineId: 'med-1',
    alarmOccurrenceId: 'occ-1',
    takenAt: '2026-11-30T16:30:00.000Z',
  };

  it('keeps a supplied non-empty alarm id', () => {
    expect(createDoseLogSchema.parse({ ...base, alarmId: 'alarm-1' })).toMatchObject({ alarmId: 'alarm-1' });
  });

  it('accepts an omitted alarm id for the manual intake flow', () => {
    expect(createDoseLogSchema.parse(base).alarmId).toBeUndefined();
  });

  it('normalizes a blank alarm id to absent', () => {
    for (const blank of ['', '   ']) {
      expect(createDoseLogSchema.parse({ ...base, alarmId: blank }).alarmId).toBeUndefined();
    }
  });
});

describe('createDoseLogSchema alarmOccurrenceId', () => {
  const base = {
    medicineId: 'med-1',
    takenAt: '2026-11-30T16:30:00.000Z',
  };

  it('keeps a supplied non-empty occurrence', () => {
    expect(createDoseLogSchema.parse({ ...base, alarmOccurrenceId: 'occ-1' })).toMatchObject({ alarmOccurrenceId: 'occ-1' });
  });

  it('accepts an omitted occurrence for the manual intake flow', () => {
    const parsed = createDoseLogSchema.parse({ ...base });
    expect(parsed.alarmOccurrenceId).toBeUndefined();
  });

  it('normalizes a blank occurrence to absent so the backend generates manual-<uuid>', () => {
    for (const blank of ['', '   ']) {
      const parsed = createDoseLogSchema.parse({ ...base, alarmOccurrenceId: blank });
      expect(parsed.alarmOccurrenceId).toBeUndefined();
    }
  });
});
