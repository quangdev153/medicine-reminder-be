import type { Request, Response } from 'express';
import { DomainError } from '../../domain/domain-error.js';
import type { ExtractMedicineNameUseCase } from '../../usecase/extract-medicine-name.js';
import { validateImage } from './image-upload.js';
import type { AddMedicineStockUseCase } from '../../usecase/add-medicine-stock.js';
import type { ConfirmMedicineTakenUseCase } from '../../usecase/confirm-medicine-taken.js';
import type { CreateMedicineUseCase } from '../../usecase/create-medicine.js';
import type { ListActiveMedicinesUseCase } from '../../usecase/list-active-medicines.js';
import type { ListTrashMedicinesUseCase } from '../../usecase/list-trash-medicines.js';
import type { MoveMedicineToTrashUseCase } from '../../usecase/move-medicine-to-trash.js';
import type { RestoreMedicineUseCase } from '../../usecase/restore-medicine.js';
import type { UpdateMedicineUseCase } from '../../usecase/update-medicine.js';
import {
  addMedicineStockSchema,
  confirmMedicineTakenSchema,
  createMedicineSchema,
  medicineIdParamsSchema,
  updateMedicineSchema,
} from './medicine-schemas.js';
import { presentMedicine, presentMedicines } from './medicine-presenter.js';

export interface MedicineControllerDependencies {
  createMedicine: CreateMedicineUseCase;
  listActiveMedicines: ListActiveMedicinesUseCase;
  addMedicineStock: AddMedicineStockUseCase;
  updateMedicine: UpdateMedicineUseCase;
  confirmMedicineTaken: ConfirmMedicineTakenUseCase;
  moveMedicineToTrash: MoveMedicineToTrashUseCase;
  listTrashMedicines: ListTrashMedicinesUseCase;
  restoreMedicine: RestoreMedicineUseCase;
  extractMedicineName: ExtractMedicineNameUseCase;
}

export class MedicineController {
  constructor(private readonly dependencies: MedicineControllerDependencies) {}

  async create(request: Request, response: Response): Promise<void> {
    const input = createMedicineSchema.parse(request.body);
    if (!input.name && !request.file) throw new DomainError('medicine name or photo is required');
    validateImage(request.file, false);
    const medicine = await this.dependencies.createMedicine.execute({
      ...input,
      name: input.name ?? null,
      photo: request.file ? { buffer: request.file.buffer, mimeType: request.file.mimetype } : undefined,
    });
    response.status(201).json(presentMedicine(medicine));
  }

  async extractName(request: Request, response: Response): Promise<void> {
    validateImage(request.file, true);
    if (!request.file) throw new DomainError('invalid image');
    response.json(await this.dependencies.extractMedicineName.execute({ buffer: request.file.buffer, mimeType: request.file.mimetype }));
  }

  async listActive(_request: Request, response: Response): Promise<void> {
    const medicines = await this.dependencies.listActiveMedicines.execute();
    response.json(presentMedicines(medicines));
  }

  async addStock(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineIdParamsSchema.parse(request.params);
    const body = addMedicineStockSchema.parse(request.body);
    const medicine = await this.dependencies.addMedicineStock.execute({ medicineId, ...body });
    response.json(presentMedicine(medicine));
  }

  async update(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineIdParamsSchema.parse(request.params);
    const body = updateMedicineSchema.parse(request.body);
    const medicine = await this.dependencies.updateMedicine.execute({ medicineId, ...body });
    response.json(presentMedicine(medicine));
  }

  async confirmTaken(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineIdParamsSchema.parse(request.params);
    const { alarmOccurrenceId } = confirmMedicineTakenSchema.parse(request.body);
    const result = await this.dependencies.confirmMedicineTaken.execute({
      medicineId,
      alarmOccurrenceId,
    });
    response.json(result);
  }

  async moveToTrash(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineIdParamsSchema.parse(request.params);
    const medicine = await this.dependencies.moveMedicineToTrash.execute(medicineId);
    response.json(presentMedicine(medicine));
  }

  async listTrash(_request: Request, response: Response): Promise<void> {
    const medicines = await this.dependencies.listTrashMedicines.execute();
    response.json(presentMedicines(medicines));
  }

  async restore(request: Request, response: Response): Promise<void> {
    const { medicineId } = medicineIdParamsSchema.parse(request.params);
    const medicine = await this.dependencies.restoreMedicine.execute(medicineId);
    response.json(presentMedicine(medicine));
  }
}
