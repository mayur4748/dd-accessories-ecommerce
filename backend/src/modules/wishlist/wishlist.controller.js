'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const service = require('./wishlist.service');

const list = asyncHandler(async (req, res) => ok(res, { wishlist: await service.list(req.user.id) }));

const add = asyncHandler(async (req, res) =>
  ok(res, { wishlist: await service.add(req.user.id, req.body.product_id) })
);

const remove = asyncHandler(async (req, res) =>
  ok(res, { wishlist: await service.remove(req.user.id, req.params.productId) })
);

module.exports = { list, add, remove };
