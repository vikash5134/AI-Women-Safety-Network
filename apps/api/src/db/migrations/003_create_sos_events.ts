import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('sos_events', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.timestamp('triggered_at').notNullable().defaultTo(knex.fn.now());
    t.string('trigger_type', 20).notNullable().defaultTo('manual');
    t.double('lat').nullable();
    t.double('lng').nullable();
    t.string('status', 20).defaultTo('active');
    t.timestamp('resolved_at').nullable();
    t.text('alert_log').defaultTo('[]');       // JSON stored as TEXT in SQLite
    t.string('dashboard_token', 64).unique().nullable();
  });

  await knex.schema.createTable('sos_location_pings', (t) => {
    t.increments('id');                         // integer PK (SQLite compatible)
    t.string('sos_id', 36).notNullable().references('id').inTable('sos_events').onDelete('CASCADE');
    t.double('lat').notNullable();
    t.double('lng').notNullable();
    t.float('accuracy_m').nullable();
    t.timestamp('recorded_at').notNullable().defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('sos_location_pings');
  await knex.schema.dropTableIfExists('sos_events');
}
