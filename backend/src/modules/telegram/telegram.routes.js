'use strict';

const express = require('express');
const Joi = require('joi');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/response');
const service = require('./telegram.service');

const router = express.Router();

// True for localhost / private ranges where geolocation is pointless.
function isPrivateIp(ip) {
  if (!ip) return true;
  const v = ip.replace(/^::ffff:/, '');
  return (
    v === '127.0.0.1' ||
    v === '::1' ||
    v.startsWith('10.') ||
    v.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(v) ||
    v === 'localhost'
  );
}

// Best-effort geolocation via the free ip-api.com service. Never throws.
async function geolocate(ip) {
  if (isPrivateIp(ip)) return {};
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,countryCode,regionName,city,isp`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return {};
    const data = await res.json();
    if (data.status !== 'success') return {};
    return {
      country: data.country,
      countryCode: data.countryCode,
      region: data.regionName,
      city: data.city,
      isp: data.isp,
    };
  } catch {
    return {};
  }
}

// Public: record a storefront visit and (if enabled) notify Telegram. The
// frontend calls this once per browser session. IP is derived server-side.
router.post(
  '/visit',
  validate(
    Joi.object({
      title: Joi.string().max(300).allow('', null),
      url: Joi.string().max(600).allow('', null),
      path: Joi.string().max(300).allow('', null),
    })
  ),
  asyncHandler(async (req, res) => {
    const ip = req.ip;
    const userAgent = req.get('user-agent');
    const { title, url, path } = req.body;
    // Fire-and-forget so the response is instant and never blocks on geo/API.
    (async () => {
      const geo = await geolocate(ip);
      await service.notifyVisit({ ip, title, url, path, userAgent, ...geo });
    })().catch(() => {});
    return ok(res, { message: 'ok' });
  })
);

// Admin: send a test message to verify the bot configuration.
router.post(
  '/test',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    await service.sendTest();
    return ok(res, { message: 'Test message sent to Telegram.' });
  })
);

module.exports = router;
