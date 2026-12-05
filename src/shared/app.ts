import { createMedicineAlarmComposition } from './medicine-alarm-composition.js';
import { createDoseLogComposition } from './dose-log-composition.js';
import { createMedicineInventoryComposition } from './medicine-inventory-composition.js';
import { requestErrorCaptureMiddleware, requestLoggingMiddleware } from './request-logging.js';
import { errorMapper } from '../interface/http/error-mapper.js';
import { createApiKeyAuthMiddleware } from '../interface/http/api-key-auth-middleware.js';
import express, { type Express, type Router } from 'express';

export function createApp(apiRoutes?: Router): Express {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error('API_KEY environment variable must be configured');
  }

  const app = express();
  let routes = apiRoutes;
  let doseLogRoutes: Router | undefined;
  let alarmRoutes: Router | undefined;
  if (!routes) {
    const inventory = createMedicineInventoryComposition();
    routes = inventory.routes;
    doseLogRoutes = createDoseLogComposition(inventory).routes;
    alarmRoutes = createMedicineAlarmComposition(inventory.medicines).routes;
  }

  app.use(requestLoggingMiddleware);
  app.use('/api', createApiKeyAuthMiddleware(apiKey));
  app.use(express.json());
  if (doseLogRoutes) app.use('/api/dose-logs', doseLogRoutes);
  if (alarmRoutes) app.use('/api/alarms', alarmRoutes);
  app.use('/api', routes);
  app.use(requestErrorCaptureMiddleware);
  app.use(errorMapper);

  return app;
}
