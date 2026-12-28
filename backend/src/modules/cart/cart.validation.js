'use strict';

const Joi = require('joi');

const addItem = Joi.object({
  product_id: Joi.string().uuid().required(),
  quantity: Joi.number().integer().min(1).max(99).default(1),
});

const updateItem = Joi.object({
  quantity: Joi.number().integer().min(1).max(99).required(),
});

module.exports = { addItem, updateItem };
