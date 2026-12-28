'use strict';

const Joi = require('joi');

const submit = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().required(),
  subject: Joi.string().max(160).allow('', null),
  message: Joi.string().min(5).max(3000).required(),
  // Simple math captcha — the client shows "a + b = ?" and sends the operands
  // and the user's answer; the route verifies answer === a + b.
  captcha_a: Joi.number().integer().min(0).max(99).required(),
  captcha_b: Joi.number().integer().min(0).max(99).required(),
  captcha_answer: Joi.number().integer().required(),
  // Honeypot — real browsers leave this empty; bots tend to fill every field.
  company: Joi.string().allow('').max(0),
});

const updateStatus = Joi.object({
  status: Joi.string().valid('new', 'read', 'archived').required(),
});

const listQuery = Joi.object({
  status: Joi.string().valid('new', 'read', 'archived'),
  q: Joi.string().max(160).allow(''),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
});

module.exports = { submit, updateStatus, listQuery };
