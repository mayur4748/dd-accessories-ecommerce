'use strict';

const express = require('express');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const settingsService = require('../settings/settings.service');
const service = require('./contact.service');
const schemas = require('./contact.validation');

const router = express.Router();

// Public contact form — stores the message and emails the configured support
// address (best-effort, never blocks the response).
router.post(
  '/',
  validate(schemas.submit),
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;

    const saved = await service.create({
      name,
      email,
      subject: subject || null,
      message,
      ip: req.ip,
    });

    // Fire-and-forget notification email to support.
    settingsService
      .get('general')
      .then((general) => {
        const to = general.support_email;
        if (!to) return null;
        return settingsService.sendMail({
          to,
          subject: `[Contact] ${subject || 'New message'} — from ${name}`,
          text: `From: ${name} <${email}>\n\n${message}`,
          html: `<p><strong>From:</strong> ${name} &lt;${email}&gt;</p><p>${String(message).replace(/\n/g, '<br>')}</p>`,
        });
      })
      .catch(() => {});

    return created(res, {
      id: saved.id,
      message: 'Thanks for reaching out! We will get back to you soon.',
    });
  })
);

// ---- Admin management ----
router.use(authenticate, authorize('admin'));

router.get(
  '/',
  validate(schemas.listQuery, 'query'),
  asyncHandler(async (req, res) => {
    const { messages, meta } = await service.list(req.query);
    return ok(res, { messages }, meta);
  })
);

router.get('/stats', asyncHandler(async (req, res) => ok(res, { stats: await service.stats() })));

router.get('/:id', asyncHandler(async (req, res) => ok(res, { message: await service.get(req.params.id) })));

router.patch(
  '/:id/status',
  validate(schemas.updateStatus),
  asyncHandler(async (req, res) =>
    ok(res, { message: await service.updateStatus(req.params.id, req.body.status) })
  )
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await service.remove(req.params.id);
    return ok(res, { message: 'Message deleted' });
  })
);

module.exports = router;
