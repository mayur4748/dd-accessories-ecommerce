'use strict';

const bcrypt = require('bcryptjs');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

const PUBLIC_FIELDS = ['id', 'name', 'email', 'phone', 'role', 'created_at'];

async function updateProfile(userId, data) {
  const [user] = await db('users')
    .where({ id: userId })
    .update({ ...data, updated_at: db.fn.now() })
    .returning(PUBLIC_FIELDS);
  return user;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await db('users').where({ id: userId }).first();
  const match = await bcrypt.compare(currentPassword, user.password_hash);
  if (!match) throw ApiError.badRequest('Current password is incorrect');
  const password_hash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await db('users').where({ id: userId }).update({ password_hash, updated_at: db.fn.now() });
  // Revoke all refresh tokens on password change.
  await db('refresh_tokens').where({ user_id: userId }).update({ revoked: true });
}

async function listAddresses(userId) {
  return db('addresses').where({ user_id: userId }).orderBy('is_default', 'desc').orderBy('created_at', 'desc');
}

async function createAddress(userId, data) {
  return db.transaction(async (trx) => {
    if (data.is_default) {
      await trx('addresses').where({ user_id: userId }).update({ is_default: false });
    }
    const [addr] = await trx('addresses').insert({ ...data, user_id: userId }).returning('*');
    return addr;
  });
}

async function updateAddress(userId, id, data) {
  return db.transaction(async (trx) => {
    const existing = await trx('addresses').where({ id, user_id: userId }).first();
    if (!existing) throw ApiError.notFound('Address not found');
    if (data.is_default) {
      await trx('addresses').where({ user_id: userId }).update({ is_default: false });
    }
    const [addr] = await trx('addresses')
      .where({ id, user_id: userId })
      .update({ ...data, updated_at: trx.fn.now() })
      .returning('*');
    return addr;
  });
}

async function deleteAddress(userId, id) {
  const count = await db('addresses').where({ id, user_id: userId }).del();
  if (!count) throw ApiError.notFound('Address not found');
}

module.exports = {
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
