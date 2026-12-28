'use strict';

const fs = require('fs');
const path = require('path');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { UPLOAD_DIR } = require('../../middleware/upload');

function toPublicUrl(filename) {
  return `${env.serverUrl.replace(/\/$/, '')}/uploads/${filename}`;
}

// Persist DB rows for freshly uploaded files.
async function saveUploaded(files, userId) {
  if (!files || !files.length) throw ApiError.badRequest('No files uploaded');
  const rows = files.map((f) => ({
    filename: f.filename,
    original_name: f.originalname,
    url: toPublicUrl(f.filename),
    mime_type: f.mimetype,
    size: f.size,
    uploaded_by: userId || null,
  }));
  return db('media').insert(rows).returning('*');
}

async function list({ page = 1, limit = 24 }) {
  const countRow = await db('media').count({ count: '*' }).first();
  const items = await db('media')
    .select('*')
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    items,
    meta: { total: parseInt(countRow.count, 10), page, limit, totalPages: Math.ceil(countRow.count / limit) || 1 },
  };
}

async function getById(id) {
  const media = await db('media').where({ id }).first();
  if (!media) throw ApiError.notFound('Media not found');
  return media;
}

async function remove(id) {
  const media = await db('media').where({ id }).first();
  if (!media) throw ApiError.notFound('Media not found');
  // Best-effort file removal — ignore if already gone.
  const filePath = path.join(UPLOAD_DIR, media.filename);
  fs.promises.unlink(filePath).catch(() => {});
  await db('media').where({ id }).del();
}

module.exports = { saveUploaded, list, getById, remove, toPublicUrl };
