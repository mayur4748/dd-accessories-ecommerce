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

async function getConfig() {
  // Internal get() includes the secret bot_token.
  return settings.get('telegram');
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
  const ok = await sendMessage('✅ <b>Test notification</b>\nYour DD Accessories Telegram bot is configured correctly.');
  if (!ok) throw new Error('Telegram rejected the message — check the bot token and chat ID.');
}

// ---- Event notifications (each honours its per-event toggle) ----

async function notifyContact({ name, email, subject, message, ip }) {
  const cfg = await getConfig();
  if (!cfg.enabled || cfg.notify_contact === false) return;
  const text =
    '📬 <b>New contact message</b>\n' +
    `<b>Name:</b> ${esc(name)}\n` +
    `<b>Email:</b> ${esc(email)}\n` +
    (subject ? `<b>Subject:</b> ${esc(subject)}\n` : '') +
    (ip ? `<b>IP:</b> ${esc(ip)}\n` : '') +
    `\n${esc(message)}`;
  await sendMessage(text);
}

const ORDER_EVENT_LABELS = {
  placed: '🛒 New order placed',
  paid: '💰 Order paid',
  shipped: '📦 Order shipped',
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
  const sym = general.currency_symbol || '₹';
  const itemLines = items
    .map((i) => `• ${esc(i.product_name)} ×${i.quantity} — ${sym}${Number(i.line_total || 0).toFixed(2)}`)
    .join('\n');
  const method = order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)';
  const text =
    `${ORDER_EVENT_LABELS[event] || '🛒 Order update'}\n` +
    `<b>Order:</b> ${esc(order.order_number)}\n` +
    `<b>Status:</b> ${esc(order.status)}\n` +
    (user ? `<b>Customer:</b> ${esc(user.name)} (${esc(user.email)})\n` : '') +
    `<b>Payment:</b> ${esc(method)}\n` +
    `<b>Total:</b> ${sym}${Number(order.total || 0).toFixed(2)}\n` +
    (itemLines ? `\n${itemLines}` : '');
  await sendMessage(text);
}

async function notifyVisit({ ip, country, city, path, referrer, userAgent }) {
  const cfg = await getConfig();
  if (!cfg.enabled || cfg.notify_visits !== true) return;
  const loc = [city, country].filter(Boolean).join(', ');
  const text =
    '👀 <b>New site visit</b>\n' +
    (ip ? `<b>IP:</b> ${esc(ip)}\n` : '') +
    (loc ? `<b>Location:</b> ${esc(loc)}\n` : '') +
    (path ? `<b>Page:</b> ${esc(path)}\n` : '') +
    (referrer ? `<b>Referrer:</b> ${esc(referrer)}\n` : '') +
    (userAgent ? `<b>Device:</b> ${esc(userAgent)}` : '');
  await sendMessage(text);
}

module.exports = {
  sendMessage,
  sendTest,
  notifyContact,
  notifyOrder,
  notifyVisit,
};
