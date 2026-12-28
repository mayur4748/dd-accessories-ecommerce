'use strict';

const Joi = require('joi');

const register = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().max(160).required(),
  password: Joi.string().min(8).max(100).required(),
  phone: Joi.string().max(20).allow('', null),
});

const login = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

module.exports = { register, login };
