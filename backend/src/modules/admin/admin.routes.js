'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const adminService = require('./admin.service');
const orderService = require('../orders/orders.service');
const orderSchemas = require('../orders/orders.validation');

const router = express.Router();

router.use(authenticate, authorize('admin'));

// Dashboard
router.get('/dashboard', asyncHandler(async (req, res) => ok(res, await adminService.dashboard())));

// Users
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { items, meta } = await adminService.listUsers({
      page: parseInt(req.query.page || '1', 10),
      limit: parseInt(req.query.limit || '20', 10),
    });
    return ok(res, { users: items }, meta);
  })
);

router.patch(
  '/users/:id/active',
  validate(Joi.object({ is_active: Joi.boolean().required() })),
  asyncHandler(async (req, res) =>
    ok(res, { user: await adminService.setUserActive(req.params.id, req.body.is_active) })
  )
);

// Orders
router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { items, meta } = await orderService.listAll({
      status: req.query.status,
      page: parseInt(req.query.page || '1', 10),
      limit: parseInt(req.query.limit || '20', 10),
    });
    return ok(res, { orders: items }, meta);
  })
);

router.get(
  '/orders/:id',
  asyncHandler(async (req, res) =>
    ok(res, { order: await orderService.getForUser(null, req.params.id, true) })
  )
);

router.patch(
  '/orders/:id/status',
  validate(orderSchemas.updateStatus),
  asyncHandler(async (req, res) =>
    ok(res, { order: await orderService.updateStatus(req.params.id, req.body.status) })
  )
);

module.exports = router;
