'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./wishlist.controller');

const router = express.Router();
const addSchema = Joi.object({ product_id: Joi.string().uuid().required() });

router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(addSchema), controller.add);
router.delete('/:productId', controller.remove);

module.exports = router;
