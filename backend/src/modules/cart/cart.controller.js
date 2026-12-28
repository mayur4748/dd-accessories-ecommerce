'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const service = require('./cart.service');

const getCart = asyncHandler(async (req, res) => ok(res, { cart: await service.getCart(req.user.id) }));

const addItem = asyncHandler(async (req, res) =>
  ok(res, { cart: await service.addItem(req.user.id, req.body) })
);

const updateItem = asyncHandler(async (req, res) =>
  ok(res, { cart: await service.updateItem(req.user.id, req.params.itemId, req.body.quantity) })
);

const removeItem = asyncHandler(async (req, res) =>
  ok(res, { cart: await service.removeItem(req.user.id, req.params.itemId) })
);

const clear = asyncHandler(async (req, res) => ok(res, { cart: await service.clear(req.user.id) }));

module.exports = { getCart, addItem, updateItem, removeItem, clear };
