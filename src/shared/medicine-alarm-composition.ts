import { MongooseMedicineAlarmRepository } from '../infra/mongodb/mongoose-medicine-alarm-repository.js';
import { MedicineAlarmController } from '../interface/http/medicine-alarm-controller.js';
import { createMedicineAlarmRoutes } from '../interface/http/medicine-alarm-routes.js';
import { CreateMedicineAlarmUseCase } from '../usecase/create-medicine-alarm.js';
import { DeleteMedicineAlarmUseCase } from '../usecase/delete-medicine-alarm.js';
import { ListMedicineAlarmsUseCase } from '../usecase/list-medicine-alarms.js';
import { UpdateMedicineAlarmUseCase } from '../usecase/update-medicine-alarm.js';
import type { MedicineRepository } from '../usecase/medicine-repository.js';

export interface MedicineAlarmComposition {
  controller: MedicineAlarmController;
  routes: ReturnType<typeof createMedicineAlarmRoutes>;
}

export function createMedicineAlarmComposition(medicines: MedicineRepository): MedicineAlarmComposition {
  const alarms = new MongooseMedicineAlarmRepository();
  const controller = new MedicineAlarmController({
    createAlarm: new CreateMedicineAlarmUseCase(alarms, medicines),
    listAlarms: new ListMedicineAlarmsUseCase(alarms),
    updateAlarm: new UpdateMedicineAlarmUseCase(alarms),
    deleteAlarm: new DeleteMedicineAlarmUseCase(alarms),
  });
  return { controller, routes: createMedicineAlarmRoutes(controller) };
}
