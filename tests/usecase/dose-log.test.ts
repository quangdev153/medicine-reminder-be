import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Medicine } from '../../src/domain/medicine.js';
import type { AlarmOccurrenceConsumption } from '../../src/usecase/alarm-occurrence-consumption.js';
import { DeductMedicineDoseUseCase } from '../../src/usecase/deduct-medicine-dose.js';
import { ConfirmMedicineTakenUseCase } from '../../src/usecase/confirm-medicine-taken.js';
import { DomainError } from '../../src/domain/domain-error.js';
import type { MedicineRepository } from '../../src/usecase/medicine-repository.js';
import type { DoseLogInventoryDeduction } from '../../src/usecase/dose-log-inventory-deduction.js';
import type { DoseLogMedia } from '../../src/usecase/dose-log-media.js';
import type { DoseLogDocument, DoseLogRepository } from '../../src/usecase/dose-log-repository.js';
import type { MedicineDoseReader } from '../../src/usecase/medicine-dose-reader.js';
import { CreateDoseLogUseCase, DoseLogCreationError } from '../../src/usecase/create-dose-log.js';
import { GetDailyDoseSummaryUseCase } from '../../src/usecase/get-daily-dose-summary.js';
import { ListDoseLogsUseCase } from '../../src/usecase/list-dose-logs.js';

function log(medicineId = 'med-1', takenAt = new Date('2026-11-30T16:30:00.000Z')): DoseLogDocument {
  return {
    _id: new Types.ObjectId(), medicineId, alarmOccurrenceId: 'occ-1', takenAt,
    pillsTaken: 2, photoUrl: 'https://images.example/photo.jpg', cloudinaryPublicId: 'test/image',
    createdAt: takenAt, updatedAt: takenAt,
  };
}

function harness() {
  const saved = log();
  const logs = {
    findByAlarmOccurrenceId: vi.fn(async () => null as DoseLogDocument | null),
    create: vi.fn(async () => saved),
    listAll: vi.fn(async () => [saved]),
    listByMedicineId: vi.fn(async () => [saved]),
    summarizeByDate: vi.fn(async () => [{ medicineId: 'med-1', takenCount: 1, totalPillsTaken: 2 }]),
  } satisfies DoseLogRepository;
  const medicines = { findMedicineWithDose: vi.fn(async () => ({ dose: 2 })) } as unknown as MedicineDoseReader;
  const media: DoseLogMedia = {
    upload: vi.fn(async () => ({ secureUrl: 'https://images.example/photo.jpg', publicId: 'new/image' })),
    delete: vi.fn(async () => undefined),
  };
  const inventory = {
    deduct: vi.fn<DoseLogInventoryDeduction['deduct']>(async () => ({ status: 'applied', pillsDeducted: 2 })),
  };
  const useCase = new CreateDoseLogUseCase(logs, medicines, media, inventory, (error) =>
    typeof error === 'object' && error !== null && 'code' in error && error.code === 11000);
  return { saved, logs, medicines, media, inventory, useCase };
}

const request = {
  medicineId: 'med-1', alarmOccurrenceId: 'occ-1', takenAt: new Date('2026-11-30T16:30:00.000Z'),
  photo: { buffer: Buffer.from('synthetic'), mimeType: 'image/jpeg' },
};

class MemoryMedicineRepository implements MedicineRepository {
  medicine = Medicine.create({ id: 'med-1', name: 'Medication', quantity: 12, unit: 'viên', dose: 2 });
  async findById(id: string) { return id === this.medicine.id ? this.medicine : null; }
  async findActive() { return [this.medicine]; }
  async findTrash() { return []; }
  async save(medicine: Medicine) { this.medicine = medicine; }
}

afterEach(() => vi.restoreAllMocks());

describe('DeductMedicineDoseUseCase', () => {
  it('returns the dose used by the successful deduction attempt and reports duplicates unchanged', async () => {
    const medicines = new MemoryMedicineRepository();
    let calls = 0;
    const consumption: AlarmOccurrenceConsumption = {
      async consumeOnce(_occurrenceId, _medicineId, apply) {
        calls += 1;
        if (calls > 1) return 'duplicate';
        await apply();
        return 'applied';
      },
    };
    const useCase = new DeductMedicineDoseUseCase(medicines, consumption);
    const applied = await useCase.execute({ medicineId: 'med-1', alarmOccurrenceId: 'occ-1' });
    const duplicate = await useCase.execute({ medicineId: 'med-1', alarmOccurrenceId: 'occ-1' });
    expect(applied).toEqual({ status: 'applied', pillsDeducted: 2 });
    expect(duplicate).toEqual({ status: 'duplicate' });
    expect(medicines.medicine.quantity).toBe(10);
  });

  it('normalizes medicine identifiers consistently before lookup and consumption', async () => {
    const medicines = new MemoryMedicineRepository();
    let consumedMedicineId: string | undefined;
    const consumption: AlarmOccurrenceConsumption = {
      async consumeOnce(_occurrenceId, medicineId, apply) {
        consumedMedicineId = medicineId;
        await apply();
        return 'applied';
      },
    };
    const useCase = new DeductMedicineDoseUseCase(medicines, consumption);
    await expect(useCase.execute({ medicineId: ' med-1 ', alarmOccurrenceId: ' occ-3 ' }))
      .resolves.toEqual({ status: 'applied', pillsDeducted: 2 });
    expect(consumedMedicineId).toBe('med-1');
    expect(medicines.medicine.quantity).toBe(10);
  });

  it('preserves the existing confirmation API result shape', async () => {
    const medicines = new MemoryMedicineRepository();
    let consumed = false;
    const consumption: AlarmOccurrenceConsumption = {
      async consumeOnce(_occurrenceId, _medicineId, apply) {
        if (consumed) return 'duplicate';
        await apply();
        consumed = true;
        return 'applied';
      },
    };
    const useCase = new ConfirmMedicineTakenUseCase(medicines, consumption);
    expect(await useCase.execute({ medicineId: 'med-1', alarmOccurrenceId: 'occ-2' }))
      .toEqual({ outcome: 'applied' });
    expect(await useCase.execute({ medicineId: 'med-1', alarmOccurrenceId: 'occ-2' }))
      .toEqual({ outcome: 'duplicate' });
  });
});

describe('CreateDoseLogUseCase', () => {
  it('persists the pillsDeducted value returned by successful inventory deduction', async () => {
    const h = harness();
    h.inventory.deduct = vi.fn(async (): Promise<{ status: 'applied'; pillsDeducted: number }> => ({ status: 'applied', pillsDeducted: 3 }));
    await h.useCase.execute(request);
    expect(h.logs.create).toHaveBeenCalledWith(expect.objectContaining({ pillsTaken: 3 }));
  });

  it('stores the dose reported by the deduction even when the medicine dose changes during upload', async () => {
    const h = harness();
    h.media.upload = vi.fn(async () => {
      h.inventory.deduct = vi.fn(async (): Promise<{ status: 'applied'; pillsDeducted: number }> => ({ status: 'applied', pillsDeducted: 5 }));
      return { secureUrl: 'https://images.example/photo.jpg', publicId: 'new/image' };
    });
    await h.useCase.execute(request);
    expect(h.logs.create).toHaveBeenCalledWith(expect.objectContaining({ pillsTaken: 5 }));
  });

  it('returns 404 before upload or deduction when medicine does not exist', async () => {
    const h = harness();
    h.medicines.findMedicineWithDose = vi.fn(async () => null);
    await expect(h.useCase.execute(request)).rejects.toMatchObject({ status: 404 });
    expect(h.media.upload).not.toHaveBeenCalled();
    expect(h.inventory.deduct).not.toHaveBeenCalled();
  });

  it('replays the existing same-medicine occurrence despite changed time and image without new side effects', async () => {
    const h = harness();
    h.logs.findByAlarmOccurrenceId = vi.fn(async () => h.saved);
    const duplicate = await h.useCase.execute({
      ...request,
      takenAt: new Date('2026-12-01T12:00:00.000Z'),
      photo: { buffer: Buffer.from('different'), mimeType: 'image/png' },
    });
    expect(duplicate).toBe(h.saved);
    expect(h.media.upload).not.toHaveBeenCalled();
    expect(h.inventory.deduct).not.toHaveBeenCalled();
  });

  it('rejects a duplicate occurrence for a different medicine without upload', async () => {
    const h = harness();
    h.logs.findByAlarmOccurrenceId = vi.fn(async () => log('med-2'));
    await expect(h.useCase.execute(request)).rejects.toMatchObject({ status: 409 });
    expect(h.media.upload).not.toHaveBeenCalled();
  });

  it('deletes the uploaded image when deduction finds a consumed occurrence without a log', async () => {
    const h = harness();
    h.inventory.deduct = vi.fn(async (): Promise<{ status: 'duplicate' }> => ({ status: 'duplicate' }));
    await expect(h.useCase.execute(request)).rejects.toMatchObject({ code: 'OCCURRENCE_CONSUMED_WITHOUT_LOG' });
    expect(h.media.delete).toHaveBeenCalledWith('new/image');
  });

  it('best-effort deletes an uploaded image when deduction fails', async () => {
    const h = harness();
    h.inventory.deduct = vi.fn(async () => { throw new Error('private provider detail'); });
    h.media.delete = vi.fn(async () => { throw new Error('cleanup error'); });
    await expect(h.useCase.execute(request)).rejects.toBeInstanceOf(DoseLogCreationError);
    expect(h.media.delete).toHaveBeenCalledWith('new/image');
  });

  it('best-effort deletes an uploaded image when persistence fails', async () => {
    const h = harness();
    h.logs.create = vi.fn(async () => { throw new Error('database detail'); });
    await expect(h.useCase.execute(request)).rejects.toMatchObject({ status: 500 });
    expect(h.media.delete).toHaveBeenCalledWith('new/image');
  });

  it('recovers a unique-index race by returning the same-medicine winner', async () => {
    const h = harness();
    const duplicateKey = Object.assign(new Error('duplicate'), { code: 11000 });
    h.logs.create = vi.fn(async () => { throw duplicateKey; });
    h.logs.findByAlarmOccurrenceId = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(h.saved);
    expect(await h.useCase.execute(request)).toBe(h.saved);
    expect(h.media.delete).toHaveBeenCalledWith('new/image');
  });
});

describe('dose-log read usecases', () => {
  it('lists all records and supports filtering by medicine', async () => {
    const h = harness();
    expect(await new ListDoseLogsUseCase(h.logs).execute()).toEqual([h.saved]);
    expect(await new ListDoseLogsUseCase(h.logs).execute('med-1')).toEqual([h.saved]);
  });

  it('uses the Ho Chi Minh calendar date and returns summary counts', async () => {
    const h = harness();
    const useCase = new GetDailyDoseSummaryUseCase(h.logs);
    await useCase.execute('2026-11-30');
    expect(h.logs.summarizeByDate).toHaveBeenCalledWith('2026-11-30', 'Asia/Ho_Chi_Minh');
    expect(await useCase.execute()).toEqual([{ medicineId: 'med-1', takenCount: 1, totalPillsTaken: 2 }]);
  });

  it.each(['2026-02-29', '2026-13-01', '26-01-01'])('rejects invalid date %s without querying storage', async (date) => {
    const h = harness();
    expect(() => new GetDailyDoseSummaryUseCase(h.logs).execute(date)).toThrow(DomainError);
    expect(h.logs.summarizeByDate).not.toHaveBeenCalled();
  });
});
