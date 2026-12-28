'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const service = require('./payments.service');

const router = express.Router();

const createSchema = Joi.object({ order_id: Joi.string().uuid().required() });
const codSchema = Joi.object({ order_id: Joi.string().uuid().required() });
const confirmSchema = Joi.object({
  razorpay_order_id: Joi.string().required(),
  razorpay_payment_id: Joi.string().allow('', null),
  razorpay_signature: Joi.string().allow('', null),
});

// Create a provider order (Razorpay checkout handshake).
router.post(
  '/create-order',
  authenticate,
  validate(createSchema),
  asyncHandler(async (req, res) =>
    ok(res, { payment: await service.createPaymentOrder(req.user.id, req.body.order_id) })
  )
);

// Place a Cash on Delivery order (no online payment handshake).
router.post(
  '/cod',
  authenticate,
  validate(codSchema),
  asyncHandler(async (req, res) =>
    ok(res, { order: await service.placeCodOrder(req.user.id, req.body.order_id) })
  )
);

// Confirm client-side payment and mark the order paid.
router.post(
  '/confirm',
  authenticate,
  validate(confirmSchema),
  asyncHandler(async (req, res) =>
    ok(res, { order: await service.confirmPayment(req.user.id, req.body) })
  )
);

// Razorpay webhook — needs raw body for HMAC verification.
router.post(
  '/webhook',
  express.raw({ type: '*/*' }),
  asyncHandler(async (req, res) => {
    await service.handleWebhook(req.body, req.headers['x-razorpay-signature']);
    res.json({ success: true });
  })
);

module.exports = router;
