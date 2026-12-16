import { env, findAuthConfigProblems, findProductionConfigProblems, findViewerConfigProblems } from './src/config/env.js';
import { createApp } from './src/app.js';
import { initDataStore } from './src/repositories/dataStore.js';
import { disconnectDB } from './src/config/db.js';
import { logger } from './src/utils/logger.js';

// Config check
function checkConfig() {
  if (env.isProduction) {
    const problems = findProductionConfigProblems();
    if (problems.length > 0) {
      logger.error('NivoraWatt API refused to start. Fix these environment variables:');
      problems.forEach((problem) => logger.error(`  - ${problem}`));
      process.exit(1);
    }
    return;
  }
  const authProblems = findAuthConfigProblems();
  if (authProblems.length > 0) {
    logger.warn('Sign-in is turned off until these are set in backend/.env:');
    authProblems.forEach((problem) => logger.warn(`  - ${problem}`));
  }
  findViewerConfigProblems().forEach((problem) => logger.warn(problem));
}

// Start
async function start() {
  checkConfig();
  const source = await initDataStore();
  const app = createApp();

  const server = app.listen(env.port, () => {
    logger.info(`NivoraWatt API listening on http://localhost:${env.port}/api (data source: ${source})`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      logger.error(`Port ${env.port} is already in use. Stop the other process or set PORT in backend/.env.`);
    } else {
      logger.error(`Server error: ${err.message}`);
    }
    process.exit(1);
  });

  const shutdown = async (signal) => {
    logger.info(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

// Safety net
process.on('unhandledRejection', (reason) => logger.error(`Unhandled rejection: ${reason?.stack || reason}`));

start().catch((err) => {
  logger.error(`Failed to start server: ${err.stack || err.message}`);
  process.exit(1);
});
