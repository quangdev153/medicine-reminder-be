import express, { type Express } from 'express';
import { errorMapper } from '../interface/http/error-mapper.js';
import { createMedicineInventoryComposition } from './medicine-inventory-composition.js';

export function createApp(): Express {
  const app = express();
  const composition = createMedicineInventoryComposition();

  app.use(express.json());
  app.use('/api', composition.routes);
  app.use(errorMapper);

  return app;
}
