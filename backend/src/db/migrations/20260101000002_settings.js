'use strict';

// Key-value application settings, one row per category (data is a JSON blob).
// Also enriches refresh_tokens with device/session metadata for the Sessions UI.

exports.up = async function up(knex) {
  await knex.schema.createTable('settings', (table) => {
    table.string('category', 40).primary();
    table.jsonb('data').notNullable().defaultTo('{}');
    table.timestamp('updated_at', { useTz: true }).defaultTo(knex.fn.now());
  });

  await knex.schema.alterTable('refresh_tokens', (table) => {
    table.string('user_agent', 400);
    table.string('ip', 60);
    table.timestamp('last_used_at', { useTz: true });
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('refresh_tokens', (table) => {
    table.dropColumn('user_agent');
    table.dropColumn('ip');
    table.dropColumn('last_used_at');
  });
  await knex.schema.dropTableIfExists('settings');
};
