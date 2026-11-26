import { describe, expect, it } from 'vitest';
import express, { type Request, type Response } from 'express';
import { createApiKeyAuthMiddleware } from '../../../src/interface/http/api-key-auth-middleware.js';

function invokeMiddleware(configuredKey: string, suppliedKey?: string): {
  statusCode: number;
  body: Record<string, string> | undefined;
  nextCalled: boolean;
} {
  let statusCode = 200;
  let body: Record<string, string> | undefined;
  let nextCalled = false;
  const request = {
    get: (name: string) => name === 'x-api-key' ? suppliedKey : undefined,
  } as unknown as Request;
  const response = {
    status: (code: number) => {
      statusCode = code;
      return response;
    },
    json: (value: Record<string, string>) => {
      body = value;
      return response;
    },
  } as unknown as Response;

  createApiKeyAuthMiddleware(configuredKey)(request, response, () => {
    nextCalled = true;
  });

  return { statusCode, body, nextCalled };
}

describe('createApiKeyAuthMiddleware', () => {
  it('allows an exact key match', () => {
    const result = invokeMiddleware('synthetic-key', 'synthetic-key');

    expect(result.nextCalled).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.body).toBeUndefined();
  });

  it.each([
    ['missing key', undefined],
    ['empty key', ''],
    ['wrong key', 'different-key'],
    ['different-length key', 'short'],
    ['whitespace-prefixed key', ' synthetic-key'],
    ['whitespace-suffixed key', 'synthetic-key '],
  ])('rejects a %s with the exact 401 contract', (_label, suppliedKey) => {
    const result = invokeMiddleware('synthetic-key', suppliedKey);

    expect(result.nextCalled).toBe(false);
    expect(result.statusCode).toBe(401);
    expect(result.body).toBeDefined();
    expect(Object.keys(result.body ?? {}).sort()).toEqual([
      'error_code',
      'message',
      'request_id',
      'timestamp',
    ]);
    expect(result.body?.error_code).toBe('AUTHENTICATION_FAILED');
    expect(result.body?.message).toBe('Invalid or missing API key');
    expect(result.body?.request_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.body?.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/);
    expect(JSON.stringify(result.body)).not.toContain('synthetic-key');
  });

  it('rejects a key with a different UTF-8 byte length without throwing', () => {
    expect(() => invokeMiddleware('clé', 'key')).not.toThrow();
    expect(invokeMiddleware('clé', 'key').statusCode).toBe(401);
  });

  it('does not call the protected handler when authentication fails', async () => {
    const app = express();
    let handlerCalled = false;
    app.use('/api', createApiKeyAuthMiddleware('synthetic-key'));
    app.get('/api/protected', (_request, response) => {
      handlerCalled = true;
      response.sendStatus(204);
    });

    const server = app.listen(0);
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Test server did not bind to a port');
      const response = await fetch(`http://127.0.0.1:${address.port}/api/protected`);
      expect(response.status).toBe(401);
      expect(handlerCalled).toBe(false);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
});
