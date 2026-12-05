import { describe, expect, it } from 'vitest';
import { DomainError } from '../../src/domain/domain-error.js';
import { MedicineAlarm, ALL_WEEKDAYS } from '../../src/domain/medicine-alarm.js';

const base = { id: 'alarm-1', medicineId: 'med-1', time: '08:00' };

describe('MedicineAlarm', () => {
  it('applies documented defaults', () => {
    const alarm = MedicineAlarm.create(base);
    expect(alarm.daysOfWeek).toEqual(ALL_WEEKDAYS);
    expect(alarm.enabled).toBe(true);
    expect(alarm.repeatIntervalMinutes).toBe(5);
    expect(alarm.maxRepeats).toBe(6);
  });

  it('keeps provided values', () => {
    const alarm = MedicineAlarm.create({
      ...base,
      daysOfWeek: [1, 3, 5],
      enabled: false,
      repeatIntervalMinutes: 15,
      maxRepeats: 10,
    });
    expect(alarm.daysOfWeek).toEqual([1, 3, 5]);
    expect(alarm.enabled).toBe(false);
    expect(alarm.repeatIntervalMinutes).toBe(15);
    expect(alarm.maxRepeats).toBe(10);
  });

  it('trims identifiers and time', () => {
    const alarm = MedicineAlarm.create({ id: ' alarm-1 ', medicineId: ' med-1 ', time: ' 08:00 ' });
    expect(alarm.id).toBe('alarm-1');
    expect(alarm.medicineId).toBe('med-1');
    expect(alarm.time).toBe('08:00');
  });

  it.each(['24:00', '8:00', '08:60', '0800', '08:00:00', ''])('rejects invalid time %s', (time) => {
    expect(() => MedicineAlarm.create({ ...base, time })).toThrow(DomainError);
  });

  it.each([{ days: [0] }, { days: [8] }, { days: [1, 1] }, { days: [] }, { days: [1.5] }, { days: [-1] }])('rejects invalid daysOfWeek $days', ({ days }) => {
    expect(() => MedicineAlarm.create({ ...base, daysOfWeek: days })).toThrow(DomainError);
  });

  it.each([0, 1441, 5.5])('rejects repeatIntervalMinutes %s', (repeatIntervalMinutes) => {
    expect(() => MedicineAlarm.create({ ...base, repeatIntervalMinutes })).toThrow(DomainError);
  });

  it.each([0, 51, 2.5])('rejects maxRepeats %s', (maxRepeats) => {
    expect(() => MedicineAlarm.create({ ...base, maxRepeats })).toThrow(DomainError);
  });

  it('snapshot returns a detached copy', () => {
    const alarm = MedicineAlarm.create({ ...base, daysOfWeek: [2, 4] });
    const snapshot = alarm.snapshot();
    expect(snapshot).toMatchObject({ id: 'alarm-1', medicineId: 'med-1', daysOfWeek: [2, 4] });
    expect(snapshot.daysOfWeek).not.toBe(alarm.daysOfWeek);
  });
});
