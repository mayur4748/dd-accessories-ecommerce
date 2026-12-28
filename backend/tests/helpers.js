'use strict';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/knex');

const PREFIX = require('../src/config/env').apiPrefix;

const api = (method, path) => request(app)[method](`${PREFIX}${path}`);

// Logs in the seeded admin and returns a bearer access token.
async function adminToken() {
  const res = await request(app)
    .post(`${PREFIX}/auth/login`)
    .send({ email: 'admin@ddaccessories.com', password: 'Admin@12345' });
  if (!res.body?.data?.accessToken) {
    throw new Error(`Admin login failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data.accessToken;
}

module.exports = { request, app, db, api, adminToken, PREFIX };
