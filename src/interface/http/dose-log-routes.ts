import { randomUUID } from 'node:crypto';
import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { DomainError } from '../../domain/domain-error.js';
import { DoseLogCreationError } from '../../usecase/create-dose-log.js';
import type { DoseLogController } from './dose-log-controller.js';
import { doseLogUpload } from './dose-log-upload.js';

const handler = (action: (request: Parameters<RequestHandler>[0], response: Parameters<RequestHandler>[1]) => Promise<void>): RequestHandler =>
  (request, response, next) => { void action(request, response).catch(next); };

const doseLogErrorMapper: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (error instanceof DoseLogCreationError) {
    response.status(error.status).json({
      error_code: error.code,
      message: error.message,
      request_id: randomUUID(),
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (response.headersSent) {
    next(error);
    return;
  }
  const badRequest = error instanceof ZodError || error instanceof MulterError || error instanceof DomainError;
  response.status(badRequest ? 400 : 500).json({
    error_code: badRequest ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
    message: badRequest ? 'Invalid request' : 'Internal server error',
    request_id: randomUUID(),
    timestamp: new Date().toISOString(),
  });
};

export function createDoseLogRoutes(controller: DoseLogController): Router {
  const router = Router();
  router.post('/', doseLogUpload.single('photo'), handler((request, response) => controller.create(request, response)));
  router.get('/daily-summary', handler((request, response) => controller.dailySummary(request, response)));
  router.get('/', handler((request, response) => controller.list(request, response)));
  router.use(doseLogErrorMapper);
  return router;
}
