import { ApiError } from '../utils/ApiError.js';
import { ADMIN_ROLE, verifySessionToken } from '../services/authService.js';

const BEARER_PREFIX = 'Bearer ';

function readBearerToken(req) {
  const header = req.get('authorization') || '';
  if (!header.startsWith(BEARER_PREFIX)) return '';
  return header.slice(BEARER_PREFIX.length).trim();
}

export async function requireAuth(req, res, next) {
  const token = readBearerToken(req);
  if (!token) {
    return next(ApiError.unauthorized('Sign in to continue.'));
  }
  try {
    req.session = await verifySessionToken(token);
    res.set('Cache-Control', 'private, no-store');
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req, res, next) {
  const checkRole = (error) => {
    if (error) return next(error);
    if (req.session.role !== ADMIN_ROLE) {
      return next(new ApiError(403, 'Admin access is required to make this change.', { code: 'FORBIDDEN' }));
    }
    return next();
  };

  return req.session ? checkRole() : requireAuth(req, res, checkRole);
}
