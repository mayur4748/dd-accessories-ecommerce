'use strict';

const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');
const settingsService = require('../settings/settings.service');

function generateOrderNumber() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `DD-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

// Create an order from the user's cart. Decrements stock atomically.
async function createFromCart(userId, { shipping_address, billing_address, notes, payment_method }) {
  return db.transaction(async (trx) => {
    const cart = await trx('carts').where({ user_id: userId }).first();
    if (!cart) throw ApiError.badRequest('Cart is empty');

    const items = await trx('cart_items')
      .join('products', 'cart_items.product_id', 'products.id')
      .select(
        'cart_items.product_id',
        'cart_items.quantity',
        'products.name',
        'products.sku',
        'products.price',
        'products.stock',
        'products.is_active'
      )
      .where('cart_items.cart_id', cart.id)
      .forUpdate();

    if (!items.length) throw ApiError.badRequest('Cart is empty');

    let subtotal = 0;
    const orderItems = [];
    for (const it of items) {
      if (!it.is_active) throw ApiError.badRequest(`"${it.name}" is no longer available`);
      if (it.quantity > it.stock) throw ApiError.badRequest(`"${it.name}" has only ${it.stock} in stock`);
      const lineTotal = Number((Number(it.price) * it.quantity).toFixed(2));
      subtotal += lineTotal;
      orderItems.push({
        product_id: it.product_id,
        product_name: it.name,
        sku: it.sku,
        unit_price: it.price,
        quantity: it.quantity,
        line_total: lineTotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const { shippingFee, freeShippingThreshold, taxRate } = await settingsService.getCommerce();
    const shipping_fee = subtotal >= freeShippingThreshold ? 0 : shippingFee;
    const tax = Number((subtotal * taxRate).toFixed(2));
    const total = Number((subtotal + shipping_fee + tax).toFixed(2));

    const [order] = await trx('orders')
      .insert({
        user_id: userId,
        order_number: generateOrderNumber(),
        status: 'pending',
        payment_method: payment_method === 'cod' ? 'cod' : 'razorpay',
        subtotal,
        shipping_fee,
        tax,
        total,
        currency: 'INR',
        shipping_address: JSON.stringify(shipping_address),
        billing_address: JSON.stringify(billing_address || shipping_address),
        notes: notes || null,
      })
      .returning('*');

    await trx('order_items').insert(orderItems.map((oi) => ({ ...oi, order_id: order.id })));

    // Decrement stock.
    for (const it of items) {
      await trx('products').where({ id: it.product_id }).decrement('stock', it.quantity);
    }

    // Clear cart.
    await trx('cart_items').where({ cart_id: cart.id }).del();

    return order;
  }).then((order) => {
    // Best-effort notifications once the order is committed.
    const email = require('../email/email.service');
    email.sendOrderPlaced(order.id).catch(() => {});
    email.sendAdminNewOrder(order.id).catch(() => {});
    require('../telegram/telegram.service').notifyOrder(order.id, 'placed').catch(() => {});
    return order;
  });
}

async function listForUser(userId) {
  return db('orders').where({ user_id: userId }).orderBy('created_at', 'desc');
}

// Attach a thumbnail (primary product image, else first) to each order item.
// Products may have been deleted (product_id null) — those items get image_url null.
async function attachItemImages(items) {
  if (!items.length) return items;
  const ids = [...new Set(items.map((i) => i.product_id).filter(Boolean))];
  if (!ids.length) return items.map((i) => ({ ...i, image_url: null }));
  const images = await db('product_images').whereIn('product_id', ids).orderBy('sort_order');
  const byProduct = images.reduce((acc, img) => {
    (acc[img.product_id] = acc[img.product_id] || []).push(img);
    return acc;
  }, {});
  return items.map((i) => ({
    ...i,
    image_url:
      (byProduct[i.product_id] || []).find((x) => x.is_primary)?.url ||
      (byProduct[i.product_id] || [])[0]?.url ||
      null,
  }));
}

async function getForUser(userId, orderId, isAdmin = false) {
  const query = db('orders').where({ id: orderId });
  if (!isAdmin) query.andWhere({ user_id: userId });
  const order = await query.first();
  if (!order) throw ApiError.notFound('Order not found');
  const items = await attachItemImages(await db('order_items').where({ order_id: order.id }));
  const payment = await db('payments').where({ order_id: order.id }).first();
  return { ...order, items, payment: payment || null };
}

async function updateStatus(orderId, status) {
  const valid = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
  if (!valid.includes(status)) throw ApiError.badRequest('Invalid status');
  const [order] = await db('orders')
    .where({ id: orderId })
    .update({ status, updated_at: db.fn.now() })
    .returning('*');
  if (!order) throw ApiError.notFound('Order not found');
  if (status === 'shipped') {
    require('../email/email.service').sendOrderShipped(order.id).catch(() => {});
    require('../telegram/telegram.service').notifyOrder(order.id, 'shipped').catch(() => {});
  }
  return order;
}

async function markPaid(orderId, trx = db) {
  await trx('orders')
    .where({ id: orderId })
    .update({ status: 'paid', placed_at: trx.fn.now(), updated_at: trx.fn.now() });
}

// Cash on Delivery: order is confirmed and moves into fulfilment, but
// stays unpaid (payment is collected on delivery).
async function markCodConfirmed(orderId, trx = db) {
  await trx('orders')
    .where({ id: orderId })
    .update({ status: 'processing', placed_at: trx.fn.now(), updated_at: trx.fn.now() });
}

async function listAll({ status, page = 1, limit = 20 }) {
  const base = db('orders');
  if (status) base.where({ status });
  const countRow = await base.clone().count({ count: '*' }).first();
  const rows = await base
    .clone()
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset((page - 1) * limit);
  return {
    items: rows,
    meta: { total: parseInt(countRow.count, 10), page, limit },
  };
}

module.exports = {
  createFromCart,
  listForUser,
  getForUser,
  updateStatus,
  markPaid,
  markCodConfirmed,
  listAll,
};
