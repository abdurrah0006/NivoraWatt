import request from 'supertest';
import os from 'node:os';
import path from 'node:path';
import { rm } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import { TEST_ADMIN_PASSWORD, TEST_ADMIN_USERNAME, TEST_VIEWER_PASSWORD, TEST_VIEWER_USERNAME } from './setup/testEnv.js';
import {
  authHeader,
  expiredToken,
  noneAlgorithmToken,
  tamperedToken,
  validToken,
  wrongSecretToken,
} from './helpers/authHelper.js';

const overridesPath = path.join(os.tmpdir(), `nivorawatt-auth-${process.pid}.json`);
const credentialsPath = `${overridesPath}.credentials`;
const INVALID_LOGIN = 'Invalid username or password';
let app;
let ipCounter = 0;

// Helpers
function freshIp() {
  ipCounter += 1;
  return `10.0.0.${ipCounter}`;
}

function login(body, ip = freshIp()) {
  return request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send(body);
}

const building = (code) => ({ code, name: 'Auth Hall', floors: 2, thresholdKwhPerHour: 20 });
const room = (code) => ({ code, name: 'Auth Lab', buildingId: 'bld-bus', floor: 1, type: 'lab', areaM2: 50, baselineKw: 2 });
const schedule = (startHour) => ({ roomId: 'room-bus-120', dayOfWeek: 6, startHour, endHour: startHour + 1, courseName: 'Auth Class' });
const settings = { tariff: 0.75, thresholdMultiplier: 0.8, refreshSeconds: 45 };

const WRITE_ROUTES = [
  { name: 'POST /api/buildings', method: 'post', url: '/api/buildings', body: building('AUTH1') },
  { name: 'PUT /api/buildings/:id', method: 'put', url: '/api/buildings/bld-eng', body: building('ENG') },
  { name: 'DELETE /api/buildings/:id', method: 'delete', url: '/api/buildings/bld-eng' },
  { name: 'DELETE /api/buildings/:id?cascade=true', method: 'delete', url: '/api/buildings/bld-eng?cascade=true' },
  { name: 'POST /api/rooms', method: 'post', url: '/api/rooms', body: room('AUTH-1') },
  { name: 'PUT /api/rooms/:id', method: 'put', url: '/api/rooms/room-bus-120', body: room('BUS-120') },
  { name: 'DELETE /api/rooms/:id', method: 'delete', url: '/api/rooms/room-bus-120' },
  { name: 'POST /api/schedules', method: 'post', url: '/api/schedules', body: schedule(20) },
  { name: 'PUT /api/schedules/:id', method: 'put', url: '/api/schedules/sch-missing', body: schedule(20) },
  { name: 'DELETE /api/schedules/:id', method: 'delete', url: '/api/schedules/sch-missing' },
  { name: 'PUT /api/settings', method: 'put', url: '/api/settings', body: settings },
  { name: 'DELETE /api/settings', method: 'delete', url: '/api/settings' },
];

const BAD_TOKENS = [
  { name: 'a tampered token', make: tamperedToken, message: /not valid/ },
  { name: 'a token signed with another secret', make: wrongSecretToken, message: /not valid/ },
  { name: 'an unsigned "none" token', make: noneAlgorithmToken, message: /not valid/ },
  { name: 'an expired token', make: expiredToken, message: /expired/ },
];

function sendWrite(route, headers = {}) {
  const call = request(app)[route.method](route.url).set(headers);
  return route.body ? call.send(route.body) : call;
}

// Setup
beforeAll(async () => {
  process.env.INGEST_API_KEY = 'test-ingest-key';
  const { generateDataset } = await import('../src/data/generator.js');
  const { buildJsonRepository } = await import('../src/repositories/jsonRepository.js');
  const { initDataStore } = await import('../src/repositories/dataStore.js');
  const { createApp } = await import('../src/app.js');
  await rm(overridesPath, { force: true });
  await rm(credentialsPath, { force: true });
  const dataset = generateDataset({ now: new Date('2026-11-17T10:30:00Z') });
  await initDataStore({ preferred: 'json', jsonRepository: buildJsonRepository(dataset, { persistPath: overridesPath }) });
  app = createApp();
});

afterAll(async () => {
  await rm(overridesPath, { force: true });
  await rm(credentialsPath, { force: true });
});

// Login
describe('POST /api/auth/login', () => {
  test('returns a token and expiresIn for the right username and password', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.error).toBeNull();
    expect(res.body.data.expiresIn).toBe(7200);
    expect(typeof res.body.data.token).toBe('string');
  });

  test('the token holds only the admin role and uses HS256', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    const decoded = jwt.decode(res.body.data.token, { complete: true });
    expect(decoded.header.alg).toBe('HS256');
    expect(Object.keys(decoded.payload).sort()).toEqual(['exp', 'iat', 'role']);
    expect(decoded.payload.role).toBe('admin');
  });

  test('logs in with the configured viewer account and returns its role', async () => {
    const res = await login({ username: TEST_VIEWER_USERNAME, password: TEST_VIEWER_PASSWORD }).expect(200);
    expect(res.body.data.role).toBe('viewer');
    const me = await request(app).get('/api/auth/me').set(authHeader(res.body.data.token)).expect(200);
    expect(me.body.data).toEqual({ role: 'viewer' });
    await login({ username: TEST_ADMIN_USERNAME, password: TEST_VIEWER_PASSWORD }).expect(401);
  });

  test('rejects a wrong password with 401 and the generic message', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: 'wrong-password' }).expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe(INVALID_LOGIN);
  });

  test('rejects a wrong username with the same 401 and message', async () => {
    const res = await login({ username: 'not-the-admin', password: TEST_ADMIN_PASSWORD }).expect(401);
    expect(res.body.error.message).toBe(INVALID_LOGIN);
  });

  test('never sends the password back in a failed response', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: 'secret-typed-by-user' }).expect(401);
    expect(JSON.stringify(res.body)).not.toContain('secret-typed-by-user');
  });

  test.each([
    ['missing username', { password: 'x' }],
    ['missing password', { username: 'x' }],
    ['empty body', {}],
    ['empty strings', { username: '', password: '' }],
    ['non-text values', { username: 1, password: true }],
    ['too long username', { username: 'a'.repeat(65), password: 'x' }],
  ])('returns 400 for %s', async (label, body) => {
    const res = await login(body).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('returns 429 after 5 failed attempts from the same IP', async () => {
    const ip = freshIp();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await login({ username: TEST_ADMIN_USERNAME, password: 'wrong' }, ip).expect(401);
    }
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }, ip).expect(429);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/Too many login attempts/);
  });

  test('other IPs can still log in while one IP is blocked', async () => {
    await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
  });
});

describe('POST /api/auth/admin', () => {
  function enableAdmin(accessCode, ip = freshIp()) {
    return request(app).post('/api/auth/admin').set('X-Forwarded-For', ip).send({ accessCode });
  }

  test('the admin access code grants a session that can write', async () => {
    const response = await enableAdmin(TEST_ADMIN_PASSWORD).expect(200);
    const headers = authHeader(response.body.data.token);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.data.role).toBe('admin');
    const created = await request(app).post('/api/buildings').set(headers).send(building('AUTHX')).expect(201);
    await request(app).delete(`/api/buildings/${created.body.data.id}`).set(headers).expect(200);
  });

  test('rejects viewer credentials and validates missing access codes', async () => {
    await enableAdmin(TEST_VIEWER_PASSWORD).expect(401);
    await enableAdmin(undefined).expect(400);
  });

  test('shares the failed-attempt limit with the existing login endpoint', async () => {
    const ip = freshIp();
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await enableAdmin('wrong-code', ip).expect(401);
    }
    await login({ username: TEST_ADMIN_USERNAME, password: 'wrong' }, ip).expect(401);
    await enableAdmin(TEST_ADMIN_PASSWORD, ip).expect(429);
  });
});

// Current admin
describe('GET /api/auth/me', () => {
  test('returns the admin role for a valid token', async () => {
    const res = await request(app).get('/api/auth/me').set(authHeader()).expect(200);
    expect(res.body.data).toEqual({ role: 'admin' });
  });

  test('accepts a token from a real login', async () => {
    const loginRes = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    await request(app).get('/api/auth/me').set(authHeader(loginRes.body.data.token)).expect(200);
  });

  test('returns 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me').expect(401);
    expect(res.body.error.message).toMatch(/Sign in/);
  });

  test('returns 401 for a token without the Bearer prefix', async () => {
    await request(app).get('/api/auth/me').set('Authorization', validToken()).expect(401);
  });

  test('returns 401 for a signed token with an unsupported role', async () => {
    await request(app).get('/api/auth/me').set(authHeader(validToken('unsupported'))).expect(401);
  });

  test.each(BAD_TOKENS)('returns 401 for $name with no stack trace', async ({ make, message }) => {
    const res = await request(app).get('/api/auth/me').set(authHeader(make())).expect(401);
    expect(res.body.error.message).toMatch(message);
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
  });
});

// Write routes
describe.each(WRITE_ROUTES)('$name', (route) => {
  test('returns 401 with no token', async () => {
    const res = await sendWrite(route).expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test.each(BAD_TOKENS)('returns 401 with $name', async ({ make }) => {
    await sendWrite(route, authHeader(make())).expect(401);
  });

  test('returns 403 for authenticated viewers', async () => {
    const res = await sendWrite(route, authHeader(validToken('viewer'))).expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('Write routes with a valid token', () => {
  test('buildings: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/buildings').set(authHeader()).send(building('AUTHB')).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/buildings/${id}`).set(authHeader()).send(building('AUTHB')).expect(200);
    await request(app).delete(`/api/buildings/${id}`).set(authHeader()).expect(200);
  });

  test('buildings: cascade delete succeeds', async () => {
    const created = await request(app).post('/api/buildings').set(authHeader()).send(building('AUTHC')).expect(201);
    const buildingId = created.body.data.id;
    await request(app).post('/api/rooms').set(authHeader()).send({ ...room('AUTHC-1'), buildingId }).expect(201);
    const res = await request(app).delete(`/api/buildings/${buildingId}?cascade=true`).set(authHeader()).expect(200);
    expect(res.body.data.removedRooms).toBe(1);
  });

  test('rooms: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/rooms').set(authHeader()).send(room('AUTH-R1')).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/rooms/${id}`).set(authHeader()).send(room('AUTH-R1')).expect(200);
    await request(app).delete(`/api/rooms/${id}`).set(authHeader()).expect(200);
  });

  test('schedules: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/schedules').set(authHeader()).send(schedule(21)).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/schedules/${id}`).set(authHeader()).send(schedule(21)).expect(200);
    await request(app).delete(`/api/schedules/${id}`).set(authHeader()).expect(200);
  });
});

describe('Public facility reads', () => {
  const viewer = authHeader(validToken('viewer'));

  test('health stays public', async () => {
    await request(app).get('/api/health').expect(200);
  });

  test.each([
    '/api/buildings',
    '/api/buildings/bld-eng',
    '/api/rooms',
    '/api/rooms/room-bus-120',
    '/api/schedules',
    '/api/waste',
    '/api/dashboard/summary',
    '/api/dashboard/alerts',
    '/api/dashboard/forecast',
    '/api/energy/building/bld-eng',
    '/api/settings',
  ])('GET %s allows anonymous visitors and signed-in viewers', async (url) => {
    const anonymous = await request(app).get(url).expect(200);
    expect(anonymous.body.success).toBe(true);
    const res = await request(app).get(url).set(viewer).expect(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/recommendations allows anonymous visitors to generate reports', async () => {
    const waste = await request(app).get('/api/waste').expect(200);
    const roomIds = waste.body.data.rooms.slice(0, 2).map((item) => item.roomId);
    await request(app).post('/api/recommendations').send({ roomIds }).expect(200);
    await request(app).post('/api/recommendations').set(viewer).send({ roomIds }).expect(200);
  });
});

describe('Shared settings', () => {
  test('settings-only saves keep the JSON dataset free to regenerate', async () => {
    const settingsOnlyPath = overridesPath + '.settings-only';
    const { generateDataset } = await import('../src/data/generator.js');
    const { buildJsonRepository, createJsonRepository } = await import('../src/repositories/jsonRepository.js');
    try {
      const initialTime = new Date('2026-11-17T10:00:00Z');
      const restartTime = new Date('2026-12-17T10:00:00Z');
      const repo = buildJsonRepository(generateDataset({ now: initialTime }), { persistPath: settingsOnlyPath });
      await repo.saveSettings(settings);
      const reopened = await createJsonRepository({ now: restartTime, overridesPath: settingsOnlyPath });
      expect(await reopened.getSettings()).toEqual(settings);
      expect(await reopened.getLatestTimestamp()).toEqual(restartTime);
    } finally {
      await rm(settingsOnlyPath, { force: true });
    }
  });

  test('validates, persists, applies and resets settings written by an admin', async () => {
    await request(app).put('/api/settings').set(authHeader()).send({ ...settings, tariff: 0 }).expect(400);
    await request(app).put('/api/settings').set(authHeader()).send(settings).expect(200);
    const { createJsonRepository } = await import('../src/repositories/jsonRepository.js');
    const reopened = await createJsonRepository({ overridesPath });
    expect(await reopened.getSettings()).toEqual(settings);

    const viewer = authHeader(validToken('viewer'));
    const read = await request(app).get('/api/settings').set(viewer).expect(200);
    expect(read.body.data.settings).toEqual(settings);
    const summary = await request(app).get('/api/dashboard/summary').set(viewer).expect(200);
    expect(summary.body.meta).toMatchObject({ tariffAedPerKwh: settings.tariff, thresholdMultiplier: settings.thresholdMultiplier });
    const reset = await request(app).delete('/api/settings').set(authHeader()).expect(200);
    expect(reset.body.data.settings).toEqual(read.body.data.defaults);
  });
});

// Ingest
describe('POST /api/energy/ingest keeps its API key', () => {
  test('a valid JWT alone is not enough', async () => {
    await request(app).post('/api/energy/ingest').set(authHeader()).send({ roomId: 'room-eng-101', kwh: 1 }).expect(401);
  });

  test('the x-api-key still works without a JWT', async () => {
    await request(app).post('/api/energy/ingest').set('x-api-key', 'test-ingest-key').send({ roomId: 'room-eng-101', kwh: 1 }).expect(201);
  });
});

test('password changes survive restart and replace both the admin code and existing sessions', async () => {
  const accessCode = (code) => request(app).post('/api/auth/admin').set('X-Forwarded-For', freshIp()).send({ accessCode: code });
  const changePassword = (headers, currentPassword, newPassword) => request(app).put('/api/auth/password')
    .set('X-Forwarded-For', freshIp()).set(headers).send({ currentPassword, newPassword });
  const newPassword = '  new-test-password  ';
  const { body } = await accessCode(TEST_ADMIN_PASSWORD).expect(200);
  const oldAdmin = authHeader(body.data.token);

  await changePassword({}, TEST_ADMIN_PASSWORD, newPassword).expect(401);
  await changePassword(oldAdmin, TEST_ADMIN_PASSWORD, '界'.repeat(25)).expect(400);
  const incorrect = await changePassword(oldAdmin, 'incorrect-code', newPassword).expect(400);
  expect(incorrect.body.error.code).toBe('INCORRECT_CURRENT_PASSWORD');
  await request(app).get('/api/auth/me').set(oldAdmin).expect(200);

  const changed = await changePassword(oldAdmin, TEST_ADMIN_PASSWORD, newPassword).expect(200);
  const newAdmin = authHeader(changed.body.data.token);
  expect(changed.headers['cache-control']).toMatch(/no-store/);
  expect(JSON.stringify(changed.body)).not.toContain(newPassword);

  const { createJsonRepository } = await import('../src/repositories/jsonRepository.js');
  const { initDataStore } = await import('../src/repositories/dataStore.js');
  await initDataStore({ preferred: 'json', jsonRepository: await createJsonRepository({ overridesPath }) });

  await request(app).get('/api/auth/me').set(oldAdmin).expect(401);
  await request(app).get('/api/auth/me').set(newAdmin).expect(200);
  await accessCode(TEST_ADMIN_PASSWORD).expect(401);
  await accessCode(newPassword.trim()).expect(401);
  await accessCode(newPassword).expect(200);
  await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(401);
  await login({ username: TEST_ADMIN_USERNAME, password: newPassword }).expect(200);
  await login({ username: TEST_VIEWER_USERNAME, password: TEST_VIEWER_PASSWORD }).expect(200);
});
