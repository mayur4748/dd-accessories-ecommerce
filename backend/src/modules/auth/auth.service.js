'use strict';

const bcrypt = require('bcryptjs');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../../utils/tokens');

const PUBLIC_FIELDS = ['id', 'name', 'email', 'phone', 'role', 'created_at'];

function msFromExpires(expires) {
  // simple parser for '7d', '15m' etc → ms
  const m = /^(\d+)([smhd])$/.exec(expires);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = parseInt(m[1], 10);
  const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
  return n * unit;
}

async function persistRefreshToken(userId, token, meta = {}) {
  const expiresAt = new Date(Date.now() + msFromExpires(env.jwt.refreshExpires));
  await db('refresh_tokens').insert({
    user_id: userId,
    token_hash: hashToken(token),
    expires_at: expiresAt,
    user_agent: (meta.userAgent || '').slice(0, 400) || null,
    ip: meta.ip || null,
    last_used_at: db.fn.now(),
  });
}

async function issueTokens(user, meta = {}) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await persistRefreshToken(user.id, refreshToken, meta);
  return { accessToken, refreshToken };
}

async function register({ name, email, password, phone }, meta = {}) {
  const existing = await db('users').where({ email }).first();
  if (existing) throw ApiError.conflict('Email is already registered');

  const password_hash = await bcrypt.hash(password, env.bcryptRounds);
  const [user] = await db('users')
    .insert({ name, email, password_hash, phone: phone || null })
    .returning(PUBLIC_FIELDS);

  const tokens = await issueTokens(user, meta);
  return { user, ...tokens };
}

async function login({ email, password }, meta = {}) {
  const user = await db('users').where({ email }).first();
  if (!user || !user.is_active) throw ApiError.unauthorized('Invalid credentials');

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw ApiError.unauthorized('Invalid credentials');

  const tokens = await issueTokens(user, meta);
  const safe = {};
  PUBLIC_FIELDS.forEach((f) => { safe[f] = user[f]; });
  return { user: safe, ...tokens };
}

async function refresh(oldToken, meta = {}) {
  if (!oldToken) throw ApiError.unauthorized('Refresh token required');

  let payload;
  try {
    payload = verifyRefreshToken(oldToken);
  } catch (_) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const record = await db('refresh_tokens')
    .where({ token_hash: hashToken(oldToken), revoked: false })
    .andWhere('expires_at', '>', new Date())
    .first();
  if (!record) throw ApiError.unauthorized('Refresh token revoked or expired');

  const user = await db('users')
    .select('id', 'name', 'email', 'role', 'is_active')
    .where({ id: payload.sub })
    .first();
  if (!user || !user.is_active) throw ApiError.unauthorized('User inactive');

  // Rotate: revoke old, issue new.
  await db('refresh_tokens').where({ id: record.id }).update({ revoked: true });
  const tokens = await issueTokens(user, meta);
  return { user, ...tokens };
}

async function logout(token) {
  if (!token) return;
  await db('refresh_tokens').where({ token_hash: hashToken(token) }).update({ revoked: true });
}

module.exports = { register, login, refresh, logout };
