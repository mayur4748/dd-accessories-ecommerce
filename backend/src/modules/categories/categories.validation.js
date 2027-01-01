'use strict';

const Joi = require('joi');

const create = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  slug: Joi.string().max(140),
  description: Joi.string().allow('', null),
  parent_id: Joi.string().uuid().allow(null),
  image_url: Joi.string().uri().max(500).allow('', null),
  is_active: Joi.boolean().default(true),
  sort_order: Joi.number().integer().default(0),
});

const update = create.fork(['name'], (s) => s.optional()).min(1);

const reorder = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).min(1).required(),
});

module.exports = { create, update, reorder };
