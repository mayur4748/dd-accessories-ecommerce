'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./orders.service');

const create = asyncHandler(async (req, res) =>
  created(res, { order: await service.createFromCart(req.user.id, req.body) })
);

const listMine = asyncHandler(async (req, res) =>
  ok(res, { orders: await service.listForUser(req.user.id) })
);

const getOne = asyncHandler(async (req, res) =>
  ok(res, {
    order: await service.getForUser(req.user.id, req.params.id, req.user.role === 'admin'),
  })
);

module.exports = { create, listMine, getOne };
