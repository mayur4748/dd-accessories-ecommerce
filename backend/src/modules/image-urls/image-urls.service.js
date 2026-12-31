'use strict';

const path = require('path');
const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');
const mediaService = require('../media/media.service');

// Derive a readable title from the URL's file name when none is given.
function titleFromUrl(url) {
  try {
    const base = decodeURIComponent(path.basename(new URL(url).pathname));
    return base.replace(/\.[a-z0-9]+$/i, '') || 'Image';
  } catch {
    return 'Image';
  }
}

// Create a media-library row this entry owns, and return its id. Each entry
// owns its own row so toggling the entry off can safely remove exactly it.
async function mirrorToMedia(url, userId) {
  try {
    const [row] = await mediaService.saveFromUrl([url], userId);
    return row ? row.id : null;
  } catch {
    // Never block the entry if the media mirror fails.
    return null;
  }
}

// Remove the owned media row, ignoring failures.
async function unmirror(mediaId) {
  if (mediaId) await mediaService.remove(mediaId).catch(() => {});
}

async function list({ includeInactive = true } = {}) {
  const q = db('image_urls').select('*').orderBy('sort_order').orderBy('created_at', 'desc');
  if (!includeInactive) q.where({ is_active: true });
  return q;
}

async function getById(id) {
  const row = await db('image_urls').where({ id }).first();
  if (!row) throw ApiError.notFound('Image URL not found');
  return row;
}

async function create(data, userId) {
  const url = data.url;
  const is_active = data.is_active !== undefined ? data.is_active : true;
  // Only active entries are mirrored into the media library.
  const media_id = is_active ? await mirrorToMedia(url, userId) : null;
  const payload = {
    title: (data.title && data.title.trim()) || titleFromUrl(url),
    url,
    is_active,
    sort_order: data.sort_order || 0,
    media_id,
    created_by: userId || null,
  };
  const [row] = await db('image_urls').insert(payload).returning('*');
  return row;
}

async function update(id, data, userId) {
  const current = await getById(id);
  const patch = { ...data, updated_at: db.fn.now() };

  const nextActive = data.is_active !== undefined ? data.is_active : current.is_active;
  const nextUrl = data.url || current.url;
  const urlChanged = Boolean(data.url && data.url !== current.url);

  // Auto-update the title when the URL changes and the title was the default.
  if (urlChanged && !data.title && (!current.title || current.title === titleFromUrl(current.url))) {
    patch.title = titleFromUrl(nextUrl);
  }

  // Keep the media-library mirror in sync with the On/Off status and the URL:
  // present only while active.
  if (nextActive) {
    if (urlChanged) {
      await unmirror(current.media_id);
      patch.media_id = await mirrorToMedia(nextUrl, userId);
    } else if (!current.media_id) {
      patch.media_id = await mirrorToMedia(nextUrl, userId);
    }
  } else if (current.media_id) {
    await unmirror(current.media_id);
    patch.media_id = null;
  }

  const [row] = await db('image_urls').where({ id }).update(patch).returning('*');
  return row;
}

async function remove(id) {
  const row = await getById(id);
  await db('image_urls').where({ id }).del();
  // Best-effort: drop the linked media-library row too.
  if (row.media_id) {
    await mediaService.remove(row.media_id).catch(() => {});
  }
}

// Bulk-create from parsed CSV rows. Skips duplicates and invalid rows,
// reporting counts so the admin sees what happened.
async function bulkImport(items, userId) {
  const created = [];
  const skipped = [];
  for (const item of items) {
    const url = String(item.url || '').trim();
    if (!/^https?:\/\//i.test(url)) {
      skipped.push({ url, reason: 'invalid URL' });
      continue;
    }
    const dup = await db('image_urls').where({ url }).first();
    if (dup) {
      skipped.push({ url, reason: 'already exists' });
      continue;
    }
    const row = await create({ title: item.title, url, is_active: item.is_active }, userId);
    created.push(row);
  }
  return { created, imported: created.length, skipped };
}

module.exports = { list, getById, create, update, remove, bulkImport };
