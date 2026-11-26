import { timingSafeEqual, randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

const UNAUTHORIZED_ERROR_CODE = 'AUTHENTICATION_FAILED';
const UNAUTHORIZED_MESSAGE = 'Invalid or missing API key';

function unauthorized(response: Parameters<RequestHandler>[1]): void {
  response.status(401).json({
    error_code: UNAUTHORIZED_ERROR_CODE,
    message: UNAUTHORIZED_MESSAGE,
    request_id: randomUUID(),
    timestamp: new Date().toISOString(),
  });
}

export function createApiKeyAuthMiddleware(configuredApiKey: string): RequestHandler {
  const configuredKey = Buffer.from(configuredApiKey, 'utf8');

  return (request, response, next) => {
    const suppliedApiKey = request.get('x-api-key');
    if (!suppliedApiKey) {
      unauthorized(response);
      return;
    }

    const suppliedKey = Buffer.from(suppliedApiKey, 'utf8');
    if (suppliedKey.length !== configuredKey.length || !timingSafeEqual(suppliedKey, configuredKey)) {
      unauthorized(response);
      return;
    }

    next();
  };
}
