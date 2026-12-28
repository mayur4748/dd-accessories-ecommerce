'use strict';

const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

async function getOrCreateCart(userId, trx = db) {
  let cart = await trx('carts').where({ user_id: userId }).first();
  if (!cart) {
    [cart] = await trx('carts').insert({ user_id: userId }).returning('*');
  }
  return cart;
}

// Returns the full cart with items, product info, and computed totals.
async function getCart(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await db('cart_items')
    .join('products', 'cart_items.product_id', 'products.id')
    .leftJoin('product_images', function join() {
      this.on('product_images.product_id', '=', 'products.id').andOn(
        'product_images.is_primary',
        '=',
        db.raw('true')
      );
    })
    .select(
      'cart_items.id',
      'cart_items.product_id',
      'cart_items.quantity',
      'cart_items.unit_price',
      'products.name',
      'products.slug',
      'products.stock',
      'products.is_active',
      db.ref('product_images.url').as('image')
    )
    .where('cart_items.cart_id', cart.id)
    .orderBy('cart_items.created_at', 'asc');

  const lines = items.map((it) => ({
    ...it,
    line_total: Number((Number(it.unit_price) * it.quantity).toFixed(2)),
  }));
  const subtotal = Number(lines.reduce((sum, l) => sum + l.line_total, 0).toFixed(2));

  return {
    id: cart.id,
    items: lines,
    summary: {
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal,
      currency: 'INR',
    },
  };
}

async function addItem(userId, { product_id, quantity }) {
  return db.transaction(async (trx) => {
    const product = await trx('products').where({ id: product_id, is_active: true }).first();
    if (!product) throw ApiError.notFound('Product not available');

    const cart = await getOrCreateCart(userId, trx);
    const existing = await trx('cart_items').where({ cart_id: cart.id, product_id }).first();
    const newQty = (existing?.quantity || 0) + quantity;
    if (newQty > product.stock) throw ApiError.badRequest(`Only ${product.stock} in stock`);

    if (existing) {
      await trx('cart_items')
        .where({ id: existing.id })
        .update({ quantity: newQty, unit_price: product.price, updated_at: trx.fn.now() });
    } else {
      await trx('cart_items').insert({
        cart_id: cart.id,
        product_id,
        quantity,
        unit_price: product.price,
      });
    }
  }).then(() => getCart(userId));
}

async function updateItem(userId, itemId, quantity) {
  return db.transaction(async (trx) => {
    const cart = await getOrCreateCart(userId, trx);
    const item = await trx('cart_items').where({ id: itemId, cart_id: cart.id }).first();
    if (!item) throw ApiError.notFound('Cart item not found');
    const product = await trx('products').where({ id: item.product_id }).first();
    if (quantity > product.stock) throw ApiError.badRequest(`Only ${product.stock} in stock`);
    await trx('cart_items')
      .where({ id: itemId })
      .update({ quantity, unit_price: product.price, updated_at: trx.fn.now() });
  }).then(() => getCart(userId));
}

async function removeItem(userId, itemId) {
  const cart = await getOrCreateCart(userId);
  await db('cart_items').where({ id: itemId, cart_id: cart.id }).del();
  return getCart(userId);
}

async function clear(userId) {
  const cart = await getOrCreateCart(userId);
  await db('cart_items').where({ cart_id: cart.id }).del();
  return getCart(userId);
}

module.exports = { getCart, getOrCreateCart, addItem, updateItem, removeItem, clear };
