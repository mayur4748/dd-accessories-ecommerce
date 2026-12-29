'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./auth.controller');
const schemas = require('./auth.validation');
const env = require('../../config/env');

const router = express.Router();

// Stricter brute-force protection for credential endpoints, keyed by client IP.
// Returns 429 in the API's standard error shape when the limit is exceeded.
const authLimiter = rateLimit({
  windowMs: env.rateLimit.authWindowMs,
  max: env.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      error: { message: 'Too many attempts. Please try again later.' },
    }),
});

router.post('/register', authLimiter, validate(schemas.register), controller.register);
router.post('/login', authLimiter, validate(schemas.login), controller.login);
router.post('/refresh', controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', authenticate, controller.me);

module.exports = router;
