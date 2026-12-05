import express from 'express';
import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiKeyAuthMiddleware } from '../../../src/interface/http/api-key-auth-middleware.js';
import { DoseLogController } from '../../../src/interface/http/dose-log-controller.js';
import { dailyDoseSummaryQuerySchema } from '../../../src/interface/http/dose-log-schemas.js';
import { createDoseLogRoutes } from '../../../src/interface/http/dose-log-routes.js';
import type { DoseLogController as DoseLogControllerType } from '../../../src/interface/http/dose-log-controller.js';
import { CreateDoseLogUseCase, DoseLogCreationError } from '../../../src/usecase/create-dose-log.js';
import type { CreateDoseLogInput, DoseLogDocument, DoseLogRepository } from '../../../src/usecase/dose-log-repository.js';
import type { DoseLogDeductionResult, DoseLogInventoryDeduction } from '../../../src/usecase/dose-log-inventory-deduction.js';
import type { DoseLogMedia } from '../../../src/usecase/dose-log-media.js';
import type { MedicineDoseReader } from '../../../src/usecase/medicine-dose-reader.js';
import { createApp } from '../../../src/shared/app.js';

const apiKey = 'synthetic-test-key';
const originalKey = process.env.API_KEY;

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

afterEach(() => {
  if (originalKey === undefined) delete process.env.API_KEY;
  else process.env.API_KEY = originalKey;
  vi.restoreAllMocks();
});

function controller() {
  return {
    create: vi.fn(async (_request, response) => { response.sendStatus(200); }),
    list: vi.fn(async (_request, response) => { response.json([]); }),
    dailySummary: vi.fn(async (_request, response) => { response.json([]); }),
  } as unknown as DoseLogControllerType;
}

describe('dose-log protected HTTP endpoints', () => {
  it('rejects unauthenticated multipart requests before the Multer or controller handlers', async () => {
    process.env.API_KEY = apiKey;
    const endpoints = controller();
    const app = express();
    app.use('/api', createApiKeyAuthMiddleware(apiKey));
    app.use('/api/dose-logs', createDoseLogRoutes(endpoints));

    await serve(app, async (origin) => {
      const boundary = '----synthetic-boundary';
      const response = await fetch(`${origin}/api/dose-logs`, {
        method: 'POST',
        headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
        body: `--${boundary}--\r\n`,
      });
      const body = await response.json();
      expect(response.status).toBe(401);
      expect(body).toMatchObject({ error_code: 'AUTHENTICATION_FAILED', request_id: expect.any(String), timestamp: expect.any(String) });
      expect(Object.keys(body).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
      expect(endpoints.create).not.toHaveBeenCalled();
    });
  });

  it('keeps the app-wide guard ahead of its mounted dose-log router', async () => {
    process.env.API_KEY = apiKey;
    const app = createApp();
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/dose-logs`);
      expect(response.status).toBe(401);
      expect(Object.keys(await response.json()).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
    });
  });

  it('maps dose-log domain errors to their approved status and safe fields', async () => {
    const endpoints = controller();
    endpoints.create = vi.fn(async () => { throw new DoseLogCreationError('MEDICINE_NOT_FOUND'); }) as never;
    const app = express();
    app.use('/api/dose-logs', createDoseLogRoutes(endpoints));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/dose-logs`, { method: 'POST' });
      const body = await response.json();
      expect(response.status).toBe(404);
      expect(body).toMatchObject({ error_code: 'MEDICINE_NOT_FOUND', message: 'Medicine not found' });
      expect(Object.keys(body).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
    });
  });

  it('returns the ENG-02 envelope and sanitizes unexpected provider errors', async () => {
    const endpoints = controller();
    endpoints.list = vi.fn(async () => { throw new Error('secret-provider-detail'); }) as never;
    const app = express();
    app.use('/api/dose-logs', createDoseLogRoutes(endpoints));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/dose-logs`);
      const body = await response.json();
      expect(response.status).toBe(500);
      expect(body).toMatchObject({ error_code: 'INTERNAL_ERROR', message: 'Internal server error' });
      expect(Object.keys(body).sort()).toEqual(['error_code', 'message', 'request_id', 'timestamp']);
      expect(JSON.stringify(body)).not.toContain('secret-provider-detail');
    });
  });

  it('rejects invalid calendar dates without silently defaulting', async () => {
    expect(dailyDoseSummaryQuerySchema.safeParse({ date: '2026-02-29' }).success).toBe(false);
    expect(dailyDoseSummaryQuerySchema.safeParse({ date: '2026-12-01' }).success).toBe(true);
  });

  it('routes daily-summary before the collection history route', async () => {
    const endpoints = controller();
    const app = express();
    app.use('/api/dose-logs', createDoseLogRoutes(endpoints));
    await serve(app, async (origin) => {
      const response = await fetch(`${origin}/api/dose-logs/daily-summary?date=2026-11-30`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
      expect(endpoints.dailySummary).toHaveBeenCalled();
      expect(endpoints.list).not.toHaveBeenCalled();
    });
  });

  it('validates supported MIME type, magic bytes, and the upload size limit', async () => {
    process.env.API_KEY = apiKey;
    const app = createApp();
    await serve(app, async (origin) => {
      const headers = { 'x-api-key': apiKey };
      const invalid = new FormData();
      invalid.set('medicineId', 'med-1');
      invalid.set('alarmOccurrenceId', 'occ-1');
      invalid.set('takenAt', '2026-11-30T12:00:00Z');
      invalid.set('photo', new Blob(['not-an-image'], { type: 'image/jpeg' }), 'fake.jpg');
      const invalidResponse = await fetch(`${origin}/api/dose-logs`, { method: 'POST', headers, body: invalid });
      expect(invalidResponse.status).toBe(400);
      expect(await invalidResponse.json()).toMatchObject({ error_code: 'BAD_REQUEST' });

      const oversized = new FormData();
      oversized.set('medicineId', 'med-1');
      oversized.set('alarmOccurrenceId', 'occ-2');
      oversized.set('takenAt', '2026-11-30T12:00:00Z');
      oversized.set('photo', new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/png' }), 'large.png');
      const oversizedResponse = await fetch(`${origin}/api/dose-logs`, { method: 'POST', headers, body: oversized });
      expect(oversizedResponse.status).toBe(400);
      expect(await oversizedResponse.json()).toMatchObject({ error_code: 'BAD_REQUEST' });
    });
  });
});

describe('dose-log manual intake flow (omitted/blank alarmOccurrenceId)', () => {
  function minimalPng(): Blob {
    // 1x1 transparent PNG with a valid IHDR/IDAT/IEND structure.
    const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    return new Blob([Buffer.from(base64, 'base64')], { type: 'image/png' });
  }

  function integrationController() {
    const stored = new Map<string, DoseLogDocument>();
    const deductedFor: string[] = [];
    const logs: DoseLogRepository = {
      async findByAlarmOccurrenceId(occurrenceId) {
        return stored.get(occurrenceId) ?? null;
      },
      async create(input: CreateDoseLogInput) {
        const document: DoseLogDocument = {
          ...input,
          _id: new Types.ObjectId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        stored.set(input.alarmOccurrenceId, document);
        return document;
      },
      async listAll() { return [...stored.values()]; },
      async listByMedicineId(medicineId) {
        return [...stored.values()].filter((log) => log.medicineId === medicineId);
      },
      async summarizeByDate() { return []; },
    };
    const medicines = { findMedicineWithDose: vi.fn(async () => ({ dose: 2 })) } as unknown as MedicineDoseReader;
    const media: DoseLogMedia = {
      upload: vi.fn(async () => ({ secureUrl: 'https://images.example/manual.jpg', publicId: 'test/manual' })),
      delete: vi.fn(async () => undefined),
    };
    const inventory: DoseLogInventoryDeduction = {
      deduct: vi.fn(async (_medicineId: string, occurrenceId: string): Promise<DoseLogDeductionResult> => {
        if (stored.has(occurrenceId)) return { status: 'duplicate' };
        deductedFor.push(occurrenceId);
        return { status: 'applied', pillsDeducted: 2 };
      }),
    };
    const useCase = new CreateDoseLogUseCase(logs, medicines, media, inventory, () => false);
    const controller = new DoseLogController({
      createDoseLog: useCase,
      listDoseLogs: { execute: async () => [] },
      getDailyDoseSummary: { execute: async () => [] },
    });
    return { controller, media, inventory, deductedFor, stored };
  }

  async function postDoseLog(origin: string, occurrenceId: string | null): Promise<{ status: number; body: Record<string, unknown> }> {
    const form = new FormData();
    form.set('medicineId', 'med-1');
    if (occurrenceId !== null) form.set('alarmOccurrenceId', occurrenceId);
    form.set('takenAt', '2026-11-30T12:00:00Z');
    form.set('photo', minimalPng(), 'evidence.png');
    const response = await fetch(`${origin}/api/dose-logs`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey },
      body: form,
    });
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  }

  it('accepts an omitted occurrence, generates manual-<uuid>, and deducts inventory normally', async () => {
    process.env.API_KEY = apiKey;
    const parts = integrationController();
    const app = express();
    app.use('/api', createApiKeyAuthMiddleware(apiKey));
    app.use('/api/dose-logs', createDoseLogRoutes(parts.controller as unknown as DoseLogControllerType));

    await serve(app, async (origin) => {
      const { status, body } = await postDoseLog(origin, null);
      expect(status).toBe(200);
      expect(body).toMatchObject({ medicineId: 'med-1', pillsTaken: 2, photoUrl: 'https://images.example/manual.jpg' });
      const occurrenceId = body.alarmOccurrenceId as string;
      expect(occurrenceId).toMatch(/^manual-[0-9a-f-]{36}$/);
      expect(parts.deductedFor).toEqual([occurrenceId]);
      expect(parts.inventory.deduct).toHaveBeenCalledWith('med-1', occurrenceId);
      expect(parts.media.upload).toHaveBeenCalledTimes(1);
      expect(parts.stored.get(occurrenceId)).toBeDefined();
    });
  });

  it('accepts a blank occurrence as absent and returns 200, not 400', async () => {
    process.env.API_KEY = apiKey;
    const parts = integrationController();
    const app = express();
    app.use('/api', createApiKeyAuthMiddleware(apiKey));
    app.use('/api/dose-logs', createDoseLogRoutes(parts.controller as unknown as DoseLogControllerType));

    await serve(app, async (origin) => {
      const { status, body } = await postDoseLog(origin, '   ');
      expect(status).toBe(200);
      expect(body.alarmOccurrenceId).toMatch(/^manual-/);
    });
  });

  it('never shares an idempotency key across consecutive manual intakes', async () => {
    process.env.API_KEY = apiKey;
    const parts = integrationController();
    const app = express();
    app.use('/api', createApiKeyAuthMiddleware(apiKey));
    app.use('/api/dose-logs', createDoseLogRoutes(parts.controller as unknown as DoseLogControllerType));

    await serve(app, async (origin) => {
      const first = await postDoseLog(origin, null);
      const second = await postDoseLog(origin, null);
      const third = await postDoseLog(origin, '   ');

      const keys = [first.body.alarmOccurrenceId, second.body.alarmOccurrenceId, third.body.alarmOccurrenceId] as string[];
      expect(keys).toHaveLength(3);
      expect(new Set(keys).size).toBe(3);
      for (const key of keys) expect(key).toMatch(/^manual-[0-9a-f-]{36}$/);

      expect(parts.inventory.deduct).toHaveBeenCalledTimes(3);
      expect(parts.deductedFor).toEqual(keys);
      expect(parts.media.upload).toHaveBeenCalledTimes(3);
      expect(parts.stored.size).toBe(3);
    });
  });
});
