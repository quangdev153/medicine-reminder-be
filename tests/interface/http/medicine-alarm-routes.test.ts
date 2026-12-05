import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMedicineAlarmRoutes } from '../../../src/interface/http/medicine-alarm-routes.js';
import { MedicineAlarmController } from '../../../src/interface/http/medicine-alarm-controller.js';
import { AlarmError } from '../../../src/usecase/alarm-error.js';
import type { MedicineAlarmDocument } from '../../../src/usecase/medicine-alarm-repository.js';
import { createApp } from '../../../src/shared/app.js';

const apiKey = 'synthetic-test-key';
const originalKey = process.env.API_KEY;

function alarmRecord(overrides: Partial<MedicineAlarmDocument> = {}): MedicineAlarmDocument {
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

type Dependencies = ConstructorParameters<typeof MedicineAlarmController>[0];

function realController(overrides: Partial<Dependencies> = {}): MedicineAlarmController {
  return new MedicineAlarmController({
    createAlarm: { execute: vi.fn(async (input: { time: string; medicineId: string }) => alarmRecord({ time: input.time, medicineId: input.medicineId })) },
    listAlarms: { execute: vi.fn(async () => [alarmRecord()]) },
    updateAlarm: { execute: vi.fn(async (input: { alarmId: string }) => alarmRecord({ alarmId: input.alarmId })) },
    deleteAlarm: { execute: vi.fn(async () => undefined) },
    ...overrides,
  });
}

async function serve(app: express.Express, callback: (origin: string) => Promise<void>): Promise<void> {
  const server = app.listen(0);
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No test server address');
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

function jsonApp(controller: MedicineAlarmController): express.Express {
  const app = express();
  app.use(express.json());
  app.use('/api/alarms', createMedicineAlarmRoutes(controller));
  return app;
}

afterEach(() => {
  if (originalKey === undefined) delete process.env.API_KEY;
  else process.env.API_KEY = originalKey;
  vi.restoreAllMocks();
});

describe('medicine-alarm HTTP endpoints', () => {
  it('rejects unauthenticated alarm requests at the app-wide guard', async () => {
    process.env.API_KEY = apiKey;
    const app = createApp();
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms`);
      const body = await response.json();
      expect(response.status).toBe(401);
      expect(Object.keys(body).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
    });
  });

  it('creates an alarm with 201 and the presented shape', async () => {
    const app = jsonApp(realController());
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ medicineId: 'med-1', time: '08:00' }),
      });
      const body = await response.json();
      expect(response.status).toBe(201);
      expect(body).toMatchObject({ id: 'alarm-1', medicineId: 'med-1', time: '08:00', enabled: true });
      expect(Object.keys(body).sort()).toEqual([
        'createdAt', 'daysOfWeek', 'enabled', 'id', 'maxRepeats', 'medicineId',
        'repeatIntervalMinutes', 'time', 'updatedAt',
      ]);
    });
  });

  it('lists alarms with a medicineId query', async () => {
    const listAlarms = { execute: vi.fn(async () => [alarmRecord()]) };
    const app = jsonApp(realController({ listAlarms }));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms?medicineId=med-1`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([expect.objectContaining({ id: 'alarm-1' })]);
      expect(listAlarms.execute).toHaveBeenCalledWith('med-1');
    });
  });

  it('updates an alarm by id', async () => {
    const updateAlarm = { execute: vi.fn(async (input: { alarmId: string; enabled?: boolean }) => alarmRecord({ alarmId: input.alarmId, enabled: input.enabled ?? true })) };
    const app = jsonApp(realController({ updateAlarm }));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms/alarm-1`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ id: 'alarm-1', enabled: false });
      expect(updateAlarm.execute).toHaveBeenCalledWith({ alarmId: 'alarm-1', enabled: false });
    });
  });

  it('deletes an alarm with 204', async () => {
    const app = jsonApp(realController());
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms/alarm-1`, { method: 'DELETE' });
      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
    });
  });

  it('maps AlarmError codes to approved status and ENG-02 fields', async () => {
    const app = jsonApp(realController({
      updateAlarm: { execute: vi.fn(async () => { throw new AlarmError('ALARM_MEDICINE_MISMATCH'); }) },
    }));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms/alarm-1`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      const body = await response.json();
      expect(response.status).toBe(409);
      expect(body).toMatchObject({ error_code: 'ALARM_MEDICINE_MISMATCH', message: 'Alarm belongs to a different medicine' });
      expect(Object.keys(body).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
    });
  });

  it('returns 400 for invalid input without calling the usecase', async () => {
    const createAlarm = { execute: vi.fn(async () => alarmRecord()) };
    const app = jsonApp(realController({ createAlarm }));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ medicineId: 'med-1', time: '99:99' }),
      });
      const body = await response.json();
      expect(response.status).toBe(400);
      expect(body).toMatchObject({ error_code: 'BAD_REQUEST' });
      expect(body.details).toEqual([{ field: 'time', issue: 'time must be HH:mm' }]);
      expect(createAlarm.execute).not.toHaveBeenCalled();
    });
  });

  it('reports every failing field with its own reason', async () => {
    const app = jsonApp(realController());
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ medicineId: 'med-1', time: '08:00', maxRepeats: 99, daysOfWeek: [1, 1] }),
      });
      const body = await response.json();
      expect(response.status).toBe(400);
      expect(body.details.map((detail: { field: string }) => detail.field).sort()).toEqual(['daysOfWeek', 'maxRepeats']);
    });
  });

  it('rejects a medicineId change on update', async () => {
    const updateAlarm = { execute: vi.fn(async () => alarmRecord()) };
    const app = jsonApp(realController({ updateAlarm }));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms/alarm-1`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ medicineId: 'med-2' }),
      });
      expect(response.status).toBe(400);
      expect(updateAlarm.execute).not.toHaveBeenCalled();
    });
  });
});
