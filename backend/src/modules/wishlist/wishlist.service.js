'use strict';

const db = require('../../db/knex');

async function list(userId) {
  return db('wishlists')
    .join('products', 'wishlists.product_id', 'products.id')
    .leftJoin('product_images', function join() {
      this.on('product_images.product_id', '=', 'products.id').andOn(
        'product_images.is_primary',
        '=',
        db.raw('true')
      );
    })
    .select(
      'wishlists.id',
      'wishlists.product_id',
      'products.name',
      'products.slug',
      'products.price',
      'products.compare_at_price',
      'products.stock',
      'products.rating_avg',
      db.ref('product_images.url').as('image')
    )
    .where('wishlists.user_id', userId)
    .orderBy('wishlists.created_at', 'desc');
}

async function add(userId, productId) {
  await db('wishlists')
    .insert({ user_id: userId, product_id: productId })
    .onConflict(['user_id', 'product_id'])
    .ignore();
  return list(userId);
}

async function remove(userId, productId) {
  await db('wishlists').where({ user_id: userId, product_id: productId }).del();
  return list(userId);
}

module.exports = { list, add, remove };
