'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./users.controller');
const schemas = require('./users.validation');

const router = express.Router();

router.use(authenticate);

router.patch('/me', validate(schemas.updateProfile), controller.updateProfile);
router.post('/me/password', validate(schemas.changePassword), controller.changePassword);

router.get('/me/addresses', controller.listAddresses);
router.post('/me/addresses', validate(schemas.address), controller.createAddress);
router.patch('/me/addresses/:id', validate(schemas.address), controller.updateAddress);
router.delete('/me/addresses/:id', controller.deleteAddress);

module.exports = router;
