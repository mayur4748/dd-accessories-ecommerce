'use strict';

const slugify = require('slugify');
const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

const slug = (s) => slugify(s, { lower: true, strict: true });

// Published pages only — for the public footer / navigation.
async function listPublished() {
  return db('pages')
    .select('id', 'slug', 'title', 'sort_order')
    .where({ is_published: true })
    .orderBy('sort_order')
    .orderBy('title');
}

// All pages — for the admin list.
async function listAll() {
  return db('pages').select('*').orderBy('sort_order').orderBy('title');
}

async function getBySlug(slugValue, { publishedOnly = true } = {}) {
  const q = db('pages').where({ slug: slugValue });
  if (publishedOnly) q.andWhere({ is_published: true });
  const page = await q.first();
  if (!page) throw ApiError.notFound('Page not found');
  return page;
}

async function getById(id) {
  const page = await db('pages').where({ id }).first();
  if (!page) throw ApiError.notFound('Page not found');
  return page;
}

async function create(data) {
  const payload = { ...data, slug: data.slug ? slug(data.slug) : slug(data.title) };
  const exists = await db('pages').where({ slug: payload.slug }).first();
  if (exists) throw ApiError.conflict('A page with this slug already exists');
  const [page] = await db('pages').insert(payload).returning('*');
  return page;
}

async function update(id, data) {
  const fields = { ...data };
  if (fields.slug) fields.slug = slug(fields.slug);
  if (fields.slug) {
    const clash = await db('pages').where({ slug: fields.slug }).andWhereNot({ id }).first();
    if (clash) throw ApiError.conflict('A page with this slug already exists');
  }
  const [page] = await db('pages')
    .where({ id })
    .update({ ...fields, updated_at: db.fn.now() })
    .returning('*');
  if (!page) throw ApiError.notFound('Page not found');
  return page;
}

async function remove(id) {
  const count = await db('pages').where({ id }).del();
  if (!count) throw ApiError.notFound('Page not found');
}

module.exports = { listPublished, listAll, getBySlug, getById, create, update, remove };
