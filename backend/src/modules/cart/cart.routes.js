'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./cart.controller');
const schemas = require('./cart.validation');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.getCart);
router.post('/items', validate(schemas.addItem), controller.addItem);
router.patch('/items/:itemId', validate(schemas.updateItem), controller.updateItem);
router.delete('/items/:itemId', controller.removeItem);
router.delete('/', controller.clear);

module.exports = router;
