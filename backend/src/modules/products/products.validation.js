'use strict';

const Joi = require('joi');

const listQuery = Joi.object({
  q: Joi.string().max(160).allow(''),
  category: Joi.string().max(140).allow(''), // slug
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  featured: Joi.boolean(),
  inStock: Joi.boolean(),
  is_active: Joi.boolean(), // admin status filter (active / hidden)
  // Default to the admin-curated manual order; other values override it.
  sort: Joi.string().valid('newest', 'price_asc', 'price_desc', 'rating', 'name', 'manual').default('manual'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(60).default(12),
});

const imageSchema = Joi.object({
  url: Joi.string().uri().max(500).required(),
  alt: Joi.string().max(200).allow('', null),
  is_primary: Joi.boolean().default(false),
  sort_order: Joi.number().integer().default(0),
});

const create = Joi.object({
  category_id: Joi.string().uuid().allow(null),
  name: Joi.string().min(2).max(200).required(),
  slug: Joi.string().max(220),
  description: Joi.string().allow('', null),
  sku: Joi.string().max(80).allow('', null),
  price: Joi.number().min(0).required(),
  compare_at_price: Joi.number().min(0).allow(null),
  currency: Joi.string().length(3).default('INR'),
  stock: Joi.number().integer().min(0).default(0),
  is_active: Joi.boolean().default(true),
  is_featured: Joi.boolean().default(false),
  sort_order: Joi.number().integer().min(0),
  attributes: Joi.object().default({}),
  images: Joi.array().items(imageSchema).default([]),
});

const update = create.fork(['name', 'price'], (s) => s.optional()).min(1);

const reorder = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).min(1).required(),
});

module.exports = { listQuery, create, update, reorder };
