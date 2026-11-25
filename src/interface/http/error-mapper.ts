import { DomainError } from '../../domain/domain-error.js';
import { ZodError } from 'zod';
import type { ErrorRequestHandler } from 'express';

export const errorMapper: ErrorRequestHandler = (error, _request, response, next) => {
  void next;
  if (error instanceof ZodError || error instanceof DomainError) {
    response.status(400).json({
      error_code: 'BAD_REQUEST',
      message: error instanceof ZodError ? 'Invalid request' : error.message,
    });
    return;
  }

  response.status(500).json({
    error_code: 'INTERNAL_ERROR',
    message: 'Internal server error',
  });
};
