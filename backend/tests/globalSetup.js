'use strict';

// Creates (if needed) and migrates/seeds the Postgres test database before the
// suite runs. Requires the configured DB user to have CREATEDB privilege.

process.env.NODE_ENV = 'test';

const { Client } = require('pg');
const knexLib = require('knex');
const env = require('../src/config/env');
const knexConfig = require('../knexfile');

module.exports = async function globalSetup() {
  const testDb = knexConfig.test.connection.database;

  // 1. Create the test database if it does not exist (connect to 'postgres').
  const admin = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
    ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
  });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${testDb}"`);
    // eslint-disable-next-line no-console
    console.log(`[test] created database ${testDb}`);
  }
  await admin.end();

  // 2. Run migrations + seeds against the test database.
  const db = knexLib(knexConfig.test);
  try {
    await db.migrate.latest();
    await db.seed.run();
  } finally {
    await db.destroy();
  }
};
