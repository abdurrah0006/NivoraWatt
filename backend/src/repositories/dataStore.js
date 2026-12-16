import { connectDB, isMongoConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { SETTINGS_DEFAULTS } from '../config/constants.js';
import { createJsonRepository } from './jsonRepository.js';
import { createMongoRepository } from './mongoRepository.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

let mongoRepo = null;
let jsonRepo = null;
let lastSource = 'json';
let warnedFailure = false;
let mongoConfigured = false;
let dataRevision = 0;

async function openMongoRepository() {
  try {
    await connectDB();
    const repository = createMongoRepository();
    if (!(await repository.countBuildings())) {
      throw new Error('database is empty - run "npm run seed"');
    }
    return repository;
  } catch (error) {
    logger.warn(`MongoDB unavailable (${error.message}). Falling back to JSON data so the demo keeps working.`);
    return null;
  }
}

export async function initDataStore({ preferred = env.dataSource, jsonRepository } = {}) {
  mongoConfigured = preferred === 'mongo';
  [mongoRepo, jsonRepo] = await Promise.all([
    mongoConfigured ? openMongoRepository() : null,
    jsonRepository || createJsonRepository(),
  ]);
  dataRevision += 1;
  lastSource = mongoRepo ? 'mongo' : 'json';
  logger.info(mongoRepo ? 'Data source: MongoDB' : 'Data source: JSON (in-memory)');
  return lastSource;
}

const mongoUsable = () => Boolean(mongoRepo) && isMongoConnected();

async function readCall(method, ...args) {
  if (!jsonRepo) {
    throw new Error('Data store not initialised. Call initDataStore() first.');
  }
  if (mongoUsable()) {
    try {
      const result = await mongoRepo[method](...args);
      lastSource = 'mongo';
      warnedFailure = false;
      return result;
    } catch (err) {
      dataRevision += 1;
      if (!warnedFailure) {
        logger.error(`MongoDB query "${method}" failed (${err.message}). Serving JSON fallback.`);
      }
      warnedFailure = true;
    }
  }
  lastSource = 'json';
  return jsonRepo[method](...args);
}

async function writeCall(method, ...args) {
  dataRevision += 1;
  try {
    if (mongoUsable()) {
      lastSource = 'mongo';
      return await mongoRepo[method](...args);
    }
    if (mongoConfigured) {
      throw ApiError.unavailable('The database is offline, so this change cannot be saved right now. Try again in a moment.');
    }
    lastSource = 'json';
    return await jsonRepo[method](...args);
  } finally {
    dataRevision += 1;
  }
}

// Credentials must come from the configured store, even while demo data is being served.
async function credentialCall(method, ...args) {
  const repository = mongoConfigured ? (mongoUsable() ? mongoRepo : null) : jsonRepo;
  if (!repository) throw ApiError.unavailable('The sign-in database is temporarily unavailable. Try again in a moment.');
  return repository[method](...args);
}

export const getActiveSource = () => (mongoRepo ? (mongoUsable() ? 'mongo' : 'json') : lastSource);
export const getDataRevision = () => dataRevision;

export const store = {
  getCredential: (key) => credentialCall('getCredential', key),
  saveCredential: (key, expectedVersion, credential) => credentialCall('saveCredential', key, expectedVersion, credential),
  getSettings: async () => (await readCall('getSettings')) ?? SETTINGS_DEFAULTS,
  saveSettings: (settings) => writeCall('saveSettings', settings),
  countBuildings: () => readCall('countBuildings'),
  getBuildings: () => readCall('getBuildings'),
  getBuildingById: (id) => readCall('getBuildingById', id),
  createBuilding: (building) => writeCall('createBuilding', building),
  updateBuilding: (id, fields) => writeCall('updateBuilding', id, fields),
  deleteBuilding: (id) => writeCall('deleteBuilding', id),
  getRooms: (filter) => readCall('getRooms', filter),
  getRoomsByIds: (ids) => readCall('getRoomsByIds', ids),
  createRoom: (room) => writeCall('createRoom', room),
  updateRoom: (id, fields) => writeCall('updateRoom', id, fields),
  deleteRoom: (id) => writeCall('deleteRoom', id),
  getSchedules: (filter) => readCall('getSchedules', filter),
  getScheduleById: (id) => readCall('getScheduleById', id),
  createSchedule: (schedule) => writeCall('createSchedule', schedule),
  updateSchedule: (id, fields) => writeCall('updateSchedule', id, fields),
  deleteSchedule: (id) => writeCall('deleteSchedule', id),
  getReadings: (filter) => readCall('getReadings', filter),
  getLatestTimestamp: () => readCall('getLatestTimestamp'),
  insertReadings: (items) => writeCall('insertReadings', items),
};
