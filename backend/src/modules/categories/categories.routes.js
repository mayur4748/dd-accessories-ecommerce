'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const controller = require('./categories.controller');
const schemas = require('./categories.validation');

const router = express.Router();

// Public
router.get('/', controller.list);
router.get('/tree', controller.tree);
router.get('/:slug', controller.getBySlug);

// Admin
router.put('/reorder', authenticate, authorize('admin'), validate(schemas.reorder), controller.reorder);
router.post('/', authenticate, authorize('admin'), validate(schemas.create), controller.create);
router.patch('/:id', authenticate, authorize('admin'), validate(schemas.update), controller.update);
router.delete('/:id', authenticate, authorize('admin'), controller.remove);

module.exports = router;
