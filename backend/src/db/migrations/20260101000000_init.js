'use strict';

/**
 * Initial schema for DD Accessories.
 * See docs/SCHEMA.md for the full data model.
 */

exports.up = async function up(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS pgcrypto');

  const timestamps = (table) => {
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now());
  };
  const uuidPk = (table) =>
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));

  // users
  await knex.schema.createTable('users', (table) => {
    uuidPk(table);
    table.string('name', 120).notNullable();
    table.string('email', 160).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.string('phone', 20);
    table.string('role', 20).notNullable().defaultTo('customer');
    table.boolean('is_active').notNullable().defaultTo(true);
    timestamps(table);
  });

  // addresses
  await knex.schema.createTable('addresses', (table) => {
    uuidPk(table);
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('label', 60).defaultTo('Home');
    table.string('recipient', 120);
    table.string('phone', 20);
    table.string('line1', 200).notNullable();
    table.string('line2', 200);
    table.string('city', 100).notNullable();
    table.string('state', 100).notNullable();
    table.string('postal_code', 20).notNullable();
    table.string('country', 100).notNullable().defaultTo('India');
    table.boolean('is_default').notNullable().defaultTo(false);
    timestamps(table);
    table.index('user_id');
  });

  // categories (self-referencing)
  await knex.schema.createTable('categories', (table) => {
    uuidPk(table);
    table.string('name', 120).notNullable();
    table.string('slug', 140).notNullable().unique();
    table.text('description');
    table.uuid('parent_id').references('id').inTable('categories').onDelete('SET NULL');
    table.string('image_url', 500);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.integer('sort_order').notNullable().defaultTo(0);
    timestamps(table);
    table.index('parent_id');
  });

  // products
  await knex.schema.createTable('products', (table) => {
    uuidPk(table);
    table.uuid('category_id').references('id').inTable('categories').onDelete('SET NULL');
    table.string('name', 200).notNullable();
    table.string('slug', 220).notNullable().unique();
    table.text('description');
    table.string('sku', 80).unique();
    table.decimal('price', 10, 2).notNullable();
    table.decimal('compare_at_price', 10, 2);
    table.string('currency', 3).notNullable().defaultTo('INR');
    table.integer('stock').notNullable().defaultTo(0);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.boolean('is_featured').notNullable().defaultTo(false);
    table.decimal('rating_avg', 2, 1).notNullable().defaultTo(0);
    table.integer('rating_count').notNullable().defaultTo(0);
    table.jsonb('attributes').notNullable().defaultTo('{}');
    timestamps(table);
    table.index('category_id');
    table.index('is_featured');
  });
  await knex.raw(
    `CREATE INDEX products_search_idx ON products
     USING gin (to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'')))`
  );

  // product_images
  await knex.schema.createTable('product_images', (table) => {
    uuidPk(table);
    table.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.string('url', 500).notNullable();
    table.string('alt', 200);
    table.boolean('is_primary').notNullable().defaultTo(false);
    table.integer('sort_order').notNullable().defaultTo(0);
    table.index('product_id');
  });

  // carts
  await knex.schema.createTable('carts', (table) => {
    uuidPk(table);
    table.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    timestamps(table);
  });

  // cart_items
  await knex.schema.createTable('cart_items', (table) => {
    uuidPk(table);
    table.uuid('cart_id').notNullable().references('id').inTable('carts').onDelete('CASCADE');
    table.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.integer('quantity').notNullable().defaultTo(1);
    table.decimal('unit_price', 10, 2).notNullable();
    timestamps(table);
    table.unique(['cart_id', 'product_id']);
  });

  // wishlists
  await knex.schema.createTable('wishlists', (table) => {
    uuidPk(table);
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.unique(['user_id', 'product_id']);
  });

  // orders
  await knex.schema.createTable('orders', (table) => {
    uuidPk(table);
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL');
    table.string('order_number', 40).notNullable().unique();
    table.string('status', 20).notNullable().defaultTo('pending');
    table.decimal('subtotal', 10, 2).notNullable().defaultTo(0);
    table.decimal('discount', 10, 2).notNullable().defaultTo(0);
    table.decimal('shipping_fee', 10, 2).notNullable().defaultTo(0);
    table.decimal('tax', 10, 2).notNullable().defaultTo(0);
    table.decimal('total', 10, 2).notNullable().defaultTo(0);
    table.string('currency', 3).notNullable().defaultTo('INR');
    table.jsonb('shipping_address');
    table.jsonb('billing_address');
    table.text('notes');
    table.timestamp('placed_at', { useTz: true });
    timestamps(table);
    table.index('user_id');
    table.index('status');
  });

  // order_items
  await knex.schema.createTable('order_items', (table) => {
    uuidPk(table);
    table.uuid('order_id').notNullable().references('id').inTable('orders').onDelete('CASCADE');
    table.uuid('product_id').references('id').inTable('products').onDelete('SET NULL');
    table.string('product_name', 200).notNullable();
    table.string('sku', 80);
    table.decimal('unit_price', 10, 2).notNullable();
    table.integer('quantity').notNullable();
    table.decimal('line_total', 10, 2).notNullable();
    table.index('order_id');
  });

  // payments
  await knex.schema.createTable('payments', (table) => {
    uuidPk(table);
    table.uuid('order_id').notNullable().unique().references('id').inTable('orders').onDelete('CASCADE');
    table.string('provider', 30).notNullable().defaultTo('razorpay');
    table.string('provider_order_id', 120);
    table.string('provider_payment_id', 120);
    table.string('provider_signature', 255);
    table.decimal('amount', 10, 2).notNullable();
    table.string('currency', 3).notNullable().defaultTo('INR');
    table.string('status', 20).notNullable().defaultTo('created');
    table.jsonb('raw');
    timestamps(table);
  });

  // reviews
  await knex.schema.createTable('reviews', (table) => {
    uuidPk(table);
    table.uuid('product_id').notNullable().references('id').inTable('products').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.integer('rating').notNullable();
    table.string('title', 160);
    table.text('body');
    table.boolean('is_approved').notNullable().defaultTo(true);
    timestamps(table);
    table.unique(['product_id', 'user_id']);
    table.index('product_id');
  });

  // refresh_tokens
  await knex.schema.createTable('refresh_tokens', (table) => {
    uuidPk(table);
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('token_hash', 255).notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.boolean('revoked').notNullable().defaultTo(false);
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.index('user_id');
    table.index('token_hash');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('refresh_tokens');
  await knex.schema.dropTableIfExists('reviews');
  await knex.schema.dropTableIfExists('payments');
  await knex.schema.dropTableIfExists('order_items');
  await knex.schema.dropTableIfExists('orders');
  await knex.schema.dropTableIfExists('wishlists');
  await knex.schema.dropTableIfExists('cart_items');
  await knex.schema.dropTableIfExists('carts');
  await knex.schema.dropTableIfExists('product_images');
  await knex.schema.dropTableIfExists('products');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('addresses');
  await knex.schema.dropTableIfExists('users');
};
