import { MongooseMedicineAlarmRepository } from '../infra/mongodb/mongoose-medicine-alarm-repository.js';
import { CloudinaryDoseLogMedia } from '../infra/cloudinary/cloudinary-dose-log-media.js';
import { DoseLogInventoryAdapter } from '../infra/dose-log-inventory-adapter.js';
import { isAlarmOccurrenceDuplicate } from '../infra/mongodb/mongoose-connection.js';
import { MongooseDoseLogRepository } from '../infra/mongodb/mongoose-dose-log-repository.js';
import { DoseLogController } from '../interface/http/dose-log-controller.js';
import { createDoseLogRoutes } from '../interface/http/dose-log-routes.js';
import { GetDailyDoseSummaryUseCase } from '../usecase/get-daily-dose-summary.js';
import { ListDoseLogsUseCase } from '../usecase/list-dose-logs.js';
import { CreateDoseLogUseCase } from '../usecase/create-dose-log.js';
import type { MedicineInventoryComposition } from './medicine-inventory-composition.js';

export function createDoseLogComposition(
  inventory: Pick<MedicineInventoryComposition, 'doseReader' | 'doseDeduction'>,
) {
  const repository = new MongooseDoseLogRepository();
  const alarms = new MongooseMedicineAlarmRepository();
  const createDoseLog = new CreateDoseLogUseCase(
    repository,
    inventory.doseReader,
    new CloudinaryDoseLogMedia(),
    new DoseLogInventoryAdapter(inventory.doseDeduction),
    isAlarmOccurrenceDuplicate,
    alarms,
  );
  const controller = new DoseLogController({
    createDoseLog,
    listDoseLogs: new ListDoseLogsUseCase(repository),
    getDailyDoseSummary: new GetDailyDoseSummaryUseCase(repository),
  });
  return { controller, routes: createDoseLogRoutes(controller) };
}
