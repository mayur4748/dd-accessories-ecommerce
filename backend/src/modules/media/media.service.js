'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { UPLOAD_DIR } = require('../../middleware/upload');
const supa = require('../../config/supabase');

function toPublicUrl(filename) {
  return `${env.serverUrl.replace(/\/$/, '')}/uploads/${filename}`;
}

function makeFilename(originalName) {
  const ext = path.extname(originalName || '').toLowerCase() || '.jpg';
  return `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
}

// Persist DB rows for freshly uploaded files.
async function saveUploaded(files, userId) {
  if (!files || !files.length) throw ApiError.badRequest('No files uploaded');

  const rows = [];
  for (const f of files) {
    const filename = makeFilename(f.originalname);
    let url;

    if (supa.enabled) {
      // Persistent storage: upload the in-memory buffer to the Supabase bucket.
      const { error } = await supa.client.storage
        .from(supa.bucket)
        .upload(filename, f.buffer, { contentType: f.mimetype, upsert: false });
      if (error) throw ApiError.badRequest(`Storage upload failed: ${error.message}`);
      url = supa.client.storage.from(supa.bucket).getPublicUrl(filename).data.publicUrl;
    } else {
      // Local-dev fallback: write to disk and serve from /uploads.
      await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), f.buffer);
      url = toPublicUrl(filename);
    }

    rows.push({
      filename,
      original_name: f.originalname,
      url,
      mime_type: f.mimetype,
      size: f.size,
      uploaded_by: userId || null,
    });
  }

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
  // Best-effort removal from whichever store holds the file — ignore failures.
  if (supa.enabled) {
    await supa.client.storage.from(supa.bucket).remove([media.filename]).catch(() => {});
  }
  const filePath = path.join(UPLOAD_DIR, media.filename);
  fs.promises.unlink(filePath).catch(() => {});
  await db('media').where({ id }).del();
}

module.exports = { saveUploaded, list, getById, remove, toPublicUrl };
