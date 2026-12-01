import { randomUUID } from 'node:crypto';
import { DomainError } from '../../domain/domain-error.js';
import { ZodError } from 'zod';
import { MulterError } from 'multer';
import type { ErrorRequestHandler } from 'express';

export const errorMapper: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const badRequest = error instanceof ZodError || error instanceof DomainError || error instanceof MulterError;
  response.status(badRequest ? 400 : 500).json({
    error_code: badRequest ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
    message: badRequest ? 'Invalid request' : 'Internal server error',
    request_id: randomUUID(),
    timestamp: new Date().toISOString(),
  });
};
