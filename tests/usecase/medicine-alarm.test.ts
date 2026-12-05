import { describe, expect, it, vi } from 'vitest';
import { Medicine } from '../../src/domain/medicine.js';
import { AlarmError } from '../../src/usecase/alarm-error.js';
import { CreateMedicineAlarmUseCase } from '../../src/usecase/create-medicine-alarm.js';
import { DeleteMedicineAlarmUseCase } from '../../src/usecase/delete-medicine-alarm.js';
import { ListMedicineAlarmsUseCase } from '../../src/usecase/list-medicine-alarms.js';
import type {
  CreateMedicineAlarmInput,
  MedicineAlarmDocument,
  MedicineAlarmRepository,
} from '../../src/usecase/medicine-alarm-repository.js';
import type { MedicineRepository } from '../../src/usecase/medicine-repository.js';
import { UpdateMedicineAlarmUseCase } from '../../src/usecase/update-medicine-alarm.js';

function record(overrides: Partial<MedicineAlarmDocument> = {}): MedicineAlarmDocument {
  const now = new Date('2026-12-01T00:00:00.000Z');
  return {
    alarmId: 'alarm-1',
    medicineId: 'med-1',
    time: '08:00',
    daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
    enabled: true,
    repeatIntervalMinutes: 5,
    maxRepeats: 6,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function alarmRepository(seed: MedicineAlarmDocument[] = []) {
  const stored = [...seed];
  const repository = {
    create: vi.fn(async (input: CreateMedicineAlarmInput) => {
      const created = record({
        alarmId: input.id,
        medicineId: input.medicineId,
        time: input.time,
        daysOfWeek: [...input.daysOfWeek],
        enabled: input.enabled,
        repeatIntervalMinutes: input.repeatIntervalMinutes,
        maxRepeats: input.maxRepeats,
      });
      stored.push(created);
      return created;
    }),
    findById: vi.fn(async (alarmId: string) => stored.find((alarm) => alarm.alarmId === alarmId) ?? null),
    findByMedicineId: vi.fn(async (medicineId: string) => stored.filter((alarm) => alarm.medicineId === medicineId)),
    listAll: vi.fn(async () => [...stored]),
    save: vi.fn(async (alarm: { id: string; time: string; daysOfWeek: readonly number[]; enabled: boolean; repeatIntervalMinutes: number; maxRepeats: number }) => {
      const updated = record({
        alarmId: alarm.id,
        time: alarm.time,
        daysOfWeek: [...alarm.daysOfWeek],
        enabled: alarm.enabled,
        repeatIntervalMinutes: alarm.repeatIntervalMinutes,
        maxRepeats: alarm.maxRepeats,
      });
      const index = stored.findIndex((candidate) => candidate.alarmId === alarm.id);
      stored[index] = updated;
      return updated;
    }),
    delete: vi.fn(async (alarmId: string) => {
      const index = stored.findIndex((alarm) => alarm.alarmId === alarmId);
      if (index === -1) return false;
      stored.splice(index, 1);
      return true;
    }),
  } satisfies MedicineAlarmRepository;
  return { stored, repository };
}

function medicineRepository(found = true): MedicineRepository {
  const medicine = Medicine.create({ id: 'med-1', name: 'Medication', quantity: 10, unit: 'viên', dose: 2 });
  return {
    findById: vi.fn(async (id: string) => (found && id === medicine.id ? medicine : null)),
    findActive: vi.fn(async () => [medicine]),
    findTrash: vi.fn(async () => []),
    save: vi.fn(async () => undefined),
  };
}

describe('CreateMedicineAlarmUseCase', () => {
  it('persists an alarm with defaults for an existing medicine', async () => {
    const { repository } = alarmRepository();
    const created = await new CreateMedicineAlarmUseCase(repository, medicineRepository()).execute({
      medicineId: 'med-1',
      time: '08:00',
    });
    expect(created).toMatchObject({
      medicineId: 'med-1',
      time: '08:00',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      repeatIntervalMinutes: 5,
      maxRepeats: 6,
    });
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it('rejects an unknown medicine without persisting', async () => {
    const { repository } = alarmRepository();
    await expect(new CreateMedicineAlarmUseCase(repository, medicineRepository(false)).execute({
      medicineId: 'med-1',
      time: '08:00',
    })).rejects.toMatchObject({ status: 404, code: 'MEDICINE_NOT_FOUND' });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects an invalid schedule before persistence', async () => {
    const { repository } = alarmRepository();
    await expect(new CreateMedicineAlarmUseCase(repository, medicineRepository()).execute({
      medicineId: 'med-1',
      time: '25:00',
    })).rejects.toThrow();
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe('ListMedicineAlarmsUseCase', () => {
  it('lists all alarms without a filter and filters by trimmed medicine id', async () => {
    const { repository } = alarmRepository([record(), record({ alarmId: 'alarm-2', medicineId: 'med-2' })]);
    const useCase = new ListMedicineAlarmsUseCase(repository);
    expect(await useCase.execute()).toHaveLength(2);
    expect(await useCase.execute(' med-2 ')).toEqual([expect.objectContaining({ alarmId: 'alarm-2' })]);
  });
});

describe('UpdateMedicineAlarmUseCase', () => {
  it('updates only mutable fields and keeps medicineId', async () => {
    const { repository } = alarmRepository([record()]);
    const updated = await new UpdateMedicineAlarmUseCase(repository).execute({
      alarmId: 'alarm-1',
      enabled: false,
      repeatIntervalMinutes: 10,
    });
    expect(updated).toMatchObject({
      alarmId: 'alarm-1',
      medicineId: 'med-1',
      time: '08:00',
      enabled: false,
      repeatIntervalMinutes: 10,
      maxRepeats: 6,
    });
  });

  it('rejects an unknown alarm', async () => {
    const { repository } = alarmRepository();
    await expect(new UpdateMedicineAlarmUseCase(repository).execute({ alarmId: 'missing', enabled: false }))
      .rejects.toMatchObject({ status: 404, code: 'ALARM_NOT_FOUND' });
  });

  it('rejects an invalid resulting schedule', async () => {
    const { repository } = alarmRepository([record()]);
    await expect(new UpdateMedicineAlarmUseCase(repository).execute({ alarmId: 'alarm-1', maxRepeats: 0 }))
      .rejects.toThrow();
  });
});

describe('DeleteMedicineAlarmUseCase', () => {
  it('deletes an existing alarm', async () => {
    const { stored, repository } = alarmRepository([record()]);
    await new DeleteMedicineAlarmUseCase(repository).execute(' alarm-1 ');
    expect(stored).toHaveLength(0);
  });

  it('rejects an unknown alarm', async () => {
    const { repository } = alarmRepository();
    await expect(new DeleteMedicineAlarmUseCase(repository).execute('missing'))
      .rejects.toBeInstanceOf(AlarmError);
  });
});
