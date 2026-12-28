'use strict';

/**
 * Adds a payment_method column to orders so we can distinguish online
 * (Razorpay) checkout from Cash on Delivery (COD).
 */

exports.up = async function up(knex) {
  await knex.schema.alterTable('orders', (table) => {
    table.string('payment_method', 20).notNullable().defaultTo('razorpay');
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('orders', (table) => {
    table.dropColumn('payment_method');
  });
};
