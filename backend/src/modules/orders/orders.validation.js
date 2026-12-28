'use strict';

const Joi = require('joi');

const addressShape = Joi.object({
  recipient: Joi.string().max(120).required(),
  phone: Joi.string().max(20).required(),
  line1: Joi.string().max(200).required(),
  line2: Joi.string().max(200).allow('', null),
  city: Joi.string().max(100).required(),
  state: Joi.string().max(100).required(),
  postal_code: Joi.string().max(20).required(),
  country: Joi.string().max(100).default('India'),
});

const create = Joi.object({
  shipping_address: addressShape.required(),
  billing_address: addressShape.optional(),
  notes: Joi.string().max(500).allow('', null),
  payment_method: Joi.string().valid('razorpay', 'cod').default('razorpay'),
});

const updateStatus = Joi.object({
  status: Joi.string()
    .valid('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
    .required(),
});

module.exports = { create, updateStatus };
