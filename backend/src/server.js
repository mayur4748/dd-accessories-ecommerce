'use strict';

const app = require('./app');
const env = require('./config/env');
const db = require('./db/knex');

async function start() {
  try {
    await db.raw('SELECT 1');
    // eslint-disable-next-line no-console
    console.log('✓ Database connection OK');
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('✗ Database connection failed:', err.message);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`✓ API running at http://localhost:${env.port}${env.apiPrefix} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
      await db.destroy();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
