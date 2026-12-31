'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const controller = require('./image-urls.controller');
const schemas = require('./image-urls.validation');

const router = express.Router();

// All image-URL management is admin-only.
router.use(authenticate, authorize('admin'));

router.get('/', controller.list);
router.post('/', validate(schemas.create), controller.create);
router.post('/import', validate(schemas.importItems), controller.importItems);
router.patch('/:id', validate(schemas.update), controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
