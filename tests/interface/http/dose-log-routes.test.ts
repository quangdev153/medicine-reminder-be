import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiKeyAuthMiddleware } from '../../../src/interface/http/api-key-auth-middleware.js';
import { dailyDoseSummaryQuerySchema } from '../../../src/interface/http/dose-log-schemas.js';
import { createDoseLogRoutes } from '../../../src/interface/http/dose-log-routes.js';
import type { DoseLogController as DoseLogControllerType } from '../../../src/interface/http/dose-log-controller.js';
import { DoseLogCreationError } from '../../../src/usecase/create-dose-log.js';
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
