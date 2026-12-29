'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const supa = require('./config/supabase');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Serve uploaded media files (images) with long-lived caching.
app.use(
  '/uploads',
  express.static(path.resolve(__dirname, '../uploads'), {
    maxAge: '7d',
    setHeaders: (res) => res.set('Access-Control-Allow-Origin', '*'),
  })
);
// Allow one or more client origins (comma-separated in CLIENT_URL), plus
// requests with no Origin header (server-to-server, curl, health checks).
const allowedOrigins = String(env.clientUrl)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);
app.use(compression());
app.use(cookieParser());

// Razorpay webhook needs the raw body for signature verification — mount it
// before the JSON parser (handled inside payments routes via express.raw).
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (!env.isProd) app.use(morgan('dev'));

app.use(
  rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/health', (req, res) =>
  res.json({
    success: true,
    status: 'ok',
    uptime: process.uptime(),
    storage: supa.enabled ? 'supabase' : 'disk',
    storageBucket: supa.enabled ? supa.bucket : null,
    // booleans only — never expose the actual values
    supabaseUrlSet: Boolean(env.supabase.url),
    supabaseKeySet: Boolean(env.supabase.serviceKey),
    // Format hint only (no secret): 'jwt' = correct service_role key.
    keyFormat: env.supabase.serviceKey.startsWith('eyJ')
      ? 'jwt'
      : env.supabase.serviceKey.startsWith('sb_')
        ? 'new-sb-key'
        : env.supabase.serviceKey
          ? 'other-not-jwt'
          : 'empty',
    keyDots: (env.supabase.serviceKey.match(/\./g) || []).length,
  })
);

app.use(env.apiPrefix, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
