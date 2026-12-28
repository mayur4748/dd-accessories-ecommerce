'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./pages.service');

const listPublished = asyncHandler(async (req, res) =>
  ok(res, { pages: await service.listPublished() })
);

const listAll = asyncHandler(async (req, res) => ok(res, { pages: await service.listAll() }));

const getBySlug = asyncHandler(async (req, res) =>
  ok(res, { page: await service.getBySlug(req.params.slug) })
);

const getById = asyncHandler(async (req, res) => ok(res, { page: await service.getById(req.params.id) }));

const create = asyncHandler(async (req, res) => created(res, { page: await service.create(req.body) }));

const update = asyncHandler(async (req, res) =>
  ok(res, { page: await service.update(req.params.id, req.body) })
);

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.id);
  return ok(res, { message: 'Page deleted' });
});

module.exports = { listPublished, listAll, getBySlug, getById, create, update, remove };
