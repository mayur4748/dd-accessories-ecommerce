'use strict';

// CMS pages (editable policy/content pages) and stored contact-form messages.

exports.up = async function up(knex) {
  const timestamps = (table) => {
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now());
  };
  const uuidPk = (table) => table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));

  // Editable content pages (Privacy, Terms, Shipping, FAQ, …).
  await knex.schema.createTable('pages', (table) => {
    uuidPk(table);
    table.string('slug', 160).notNullable().unique();
    table.string('title', 200).notNullable();
    table.text('content').notNullable().defaultTo('');
    table.string('meta_title', 200);
    table.string('meta_description', 320);
    table.boolean('is_published').notNullable().defaultTo(true);
    table.integer('sort_order').notNullable().defaultTo(0);
    timestamps(table);
  });

  // Contact-form submissions.
  await knex.schema.createTable('contact_messages', (table) => {
    uuidPk(table);
    table.string('name', 120).notNullable();
    table.string('email', 160).notNullable();
    table.string('subject', 200);
    table.text('message').notNullable();
    // new | read | archived
    table.string('status', 20).notNullable().defaultTo('new');
    table.string('ip', 60);
    timestamps(table);
    table.index('status');
    table.index('created_at');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('contact_messages');
  await knex.schema.dropTableIfExists('pages');
};
