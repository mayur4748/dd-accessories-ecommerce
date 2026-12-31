'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./image-urls.service');

const list = asyncHandler(async (req, res) =>
  ok(res, { imageUrls: await service.list({ includeInactive: req.query.all !== 'false' }) })
);

const create = asyncHandler(async (req, res) =>
  created(res, { imageUrl: await service.create(req.body, req.user.id) })
);

const update = asyncHandler(async (req, res) =>
  ok(res, { imageUrl: await service.update(req.params.id, req.body, req.user.id) })
);

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.id);
  return ok(res, { message: 'Image URL deleted' });
});

const importItems = asyncHandler(async (req, res) =>
  created(res, await service.bulkImport(req.body.items, req.user.id))
);

module.exports = { list, create, update, remove, importItems };
