'use strict';

const Joi = require('joi');

const updateProfile = Joi.object({
  name: Joi.string().min(2).max(120),
  phone: Joi.string().max(20).allow('', null),
}).min(1);

const changePassword = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(100).required(),
});

const address = Joi.object({
  label: Joi.string().max(60).default('Home'),
  recipient: Joi.string().max(120).allow('', null),
  phone: Joi.string().max(20).allow('', null),
  line1: Joi.string().max(200).required(),
  line2: Joi.string().max(200).allow('', null),
  city: Joi.string().max(100).required(),
  state: Joi.string().max(100).required(),
  postal_code: Joi.string().max(20).required(),
  country: Joi.string().max(100).default('India'),
  is_default: Joi.boolean().default(false),
});

module.exports = { updateProfile, changePassword, address };
