import { AlarmOccurrenceConsumption } from '../usecase/alarm-occurrence-consumption.js';
import { AddMedicineStockUseCase } from '../usecase/add-medicine-stock.js';
import { ConfirmMedicineTakenUseCase } from '../usecase/confirm-medicine-taken.js';
import { CreateMedicineUseCase } from '../usecase/create-medicine.js';
import { ListActiveMedicinesUseCase } from '../usecase/list-active-medicines.js';
import { ListTrashMedicinesUseCase } from '../usecase/list-trash-medicines.js';
import { MoveMedicineToTrashUseCase } from '../usecase/move-medicine-to-trash.js';
import { RestoreMedicineUseCase } from '../usecase/restore-medicine.js';
import { UpdateMedicineUseCase } from '../usecase/update-medicine.js';
import { MedicineDoseReaderUseCase } from '../usecase/medicine-dose-reader.js';
import { DeductMedicineDoseUseCase } from '../usecase/deduct-medicine-dose.js';
import { MongoAlarmOccurrenceConsumptionStore } from '../infra/mongodb/alarm-occurrence-consumption-store.js';
import { MongooseMedicineRepository } from '../infra/mongodb/mongoose-medicine-repository.js';
import type { MedicineRepository } from '../usecase/medicine-repository.js';
import { MedicineController, type MedicineControllerDependencies } from '../interface/http/medicine-controller.js';
import { createMedicineRoutes } from '../interface/http/medicine-routes.js';
import { CloudinaryDoseLogMedia } from '../infra/cloudinary/cloudinary-dose-log-media.js';
import { GeminiMedicineNameExtractor } from '../infra/ai/gemini-medicine-name-extractor.js';
import { ExtractMedicineNameUseCase } from '../usecase/extract-medicine-name.js';

export interface MedicineInventoryComposition {
  controller: MedicineController;
  routes: ReturnType<typeof createMedicineRoutes>;
  medicines: MedicineRepository;
  doseReader: MedicineDoseReaderUseCase;
  doseDeduction: DeductMedicineDoseUseCase;
}

export function createMedicineInventoryComposition(): MedicineInventoryComposition {
  const medicines = new MongooseMedicineRepository();
  const consumption: AlarmOccurrenceConsumption = new MongoAlarmOccurrenceConsumptionStore(medicines);
  const doseReader = new MedicineDoseReaderUseCase(medicines);
  const doseDeduction = new DeductMedicineDoseUseCase(medicines, consumption);
  const media = new CloudinaryDoseLogMedia();
  const dependencies: MedicineControllerDependencies = {
    createMedicine: new CreateMedicineUseCase(medicines, media),
    listActiveMedicines: new ListActiveMedicinesUseCase(medicines),
    addMedicineStock: new AddMedicineStockUseCase(medicines),
    updateMedicine: new UpdateMedicineUseCase(medicines),
    confirmMedicineTaken: new ConfirmMedicineTakenUseCase(medicines, consumption),
    moveMedicineToTrash: new MoveMedicineToTrashUseCase(medicines),
    listTrashMedicines: new ListTrashMedicinesUseCase(medicines),
    restoreMedicine: new RestoreMedicineUseCase(medicines),
    extractMedicineName: new ExtractMedicineNameUseCase(new GeminiMedicineNameExtractor()),
  };
  const controller = new MedicineController(dependencies);
  return { controller, routes: createMedicineRoutes(controller), medicines, doseReader, doseDeduction };
}
