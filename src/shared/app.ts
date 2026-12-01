import express, { type Express, type Router } from 'express';
import { errorMapper } from '../interface/http/error-mapper.js';
import { createApiKeyAuthMiddleware } from '../interface/http/api-key-auth-middleware.js';
import { createDoseLogComposition } from './dose-log-composition.js';
import { createMedicineInventoryComposition } from './medicine-inventory-composition.js';

export function createApp(apiRoutes?: Router): Express {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error('API_KEY environment variable must be configured');
  }

  const app = express();
  let routes = apiRoutes;
  let doseLogRoutes: Router | undefined;
  if (!routes) {
    const inventory = createMedicineInventoryComposition();
    routes = inventory.routes;
    doseLogRoutes = createDoseLogComposition(inventory).routes;
  }

  app.use('/api', createApiKeyAuthMiddleware(apiKey));
  if (doseLogRoutes) app.use('/api/dose-logs', doseLogRoutes);
  app.use(express.json());
  app.use('/api', routes);
  app.use(errorMapper);

  return app;
}
