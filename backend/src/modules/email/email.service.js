'use strict';

// Transactional email built from the admin-editable templates in the
// `email_templates` settings category. Every send is best-effort: a failure
// (SMTP off, bad template) never breaks the originating request.

const db = require('../../db/knex');
const settings = require('../settings/settings.service');

function safeParse(v) {
  if (!v) return null;
  if (typeof v === 'object') return v;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

// Replace {{token}} placeholders. Unknown tokens render as empty strings.
function render(str, vars) {
  return String(str == null ? '' : str).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) =>
    k in vars && vars[k] != null ? String(vars[k]) : ''
  );
}

function formatAddress(addr) {
  if (!addr) return '';
  const parts = [addr.name, addr.line1, addr.line2, addr.city, addr.state, addr.postal_code, addr.country, addr.phone];
  return parts.filter(Boolean).join(', ');
}

// Build the full variable set for an order-based email.
async function orderVars(orderId) {
  const order = await db('orders').where({ id: orderId }).first();
  if (!order) return null;
  const [items, user, general] = await Promise.all([
    db('order_items').where({ order_id: orderId }),
    db('users').select('name', 'email').where({ id: order.user_id }).first(),
    settings.get('general'),
  ]);

  const sym = general.currency_symbol || '₹';
  const money = (n) => `${sym}${Number(n || 0).toFixed(2)}`;

  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">${i.product_name}</td>` +
        `<td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center">×${i.quantity}</td>` +
        `<td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">${money(i.line_total)}</td></tr>`
    )
    .join('');
  const itemsHtml =
    '<table style="border-collapse:collapse;width:100%;max-width:520px;margin:12px 0;font-size:14px">' +
    '<thead><tr>' +
    '<th style="padding:6px 10px;text-align:left;border-bottom:2px solid #ddd">Item</th>' +
    '<th style="padding:6px 10px;text-align:center;border-bottom:2px solid #ddd">Qty</th>' +
    '<th style="padding:6px 10px;text-align:right;border-bottom:2px solid #ddd">Total</th>' +
    `</tr></thead><tbody>${rows}</tbody></table>`;

  const isCod = order.payment_method === 'cod';

  return {
    site_name: general.site_name || 'DD Accessories',
    support_email: general.support_email || '',
    customer_name: (user && user.name) || 'there',
    customer_email: (user && user.email) || '',
    order_number: order.order_number,
    order_status: order.status,
    order_date: new Date(order.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
    order_subtotal: money(order.subtotal),
    order_shipping: order.shipping_fee > 0 ? money(order.shipping_fee) : 'Free',
    order_tax: money(order.tax),
    order_total: money(order.total),
    order_items: itemsHtml,
    shipping_address: formatAddress(safeParse(order.shipping_address)),
    payment_method: isCod ? 'Cash on Delivery' : 'Online (Razorpay)',
    payment_line: isCod
      ? `It will be paid by Cash on Delivery. Amount due: ${money(order.total)}.`
      : `It has been paid online. Total: ${money(order.total)}.`,
    _order: order,
    _customerEmail: (user && user.email) || '',
  };
}

// Render + send one template to a recipient. Skips when the template is off.
async function sendTemplate(key, to, vars, extra = {}) {
  if (!to) return;
  const templates = await settings.get('email_templates');
  const t = templates[key];
  if (!t || t.enabled === false) return;
  const allVars = { ...vars, ...extra };
  await settings.sendMail({
    to,
    subject: render(t.subject, allVars),
    html: render(t.body, allVars),
  });
}

async function adminRecipient() {
  const [notifications, general] = await Promise.all([settings.get('notifications'), settings.get('general')]);
  return notifications.admin_notification_email || general.support_email || '';
}

async function sendOrderPlaced(orderId) {
  const vars = await orderVars(orderId);
  if (!vars) return;
  await sendTemplate('order_placed', vars._customerEmail, vars);
}

async function sendAdminNewOrder(orderId) {
  const vars = await orderVars(orderId);
  if (!vars) return;
  await sendTemplate('admin_new_order', await adminRecipient(), vars);
}

async function sendOrderConfirmed(orderId, paymentLine) {
  const vars = await orderVars(orderId);
  if (!vars) return;
  await sendTemplate('order_confirmed', vars._customerEmail, vars, paymentLine ? { payment_line: paymentLine } : {});
}

async function sendOrderShipped(orderId) {
  const vars = await orderVars(orderId);
  if (!vars) return;
  await sendTemplate('order_shipped', vars._customerEmail, vars);
}

// Sample data used for previews and test sends (keeps the editor usable
// without a real order). Mirrors the storefront styling.
function sampleVars() {
  const items =
    '<table style="border-collapse:collapse;width:100%;max-width:520px;margin:12px 0;font-size:14px">' +
    '<thead><tr><th style="padding:6px 10px;text-align:left;border-bottom:2px solid #ddd">Item</th>' +
    '<th style="padding:6px 10px;text-align:center;border-bottom:2px solid #ddd">Qty</th>' +
    '<th style="padding:6px 10px;text-align:right;border-bottom:2px solid #ddd">Total</th></tr></thead><tbody>' +
    '<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">Aviator Sunglasses</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center">×1</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">₹1,299.00</td></tr>' +
    '<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">Fast Charging Cable</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center">×2</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">₹698.00</td></tr>' +
    '</tbody></table>';
  return {
    site_name: 'DD Accessories',
    support_email: 'support@ddaccessories.com',
    customer_name: 'Asha Verma',
    customer_email: 'asha@example.com',
    order_number: 'DD-SAMPLE-123456',
    order_status: 'paid',
    order_date: new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
    order_subtotal: '₹1,997.00',
    order_shipping: 'Free',
    order_tax: '₹359.46',
    order_total: '₹2,356.46',
    order_items: items,
    shipping_address: 'Asha Verma, 12 MG Road, Pune, Maharashtra, 411001, India',
    payment_method: 'Online (Razorpay)',
    payment_line: 'It has been paid online. Total: ₹2,356.46.',
  };
}

// Send a test email for one template, rendered with sample data.
async function sendTest(key, to) {
  const templates = await settings.get('email_templates');
  const t = templates[key];
  if (!t) throw new Error('Unknown email template');
  const vars = sampleVars();
  await settings.sendMail({
    to,
    subject: `[Test] ${render(t.subject, vars)}`,
    html: render(t.body, vars),
  });
}

module.exports = {
  render,
  sampleVars,
  sendTemplate,
  sendOrderPlaced,
  sendAdminNewOrder,
  sendOrderConfirmed,
  sendOrderShipped,
  sendTest,
};
