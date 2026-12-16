import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { env, isAuthConfigured, isViewerConfigured } from '../config/env.js';
import { store } from '../repositories/dataStore.js';
import { ApiError } from '../utils/ApiError.js';

export const ADMIN_ROLE = 'admin';
export const VIEWER_ROLE = 'viewer';
export const JWT_ALGORITHM = 'HS256';
export const INVALID_LOGIN_MESSAGE = 'Invalid username or password';
const BCRYPT_COST = 12;

// Helpers
function sha256(text) {
  return createHash('sha256').update(text).digest();
}

function isSameText(a, b) {
  return timingSafeEqual(sha256(a), sha256(b));
}

function assertAuthConfigured() {
  if (!isAuthConfigured()) {
    throw ApiError.unavailable('Sign-in is not configured on this server.');
  }
}

async function isPasswordCorrect(password, hash) {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

async function loadCredential(role) {
  const isAdmin = role === ADMIN_ROLE;
  const username = isAdmin ? env.adminUsername : env.viewerUsername;
  const bootstrapHash = isAdmin ? env.adminPasswordHash : env.viewerPasswordHash;
  const key = sha256(JSON.stringify([role, username, bootstrapHash])).toString('hex');
  const credential = await store.getCredential(key);
  return { key, hash: credential?.hash ?? bootstrapHash, version: credential?.version ?? null };
}

// Login
export async function checkAdminAccess(accessCode) {
  assertAuthConfigured();
  const credential = await loadCredential(ADMIN_ROLE);
  if (!(await isPasswordCorrect(accessCode, credential.hash))) {
    throw ApiError.unauthorized('Invalid admin access code.');
  }
  return createToken(ADMIN_ROLE, credential.version);
}

export async function checkLogin(username, password) {
  assertAuthConfigured();
  const adminMatches = isSameText(username, env.adminUsername);
  const viewerMatches = isViewerConfigured() && isSameText(username, env.viewerUsername);
  const role = viewerMatches ? VIEWER_ROLE : ADMIN_ROLE;
  const credential = await loadCredential(role);
  if (!(await isPasswordCorrect(password, credential.hash)) || (!adminMatches && !viewerMatches)) {
    throw ApiError.unauthorized(INVALID_LOGIN_MESSAGE);
  }
  return createToken(role, credential.version);
}

export async function changePassword(role, version, currentPassword, newPassword) {
  const credential = await loadCredential(role);
  if (credential.version !== version) throw ApiError.unauthorized('Your session has expired. Please log in again.');
  if (!(await isPasswordCorrect(currentPassword, credential.hash))) {
    throw new ApiError(400, 'The current password is incorrect.', { code: 'INCORRECT_CURRENT_PASSWORD' });
  }
  if (await isPasswordCorrect(newPassword, credential.hash)) {
    throw ApiError.badRequest('Choose a password different from your current password.');
  }

  const next = { hash: await bcrypt.hash(newPassword, BCRYPT_COST), version: randomUUID() };
  if (!(await store.saveCredential(credential.key, credential.version, next))) {
    throw ApiError.conflict('The password changed during this request. Sign in with the latest password.');
  }
  return createToken(role, next.version);
}

// Tokens
function createToken(role, version) {
  const token = jwt.sign(version ? { role, credentialVersion: version } : { role }, env.jwtSecret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
  const { iat, exp } = jwt.decode(token);
  return { token, expiresIn: exp - iat, role };
}

export async function verifySessionToken(token) {
  assertAuthConfigured();
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: [JWT_ALGORITHM] });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Your session has expired. Please log in again.');
    }
    throw ApiError.unauthorized('Your login token is not valid. Please log in again.');
  }
  if (payload.role !== ADMIN_ROLE && !(payload.role === VIEWER_ROLE && isViewerConfigured())) {
    throw ApiError.unauthorized('Your login token is not valid. Please log in again.');
  }
  const { version } = await loadCredential(payload.role);
  if ((payload.credentialVersion ?? null) !== version) {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }
  return payload;
}
