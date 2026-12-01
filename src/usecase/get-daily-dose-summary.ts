import { DomainError } from '../domain/domain-error.js';
import type { DailyDoseSummary, DoseLogRepository } from './dose-log-repository.js';

const timeZone = 'Asia/Ho_Chi_Minh';
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export class GetDailyDoseSummaryUseCase {
  constructor(private readonly logs: DoseLogRepository) {}

  /** @ears .sdd/features/dose-log/SPEC.md#REQ-008 */
  execute(date = dateFormatter.format(new Date())): Promise<DailyDoseSummary[]> {
    const midnight = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00.000Z`) : null;
    if (!midnight
      || Number.isNaN(midnight.getTime())
      || midnight.toISOString().slice(0, 10) !== date) {
      throw new DomainError('Invalid date');
    }

    return this.logs.summarizeByDate(date, timeZone);
  }
}
