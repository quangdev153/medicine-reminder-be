import { describe, expect, it } from 'vitest';
import { DomainError } from '../src/domain/domain-error.js';
import { Medicine } from '../src/domain/medicine.js';
import type { MedicineRepository } from '../src/usecase/medicine-repository.js';
import type {
  AlarmOccurrenceConsumption,
  ConsumptionOutcome,
} from '../src/usecase/alarm-occurrence-consumption.js';
import { CreateMedicineUseCase } from '../src/usecase/create-medicine.js';
import { ListActiveMedicinesUseCase } from '../src/usecase/list-active-medicines.js';
import { AddMedicineStockUseCase } from '../src/usecase/add-medicine-stock.js';
import { UpdateMedicineUseCase } from '../src/usecase/update-medicine.js';
import { ConfirmMedicineTakenUseCase } from '../src/usecase/confirm-medicine-taken.js';
import { MoveMedicineToTrashUseCase } from '../src/usecase/move-medicine-to-trash.js';
import { ListTrashMedicinesUseCase } from '../src/usecase/list-trash-medicines.js';
import { RestoreMedicineUseCase } from '../src/usecase/restore-medicine.js';

class MemoryMedicineRepository implements MedicineRepository {
  readonly records = new Map<string, Medicine>();

  async findById(id: string): Promise<Medicine | null> {
    return this.records.get(id) ?? null;
  }

  async findActive(): Promise<Medicine[]> {
    return [...this.records.values()].filter((medicine) => medicine.state === 'active');
  }

  async findTrash(): Promise<Medicine[]> {
    return [...this.records.values()].filter((medicine) => medicine.state === 'trash');
  }

  async save(medicine: Medicine): Promise<void> {
    this.records.set(medicine.id, medicine);
  }
}

class MemoryOccurrenceConsumption implements AlarmOccurrenceConsumption {
  private readonly consumed = new Set<string>();

  async consumeOnce(
    occurrenceId: string,
    _medicineId: string,
    apply: () => Promise<void>,
  ): Promise<ConsumptionOutcome> {
    if (this.consumed.has(occurrenceId)) return 'duplicate';
    await apply();
    this.consumed.add(occurrenceId);
    return 'applied';
  }
}

function seedMedicine(repository: MemoryMedicineRepository, props = {
  id: 'med-1', name: 'Medication', quantity: 2, unit: 'viên' as const, dose: 0.5,
}): Medicine {
  const medicine = Medicine.create(props);
  repository.records.set(medicine.id, medicine);
  return medicine;
}

describe('medicine inventory use cases', () => {
  it('creates medicine and lists zero-stock warning records', async () => {
    const repository = new MemoryMedicineRepository();
    const created = await new CreateMedicineUseCase(repository).execute({
      name: 'Medication', quantity: 0, unit: 'viên', dose: 0.5,
    });
    const listed = await new ListActiveMedicinesUseCase(repository).execute();

    expect(created.id).toBeTruthy();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.needsRestockWarning).toBe(true);
  });

  it('adds compatible stock cumulatively and rejects missing/incompatible inputs without saving', async () => {
    const repository = new MemoryMedicineRepository();
    const medicine = seedMedicine(repository);
    const addStock = new AddMedicineStockUseCase(repository);

    await addStock.execute({ medicineId: medicine.id, amount: 1.5, unit: 'viên' });
    expect(medicine.quantity).toBe(3.5);
    await expect(addStock.execute({ medicineId: 'missing', amount: 1, unit: 'viên' }))
      .rejects.toThrow(DomainError);
    await expect(addStock.execute({ medicineId: medicine.id, amount: 1, unit: 'ml' }))
      .rejects.toThrow(DomainError);
    expect(medicine.quantity).toBe(3.5);
  });

  it('updates active metadata and rejects edits for trash medicine', async () => {
    const repository = new MemoryMedicineRepository();
    const medicine = seedMedicine(repository);
    const update = new UpdateMedicineUseCase(repository);

    await update.execute({ medicineId: medicine.id, name: 'Updated', unit: 'viên', dose: 1 });
    expect(medicine.name).toBe('Updated');
    expect(medicine.dose).toBe(1);

    medicine.moveToTrash();
    await expect(update.execute({ medicineId: medicine.id, name: 'Nope', unit: 'viên', dose: 1 }))
      .rejects.toThrow(DomainError);
  });

  it('deducts once per occurrence, clamps to zero, and accepts duplicate confirmation', async () => {
    const repository = new MemoryMedicineRepository();
    const medicine = seedMedicine(repository, {
      id: 'med-1', name: 'Medication', quantity: 0.25, unit: 'viên', dose: 0.5,
    });
    const confirm = new ConfirmMedicineTakenUseCase(repository, new MemoryOccurrenceConsumption());

    await expect(confirm.execute({ medicineId: medicine.id, alarmOccurrenceId: 'occ-1' }))
      .resolves.toEqual({ outcome: 'applied' });
    expect(medicine.quantity).toBe(0);
    await expect(confirm.execute({ medicineId: medicine.id, alarmOccurrenceId: 'occ-1' }))
      .resolves.toEqual({ outcome: 'duplicate' });
    expect(medicine.quantity).toBe(0);
    await expect(confirm.execute({ medicineId: medicine.id, alarmOccurrenceId: '  ' }))
      .rejects.toThrow(DomainError);
  });

  it('moves medicine to trash, lists it, and restores it', async () => {
    const repository = new MemoryMedicineRepository();
    const medicine = seedMedicine(repository);
    const move = new MoveMedicineToTrashUseCase(repository);

    await move.execute(medicine.id);
    expect(await new ListActiveMedicinesUseCase(repository).execute()).toHaveLength(0);
    expect(await new ListTrashMedicinesUseCase(repository).execute()).toHaveLength(1);
    await expect(move.execute(medicine.id)).rejects.toThrow(DomainError);

    await new RestoreMedicineUseCase(repository).execute(medicine.id);
    expect(medicine.state).toBe('active');
    expect(await new ListTrashMedicinesUseCase(repository).execute()).toHaveLength(0);
    await expect(new RestoreMedicineUseCase(repository).execute('missing')).rejects.toThrow(DomainError);
  });
});
