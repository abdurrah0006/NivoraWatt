import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import buildingRoutes from './buildingRoutes.js';
import roomRoutes from './roomRoutes.js';
import scheduleRoutes from './scheduleRoutes.js';
import energyRoutes from './energyRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import wasteRoutes from './wasteRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import { SETTINGS_DEFAULTS } from '../config/constants.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAdmin } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { store } from '../repositories/dataStore.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { settingsBody } from '../validators/schemas.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/buildings', buildingRoutes);
router.use('/rooms', roomRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/energy', energyRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/waste', wasteRoutes);
router.use('/recommendations', recommendationRoutes);

router.get('/settings', asyncHandler(async (req, res) => {
  return sendSuccess(res, { settings: await store.getSettings(), defaults: SETTINGS_DEFAULTS });
}));
router.put('/settings', requireAdmin, validate({ body: settingsBody }), asyncHandler(async (req, res) => {
  const settings = req.validated.body;
  await store.saveSettings(settings);
  return sendSuccess(res, { settings, defaults: SETTINGS_DEFAULTS });
}));
router.delete('/settings', requireAdmin, asyncHandler(async (req, res) => {
  await store.saveSettings(null);
  return sendSuccess(res, { settings: SETTINGS_DEFAULTS, defaults: SETTINGS_DEFAULTS });
}));

export default router;
