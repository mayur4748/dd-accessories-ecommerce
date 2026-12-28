'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./reviews.service');

const router = express.Router();

const reviewSchema = Joi.object({
  product_id: Joi.string().uuid().required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().max(160).allow('', null),
  body: Joi.string().max(2000).allow('', null),
});

router.use(authenticate);

router.post(
  '/',
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const { product_id, ...rest } = req.body;
    const review = await service.upsert(req.user.id, product_id, rest);
    return created(res, { review });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await service.remove(req.user.id, req.params.id, req.user.role === 'admin');
    return ok(res, { message: 'Review removed' });
  })
);

module.exports = router;
