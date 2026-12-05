import type { ErrorRequestHandler, RequestHandler } from 'express';

const ERROR_LOCAL = 'requestError';
const MAX_MESSAGE_LENGTH = 500;

function sanitizeMessage(message: string): string {
  return message.replace(/data:[^"'\s]+/g, 'data:[redacted]');
}

function describeError(status: number, error: unknown): string {
  if (error instanceof Error) {
    const code = 'code' in error && error.code !== undefined ? String(error.code) : 'ERROR';
    const message = sanitizeMessage(error.message.slice(0, MAX_MESSAGE_LENGTH));
    return `error_code=${code} message="${message}"`;
  }
  if (error !== undefined && error !== null) {
    const message = sanitizeMessage(String(error).slice(0, MAX_MESSAGE_LENGTH));
    return `error_code=ERROR message="${message}"`;
  }
  return status >= 400 ? `error_code=HTTP_${status}` : '';
}

export const requestLoggingMiddleware: RequestHandler = (request, response, next) => {
  const startedAt = process.hrtime.bigint();

  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const status = response.statusCode;
    const detail = describeError(status, response.locals[ERROR_LOCAL]);
    const line = `[${new Date().toISOString()}] ${request.method} ${request.originalUrl} ${status} ${durationMs.toFixed(2)}ms`;
    (status >= 400 ? console.error : console.log)(detail ? `${line} ${detail}` : line);
  });

  next();
};

export const requestErrorCaptureMiddleware: ErrorRequestHandler = (error, _request, response, next) => {
  response.locals[ERROR_LOCAL] = error;
  next(error);
};
