'use strict';

const nodemailer = require('nodemailer');
const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

// Default values for every settings category. Stored overrides are deep-merged
// on top of these, so new keys added here appear automatically.
const DEFAULTS = {
  general: {
    site_name: 'DD Accessories',
    tagline: 'Premium lifestyle accessories',
    logo_url: '',
    support_email: 'support@ddaccessories.com',
    support_phone: '',
    address: '',
    currency: 'INR',
    currency_symbol: '₹',
    maintenance_mode: false,
    maintenance_message: 'We are performing scheduled maintenance. Please check back soon.',
  },
  email: {
    enabled: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_password: '', // secret — never returned to the client
    from_name: 'DD Accessories',
    from_email: '',
  },
  seo: {
    meta_title: 'DD Accessories — Premium Lifestyle Accessories',
    meta_description: 'Shop premium watches, bags, sunglasses, jewellery and more at DD Accessories.',
    meta_keywords: 'accessories, watches, bags, sunglasses, jewellery, online shopping',
    og_image: '',
    twitter_handle: '',
    google_analytics_id: '',
    robots_index: true,
    // Raw custom code injected site-wide (analytics, pixels, verification tags…).
    head_scripts: '',
    body_start_scripts: '',
    body_end_scripts: '',
  },
  notifications: {
    notify_order_placed: true,
    notify_order_shipped: true,
    notify_low_stock: true,
    low_stock_threshold: 10,
    admin_notification_email: '',
  },
  application: {
    items_per_page: 12,
    enable_reviews: true,
    enable_wishlist: true,
    enable_cod: false,
    shipping_fee: 49,
    free_shipping_threshold: 999,
    tax_rate: 18, // percent
  },
};

const CATEGORIES = Object.keys(DEFAULTS);
const SECRET_KEYS = { email: ['smtp_password'] };

async function getRaw(category) {
  const row = await db('settings').where({ category }).first();
  return { ...DEFAULTS[category], ...(row ? row.data : {}) };
}

// Full settings for a given category, including secrets (internal use only).
async function get(category) {
  if (!DEFAULTS[category]) throw ApiError.notFound('Unknown settings category');
  return getRaw(category);
}

function maskCategory(category, data) {
  const secrets = SECRET_KEYS[category] || [];
  const clone = { ...data };
  for (const key of secrets) {
    clone[`${key}_set`] = Boolean(clone[key]);
    delete clone[key];
  }
  return clone;
}

// All categories with secrets masked — for the admin settings UI.
async function getAllMasked() {
  const result = {};
  for (const category of CATEGORIES) {
    result[category] = maskCategory(category, await getRaw(category));
  }
  return result;
}

// Public, non-sensitive subset for the storefront.
async function getPublic() {
  const [general, seo, application] = await Promise.all([
    getRaw('general'),
    getRaw('seo'),
    getRaw('application'),
  ]);
  return {
    general: {
      site_name: general.site_name,
      tagline: general.tagline,
      logo_url: general.logo_url,
      support_email: general.support_email,
      support_phone: general.support_phone,
      currency: general.currency,
      currency_symbol: general.currency_symbol,
      maintenance_mode: general.maintenance_mode,
      maintenance_message: general.maintenance_message,
    },
    seo: {
      meta_title: seo.meta_title,
      meta_description: seo.meta_description,
      meta_keywords: seo.meta_keywords,
      og_image: seo.og_image,
      twitter_handle: seo.twitter_handle,
      google_analytics_id: seo.google_analytics_id,
      robots_index: seo.robots_index,
      head_scripts: seo.head_scripts,
      body_start_scripts: seo.body_start_scripts,
      body_end_scripts: seo.body_end_scripts,
    },
    application: {
      enable_reviews: application.enable_reviews,
      enable_wishlist: application.enable_wishlist,
      enable_cod: application.enable_cod,
      items_per_page: application.items_per_page,
      free_shipping_threshold: application.free_shipping_threshold,
    },
  };
}

// Commerce parameters consumed by the orders module.
async function getCommerce() {
  const app = await getRaw('application');
  return {
    shippingFee: Number(app.shipping_fee) || 0,
    freeShippingThreshold: Number(app.free_shipping_threshold) || 0,
    taxRate: (Number(app.tax_rate) || 0) / 100,
  };
}

async function update(category, patch) {
  if (!DEFAULTS[category]) throw ApiError.notFound('Unknown settings category');

  const current = await getRaw(category);
  const next = { ...current, ...patch };

  // Preserve existing secrets when the client sends an empty/omitted value.
  for (const key of SECRET_KEYS[category] || []) {
    if (patch[key] === undefined || patch[key] === '') next[key] = current[key];
  }

  await db('settings')
    .insert({ category, data: JSON.stringify(next), updated_at: db.fn.now() })
    .onConflict('category')
    .merge({ data: JSON.stringify(next), updated_at: db.fn.now() });

  return maskCategory(category, next);
}

function buildTransport(cfg) {
  if (!cfg.smtp_host) throw ApiError.badRequest('SMTP host is not configured');
  return nodemailer.createTransport({
    host: cfg.smtp_host,
    port: Number(cfg.smtp_port) || 587,
    secure: Boolean(cfg.smtp_secure),
    auth: cfg.smtp_user ? { user: cfg.smtp_user, pass: cfg.smtp_password } : undefined,
  });
}

// Send a test email using the stored SMTP configuration.
async function sendTestEmail(to) {
  const cfg = await getRaw('email');
  const transport = buildTransport(cfg);
  const from = `${cfg.from_name || 'DD Accessories'} <${cfg.from_email || cfg.smtp_user}>`;
  await transport.sendMail({
    from,
    to,
    subject: 'DD Accessories — SMTP test email',
    text: 'This is a test email. Your SMTP settings are working correctly. 🎉',
    html: '<p>This is a test email. Your SMTP settings are working correctly. 🎉</p>',
  });
}

// Fire-and-forget transactional email. Never throws (best-effort).
async function sendMail({ to, subject, html, text }) {
  try {
    const cfg = await getRaw('email');
    if (!cfg.enabled || !cfg.smtp_host) return;
    const transport = buildTransport(cfg);
    const from = `${cfg.from_name || 'DD Accessories'} <${cfg.from_email || cfg.smtp_user}>`;
    await transport.sendMail({ from, to, subject, html, text });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[mail] send failed:', err.message);
  }
}

module.exports = { get, getAllMasked, getPublic, getCommerce, update, sendTestEmail, sendMail, CATEGORIES };
