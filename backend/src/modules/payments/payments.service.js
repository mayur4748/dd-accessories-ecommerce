'use strict';

const crypto = require('crypto');
const db = require('../../db/knex');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { getRazorpay } = require('../../config/razorpay');
const orderService = require('../orders/orders.service');
const settingsService = require('../settings/settings.service');

// Best-effort "order confirmed" email, gated by the Notifications setting.
async function notifyOrderPaid(order) {
  try {
    const [notifications, user] = await Promise.all([
      settingsService.get('notifications'),
      db('users').select('email', 'name').where({ id: order.user_id }).first(),
    ]);
    if (!notifications.notify_order_placed || !user) return;
    await settingsService.sendMail({
      to: user.email,
      subject: `Order confirmed — ${order.order_number}`,
      html: `<p>Hi ${user.name},</p><p>Your order <strong>${order.order_number}</strong> has been confirmed and paid. Total: ${order.currency} ${order.total}.</p><p>Thank you for shopping with DD Accessories!</p>`,
    });
  } catch (_) {
    /* best-effort */
  }
}

// Create (or reuse) a Razorpay order for one of our orders and persist a payment row.
async function createPaymentOrder(userId, orderId) {
  const order = await db('orders').where({ id: orderId, user_id: userId }).first();
  if (!order) throw ApiError.notFound('Order not found');
  if (order.status !== 'pending') throw ApiError.badRequest('Order is not awaiting payment');

  const amountPaise = Math.round(Number(order.total) * 100);
  const rzp = getRazorpay();

  let providerOrder;
  if (rzp) {
    providerOrder = await rzp.orders.create({
      amount: amountPaise,
      currency: order.currency,
      receipt: order.order_number,
      notes: { order_id: order.id },
    });
  } else {
    // Demo/mock mode when keys are absent — lets the flow be exercised end-to-end.
    providerOrder = { id: `order_mock_${order.order_number}`, amount: amountPaise, currency: order.currency };
  }

  await db('payments')
    .insert({
      order_id: order.id,
      provider: 'razorpay',
      provider_order_id: providerOrder.id,
      amount: order.total,
      currency: order.currency,
      status: 'created',
      raw: JSON.stringify(providerOrder),
    })
    .onConflict('order_id')
    .merge({
      provider_order_id: providerOrder.id,
      status: 'created',
      updated_at: db.fn.now(),
    });

  return {
    keyId: env.razorpay.keyId || 'mock',
    orderId: order.id,
    orderNumber: order.order_number,
    providerOrderId: providerOrder.id,
    amount: amountPaise,
    currency: order.currency,
    mock: !rzp,
  };
}

function verifySignature(providerOrderId, paymentId, signature) {
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${providerOrderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

// Verify a client-side payment handshake and mark the order paid.
async function confirmPayment(userId, payload) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = payload;

  const payment = await db('payments').where({ provider_order_id: razorpay_order_id }).first();
  if (!payment) throw ApiError.notFound('Payment record not found');

  const order = await db('orders').where({ id: payment.order_id, user_id: userId }).first();
  if (!order) throw ApiError.forbidden();

  const isMock = razorpay_order_id.startsWith('order_mock_');
  if (!isMock) {
    const valid = verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!valid) {
      await db('payments').where({ id: payment.id }).update({ status: 'failed' });
      throw ApiError.badRequest('Payment signature verification failed');
    }
  }

  await db.transaction(async (trx) => {
    await trx('payments').where({ id: payment.id }).update({
      provider_payment_id: razorpay_payment_id || `pay_mock_${order.order_number}`,
      provider_signature: razorpay_signature || 'mock',
      status: 'captured',
      updated_at: trx.fn.now(),
    });
    await orderService.markPaid(order.id, trx);
  });

  notifyOrderPaid(order); // fire-and-forget
  return orderService.getForUser(userId, order.id);
}

// Razorpay webhook — verify payload HMAC and reconcile payment status.
function verifyWebhookSignature(rawBody, signature) {
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}

async function handleWebhook(rawBody, signature) {
  if (!verifyWebhookSignature(rawBody, signature)) {
    throw ApiError.badRequest('Invalid webhook signature');
  }
  const event = JSON.parse(rawBody.toString());
  const entity = event.payload?.payment?.entity;
  if (!entity) return;

  const payment = await db('payments').where({ provider_order_id: entity.order_id }).first();
  if (!payment) return;

  if (event.event === 'payment.captured' && payment.status !== 'captured') {
    await db.transaction(async (trx) => {
      await trx('payments').where({ id: payment.id }).update({
        provider_payment_id: entity.id,
        status: 'captured',
        raw: JSON.stringify(entity),
        updated_at: trx.fn.now(),
      });
      await orderService.markPaid(payment.order_id, trx);
    });
  } else if (event.event === 'payment.failed') {
    await db('payments').where({ id: payment.id }).update({ status: 'failed' });
  }
}

module.exports = { createPaymentOrder, confirmPayment, handleWebhook };
