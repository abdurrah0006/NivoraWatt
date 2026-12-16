import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import {
  buildingBodySchema,
  deleteBuildingQuerySchema,
  idParamsSchema,
} from '../validators/crudSchemas.js';
import {
  createBuilding,
  deleteBuilding,
  getBuilding,
  listBuildings,
  updateBuilding,
} from '../controllers/buildingController.js';

const router = Router();

router.get('/', asyncHandler(listBuildings));
router.post('/', requireAdmin, validate({ body: buildingBodySchema }), asyncHandler(createBuilding));
router.get('/:id', validate({ params: idParamsSchema }), asyncHandler(getBuilding));
router.put('/:id', requireAdmin, validate({ params: idParamsSchema, body: buildingBodySchema }), asyncHandler(updateBuilding));
router.delete(
  '/:id',
  requireAdmin,
  validate({ params: idParamsSchema, query: deleteBuildingQuerySchema }),
  asyncHandler(deleteBuilding),
);

export default router;
