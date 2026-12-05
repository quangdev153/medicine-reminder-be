import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/shared/app.js';

const configuredKey = 'synthetic-test-api-key';
const originalApiKey = process.env.API_KEY;

function listen(app: express.Express): ReturnType<typeof app.listen> {
  return app.listen(0);
}

async function withServer<T>(app: express.Express, callback: (origin: string) => Promise<T>): Promise<T> {
  const server = listen(app);
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind to a port');
    return await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.API_KEY;
  else process.env.API_KEY = originalApiKey;
  vi.restoreAllMocks();
});

describe('createApp API-key composition', () => {
  it.each([undefined, ''])('fails fast when API_KEY is %s', (apiKey) => {
    if (apiKey === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = apiKey;

    expect(createApp).toThrow('API_KEY environment variable must be configured');
  });

  it('initializes when API_KEY is non-empty', () => {
    process.env.API_KEY = configuredKey;

    expect(createApp()).toBeDefined();
  });

  it('gates unknown /api paths before router responses', async () => {
    process.env.API_KEY = configuredKey;
    const app = createApp();

    await withServer(app, async (origin) => {
      const response = await fetch(`${origin}/api/unknown`);
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ error_code: 'AUTHENTICATION_FAILED' });
    });
  });

  it('does not apply the API key requirement outside /api', async () => {
    process.env.API_KEY = configuredKey;
    const app = createApp();

    await withServer(app, async (origin) => {
      const response = await fetch(`${origin}/outside`);
      expect(response.status).toBe(404);
    });
  });

  it('allows an authenticated request through the /api guard without opening MongoDB', async () => {
    process.env.API_KEY = configuredKey;
    const apiRoutes = express.Router();
    apiRoutes.get('/probe', (_request, response) => response.sendStatus(204));
    const app = createApp(apiRoutes);

    await withServer(app, async (origin) => {
      const response = await fetch(`${origin}/api/probe`, {
        headers: { 'x-api-key': configuredKey },
      });
      expect(response.status).toBe(204);
    });
  });
  it('parses JSON bodies before alarm routing so validation names the real field', async () => {
    process.env.API_KEY = configuredKey;
    const app = createApp();

    await withServer(app, async (origin) => {
      const response = await fetch(`${origin}/api/alarms`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': configuredKey },
        body: JSON.stringify({ medicineId: 'med-1', time: '20:59', daysOfWeek: [1, 2, 3, 4, 5, 6, 7], maxRepeats: 99 }),
      });
      const body = await response.json();
      expect(response.status).toBe(400);
      expect(body.details).toEqual([{ field: 'maxRepeats', issue: expect.stringContaining('50') }]);
    });
  });
});

describe('createApp request logging', () => {
  const pattern = /^\[\d{4}-\d{2}-\d{2}T[^\]]+Z\] GET \/api\/\S+ (\d{3}) (\d+\.\d{2})ms/;

  it('logs method, originalUrl, status code and duration on success', async () => {
    process.env.API_KEY = configuredKey;
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const apiRoutes = express.Router();
    apiRoutes.get('/probe', (_request, response) => response.sendStatus(200));
    const app = createApp(apiRoutes);

    await withServer(app, async (origin) => {
      await fetch(`${origin}/api/probe?q=1`, { headers: { 'x-api-key': configuredKey } });
    });

    expect(log).toHaveBeenCalledWith(expect.stringMatching(pattern));
    expect(log.mock.calls.at(-1)?.[0]).toContain(' 200 ');
  });

  it('logs status and error code on the error channel for 4xx responses', async () => {
    process.env.API_KEY = configuredKey;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = createApp();

    await withServer(app, async (origin) => {
      await fetch(`${origin}/api/unknown`);
    });

    const line = String(error.mock.calls.at(-1)?.[0]);
    expect(line).toMatch(pattern);
    expect(line).toContain(' 401 ');
    expect(line).toContain('error_code=');
  });

  it('logs the thrown exception message without leaking base64 payloads', async () => {
    process.env.API_KEY = configuredKey;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const apiRoutes = express.Router();
    apiRoutes.get('/explode', () => {
      throw new Error(`bad payload data:image/png;base64,${'A'.repeat(2000)}`);
    });
    const app = createApp(apiRoutes);

    await withServer(app, async (origin) => {
      const response = await fetch(`${origin}/api/explode`, { headers: { 'x-api-key': configuredKey } });
      expect(response.status).toBe(500);
    });

    const line = String(error.mock.calls.at(-1)?.[0]);
    expect(line).toContain(' 500 ');
    expect(line).toContain('message="bad payload data:[redacted]');
    expect(line).not.toContain('AAAAAAAA');
  });
});
