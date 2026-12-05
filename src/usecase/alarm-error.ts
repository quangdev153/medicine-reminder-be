export class AlarmError extends Error {
  readonly status: 404 | 409;

  constructor(readonly code: 'MEDICINE_NOT_FOUND' | 'ALARM_NOT_FOUND' | 'ALARM_MEDICINE_MISMATCH') {
    super(AlarmError.messages[code]);
    this.name = 'AlarmError';
    this.status = code === 'ALARM_MEDICINE_MISMATCH' ? 409 : 404;
  }

  private static readonly messages = {
    MEDICINE_NOT_FOUND: 'Medicine not found',
    ALARM_NOT_FOUND: 'Alarm not found',
    ALARM_MEDICINE_MISMATCH: 'Alarm belongs to a different medicine',
  } as const;
}
