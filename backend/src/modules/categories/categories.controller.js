'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./categories.service');

const list = asyncHandler(async (req, res) =>
  ok(res, { categories: await service.list({ includeInactive: req.query.all === 'true' }) })
);

const tree = asyncHandler(async (req, res) => ok(res, { tree: await service.tree() }));

const getBySlug = asyncHandler(async (req, res) =>
  ok(res, { category: await service.getBySlug(req.params.slug) })
);

const create = asyncHandler(async (req, res) =>
  created(res, { category: await service.create(req.body) })
);

const update = asyncHandler(async (req, res) =>
  ok(res, { category: await service.update(req.params.id, req.body) })
);

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.id);
  return ok(res, { message: 'Category deleted' });
});

module.exports = { list, tree, getBySlug, create, update, remove };
