import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { loginRateLimiter } from '../middleware/loginRateLimiter.js';
import { adminAccessBodySchema, changePasswordBodySchema, loginBodySchema } from '../validators/authValidators.js';
import { enableAdmin, getCurrentSession, login, updatePassword } from '../controllers/authController.js';

const router = Router();

router.post('/login', loginRateLimiter, validate({ body: loginBodySchema }), asyncHandler(login));
router.post('/admin', loginRateLimiter, validate({ body: adminAccessBodySchema }), asyncHandler(enableAdmin));
router.get('/me', requireAuth, asyncHandler(getCurrentSession));
router.put('/password', requireAuth, loginRateLimiter, validate({ body: changePasswordBodySchema }), asyncHandler(updatePassword));

export default router;
