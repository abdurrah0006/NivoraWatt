import bcrypt from 'bcryptjs';

// Test-only values
export const TEST_ADMIN_USERNAME = 'test-admin';
export const TEST_ADMIN_PASSWORD = 'test-only-password';
export const TEST_VIEWER_USERNAME = 'test-viewer';
export const TEST_VIEWER_PASSWORD = 'test-viewer-only-password';
export const TEST_JWT_SECRET = 'test-only-jwt-secret-not-used-anywhere-real';

process.env.NODE_ENV = 'test';
process.env.ADMIN_USERNAME = TEST_ADMIN_USERNAME;
process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync(TEST_ADMIN_PASSWORD, 4);
process.env.VIEWER_USERNAME = TEST_VIEWER_USERNAME;
process.env.VIEWER_PASSWORD_HASH = bcrypt.hashSync(TEST_VIEWER_PASSWORD, 4);
process.env.JWT_SECRET = TEST_JWT_SECRET;
process.env.JWT_EXPIRES_IN = '2h';
