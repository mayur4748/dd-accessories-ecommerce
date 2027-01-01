'use strict';

const Razorpay = require('razorpay');
const env = require('./env');

// Lazily instantiate so the app can boot without keys in dev/demo.
let instance = null;

// A key is "configured" only if present and not a placeholder from .env.example.
function isPlaceholder(value) {
  return !value || value.includes('xxxx') || value.includes('change_me');
}

// Build a Razorpay client from explicit credentials (e.g. admin settings),
// or null when the keys are missing/placeholder. Not cached - keys can change.
function buildRazorpay(keyId, keySecret) {
  if (isPlaceholder(keyId) || isPlaceholder(keySecret)) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// Env-based client (legacy/default). Cached for reuse.
function getRazorpay() {
  if (isPlaceholder(env.razorpay.keyId) || isPlaceholder(env.razorpay.keySecret)) {
    return null;
  }
  if (!instance) {
    instance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return instance;
}

module.exports = { getRazorpay, buildRazorpay };
