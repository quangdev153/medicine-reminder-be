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
import type { CreateDoseLogInput, DoseLogDocument, DoseLogRepository } from '../../src/usecase/dose-log-repository.js';
import type { MedicineDoseReader } from '../../src/usecase/medicine-dose-reader.js';
import type { DoseLogAlarmReader } from '../../src/usecase/dose-log-alarm-reader.js';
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
    create: vi.fn(async (input: CreateDoseLogInput) => ({ ...saved, alarmOccurrenceId: input.alarmOccurrenceId })),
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
  const alarms: DoseLogAlarmReader = {
    findById: vi.fn(async (alarmId: string) => (alarmId === 'alarm-1' ? { alarmId: 'alarm-1', medicineId: 'med-1' } : null)),
  };
  const useCase = new CreateDoseLogUseCase(logs, medicines, media, inventory, (error) =>
    typeof error === 'object' && error !== null && 'code' in error && error.code === 11000, alarms);
  return { saved, logs, medicines, media, inventory, alarms, useCase };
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

  it('persists the supplied alarm id on the created log', async () => {
    const h = harness();
    await h.useCase.execute({ ...request, alarmId: 'alarm-1' });
    expect(h.logs.create).toHaveBeenCalledWith(expect.objectContaining({ alarmId: 'alarm-1' }));
  });

  it('stores a null alarm id when the linkage is omitted', async () => {
    const h = harness();
    await h.useCase.execute(request);
    expect(h.logs.create).toHaveBeenCalledWith(expect.objectContaining({ alarmId: null }));
    expect(h.alarms.findById).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown alarm before upload or deduction', async () => {
    const h = harness();
    await expect(h.useCase.execute({ ...request, alarmId: 'missing' })).rejects.toMatchObject({
      status: 404,
      code: 'ALARM_NOT_FOUND',
    });
    expect(h.media.upload).not.toHaveBeenCalled();
    expect(h.inventory.deduct).not.toHaveBeenCalled();
  });

  it('returns 409 when the alarm belongs to another medicine', async () => {
    const h = harness();
    h.alarms.findById = vi.fn(async () => ({ alarmId: 'alarm-1', medicineId: 'med-2' }));
    await expect(h.useCase.execute({ ...request, alarmId: 'alarm-1' })).rejects.toMatchObject({
      status: 409,
      code: 'ALARM_MEDICINE_MISMATCH',
    });
    expect(h.media.upload).not.toHaveBeenCalled();
    expect(h.inventory.deduct).not.toHaveBeenCalled();
  });

  it('replays an existing occurrence before resolving a supplied alarm id', async () => {
    const h = harness();
    h.logs.findByAlarmOccurrenceId = vi.fn(async () => h.saved);
    const duplicate = await h.useCase.execute({ ...request, alarmId: 'missing' });
    expect(duplicate).toBe(h.saved);
    expect(h.alarms.findById).not.toHaveBeenCalled();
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

  it('generates a unique manual occurrence key when the caller omits alarmOccurrenceId', async () => {
    const h = harness();
    const seen: string[] = [];
    h.logs.create = vi.fn(async (input: CreateDoseLogInput) => {
      seen.push(input.alarmOccurrenceId);
      return { ...h.saved, alarmOccurrenceId: input.alarmOccurrenceId };
    });
    await h.useCase.execute({ ...request, alarmOccurrenceId: undefined });
    await h.useCase.execute({ ...request, alarmOccurrenceId: undefined });

    expect(seen[0]).toMatch(/^manual-[0-9a-f-]{36}$/);
    expect(seen[0]).not.toBe(seen[1]);
    expect(h.logs.findByAlarmOccurrenceId).toHaveBeenCalledWith(seen[0]);
    expect(h.logs.findByAlarmOccurrenceId).not.toHaveBeenCalledWith('occ-1');
  });

  it('treats a blank alarmOccurrenceId as absent and never replays a caller occurrence', async () => {
    const h = harness();
    let created: string | undefined;
    h.logs.create = vi.fn(async (input: CreateDoseLogInput) => {
      created = input.alarmOccurrenceId;
      return { ...h.saved, alarmOccurrenceId: input.alarmOccurrenceId };
    });
    await h.useCase.execute({ ...request, alarmOccurrenceId: '   ' });
    expect(created).toMatch(/^manual-/);
    expect(h.logs.findByAlarmOccurrenceId).not.toHaveBeenCalledWith('   ');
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
