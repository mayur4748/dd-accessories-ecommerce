'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./users.service');

const updateProfile = asyncHandler(async (req, res) =>
  ok(res, { user: await service.updateProfile(req.user.id, req.body) })
);

const changePassword = asyncHandler(async (req, res) => {
  await service.changePassword(req.user.id, req.body);
  return ok(res, { message: 'Password updated' });
});

const listAddresses = asyncHandler(async (req, res) =>
  ok(res, { addresses: await service.listAddresses(req.user.id) })
);

const createAddress = asyncHandler(async (req, res) =>
  created(res, { address: await service.createAddress(req.user.id, req.body) })
);

const updateAddress = asyncHandler(async (req, res) =>
  ok(res, { address: await service.updateAddress(req.user.id, req.params.id, req.body) })
);

const deleteAddress = asyncHandler(async (req, res) => {
  await service.deleteAddress(req.user.id, req.params.id);
  return ok(res, { message: 'Address deleted' });
});

module.exports = {
  updateProfile,
  changePassword,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
