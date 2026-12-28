'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./orders.controller');
const schemas = require('./orders.validation');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(schemas.create), controller.create);
router.get('/', controller.listMine);
router.get('/:id', controller.getOne);

module.exports = router;
