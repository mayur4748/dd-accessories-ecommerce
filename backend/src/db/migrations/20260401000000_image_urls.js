'use strict';

// External "Image URL" entries — third-party image links managed in the admin,
// each mirrored into the media library so it can be picked like an upload.

exports.up = async function up(knex) {
  await knex.schema.createTable('image_urls', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('title', 200);
    table.string('url', 600).notNullable();
    table.boolean('is_active').notNullable().defaultTo(true); // status on/off
    // Link to the media-library row created for this URL (kept in sync).
    table.uuid('media_id').references('id').inTable('media').onDelete('SET NULL');
    table.integer('sort_order').notNullable().defaultTo(0);
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('created_at', { useTz: true }).defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now());
    table.index('created_at');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('image_urls');
};
