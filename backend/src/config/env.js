import dotenv from 'dotenv';

dotenv.config();

// Helpers
const toNumber = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toText = (value, fallback = '') => (value === undefined || value === null ? fallback : String(value).trim());

const dataSource = toText(process.env.DATA_SOURCE, 'mongo').toLowerCase() === 'json' ? 'json' : 'mongo';

export const MIN_JWT_SECRET_LENGTH = 32;
const PLACEHOLDER_PREFIX = 'change-me';
const isPlaceholder = (value) => value.startsWith(PLACEHOLDER_PREFIX) || /^\[INSERT .+\]$/.test(value);
const isBcryptHash = (value) => /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);

// Values
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  isProduction: process.env.NODE_ENV === 'production',
  port: toNumber(process.env.PORT, 5000),
  corsOrigin: toText(process.env.CORS_ORIGIN, 'http://localhost:5173'),

  dataSource,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campuswatt',
  mongoTimeoutMs: toNumber(process.env.MONGO_TIMEOUT_MS, 3000),

  tariffAedPerKwh: toNumber(process.env.TARIFF_AED_PER_KWH, 0.38),
  highUsageMultiplier: toNumber(process.env.HIGH_USAGE_MULTIPLIER, 1.5),
  wasteWindowHours: toNumber(process.env.WASTE_WINDOW_HOURS, 24),
  minWasteHours: toNumber(process.env.MIN_WASTE_HOURS, 2),
  forecastLookbackDays: toNumber(process.env.FORECAST_LOOKBACK_DAYS, 7),
  alertWarningRatio: toNumber(process.env.ALERT_WARNING_RATIO, 0.9),
  dailyLoadFactor: toNumber(process.env.DAILY_LOAD_FACTOR, 0.7),
  campusUtcOffsetHours: toNumber(process.env.CAMPUS_UTC_OFFSET_HOURS, 4),

  ingestApiKey: toText(process.env.INGEST_API_KEY),

  adminUsername: toText(process.env.ADMIN_USERNAME),
  adminPasswordHash: toText(process.env.ADMIN_PASSWORD_HASH),
  viewerUsername: toText(process.env.VIEWER_USERNAME),
  viewerPasswordHash: toText(process.env.VIEWER_PASSWORD_HASH),
  jwtSecret: toText(process.env.JWT_SECRET),
  jwtExpiresIn: toText(process.env.JWT_EXPIRES_IN) || '2h',

  llmApiKey: process.env.LLM_API_KEY || '',
  llmModel: process.env.LLM_MODEL || 'claude-haiku-5-5',
  llmTimeoutMs: toNumber(process.env.LLM_TIMEOUT_MS, 5000),
});

// Checks
export function findAuthConfigProblems() {
  const problems = [];
  if (!env.adminUsername) problems.push('ADMIN_USERNAME is missing.');
  if (isPlaceholder(env.adminUsername)) problems.push('ADMIN_USERNAME still has the example value.');
  if (!env.adminPasswordHash) problems.push('ADMIN_PASSWORD_HASH is missing. Create it with: npm run hash-password');
  if (env.adminPasswordHash && !isBcryptHash(env.adminPasswordHash)) {
    problems.push('ADMIN_PASSWORD_HASH is not a bcrypt hash. Create it with: npm run hash-password');
  }
  if (!env.jwtSecret) problems.push('JWT_SECRET is missing.');
  if (env.jwtSecret.startsWith(PLACEHOLDER_PREFIX)) problems.push('JWT_SECRET still has the example value.');
  if (env.jwtSecret && env.jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    problems.push(`JWT_SECRET is too short. Use at least ${MIN_JWT_SECRET_LENGTH} random characters.`);
  }
  return problems;
}

export function isAuthConfigured() {
  return findAuthConfigProblems().length === 0;
}

export function findViewerConfigProblems() {
  const { viewerUsername, viewerPasswordHash, adminUsername } = env;
  const hasUsername = Boolean(viewerUsername && !isPlaceholder(viewerUsername));
  const hasPassword = Boolean(viewerPasswordHash && !isPlaceholder(viewerPasswordHash));
  if (!hasUsername && !hasPassword) return [];

  const problems = [];
  if (!hasUsername) problems.push('VIEWER_USERNAME is missing or still has the example value.');
  if (viewerUsername === adminUsername) problems.push('VIEWER_USERNAME must be different from ADMIN_USERNAME.');
  if (!isBcryptHash(viewerPasswordHash)) problems.push('VIEWER_PASSWORD_HASH must be a bcrypt hash.');
  return problems;
}

export function isViewerConfigured() {
  return Boolean(env.viewerUsername && !isPlaceholder(env.viewerUsername)) && findViewerConfigProblems().length === 0;
}

export function findProductionConfigProblems() {
  const problems = [...findAuthConfigProblems(), ...findViewerConfigProblems()];
  if (!process.env.CORS_ORIGIN || env.corsOrigin === '*') {
    problems.push('CORS_ORIGIN must be the exact frontend URL, for example https://your-app.vercel.app.');
  }
  return problems;
}
