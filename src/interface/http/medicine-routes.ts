import { Router, type RequestHandler } from 'express';
import { optionalImage, requireImage } from './image-upload.js';
import type { MedicineController } from './medicine-controller.js';

export function createMedicineRoutes(controller: MedicineController): Router {
  const router = Router();
  const handler = (action: (request: Parameters<RequestHandler>[0], response: Parameters<RequestHandler>[1]) => Promise<void>): RequestHandler =>
    (request, response, next) => { void action(request, response).catch(next); };

  router.post('/medicines', optionalImage, handler((request, response) => controller.create(request, response)));
  router.post('/medicines/extract-name', requireImage, handler((request, response) => controller.extractName(request, response)));
  router.get('/medicines', handler((request, response) => controller.listActive(request, response)));
  router.get('/medicines/trash', handler((request, response) => controller.listTrash(request, response)));
  router.post('/medicines/:medicineId/stock', handler((request, response) => controller.addStock(request, response)));
  router.patch('/medicines/:medicineId', handler((request, response) => controller.update(request, response)));
  router.post('/medicines/:medicineId/taken', handler((request, response) => controller.confirmTaken(request, response)));
  router.post('/medicines/:medicineId/trash', handler((request, response) => controller.moveToTrash(request, response)));
  router.post('/medicines/:medicineId/restore', handler((request, response) => controller.restore(request, response)));

  return router;
}
