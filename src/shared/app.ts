import express, { type Express, type Router } from 'express';
import { errorMapper } from '../interface/http/error-mapper.js';
import { createApiKeyAuthMiddleware } from '../interface/http/api-key-auth-middleware.js';
import { createMedicineInventoryComposition } from './medicine-inventory-composition.js';

export function createApp(apiRoutes?: Router): Express {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error('API_KEY environment variable must be configured');
  }

  const app = express();
  const routes = apiRoutes ?? createMedicineInventoryComposition().routes;

  app.use(express.json());
  app.use('/api', createApiKeyAuthMiddleware(apiKey));
  app.use('/api', routes);
  app.use(errorMapper);

  return app;
}
