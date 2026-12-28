'use strict';

const Joi = require('joi');

const create = Joi.object({
  title: Joi.string().min(2).max(200).required(),
  slug: Joi.string().max(160),
  content: Joi.string().allow('').default(''),
  meta_title: Joi.string().max(200).allow('', null),
  meta_description: Joi.string().max(320).allow('', null),
  is_published: Joi.boolean().default(true),
  sort_order: Joi.number().integer().default(0),
});

const update = create.fork(['title'], (s) => s.optional()).min(1);

module.exports = { create, update };
