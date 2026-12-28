'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const settingsService = require('../settings/settings.service');

const router = express.Router();

const contactSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().required(),
  subject: Joi.string().max(160).allow('', null),
  message: Joi.string().min(5).max(3000).required(),
});

// Public contact form — emails the configured support address (best-effort).
router.post(
  '/',
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;
    const general = await settingsService.get('general');
    const to = general.support_email;
    if (to) {
      await settingsService.sendMail({
        to,
        subject: `[Contact] ${subject || 'New message'} — from ${name}`,
        text: `From: ${name} <${email}>\n\n${message}`,
        html: `<p><strong>From:</strong> ${name} &lt;${email}&gt;</p><p>${String(message).replace(/\n/g, '<br>')}</p>`,
      });
    }
    return ok(res, { message: 'Thanks for reaching out! We will get back to you soon.' });
  })
);

module.exports = router;
