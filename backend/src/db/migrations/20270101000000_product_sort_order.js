'use strict';

// Adds a manual display order to products so admins can reorder them
// (up/down) in the admin product list, mirroring categories.sort_order.

exports.up = async function up(knex) {
  await knex.schema.alterTable('products', (table) => {
    table.integer('sort_order').notNullable().defaultTo(0);
    table.index('sort_order');
  });

  // Seed the initial order from the current default (newest first), so the
  // existing listing order is preserved the first time manual sort applies.
  await knex.raw(`
    UPDATE products p
    SET sort_order = t.rn
    FROM (
      SELECT id, (ROW_NUMBER() OVER (ORDER BY created_at DESC) - 1) AS rn
      FROM products
    ) t
    WHERE p.id = t.id
  `);
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('products', (table) => {
    table.dropIndex('sort_order');
    table.dropColumn('sort_order');
  });
};
