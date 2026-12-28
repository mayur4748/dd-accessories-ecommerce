'use strict';

const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');
const { hashToken } = require('../../utils/tokens');

// Active (non-revoked, unexpired) login sessions for a user.
async function listForUser(userId, currentRefreshToken) {
  const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;
  const rows = await db('refresh_tokens')
    .select('id', 'token_hash', 'user_agent', 'ip', 'created_at', 'last_used_at', 'expires_at')
    .where({ user_id: userId, revoked: false })
    .andWhere('expires_at', '>', new Date())
    .orderBy('created_at', 'desc');

  return rows.map((r) => ({
    id: r.id,
    user_agent: r.user_agent,
    ip: r.ip,
    created_at: r.created_at,
    last_used_at: r.last_used_at,
    expires_at: r.expires_at,
    current: currentHash ? r.token_hash === currentHash : false,
  }));
}

async function revokeOne(userId, id) {
  const count = await db('refresh_tokens').where({ id, user_id: userId }).update({ revoked: true });
  if (!count) throw ApiError.notFound('Session not found');
}

// Revoke every session except the caller's current one.
async function revokeAllExceptCurrent(userId, currentRefreshToken) {
  const q = db('refresh_tokens').where({ user_id: userId, revoked: false });
  if (currentRefreshToken) q.andWhereNot({ token_hash: hashToken(currentRefreshToken) });
  const count = await q.update({ revoked: true });
  return count;
}

module.exports = { listForUser, revokeOne, revokeAllExceptCurrent };
