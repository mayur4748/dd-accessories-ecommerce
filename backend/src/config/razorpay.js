'use strict';

const Razorpay = require('razorpay');
const env = require('./env');

// Lazily instantiate so the app can boot without keys in dev/demo.
let instance = null;

// A key is "configured" only if present and not a placeholder from .env.example.
function isPlaceholder(value) {
  return !value || value.includes('xxxx') || value.includes('change_me');
}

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

module.exports = { getRazorpay };
