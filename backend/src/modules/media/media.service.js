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

const URL_FETCH_MAX_BYTES = 10 * 1024 * 1024; // 10MB cap for remote downloads
const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'image/bmp': '.bmp',
  'image/x-icon': '.ico',
};

// Store a buffer the same way an upload is stored (Supabase or local disk).
async function storeBuffer(buffer, filename, mimetype) {
  if (supa.enabled) {
    const { error } = await supa.client.storage
      .from(supa.bucket)
      .upload(filename, buffer, { contentType: mimetype, upsert: false });
    if (error) throw ApiError.badRequest(`Storage upload failed: ${error.message}`);
    return supa.client.storage.from(supa.bucket).getPublicUrl(filename).data.publicUrl;
  }
  await fs.promises.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return toPublicUrl(filename);
}

// Add one or more external image URLs to the media library.
// Each URL is downloaded into our own storage so it serves from our domain
// (no per-host whitelist, no remote 403 on render). If a download is blocked,
// the URL is saved as-is (reference only) so it still appears in the library.
async function saveFromUrl(urls, userId) {
  const list = (Array.isArray(urls) ? urls : [urls])
    .map((u) => String(u || '').trim())
    .filter(Boolean);
  if (!list.length) throw ApiError.badRequest('No image URL provided');

  const rows = [];
  for (const srcUrl of list) {
    if (!/^https?:\/\//i.test(srcUrl)) {
      throw ApiError.badRequest(`Invalid URL (must start with http:// or https://): ${srcUrl}`);
    }

    let baseName = 'image';
    try {
      baseName = decodeURIComponent(path.basename(new URL(srcUrl).pathname)) || 'image';
    } catch {
      /* keep default */
    }

    let buffer = null;
    let mime = null;
    try {
      const resp = await fetch(srcUrl, {
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/*,*/*;q=0.8',
        },
      });
      if (resp.ok) {
        const ct = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (ct.startsWith('image/')) {
          const ab = await resp.arrayBuffer();
          if (ab.byteLength && ab.byteLength <= URL_FETCH_MAX_BYTES) {
            buffer = Buffer.from(ab);
            mime = ct;
          }
        }
      }
    } catch {
      /* unreachable / blocked — fall through to reference row */
    }

    if (buffer && buffer.length) {
      // Normalize the extension to the real downloaded type, ignoring any
      // misleading extension in the source URL (e.g. a .png that is really WebP).
      const trueExt = MIME_EXT[mime] || path.extname(baseName).toLowerCase() || '.jpg';
      const stem = baseName.replace(/\.[a-z0-9]+$/i, '') || 'image';
      const named = `${stem}${trueExt}`;
      const filename = makeFilename(named);
      const url = await storeBuffer(buffer, filename, mime);
      rows.push({
        filename,
        original_name: named,
        url,
        mime_type: mime,
        size: buffer.length,
        uploaded_by: userId || null,
      });
    } else {
      // Could not download — keep a reference to the external URL as-is.
      rows.push({
        filename: `url-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`,
        original_name: baseName,
        url: srcUrl,
        mime_type: null,
        size: 0,
        uploaded_by: userId || null,
      });
    }
  }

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
