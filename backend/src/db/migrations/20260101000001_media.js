'use strict';

// Media library - tracks uploaded image files served from /uploads.

exports.up = async function up(knex) {
  await knex.schema.createTable('media', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('filename', 255).notNullable(); // stored name on disk
    table.string('original_name', 255);
    table.string('url', 600).notNullable(); // absolute, public URL
    table.string('mime_type', 100);
    table.integer('size').notNullable().defaultTo(0); // bytes
    table.uuid('uploaded_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.index('created_at');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('media');
};
