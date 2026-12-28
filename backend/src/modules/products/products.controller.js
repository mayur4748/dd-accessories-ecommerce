'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./products.service');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.list(req.query);
  return ok(res, { products: items }, meta);
});

const adminList = asyncHandler(async (req, res) => {
  const { items, meta } = await service.list(req.query, { includeInactive: true });
  return ok(res, { products: items }, meta);
});

const getBySlug = asyncHandler(async (req, res) =>
  ok(res, { product: await service.getBySlug(req.params.slug) })
);

const create = asyncHandler(async (req, res) =>
  created(res, { product: await service.create(req.body) })
);

const update = asyncHandler(async (req, res) =>
  ok(res, { product: await service.update(req.params.id, req.body) })
);

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.id);
  return ok(res, { message: 'Product deleted' });
});

module.exports = { list, adminList, getBySlug, create, update, remove };
