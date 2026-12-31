'use strict';

const Joi = require('joi');

const create = Joi.object({
  title: Joi.string().max(200).allow('', null),
  url: Joi.string().uri().max(600).required(),
  is_active: Joi.boolean().default(true),
  sort_order: Joi.number().integer().default(0),
});

const update = create.fork(['url'], (s) => s.optional()).min(1);

// Bulk import (parsed from a CSV on the client).
const importItems = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        title: Joi.string().max(200).allow('', null),
        url: Joi.string().uri().max(600).required(),
        is_active: Joi.boolean().default(true),
      })
    )
    .min(1)
    .max(1000)
    .required(),
});

module.exports = { create, update, importItems };
