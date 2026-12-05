import { DomainError } from '../../domain/domain-error.js';
import type { Request, Response } from 'express';
import type { CreateDoseLogUseCase } from '../../usecase/create-dose-log.js';
import type { DoseLogDocument } from '../../usecase/dose-log-repository.js';
import type { GetDailyDoseSummaryUseCase } from '../../usecase/get-daily-dose-summary.js';
import type { ListDoseLogsUseCase } from '../../usecase/list-dose-logs.js';
import {
  createDoseLogSchema,
  dailyDoseSummaryQuerySchema,
  doseLogHistoryQuerySchema,
} from './dose-log-schemas.js';
import { validateDoseLogUpload } from './dose-log-upload.js';

interface DoseLogControllerDependencies {
  createDoseLog: Pick<CreateDoseLogUseCase, 'execute'>;
  listDoseLogs: Pick<ListDoseLogsUseCase, 'execute'>;
  getDailyDoseSummary: Pick<GetDailyDoseSummaryUseCase, 'execute'>;
}

function presentDoseLog(log: DoseLogDocument) {
  return {
    id: log._id.toString(),
    medicineId: log.medicineId,
    alarmOccurrenceId: log.alarmOccurrenceId,
    alarmId: log.alarmId ?? null,
    takenAt: log.takenAt.toISOString(),
    pillsTaken: log.pillsTaken,
    photoUrl: log.photoUrl,
    createdAt: log.createdAt.toISOString(),
  };
}

export class DoseLogController {
  constructor(private readonly dependencies: DoseLogControllerDependencies) {}

  async create(request: Request, response: Response): Promise<void> {
    const input = createDoseLogSchema.parse(request.body);
    const photo = request.file;
    validateDoseLogUpload(photo);
    if (!photo) throw new DomainError('Invalid request');
    const log = await this.dependencies.createDoseLog.execute({
      ...input,
      photo: { buffer: photo.buffer, mimeType: photo.mimetype },
    });
    response.json(presentDoseLog(log));
  }

  async list(request: Request, response: Response): Promise<void> {
    const { medicineId } = doseLogHistoryQuerySchema.parse(request.query);
    const logs = await this.dependencies.listDoseLogs.execute(medicineId);
    response.json(logs.map(presentDoseLog));
  }

  async dailySummary(request: Request, response: Response): Promise<void> {
    const { date } = dailyDoseSummaryQuerySchema.parse(request.query);
    response.json(await this.dependencies.getDailyDoseSummary.execute(date));
  }
}
