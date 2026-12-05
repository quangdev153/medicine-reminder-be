import { randomUUID } from 'node:crypto';
import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import { ZodError } from 'zod';
import { DomainError } from '../../domain/domain-error.js';
import { AlarmError } from '../../usecase/alarm-error.js';
import type { MedicineAlarmController } from './medicine-alarm-controller.js';

const handler = (action: (request: Parameters<RequestHandler>[0], response: Parameters<RequestHandler>[1]) => Promise<void>): RequestHandler =>
  (request, response, next) => { void action(request, response).catch(next); };

const alarmErrorMapper: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (error instanceof AlarmError) {
    response.status(error.status).json({
      error_code: error.code,
      message: error.message,
      request_id: randomUUID(),
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error_code: 'BAD_REQUEST',
      message: 'Invalid request',
      details: error.issues.map((issue) => ({
        field: issue.path.join('.') || '(root)',
        issue: issue.message,
      })),
      request_id: randomUUID(),
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (response.headersSent) {
    next(error);
    return;
  }
  const badRequest = error instanceof DomainError;
  response.status(badRequest ? 400 : 500).json({
    error_code: badRequest ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
    message: badRequest ? 'Invalid request' : 'Internal server error',
    request_id: randomUUID(),
    timestamp: new Date().toISOString(),
  });
};

export function createMedicineAlarmRoutes(controller: MedicineAlarmController): Router {
  const router = Router();
  router.post('/', handler((request, response) => controller.create(request, response)));
  router.get('/', handler((request, response) => controller.list(request, response)));
  router.patch('/:alarmId', handler((request, response) => controller.update(request, response)));
  router.delete('/:alarmId', handler((request, response) => controller.remove(request, response)));
  router.use(alarmErrorMapper);
  return router;
}
