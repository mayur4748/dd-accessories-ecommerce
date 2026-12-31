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

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|svg|bmp|ico)$/i;
const EXT_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
};

// Add one or more external image URLs to the media library as direct links.
// The image is listed and shown straight from its source URL — nothing is
// downloaded or copied, so it works even when our own storage (Supabase/disk)
// is unavailable. To USE the image on storefront pages via next/image, its
// host must also be whitelisted in frontend/next.config.mjs.
async function saveFromUrl(urls, userId) {
  const list = (Array.isArray(urls) ? urls : [urls])
    .map((u) => String(u || '').trim())
    .filter(Boolean);
  if (!list.length) throw ApiError.badRequest('No image URL provided');

  const rows = list.map((srcUrl) => {
    if (!/^https?:\/\//i.test(srcUrl)) {
      throw ApiError.badRequest(`Invalid URL (must start with http:// or https://): ${srcUrl}`);
    }

    let baseName = 'image';
    try {
      baseName = decodeURIComponent(path.basename(new URL(srcUrl).pathname)) || 'image';
    } catch {
      /* keep default */
    }

    const extMatch = baseName.match(IMAGE_EXT_RE);
    const mime = extMatch ? EXT_MIME[extMatch[0].toLowerCase()] : null;

    return {
      // No file on disk/storage — a synthetic name marks this as a URL reference.
      filename: `url-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`,
      original_name: baseName,
      url: srcUrl,
      mime_type: mime,
      size: 0,
      uploaded_by: userId || null,
    };
  });

  return db('media').insert(rows).returning('*');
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

module.exports = { saveUploaded, saveFromUrl, list, getById, remove, toPublicUrl };
