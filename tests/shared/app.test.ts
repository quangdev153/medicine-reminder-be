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
});
