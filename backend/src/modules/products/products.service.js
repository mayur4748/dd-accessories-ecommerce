'use strict';

const slugify = require('slugify');
const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

const slug = (s) => slugify(s, { lower: true, strict: true });

const SORable = {
  newest: ['products.created_at', 'desc'],
  price_asc: ['products.price', 'asc'],
  price_desc: ['products.price', 'desc'],
  rating: ['products.rating_avg', 'desc'],
  name: ['products.name', 'asc'],
  // Admin-defined manual order (via the reorder endpoint).
  manual: ['products.sort_order', 'asc'],
};

// Attach a product's images + category name.
async function attachRelations(products) {
  if (!products.length) return products;
  const ids = products.map((p) => p.id);
  const images = await db('product_images').whereIn('product_id', ids).orderBy('sort_order');
  const byProduct = images.reduce((acc, img) => {
    (acc[img.product_id] = acc[img.product_id] || []).push(img);
    return acc;
  }, {});
  return products.map((p) => ({
    ...p,
    images: byProduct[p.id] || [],
    primary_image:
      (byProduct[p.id] || []).find((i) => i.is_primary)?.url ||
      (byProduct[p.id] || [])[0]?.url ||
      null,
  }));
}

async function list(query, { includeInactive = false } = {}) {
  const { q, category, minPrice, maxPrice, featured, inStock, sort, page, limit, is_active } = query;

  const base = db('products').leftJoin('categories', 'products.category_id', 'categories.id');

  if (!includeInactive) base.where('products.is_active', true);
  // Admin status filter: when viewing all, optionally narrow to active/hidden.
  else if (typeof is_active === 'boolean') base.where('products.is_active', is_active);
  if (category) base.where('categories.slug', category);
  if (typeof minPrice === 'number') base.where('products.price', '>=', minPrice);
  if (typeof maxPrice === 'number') base.where('products.price', '<=', maxPrice);
  if (typeof featured === 'boolean') base.where('products.is_featured', featured);
  if (inStock === true) base.where('products.stock', '>', 0);
  if (q) {
    // Full-text on name+description, plus partial ILIKE on name and SKU so admin
    // searches like a SKU fragment ("DD-00") or a partial name also match.
    const like = `%${q}%`;
    base.where((b) => {
      b.whereRaw(
        `to_tsvector('english', coalesce(products.name,'') || ' ' || coalesce(products.description,''))
         @@ plainto_tsquery('english', ?)`,
        [q]
      )
        .orWhere('products.name', 'ilike', like)
        .orWhere('products.sku', 'ilike', like);
    });
  }

  const countResult = await base.clone().clearSelect().clearOrder().count({ count: '*' }).first();
  const total = parseInt(countResult.count, 10);

  const [sortCol, sortDir] = SORable[sort] || SORable.newest;
  const offset = (page - 1) * limit;

  const rows = await base
    .clone()
    .select(
      'products.*',
      db.ref('categories.name').as('category_name'),
      db.ref('categories.slug').as('category_slug')
    )
    .orderBy(sortCol, sortDir)
    // Stable secondary order for manual sort (ties fall back to newest first).
    .modify((qb) => {
      if (sort === 'manual') qb.orderBy('products.created_at', 'desc');
    })
    .limit(limit)
    .offset(offset);

  const items = await attachRelations(rows);

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getBySlug(slugValue) {
  const product = await db('products')
    .leftJoin('categories', 'products.category_id', 'categories.id')
    .select(
      'products.*',
      db.ref('categories.name').as('category_name'),
      db.ref('categories.slug').as('category_slug')
    )
    .where('products.slug', slugValue)
    .first();
  if (!product) throw ApiError.notFound('Product not found');
  const [withRel] = await attachRelations([product]);

  const reviews = await db('reviews')
    .join('users', 'reviews.user_id', 'users.id')
    .select('reviews.id', 'reviews.rating', 'reviews.title', 'reviews.body', 'reviews.created_at', 'users.name as user_name')
    .where({ 'reviews.product_id': product.id, 'reviews.is_approved': true })
    .orderBy('reviews.created_at', 'desc');

  return { ...withRel, reviews };
}

async function getById(id) {
  const product = await db('products').where({ id }).first();
  if (!product) throw ApiError.notFound('Product not found');
  const [withRel] = await attachRelations([product]);
  return withRel;
}

async function create(data) {
  const { images = [], ...fields } = data;
  return db.transaction(async (trx) => {
    const payload = {
      ...fields,
      slug: fields.slug || slug(fields.name),
      attributes: JSON.stringify(fields.attributes || {}),
    };
    const [product] = await trx('products').insert(payload).returning('*');
    if (images.length) {
      await trx('product_images').insert(images.map((img) => ({ ...img, product_id: product.id })));
    }
    return product;
  });
}

async function update(id, data) {
  const { images, ...fields } = data;
  if (fields.name && !fields.slug) fields.slug = slug(fields.name);
  if (fields.attributes) fields.attributes = JSON.stringify(fields.attributes);
  return db.transaction(async (trx) => {
    const [product] = await trx('products')
      .where({ id })
      .update({ ...fields, updated_at: trx.fn.now() })
      .returning('*');
    if (!product) throw ApiError.notFound('Product not found');
    if (Array.isArray(images)) {
      await trx('product_images').where({ product_id: id }).del();
      if (images.length) {
        await trx('product_images').insert(images.map((img) => ({ ...img, product_id: id })));
      }
    }
    return product;
  });
}

async function remove(id) {
  const count = await db('products').where({ id }).del();
  if (!count) throw ApiError.notFound('Product not found');
}

// Persist a manual display order. `ids` is the full list of product ids in the
// desired order; each product's sort_order is set to its index.
async function reorder(ids) {
  await db.transaction(async (trx) => {
    await Promise.all(
      ids.map((id, index) =>
        trx('products').where({ id }).update({ sort_order: index, updated_at: trx.fn.now() })
      )
    );
  });
}

module.exports = { list, getBySlug, getById, create, update, remove, reorder };
