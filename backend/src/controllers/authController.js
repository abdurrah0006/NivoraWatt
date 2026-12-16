import { sendSuccess } from '../utils/apiResponse.js';
import { changePassword, checkAdminAccess, checkLogin } from '../services/authService.js';

export async function enableAdmin(req, res) {
  const session = await checkAdminAccess(req.validated.body.accessCode);
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, session);
}

export async function login(req, res) {
  const { username, password } = req.validated.body;
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, await checkLogin(username, password));
}

export async function getCurrentSession(req, res) {
  return sendSuccess(res, { role: req.session.role });
}

export async function updatePassword(req, res) {
  const { role, credentialVersion = null } = req.session;
  const { currentPassword, newPassword } = req.validated.body;
  return sendSuccess(res, await changePassword(role, credentialVersion, currentPassword, newPassword));
}
