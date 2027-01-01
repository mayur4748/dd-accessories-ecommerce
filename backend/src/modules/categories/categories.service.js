'use strict';

const slugify = require('slugify');
const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

const slug = (s) => slugify(s, { lower: true, strict: true });

async function list({ includeInactive = false } = {}) {
  const q = db('categories').select('*').orderBy('sort_order').orderBy('name');
  if (!includeInactive) q.where({ is_active: true });
  return q;
}

// Build a nested tree from the flat list.
async function tree() {
  const rows = await list();
  const byId = new Map(rows.map((c) => [c.id, { ...c, children: [] }]));
  const roots = [];
  byId.forEach((node) => {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

async function getBySlug(slugValue) {
  const category = await db('categories').where({ slug: slugValue }).first();
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

async function create(data) {
  const payload = { ...data, slug: data.slug || slug(data.name) };
  const [category] = await db('categories').insert(payload).returning('*');
  return category;
}

async function update(id, data) {
  if (data.name && !data.slug) data.slug = slug(data.name);

  const current = await db('categories').where({ id }).first();
  if (!current) throw ApiError.notFound('Category not found');

  // Only keep the fields that actually differ from what's stored. This way
  // re-saving a category with no real edits is a no-op - updated_at is left
  // untouched instead of being bumped on every Save.
  const changes = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== current[key]) changes[key] = value;
  }

  // Nothing changed - skip the write entirely and return the row as-is.
  if (Object.keys(changes).length === 0) return current;

  const [category] = await db('categories')
    .where({ id })
    .update({ ...changes, updated_at: db.fn.now() })
    .returning('*');
  return category;
}

async function remove(id) {
  const count = await db('categories').where({ id }).del();
  if (!count) throw ApiError.notFound('Category not found');
}

// Persist a manual display order. `ids` is the full list of category ids in the
// desired order; each category's sort_order is set to its index.
async function reorder(ids) {
  await db.transaction(async (trx) => {
    await Promise.all(
      ids.map((id, index) =>
        trx('categories').where({ id }).update({ sort_order: index, updated_at: trx.fn.now() })
      )
    );
  });
}

module.exports = { list, tree, getBySlug, create, update, remove, reorder };
