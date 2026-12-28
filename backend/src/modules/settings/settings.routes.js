'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const service = require('./settings.service');
const sessions = require('./sessions.service');

const router = express.Router();
const REFRESH_COOKIE = 'dd_refresh';

// Public, non-sensitive settings for the storefront.
router.get(
  '/public',
  asyncHandler(async (req, res) => ok(res, { settings: await service.getPublic() }))
);

// Everything below is admin-only.
router.use(authenticate, authorize('admin'));

router.get('/', asyncHandler(async (req, res) => ok(res, { settings: await service.getAllMasked() })));

router.put(
  '/email', // explicit so secret handling is obvious; generic handler below covers the rest
  validate(
    Joi.object({
      enabled: Joi.boolean(),
      smtp_host: Joi.string().allow('').max(200),
      smtp_port: Joi.number().integer().min(1).max(65535),
      smtp_secure: Joi.boolean(),
      smtp_user: Joi.string().allow('').max(200),
      smtp_password: Joi.string().allow('').max(400),
      from_name: Joi.string().allow('').max(120),
      from_email: Joi.string().allow('').max(200),
    }).min(1)
  ),
  asyncHandler(async (req, res) => ok(res, { settings: await service.update('email', req.body) }))
);

// Generic category update (general, seo, notifications, application).
router.put(
  '/:category',
  validate(Joi.object().min(1)),
  asyncHandler(async (req, res) => ok(res, { settings: await service.update(req.params.category, req.body) }))
);

// Send a test email with the stored SMTP config.
router.post(
  '/email/test',
  validate(Joi.object({ to: Joi.string().email().required() })),
  asyncHandler(async (req, res) => {
    await service.sendTestEmail(req.body.to);
    return ok(res, { message: `Test email sent to ${req.body.to}` });
  })
);

// Send a test of one transactional template, rendered with sample data.
router.post(
  '/email-templates/test',
  validate(
    Joi.object({
      key: Joi.string().valid('order_placed', 'admin_new_order', 'order_confirmed', 'order_shipped').required(),
      to: Joi.string().email().required(),
    })
  ),
  asyncHandler(async (req, res) => {
    await require('../email/email.service').sendTest(req.body.key, req.body.to);
    return ok(res, { message: `Test email sent to ${req.body.to}` });
  })
);

// --- Active sessions (current admin user) ---
router.get(
  '/sessions/list',
  asyncHandler(async (req, res) =>
    ok(res, { sessions: await sessions.listForUser(req.user.id, req.cookies[REFRESH_COOKIE]) })
  )
);

router.post(
  '/sessions/revoke-all',
  asyncHandler(async (req, res) => {
    const count = await sessions.revokeAllExceptCurrent(req.user.id, req.cookies[REFRESH_COOKIE]);
    return ok(res, { message: `Revoked ${count} other session(s)` });
  })
);

router.delete(
  '/sessions/:id',
  asyncHandler(async (req, res) => {
    await sessions.revokeOne(req.user.id, req.params.id);
    return ok(res, { message: 'Session revoked' });
  })
);

module.exports = router;
