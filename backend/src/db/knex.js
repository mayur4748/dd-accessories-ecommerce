'use strict';

const knexLib = require('knex');
const knexConfig = require('../../knexfile');
const env = require('../config/env');

// Single pooled Knex instance shared across the app.
const db = knexLib(knexConfig[env.nodeEnv] || knexConfig.development);

module.exports = db;
