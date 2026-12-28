'use strict';

const db = require('../db/knex');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/tokens');
const asyncHandler = require('../utils/asyncHandler');

// Requires a valid Bearer access token; attaches req.user.
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized('Authentication token required');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await db('users')
    .select('id', 'name', 'email', 'role', 'is_active')
    .where({ id: payload.sub })
    .first();

  if (!user || !user.is_active) throw ApiError.unauthorized('User no longer active');

  req.user = user;
  next();
});

// Restricts a route to one or more roles. Use after authenticate.
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (roles.length && !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Insufficient permissions'));
    }
    return next();
  };
}

// Optional auth: attaches req.user if a valid token is present, else continues.
const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    const user = await db('users')
      .select('id', 'name', 'email', 'role', 'is_active')
      .where({ id: payload.sub })
      .first();
    if (user && user.is_active) req.user = user;
  } catch (_) {
    /* ignore invalid token for optional auth */
  }
  return next();
});

module.exports = { authenticate, authorize, optionalAuth };
