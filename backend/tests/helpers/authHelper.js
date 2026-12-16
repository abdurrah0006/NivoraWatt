import jwt from 'jsonwebtoken';
import { TEST_JWT_SECRET } from '../setup/testEnv.js';

const ALGORITHM = 'HS256';

// Tokens
export function validToken(role = 'admin') {
  return jwt.sign({ role }, TEST_JWT_SECRET, { algorithm: ALGORITHM, expiresIn: '1h' });
}

export function expiredToken() {
  const oneHourAgo = Math.floor(Date.now() / 1000) - 3600;
  return jwt.sign({ role: 'admin', iat: oneHourAgo - 60, exp: oneHourAgo }, TEST_JWT_SECRET, { algorithm: ALGORITHM });
}

export function wrongSecretToken() {
  return jwt.sign({ role: 'admin' }, 'some-other-secret-that-the-server-does-not-know', { algorithm: ALGORITHM, expiresIn: '1h' });
}

export function tamperedToken() {
  const [header, , signature] = validToken().split('.');
  const fakePayload = Buffer.from(JSON.stringify({ role: 'admin', exp: 9999999999 })).toString('base64url');
  return `${header}.${fakePayload}.${signature}`;
}

export function noneAlgorithmToken() {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ role: 'admin' })).toString('base64url');
  return `${header}.${payload}.`;
}

// Headers
export function authHeader(token = validToken()) {
  return { Authorization: `Bearer ${token}` };
}
