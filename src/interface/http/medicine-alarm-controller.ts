import type { Request, Response } from 'express';
import type { CreateMedicineAlarmUseCase } from '../../usecase/create-medicine-alarm.js';
import type { DeleteMedicineAlarmUseCase } from '../../usecase/delete-medicine-alarm.js';
import type { ListMedicineAlarmsUseCase } from '../../usecase/list-medicine-alarms.js';
import type { MedicineAlarmDocument } from '../../usecase/medicine-alarm-repository.js';
import type { UpdateMedicineAlarmUseCase } from '../../usecase/update-medicine-alarm.js';
import {
  createMedicineAlarmSchema,
  medicineAlarmListQuerySchema,
  medicineAlarmParamsSchema,
  updateMedicineAlarmSchema,
} from './medicine-alarm-schemas.js';

interface MedicineAlarmControllerDependencies {
  createAlarm: Pick<CreateMedicineAlarmUseCase, 'execute'>;
  listAlarms: Pick<ListMedicineAlarmsUseCase, 'execute'>;
  updateAlarm: Pick<UpdateMedicineAlarmUseCase, 'execute'>;
  deleteAlarm: Pick<DeleteMedicineAlarmUseCase, 'execute'>;
}

function presentAlarm(alarm: MedicineAlarmDocument) {
  return {
    id: alarm.alarmId,
    medicineId: alarm.medicineId,
    time: alarm.time,
    daysOfWeek: alarm.daysOfWeek,
    enabled: alarm.enabled,
    repeatIntervalMinutes: alarm.repeatIntervalMinutes,
    maxRepeats: alarm.maxRepeats,
    createdAt: alarm.createdAt.toISOString(),
    updatedAt: alarm.updatedAt.toISOString(),
  };
}

export class MedicineAlarmController {
  constructor(private readonly dependencies: MedicineAlarmControllerDependencies) {}

  async create(request: Request, response: Response): Promise<void> {
    const input = createMedicineAlarmSchema.parse(request.body);
    response.status(201).json(presentAlarm(await this.dependencies.createAlarm.execute(input)));
  }

  async list(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineAlarmListQuerySchema.parse(request.query);
    const alarms = await this.dependencies.listAlarms.execute(medicineId);
    response.json(alarms.map(presentAlarm));
  }

  async update(request: Request, response: Response): Promise<void> {
    const { alarmId } = medicineAlarmParamsSchema.parse(request.params);
    const body = updateMedicineAlarmSchema.parse(request.body);
    const alarm = await this.dependencies.updateAlarm.execute({
      alarmId,
      time: body.time,
      daysOfWeek: body.daysOfWeek,
      enabled: body.enabled,
      repeatIntervalMinutes: body.repeatIntervalMinutes,
      maxRepeats: body.maxRepeats,
    });
    response.json(presentAlarm(alarm));
  }

  async remove(request: Request, response: Response): Promise<void> {
    const { alarmId } = medicineAlarmParamsSchema.parse(request.params);
    await this.dependencies.deleteAlarm.execute(alarmId);
    response.status(204).end();
  }
}
