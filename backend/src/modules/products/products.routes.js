'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const controller = require('./products.controller');
const schemas = require('./products.validation');

const router = express.Router();

// Public catalog
router.get('/', validate(schemas.listQuery, 'query'), controller.list);
// Admin list (includes inactive) — defined before :slug to avoid clash
router.get('/admin/all', authenticate, authorize('admin'), validate(schemas.listQuery, 'query'), controller.adminList);
router.get('/:slug', controller.getBySlug);

// Admin mutations
router.put('/reorder', authenticate, authorize('admin'), validate(schemas.reorder), controller.reorder);
router.post('/', authenticate, authorize('admin'), validate(schemas.create), controller.create);
router.patch('/:id', authenticate, authorize('admin'), validate(schemas.update), controller.update);
router.delete('/:id', authenticate, authorize('admin'), controller.remove);

module.exports = router;
