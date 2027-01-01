'use strict';

const nodemailer = require('nodemailer');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

// Default values for every settings category. Stored overrides are deep-merged
// on top of these, so new keys added here appear automatically.
const DEFAULTS = {
  general: {
    site_name: 'DD Accessories',
    tagline: 'Premium lifestyle accessories',
    logo_url: '',
    favicon_url: '', // browser tab icon; blank = framework default
    support_email: 'support@ddaccessories.com',
    support_phone: '',
    address: '',
    business_hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
    currency: 'INR',
    currency_symbol: '₹',
    maintenance_mode: false,
    maintenance_message: 'We are performing scheduled maintenance. Please check back soon.',
    // Social media links shown as icons in the storefront footer. Each entry is
    // { platform, href, enabled }; `platform` keys an icon in the frontend's
    // socialIcons catalogue. Managed from Settings → Social Links.
    social_links: [
      { platform: 'instagram', href: 'https://instagram.com', enabled: true },
      { platform: 'facebook', href: 'https://facebook.com', enabled: true },
      { platform: 'x', href: 'https://x.com', enabled: true },
      { platform: 'youtube', href: 'https://youtube.com', enabled: true },
      { platform: 'linkedin', href: 'https://linkedin.com', enabled: true },
      { platform: 'whatsapp', href: 'https://wa.me/910000000000', enabled: true },
    ],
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
    shipping_fee: 49,
    free_shipping_threshold: 999,
    tax_rate: 18, // percent
    // Trust badges shown on the product detail page.
    product_badges: [
      { title: 'Free shipping', hint: 'On orders over ₹999', enabled: true },
      { title: 'Easy returns', hint: '7-day return policy', enabled: true },
      { title: 'Secure checkout', hint: 'Protected payments', enabled: true },
    ],
  },
  homepage: {
    // Thin announcement bar shown at the very top of the storefront.
    announcement: {
      enabled: false,
      text: 'Free shipping on all orders over ₹999 🎉',
      link_label: '',
      link_href: '',
      dismissible: true,
      bg_color: '', // hex; blank = default brand colour
      text_color: '', // hex; blank = white
    },
    // Storefront hero slider (top of the home page). One or more slides that
    // auto-rotate; see normalizeHomepage() for legacy single-hero migration.
    hero: {
      enabled: true,
      autoplay: true,
      interval: 5, // seconds between slides
      slides: [
        {
          badge: 'New season · 2026',
          heading: 'Accessories that complete your style.',
          subheading:
            'Discover curated watches, bags, sunglasses, and jewellery. Premium quality, honest prices, secure checkout.',
          primary_label: 'Shop now',
          primary_href: '/products',
          secondary_label: 'View featured',
          secondary_href: '/products?featured=true',
          image_url: 'https://picsum.photos/seed/dd-hero/900/700',
        },
        {
          badge: 'Free shipping',
          heading: 'Premium looks, honest prices.',
          subheading: 'Free delivery on orders over ₹999, with easy 7-day returns on everything.',
          primary_label: 'Shop best value',
          primary_href: '/products?sort=price_asc',
          secondary_label: '',
          secondary_href: '',
          image_url: 'https://picsum.photos/seed/dd-hero-2/900/700',
        },
      ],
    },
    // Home-page sections: each can be shown/hidden, given a background
    // (colour or image) and, where it lists items, a display count.
    sections: {
      // category_ids: specific categories to feature (in order). Empty = show
      // the first `count` categories automatically.
      // blocks: when non-empty, each selected category becomes its own product
      // row on the home page, with its own item count and background.
      categories: { enabled: true, count: 6, category_ids: [], blocks: [], bg_color: '', bg_image: '', eyebrow: 'Made for the way you style', title: 'Built for every look', sub: 'Watches, bags, sunglasses, jewellery and more — curated for your everyday.' },
      featured: { enabled: true, count: 8, bg_color: '', bg_image: '', eyebrow: 'Customer favourites', title: 'The bestsellers', sub: 'The pieces our customers reach for first.' },
      new_arrivals: { enabled: true, count: 8, bg_color: '', bg_image: '', eyebrow: 'Just dropped', title: 'New arrivals', sub: 'Fresh picks added to the collection.' },
      value_props: { enabled: true, bg_color: '', bg_image: '', eyebrow: 'Why shop with us', title: 'Built on trust', sub: '' },
      // Dark brand-statement band with text on one side and an image on the other.
      brand_band: {
        enabled: true,
        eyebrow: 'DD Accessories × You',
        title: 'Crafted for everyday style',
        text: 'Premium lifestyle accessories, chosen with care and priced honestly. Discover the story behind DD Accessories.',
        button_label: 'Our story',
        button_href: '/about',
        image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
      },
    },
  },
  // Editable transactional email templates. Each has an on/off switch, a
  // subject and an HTML body; both support {{placeholder}} tokens that are
  // filled in when the email is sent (see email.service.js).
  email_templates: {
    order_placed: {
      enabled: true,
      subject: 'We’ve received your order {{order_number}}',
      body:
        '<p>Hi {{customer_name}},</p>\n' +
        '<p>Thanks for your order! We’ve received <strong>{{order_number}}</strong> and will email you again once it ships.</p>\n' +
        '{{order_items}}\n' +
        '<p><strong>Total: {{order_total}}</strong> &middot; Payment: {{payment_method}}</p>\n' +
        '<p>Shipping to: {{shipping_address}}</p>\n' +
        '<p>Questions? Reply to this email or write to {{support_email}}.</p>\n' +
        '<p>— {{site_name}}</p>',
    },
    admin_new_order: {
      enabled: true,
      subject: 'New order {{order_number}} — {{order_total}}',
      body:
        '<p>A new order has come in.</p>\n' +
        '<p><strong>{{order_number}}</strong> from {{customer_name}} ({{customer_email}})</p>\n' +
        '{{order_items}}\n' +
        '<p>Total: {{order_total}} &middot; Payment: {{payment_method}}</p>\n' +
        '<p>Ship to: {{shipping_address}}</p>',
    },
    order_confirmed: {
      enabled: true,
      subject: 'Order confirmed — {{order_number}}',
      body:
        '<p>Hi {{customer_name}},</p>\n' +
        '<p>Your order <strong>{{order_number}}</strong> has been confirmed. {{payment_line}}</p>\n' +
        '{{order_items}}\n' +
        '<p><strong>Total: {{order_total}}</strong></p>\n' +
        '<p>Thank you for shopping with {{site_name}}!</p>',
    },
    order_shipped: {
      enabled: true,
      subject: 'Your order {{order_number}} has shipped',
      body:
        '<p>Hi {{customer_name}},</p>\n' +
        '<p>Good news — your order <strong>{{order_number}}</strong> is on its way! 🚚</p>\n' +
        '{{order_items}}\n' +
        '<p>Shipping to: {{shipping_address}}</p>\n' +
        '<p>— {{site_name}}</p>',
    },
  },
  // Telegram bot notifications. When enabled and configured, the bot posts to
  // the given chat on contact-form submits, order events, and site visits.
  telegram: {
    enabled: false,
    bot_token: '', // secret — never returned to the client
    chat_id: '',
    notify_contact: true, // new contact-form messages
    notify_orders: true, // order placed / paid / shipped
    notify_visits: false, // every storefront visit (noisy) — off by default
  },
  payments: {
    // Which checkout methods customers can use.
    razorpay_enabled: true,
    cod_enabled: false,
    // Razorpay credentials (fall back to env vars when blank).
    razorpay_key_id: '',
    razorpay_key_secret: '', // secret — never returned to the client
    razorpay_webhook_secret: '', // secret — never returned to the client
  },
};

const CATEGORIES = Object.keys(DEFAULTS);
const SECRET_KEYS = {
  email: ['smtp_password'],
  payments: ['razorpay_key_secret', 'razorpay_webhook_secret'],
  telegram: ['bot_token'],
};

const EMPTY_SLIDE = {
  badge: '',
  heading: '',
  subheading: '',
  primary_label: '',
  primary_href: '',
  secondary_label: '',
  secondary_href: '',
  image_url: '',
  image_url_2: '', // second image, used by the 'duo' two-image split layout
  image_url_mobile: '', // optional full-bleed image shown on phones (< 640px)
  image_url_tablet: '', // optional full-bleed image shown on tablets (640–1024px)
  bg_color: '', // solid background colour (hex); blank = default brand gradient
  bg_image: '', // full-bleed background image URL; overrides bg_color when set
  text_align: 'center', // 'left' | 'center' | 'right' — text position for duo/centered
  // Per-slide layout: 'split' (text left / image right), 'split-reverse'
  // (image left / text right), 'centered' (full-bleed background with centered
  // text), or 'duo' (two images side by side with overlaid, aligned text).
  layout: 'split',
};

const EMPTY_CATEGORY_BLOCK = {
  id: '', // category id
  label: '', // optional heading override; blank = use the category name
  count: 8, // products to show for this category
  bg_color: '',
  bg_image: '',
};

// Normalizes the "Shop by category" section. Each `blocks` entry turns a
// category into its own product row with its own count/background. Legacy
// `category_ids` are migrated into blocks (using the section count) the first
// time, so older saved settings keep working.
function normalizeCategoriesSection(sec) {
  const defaults = DEFAULTS.homepage.sections.categories;
  const merged = { ...defaults, ...(sec || {}) };
  let blocks = Array.isArray(merged.blocks) ? merged.blocks : [];
  if (blocks.length === 0 && Array.isArray(merged.category_ids) && merged.category_ids.length) {
    blocks = merged.category_ids.map((id) => ({
      ...EMPTY_CATEGORY_BLOCK,
      id,
      count: Number(merged.count) > 0 ? Number(merged.count) : EMPTY_CATEGORY_BLOCK.count,
    }));
  }
  merged.blocks = blocks
    .filter((b) => b && b.id)
    .map((b) => ({
      ...EMPTY_CATEGORY_BLOCK,
      ...b,
      count: Number(b.count) > 0 ? Number(b.count) : EMPTY_CATEGORY_BLOCK.count,
    }));
  return merged;
}

// Ensures homepage.hero always uses the slider shape, migrating the legacy
// single-slide hero ({ heading, image_url, … }) into a one-item slides array.
function normalizeHomepage(hp) {
  const hero = hp.hero || {};
  let slides = Array.isArray(hero.slides) ? hero.slides : null;
  if (!slides) {
    slides = [
      {
        ...EMPTY_SLIDE,
        badge: hero.badge || '',
        heading: hero.heading || '',
        subheading: hero.subheading || '',
        primary_label: hero.primary_label || '',
        primary_href: hero.primary_href || '',
        secondary_label: hero.secondary_label || '',
        secondary_href: hero.secondary_href || '',
        image_url: hero.image_url || '',
      },
    ];
  }
  slides = slides.map((s) => ({ ...EMPTY_SLIDE, ...s }));

  // Sections: migrate the legacy boolean shape ({ featured: true }) to the
  // object shape ({ featured: { enabled, count, bg_color, bg_image } }).
  const sectionDefaults = DEFAULTS.homepage.sections;
  const sections = {};
  for (const key of Object.keys(sectionDefaults)) {
    const val = hp.sections ? hp.sections[key] : undefined;
    sections[key] =
      typeof val === 'boolean'
        ? { ...sectionDefaults[key], enabled: val }
        : { ...sectionDefaults[key], ...(val || {}) };
  }
  sections.categories = normalizeCategoriesSection(sections.categories);

  return {
    ...hp,
    announcement: { ...DEFAULTS.homepage.announcement, ...(hp.announcement || {}) },
    sections,
    hero: {
      enabled: hero.enabled !== false,
      autoplay: hero.autoplay !== false,
      interval: Number(hero.interval) > 0 ? Number(hero.interval) : 5,
      slides,
    },
  };
}

// Fill any missing sub-fields of each email template from the defaults, so a
// partially-saved template still has enabled/subject/body.
function normalizeEmailTemplates(et) {
  const defaults = DEFAULTS.email_templates;
  const out = {};
  for (const key of Object.keys(defaults)) {
    out[key] = { ...defaults[key], ...(et && et[key] ? et[key] : {}) };
  }
  return out;
}

async function getRaw(category) {
  const row = await db('settings').where({ category }).first();
  const merged = { ...DEFAULTS[category], ...(row ? row.data : {}) };
  if (category === 'homepage') return normalizeHomepage(merged);
  if (category === 'email_templates') return normalizeEmailTemplates(merged);
  return merged;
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
  const [general, seo, application, payments, homepage] = await Promise.all([
    getRaw('general'),
    getRaw('seo'),
    getRaw('application'),
    getRaw('payments'),
    getRaw('homepage'),
  ]);
  return {
    homepage: {
      announcement: homepage.announcement,
      hero: homepage.hero,
      sections: homepage.sections,
    },
    general: {
      site_name: general.site_name,
      tagline: general.tagline,
      logo_url: general.logo_url,
      favicon_url: general.favicon_url,
      support_email: general.support_email,
      support_phone: general.support_phone,
      address: general.address,
      business_hours: general.business_hours,
      currency: general.currency,
      currency_symbol: general.currency_symbol,
      maintenance_mode: general.maintenance_mode,
      maintenance_message: general.maintenance_message,
      social_links: Array.isArray(general.social_links) ? general.social_links : [],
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
      items_per_page: application.items_per_page,
      free_shipping_threshold: application.free_shipping_threshold,
      product_badges: Array.isArray(application.product_badges) ? application.product_badges : [],
    },
    // Only the non-sensitive on/off flags — never the keys.
    payments: {
      razorpay_enabled: payments.razorpay_enabled !== false,
      cod_enabled: Boolean(payments.cod_enabled),
    },
  };
}

// Resolved payment configuration for the payments module. Admin-saved
// values take precedence; blank fields fall back to environment variables.
async function getPaymentConfig() {
  const p = await getRaw('payments');
  const pick = (val, fallback) => (val && String(val).trim() ? val : fallback);
  return {
    razorpayEnabled: p.razorpay_enabled !== false,
    codEnabled: Boolean(p.cod_enabled),
    keyId: pick(p.razorpay_key_id, env.razorpay.keyId),
    keySecret: pick(p.razorpay_key_secret, env.razorpay.keySecret),
    webhookSecret: pick(p.razorpay_webhook_secret, env.razorpay.webhookSecret),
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

module.exports = {
  get,
  getAllMasked,
  getPublic,
  getCommerce,
  getPaymentConfig,
  update,
  sendTestEmail,
  sendMail,
  CATEGORIES,
};
