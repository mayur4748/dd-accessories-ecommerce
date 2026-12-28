'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const controller = require('./pages.controller');
const schemas = require('./pages.validation');

const router = express.Router();

// Admin — list every page, including unpublished (must precede '/:slug').
router.get('/admin/all', authenticate, authorize('admin'), controller.listAll);
router.get('/admin/:id', authenticate, authorize('admin'), controller.getById);

// Public
router.get('/', controller.listPublished);
router.get('/:slug', controller.getBySlug);

// Admin writes
router.post('/', authenticate, authorize('admin'), validate(schemas.create), controller.create);
router.patch('/:id', authenticate, authorize('admin'), validate(schemas.update), controller.update);
router.delete('/:id', authenticate, authorize('admin'), controller.remove);

module.exports = router;
