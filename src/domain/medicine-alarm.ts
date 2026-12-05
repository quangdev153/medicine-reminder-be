import { DomainError } from './domain-error.js';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const ALL_WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5, 6, 7];
export const DEFAULT_REPEAT_INTERVAL_MINUTES = 5;
export const DEFAULT_MAX_REPEATS = 6;
export const MAX_REPEAT_INTERVAL_MINUTES = 1440;
export const MAX_REPEATS_LIMIT = 50;

export interface MedicineAlarmProps {
  id: string;
  medicineId: string;
  time: string;
  daysOfWeek?: readonly number[];
  enabled?: boolean;
  repeatIntervalMinutes?: number;
  maxRepeats?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface MedicineAlarmState {
  id: string;
  medicineId: string;
  time: string;
  daysOfWeek: readonly number[];
  enabled: boolean;
  repeatIntervalMinutes: number;
  maxRepeats: number;
  createdAt?: Date;
  updatedAt?: Date;
}

function assertWeekdays(days: readonly number[]): void {
  if (days.length === 0) throw new DomainError('daysOfWeek must not be empty');
  if (new Set(days).size !== days.length) throw new DomainError('daysOfWeek must not contain duplicates');
  for (const day of days) {
    if (!Number.isInteger(day) || day < 1 || day > 7) throw new DomainError('daysOfWeek must be integers 1..7');
  }
}

function assertIntegerInRange(value: number, min: number, max: number, field: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new DomainError(`${field} must be an integer between ${min} and ${max}`);
  }
}

export class MedicineAlarm {
  private constructor(private readonly props: MedicineAlarmState) {}

  static create(input: MedicineAlarmProps): MedicineAlarm {
    const id = input.id?.trim();
    const medicineId = input.medicineId?.trim();
    const time = input.time?.trim();
    if (!id) throw new DomainError('alarm id is required');
    if (!medicineId) throw new DomainError('medicineId is required');
    if (!time || !TIME_PATTERN.test(time)) throw new DomainError('time must be HH:mm');

    const daysOfWeek = [...(input.daysOfWeek ?? ALL_WEEKDAYS)];
    assertWeekdays(daysOfWeek);

    const repeatIntervalMinutes = input.repeatIntervalMinutes ?? DEFAULT_REPEAT_INTERVAL_MINUTES;
    assertIntegerInRange(repeatIntervalMinutes, 1, MAX_REPEAT_INTERVAL_MINUTES, 'repeatIntervalMinutes');

    const maxRepeats = input.maxRepeats ?? DEFAULT_MAX_REPEATS;
    assertIntegerInRange(maxRepeats, 1, MAX_REPEATS_LIMIT, 'maxRepeats');

    return new MedicineAlarm({
      id,
      medicineId,
      time,
      daysOfWeek,
      enabled: input.enabled ?? true,
      repeatIntervalMinutes,
      maxRepeats,
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
    });
  }

  get id(): string { return this.props.id; }
  get medicineId(): string { return this.props.medicineId; }
  get time(): string { return this.props.time; }
  get daysOfWeek(): readonly number[] { return this.props.daysOfWeek; }
  get enabled(): boolean { return this.props.enabled; }
  get repeatIntervalMinutes(): number { return this.props.repeatIntervalMinutes; }
  get maxRepeats(): number { return this.props.maxRepeats; }
  get createdAt(): Date | undefined { return this.props.createdAt; }
  get updatedAt(): Date | undefined { return this.props.updatedAt; }

  snapshot(): MedicineAlarmProps {
    return {
      id: this.props.id,
      medicineId: this.props.medicineId,
      time: this.props.time,
      daysOfWeek: [...this.props.daysOfWeek],
      enabled: this.props.enabled,
      repeatIntervalMinutes: this.props.repeatIntervalMinutes,
      maxRepeats: this.props.maxRepeats,
      createdAt: this.props.createdAt,
      updatedAt: this.props.updatedAt,
    };
  }
}
