'use strict';

const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

// Recompute a product's rating aggregate inside the given transaction.
async function recomputeRating(trx, productId) {
  const agg = await trx('reviews')
    .where({ product_id: productId, is_approved: true })
    .avg({ avg: 'rating' })
    .count({ count: '*' })
    .first();
  await trx('products')
    .where({ id: productId })
    .update({
      rating_avg: Number(agg.avg || 0).toFixed(1),
      rating_count: parseInt(agg.count, 10),
    });
}

async function upsert(userId, productId, { rating, title, body }) {
  return db.transaction(async (trx) => {
    const product = await trx('products').where({ id: productId }).first();
    if (!product) throw ApiError.notFound('Product not found');

    await trx('reviews')
      .insert({ product_id: productId, user_id: userId, rating, title, body })
      .onConflict(['product_id', 'user_id'])
      .merge({ rating, title, body, updated_at: trx.fn.now() });

    await recomputeRating(trx, productId);
    return trx('reviews').where({ product_id: productId, user_id: userId }).first();
  });
}

async function remove(userId, reviewId, isAdmin) {
  return db.transaction(async (trx) => {
    const review = await trx('reviews').where({ id: reviewId }).first();
    if (!review) throw ApiError.notFound('Review not found');
    if (!isAdmin && review.user_id !== userId) throw ApiError.forbidden();
    await trx('reviews').where({ id: reviewId }).del();
    await recomputeRating(trx, review.product_id);
  });
}

module.exports = { upsert, remove };
