'use strict';

// Telegram bot notifications. Every send is best-effort: a failure (bot off,
// bad token, network error) never breaks the originating request.

const db = require('../../db/knex');
const settings = require('../settings/settings.service');

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ISO alpha-2 country code → flag emoji (regional indicator letters).
function flagEmoji(cc) {
  if (!cc || cc.length !== 2) return '';
  return cc
    .toUpperCase()
    .replace(/[A-Z]/g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

// "December 19, 2026 2:49 pm (UTC)"
function formatDateTime(d = new Date()) {
  const s = d.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  });
  // Normalize "Month D, YYYY at H:MM AM" → "Month D, YYYY H:MM pm (UTC)".
  return (
    s
      .replace(/\s+at\s+/, ' ')
      .replace(/,(\s*\d+:\d+)/, '$1')
      .replace(/\b(AM|PM)\b/, (m) => m.toLowerCase()) + ' (UTC)'
  );
}

// Rough device class from a user-agent string.
function deviceFromUA(ua) {
  if (!ua) return { label: 'Unknown', emoji: '🖥' };
  if (/\b(iPad|Tablet)\b/i.test(ua)) return { label: 'Tablet', emoji: '📱' };
  if (/\bMobi|Android.*Mobile|iPhone|iPod\b/i.test(ua)) return { label: 'Mobile', emoji: '📱' };
  return { label: 'Desktop', emoji: '🖥' };
}

const DIVIDER = '➖➖➖➖➖➖➖➖➖➖';

async function getConfig() {
  // Internal get() includes the secret bot_token.
  return settings.get('telegram');
}

async function siteName() {
  try {
    const g = await settings.get('general');
    return g.site_name || 'DD Accessories';
  } catch {
    return 'DD Accessories';
  }
}

// Low-level send. Returns true on success, false otherwise (never throws).
async function sendMessage(text) {
  try {
    const cfg = await getConfig();
    if (!cfg.enabled || !cfg.bot_token || !cfg.chat_id) return false;
    const res = await fetch(`https://api.telegram.org/bot${cfg.bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cfg.chat_id,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    return res.ok;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[telegram] send failed:', err.message);
    return false;
  }
}

// Admin "send test message" button.
async function sendTest() {
  const cfg = await getConfig();
  if (!cfg.enabled) throw new Error('Telegram notifications are disabled.');
  if (!cfg.bot_token || !cfg.chat_id) throw new Error('Bot token and chat ID are required.');
  const name = await siteName();
  const text =
    '✅ <b>Test notification</b>\n' +
    `🏠 <b>${esc(name)}</b>\n` +
    DIVIDER +
    `\n🕒 Date &amp; time: ${formatDateTime()}\n` +
    'Your Telegram bot is configured correctly.';
  const ok = await sendMessage(text);
  if (!ok) throw new Error('Telegram rejected the message - check the bot token and chat ID.');
}

// ---- Event notifications (each honours its per-event toggle) ----

async function notifyContact({ name, email, subject, message, ip }) {
  const cfg = await getConfig();
  if (!cfg.enabled || cfg.notify_contact === false) return;
  const site = await siteName();
  const text =
    '📬 <b>New Contact Form Submission</b>\n' +
    `🏠 <b>${esc(site)}</b>\n` +
    DIVIDER +
    `\n🕒 Date &amp; time: ${formatDateTime()}\n` +
    `👤 Name: ${esc(name)}\n` +
    `📧 Email: ${esc(email)}\n` +
    (subject ? `📝 Subject: ${esc(subject)}\n` : '') +
    (ip ? `🌐 IP address: ${esc(ip)}\n` : '') +
    `💬 Message:\n${esc(message)}`;
  await sendMessage(text);
}

const ORDER_EVENTS = {
  placed: { label: 'New Order Placed', emoji: '🛒' },
  paid: { label: 'Order Paid', emoji: '💰' },
  shipped: { label: 'Order Shipped', emoji: '📦' },
};

async function notifyOrder(orderId, event) {
  const cfg = await getConfig();
  if (!cfg.enabled || cfg.notify_orders === false) return;
  const order = await db('orders').where({ id: orderId }).first();
  if (!order) return;
  const [user, general, items] = await Promise.all([
    order.user_id ? db('users').select('name', 'email').where({ id: order.user_id }).first() : null,
    settings.get('general'),
    db('order_items').where({ order_id: orderId }),
  ]);
  const site = general.site_name || 'DD Accessories';
  const sym = general.currency_symbol || '₹';
  const ev = ORDER_EVENTS[event] || { label: 'Order Update', emoji: '🛒' };
  const itemLines = items
    .map((i) => `• ${esc(i.product_name)} ×${i.quantity} - ${sym}${Number(i.line_total || 0).toFixed(2)}`)
    .join('\n');
  const method = order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)';
  const text =
    `${ev.emoji} <b>${ev.label}</b>\n` +
    `🏠 <b>${esc(site)}</b>\n` +
    DIVIDER +
    `\n🕒 Date &amp; time: ${formatDateTime(order.created_at ? new Date(order.created_at) : new Date())}\n` +
    `🧾 Order: ${esc(order.order_number)}\n` +
    `📦 Status: ${esc(order.status)}\n` +
    (user ? `👤 Customer: ${esc(user.name)} (${esc(user.email)})\n` : '') +
    `💳 Payment: ${esc(method)}\n` +
    `💰 Total: ${sym}${Number(order.total || 0).toFixed(2)}\n` +
    (itemLines ? `\n🛍 Items:\n${itemLines}` : '');
  await sendMessage(text);
}

async function notifyVisit({ ip, title, url, path, country, countryCode, region, city, isp, userAgent }) {
  const cfg = await getConfig();
  if (!cfg.enabled || cfg.notify_visits !== true) return;
  const site = await siteName();
  const device = deviceFromUA(userAgent);
  const locParts = [`${flagEmoji(countryCode)} ${country || ''}`.trim(), region, city].filter(Boolean);
  const text =
    '👀 <b>New Website Visitor</b>\n' +
    `🏠 <b>${esc(site)}</b>\n` +
    DIVIDER +
    (title ? `\n📄 Page title: ${esc(title)}` : '') +
    `\n🕒 Date &amp; time: ${formatDateTime()}` +
    (url || path ? `\n🔗 Page: ${esc(url || path)}` : '') +
    (ip ? `\n🌐 IP address: ${esc(ip)}` : '') +
    (locParts.length ? `\n📍 Location: ${esc(locParts.join(' · '))}` : '') +
    (isp ? `\n📡 Network: ${esc(isp)}` : '') +
    `\n${device.emoji} Device: ${device.label}` +
    (userAgent ? `\n🧾 User agent: ${esc(userAgent)}` : '');
  await sendMessage(text);
}

module.exports = {
  sendMessage,
  sendTest,
  notifyContact,
  notifyOrder,
  notifyVisit,
};
